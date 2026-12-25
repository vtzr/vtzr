import { C, zoneOffset } from './kit.mjs';
import { RISE, newYear } from './newyear.mjs';

const n1 = v => String(Math.round(v * 10) / 10), n2 = v => String(Math.round(v * 100) / 100), DAY = 86400000;

function next(now, zone, month, day) {
  const year = new Date(now.getTime() + zoneOffset(now, zone) * 60000).getUTCFullYear();
  for (const y of [year, year + 1]) {
    const noon = Date.UTC(y, month - 1, day, 12), start = Date.UTC(y, month - 1, day) - zoneOffset(new Date(noon), zone) * 60000;
    if (start + DAY > now.getTime()) return { year: y, from: (start - now.getTime()) / 1000, to: (start + DAY - now.getTime()) / 1000 };
  }
}

const DEER = `<path d="M0 0h9" stroke-width="4.4"/><path d="M8.6-.6l4-5.4" stroke-width="2.6"/><path d="M12.8-6.6l3.6 1.2" stroke-width="2.5"/><path d="M12.4-8l-2.6-5.4M11.2-10.6l-3.6-.6M13.2-8l1-5.8M13.8-11l3-1.8" stroke-width="1"/><path d="M-1.6-1.4l-2-1.6" stroke-width="1.5"/>`;
const LEGS = ['M0 1.4l-4.6 3.4-2.4-.4M1.4 1.6l-2 5M8.6 1.4l4.4 2.6 1.6 2.6M9.8 1.4l1 5.4', 'M0 1.4l1.8 4-1 2.2M1.2 1.6l-1.8 4.6M8.6 1.4l-1.4 4.4M9.8 1.4l3.4 3.6-1 2.4'];

function sleigh(S, still) {
  const hoof = flip => `<g stroke-width="1.35">${LEGS.map((d, i) => (still ? (i ? '' : `<path d="${d}"/>`) : `<path d="${d}">${S.anim('opacity', (i + flip) % 2 ? [0, 1] : [1, 0], { t: 0, dur: 0.44, keys: [0, 0.5], mode: 'discrete', repeat: true })}</path>`)).join('')}</g>`;
  const deer = (x, y, i) => `<g transform="translate(${x} ${y})">${DEER}${hoof(i)}</g>`;
  return `<g stroke="${C.soft}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M-9-3L4-2.6 24-4.4" stroke="${C.amber}" stroke-width=".8"/>`
    + `<path d="M-38 8.6h27q5 0 5.4-4.6M-31 8.4v-4M-17 8.4v-4" stroke="${C.amber}" stroke-width="1.5"/><path d="M-39-7c-3 5-1 11 5 11h17c6 0 8.5-4 8-9-3 2.6-6.5 2-9 2-5.5 0-7.5-3-9-6-2.5 3-8 3.6-12 2z" fill="${C.amber}" stroke="none"/>`
    + `<path d="M-37-7.500c-1.5-7 5-10.5 9-7.5 2.5 2 2.5 6 .5 8.500z" fill="${C.dim}" stroke="none"/><path d="M-22-3.500c-1-6 1-8.5 4.5-8.5 3.4 0 4.8 3 4.3 8.500z" fill="${C.amber}" stroke="none"/><path d="M-14.5-8.500l4.8 1.9" stroke="${C.amber}" stroke-width="2.2"/><circle cx="-16.8" cy="-14" r="2.7" fill="${C.hot}" stroke="none"/><path d="M-19.8-15.200c.6-4.6 3-6 6-5.2 0 2 .2 3.6.2 5.200z" fill="${C.amber}" stroke="none"/><circle cx="-20.4" cy="-19" r="1.3" fill="${C.hot}" stroke="none"/><path d="M-20.6-19l5-1.3" stroke="${C.amber}" stroke-width="1.5"/><path d="M-19.8-15.400h6" stroke="${C.hot}" stroke-width="1.5"/>`
    + deer(6, -1, 0) + deer(27, -3, 1) + `<circle cx="44.5" cy="-8.4" r="5" fill="url(#spark)" stroke="none"/><circle cx="44.3" cy="-8.4" r="1.3" fill="${C.hot}" stroke="none"/></g>`;
}

function christmas({ S, R, narrow, still, W, top, floor }) {
  const LAP = 16, far = narrow ? 1.34 : 1.3, size = narrow ? 0.72 : 1, at = a => { const r = a * 6.283185; return [Math.sin(r) * far * R, (-0.3 * Math.sin(r) + 0.2 * Math.cos(r) - 0.12) * R, Math.cos(r)]; };
  const N = 48, steps = Array.from({ length: N + 1 }, (_, i) => i / N), o = { t: 0, dur: LAP, repeat: true }, lift = z => 0.86 + 0.24 * z;
  const lean = a => { const [x0, y0] = at(a - 0.004), [x1, y1] = at(a + 0.004); return Math.max(-24, Math.min(24, (Math.atan2(y1 - y0, Math.abs(x1 - x0) + 0.8) * 180) / Math.PI)); };
  const side = a => { const z = at(a)[2]; return Math.sign(z || 1) * Math.max(0.16, Math.sqrt(Math.abs(z))); };
  const art = sleigh(S, still), pose = still ? 0.06 : 0;
  const craft = front => {
    const seen = a => ((at(a)[2] >= 0) === front ? 1 : 0), p = at(pose), turn = a => `${n2(size * lift(at(a)[2]) * side(a))} ${n2(size * lift(at(a)[2]))}`;
    if (still) return front ? `<g transform="translate(${n1(p[0])} ${n1(p[1])}) rotate(${n1(lean(pose))}) scale(${turn(pose)})">${art}</g>` : '';
    return `<g opacity="${seen(0)}">${S.anim('opacity', steps.map(seen), { ...o, mode: 'discrete', keys: steps })}<g transform="translate(${n1(p[0])} ${n1(p[1])})">${S.move('translate', steps.map(a => at(a).slice(0, 2).map(n1).join(' ')), o)}<g>${S.move('rotate', steps.map(a => n1(lean(a) * Math.sign(at(a)[2] || 1))), o)}<g transform="scale(${turn(0)})">${S.move('scale', steps.map(turn), o)}${art}</g></g></g></g>`;
  };
  const dust = front => Array.from({ length: still ? 0 : 15 }, (_, i) => {
    const back = 0.045 + i * 0.0085, wob = ((i * 37) % 11) - 5, seen = a => ((at(a - back)[2] >= 0) === front ? n2((1 - i / 16) * (0.6 + 0.4 * ((i * 7) % 3) / 2)) : 0);
    return `<g opacity="0">${S.anim('opacity', steps.map(seen), { ...o, mode: 'discrete', keys: steps })}<g>${S.move('translate', steps.map(a => { const q = at(a - back); return `${n1(q[0])} ${n1(q[1] + wob * 0.8 + i * 0.35)}`; }), o)}<circle r="${n1(size * (1.9 - i * 0.075))}" fill="${i % 3 ? C.soft : C.hot}"/></g></g>`;
  }).join('');
  const flakes = Array.from({ length: narrow ? 20 : 34 }, (_, i) => {
    const x = ((i * 0.61803) % 1) * W, fall = 13 + ((i * 7) % 9), phase = ((i * 0.377) % 1) * fall, r = 0.7 + ((i * 5) % 4) * 0.3, drift = 14 + ((i * 11) % 18), y = top + ((i * 0.733) % 1) * (floor - top);
    return `<circle r="${n1(r)}" fill="${C.soft}" fill-opacity="${n2(0.28 + ((i * 3) % 5) * 0.09)}" transform="translate(${n1(x)} ${n1(y)})">${still ? '' : S.move('translate', [0, 0.25, 0.5, 0.75, 1].map((v, k) => `${n1(x + [0, 1, 0, -1, 0][k] * drift)} ${n1(top - 6 + v * (floor - top + 12))}`), { t: -phase, dur: fall, repeat: true })}</circle>`;
  }).join('');
  return { back: craft(false) + dust(false), front: dust(true) + craft(true), sky: flakes };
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
