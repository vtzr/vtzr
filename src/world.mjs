import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { C, EASE, OUT, RAD, esc, falloff, here, n1, n3, num, png, profile, rng, stage, zoneOffset } from './kit.mjs';
import { agenda, celebrate } from './feasts.mjs';
import { midnights } from './newyear.mjs';
import { K, arrival, camera, cross, distances, dot, lightFront, lightYears, lightness, lunarShadow, moonAt, moonFace, orbitSpeed, outline, size as norm, solarAltitude, solarShadow, spheroid, spinSpeed, starsOf, sunAt, unit, wrap } from './physics.mjs';

const LAND = readFileSync(join(here, 'land.txt'), 'utf8').split('\n');
const CATALOGUE = JSON.parse(readFileSync(join(here, 'stars.json'), 'utf8'));
const MARIA = [[33, -16, 18.9], [28, 17.5, 11.1], [8.5, 31, 14.4], [17, 59, 9.2], [-8, 51, 13], [-15, 35, 5.6], [-21, -17, 11.8], [-24, -39, 6.9], [20, -57, 17], [-3, -45, 13], [-10, -23, 5.8], [7, -31, 8.4], [13, 4, 4], [56, -20, 7], [57, 5, 7], [-19, -93, 4.8], [27, 148, 4.5], [-20, 129, 3], [-2, 87, 6], [13, 87, 6]];
const NEAR = [[4.344, -22.4, 'alpha centauri'], [lightYears(546.9759), -110.5, "barnard's star"], [6.503, 20, 'luhman 16'], [7.856, 19.6, 'wolf 359'], [8.304, -85.1, 'lalande 21185'], [8.71, -5.5, 'sirius'], [10.5, 16.4, 'epsilon eridani'], [11.91, -16.6, 'tau ceti'], [16.73, -26.1, 'altair'], [25.04, -13.9, 'vega'], [66.6, 54.3, 'aldebaran']];
const isLand = (lon, lat) => LAND[Math.min(179, Math.max(0, Math.floor(90 - lat)))][((Math.floor(lon + 180) % 360) + 360) % 360] === '1';
const paint = src => src.replace(/(\/\/.*$)|('[^']*')|\b(import|from|const|while)\b|([{}(),.=])|(\w[\w.]*?)(?=\()|([^\s{}(),.='/]+)/g, (m, note, str, key, punct, fn, id) =>
  `<tspan class="${note ? 'd' : str ? 's' : key ? 'd' : punct ? 'f' : fn ? 'h' : ''}">${esc(m)}</tspan>`);

export function world({ stats, now = new Date(), narrow = false, still = false }) {
  const fs = narrow ? 12.5 : 14, lh = narrow ? 19 : 23, W = narrow ? 420 : 960, H = narrow ? 836 : 634;
  const S = stage({ W, H, fs, title: narrow ? 'world.js' : 'vitor@vtzr: ~/world.js', corner: narrow ? 'vitor@vtzr' : `rendered ${now.toISOString().slice(0, 16).replace('T', ' ')} UTC`, still, now });
  const G = narrow ? { x: 210, y: 186, R: 98 } : { x: 694, y: 226, R: 146 };
  const cw = S.cw, gut = narrow ? 30 : 46, X = gut + cw * 1.8, Y = narrow ? 366 : 68, rnd = rng(42);
  const offset = zoneOffset(now, profile.home.zone);

  const YEAR = 31557600000, known = new Date(profile.first), stated = new Date(stats.signal?.first ?? known), first = Math.abs(stated - known) < 129600000 ? known : stated;
  const front = lightFront(first, now, profile.home, { ra: 219.902, dec: -60.834 }), ly = front.years;
  const month = d => `${d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }).toLowerCase()} ${d.getUTCFullYear()}`, since = month(first);
  const event = agenda(now, profile.home.zone), plain = '// still travelling, at the speed of light', party = event.from < 20;
  const code = [
    ['// changing the world one line at a time'],
    ["import { vtzr } from 'brasil/sp'", `since ${profile.since}`],
    [''],
    ['const world = sphere()', '', 'sphere'],
    ['world.add(land)', '', 'land'],
    ['world.add(sun, moon)', 'utc', 'light'],
    ['world.lights(vtzr.commits)', num(stats.commits), 'plot'],
    ['world.pin(vtzr.home)', 'home', 'pin'],
    ['world.spin()', 'one turn in 40s', 'spin'],
    [''],
    ['vtzr.knows', '<tspan class="h b">undefined</tspan>', 'knows'],
    [''],
    ["vtzr.say('hello world')", since, 'say'],
    [party ? event.line : plain, '', 'far'],
  ];

  let t = still ? 0 : 1.7, text = '', bands = [];
  const track = [], cue = {};
  code.forEach(([src, hint, name], i) => {
    const y = Y + i * lh, times = [t];
    bands.push([t, i]);
    const fast = src.startsWith('  ') ? 0.55 : 1;
    for (let k = 1; k <= src.length; k++) {
      const c = src[k - 1];
      t += (0.013 + rnd() * 0.022 + (c === ' ' ? 0.014 : 0) + ('(){}'.includes(c) ? 0.03 : 0)) * fast;
      times.push(t);
    }
    times.forEach((v, k) => track.push([v, X + k * cw + 1, y]));
    text += S.show(times[0], S.text(gut, y, i + 1, 'u', ' text-anchor="end"'));
    const swap = name === 'far' && event.near && !still ? (party ? event.to : event.from) : 0;
    if (src) text += swap ? `<g>${S.off(swap)}${S.typed(X, y, paint(src), times)}</g><g opacity="0">${S.on(swap)}${party ? '' : S.off(event.to)}${S.text(X, y, paint(party ? plain : event.line))}</g>` : S.typed(X, y, paint(src), times);
    if (hint) {
      const hx = X + (src.length + 2) * cw, pre = '<tspan class="f">» </tspan>'.replace('»', '·');
      const inner = hint === 'utc' ? S.text(hx, y, pre) + S.clock(hx + 2 * cw, y, fs, 'd', true) + S.text(hx + 11 * cw, y, 'utc', 'd')
        : hint === 'home' ? S.text(hx, y, pre) + S.clock(hx + 2 * cw, y, fs, 'd', false, offset)
        : S.text(hx, y, pre + `<tspan class="d">${hint}</tspan>`);
      text += S.appear(t + 0.15, inner, 0.5);
    }
    if (name) cue[name] = t + 0.05;
    t += { sphere: 0.75, land: 0.8, light: 3.2, plot: 1.5, pin: 0.8, knows: 0.9, spin: 0.7, say: 1.5, far: 3.4 }[name] ?? (src ? 0.12 : 0.06);
  });
  const codeEnd = t;

  const barY = narrow ? 770 : 570, cmdY = barY + (narrow ? 38 : 40);
  const wcmd = ':w', typeW = [t, t + 0.16, t + 0.3];
  typeW.forEach((v, k) => track.push([v, gut - cw * 2 + 8 + k * cw, cmdY]));
  const saved = t + 0.62, note = `"world" ${num(stats.loc)}L, ${num(stats.commits)}C written`;
  track.push([saved, gut - cw * 2 + 8 + (note.length + 1) * cw, cmdY]);
  const dur = saved - bands[0][0] + 0.01, bandKeys = bands.map(b => (b[0] - bands[0][0]) / dur);
  const editorW = narrow ? W - 24 : 452;
  const cursorline = `<rect x="12" width="${editorW}" height="${lh}" rx="3" fill="${C.amber}" fill-opacity=".055" opacity="0">${S.on(bands[0][0])}${S.anim('y', bands.map(b => n1(Y + b[1] * lh - lh * 0.72)), { t: bands[0][0], dur, keys: bandKeys, mode: 'discrete' })}${S.anim('opacity', [1, 0], { t: codeEnd, dur: 0.5 })}</rect>`;
  const chip = (x, s) => `<rect x="${n1(x)}" y="${n1(barY)}" width="${n1((s.length + 2) * cw)}" height="${lh}" fill="${C.amber}"/>` + S.text(x + cw, barY + lh * 0.72, s, 'k');
  const status = S.appear(still ? 0 : 1.3, `<rect x="12" y="${n1(barY)}" width="${W - 24}" height="${lh}" fill="${C.amber}" fill-opacity=".11"/>`
    + `<g>${S.off(codeEnd)}${chip(12, 'INSERT')}</g>` + S.show(codeEnd, chip(12, 'NORMAL'))
    + S.text(12 + cw * 9.5, barY + lh * 0.72, 'world.js', 's') + `<g>${S.off(saved)}${S.text(12 + cw * 18.5, barY + lh * 0.72, '[+]', 'd')}</g>`
    + (narrow ? '' : S.text(W - 12 - cw * 25, barY + lh * 0.72, 'javascript   utf-8', 'd')) + S.clock(W - 12 - cw * 6, barY + lh * 0.72, fs, 's', false), 0.5);
  const command = `<g>${S.off(saved)}${S.typed(gut - cw * 2 + 6, cmdY, wcmd, typeW)}</g>` + S.show(saved, S.text(gut - cw * 2 + 6, cmdY, `<tspan class="d">"</tspan>world<tspan class="d">"</tspan> <tspan class="h b">${num(stats.loc)}</tspan><tspan class="d">L, </tspan><tspan class="h b">${num(stats.commits)}</tspan><tspan class="d">C written</tspan>`));

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), { R } = G, home = profile.home;
  const TURN = 40, SHEET = 48, spinAt = cue.spin + 0.4, epoch = now.getTime() + (still ? 0 : spinAt * 1000);
  const smooth = (a, b, v) => { const x = clamp((v - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const TILT = 5, cam = camera(TILT), { k: k0, q: q0, look: toView } = cam, tall = outline(TILT), flat = R * tall;
  const sun = sunAt(epoch), noonGap = wrap(home.lon - sun.lon), side = noonGap >= 0 ? -1 : 1, sunSide = side * clamp(Math.abs(noonGap), 58, 122), lon0 = sun.lon - sunSide;
  const cell = 360 / SHEET, pace = 360 / TURN, lead = (Math.ceil((sunSide + 10) / cell) * cell) - sunSide, RAMP = (2 * lead) / pace, loopAt = spinAt + RAMP, creep = TURN / 240;
  const swell = Array.from({ length: 9 }, (_, i) => (i / 8) ** 2 * lead), laps = Array.from({ length: 73 }, (_, i) => lead + i * 5);
  const follow = (attr, f, mode) => (still ? '' : [[swell, { t: spinAt, dur: RAMP }], [laps, { t: loopAt, dur: TURN, repeat: true }]].map(([list, o]) => (attr === 'translate' || attr === 'rotate' ? S.move(attr, list.map(f), o) : S.anim(attr, list.map(f), { ...o, mode, keys: mode ? list.map((_, i) => i / (list.length - 1)) : undefined }))).join(''));
  const whirl = (inner, way = -1) => (still ? `<g>${inner}</g>` : `<g>${S.move('rotate', swell.map(d => n3(way * d)), { t: spinAt, dur: RAMP })}${S.move('rotate', [n3(way * lead), n3(way * (lead + 360 + creep))], { t: loopAt, dur: TURN, repeat: true, sum: true })}${inner}</g>`);
  const moon = moonAt(epoch), moonSide = wrap(moon.ra - sun.ra + sunSide), eye = sun.ra - sunSide, sunLook = d => toView(sun.dec, sunSide + d), moonLook = d => toView(moon.dec, moonSide + d);
  const seen = (v, ra) => { const c = Math.cos(ra * RAD), s = Math.sin(ra * RAD), x = v[0] * c + v[1] * s; return [v[1] * c - v[0] * s, v[2] * q0 - x * k0, v[2] * k0 + x * q0]; };
  const flipbook = (count, frame) => {
    const gap = 360 / count, early = Math.ceil(lead / gap - 1e-6), at = d => spinAt + RAMP * Math.sqrt(clamp(d / lead, 0, 1)), tick = TURN / count;
    let out = '';
    for (let j = still ? 0 : -early; j <= (still ? 0 : count); j++) {
      const angle = still ? 0 : lead + j * gap, from = angle - gap;
      let play = '', shown = 1;
      if (j < 0) { shown = j === -early ? 1 : clamp(-from / gap, 0, 1); if (shown < 1) play += S.anim('opacity', [shown, 1], { t: at(Math.max(0, from)), dur: at(angle) - at(Math.max(0, from)) }); play += S.off(loopAt); }
      if (j === 0 && early) { shown = clamp(-from / gap, 0, 1); if (shown < 1) play += S.anim('opacity', [shown, 1], { t: at(Math.max(0, from)), dur: loopAt - at(Math.max(0, from)) }); }
      if (j > 0) { shown = 0; const a = ((j - 1) * tick) / TURN, b = (j * tick) / TURN, c = Math.min(1, ((j + 1) * tick) / TURN), e = Math.min(1, c + 0.002); play += S.anim('opacity', j === count ? [0, 0, 1] : [0, 0, 1, 1, 0, 0], { t: loopAt, dur: TURN, repeat: true, keys: j === count ? [0, a, 1] : [0, a, b, c, e, 1] }); }
      out += `<g opacity="${n3(shown)}">${play}${frame(angle)}</g>`;
    }
    return out;
  };
  const noonward = unit(seen(sun.vector, eye)), height = v => Math.asin(clamp(dot(v, noonward), -1, 1)) / RAD;

  const local = (lat, lon) => { const a = R * spheroid(lat)[0]; return [a * Math.sin((lon - lon0) * RAD), a * Math.cos((lon - lon0) * RAD)]; };
  const ring = (lat, inner, { lift = 0 } = {}) => {
    const [wide, high] = spheroid(lat), a = R * wide, cut = -a * Math.tan(lat * RAD) * Math.tan(TILT * RAD), pad = 6;
    if (cut >= a) return '';
    const id = S.id('r'), open = cut <= -a, y1 = Math.max(cut, -a - pad);
    if (!open) S.def(`<clipPath id="${id}"><rect x="${n1(-a - 30)}" y="${n1(y1)}" width="${n1(2 * a + 60)}" height="${n1(a + pad - y1)}"/></clipPath>`);
    return `<g transform="translate(0 ${n1(-R * high * q0 + lift)}) scale(1 ${n3(k0)})"${open ? '' : ` clip-path="url(#${id})"`}>${whirl(inner)}</g>`;
  };
  const dots = pts => pts.map(([lat, lon]) => { const [x, y] = local(lat, lon); return `M${n1(x)} ${n1(y)}h0`; }).join('');

  const step = narrow ? 4 : 3, size = narrow ? 2.9 : 3.3, LIFTS = [-0.8, -0.4, 0, 0.4, 0.8], land = [], depth = lat => (90 - lat) / 180;
  let ground = '', mesh = '';
  for (let lat = 87; lat >= -87; lat -= step) {
    const count = Math.max(6, Math.round((360 / step) * Math.cos(lat * RAD))), pts = [];
    for (let i = 0; i < count; i++) {
      const lon = -180 + ((i + 0.5) * 360) / count;
      if (isLand(lon, lat)) { pts.push([lat, lon]); if (lat > -58) land.push([lat, lon]); }
    }
    if (pts.length) {
      const id = S.id('p');
      S.def(`<path id="${id}" class="l" d="${dots(pts)}"/>`);
      ground += S.appear(cue.land + depth(lat) * 0.6, LIFTS.map(lift => ring(lat, `<use href="#${id}"/>`, { lift })).join(''), 0.6);
    }
    const parallel = Math.abs(lat) <= 75 && lat % (narrow ? 20 : 15) === 0, dense = Math.round((narrow ? 90 : 120) * Math.cos(lat * RAD));
    const net = parallel ? Array.from({ length: dense }, (_, i) => [lat, (i * 360) / dense]) : Math.abs(lat) < 76 ? Array.from({ length: 12 }, (_, i) => [lat, i * 30]) : [];
    if (net.length) mesh += S.appear(cue.sphere + depth(lat) * 0.55, [-0.4, 0, 0.4].map(lift => ring(lat, `<path class="g" d="${dots(net)}"/>`, { lift })).join(''), 0.5);
  }

  const res = narrow ? 240 : 340, sphere = (n, fn, normal = (x, y) => [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))]) => png(n, n, (px, py) => {
    const x = ((px + 0.5) / n) * 2 - 1, y = 1 - ((py + 0.5) / n) * 2, q = x * x + y * y, m = q > 0.995 ? Math.sqrt(0.995 / q) : 1;
    return fn(normal(x * m, y * m), Math.sqrt(q));
  });
  const image = (href, r, ry = r) => `<image x="${n1(-r)}" y="${n1(-ry)}" width="${n1(2 * r)}" height="${n1(2 * ry)}" preserveAspectRatio="none" href="${href}"/>`;
  const noon = lightness(30), glowing = Array.from({ length: 1801 }, (_, i) => clamp(lightness(i / 10 - 90) / noon, 0, 1)), ground0 = (x, y) => cam.normal(x, y * tall);
  const lit = v => glowing[Math.round((Math.asin(clamp(v, -1, 1)) / RAD + 90) * 10)], sheet = new Map(), pin2 = v => Math.round(wrap(v) * 100) / 100;
  const plate = angle => {
    const a = pin2(sunSide + angle), flip = a < 0, key = Math.abs(a);
    if (!sheet.has(key)) {
      const ray = toView(sun.dec, key), size = still ? res : narrow ? 88 : 112, id = S.id('o'), gid = S.id('o');
      const wet = sphere(size, n => { const v = dot(n, ray), up = Math.max(0, v), day = lit(v), edge = (1 - n[2]) ** 2.6, w = clamp(day * (0.045 + 0.17 * up + 0.46 * edge) + 0.05 * edge, 0, 1); return [11 + 244 * w, 10 + (140 + 40 * day * up) * w, 8 + (26 * day) * w, 255]; }, ground0);
      const dim = sphere(still ? 200 : 72, n => { const v = dot(n, ray), g = 255 * (0.2 + lit(v) * (0.56 + 0.24 * clamp(v * 1.3, 0, 1))); return [g, g, g, 255]; }, ground0);
      S.def(image(wet, R, flat).replace('<image', `<image id="${id}"`) + image(dim, R, flat).replace('<image', `<image id="${gid}"`)); sheet.set(key, [id, gid]);
    }
    return sheet.get(key).map(id => `<use href="#${id}"${flip ? ' transform="scale(-1 1)"' : ''}/>`);
  };
  const ocean = flipbook(SHEET, a => plate(a)[0]), shade = flipbook(SHEET, a => plate(a)[1]);

  const float = (lat, lon, at, body, { dur = 0.6, power = () => 1 } = {}) => {
    const [wide, high] = spheroid(lat), d0 = lon - lon0, strength = power(toView(lat, d0)), see = d => n3(clamp((toView(lat, d0 + d)[2] + 0.02) / 0.14, 0, 1) * strength);
    const spot = `translate(${n1(R * wide * Math.sin(d0 * RAD))} ${n1(R * wide * Math.cos(d0 * RAD))})`;
    return S.appear(at, `<g opacity="${see(0)}">${follow('opacity', see)}<g transform="translate(0 ${n1(-R * high * q0)}) scale(1 ${n3(k0)})">${whirl(`<g transform="${spot}">${whirl(`<g transform="scale(1 ${n3(1 / k0)})">${body}</g>`, 1)}</g>`)}</g></g>`, dur);
  };

  const days = stats.heatmap.flat(), peak = Math.max(1, ...days), back = lon => (((home.lon - lon) % 360) + 360) % 360, year = [...land].sort((a, b) => back(a[1]) - back(b[1]) || b[0] - a[0]);
  const awake = new Map();
  year.forEach((p, k) => { const d = days.length - 1 - Math.floor((k * days.length) / year.length); if (days[d]) awake.set(d, [...(awake.get(d) || []), p]); });
  const embers = new Map();
  let lights = '', order = 0;
  awake.forEach((pts, d) => {
    const force = Math.sqrt(days[d] / peak), at = cue.plot + (order++ / awake.size) * 1.1, [lat, lon] = pts[Math.floor(pts.length / 2)];
    pts.forEach(p => { const row = embers.get(p[0]) || new Map(), tier = force > 0.6 ? 1 : force > 0.3 ? 0.85 : 0.68; row.set(tier, [...(row.get(tier) || []), p]); embers.set(p[0], row); });
    lights += float(lat, lon, at, `<circle r="${n1((narrow ? 5 : 7) + 9 * force)}" fill="url(#spark)"/>`, { dur: 0.35, power: v => 1 - 0.6 * clamp((height(v) + 6) / 6, 0, 1) });
  });
  embers.forEach((tiers, lat) => { lights += S.appear(cue.plot + depth(lat) * 1.1, LIFTS.map(lift => ring(lat, [...tiers].map(([o, pts]) => `<path class="x" stroke-opacity="${o}" d="${dots(pts)}"/>`).join(''), { lift })).join(''), 0.5); });
  const pin = float(profile.home.lat, profile.home.lon, cue.pin, `<circle r="3.2" fill="${C.hot}"/><circle r="4" fill="none" stroke="${C.soft}" stroke-width="1.4">${S.anim('r', [4, 14], { t: cue.pin, dur: 1.9, repeat: true })}${S.anim('opacity', [0.9, 0], { t: cue.pin, dur: 1.9, repeat: true })}</circle><path d="M4 4l8 8h6" fill="none" stroke="${C.soft}" stroke-opacity=".7"/><rect x="18" y="3" width="${n1(cw * 2 + 9)}" height="17" rx="2" fill="${C.amber}"/>${S.text(22.5, 16, 'me', 'k')}`);

  const SUN = 1.45, MOON = 1.38, sr = (R * 0.17) / sun.au, mr = (R * 0.1 * K.moonMean) / moon.km, spotOf = (v, far) => `${n1(v[0] * far * R)} ${n1(-v[1] * far * R)}`;
  const face = moonFace(epoch), lamp = sun.vector.map((v, i) => v - moon.vector[i]), home0 = moon.vector.map(v => -v);
  const globeOf = (lat, lon) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)], seas = MARIA.map(([lat, lon, r]) => [globeOf(lat, lon), Math.cos(r * RAD), Math.cos(r * 0.7 * RAD)]);
  const mottle = rng(7), craters = Array.from({ length: 34 }, () => { const a = mottle() * 6.283, h = mottle() * 2 - 1, q = Math.sqrt(1 - h * h), s = 0.05 + 0.16 * mottle() ** 3; return [[q * Math.cos(a), q * Math.sin(a), h], s, mottle()]; });
  const moonSkin = (angle, size, solid) => {
    const ra = (eye - angle) * RAD, c0 = Math.cos(ra), s0 = Math.sin(ra), light = unit(seen(lamp, eye - angle)), glow = unit(seen(home0, eye - angle));
    return sphere(size, (n, q) => {
      const x = -k0 * n[1] + q0 * n[2], z = q0 * n[1] + k0 * n[2], p = globeOf(...face([x * c0 - n[0] * s0, x * s0 + n[0] * c0, z]));
      let tone = 0.95;
      for (const [c, s, k] of craters) { const g = Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) / s; if (g < 1.15) tone += g > 0.8 ? 0.1 : -0.08 - 0.08 * k; }
      tone *= 1 - 0.42 * Math.max(...seas.map(([c, outer, inner]) => smooth(outer, inner, dot(p, c))));
      const up = Math.max(0, dot(n, light)), v = 0.05 + 0.05 * Math.max(0, dot(n, glow)) + tone * (0.62 * ((2 * up) / (up + n[2] + 1e-6)) + 0.38 * up) * smooth(0, 0.05, up);
      return [255 * v, 236 * v, 200 * v, solid ? 255 : 255 * clamp((1 - q) * (size / 2) + 0.5, 0, 1)];
    });
  };
  const moonIcon = moonSkin(eye - moon.ra - 180, 64);
  const sunSkin = sphere(narrow ? 72 : 112, (n, q) => {
    const grit = Math.sin(9 * n[0] + 4 * Math.sin(5 * n[1])) * Math.sin(8 * n[1] + 3 * Math.sin(6 * n[0])), v = clamp(0.04 + 0.96 * n[2] ** 0.9 + 0.07 * grit * n[2], 0, 1), mid = Math.min(1, v / 0.55), top = Math.max(0, (v - 0.55) / 0.45);
    return [176 + 79 * mid, 62 + 116 * mid + 66 * top, 4 + 22 * mid + 168 * top ** 1.3, 255 * clamp((1 - q) * (narrow ? 36 : 56) + 0.5, 0, 1)];
  });
  const tag = (x, y, s, extra = '') => S.text(x, y, s, 'tag', ` text-anchor="middle"${extra}`);
  const floor = G.y + R * (narrow ? 1.46 : 1.34) - 10, room = (d, r, own, ownFar, other, otherFar, girth) => { const v = own(d), o = other(d), x = v[0] * ownFar * R, y = -v[1] * ownFar * R + r + 10; return n3(Math.min(clamp((Math.hypot((x - o[0] * otherFar * R) / 1.4, y + o[1] * otherFar * R) - girth - 6) / 8, 0, 1), clamp((Math.hypot(x, y) / R - 1.2) / 0.08, 0, 1), clamp((floor - G.y - y - 6) / 10, 0, 1))); };
  const orbiter = (look, far, r, body, name, at, grow, ...rival) => {
    const layer = (side, inner) => `<g opacity="${side * look(0)[2] > 0 ? 1 : 0}">${follow('opacity', d => (side * look(d)[2] > 0 ? 1 : 0), 'discrete')}<g transform="translate(${spotOf(look(0), far)})">${follow('translate', d => spotOf(look(d), far))}${S.appear(at, inner, grow)}</g></g>`;
    const label = `<g opacity="${room(0, r, look, far, ...rival)}">${follow('opacity', d => room(d, r, look, far, ...rival))}${S.text(0, r + 14, name, 'tag', ' text-anchor="middle"')}</g>`;
    return [-1, 1].map(side => layer(side, `${body}${label}`));
  };
  const [sunBack, sunFront] = orbiter(sunLook, SUN, sr, `<circle r="${n1(sr * 3.6)}" fill="url(#corona)"/>${image(sunSkin, sr)}`, 'sun', cue.light, 0.9, moonLook, MOON, mr);
  const copper = lunarShadow(epoch), discId = S.id('c'); S.def(`<clipPath id="${discId}"><circle r="${n1(mr)}"/></clipPath>`);
  const phases = flipbook(30, a => { const id = S.id('q'); S.def(image(moonSkin(a, still ? 96 : 44, true), mr).replace('<image', `<image id="${id}"`)); return `<use href="#${id}"/>`; });
  const [moonBack, moonFront] = orbiter(moonLook, MOON, mr, `<circle r="${n1(mr * 2.4)}" fill="url(#moonlight)"/><g clip-path="url(#${discId})">${phases}${copper ? `<circle r="${n1(mr)}" fill="#5B1E08" opacity="${n3(copper * 0.85)}"/>` : ''}</g>`, 'moon', cue.light + 1.1, 1.1, sunLook, SUN, sr);
  const trackOf = (dec, far, at, cls) => {
    const half = Math.acos(clamp(-Math.tan(dec * RAD) * (k0 / q0), -1, 1)) / RAD;
    return [[half, 360 - half], [-half, half]].map(([from, to]) => S.appear(at, `<polyline class="${cls}" points="${Array.from({ length: 61 }, (_, i) => spotOf(toView(dec, from + ((to - from) * i) / 60), far).replace(' ', ',')).join(' ')}"/>`, 1.2));
  };
  const [moonTrackBack, moonTrackFront] = trackOf(moon.dec, MOON, cue.light + 1.1, 'o'), [sunTrackBack, sunTrackFront] = trackOf(sun.dec, SUN, cue.light, 'o y');

  const veils = Array.from({ length: 12 }, (_, i) => 1 - i / 12), cast = solarShadow(epoch);
  const umbra = !cast.active ? '' : veils.map((level, index) => {
    const draw = d => {
      const a = unit(seen(cast.axis, eye - d)), m = seen(cast.miss, eye - d), u = unit(cross(a, Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), w = cross(a, u);
      return `M${Array.from({ length: 28 }, (_, i) => {
        const g = (i / 28) * 6.28319, q = cast.outer * level, p = m.map((v, j) => v + q * (u[j] * Math.cos(g) + w[j] * Math.sin(g))), l = Math.max(1, norm(p)), e = p.map((v, j) => v / l + a[j] * Math.sqrt(Math.max(0, 1 - (norm(p) / l) ** 2))), h = e[2] < 0 ? Math.hypot(e[0], e[1]) || 1 : 1;
        return `${n1((e[0] / h) * R)} ${n1((-e[1] / h) * R)}`;
      }).join('L')}z`;
    };
    return `<path d="${draw(0)}" fill="${C.bg}" fill-opacity="${n3(0.06 + 0.012 * index)}">${follow('d', draw)}</path>`;
  }).join('');

  const small = narrow ? 10.5 : 11.5;
  const sw = small * 0.6, stampY = G.y + R * (narrow ? 1.46 : 1.34);
  const HORIZON = -0.8333, minutes = Array.from({ length: 361 }, (_, i) => solarAltitude(home.lat, home.lon, epoch + i * 60000)), word = i => { const h = minutes[i], up = minutes[Math.min(360, i + 1)] > minutes[Math.max(0, i - 1)]; return Math.abs(h - HORIZON) < 0.9 ? (up ? 'sunrise' : 'sunset') : h > HORIZON ? 'day' : h < -6 ? 'night' : up ? 'dawn' : 'dusk'; };
  const spells = []; for (let i = 0; i < 361; i++) if (!spells.length || spells.at(-1)[1] !== word(i)) spells.push([i, word(i)]);
  const start = G.x - sw * 15, words = still ? S.text(start + sw * 23, stampY, word(0), 'u w') : spells.map(([i, w], k) => `<g opacity="${k ? 0 : 1}">${k ? S.on(spinAt + i * 60) : ''}${spells[k + 1] ? S.off(spinAt + spells[k + 1][0] * 60) : ''}${S.text(start + sw * 23, stampY, w, 'u w')}</g>`).join('');
  const stamp = S.appear(cue.light + 1.6, S.text(start, stampY, 'brasil / sp', 'u') + S.clock(start + sw * 13, stampY, small, 'u w', true, offset) + words, 0.8);

  const sayAt = still ? 0 : Math.max(cue.say, loopAt), EVERY = 10, LOOP = TURN, degAt = time => { const v = time - spinAt; return v <= 0 ? 0 : v < RAMP ? lead * (v / RAMP) ** 2 : lead + pace * (v - RAMP); };
  const ripple = (time, rho) => {
    const p = toView(home.lat, home.lon - lon0 + degAt(time)), co = Math.cos(rho), si = Math.sin(rho), flat = Math.max(1e-6, Math.hypot(p[0], p[1]));
    const w = [(-p[0] * p[2]) / flat, (-p[1] * p[2]) / flat, flat], v = [p[1] * w[2] - p[2] * w[1], p[2] * w[0] - p[0] * w[2], p[0] * w[1] - p[1] * w[0]];
    const half = Math.acos(clamp((-p[2] * co) / Math.max(1e-6, flat * si), -1, 1));
    if (half < 0.02) return 'M0 0';
    const spot = g => { const c = Math.cos(g) * si, d = Math.sin(g) * si; return [(p[0] * co + w[0] * c + v[0] * d) * R, -(p[1] * co + w[1] * c + v[1] * d) * R]; };
    const pen = `${n3(si * R)} ${n3(Math.max(0.05, si * Math.abs(p[2]) * R))} ${n3(Math.atan2(-p[1], p[0]) / RAD + 90)} 0 ${p[2] > 0 ? 0 : 1}`;
    return `M${spot(-half).map(v => +v.toFixed(2)).join(' ')}` + [-0.5, 0, 0.5, 1].map(k => `A${pen} ${spot(half * k).map(v => +v.toFixed(2)).join(' ')}`).join('');
  };
  let ripples = '';

  if (!still) for (let j = 0; j < LOOP / EVERY; j++) {
    const t0 = sayAt + j * EVERY, F = 52, len = 1.7, facing = Math.min(...[0, 0.85, 1.7].map(d => Math.abs(toView(home.lat, home.lon - lon0 + degAt(t0 + d))[2])));
    if (facing < 0.34) continue;
    const ks = Array.from({ length: F }, (_, i) => ((i / (F - 1)) * len) / LOOP), frames = ks.map((k, i) => ripple(t0 + k * LOOP, 0.03 + 3 * (i / (F - 1))));
    ripples += `<g opacity="0">${S.anim('opacity', [0, 1, 0.75, 0, 0], { t: t0, dur: LOOP, keys: [0, 0.1 / LOOP, 1.1 / LOOP, len / LOOP, 1], repeat: true })}${[`stroke="${C.amber}" stroke-width="9" stroke-opacity=".2"`, `stroke="${C.soft}" stroke-width="1.4"`].map(look => `<path d="${frames[0]}" fill="none" ${look}>${S.anim('d', [...frames, frames[F - 1]], { t: t0, dur: LOOP, keys: [...ks, 1], mode: 'discrete', repeat: true })}</path>`).join('')}</g>`;
  }

  const STARS = NEAR.map(([far, speed, name]) => [arrival({ ly: far, speed }, first), name]);
  const ahead = STARS.find(k => k[0] > ly) ?? [ly * 1.3, ''], behind = STARS.filter(k => k[0] <= ly).pop(), day = d => new Date(first.getTime() + d * YEAR);
  const x0 = narrow ? 30 : 46, xm = narrow ? 66 : 98, xs = narrow ? 115 : 160, xz = narrow ? 139 : 204, x1 = W - (narrow ? 28 : 44), scale = (x1 - xz) / (ahead[0] * 1.07), px = d => xz + d * scale, midY = narrow ? 708 : 506, amp = narrow ? 20 : 25, headY = narrow ? 654 : 452;
  const weeks = stats.signal?.weeks ?? days.reduce((a, v, i) => { a[Math.floor(i / 7)] = (a[Math.floor(i / 7)] ?? 0) + v; return a; }, []), loud = Math.max(1, ...weeks), frontX = px(ly);
  const wave = weeks.map((v, i) => [px(Math.max(0.012, stats.signal ? ly - (i * 7 + 3.5) / 365.25 : ((weeks.length - i) * 7) / 365.25)), v]).filter(k => k[1]).map(([x, v]) => { const h = 2 + (amp - 2) * (v / loud) ** 0.45; return `M${n1(x)} ${n1(midY - h)}v${n1(h * 2)}`; }).join('');
  const travel = cue.far, TRIP = 2.8, glideX = Array.from({ length: 25 }, (_, i) => { const u = i / 24; return u * u * (3 - 2 * u); });
  const reachAt = d => { const goal = clamp((px(d) - x0) / (frontX - x0), 0, 1); let i = glideX.findIndex(v => v >= goal); if (i < 0) i = 24; return travel + (TRIP * i) / 24; };
  const sweepId = S.id('w');
  S.def(`<clipPath id="${sweepId}"><rect x="${x0 - 4}" y="${midY - amp - 4}" height="${amp * 2 + 8}" width="0">${S.anim('width', glideX.map(v => n1(v * (frontX - x0) + 5)), { t: travel, dur: TRIP })}</rect></clipPath>`);
  const starDot = (d, size, bright) => `<circle cx="${n1(px(d))}" cy="${midY}" r="${size * 4.5}" fill="url(#spark)" fill-opacity="${bright}"/><circle cx="${n1(px(d))}" cy="${midY}" r="${size}" fill="${C.hot}" fill-opacity="${n3(0.45 + bright * 0.55)}"/>`;
  const rule = Array.from({ length: Math.floor(ahead[0] * 1.07) }, (_, i) => `<path d="M${n1(px(i + 1))} ${midY - 3}v6" stroke="${C.dim}" stroke-opacity=".8"/>` + (narrow && i ? '' : S.text(px(i + 1), midY - amp - 7, i ? i + 1 : narrow ? '1 ly' : '1 light year', 'n', ' text-anchor="middle"'))).filter((_, i) => Math.abs(px(i + 1) - frontX) > (narrow ? 60 : 72)).join('');
  const hit = d => { const at = reachAt(d); return `<circle cx="${n1(px(d))}" cy="${midY}" r="4" fill="none" stroke="${C.hot}" stroke-width="1.5" opacity="0">${S.anim('r', [3, 26], { t: at, dur: 1.5, ease: OUT })}${S.anim('opacity', [1, 0], { t: at, dur: 1.5 })}</circle>`; };
  const passed = behind ? S.appear(travel - 0.4, starDot(behind[0], 2.4, 0.35), 0.6) + S.appear(reachAt(behind[0]), starDot(behind[0], 2.8, 1) + S.text(px(behind[0]) + (narrow ? -7 : 3), midY + amp + 17, `<tspan class="s">${behind[1]}</tspan>  ${narrow ? '' : 'reached '}${month(day(behind[0]))}`, 'n', ' text-anchor="end"'), 0.6) + hit(behind[0]) : '';
  const eta = S.appear(travel + 0.2, starDot(ahead[0], 2.4, 0.4) + S.text(Math.min(W - 16, px(ahead[0]) + (narrow ? 20 : 48)), midY + amp + 17, narrow ? ahead[1] : `next, ${ahead[1]}  ${month(day(ahead[0]))}`, 'n', ' text-anchor="end"'), 0.8);
  const nose = `<g opacity="0">${S.fade(travel, 0.3)}<g transform="translate(${still ? n1(frontX) : x0} ${midY})">${still ? '' : S.move('translate', glideX.map(v => `${n1(x0 + v * (frontX - x0))} ${midY}`), { t: travel, dur: TRIP })}<circle r="${narrow ? 11 : 14}" fill="url(#spark)"/><path d="M0 ${-amp - 1}V${amp + 1}" stroke="${C.hot}" stroke-width="1.6"/><circle r="3" fill="${C.hot}"/>${S.appear(travel + 1.15, S.text(0, -amp - 7, 'hello world', 'tag h', ' text-anchor="middle"'), 0.4)}</g></g>`;
  const stop = (x, body, name, far) => S.appear(travel - 0.5, `<g transform="translate(${x} ${midY})">${body}</g>${S.text(x, midY + amp + 17, name, 'n', ' text-anchor="middle"')}${far ? S.text(x, midY - amp - 7, far, 'n', ' text-anchor="middle"') : ''}`, 0.7);
  const gap = distances(now.getTime()), tenths = Math.round((gap.sun / K.c) * 10);
  const im = narrow ? 6.5 : 9.5, is = narrow ? 8 : 12.5;
  const terra = stop(x0, `<circle r="${narrow ? 8 : 10}" fill="${C.bg}"/><circle r="${narrow ? 5.5 : 7}" fill="none" stroke="${C.soft}" stroke-width="1.4"/><circle r="${narrow ? 2.4 : 3}" fill="${C.hot}"/>`, 'me')
    + stop(xm, `<circle r="${im + 3}" fill="${C.bg}"/>${image(moonIcon, im)}`, 'moon', `${(gap.moon / K.c).toFixed(3)}s`)
    + stop(xs, `<circle r="${n1(is * 2.3)}" fill="url(#corona)" fill-opacity=".7"/>${image(sunSkin, is)}`, 'sun', `${Math.floor(tenths / 600)}m ${((tenths % 600) / 10).toFixed(1)}s`)
    + S.appear(travel - 0.5, `<path d="M${xz - (narrow ? 9 : 17)} ${midY + 5}l4-10m2 10l4-10" stroke="${C.dim}" stroke-width="1.2" fill="none"/>`, 0.7);
  const [toMoon, toSun] = [gap.moon / K.c, gap.sun / K.c], leave = travel + TRIP + 0.6, [a0, a1, b0, b1] = [x0 + (narrow ? 8 : 10), xm - im - 3, xm + im + 3, xs - is - 1], CYCLE = Math.ceil((toSun + 6) / 10) * 10;
  const beam = [[0, a0], [toMoon, a1], ...Array.from({ length: 33 }, (_, i) => [toMoon * (toSun / toMoon) ** (i / 32), b0 + ((b1 - b0) * i) / 32]), [CYCLE, b1]], beamKeys = beam.map(v => v[0] / CYCLE), beamAt = { t: leave, dur: CYCLE, keys: beamKeys, repeat: true };
  const photon = still ? '' : `<g opacity="0">${S.anim('opacity', [1, 1, 0, 0], { t: leave, dur: CYCLE, keys: [0, (toSun + 3) / CYCLE, (toSun + 4.5) / CYCLE, 1], repeat: true })}<rect x="${a0}" y="${n1(midY - 0.75)}" height="1.5" width="0" fill="${C.hot}" fill-opacity=".75">${S.anim('width', beam.map(v => (v[1] - a0).toFixed(2)), beamAt)}</rect><g transform="translate(${a0} ${midY})">${S.move('translate', beam.map(v => `${v[1].toFixed(2)} ${midY}`), beamAt)}<circle r="6" fill="url(#spark)"/><circle r="1.8" fill="${C.hot}"/></g></g>`;
  const line = S.appear(travel - 0.5, `<path d="M${x0 + 8} ${midY}H${n1(x1)}" class="o"/>`, 0.8);

  const { km, rate: LIGHT } = front, digits = String(Math.floor(km)).length, size0 = narrow ? 15 : 17, dw = size0 * 0.6;
  let dx = x0 - 6, odo = '';
  const rowId = S.id('c');
  S.def(`<clipPath id="${rowId}"><rect x="${dx - 2}" y="${headY - size0}" width="${n1(dw * (digits * 1.4 + 2))}" height="${n1(size0 * 1.3)}"/></clipPath>`);
  for (let k = digits - 1; k >= 0; k--) {
    const unit = 10 ** k, now0 = Math.floor(km / unit) % 10, true0 = (unit * 10) / LIGHT, calm = still || true0 > 86400, period = true0 < 0.3 ? 0.31 + k * 0.07 : true0;
    odo += calm ? S.text(dx, headY, now0, 'm') : `<text class="m">${Array.from({ length: 10 }, (_, i) => `<tspan x="${n1(dx)}" y="${n1(headY + i * size0 * 2)}">${i}</tspan>`).join('')}<animateTransform attributeName="transform" type="translate" values="${Array.from({ length: 10 }, (_, i) => `0 ${n1(-i * size0 * 2)}`).join(';')}" calcMode="discrete" dur="${+period.toFixed(4)}s" begin="-${+(((km / unit) % 10) / 10 * period).toFixed(4)}s" repeatCount="indefinite"/></text>`;
    dx += dw;
    if (k && k % 3 === 0) { odo += S.text(dx - dw * 0.1, headY, ',', 'm'); dx += dw * 0.8; }
  }
  const reading = S.appear(travel - 0.3, `<g clip-path="url(#${rowId})">${odo}</g>` + S.text(dx + dw * 0.8, headY, `km${narrow ? '' : ' from home'}`, 'd') + S.text(W - (narrow ? 26 : 38), headY, `<tspan class="h b">${ly.toFixed(3)}</tspan><tspan class="d"> ${narrow ? 'ly' : 'light years'}</tspan>`, '', ' text-anchor="end"'), 0.8);
  const strip = `${S.appear(travel - 0.6, `<path d="M12 ${headY - (narrow ? 24 : 27)}H${W - 12}" stroke="${C.line}"/>`)}${reading}${line}${rule ? S.appear(travel - 0.2, rule, 0.9) : ''}${eta}${photon}${terra}<g clip-path="url(#${sweepId})"><path class="v" d="${wave}"/></g>${passed}${nose}`;

  const F = narrow ? 346 : 415, frame = narrow ? [10, 38, 400, G.y + R * 1.24 - 38] : [468, 38, 484, G.y + R * 1.24 - 38], ofDate = starsOf(epoch), bandId = S.id('c'), tilt = Math.abs(k0), hemi = -Math.sign(TILT), top = (F * q0) / tilt, cone = d => top * (Math.tan((45 + Math.abs(TILT) / 2) * RAD) / Math.tan((45 + (hemi * d) / 2) * RAD)) ** tilt;
  const field = CATALOGUE.map(([ra, dec, mag]) => { const [a, d] = ofDate(ra, dec); return [wrap(a - eye + 180) * tilt, cone(d), mag]; }).filter(p => p[1] - top > -210 && p[1] - top < 240);
  const bins = [[-9, 1.5, 2.6, 0.62], [1.5, 2.8, 2, 0.46], [2.8, 3.8, 1.6, 0.32], [3.8, 9, 1.2, 0.2]].map(([a, b, w, o]) => `<path stroke="${C.soft}" stroke-width="${w}" stroke-opacity="${o}" stroke-linecap="round" d="${field.filter(p => p[2] >= a && p[2] < b).flatMap(([t, q]) => [t, t - 360 * tilt].map(g => `M${n1(-q * Math.sin(g * RAD))} ${n1(hemi * q * Math.cos(g * RAD))}h0`)).join('')}"/>`).join('');
  S.def(`<clipPath id="${bandId}"><rect x="${frame[0]}" y="${frame[1]}" width="${frame[2]}" height="${n1(frame[3])}"/></clipPath>`);
  const sweep = still ? bins : `<g>${S.move('rotate', swell.map(d => n3(hemi * d * tilt)), { t: spinAt, dur: RAMP })}${S.move('rotate', [n3(hemi * lead * tilt), n3(hemi * (lead + 360) * tilt)], { t: loopAt, dur: TURN, repeat: true })}${bins}</g>`;
  const heavens = S.appear(cue.sphere, `<g clip-path="url(#${bandId})"><g transform="translate(${G.x} ${n1(G.y - hemi * top)})">${sweep}</g></g>`, 1.4);

  const t0 = now.getTime(), near = distances(t0), soon = distances(t0 + 60000), later = distances(t0 - 60000), HR = R * (narrow ? 1.1 : 1.075), hs = narrow ? 8.6 : 10.4, advance = (hs * 0.6) / HR / RAD, stripId = S.id('c');
  S.def(`<clipPath id="${stripId}"><rect x="${n1(-hs * 0.4)}" y="${n1(-hs)}" width="${n1(hs * 0.8)}" height="${n1(hs * 1.35)}"/></clipPath>`);
  const engrave = (parts, middle, under) => {
    const total = parts.reduce((a, p) => a + p[0].length, 0), radius = under ? HR + hs * 0.72 : HR, dir = under ? -1 : 1; let at = middle - (dir * (total - 1) * advance) / 2, out = '';
    for (const [text, cls, roll] of parts) {
      const xs = [], ys = [], rs = [];
      [...text].forEach((ch, i) => {
        const g = at * RAD, x = radius * Math.sin(g), y = -radius * Math.cos(g), turn = under ? at + 180 : at; at += dir * advance;
        const spin = roll?.(text.length - 1 - i);
        if (spin) out += `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(turn)})"><g clip-path="url(#${stripId})"><text class="${cls} hud" text-anchor="middle">${spin}</text></g></g>`;
        else { const c = Math.cos(turn * RAD), s = Math.sin(turn * RAD); xs.push(n1(x - c * hs * 0.3)); ys.push(n1(y - s * hs * 0.3)); rs.push(n1(turn)); }
        if (spin) { xs.push(null); }
      });
      const keep = [...text].map((c, i) => [c, i]).filter((_, i) => xs[i] !== null), solid = xs.filter(v => v !== null);
      if (keep.length) out += `<text class="${cls} hud" x="${solid.join(' ')}" y="${ys.join(' ')}" rotate="${rs.join(' ')}">${esc(keep.map(k => k[0]).join(''))}</text>`;
    }
    return out;
  };
  const ticker = (value, speed) => {
    const shown = num(Math.floor(value)), digitsOf = shown.replace(/,/g, '').length;
    return [shown, 'h', fromEnd => {
      if (still || shown[shown.length - 1 - fromEnd] === ',') return null;
      const place = shown.slice(shown.length - fromEnd).replace(/,/g, '').length, unitOf = 10 ** place, p = (value / unitOf) % 10, wait = (speed > 0 ? 1 - (p % 1) : p % 1) * unitOf / Math.abs(speed);
      if (place >= digitsOf || wait > 21600) return null;
      const period = (unitOf * 10) / Math.abs(speed), order = Array.from({ length: 10 }, (_, i) => (speed > 0 ? i : 9 - i)), gone = ((speed > 0 ? p : 10 - p) / 10) * period;
      return `${order.map((v, i) => `<tspan x="0" y="${n1(i * hs * 2)}">${v}</tspan>`).join('')}<animateTransform attributeName="transform" type="translate" values="${order.map((_, i) => `0 ${n1(-i * hs * 2)}`).join(';')}" calcMode="discrete" dur="${period.toFixed(5)}s" begin="-${gone.toFixed(5)}s" repeatCount="indefinite"/>`;
    }];
  };
  const turning = (spinSpeed(home.lat, home.alt) * 3600).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), rate = k => (soon[k] - later[k]) / 120;
  const legend = `<g transform="translate(${G.x} ${G.y})">` + S.appear(cue.pin + 0.5, engrave([['spin ', 's'], ['ω r cos φ ', 'd'], [turning, 'h'], [' km/h', 'd']], -45, false), 0.9) + S.appear(cue.light + 2, engrave([['orbit ', 's'], ['√(GM(2/r−1/a)) ', 'd'], [orbitSpeed(epoch).toFixed(2), 'h'], [' km/s', 'd']], 45, false), 0.9)
    + S.appear(cue.light + 1.2, engrave([['sun ', 's'], ticker(near.sun, rate('sun')), [' km', 'd']], 225, true), 0.9) + S.appear(cue.light + 1.6, engrave([['moon ', 's'], ticker(near.moon, rate('moon')), [' km', 'd']], 135, true), 0.9) + '</g>';

  S.def(`<radialGradient id="spark">${falloff(C.amber, 0.75, C.soft)}</radialGradient><radialGradient id="corona">${falloff(C.amber, 0.62, C.soft)}</radialGradient><radialGradient id="moonlight">${falloff(C.soft, 0.16)}</radialGradient><radialGradient id="air"><stop offset=".74" stop-color="${C.amber}" stop-opacity=".34"/><stop offset=".86" stop-color="${C.amber}" stop-opacity=".1"/><stop offset="1" stop-color="${C.amber}" stop-opacity="0"/></radialGradient><clipPath id="disc"><ellipse rx="${R}" ry="${n1(flat)}"/></clipPath>`);
  S.css(`.hud{font-size:${hs}px}.m{font-size:${size0}px;font-weight:700;fill:${C.hot}}.n{font-size:${narrow ? 9.5 : 11}px;fill:${C.dim}}.v{fill:none;stroke:${C.amber};stroke-width:${narrow ? 1.5 : 2.4};stroke-linecap:round}.w{fill:${C.soft}}.tag{font-size:${narrow ? 9.5 : 10.5}px;fill:${C.soft}}.tag.h{fill:${C.hot}}.l{stroke:#FFBE2E;stroke-width:${size};stroke-linecap:round}.x{stroke:${C.hot};stroke-width:${n1(size + 0.5)};stroke-linecap:round}.g{stroke:${C.dim};stroke-opacity:.75;stroke-width:2;stroke-linecap:round}.y{stroke:${C.amber}!important}.o{fill:none;stroke:${C.dim};stroke-opacity:.75;stroke-width:1;stroke-dasharray:.1 5;stroke-linecap:round}`);
  const limb = `<ellipse rx="${R}" ry="${flat.toFixed(2)}" fill="none" stroke="${C.amber}" stroke-opacity=".3" stroke-width="1" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" transform="rotate(-90)">${S.anim('stroke-dashoffset', [1, 0], { t: cue.sphere, dur: 0.9, ease: OUT })}</ellipse>`;
  const dawn = cue.light + 0.5, halo = d => { const v = sunLook(d); return `${n1(v[0] * R * 0.12)} ${n1(-v[1] * R * 0.12)}`; };
  const globe = `<g transform="translate(${G.x} ${G.y})">${sunTrackBack}${moonTrackBack}${sunBack}${moonBack}${S.appear(dawn, `<g transform="translate(${halo(0)})">${follow('translate', halo)}<circle r="${n1(R * 1.2)}" fill="url(#air)"/></g>`, 1.4)}${S.appear(cue.sphere, `<ellipse rx="${R}" ry="${flat.toFixed(2)}" fill="${C.bg}"/>`, 0.6)}<g clip-path="url(#disc)" style="isolation:isolate">${S.appear(dawn, ocean, 1.4)}${mesh}${ground}<g style="mix-blend-mode:multiply">${S.appear(dawn, shade, 1.4)}</g>${umbra}</g>${lights}${ripples}${limb}</g>${legend}<g transform="translate(${G.x} ${G.y})">${pin}${sunTrackFront}${moonTrackFront}${sunFront}${moonFront}</g>`;
  const joy = celebrate(event, { S, R, G, W, narrow, still, top: 36, floor: narrow ? G.y + R * 1.6 : headY - 28 }, cue.spin + 1.2), around = inner => (inner ? `<g transform="translate(${G.x} ${G.y})">${inner}</g>` : '');
  S.end = saved;
  return S.render(heavens + joy.sky + around(joy.back) + globe + around(midnights(now, { S, R, float, still, ready: cue.spin + 1.2 }) + joy.front) + stamp + strip + cursorline + text + status + command + S.cursor(track, saved, fs * 1.35));
}
