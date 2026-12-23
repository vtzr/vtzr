import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as A from './astronomy.mjs';

export const RAD = Math.PI / 180;
export const K = {
  c: 299792.458, au: 149597870.7, year: 31557600, day: 86400,
  earthA: 6378.137, earthF: 1 / 298.257223563, omega: 7.292115e-5,
  gmSun: 132712440041.93938, gmEarth: 398600.435507, gmMoon: 4902.800118, j2: 1.0826359e-3,
  sunR: 695700, moonR: 1737.4, moonMean: 385000.6, lb: 1.550519768e-8, ttMinusUtc: 69.184,
};

A.SetDeltaTFunction(() => K.ttMinusUtc);

const D = 180 / Math.PI, mod = (v, m = 360) => ((v % m) + m) % m;
export const wrap = v => mod(v + 180) - 180;
const time = ms => A.MakeTime(new Date(ms));
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const size = v => Math.hypot(...v);
export const unit = v => { const l = size(v); return v.map(x => x / l); };
const list = v => [v.x, v.y, v.z];
const polar = v => { const r = size(v); return { ra: mod(Math.atan2(v[1], v[0]) * D), dec: Math.asin(v[2] / r) * D, r }; };
const ofDate = (v, t) => list(A.RotateVector(A.Rotation_EQJ_EQD(t), v));

export const siderealAngle = ms => A.SiderealTime(time(ms)) * 15;

export function sunAt(ms) {
  const t = time(ms), v = ofDate(A.GeoVector(A.Body.Sun, t, true), t), p = polar(v);
  return { ...p, au: p.r, km: p.r * K.au, vector: v.map(x => x * K.au), lon: wrap(p.ra - siderealAngle(ms)) };
}

export function moonAt(ms) {
  const t = time(ms), v = ofDate(A.GeoMoon(t), t), p = polar(v);
  return { ...p, km: p.r * K.au, vector: v.map(x => x * K.au), lon: wrap(p.ra - siderealAngle(ms)) };
}

export const solarAngle = ms => mod(siderealAngle(ms) - sunAt(ms).ra);

export function solarAltitude(lat, lon, ms) {
  const s = sunAt(ms), h = (lon - s.lon) * RAD;
  return Math.asin(Math.sin(lat * RAD) * Math.sin(s.dec * RAD) + Math.cos(lat * RAD) * Math.cos(s.dec * RAD) * Math.cos(h)) * D;
}

const LUX = [[20, 3.74, 3.97, -4.07, 1.47], [5, 3.05, 13.28, -45.98, 64.33], [-0.8, 2.88, 22.26, -207.64, 1034.3], [-5, 2.88, 21.81, -258.11, -858.36], [-12, 2.7, 12.17, -431.69, -1899.83], [-18, 13.84, 262.72, 1447.42, 2797.93]];
export function illuminance(altitude) {
  const h = Math.min(90, altitude), row = LUX.find(k => h >= k[0]);
  if (!row) return 6e-4;
  const x = h / 90;
  return 10 ** (row[1] + row[2] * x + row[3] * x * x + row[4] * x ** 3);
}
const FULL = illuminance(90);
export function lightness(altitude) {
  const y = illuminance(altitude) / FULL;
  return y > 216 / 24389 ? 1.16 * Math.cbrt(y) - 0.16 : (y * 24389) / 2700;
}

const E2 = K.earthF * (2 - K.earthF);
export function spheroid(lat) {
  const n = 1 / Math.sqrt(1 - E2 * Math.sin(lat * RAD) ** 2);
  return [n * Math.cos(lat * RAD), n * (1 - E2) * Math.sin(lat * RAD)];
}
export const outline = tilt => Math.sqrt(Math.sin(tilt * RAD) ** 2 + ((1 - K.earthF) * Math.cos(tilt * RAD)) ** 2);

export function camera(tilt) {
  const k = Math.sin(tilt * RAD), q = Math.cos(tilt * RAD), kappa = 1 / (1 - K.earthF) ** 2 - 1;
  const look = (lat, angle) => {
    const a = angle * RAD, c = Math.cos(lat * RAD), s = Math.sin(lat * RAD);
    return [c * Math.sin(a), s * q - c * k * Math.cos(a), s * k + c * q * Math.cos(a)];
  };
  const normal = (x, y) => {
    const a = 1 + kappa * k * k, b = 2 * kappa * y * q * k, c = x * x + y * y * (1 + kappa * q * q) - 1;
    const z = (-b + Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a), axis = kappa * (y * q + z * k);
    return unit([x, y + axis * q, z + axis * k]);
  };
  return { k, q, look, normal };
}

export const compress = rho => (rho <= 1 ? rho : 1 + 0.3186 * Math.log10(rho) ** 0.3056);

export function moonFace(ms) {
  const t = time(ms), axis = A.RotationAxis(A.Body.Moon, t), w = axis.spin * RAD, node = (axis.ra * 15 + 90) * RAD;
  const north = list(axis.north), q = [Math.cos(node), Math.sin(node), 0], e = cross(north, q);
  const prime = q.map((v, i) => v * Math.cos(w) + e[i] * Math.sin(w)), spin = A.Rotation_EQJ_EQD(t);
  const turn = v => list(A.RotateVector(spin, new A.Vector(v[0], v[1], v[2], t)));
  const x = turn(prime), z = turn(north), y = cross(z, x);
  return v => [Math.asin(Math.max(-1, Math.min(1, dot(v, z)))) * D, Math.atan2(dot(v, y), dot(v, x)) * D];
}

export function solarShadow(ms) {
  const s = sunAt(ms).vector, m = moonAt(ms).vector, axis = unit(m.map((v, i) => v - s[i])), along = dot(m, axis);
  const miss = m.map((v, i) => (v - axis[i] * along) / K.earthA), gap = size(m.map((v, i) => v - s[i])), reach = -along;
  const outer = (K.moonR + ((K.sunR + K.moonR) / gap) * reach) / K.earthA, inner = (K.moonR - ((K.sunR - K.moonR) / gap) * reach) / K.earthA;
  return { axis: axis.map(v => -v), miss, gamma: size(miss), outer, inner, active: along < 0 && size(miss) < 1 + outer };
}

export function lunarShadow(ms) {
  const s = sunAt(ms), m = moonAt(ms).vector, axis = unit(s.vector.map(v => -v)), along = dot(m, axis);
  if (along < 0) return 0;
  const off = size(m.map((v, i) => v - axis[i] * along)), umbra = 1.02 * K.earthA - ((K.sunR - K.earthA) / s.km) * along;
  return Math.max(0, Math.min(1, (umbra + K.moonR - off) / (2 * K.moonR)));
}

const place = (home, ms) => {
  const t = time(ms), b = A.BaryState(A.Body.Earth, t), o = A.ObserverState(t, new A.Observer(home.lat, home.lon, 0), false);
  return { at: [b.x + o.x, b.y + o.y, b.z + o.z].map(v => v * K.au), v: [b.vx + o.vx, b.vy + o.vy, b.vz + o.vz].map(v => (v * K.au) / K.day) };
};

export function lightFront(first, now, home, toward) {
  const c = Math.cos(toward.dec * RAD), n = [c * Math.cos(toward.ra * RAD), c * Math.sin(toward.ra * RAD), Math.sin(toward.dec * RAD)];
  const seconds = ((now - first) / 1000) * (1 + K.lb), a = place(home, first.getTime()), b = place(home, now.getTime());
  const r = size(a.at), far = K.c * seconds, delay = ((2 * K.gmSun) / K.c ** 3) * Math.log((2 * far) / (r + dot(a.at, n)));
  const path = K.c * (seconds - delay), to = a.at.map((v, i) => v + n[i] * path - b.at[i]), km = size(to);
  return { km, rate: K.c * (1 + K.lb) - dot(unit(to), b.v), years: path / (K.c * K.year), delay };
}

const EPOCH = Date.UTC(2016, 0, 1, 12);
export const arrival = (star, first) => {
  const beta = star.speed / K.c, since = (first - EPOCH) / 1000 / K.year;
  return (star.ly + beta * since) / (1 - beta);
};
export const lightYears = parallax => (648000 / Math.PI / (parallax / 1000)) * (K.au / (K.c * K.year));

export function starsOf(ms) {
  const t = time(ms), turn = A.Rotation_EQJ_EQD(t);
  return (ra, dec) => { const c = Math.cos(dec * RAD), p = polar(list(A.RotateVector(turn, new A.Vector(c * Math.cos(ra * RAD), c * Math.sin(ra * RAD), Math.sin(dec * RAD), t)))); return [p.ra, p.dec]; };
}

const TABLE = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'ephemeris.json'), 'utf8'));
const refine = ({ step, unit: scale, fix }, ms) => {
  const x = (ms / 1000 - TABLE.start) / step, i = Math.floor(x) - 3;
  if (i < 0 || i + 8 > fix.length) return 0;
  let sum = 0;
  for (let a = 0; a < 8; a++) { let w = 1; for (let b = 0; b < 8; b++) if (a !== b) w *= (x - i - b) / (a - b); sum += w * fix[i + a]; }
  return sum * scale;
};
export function distances(ms) {
  const s = A.GeoVector(A.Body.Sun, time(ms), false);
  return { sun: size(list(s)) * K.au + refine(TABLE.sun, ms), moon: moonAt(ms).km + refine(TABLE.moon, ms) };
}
export function orbitSpeed(ms) {
  const e = A.BaryState(A.Body.Earth, time(ms)), s = A.BaryState(A.Body.Sun, time(ms));
  return (Math.hypot(e.vx - s.vx, e.vy - s.vy, e.vz - s.vz) * K.au) / K.day;
}
export const spinSpeed = (lat, alt = 0) => K.omega * (K.earthA * spheroid(lat)[0] + alt * Math.cos(lat * RAD));
