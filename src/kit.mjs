import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';

export const here = dirname(fileURLToPath(import.meta.url));
const font = w => readFileSync(join(here, 'fonts', `jbm-${w}.woff2`)).toString('base64');
const FONTS = [400, 700].map(w => `@font-face{font-family:JBM;font-weight:${w};src:url(data:font/woff2;base64,${font(w)}) format('woff2')}`).join('');

export const C = { bg: '#0B0A08', bar: '#15120D', line: '#2A2316', amber: '#FFB000', dim: '#8F6F30', faint: '#5A4620', soft: '#FFD98C', hot: '#FFF3D6' };
export const RAD = Math.PI / 180;
export const EASE = '0.25 0.1 0.25 1';
export const OUT = '0.16 1 0.3 1';
export const n1 = v => String(Math.round(v * 10) / 10);
export const n3 = v => String(Math.round(v * 1000) / 1000);
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const num = n => Math.round(n).toLocaleString('en-US');

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function falloff(color, peak, core = color) {
  return Array.from({ length: 13 }, (_, i) => {
    const x = i / 12, v = (Math.exp(-4 * x * x) - Math.exp(-4)) / (1 - Math.exp(-4));
    const mix = [1, 3, 5].map(k => Math.round(parseInt(core.slice(k, k + 2), 16) * v * v + parseInt(color.slice(k, k + 2), 16) * (1 - v * v)));
    return `<stop offset="${n3(x)}" stop-color="rgb(${mix})" stop-opacity="${n3(peak * v)}"/>`;
  }).join('');
}

export function png(w, h, pixel) {
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set(pixel(x, y).map(v => Math.max(0, Math.min(255, Math.round(v)))), y * (w * 4 + 1) + 1 + x * 4);
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
  return 'data:image/png;base64,' + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]).toString('base64');
}

let GRAIN = null;
function grain() {
  if (GRAIN) return GRAIN;
  const rnd = rng(1980);
  return GRAIN = png(128, 128, () => [255, 176, 40, Math.floor(rnd() * 9)]);
}

const UNIT = { x: 'px', y: 'px', r: 'px', width: 'px', height: 'px', 'stroke-dashoffset': 'px' };
const LAPS = 2160;
const WALL = '@property --o{syntax:"&lt;number&gt;";inherits:true;initial-value:0}@property --t{syntax:"&lt;number&gt;";inherits:false;initial-value:0}@property --a{syntax:"&lt;number&gt;";inherits:false;initial-value:0}@keyframes wall{from{--a:0}to{--a:1000000}}@supports (interpolate-size:allow-keywords){:root{--t:1000000;--o:round(calc(var(--t) - var(--a)),.1);transition:--t 1000000s linear;animation:wall 1000000s linear infinite}@starting-style{:root{--t:0}}}';
export function timeline(svg) {
  const names = new Map(), stack = [], out = [], attrs = raw => Object.fromEntries([...raw.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
  const rule = (body, name = 'k' + names.size.toString(36)) => { if (!names.has(body)) names.set(body, name); return names.get(body); };
  const declare = (a, value) => {
    if (a.type === 'rotate') return `transform:rotate(${value}deg)`;
    if (a.type === 'scale') return `transform:scale(${value.split(/[ ,]+/).join(',')})`;
    if (a.type === 'translate') return `transform:translate(${value.split(/[ ,]+/).map(v => v + 'px').join(',')})`;
    if (a.attributeName === 'opacity') return `opacity:${value};visibility:${+value > 0 ? 'visible' : 'hidden'}`;
    return `${a.attributeName}:${a.attributeName === 'd' ? `path('${value}')` : value + (UNIT[a.attributeName] ?? '')}`;
  };
  const convert = (tag, a) => {
    const begin = parseFloat(a.begin ?? '0'), hold = a.repeatCount ? '' : ' forwards';
    if (tag === 'set') return [begin, `${rule(`from,to{${declare(a, a.to)}}`)} .001s linear forwards`];
    const discrete = a.calcMode === 'discrete', laps = a.accumulate ? LAPS : 1, list = (a.values ?? `${a.from};${a.to}`).split(';').map((v, i, all) => (laps > 1 && i === all.length - 1 ? String(+(+all[0] + (v - all[0]) * laps).toFixed(3)) : v));
    const keys = a.keyTimes ? a.keyTimes.split(';').map(Number) : list.map((_, i) => i / (discrete ? list.length : list.length - 1)), splines = a.keySplines?.split(';');
    const frames = list.map((v, i) => `${+(keys[i] * 100).toFixed(4)}%{${declare(a, v)}${splines?.[i] ? `;animation-timing-function:cubic-bezier(${splines[i].trim().split(/[ ,]+/).join(',')})` : ''}}`);
    if (keys.at(-1) < 1) frames.push(`to{${declare(a, list.at(-1))}}`);
    return [begin, `${rule(frames.join(''))} ${+(parseFloat(a.dur) * laps).toFixed(5)}s ${discrete ? 'step-end' : 'linear'}${hold || (a.repeatCount === 'indefinite' ? ' infinite' : ` ${a.repeatCount}`)}`];
  };
  let last = 0;
  for (const m of svg.matchAll(/<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g)) {
    out.push(svg.slice(last, m.index)); last = m.index + m[0].length;
    if (/^(animate|animateTransform|set)$/.test(m[2])) { if (!m[1]) stack.at(-1).moves.push(convert(m[2], attrs(m[3]))); continue; }
    if (!m[1] && !m[4]) stack.push({ slot: out.length, raw: m[0], moves: [] });
    out.push(m[0]);
    if (m[1]) {
      const { slot, raw, moves } = stack.pop();
      if (!moves.length) continue;
      const order = moves.map((v, i) => [...v, i]).sort((a, b) => a[0] - b[0] || a[2] - b[2]), play = `animation:${order.map(v => v[1]).join(',')};animation-delay:${order.map(v => `calc(${v[0]}s - var(--o)*1s)`).join(',')}`;
      out[slot] = raw.includes(' style="') ? raw.replace(' style="', ` style="${play};`) : raw.replace(/>$/, ` style="${play}">`);
    }
  }
  return (out.join('') + svg.slice(last)).replace('</style>', () => `${WALL}${[...names].map(([body, name]) => `@keyframes ${name}{${body}}`).join('')}</style>`);
}

export function stage({ W, H, fs = 14, title, corner = '', still = false, now = new Date() }) {
  const bar = 34, cw = fs * 0.6, pace = still ? 0.002 : 1;
  let ids = 0, defs = '', style = '';
  const S = {
    W, H, bar, fs, cw, still, now,
    id: (p = 'i') => p + (ids++).toString(36),
    def: s => { defs += s; },
    css: s => { style += s; },
    at: t => `${+(t * pace).toFixed(5)}s`,
  };
  S.anim = (attr, values, { t = 0, dur = 1, keys, mode, ease, repeat, sum, tag = 'animate', type } = {}) => {
    const spline = ease ? ` calcMode="spline" keySplines="${Array(values.length - 1).fill(ease).join(';')}"` : mode ? ` calcMode="${mode}"` : '';
    return `<${tag} attributeName="${attr}"${type ? ` type="${type}"` : ''} values="${values.join(';')}"${keys ? ` keyTimes="${keys.map(k => +Math.min(1, k).toFixed(5)).join(';')}"` : ''}${spline} begin="${S.at(t)}" dur="${repeat ? n3(dur) : +(dur * pace).toFixed(5)}s" ${repeat ? `repeatCount="${repeat === true ? 'indefinite' : repeat}"` : 'fill="freeze"'}${sum ? ' accumulate="sum"' : ''}/>`;
  };
  S.move = (type, values, o) => S.anim('transform', values, { ...o, tag: 'animateTransform', type });
  S.on = t => `<set attributeName="opacity" to="1" begin="${S.at(t)}" fill="freeze"/>`;
  S.off = t => `<set attributeName="opacity" to="0" begin="${S.at(t)}" fill="freeze"/>`;
  S.fade = (t, dur = 0.8, to = 1) => S.anim('opacity', [0, to], { t, dur, ease: EASE });
  S.show = (t, inner) => `<g opacity="0">${S.on(t)}${inner}</g>`;
  S.appear = (t, inner, dur = 0.8, to = 1) => `<g opacity="0">${S.fade(t, dur, to)}${inner}</g>`;
  S.text = (x, y, s, cls = '', extra = '') => `<text x="${n1(x)}" y="${n1(y)}"${cls ? ` class="${cls}"` : ''}${extra}>${s}</text>`;

  S.typed = (x, y, inner, times, size = fs) => {
    const w = size * 0.6, t0 = times[0], dur = times[times.length - 1] - t0 + 0.01, id = S.id('t');
    S.def(`<clipPath id="${id}"><rect x="${n1(x)}" y="${n1(y - size * 1.1)}" height="${n1(size * 1.6)}" width="0">${S.anim('width', times.map((_, i) => n1(i * w)), { t: t0, dur, keys: times.map(v => (v - t0) / dur), mode: 'discrete' })}</rect></clipPath>`);
    return `<g clip-path="url(#${id})">${S.text(x, y, inner)}</g>`;
  };

  S.clock = (x, y, size, cls, seconds, offsetMin = 0, start = null, rate = 1) => {
    const w = size * 0.6, lh = size * 2, day = 86400, sec = start ?? (((now.getTime() / 1000 + offsetMin * 60) % day) + day) % day;
    return [[24, 3600, 0], [60, 60, 3], ...(seconds ? [[60, 1, 6]] : [])].map(([count, unit, col], i) => {
      const id = S.id('c'), cx = x + col * w, list = Array.from({ length: count }, (_, k) => k), span = count * unit;
      S.def(`<clipPath id="${id}"><rect x="${n1(cx)}" y="${n1(y - size)}" width="${n1(w * 2)}" height="${n1(size * 1.3)}"/></clipPath>`);
      return (i ? S.text(cx - w, y, ':', cls) : '') + `<g clip-path="url(#${id})"><text class="${cls}">${list.map(k => `<tspan x="${n1(cx)}" y="${n1(y + k * lh)}">${String(k).padStart(2, '0')}</tspan>`).join('')}<animateTransform attributeName="transform" type="translate" values="${list.map(k => `0 ${n1(-k * lh)}`).join(';')}" calcMode="discrete" dur="${rate === 1 ? span : n3(span / rate)}s" begin="-${n3((sec % span) / rate)}s" repeatCount="indefinite"/></text></g>`;
    }).join('');
  };

  S.cursor = (track, end, h = fs * 1.3, w = 2.4) => {
    track.sort((a, b) => a[0] - b[0]);
    const t0 = track[0][0], dur = end - t0 + 0.01, keys = track.map(c => (c[0] - t0) / dur);
    keys[0] = 0;
    return `<rect width="${w}" height="${n1(h)}" fill="${C.amber}" opacity="0">${S.on(t0)}${S.anim('x', track.map(c => n1(c[1])), { t: t0, dur, keys, mode: 'discrete' })}${S.anim('y', track.map(c => n1(c[2] - h * 0.8)), { t: t0, dur, keys, mode: 'discrete' })}<animate attributeName="opacity" values="1;0" keyTimes="0;0.5" calcMode="discrete" dur="1.06s" begin="${S.at(end)}" repeatCount="indefinite"/></rect>`;
  };

  S.render = body => {
    const sh = H - bar - 1, cx = W / 2, cy = bar + sh / 2;
    const glow = (id, stops, rx, ry) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${cx} ${cy}) scale(${n1(rx)} ${n1(ry)})">${stops}</radialGradient>`;
    const vignette = Array.from({ length: 11 }, (_, i) => `<stop offset="${n3(0.45 + i * 0.055)}" stop-color="#000" stop-opacity="${n3(0.5 * (i / 10) ** 2)}"/>`).join('');
    const full = fill => `<rect x="1" y="${bar + 1}" width="${W - 2}" height="${sh}" fill="${fill}"/>`;
    const settle = still ? '' : S.anim('opacity', [0, 1], { t: 0.6, dur: 1.5, ease: EASE });
    const hide = still ? '' : ' opacity="0"';
    const beam = (shape, scale, sk, sdur, light, lk, ldur, t) => `<g opacity="0">${S.anim('opacity', light, { t, dur: ldur, keys: lk, ease: '0.4 0 0.3 1' })}<g transform="translate(${cx} ${cy})"><ellipse ${shape}>${S.move('scale', scale, { t, dur: sdur, keys: sk, ease: '0.3 0 0.15 1' })}</ellipse></g></g>`;
    const power = still ? '' : beam(`rx="${n1(W * 0.62)}" ry="${n1(sh * 0.72)}" fill="url(#bloom)"`, ['0.05 0.01', '0.8 0.02', '1 1'], [0, 0.3, 1], 1.5, [0, 0.5, 0.34, 0], [0, 0.28, 0.55, 1], 2.1, 0.1)
      + beam(`rx="${n1(W * 0.56)}" ry="7" fill="url(#beam)"`, ['0.01 0.5', '1 1', '1 0.4'], [0, 0.5, 1], 0.95, [0, 1, 0.9, 0], [0, 0.2, 0.5, 1], 1.15, 0.05);
    const r = 12;
    return timeline(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}"><style>${FONTS}text{font-family:JBM,ui-monospace,Menlo,Consolas,monospace;font-size:${fs}px;white-space:pre;fill:${C.amber}}.d{fill:${C.dim}}.f{fill:${C.faint}}.s{fill:${C.soft}}.h{fill:${C.hot}}.b{font-weight:700}.u{font-size:${Math.max(10.5, fs - 2.5)}px;fill:${C.dim}}.k{fill:${C.bg};font-weight:700}${style}</style><defs>${glow('glow', falloff(C.amber, 0.1), W * 0.62, sh * 0.68)}${glow('vig', vignette, W * 0.72, sh * 0.74)}<radialGradient id="bloom">${falloff(C.amber, 0.55, C.soft)}</radialGradient><radialGradient id="beam">${falloff(C.amber, 1, C.hot)}</radialGradient><radialGradient id="sun">${falloff(C.amber, 0.55, C.soft)}</radialGradient><linearGradient id="scan" gradientUnits="userSpaceOnUse" x1="0" y1="${bar + 1}" x2="0" y2="${bar + 5}" spreadMethod="repeat"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#000" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient><pattern id="grain" width="128" height="128" patternUnits="userSpaceOnUse"><image width="128" height="128" href="${grain()}"/></pattern><clipPath id="glass"><path d="M1 ${bar + 1}H${W - 1}V${H - r}a${r - 1} ${r - 1} 0 0 1-${r - 1} ${r - 1}H${r}a${r - 1} ${r - 1} 0 0 1-${r - 1}-${r - 1}z"/></clipPath>${defs}</defs><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="${r}" fill="${C.bg}" stroke="${C.line}"/><path d="M${r + 0.5} .5H${W - r - 0.5}a${r} ${r} 0 0 1 ${r} ${r}V${bar}H.5V${r + 0.5}a${r} ${r} 0 0 1 ${r}-${r}z" fill="${C.bar}"/><path d="M.5 ${bar + 0.5}H${W - 0.5}" stroke="${C.line}"/>${[22, 39, 56].map(x => `<circle cx="${x}" cy="17.5" r="5" fill="none" stroke="${C.dim}"/>`).join('')}<text x="${corner ? 76 : cx}" y="21.5" class="u"${corner ? '' : ' text-anchor="middle"'}>${esc(title)}</text>${corner ? `<text x="${W - 18}" y="21.5" text-anchor="end" class="u">${esc(corner)}</text>` : ''}<g clip-path="url(#glass)"><g${hide}>${settle}${full('url(#glow)')}${full('url(#grain)')}</g>${body}<g${hide}>${settle}${full('url(#scan)')}${full('url(#vig)')}</g>${power}</g></svg>\n`);
  };
  return S;
}

export const profile = {
  since: 2022,
  first: '2022-06-21T01:16:42Z',
  home: { lat: -23.55, lon: -46.63, alt: 0.76, label: 'brasil / sp', zone: 'America/Sao_Paulo' },
};

export function zoneOffset(now, timeZone) {
  const part = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(now).map(p => [p.type, +p.value]));
  return Math.round((Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute) - Math.floor(now.getTime() / 60000) * 60000) / 60000);
}
