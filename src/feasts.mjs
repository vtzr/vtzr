import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { C, here, zoneOffset } from './kit.mjs';
import { RISE, newYear } from './newyear.mjs';

const n1 = v => String(Math.round(v * 10) / 10), n2 = v => String(Math.round(v * 100) / 100), DAY = 86400000;

function next(now, zone, month, day) {
  const year = new Date(now.getTime() + zoneOffset(now, zone) * 60000).getUTCFullYear();
  for (const y of [year, year + 1]) {
    const noon = Date.UTC(y, month - 1, day, 12), start = Date.UTC(y, month - 1, day) - zoneOffset(new Date(noon), zone) * 60000;
    if (start + DAY > now.getTime()) return { year: y, from: (start - now.getTime()) / 1000, to: (start + DAY - now.getTime()) / 1000 };
  }
}

const sheet = name => `data:image/webp;base64,${readFileSync(join(here, name)).toString('base64')}`;
const SLEIGH = sheet('sleigh.webp'), FLAKE = sheet('flake.webp');
const FRAMES = 160, COLS = 16, WIDE = 114, TALL = 71.25, TURNS = 32, CRYSTAL = 24;

function christmas({ S, R, G, narrow, still, W, top, floor }) {
  const LAP = 16, far = narrow ? 1.36 : 1.32, size = narrow ? 0.9 : 1.3, at = a => { const r = a * 6.283185; return [Math.sin(r) * far * R, (-0.3 * Math.sin(r) + 0.2 * Math.cos(r) - 0.12) * R, Math.cos(r)]; };
  const N = 48, steps = Array.from({ length: N + 1 }, (_, i) => i / N), o = { t: 0, dur: LAP, repeat: true }, lift = a => n2(size * (0.84 + 0.26 * at(a)[2]));
  const cell = i => `${n2(-(i % COLS) * WIDE)} ${n2(-Math.floor(i / COLS) * TALL)}`, seenAt = (a, front) => (at(a)[2] >= 0) === front;
  S.def(`<image id="sled" x="${-WIDE / 2}" y="${-TALL / 2}" width="${WIDE * COLS}" height="${(TALL * FRAMES) / COLS}" preserveAspectRatio="none" href="${SLEIGH}"/><clipPath id="sledbox"><rect x="${-WIDE / 2 + 0.6}" y="${-TALL / 2 + 0.6}" width="${WIDE - 1.2}" height="${TALL - 1.2}"/></clipPath>`
    + `<image id="ice" x="${-CRYSTAL / 2}" y="${-CRYSTAL / 2}" width="${CRYSTAL * TURNS}" height="${CRYSTAL}" preserveAspectRatio="none" href="${FLAKE}"/><clipPath id="icebox"><rect x="${-CRYSTAL / 2 + 0.3}" y="${-CRYSTAL / 2 + 0.3}" width="${CRYSTAL - 0.6}" height="${CRYSTAL - 0.6}"/></clipPath>`
    + `<radialGradient id="orb" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="#FFFBEF"/><stop offset=".45" stop-color="${C.soft}"/><stop offset="1" stop-color="${C.dim}"/></radialGradient>`);
  const pose = 0.04, craft = front => {
    if (still) { const p = at(pose); return front ? `<g transform="translate(${n1(p[0])} ${n1(p[1])}) scale(${lift(pose)})"><g clip-path="url(#sledbox)"><use href="#sled" transform="translate(${cell(Math.round(pose * FRAMES))})"/></g></g>` : ''; }
    const p = at(0);
    return `<g opacity="${front ? 1 : 0}">${S.anim('opacity', steps.map(a => (seenAt(a, front) ? 1 : 0)), { ...o, mode: 'discrete', keys: steps })}<g transform="translate(${n1(p[0])} ${n1(p[1])})">${S.move('translate', steps.map(a => at(a).slice(0, 2).map(n1).join(' ')), o)}<g transform="scale(${lift(0)})">${S.move('scale', steps.map(a => `${lift(a)} ${lift(a)}`), o)}<g clip-path="url(#sledbox)"><g>${S.move('translate', Array.from({ length: FRAMES }, (_, i) => cell(i)), { ...o, mode: 'discrete', keys: Array.from({ length: FRAMES }, (_, i) => i / FRAMES) })}<use href="#sled"/></g></g></g></g></g>`;
  };
  const dust = front => Array.from({ length: still ? 0 : 16 }, (_, i) => {
    const back = 0.052 + i * 0.0085, wob = ((i * 37) % 11) - 5, seen = a => (seenAt(a - back, front) ? n2((1 - i / 17) * (0.6 + 0.2 * ((i * 7) % 3))) : 0);
    return `<g opacity="0">${S.anim('opacity', steps.map(seen), { ...o, mode: 'discrete', keys: steps })}<g>${S.move('translate', steps.map(a => { const q = at(a - back); return `${n1(q[0])} ${n1(q[1] + wob * 0.8 + 3 + i * 0.35)}`; }), o)}<circle r="${n1(size * (2.3 - i * 0.085))}" fill="url(#orb)"/></g></g>`;
  }).join('');
  const fallOf = (x, y, drift, time, phase, inner) => `<g transform="translate(${n1(x)} ${n1(y)})">${still ? '' : S.move('translate', [0, 0.25, 0.5, 0.75, 1].map((v, k) => `${n1(x + [0, 1, 0, -1, 0][k] * drift)} ${n1(top - 14 + v * (floor - top + 28))}`), { t: -phase * time, dur: time, repeat: true })}${inner}</g>`;
  const balls = Array.from({ length: narrow ? 18 : 30 }, (_, i) => fallOf(((i * 0.61803) % 1) * W, top + ((i * 0.733) % 1) * (floor - top), 14 + ((i * 11) % 18), 14 + ((i * 7) % 9), (i * 0.377) % 1, `<circle r="${n1(0.8 + ((i * 5) % 4) * 0.35)}" fill="url(#orb)" fill-opacity="${n2(0.35 + ((i * 3) % 5) * 0.1)}"/>`)).join('');
  const crystals = (count, left, right, small, big, glow, salt) => Array.from({ length: count }, (_, i) => {
    const u = ((i + salt) * 0.61803) % 1, k = ((i * 5 + salt) % 4) / 3, scale = n2((small + (big - small) * k) / CRYSTAL), spin = 3.2 + ((i * 3 + salt) % 5) * 0.7, frame = (i * 7) % TURNS;
    const turn = still ? `<use href="#ice" transform="translate(${-frame * CRYSTAL} 0)"/>` : `<g>${S.move('translate', Array.from({ length: TURNS }, (_, j) => `${-j * CRYSTAL} 0`), { t: -i * 0.9, dur: spin, repeat: true, mode: 'discrete', keys: Array.from({ length: TURNS }, (_, j) => j / TURNS) })}<use href="#ice"/></g>`;
    return fallOf(left + u * (right - left), top + ((i * 0.37 + 0.2) % 1) * (floor - top), 10 + ((i * 13) % 16), 20 - k * 8, ((i + salt) * 0.29) % 1, `<g transform="rotate(${(i * 47) % 60}) scale(${scale})" opacity="${n2(glow * (0.6 + 0.4 * k))}"><g clip-path="url(#icebox)">${turn}</g></g>`);
  }).join('');
  const near = narrow ? '' : `<g transform="translate(${-G.x} ${-G.y})">${crystals(5, G.x - R * 1.4, W - 14, 13, 20, 0.95, 3)}</g>`;
  return { back: craft(false) + dust(false), front: dust(true) + craft(true) + near, sky: balls + crystals(narrow ? 6 : 11, 14, W - 14, 8, 14, 0.6, 1) };
}

const FEASTS = [
  { month: 12, day: 25, draw: christmas, lead: 0, line: () => '// merry christmas, from orbit' },
  { month: 1, day: 1, draw: newYear, lead: RISE, line: year => `// happy ${year}, one more lap around the sun` },
];
const HORIZON = 43200;

export function agenda(now, zone) {
  const [soon] = FEASTS.map(f => ({ ...f, ...next(now, zone, f.month, f.day) })).sort((a, b) => a.from - b.from);
  return { ...soon, near: soon.from < HORIZON, line: soon.line(soon.year) };
}

export function celebrate(event, scene, ready) {
  const { S, still } = scene, { from, to, near, draw, lead } = event;
  if (!near || (still && from > 0)) return { back: '', front: '', sky: '' };
  const at = still ? 0 : Math.max(from - lead, ready), made = draw({ ...scene, event, at, ready });
  const timed = inner => (!inner ? '' : still ? inner : `<g opacity="0">${S.anim('opacity', [0, 1], { t: at, dur: lead ? 0.05 : from > ready ? 0.6 : 1.6 })}${S.off(to)}${inner}</g>`);
  return { back: timed(made.back), front: timed(made.front) + (made.before ?? ''), sky: timed(made.sky) };
}
