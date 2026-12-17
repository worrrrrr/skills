// Shared astronomy + input helpers for the astro plugin skills.
// Runtime: Node 18+ (ESM). Ephemeris: vendored astronomy-engine 2.1.19 (MIT), see ./astronomy.min.js.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const A = require('./astronomy.min.js');
export { A };

export const D2R = Math.PI / 180;
export const R2D = 180 / Math.PI;
export const norm360 = (d) => ((d % 360) + 360) % 360;
export const angDiff = (a, b) => ((a - b + 540) % 360) - 180; // a - b folded to (-180, 180]
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------- time zone / local time handling ----------
function parseOffset(v) {
  if (typeof v === 'number') return Math.round(v * 60);
  const s = String(v).trim();
  const m = /^([+-])?(\d{1,2})(?::?(\d{2}))?$/.exec(s);
  if (!m) throw new Error('Invalid --utc-offset: ' + v + ' (use e.g. +07:00, -05:00, 5.5)');
  const sign = m[1] === '-' ? -1 : 1;
  const mins = Number(m[2]) * 60 + (m[3] ? Number(m[3]) : Math.round(Number('0.' + (m[2].split('.')[1] || '0')) * 60));
  return sign * (m[2].includes('.') ? Math.round(Number(m[2]) * 60) : mins);
}

export function tzOffsetMinutes(tz, utcDate) {
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const parts = Object.fromEntries(dtf.formatToParts(utcDate).filter((p) => p.type !== 'literal').map((p) => [p.type, p.value]));
  const asUTC = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour % 24, +parts.minute, +parts.second);
  return Math.round((asUTC - utcDate.getTime()) / 60000);
}

export function parseDateParts(dateStr, timeStr = '12:00') {
  const dm = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(dateStr || '').trim());
  if (!dm) throw new Error('Invalid --date "' + dateStr + '" (expected YYYY-MM-DD). If the user gave a พ.ศ. year, subtract 543 first.');
  const tm = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(timeStr || '12:00').trim());
  if (!tm) throw new Error('Invalid --time "' + timeStr + '" (expected HH:MM, 24-hour).');
  return { y: +dm[1], mo: +dm[2], d: +dm[3], h: +tm[1], mi: +tm[2], s: tm[3] ? +tm[3] : 0 };
}

// Resolve local wall-clock birth time + zone into a UTC Date.
export function resolveDateTime({ date, time = '12:00', tz, utcOffset }) {
  const p = parseDateParts(date, time);
  const guess = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s);
  if (utcOffset !== undefined && utcOffset !== null && utcOffset !== '') {
    const off = parseOffset(utcOffset);
    return { date: new Date(guess - off * 60000), offsetMinutes: off, tz: null, local: p };
  }
  if (!tz) throw new Error('Provide --tz <IANA zone> (e.g. Asia/Bangkok) or --utc-offset +07:00.');
  let off = tzOffsetMinutes(tz, new Date(guess));
  let utc = guess - off * 60000;
  const off2 = tzOffsetMinutes(tz, new Date(utc));
  if (off2 !== off) { off = off2; utc = guess - off * 60000; }
  return { date: new Date(utc), offsetMinutes: off, tz, local: p };
}

export function fmtOffset(min) {
  const s = min < 0 ? '-' : '+';
  const a = Math.abs(min);
  return s + String(Math.floor(a / 60)).padStart(2, '0') + ':' + String(a % 60).padStart(2, '0');
}

export function formatLocal(date, ctx) {
  const d = date; // Date object
  const off = ctx?.offsetMinutes ?? 0;
  const shifted = new Date(d.getTime() + off * 60000);
  const p = (n, l = 2) => String(n).padStart(l, '0');
  const s = shifted.getUTCFullYear() + '-' + p(shifted.getUTCMonth() + 1) + '-' + p(shifted.getUTCDate()) + ' ' +
    p(shifted.getUTCHours()) + ':' + p(shifted.getUTCMinutes()) + ':' + p(shifted.getUTCSeconds());
  return s + ' (UTC' + fmtOffset(off) + (ctx?.tz ? ', ' + ctx.tz : '') + ')';
}

export function fmtUTC(date) {
  return date.toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC');
}

// ---------- ephemeris ----------

/** Apparent geocentric tropical ecliptic longitude of date (degrees 0..360). */
export function tropicalLongitude(body, date) {
  if (body === 'Sun') return A.SunPosition(date).elon;
  if (body === 'Moon') return A.EclipticGeoMoon(date).lon;
  const b = A.Body[body];
  if (!b) throw new Error('Unknown body: ' + body);
  return A.Ecliptic(A.GeoVector(b, date, true)).elon;
}

export function sunLongitude(date) {
  return A.SunPosition(date).elon;
}

/** Daily motion in degrees/day (negative = retrograde). */
export function longitudeSpeed(body, date) {
  const days = body === 'Moon' ? 0.125 : 0.5;
  const h = days * 86400000;
  const a = tropicalLongitude(body, new Date(date.getTime() - h));
  const b = tropicalLongitude(body, new Date(date.getTime() + h));
  return angDiff(b, a) / (2 * days);
}

/** Mean lunar node (Rahu) tropical longitude, Meeus. */
export function meanNodeLongitude(date) {
  const jd = date.getTime() / 86400000 + 2440587.5;
  const T = (jd - 2451545.0) / 36525;
  return norm360(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - (T * T * T * T) / 60616000);
}

/** True lunar node (Rahu) tropical longitude: ascending zero-crossing of Moon's ecliptic latitude. */
export function trueNodeLongitude(date) {
  const lat = (t) => A.EclipticGeoMoon(t).lat;
  const step = 0.25 * 86400000;
  const end = date.getTime();
  let tHigh = end;
  let lHigh = lat(new Date(tHigh));
  for (let i = 1; i <= 120; i++) {
    const tLow = end - i * step;
    const lLow = lat(new Date(tLow));
    if (lLow <= 0 && lHigh > 0) {
      // ascending crossing between tLow and tHigh
      let lo = tLow, hi = tHigh;
      for (let k = 0; k < 40; k++) {
        const mid = (lo + hi) / 2;
        if (lat(new Date(mid)) <= 0) lo = mid; else hi = mid;
      }
      return A.EclipticGeoMoon(new Date((lo + hi) / 2)).lon;
    }
    tHigh = tLow;
    lHigh = lLow;
  }
  throw new Error('Could not locate lunar node for ' + date.toISOString());
}

export function obliquityDeg(date) {
  return A.e_tilt(A.MakeTime(date)).tobl;
}

/** Local apparent sidereal time in degrees (0..360). lonEast positive east. */
export function localSiderealDeg(date, lonEast) {
  return norm360(A.SiderealTime(date) * 15 + lonEast);
}

/** Tropical ascendant longitude. lonEast positive east. */
export function ascendantTropical(date, latDeg, lonEast) {
  const th = localSiderealDeg(date, lonEast) * D2R;
  const eps = obliquityDeg(date) * D2R;
  const phi = latDeg * D2R;
  const y = Math.cos(th);
  const x = -(Math.sin(th) * Math.cos(eps) + Math.tan(phi) * Math.sin(eps));
  return norm360(Math.atan2(y, x) * R2D);
}

/** Tropical midheaven longitude. */
export function midheavenTropical(date, lonEast) {
  const th = localSiderealDeg(date, lonEast) * D2R;
  const eps = obliquityDeg(date) * D2R;
  return norm360(Math.atan2(Math.sin(th), Math.cos(th) * Math.cos(eps)) * R2D);
}

// ---------- format helpers ----------

export const SIGNS_EN = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
export const SIGNS_TH = ['เมษ', 'พฤษภ', 'เมถุน', 'กรกฎ', 'สิงห์', 'กันย์', 'ตุล', 'พิจิก', 'ธนู', 'มังกร', 'กุมภ์', 'มีน'];
export const signIndex = (lon) => Math.floor(norm360(lon) / 30);

export function dms(lon, digits = 0) {
  const inSign = norm360(lon) % 30;
  let d = Math.floor(inSign);
  const mF = (inSign - d) * 60;
  let m = Math.floor(mF);
  let s = Math.round((mF - m) * 60);
  if (s === 60) { s = 0; m++; }
  if (m === 60) { m = 0; d++; }
  if (digits === 0) return d + '°' + String(m).padStart(2, '0') + "'";
  return d + '°' + String(m).padStart(2, '0') + "'" + String(s).padStart(2, '0') + '"';
}

export function formatSignDegree(lon, { thai = true, digits = 0 } = {}) {
  const i = signIndex(lon);
  return dms(lon, digits) + ' ' + SIGNS_EN[i] + (thai ? ' (' + SIGNS_TH[i] + ')' : '');
}

/** Generic "--key value" / "--flag" parser. */
export function parseArgs(argv = process.argv.slice(2)) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') { out._.push(...argv.slice(i + 1)); break; }
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const eq = key.indexOf('=');
      if (eq >= 0) { out[key.slice(0, eq)] = key.slice(eq + 1); continue; }
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) out[key] = true;
      else { out[key] = next; i++; }
    } else out._.push(a);
  }
  return out;
}

export function requireNumber(args, key, { min = -Infinity, max = Infinity, label = key } = {}) {
  if (args[key] === undefined || args[key] === true) throw new Error('Missing --' + key + ' (' + label + ').');
  const n = Number(args[key]);
  if (!Number.isFinite(n) || n < min || n > max) throw new Error('Invalid --' + key + ': ' + args[key] + ' (' + label + ').');
  return n;
}

export function usageError(msg, usage) {
  console.error('Error: ' + msg + '\n\n' + usage);
  process.exit(1);
}
