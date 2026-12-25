import { C, zoneOffset } from './kit.mjs';

const n1 = v => String(Math.round(v * 10) / 10);
const GLYPHS = ['01110100011000110001100011000101110', '00100011000010000100001000010001110', '01110100010000100010001000100011111', '11111000100010000010000011000101110', '00010001100101010010111110001000010', '11111100001111000001000011000101110', '00110010001000011110100011000101110', '11111000010001000100010000100001000', '01110100011000101110100011000101110', '01110100011000101111000010001001100'];
const PARTIES = [[1.9, -157.4, 'Pacific/Kiritimati'], [-36.8, 174.8, 'Pacific/Auckland'], [-18.1, 178.4, 'Pacific/Fiji'], [-33.9, 151.2, 'Australia/Sydney'], [-27.5, 153, 'Australia/Brisbane'], [-31.95, 115.9, 'Australia/Perth'], [35.7, 139.7, 'Asia/Tokyo'], [37.6, 127, 'Asia/Seoul'], [39.9, 116.4, 'Asia/Shanghai'], [14.6, 121, 'Asia/Manila'], [1.35, 103.8, 'Asia/Singapore'], [13.75, 100.5, 'Asia/Bangkok'], [-6.2, 106.8, 'Asia/Jakarta'], [23.8, 90.4, 'Asia/Dhaka'], [28.6, 77.2, 'Asia/Kolkata'], [19.1, 72.9, 'Asia/Kolkata'], [24.9, 67, 'Asia/Karachi'], [25.2, 55.3, 'Asia/Dubai'], [55.8, 37.6, 'Europe/Moscow'], [41, 29, 'Europe/Istanbul'], [-1.3, 36.8, 'Africa/Nairobi'], [30, 31.2, 'Africa/Cairo'], [-26.2, 28, 'Africa/Johannesburg'], [38, 23.7, 'Europe/Athens'], [48.9, 2.35, 'Europe/Paris'], [41.9, 12.5, 'Europe/Rome'], [6.5, 3.4, 'Africa/Lagos'], [51.5, -0.1, 'Europe/London'], [38.7, -9.1, 'Europe/Lisbon'], [14.7, -17.4, 'Africa/Dakar'], [14.9, -23.5, 'Atlantic/Cape_Verde'], [-3.85, -32.4, 'America/Noronha'], [-8, -34.9, 'America/Recife'], [-22.9, -43.2, 'America/Sao_Paulo'], [-15.8, -47.9, 'America/Sao_Paulo'], [-30, -51.2, 'America/Sao_Paulo'], [-34.6, -58.4, 'America/Argentina/Buenos_Aires'], [-33.4, -70.7, 'America/Santiago'], [-3.1, -60, 'America/Manaus'], [40.7, -74, 'America/New_York'], [4.7, -74, 'America/Bogota'], [-12, -77, 'America/Lima'], [41.9, -87.6, 'America/Chicago'], [19.4, -99.1, 'America/Mexico_City'], [39.7, -105, 'America/Denver'], [34, -118.2, 'America/Los_Angeles'], [61.2, -149.9, 'America/Anchorage'], [21.3, -157.9, 'Pacific/Honolulu'], [-14.3, -170.7, 'Pacific/Pago_Pago']];
export const RISE = 1.1;

function burst(S, r, t, cycle, seed, color, still) {
  const rays = 10 + (seed % 3) * 2, spin = seed * 0.7, ring = (k, turn) => Array.from({ length: rays }, (_, i) => { const a = turn + (i / rays) * 6.283185; return [Math.cos(a) * r * k, Math.sin(a) * r * k]; });
  const outer = ring(1, spin), root = ring(0.5, spin), inner = ring(0.62, spin + 3.14159 / rays), w = Math.max(1, r * 0.055), dots = list => list.map(p => `M${n1(p[0])} ${n1(p[1])}h0`).join('');
  const art = `<path d="${outer.map((p, i) => `M${n1(root[i][0])} ${n1(root[i][1])}L${n1(p[0] * 0.86)} ${n1(p[1] * 0.86)}`).join('')}" stroke="${color}" stroke-width="${n1(w * 0.7)}" stroke-opacity=".6"/><path d="${dots(outer)}" stroke="${C.hot}" stroke-width="${n1(w * 1.7)}"/><path d="${dots(inner)}" stroke="${color}" stroke-width="${n1(w * 1.3)}"/>`;
  if (still) return `<g stroke-linecap="round" fill="none">${art}</g>`;
  const life = 1.9, u = [0, 0.05, 0.12, 0.22, 0.36, 0.6, 1], keys = [...u.map(v => (v * life) / cycle), 1], grow = [0.04, 0.34, 0.6, 0.8, 0.93, 1.03, 1.1, 1.1], o = { t, dur: cycle, repeat: true };
  return `<g opacity="0">${S.anim('opacity', [1, 1, 0, 0], { ...o, keys: [0, (life * 0.42) / cycle, life / cycle, 1] })}<g>${S.move('translate', [...u, 1].map(v => `0 ${n1(r * 0.3 * v * v)}`), { ...o, keys })}<circle r="${n1(r * 0.9)}" fill="url(#spark)" opacity="0">${S.anim('opacity', [0.9, 0, 0], { ...o, keys: [0, (life * 0.4) / cycle, 1] })}</circle><g stroke-linecap="round" fill="none">${S.move('scale', grow.map(v => `${v} ${v}`), { ...o, keys })}${art}</g></g></g>`;
}

export function newYear({ S, R, still, event, at, ready }) {
  const CYCLE = 20, step = R * 0.056, colors = [C.amber, C.soft, C.hot], text = String(event.year), wide = text.length * 6 - 1, dots = [], up = -R * 0.06;
  [...text].forEach((d, k) => [...GLYPHS[d]].forEach((v, i) => { if (v === '1') dots.push([(k * 6 + (i % 5) - (wide - 1) / 2) * step, (Math.floor(i / 5) - 3) * step + up]); }));
  const o = { t: at, dur: CYCLE, repeat: true }, size = n1(step * 0.33), k = v => v / CYCLE, go = [0, 0.3, 0.55, 0.76, 0.9, 1];
  const stars = dots.map(([x, y], i) => {
    if (still) return `<circle cx="${n1(x)}" cy="${n1(y)}" r="${size}" fill="${C.hot}"/>`;
    const lag = ((i * 0.618) % 1) * 0.8, swing = Math.sin(i * 2.4) * R * 0.09, sag = Math.abs(Math.sin(i * 1.7)) * R * 0.05;
    const path = [[0, up], ...go.map(v => [x * v + swing * Math.sin(v * 3.14159), up + (y - up) * v - sag * Math.sin(v * 3.14159)]), [x, y], [x + swing * 0.12, y + R * 0.05], [x + swing * 0.3, y + R * 0.24], [x + swing * 0.3, y + R * 0.24]];
    return `<g opacity="0">${S.anim('opacity', [0, 0, 1, 1, 0.55, 1, 1, 0, 0], { ...o, keys: [0, RISE - 0.02, RISE, 4 + lag * 2, 4.4 + lag * 2, 4.8 + lag * 2, 9.2 + lag, 10.9 + lag, CYCLE].map(k) })}<g>${S.move('translate', path.map(p => `${n1(p[0])} ${n1(p[1])}`), { ...o, keys: [0, ...go.map((_, j) => RISE + (j / 5) * 1.1), 9 + lag, 9.8 + lag, 11 + lag, CYCLE].map(k) })}<circle r="${n1(step * 0.8)}" fill="${C.amber}" fill-opacity=".22"/><circle r="${size}" fill="${i % 4 ? C.hot : C.soft}"/></g></g>`;
  }).join('');
  const dusk = `<circle r="${n1(R * 0.995)}" fill="${C.bg}" opacity="${still ? 0.6 : 0}">${still ? '' : S.anim('opacity', [0, 0, 0.62, 0.62, 0, 0], { ...o, keys: [0, RISE, RISE + 0.9, 9.4, 11.2, CYCLE].map(k) })}</circle>`;
  const rocket = still ? '' : `<g opacity="0">${S.anim('opacity', [0, 1, 1, 0, 0], { ...o, keys: [0, 0.1, RISE - 0.05, RISE + 0.1, CYCLE].map(k) })}<g>${S.move('translate', [...go, 1].map(v => `0 ${n1(R * 1.02 + (up - R * 1.02) * v)}`), { ...o, keys: [...go.map((_, j) => k((j / 5) * RISE)), 1] })}<path d="M0 3v${n1(R * 0.14)}" stroke="${C.amber}" stroke-width="1.4" stroke-opacity=".6" stroke-linecap="round"/><circle r="${n1(R * 0.05)}" fill="url(#spark)"/><circle r="1.8" fill="${C.hot}"/></g></g><g transform="translate(0 ${n1(up)})">${burst(S, R * 0.62, at + RISE, CYCLE, 4, C.amber)}</g>`;
  const spots = [[-1.42, -0.72, 0.3], [1.38, -0.78, 0.34], [-1.5, 0.42, 0.26], [1.44, 0.36, 0.3], [-0.72, -1, 0.22], [0.78, -1, 0.24], [-1.16, 0.86, 0.22], [1.14, 0.88, 0.22], [-1.55, -0.12, 0.2], [1.58, -0.2, 0.2]];
  const show = spots.map(([x, y, r], i) => (still && i % 3 === 2 ? '' : `<g transform="translate(${n1(x * R)} ${n1(y * R)})">${burst(S, r * R, at + RISE + 0.35 + ((i * 3) % 10) * 0.62, 20 / 3, i + 1, colors[i % 3], still)}</g>`)).join('');
  const count = still ? '' : Array.from({ length: 10 }, (_, i) => 10 - i).filter(n => event.from - n >= ready).map(n => { const c = { t: event.from - n, dur: 0.98 }; return `<g opacity="0">${S.anim('opacity', [0, 1, 1, 0], { ...c, keys: [0, 0.08, 0.6, 1] })}<g>${S.move('scale', ['1.5 1.5', '1 1', '.96 .96', '.8 .8'], { ...c, keys: [0, 0.14, 0.6, 1] })}<text class="count" text-anchor="middle" y="${n1(R * 0.24)}">${n}</text></g></g>`; }).join('');
  if (count) S.css(`.count{font-size:${n1(R * 0.8)}px;font-weight:700;fill:${C.hot}}`);
  return { back: '', front: dusk + rocket + stars + show, sky: '', before: count };
}

export function midnights(now, { S, R, still, float, ready }) {
  if (still) return '';
  const year = now.getUTCFullYear();
  return PARTIES.flatMap(([lat, lon, zone], i) => [year, year + 1].map(y => {
    const eve = Date.UTC(y, 0, 1), start = (eve - zoneOffset(new Date(eve), zone) * 60000 - now.getTime()) / 1000, end = start + 3600, t = Math.max(start, ready);
    if (start > 21600 || end < ready) return '';
    const body = [0, 1].map(j => `<g transform="translate(${j ? 7 : -3} ${j ? -13 : -7})">${burst(S, R * (j ? 0.085 : 0.11), t + ((i * 0.37 + j * 1.3) % 2.6), 2.6, i + j * 2, j ? C.soft : C.amber)}</g>`).join('');
    return float(lat, lon, 0, `<g opacity="0">${S.on(t)}${S.off(end)}${body}</g>`);
  })).join('');
}
