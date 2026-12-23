import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';

const here = dirname(fileURLToPath(import.meta.url));
const font = w => readFileSync(join(here, 'fonts', `jbm-${w}.woff2`)).toString('base64');

export const profile = {
  name: 'vitor',
  tagline: 'Changing the world one line at a time.',
  groups: [
    { dir: 'skills', label: 'main skills', items: ['react', 'javascript', 'typescript', 'next.js', 'node.js', 'django'] },
    { dir: 'tools', label: 'tools', items: ['vscode', 'git', 'github', 'bash', 'ubuntu', 'wsl', 'windows'] },
    { dir: 'others', label: 'other knowledge', items: ['tailwindcss', 'postgresql', 'sqlite', 'python', 'pandas', 'plotly', 'selenium', 'jupyter', 'figma'] },
  ],
};

const C = { bg: '#0B0A08', bar: '#16130E', border: '#2A2316', amber: '#FFB000', dim: '#8A6A2A', soft: '#FFD27A' };
const FS = 15, CW = FS * 0.6, LH = 24, X0 = 32, W = 920, INNER = W - X0 * 2;
const PROMPT = 'vitor@vtzr:~$ ';
const PX = X0 + PROMPT.length * CW;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = n => Number(n).toLocaleString('en-US');
const s2 = n => n.toFixed(3) + 's';

let LAND = null;
const land = () => LAND ??= readFileSync(join(here, 'land.txt'), 'utf8').split('\n');
const isLand = (lon, lat) => {
  const r = Math.min(179, Math.max(0, Math.floor(90 - lat)));
  const c = ((Math.floor(lon + 180) % 360) + 360) % 360;
  return land()[r][c] === '1';
};
const landFrac = (lon0, lon1, lat0, lat1) => {
  let n = 0, k = 0;
  for (let lat = lat0; lat > lat1; lat -= 1) for (let lon = lon0; lon < lon1; lon += 1) { k++; if (isLand(lon + 0.5, lat - 0.5)) n++; }
  return k ? n / k : 0;
};

export function subsolar(date) {
  const rad = Math.PI / 180, d = date.getTime() / 86400000 + 2440587.5 - 2451545.0;
  const g = (357.529 + 0.98560028 * d) * rad, q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * rad, e = (23.439 - 0.00000036 * d) * rad;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / rad, dec = Math.asin(Math.sin(e) * Math.sin(L)) / rad;
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
  let lon = (ra - gmst * 15) % 360; if (lon > 180) lon -= 360; if (lon < -180) lon += 360;
  return { lat: dec, lon };
}

const EASE = '0.25 0.1 0.25 1';
const falloff = (color, peak, core = color) => Array.from({ length: 13 }, (_, i) => {
  const x = i / 12, v = (Math.exp(-4 * x * x) - Math.exp(-4)) / (1 - Math.exp(-4));
  const mix = [1, 3, 5].map(k => Math.round(parseInt(core.slice(k, k + 2), 16) * v * v + parseInt(color.slice(k, k + 2), 16) * (1 - v * v)));
  return `<stop offset="${x.toFixed(3)}" stop-color="rgb(${mix.join(',')})" stop-opacity="${(peak * v).toFixed(4)}"/>`;
}).join('');
const DOT = 6, STEP = 9;

function daylight(lon, lat, sun) {
  const rad = Math.PI / 180;
  const up = Math.sin(lat * rad) * Math.sin(sun.lat * rad) + Math.cos(lat * rad) * Math.cos(sun.lat * rad) * Math.cos((lon - sun.lon) * rad);
  const k = Math.min(1, Math.max(0, (up + 0.2) / 0.36));
  return 0.36 + k * k * (3 - 2 * k) * 0.62 + Math.max(0, up) * 0.34;
}

let GRAIN = null;
function grain() {
  if (GRAIN) return GRAIN;
  const n = 128, raw = Buffer.alloc(n * (n * 4 + 1));
  let seed = 20221;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    seed = (seed * 16807) % 2147483647;
    const i = y * (n * 4 + 1) + 1 + x * 4;
    raw[i] = 255; raw[i + 1] = 176; raw[i + 2] = 40; raw[i + 3] = seed % 9;
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(n, 0); head.writeUInt32BE(n, 4); head[8] = 8; head[9] = 6;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
  return GRAIN = png.toString('base64');
}

export function renderTerminal(opts = {}) {
  const {
    stats = { commits: 0, loc: 0 }, groups = profile.groups, heatmap = null, crt = false,
    syncedAt = null, lastCommand = null, world = null, sunAt = null, home = null, since = null, live = false,
  } = opts;
  let t = crt ? 1.7 : 0.4, y = 78, body = '', uid = 0;
  const cur = [];
  const at = (time, x, yy) => cur.push([time, x, yy]);
  const show = (inner, time) => `<g opacity="0"><set attributeName="opacity" to="1" begin="${s2(time)}" fill="freeze"/>${inner}</g>\n`;

  const command = (cmd, comment = '') => {
    const pad = comment ? ' '.repeat(Math.max(2, 18 - cmd.length)) : '';
    const full = cmd + pad + comment, n = full.length, dur = n * 0.04, id = `k${uid++}`;
    const vals = [], keys = [];
    for (let i = 0; i <= n; i++) { vals.push((i * CW).toFixed(1)); keys.push((i / n).toFixed(4)); }
    const t0 = t + 0.25;
    body += show(
      `<text x="${X0}" y="${y}" class="p">${esc(PROMPT)}</text>` +
      `<clipPath id="${id}"><rect x="${PX}" y="${y - 18}" height="24" width="0"><animate attributeName="width" values="${vals.join(';')}" keyTimes="${keys.join(';')}" calcMode="discrete" begin="${s2(t0)}" dur="${s2(dur)}" fill="freeze"/></rect></clipPath>` +
      `<g clip-path="url(#${id})"><text x="${PX}" y="${y}" class="c">${esc(cmd)}</text>` +
      (comment ? `<text x="${PX + (cmd.length + pad.length) * CW}" y="${y}" class="d">${esc(comment)}</text>` : '') + `</g>`,
      t);
    at(t, PX, y);
    for (let i = 1; i <= n; i++) at(t0 + (i / n) * dur, PX + i * CW, y);
    t = t0 + dur + 0.3;
    y += LH;
    at(t - 0.05, X0, y);
  };
  const output = (txt, cls = 'o') => {
    body += show(`<text x="${X0}" y="${y}" class="${cls}">${esc(txt)}</text>`, t);
    at(t, X0 + txt.length * CW, y);
    t += 0.12; y += LH;
    at(t - 0.02, X0, y);
  };
  const gap = () => { y += LH * 0.55; };

  const statsLine = () => {
    const frames = 32, dur = 1.5, ease = p => 1 - Math.pow(1 - p, 3);
    for (let i = 0; i <= frames; i++) {
      const p = ease(i / frames);
      const parts = [['n', fmt(Math.round(stats.commits * p))], ['o', stats.commits === 1 ? ' commit' : ' commits'], ['d', '  ·  '], ['n', fmt(Math.round(stats.loc * p))], ['o', stats.loc === 1 ? ' line of code' : ' lines of code']];
      const time = t + (i / frames) * dur, len = parts.reduce((a, [, s]) => a + s.length, 0);
      const hide = i === frames ? '' : `<set attributeName="opacity" to="0" begin="${s2(t + ((i + 1) / frames) * dur)}" fill="freeze"/>`;
      body += `<g opacity="0"><set attributeName="opacity" to="1" begin="${s2(time)}" fill="freeze"/>${hide}<text x="${X0}" y="${y}">${parts.map(([c, s]) => `<tspan class="${c}">${esc(s)}</tspan>`).join('')}</text></g>\n`;
      at(time, X0 + len * CW, y);
    }
    t += dur + 0.2; y += LH;
    at(t - 0.05, X0, y);
  };

  const globe = () => {
    const R = 26, gfs = 9, gcw = gfs * 0.6, glh = 9.5, cols = Math.round((R * glh) / gcw);
    const gw = cols * gcw, gh = R * glh, gx = W - X0 - gw, gy = 50;
    const frames = 36, period = 7.2, tilt = 0.4, ramp = '.:-=+*#%@';
    const L = [-0.55, 0.5, 0.67];
    let out = `<defs><radialGradient id="sea" cx="38%" cy="35%" r="70%"><stop offset="0" stop-color="${C.amber}" stop-opacity=".16"/><stop offset="1" stop-color="${C.amber}" stop-opacity=".02"/></radialGradient></defs>`;
    out += `<circle cx="${gx + gw / 2}" cy="${gy + gh / 2}" r="${gh / 2 - 2}" fill="url(#sea)" stroke="${C.amber}" stroke-opacity=".18"/>`;
    for (let f = 0; f < frames; f++) {
      const rot = (f / frames) * Math.PI * 2;
      let rows = '';
      for (let r = 0; r < R; r++) {
        let line = '';
        for (let c = 0; c < cols; c++) {
          const nx = ((c + 0.5) / cols) * 2 - 1, ny = 1 - ((r + 0.5) / R) * 2, d = nx * nx + ny * ny;
          if (d > 0.97) { line += ' '; continue; }
          const nz = Math.sqrt(1 - d);
          const y2 = ny * Math.cos(tilt) + nz * Math.sin(tilt), z2 = -ny * Math.sin(tilt) + nz * Math.cos(tilt);
          const lat = Math.asin(y2) * 180 / Math.PI, lon = ((Math.atan2(nx, z2) + rot) * 180 / Math.PI) % 360 - 180;
          if (!isLand(lon, lat)) { line += ' '; continue; }
          const li = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
          line += ramp[Math.min(ramp.length - 1, Math.floor(0.15 * ramp.length + li * ramp.length * 0.9))];
        }
        rows += `<tspan x="${gx}" y="${(gy + glh * (r + 0.8)).toFixed(1)}">${esc(line)}</tspan>`;
      }
      const a = f / frames, b = (f + 1) / frames;
      const anim = f === 0
        ? `<animate attributeName="opacity" values="1;0" keyTimes="0;${b.toFixed(4)}" calcMode="discrete" dur="${period}s" repeatCount="indefinite"/>`
        : `<animate attributeName="opacity" values="0;1;0" keyTimes="0;${a.toFixed(4)};${b.toFixed(4)}" calcMode="discrete" dur="${period}s" repeatCount="indefinite"/>`;
      out += `<text class="g" opacity="${f === 0 ? 1 : 0}">${anim}${rows}</text>`;
    }
    body += show(out, t);
  };

  const printWorld = () => {
    command('./world --render', '# one line at a time');
    const mfs = 10, mcw = mfs * 0.6, cols = Math.floor(INNER / mcw), dlon = 360 / cols, mlh = 10.5;
    const dlat = dlon * (mlh / mcw), top = 78, bottom = -56, ramp = ' .:-=+*#';
    let r = 0;
    for (let lat = top; lat > bottom; lat -= dlat, r++) {
      let line = '';
      for (let c = 0; c < cols; c++) {
        const lon0 = -180 + c * dlon, f = landFrac(Math.floor(lon0), Math.ceil(lon0 + dlon), Math.ceil(lat), Math.floor(lat - dlat));
        line += ramp[Math.min(ramp.length - 1, Math.round(f * (ramp.length - 1)))];
      }
      const yy = y - 12 + r * mlh + mlh * 0.8;
      body += show(`<text x="${X0}" y="${yy.toFixed(1)}" class="w">${esc(line)}</text>`, t);
      at(t, X0 + line.trimEnd().length * mcw, yy);
      t += 0.05;
    }
    y += r * mlh + 2;
    at(t, X0, y);
  };

  const levels = values => {
    const nz = values.filter(v => v > 0).sort((a, b) => a - b);
    const q = p => nz.length ? nz[Math.min(nz.length - 1, Math.floor(p * nz.length))] : 1;
    const t1 = q(0.25), t2 = q(0.5), t3 = q(0.75);
    return v => (v <= 0 ? 0 : v <= t1 ? 1 : v <= t2 ? 2 : v <= t3 ? 3 : 4);
  };
  const OP = [0.2, 0.55, 0.72, 0.88, 1];

  const heatGrid = () => {
    command('git contributions --last 52w', '# activity');
    const n = heatmap.length, cell = 12.5, step = (INNER - cell) / (n - 1), lvl = levels(heatmap.flat());
    let cells = '';
    heatmap.forEach((week, wi) => week.forEach((v, di) => {
      cells += `<rect x="${(X0 + wi * step).toFixed(1)}" y="${(y - 12 + di * step).toFixed(1)}" width="${cell}" height="${cell}" rx="2.5" fill="${C.amber}" opacity="0"><animate attributeName="opacity" from="0" to="${OP[lvl(v)]}" begin="${s2(t + wi * 0.018)}" dur="0.25s" fill="freeze"/></rect>`;
    }));
    body += cells + '\n';
    y += 7 * step + 4;
    at(t, X0, y);
    t += n * 0.018 + 0.3;
  };

  const heatWorld = () => {
    command('git contributions --last 52w --world', '# a year of code, west → east');
    const days = heatmap.flat(), lvl = levels(days);
    const step = STEP, dot = DOT, cols = Math.floor(INNER / step) + 1, dlon = 360 / cols;
    const top = 78, bottom = -56, rowsN = Math.round((top - bottom) / dlon);
    const pts = [];
    for (let r = 0; r < rowsN; r++) for (let c = 0; c < cols; c++) {
      const lon = -180 + (c + 0.5) * dlon, lat = top - (r + 0.5) * dlon;
      if (landFrac(Math.floor(lon - dlon / 2), Math.ceil(lon + dlon / 2), Math.ceil(lat + dlon / 2), Math.floor(lat - dlon / 2)) >= 0.35) pts.push([c, r]);
    }
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const sweep = 1.9, reach = x => t + 0.1 + ((x - X0) / (cols * step)) * sweep;
    const suns = sunAt ? Array.from({ length: live ? 7 : 1 }, (_, h) => subsolar(new Date(sunAt.getTime() + h * 3600000))) : [];
    let out = '';
    pts.forEach(([c, r], k) => {
      const day = Math.min(days.length - 1, Math.floor((k * days.length) / pts.length));
      const lon = -180 + (c + 0.5) * dlon, lat = top - (r + 0.5) * dlon, base = OP[lvl(days[day])];
      const lit = suns.length ? suns.map(sun => Math.min(1, base * daylight(lon, lat, sun))) : [base];
      const time = reach(X0 + c * step) + (r / rowsN) * 0.3;
      const moves = Math.max(...lit) - Math.min(...lit) > 0.02;
      out += `<rect x="${X0 + c * step}" y="${y - 12 + r * step}" width="${dot}" height="${dot}" rx="1.5" opacity="0"><animate attributeName="opacity" values="0;${lit[0].toFixed(3)}" keySplines="${EASE}" calcMode="spline" begin="${s2(time)}" dur="1.1s" fill="freeze"/>` +
        (moves ? `<animate attributeName="opacity" values="${lit.map(v => v.toFixed(3)).join(';')}" begin="${s2(time + 1.1)}" dur="${(lit.length - 1) * 3600}s" fill="freeze"/>` : '') + '</rect>';
    });
    out = `<g fill="${C.amber}">${out}</g>`;
    const frame = { x0: X0, y0: y - 12, step, dot, dlon, top, rowsN, cols, reach, sweep };
    if (sunAt) out = skyLine(frame) + out + skySun(frame);
    if (home) out += homeMarker({ ...frame, begin: reach(X0 + ((home.lon + 180) / dlon) * step) + 0.7 });
    body += show(out, t);
    y += rowsN * step + 4;
    at(t, X0, y);
    t += sweep + 1.3;
  };

  function clock(x, y, fs, cls, seconds, offsetMs) {
    const cw = fs * 0.6, lh = fs * 2, now = (((sunAt.getTime() + offsetMs) / 1000) % 86400 + 86400) % 86400;
    const units = [[24, 3600, 0], [60, 60, 3], ...(seconds ? [[60, 1, 6]] : [])];
    return units.map(([count, size, col], i) => {
      const id = `ck${uid++}`, cx = x + col * cw, steps = Array.from({ length: count }, (_, k) => k);
      const colon = i ? `<text x="${(cx - cw).toFixed(1)}" y="${y.toFixed(1)}" class="${cls}">:</text>` : '';
      const strip = steps.map(k => `<tspan x="${cx.toFixed(1)}" y="${(y + k * lh).toFixed(1)}">${String(k).padStart(2, '0')}</tspan>`).join('');
      return `${colon}<clipPath id="${id}"><rect x="${cx.toFixed(1)}" y="${(y - fs).toFixed(1)}" width="${(cw * 2).toFixed(1)}" height="${(fs * 1.3).toFixed(1)}"/></clipPath>` +
        `<g clip-path="url(#${id})"><text class="${cls}">${strip}<animateTransform attributeName="transform" type="translate" values="${steps.map(k => `0 ${(-k * lh).toFixed(1)}`).join(';')}" keyTimes="${steps.map(k => (k / count).toFixed(6)).join(';')}" calcMode="discrete" dur="${count * size}s" begin="-${(now % (count * size)).toFixed(3)}s" repeatCount="indefinite"/></text></g>`;
    }).join('');
  }

  const project = ({ x0, y0, step, dot, dlon, top }) => [
    lon => x0 + ((lon + 180) / dlon - 0.5) * step + dot / 2,
    lat => y0 + ((top - lat) / dlon - 0.5) * step + dot / 2,
  ];
  const drift = width => live ? `<animateTransform attributeName="transform" type="translate" from="0 0" to="${-width} 0" dur="86400s" repeatCount="indefinite"/>` : '';
  const appear = (begin, dur = 1.1) => `<animate attributeName="opacity" values="0;1" keySplines="${EASE}" calcMode="spline" begin="${s2(begin)}" dur="${dur}s" fill="freeze"/>`;

  function skyLine(frame) {
    const { y0, step, rowsN, cols, reach, sweep } = frame, [X, Y] = project(frame);
    const sun = subsolar(sunAt), rad = Math.PI / 180, dec = Math.abs(sun.lat) < 0.1 ? 0.1 : sun.lat;
    const curve = [];
    for (let lon = -204; lon <= (live ? 564 : 204); lon += 2) {
      const lat = Math.atan(-Math.cos((lon - sun.lon) * rad) / Math.tan(dec * rad)) / rad;
      curve.push(`${X(lon).toFixed(1)},${Y(lat).toFixed(1)}`);
    }
    const h = rowsN * step, y1 = y0 - 4, y2 = y0 + h + 4;
    const stop = (o, a) => `<stop offset="${o}" stop-color="${C.soft}" stop-opacity="${a}"/>`;
    return `<linearGradient id="dusk" gradientUnits="userSpaceOnUse" x1="0" y1="${y1}" x2="0" y2="${y2}">${stop(0, 0)}${stop(0.12, 0.42)}${stop(0.8, 0.42)}${stop(1, 0)}</linearGradient>
<clipPath id="sweep"><rect x="1" y="${y1}" height="${h + 8}" width="0"><animate attributeName="width" values="0;${W - 2}" begin="${s2(reach(X0) + 0.35)}" dur="${sweep + 0.15}s" fill="freeze"/></rect></clipPath>
<g clip-path="url(#sweep)"><g>${drift(cols * step)}<polyline points="${curve.join(' ')}" fill="none" stroke="url(#dusk)" stroke-width="1.1" stroke-dasharray="2 5" stroke-linecap="round"/></g></g>\n`;
  }

  function skySun(frame) {
    const { x0, y0, step, rowsN, cols, reach, sweep } = frame, [X, Y] = project(frame);
    const sun = subsolar(sunAt), mapW = cols * step, h = rowsN * step, sx = X(sun.lon), sy = Y(sun.lat).toFixed(1);
    const disc = (cx, begin) => `<g opacity="0">${appear(begin)}<circle cx="${cx.toFixed(1)}" cy="${sy}" r="30" fill="url(#sun)"/><circle cx="${cx.toFixed(1)}" cy="${sy}" r="3.6" fill="${C.soft}"/></g>`;
    const right = x0 + mapW - 8, ty = y0 + h - 2, tw = 7.2, label = appear(reach(x0 + mapW) + 0.1);
    const text = live
      ? `<text x="${(right - 27 * tw).toFixed(1)}" y="${ty}" class="t">day / night at</text>${clock(right - 12 * tw, ty, 12, 't', true, 0)}<text x="${right}" y="${ty}" text-anchor="end" class="t">UTC</text>`
      : `<text x="${right}" y="${ty}" text-anchor="end" class="t">day / night at ${sunAt.toISOString().slice(11, 16)} UTC</text>`;
    return `<clipPath id="sky"><rect x="1" y="${y0 - 8}" width="${W - 2}" height="${h + 16}"/></clipPath>
<g clip-path="url(#sky)"><g>${drift(mapW)}${disc(sx, reach(sx) + 0.4)}${live ? disc(sx + mapW, reach(x0 + mapW)) : ''}</g></g>
<g opacity="0">${label}${text}</g>\n`;
  }

  function homeMarker({ x0, y0, step, dot, dlon, top, begin }) {
    const X = lon => x0 + ((lon + 180) / dlon - 0.5) * step + dot / 2;
    const Y = lat => y0 + ((top - lat) / dlon - 0.5) * step + dot / 2;
    const hx = X(home.lon), hy = Y(home.lat);
    const kx = hx + 10, ky = hy + 12, ex = kx + 7;
    const len = (Math.hypot(kx - hx, ky - hy) - 6 + (ex - kx)).toFixed(1);
    const sx = hx + 4.5, sy = hy + 4.5;
    const local = home.time ? ` · ${home.time}` : '';
    const b = s2(begin), b2 = s2(begin + 0.35);
    return `<g>
<circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="3.5" fill="${C.soft}" opacity="0"><animate attributeName="opacity" values="0;1" begin="${b}" dur="0.5s" fill="freeze"/></circle>
<circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="4" fill="none" stroke="${C.soft}" stroke-width="1.5" opacity="0"><animate attributeName="r" values="4;13" dur="1.8s" begin="${b}" repeatCount="indefinite"/><animate attributeName="opacity" values="0.9;0" dur="1.8s" begin="${b}" repeatCount="indefinite"/></circle>
<polyline points="${sx.toFixed(1)},${sy.toFixed(1)} ${kx.toFixed(1)},${ky.toFixed(1)} ${ex.toFixed(1)},${ky.toFixed(1)}" fill="none" stroke="${C.soft}" stroke-width="1" stroke-opacity=".55" stroke-dasharray="${len}" stroke-dashoffset="${len}"><animate attributeName="stroke-dashoffset" from="${len}" to="0" begin="${b}" dur="0.4s" fill="freeze"/></polyline>
<g opacity="0"><animate attributeName="opacity" values="0;1" keySplines="0.25 0.1 0.25 1" calcMode="spline" begin="${b2}" dur="0.9s" fill="freeze"/><animateTransform attributeName="transform" type="translate" values="-6 0;0 0" keySplines="0.25 0.1 0.25 1" calcMode="spline" begin="${b2}" dur="0.9s" fill="freeze"/>
<rect x="${(ex + 1).toFixed(1)}" y="${(ky - 9).toFixed(1)}" width="${((Math.max(2, (home.label || '').length + local.length)) * 6 + 8).toFixed(1)}" height="31" rx="4" fill="${C.bg}" fill-opacity=".97" stroke="${C.border}"/>
<text x="${(ex + 5).toFixed(1)}" y="${(ky + 4).toFixed(1)}" class="me">me</text>
<text x="${(ex + 5).toFixed(1)}" y="${(ky + 17).toFixed(1)}" class="loc">${esc(home.label || '')}${esc(live ? ' · ' : local)}</text>${live ? clock(ex + 5 + ((home.label || '').length + 3) * 6, ky + 17, 10, 'loc', false, home.offset * 60000) : ''}
</g>
</g>\n`;
  }

  command('whoami');
  output(profile.name, 'name');
  output(`"${profile.tagline}"`, 'd');
  statsLine();
  if (since) {
    const now = sunAt || new Date(), start = new Date(Date.UTC(since, 0, 1));
    const yrs = (now - start) / (365.25 * 86400000), full = Math.floor(yrs);
    const perYear = Math.round(stats.commits / Math.max(yrs, 1) / 10) * 10;
    output(`coding since ${since} · ${full}+ years · ~${fmt(perYear)} commits/year`, 'd');
  }
  if (world === 'globe') globe();

  for (const g of groups) {
    gap();
    command(`ls ${g.dir}/`, `# ${g.label}`);
    output(g.items.join('   '));
  }

  if (world === 'print') { gap(); printWorld(); }

  if (heatmap && heatmap.length) {
    gap();
    world === 'map' ? heatWorld() : heatGrid();
  }

  if (lastCommand) {
    gap();
    command(lastCommand.cmd, `# run by @${lastCommand.user}`);
    for (const l of lastCommand.output) output(l);
  }

  gap();
  body += show(`<text x="${X0}" y="${y}" class="p">${esc(PROMPT)}</text>`, t);
  at(t, PX, y);
  const end = t;
  y += LH;

  cur.sort((a, b) => a[0] - b[0]);
  const T = end + 0.01, t0 = cur[0][0];
  const kt = cur.map(c => ((c[0] - t0) / (T - t0)).toFixed(5));
  kt[0] = '0';
  const cursor = `<rect width="2.5" height="19" fill="${C.amber}" opacity="0" x="${cur[0][1]}" y="${cur[0][2] - 15}">
<set attributeName="opacity" to="1" begin="${s2(t0)}" fill="freeze"/>
<animate attributeName="x" values="${cur.map(c => (c[1] + 2).toFixed(1)).join(';')}" keyTimes="${kt.join(';')}" calcMode="discrete" begin="${s2(t0)}" dur="${s2(T - t0)}" fill="freeze"/>
<animate attributeName="y" values="${cur.map(c => (c[2] - 15).toFixed(1)).join(';')}" keyTimes="${kt.join(';')}" calcMode="discrete" begin="${s2(t0)}" dur="${s2(T - t0)}" fill="freeze"/>
<animate attributeName="opacity" values="1;1;0;0" keyTimes="0;0.5;0.5;1" dur="1.05s" begin="${s2(end)}" repeatCount="indefinite"/>
</rect>`;

  const H = Math.round(y - 4);
  const mid = (H + 36) / 2;
  const cx = W / 2, sh = H - 37;
  const beam = (attrs, scale, scaleTimes, scaleBegin, scaleDur, light, lightTimes, lightDur) => `<g opacity="0"><animate attributeName="opacity" values="${light}" keyTimes="${lightTimes}" keySplines="${lightTimes.split(';').slice(1).map(() => '0.4 0 0.3 1').join(';')}" calcMode="spline" begin="${s2(scaleBegin)}" dur="${s2(lightDur)}" fill="freeze"/><g transform="translate(${cx} ${mid})"><ellipse ${attrs}><animateTransform attributeName="transform" type="scale" values="${scale}" keyTimes="${scaleTimes}" keySplines="${scaleTimes.split(';').slice(1).map(() => '0.3 0 0.15 1').join(';')}" calcMode="spline" begin="${s2(scaleBegin)}" dur="${s2(scaleDur)}" fill="freeze"/></ellipse></g></g>`;
  const powerOn = crt ? `<g clip-path="url(#screen)">
${beam(`rx="${W * 0.62}" ry="${sh * 0.72}" fill="url(#bloom)"`, '0.05 0.01;0.8 0.02;1 1', '0;0.3;1', 0.1, 1.5, '0;0.5;0.34;0', '0;0.28;0.55;1', 2.1)}
${beam(`rx="${W * 0.56}" ry="7" fill="url(#beam)"`, '0.01 0.5;1 1;1 0.4', '0;0.5;1', 0.05, 0.95, '0;1;0.9;0', '0;0.2;0.5;1', 1.15)}
</g>` : '';
  const settle = crt ? `<animate attributeName="opacity" values="0;1" keySplines="${EASE}" calcMode="spline" begin="0.6s" dur="1.6s" fill="freeze"/>` : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="vitor@vtzr terminal">
<style>
@font-face { font-family: 'JBM'; font-weight: 400; src: url(data:font/woff2;base64,${font(400)}) format('woff2'); }
@font-face { font-family: 'JBM'; font-weight: 700; src: url(data:font/woff2;base64,${font(700)}) format('woff2'); }
text { font-family: 'JBM', ui-monospace, Menlo, Consolas, monospace; font-size: ${FS}px; white-space: pre; }
.p { fill: ${C.dim}; } .c { fill: ${C.soft}; } .o { fill: ${C.amber}; } .d { fill: ${C.dim}; }
.name { fill: ${C.amber}; font-weight: 700; } .n { fill: ${C.soft}; font-weight: 700; }
.t { fill: ${C.dim}; font-size: 12px; } .g { fill: ${C.amber}; font-size: 9px; } .w { fill: ${C.amber}; font-size: 10px; } .me { fill: ${C.soft}; font-size: 12px; font-weight: 700; } .loc { fill: ${C.dim}; font-size: 10px; }
</style>
<defs>
<radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${cx} ${mid}) scale(${W * 0.62} ${sh * 0.68})">${falloff(C.amber, 0.11)}</radialGradient>
<radialGradient id="vignette" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(${cx} ${mid}) scale(${W * 0.72} ${sh * 0.74})">${Array.from({ length: 11 }, (_, i) => `<stop offset="${(0.45 + i * 0.055).toFixed(3)}" stop-color="#000" stop-opacity="${(0.5 * Math.pow(i / 10, 2)).toFixed(4)}"/>`).join('')}</radialGradient>
<radialGradient id="sun">${falloff(C.amber, 0.5, C.soft)}</radialGradient>
<radialGradient id="bloom">${falloff(C.amber, 0.55, C.soft)}</radialGradient>
<radialGradient id="beam">${falloff(C.amber, 1, '#FFF3D6')}</radialGradient>
<linearGradient id="scan" gradientUnits="userSpaceOnUse" x1="0" y1="37" x2="0" y2="41" spreadMethod="repeat"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".5" stop-color="#000" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
<pattern id="grain" width="128" height="128" patternUnits="userSpaceOnUse"><image width="128" height="128" href="data:image/png;base64,${grain()}"/></pattern>
<clipPath id="screen"><path d="M1 37 H${W - 1} V${H - 12.5} A11.5 11.5 0 0 1 ${W - 12.5} ${H - 1} H12.5 A11.5 11.5 0 0 1 1 ${H - 12.5} Z"/></clipPath>
</defs>
<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="12" fill="${C.bg}" stroke="${C.border}"/>
<path d="M12.5 0.5 H${W - 12.5} A12 12 0 0 1 ${W - 0.5} 12.5 V36 H0.5 V12.5 A12 12 0 0 1 12.5 0.5 Z" fill="${C.bar}"/>
<line x1="0.5" y1="36" x2="${W - 0.5}" y2="36" stroke="${C.border}"/>
<circle cx="22" cy="18" r="5.5" fill="none" stroke="${C.dim}"/><circle cx="40" cy="18" r="5.5" fill="none" stroke="${C.dim}"/><circle cx="58" cy="18" r="5.5" fill="none" stroke="${C.dim}"/>
<text x="${W / 2}" y="22" text-anchor="middle" class="t">vitor@vtzr: ~ — bash</text>
${syncedAt ? `<text x="${W - 20}" y="22" text-anchor="end" class="t">synced ${esc(syncedAt)}</text>` : ''}
<g clip-path="url(#screen)"><g${crt ? ' opacity="0"' : ''}>${settle}<rect x="1" y="37" width="${W - 2}" height="${sh}" fill="url(#glow)"/><rect x="1" y="37" width="${W - 2}" height="${sh}" fill="url(#grain)"/></g></g>
${body}
${cursor}
<g clip-path="url(#screen)"><g${crt ? ' opacity="0"' : ''}>${settle}<rect x="1" y="37" width="${W - 2}" height="${sh}" fill="url(#scan)"/><rect x="1" y="37" width="${W - 2}" height="${sh}" fill="url(#vignette)"/></g></g>
${powerOn}
</svg>
`;
}

export function renderProfile(stats, now, live = false) {
  const zone = { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' };
  const time = now.toLocaleTimeString('en-GB', zone);
  const [h, m] = time.split(':').map(Number);
  const offset = ((h * 60 + m - now.getUTCHours() * 60 - now.getUTCMinutes() + 720 + 1440) % 1440) - 720;
  return renderTerminal({
    stats, heatmap: stats.heatmap, crt: true, world: 'map', since: 2022, sunAt: now, live,
    syncedAt: now.toISOString().slice(0, 16).replace('T', ' ') + ' UTC',
    home: { lat: -23.55, lon: -46.63, label: 'brasil / sp', time, offset },
  });
}
