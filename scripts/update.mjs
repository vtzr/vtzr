import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { profile } from '../src/kit.mjs';
import { world } from '../src/world.mjs';

const USER = process.env.GH_USER || 'vtzr';
const TOKEN = process.env.GH_TOKEN;
const OUT_DIR = process.env.OUT_DIR || 'out';
const STATS_FILE = join(OUT_DIR, 'stats.json');
const SVG_FILE = join(OUT_DIR, 'terminal.svg');
const EXCLUDE_LANGS = 'JSON,JSON5,YAML,Markdown,SVG,XML,CSV,Text,TOML,INI,Properties,diff,reStructuredText';
const EXCLUDE_DIRS = 'node_modules,dist,build,.next,out,coverage,vendor,venv,.venv,__pycache__';

async function gql(query, variables = {}, attempt = 1) {
  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: `bearer ${TOKEN}`, 'Content-Type': 'application/json', Connection: 'close' },
      body: JSON.stringify({ query, variables }),
    });
    const json = await res.json();
    if (json.errors) throw new Error(JSON.stringify(json.errors));
    return json.data;
  } catch (e) {
    if (attempt >= 4) throw e;
    await new Promise(r => setTimeout(r, attempt * 3000));
    return gql(query, variables, attempt + 1);
  }
}

async function totalCommits() {
  const { user } = await gql('query($l:String!){ user(login:$l){ createdAt } }', { l: USER });
  const start = new Date(user.createdAt).getUTCFullYear(), now = new Date();
  let total = 0;
  for (let y = start; y <= now.getUTCFullYear(); y++) {
    const from = new Date(Date.UTC(y, 0, 1)).toISOString();
    const to = y === now.getUTCFullYear() ? now.toISOString() : new Date(Date.UTC(y, 11, 31, 23, 59, 59)).toISOString();
    const d = await gql('query($l:String!,$f:DateTime!,$t:DateTime!){ user(login:$l){ contributionsCollection(from:$f,to:$t){ totalCommitContributions restrictedContributionsCount } } }', { l: USER, f: from, t: to });
    const cc = d.user.contributionsCollection;
    total += cc.totalCommitContributions + cc.restrictedContributionsCount;
  }
  return total;
}

async function ownRepos() {
  const repos = [];
  let after = null;
  do {
    const d = await gql(`query($l:String!,$a:String){ user(login:$l){ repositories(first:100, after:$a, ownerAffiliations:OWNER, isFork:false){
      pageInfo{ hasNextPage endCursor } nodes{ nameWithOwner isEmpty } } } }`, { l: USER, a: after });
    const r = d.user.repositories;
    repos.push(...r.nodes.filter(n => !n.isEmpty).map(n => n.nameWithOwner));
    after = r.pageInfo.hasNextPage ? r.pageInfo.endCursor : null;
  } while (after);
  return repos;
}

const gitAuthEnv = {
  ...process.env,
  GIT_TERMINAL_PROMPT: '0',
  GIT_CONFIG_COUNT: '1',
  GIT_CONFIG_KEY_0: 'http.https://github.com/.extraheader',
  GIT_CONFIG_VALUE_0: `AUTHORIZATION: basic ${Buffer.from(`x-access-token:${TOKEN}`).toString('base64')}`,
};

function measure(full, dir) {
  const clone = env => execFileSync('git', ['clone', '--quiet', '--depth', '1', `https://github.com/${full}.git`, dir], { stdio: 'ignore', env });
  try { clone(gitAuthEnv); } catch { rmSync(dir, { recursive: true, force: true }); clone({ ...process.env, GIT_TERMINAL_PROMPT: '0' }); }
  const out = execFileSync('cloc', ['.', '--json', '--quiet', '--timeout=0', `--exclude-lang=${EXCLUDE_LANGS}`, `--exclude-dir=${EXCLUDE_DIRS}`, '--not-match-f=(package-lock|yarn\\.lock|pnpm-lock|\\.min\\.)'], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  return out.trim() ? JSON.parse(out).SUM?.code ?? 0 : 0;
}

async function countLines(repos, known = 0) {
  const work = mkdtempSync(join(tmpdir(), 'loc-'));
  let total = 0, skipped = 0;
  for (const full of repos) {
    const dir = join(work, full.replace('/', '__'));
    for (let attempt = 1; attempt <= 4; attempt++) {
      try {
        total += measure(full, dir);
        break;
      } catch {
        if (attempt === 4) skipped++;
        else await new Promise(r => setTimeout(r, attempt * 4000));
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    }
  }
  console.log(`repositories: ${repos.length}, skipped: ${skipped}`);
  return skipped ? Math.max(total, known) : total;
}

async function contributionWeeks() {
  const d = await gql('query($l:String!){ user(login:$l){ contributionsCollection{ contributionCalendar{ weeks{ contributionDays{ contributionCount } } } } } }', { l: USER });
  return d.user.contributionsCollection.contributionCalendar.weeks.map(w => w.contributionDays.map(x => x.contributionCount));
}

async function signal(today) {
  const { user } = await gql('query($l:String!){ user(login:$l){ createdAt } }', { l: USER });
  const start = new Date(user.createdAt).getUTCFullYear(), last = today.getUTCFullYear(), days = [], origin = new Date(Date.parse(profile.first) - 86400000).toISOString().slice(0, 10);
  for (let y = start; y <= last; y++) {
    const from = new Date(Date.UTC(y, 0, 1)).toISOString(), to = y === last ? today.toISOString() : new Date(Date.UTC(y, 11, 31, 23, 59, 59)).toISOString();
    const d = await gql('query($l:String!,$f:DateTime!,$t:DateTime!){ user(login:$l){ contributionsCollection(from:$f,to:$t){ contributionCalendar{ weeks{ contributionDays{ date contributionCount } } } } } }', { l: USER, f: from, t: to });
    for (const w of d.user.contributionsCollection.contributionCalendar.weeks) for (const x of w.contributionDays) if (x.date >= origin && x.date.startsWith(`${y}-`) && x.contributionCount) days.push([x.date, x.contributionCount]);
  }
  if (!days.length) return undefined;
  days.sort((a, b) => a[0].localeCompare(b[0]));
  const first = Date.parse(`${days[0][0]}T00:00:00Z`), weeks = Array(Math.floor((today - first) / 604800000) + 1).fill(0);
  for (const [date, n] of days) weeks[Math.max(0, Math.min(weeks.length - 1, Math.floor((Date.parse(`${date}T00:00:00Z`) - first) / 604800000)))] += n;
  return { first: new Date(first).toISOString(), weeks };
}

const now = new Date();
const FULL_EVERY_HOURS = 24;
const cached = existsSync(STATS_FILE) ? JSON.parse(readFileSync(STATS_FILE, 'utf8')) : null;
const age = cached?.updatedAt ? (now - new Date(cached.updatedAt)) / 3600000 : Infinity;
const full = process.env.FORCE_FULL === 'true' || !cached?.heatmap || !cached?.signal || age >= FULL_EVERY_HOURS - 0.5;

let stats;
if (full) {
  stats = {
    commits: await totalCommits(),
    loc: await countLines(await ownRepos(), cached?.loc),
    heatmap: await contributionWeeks(),
    signal: await signal(now),
    updatedAt: now.toISOString(),
  };
  console.log('full refresh — commits:', stats.commits, 'loc:', stats.loc);
} else {
  stats = cached;
  console.log(`redraw only (stats are ${age.toFixed(1)}h old)`);
}

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(STATS_FILE, JSON.stringify(stats) + '\n');
writeFileSync(SVG_FILE, world({ stats, now }));
