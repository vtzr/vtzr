import { world } from '../src/world.mjs';

const STATS_URL = 'https://raw.githubusercontent.com/vtzr/vtzr/output/stats.json';
const STATS_TTL = 10 * 60 * 1000;
let cache = { stats: null, at: 0 };

async function loadStats() {
  if (cache.stats && Date.now() - cache.at < STATS_TTL) return cache.stats;
  try {
    const res = await fetch(STATS_URL, { signal: AbortSignal.timeout(2500) });
    if (!res.ok) throw new Error('stats unavailable');
    cache = { stats: await res.json(), at: Date.now() };
  } catch {
    if (!cache.stats) throw new Error('stats unavailable');
  }
  return cache.stats;
}

export default async function handler(req, res) {
  const query = new URL(req.url, 'http://localhost').searchParams;
  try {
    const svg = world({ stats: await loadStats(), now: new Date(), narrow: query.has('m'), still: query.has('still') });
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-store, max-age=0, must-revalidate');
    res.statusCode = 200;
    res.end(svg);
  } catch {
    res.statusCode = 302;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Location', 'https://raw.githubusercontent.com/vtzr/vtzr/output/terminal.svg');
    res.end();
  }
}
