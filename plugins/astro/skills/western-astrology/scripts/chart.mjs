#!/usr/bin/env node
// Western natal chart calculator (tropical zodiac, geocentric, of-date ecliptic).
// Usage: node chart.mjs --date 1990-05-15 --time 14:30 --tz Asia/Bangkok --lat 13.7563 --lon 100.5018 [--house placidus|whole-sign|equal] [--json]
import {
  norm360, angDiff, clamp, D2R, R2D, resolveDateTime, formatLocal, fmtUTC,
  tropicalLongitude, longitudeSpeed, obliquityDeg, localSiderealDeg,
  ascendantTropical, midheavenTropical, formatSignDegree, dms, signIndex,
  SIGNS_EN, SIGNS_TH, parseArgs, requireNumber, usageError,
} from './lib/astro-core.mjs';

const USAGE = `Western natal chart (tropical)

Usage:
  node chart.mjs --date YYYY-MM-DD --time HH:MM --tz Asia/Bangkok --lat 13.7563 --lon 100.5018 [options]

Required:
  --date YYYY-MM-DD       Birth date (Gregorian / ค.ศ.; subtract 543 from พ.ศ.)
  --time HH:MM            Birth time, 24h local clock (default 12:00 with warning)
  --tz <IANA zone>        e.g. Asia/Bangkok, America/New_York
  --utc-offset <+HH:MM>   Alternative to --tz when zone is unknown
  --lat <deg>             Latitude, north positive (-90..90)
  --lon <deg>             Longitude, east positive (-180..180)

Options:
  --house placidus|whole-sign|equal   House system (default: placidus, falls back to porphyry above 66 deg lat)
  --json                  Print JSON instead of Markdown
  --help`;

const PLANETS = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
const TH_NAME = { Sun: 'อาทิตย์', Moon: 'จันทร์', Mercury: 'พุธ', Venus: 'ศุกร์', Mars: 'อังคาร', Jupiter: 'พฤหัสบดี', Saturn: 'เสาร์', Uranus: 'ยูเรนัส', Neptune: 'เนปจูน', Pluto: 'พลูโต' };
const ELEM = ['Fire', 'Earth', 'Air', 'Water'];
const ELEM_TH = ['ไฟ', 'ดิน', 'ลม', 'น้ำ'];
const MODE = ['Cardinal', 'Fixed', 'Mutable'];
const MODE_TH = ['จร', 'สถิร', 'ทวิ'];
const RULERS = { Aries: ['Mars'], Taurus: ['Venus'], Gemini: ['Mercury'], Cancer: ['Moon'], Leo: ['Sun'], Virgo: ['Mercury'], Libra: ['Venus'], Scorpio: ['Mars', 'Pluto'], Sagittarius: ['Jupiter'], Capricorn: ['Saturn'], Aquarius: ['Saturn', 'Uranus'], Pisces: ['Jupiter', 'Neptune'] };
const EXALT = { Sun: 'Aries', Moon: 'Taurus', Mercury: 'Virgo', Venus: 'Pisces', Mars: 'Capricorn', Jupiter: 'Cancer', Saturn: 'Libra' };
const OPP_SIGN = (name) => SIGNS_EN[(SIGNS_EN.indexOf(name) + 6) % 12];

const ASPECTS = [
  { name: 'Conjunction', th: 'ร่วม', angle: 0, orb: 8 },
  { name: 'Opposition', th: 'เล็ง', angle: 180, orb: 8 },
  { name: 'Trine', th: 'ตรีโกณ', angle: 120, orb: 8 },
  { name: 'Square', th: 'จัตุรัส', angle: 90, orb: 7 },
  { name: 'Sextile', th: 'ษฐษฏี', angle: 60, orb: 6 },
  { name: 'Quincunx', th: 'กึ่งเล็ง', angle: 150, orb: 3 },
  { name: 'Semisextile', th: 'กึ่งษฐษฏี', angle: 30, orb: 2 },
  { name: 'Semisquare', th: 'กึ่งจัตุรัส', angle: 45, orb: 2 },
  { name: 'Sesquiquadrate', th: 'เซสควิจัตุรัส', angle: 135, orb: 2 },
];

function dignity(planet, sign) {
  if ((RULERS[sign] || []).includes(planet)) return 'Domicile (เจ้าบ้าน)';
  if (EXALT[planet] === sign) return 'Exaltation (สมศรี)';
  if ((RULERS[OPP_SIGN(sign)] || []).includes(planet)) return 'Detriment (ศัตรู)';
  if (EXALT[planet] && OPP_SIGN(EXALT[planet]) === sign) return 'Fall (ทุรพล)';
  return '—';
}

function placidusCusps(date, lat, lon) {
  const eps = obliquityDeg(date) * D2R;
  const phi = lat * D2R;
  const lst = localSiderealDeg(date, lon);
  const mc = midheavenTropical(date, lon);
  const asc = ascendantTropical(date, lat, lon);
  const lambdaFromRA = (ra) => norm360(Math.atan2(Math.sin(ra * D2R), Math.cos(ra * D2R) * Math.cos(eps)) * R2D);
  const decl = (lambda) => Math.asin(Math.sin(eps) * Math.sin(lambda * D2R));
  const semiArc = (lambda) => Math.acos(clamp(-Math.tan(phi) * Math.tan(decl(lambda)), -1, 1)) * R2D;
  const iterate = (start, fn) => {
    let lambda = norm360(start);
    for (let i = 0; i < 40; i++) {
      const next = lambdaFromRA(fn(semiArc(lambda)));
      if (Math.abs(angDiff(next, lambda)) < 1e-8) { lambda = next; break; }
      lambda = next;
    }
    return lambda;
  };
  const c11 = iterate(mc + 30, (sd) => lst + sd / 3);
  const c12 = iterate(mc + 60, (sd) => lst + (2 * sd) / 3);
  const c2 = iterate(asc + 30, (sd) => lst + sd + (180 - sd) / 3);
  const c3 = iterate(asc + 60, (sd) => lst + sd + (2 * (180 - sd)) / 3);
  return {
    system: 'Placidus', cusps: [asc, c2, c3, norm360(mc + 180), norm360(c11 + 180), norm360(c12 + 180), norm360(asc + 180), norm360(c2 + 180), norm360(c3 + 180), mc, c11, c12],
  };
}

function porphyryCusps(date, lat, lon) {
  const mc = midheavenTropical(date, lon);
  const asc = ascendantTropical(date, lat, lon);
  const ic = norm360(mc + 180);
  const arcMCtoAsc = norm360(asc - mc);
  const arcAscToIC = norm360(ic - asc);
  const c11 = norm360(mc + arcMCtoAsc / 3);
  const c12 = norm360(mc + (2 * arcMCtoAsc) / 3);
  const c2 = norm360(asc + arcAscToIC / 3);
  const c3 = norm360(asc + (2 * arcAscToIC) / 3);
  return { system: 'Porphyry (fallback: Placidus undefined at |lat| > 66°)', cusps: [asc, c2, c3, ic, norm360(c11 + 180), norm360(c12 + 180), norm360(asc + 180), norm360(c2 + 180), norm360(c3 + 180), mc, c11, c12] };
}

function houseCusps(system, date, lat, lon) {
  const asc = ascendantTropical(date, lat, lon);
  if (system === 'whole-sign') {
    const start = signIndex(asc) * 30;
    return { system: 'Whole Sign', cusps: Array.from({ length: 12 }, (_, i) => norm360(start + i * 30)) };
  }
  if (system === 'equal') {
    return { system: 'Equal', cusps: Array.from({ length: 12 }, (_, i) => norm360(asc + i * 30)) };
  }
  if (Math.abs(lat) > 66) return porphyryCusps(date, lat, lon);
  return placidusCusps(date, lat, lon);
}

function houseOf(lon, cusps) {
  for (let i = 0; i < 12; i++) {
    const a = cusps[i];
    const span = norm360(cusps[(i + 1) % 12] - a);
    if (norm360(lon - a) < span) return i + 1;
  }
  return 12;
}

function compute(args) {
  const timeGiven = args.time !== undefined && !args.time_unknown;
  const ctx = resolveDateTime({ date: args.date, time: args.time || '12:00', tz: args.tz, utcOffset: args['utc-offset'] });
  const lat = requireNumber(args, 'lat', { min: -90, max: 90, label: 'latitude' });
  const lon = requireNumber(args, 'lon', { min: -180, max: 180, label: 'longitude' });
  const houseSystem = String(args.house || 'placidus').toLowerCase();
  if (!['placidus', 'whole-sign', 'equal'].includes(houseSystem)) throw new Error('--house must be placidus, whole-sign, or equal');
  const date = ctx.date;
  const { system, cusps } = houseCusps(houseSystem, date, lat, lon);
  const asc = ascendantTropical(date, lat, lon);
  const mc = midheavenTropical(date, lon);

  const planets = PLANETS.map((name) => {
    const longitude = tropicalLongitude(name, date);
    const speed = longitudeSpeed(name, date);
    const sign = SIGNS_EN[signIndex(longitude)];
    return {
      name, th: TH_NAME[name], longitude, speed, retrograde: speed < 0,
      sign, signTh: SIGNS_TH[SIGNS_EN.indexOf(sign)], degInSign: longitude % 30,
      element: ELEM[signIndex(longitude) % 4], modality: MODE[signIndex(longitude) % 3],
      house: houseOf(longitude, cusps), dignity: dignity(name, sign),
    };
  });

  const sun = planets[0], moon = planets[1];
  const sunHouse = sun.house;
  const isDay = sunHouse >= 7 && sunHouse <= 12;
  const fortune = norm360(isDay ? asc + moon.longitude - sun.longitude : asc + sun.longitude - moon.longitude);

  const points = [
    { name: 'ASC', label: 'Ascendant (ลัคนา)', longitude: asc },
    { name: 'MC', label: 'Midheaven (เมริเดียน)', longitude: mc },
    { name: 'DSC', label: 'Descendant', longitude: norm360(asc + 180) },
    { name: 'IC', label: 'Imum Coeli', longitude: norm360(mc + 180) },
    { name: 'Fortune', label: 'Lot of Fortune (' + (isDay ? 'day' : 'night') + ')', longitude: fortune },
  ];
  for (const p of points) { p.sign = SIGNS_EN[signIndex(p.longitude)]; p.degInSign = p.longitude % 30; p.house = houseOf(p.longitude, cusps); }

  const bodies = planets.map((p) => ({ name: p.name, longitude: p.longitude })).concat([{ name: 'ASC', longitude: asc }, { name: 'MC', longitude: mc }]);
  const aspects = [];
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i], b = bodies[j];
      const sep = Math.abs(angDiff(a.longitude, b.longitude));
      for (const asp of ASPECTS) {
        let orb = asp.orb;
        const lum = ['Sun', 'Moon'].includes(a.name) || ['Sun', 'Moon'].includes(b.name);
        if (lum && [0, 60, 90, 120, 180].includes(asp.angle)) orb += 2;
        if (['ASC', 'MC'].includes(a.name) || ['ASC', 'MC'].includes(b.name)) orb = Math.min(orb, 6);
        const diff = Math.abs(sep - asp.angle);
        if (diff <= orb) {
          const exact = diff < 1;
          aspects.push({ a: a.name, b: b.name, aspect: asp.name, aspectTh: asp.th, angle: asp.angle, orb: Math.round(diff * 100) / 100, applying: null, exact });
        }
      }
    }
  }
  aspects.sort((x, y) => x.orb - y.orb);

  const elementCounts = Object.fromEntries(ELEM.map((e) => [e, 0]));
  const modeCounts = Object.fromEntries(MODE.map((m) => [m, 0]));
  for (const p of planets) { elementCounts[p.element]++; modeCounts[p.modality]++; }

  return {
    system: 'western', input: { date: args.date, time: args.time || '12:00', timeGiven, tz: ctx.tz, utcOffset: ctx.offsetMinutes, lat, lon },
    utc: date.toISOString(), local: formatLocal(date, ctx), houseSystem: system,
    planets, points, cusps, aspects, elementCounts, modeCounts, dayChart: isDay,
    warnings: timeGiven ? [] : ['ไม่ระบุเวลาเกิด: ใช้ 12:00 ตามค่าเริ่มต้น ตำแหน่งจันทร์ ลัคนา เรือน และมุมสัมพันธ์กับจุดangles ไม่น่าเชื่อถือ'],
  };
}

function renderMarkdown(c) {
  const lines = [];
  lines.push('# Western Natal Chart (ภาพดวงชะตาสากล)');
  lines.push('');
  lines.push('- วันเกิด (local): ' + c.local);
  lines.push('- UTC: ' + fmtUTC(new Date(c.utc)));
  lines.push('- พิกัด: ' + Math.abs(c.input.lat).toFixed(4) + '°' + (c.input.lat >= 0 ? 'N' : 'S') + ', ' + Math.abs(c.input.lon).toFixed(4) + '°' + (c.input.lon >= 0 ? 'E' : 'W'));
  lines.push('- ระบบเรือน: ' + c.houseSystem + ' | Zodiac: Tropical | ' + (c.dayChart ? 'Day chart (เกิดกลางวัน)' : 'Night chart (เกิดกลางคืน)'));
  for (const w of c.warnings) lines.push('- ⚠️ ' + w);
  lines.push('');
  lines.push('## จุดสำคัญ (Angles & Points)');
  lines.push('');
  lines.push('| จุด | ราศี | องศา | ลองจิจูดเต็ม | เรือน |');
  lines.push('| --- | --- | --- | --- | --- |');
  for (const p of c.points) lines.push('| ' + p.name + ' — ' + p.label + ' | ' + p.sign + ' (' + SIGNS_TH[SIGNS_EN.indexOf(p.sign)] + ') | ' + dms(p.longitude, 1) + ' | ' + p.longitude.toFixed(2) + '° | ' + p.house + ' |');
  lines.push('');
  lines.push('## ตำแหน่งดาวเคราะห์ (Planets)');
  lines.push('');
  lines.push('| ดาว | ราศี | องศา | ลองจิจูดเต็ม | ความเร็ว °/วัน | Retrograde | เรือน | ธาตุ | Dignity |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const p of c.planets) lines.push('| ' + p.name + ' (' + p.th + ') | ' + p.sign + ' (' + p.signTh + ') | ' + dms(p.longitude, 1) + ' | ' + p.longitude.toFixed(2) + '° | ' + (p.speed >= 0 ? '+' : '') + p.speed.toFixed(3) + ' | ' + (p.retrograde ? 'R ℞' : '') + ' | ' + p.house + ' | ' + p.element + ' (' + ELEM_TH[ELEM.indexOf(p.element)] + ') | ' + p.dignity + ' |');
  lines.push('');
  lines.push('## เรือน (Houses — ' + c.houseSystem + ')');
  lines.push('');
  lines.push('| เรือน | Cusp |');
  lines.push('| --- | --- |');
  for (let i = 0; i < 12; i++) lines.push('| ' + (i + 1) + ' | ' + formatSignDegree(c.cusps[i], { digits: 1 }) + ' |');
  lines.push('');
  lines.push('## สรุปธาตุและโหมด (Elements & Modalities — นับจากดาว 10 ดวง)');
  lines.push('');
  lines.push('- ธาตุ: ' + Object.entries(c.elementCounts).map(([k, v]) => k + ' (' + ELEM_TH[ELEM.indexOf(k)] + ') ' + v).join(', '));
  lines.push('- โหมด: ' + Object.entries(c.modeCounts).map(([k, v]) => k + ' (' + MODE_TH[MODE.indexOf(k)] + ') ' + v).join(', '));
  lines.push('');
  lines.push('## มุมสัมพันธ์ (Aspects)');
  lines.push('');
  lines.push('| ดาว A | มุม | ดาว B | องศา | Orb | หมายเหตุ |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const a of c.aspects) lines.push('| ' + a.a + ' | ' + a.aspect + ' (' + a.aspectTh + ') | ' + a.b + ' | ' + a.angle + '° | ' + a.orb.toFixed(2) + '° | ' + (a.exact ? 'exact' : '') + ' |');
  lines.push('');
  lines.push('_ตำแหน่งดาวมีความละเอียด ~1 พิลิปดา (astronomy-engine) ไม่รวม Chiron/ดาวเคราะห์น้อย; ราศีเป็นแบบ Tropical_');
  return lines.join('\n');
}

const args = parseArgs();
if (args.help) { console.log(USAGE); process.exit(0); }
try {
  if (!args.date) throw new Error('Missing --date YYYY-MM-DD');
  const chart = compute(args);
  if (args.json) console.log(JSON.stringify(chart, null, 2));
  else console.log(renderMarkdown(chart));
} catch (err) {
  usageError(err.message, USAGE);
}
