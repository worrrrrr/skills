#!/usr/bin/env node
// Vedic (Jyotish) chart calculator: sidereal (Lahiri ayanamsa), whole-sign houses, D1 + D9, Vimshottari dasha.
// Usage: node chart.mjs --date 1990-05-15 --time 14:30 --tz Asia/Bangkok --lat 13.7563 --lon 100.5018 [--node mean|true] [--as-of YYYY-MM-DD] [--json]
import {
  norm360, angDiff, resolveDateTime, formatLocal, fmtUTC,
  tropicalLongitude, trueNodeLongitude, meanNodeLongitude,
  ascendantTropical, formatSignDegree, dms, signIndex, SIGNS_EN, SIGNS_TH,
  parseArgs, requireNumber, usageError,
} from './lib/astro-core.mjs';

const USAGE = `Vedic (Jyotish) chart — sidereal Lahiri, whole-sign houses

Usage:
  node chart.mjs --date YYYY-MM-DD --time HH:MM --tz Asia/Bangkok --lat 13.7563 --lon 100.5018 [options]

Required:
  --date YYYY-MM-DD       Birth date (ค.ศ.; subtract 543 from พ.ศ.)
  --time HH:MM            Birth time 24h local (default 12:00 with warning)
  --tz <IANA zone> | --utc-offset +HH:MM
  --lat <deg> --lon <deg>  N/E positive

Options:
  --node mean|true        Lunar node used for Rahu/Ketu (default: mean, common in Jyotish)
  --as-of YYYY-MM-DD      Date for "current dasha" (default: today)
  --json                  Print JSON instead of Markdown
  --help`;

const NAK_EN = ['Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra', 'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni', 'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha', 'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'];
const NAK_TH = ['อัศวินี', 'ภรณี', 'กฤติกา', 'โรหิณี', 'มฤคศิรา', 'อารทรา', 'ปุนัรวสุ', 'ปุษยะ', 'อัศเลษา', 'มฆา', 'ปูรวผลคุณี', 'อุตรผลคุณี', 'หัสตะ', 'จิตรา', 'สวาติ', 'วิศาขา', 'อนุราธา', 'ชเยษฐา', 'มูล', 'ปูรวาษาฒา', 'อุตราษาฒา', 'ศรวณะ', 'ธนิษฐา', 'ศตภิษัช', 'ปูรวภัทราปทา', 'อุตรภัทราปทา', 'เรวดี'];
const DASHA_LORDS = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
const DASHA_LORDS_TH = { Ketu: 'เกตุ', Venus: 'ศุกร์', Sun: 'อาทิตย์', Moon: 'จันทร์', Mars: 'อังคาร', Rahu: 'ราหู', Jupiter: 'พฤหัสบดี', Saturn: 'เสาร์', Mercury: 'พุธ' };
const DASHA_YEARS = [7, 20, 6, 10, 7, 18, 16, 19, 17];
const YEAR_DAYS = 365.2425;
const NAK_SPAN = 360 / 27; // 13°20'
const BODIES = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const BODY_TH = { Sun: 'อาทิตย์', Moon: 'จันทร์', Mars: 'อังคาร', Mercury: 'พุธ', Jupiter: 'พฤหัสบดี', Venus: 'ศุกร์', Saturn: 'เสาร์', Rahu: 'ราหู', Ketu: 'เกตุ' };

function lahiriAyanamsa(date) {
  const years = 2000 + (date.getTime() - Date.UTC(2000, 0, 1, 12)) / (YEAR_DAYS * 86400000);
  return 23.8531 + 0.0139722 * (years - 2000);
}

function nakshatra(lon) {
  const idx = Math.floor(norm360(lon) / NAK_SPAN) % 27;
  const within = norm360(lon) - idx * NAK_SPAN;
  const pada = Math.floor(within / (NAK_SPAN / 4)) + 1;
  return { index: idx, name: NAK_EN[idx], nameTh: NAK_TH[idx], pada, lord: DASHA_LORDS[idx % 9], fractionElapsed: within / NAK_SPAN };
}

function navamsaSign(lon) {
  const sid = norm360(lon);
  const rashi = Math.floor(sid / 30);
  const withinSign = sid % 30;
  return (rashi * 9 + Math.floor(withinSign / (30 / 9))) % 12;
}

function addYears(date, years) { return new Date(date.getTime() + years * YEAR_DAYS * 86400000); }

function vimshottariBirth(moonLon, birth, asOf) {
  const nak = nakshatra(moonLon);
  const startIdx = nak.index % 9;
  const balanceYears = (1 - nak.fractionElapsed) * DASHA_YEARS[startIdx];
  const firstStart = new Date(birth.getTime() - nak.fractionElapsed * DASHA_YEARS[startIdx] * YEAR_DAYS * 86400000);
  const mahadashas = [];
  let cursor = firstStart;
  for (let i = 0; i < 10; i++) {
    const li = (startIdx + i) % 9;
    const end = addYears(cursor, DASHA_YEARS[li]);
    mahadashas.push({ lord: DASHA_LORDS[li], lordTh: DASHA_LORDS_TH[DASHA_LORDS[li]], years: DASHA_YEARS[li], start: cursor.toISOString(), end: end.toISOString(), startAge: (cursor.getTime() - birth.getTime()) / (YEAR_DAYS * 86400000), balanceAtBirth: i === 0 ? balanceYears : null });
    cursor = end;
  }
  // antardashas for each mahadasha
  for (const md of mahadashas) {
    const mdIdx = DASHA_LORDS.indexOf(md.lord);
    let c = new Date(md.start);
    md.antardashas = [];
    for (let k = 0; k < 9; k++) {
      const li = (mdIdx + k) % 9;
      const dur = (DASHA_YEARS[mdIdx] * DASHA_YEARS[li]) / 120;
      const e = addYears(c, dur);
      md.antardashas.push({ lord: DASHA_LORDS[li], lordTh: DASHA_LORDS_TH[DASHA_LORDS[li]], start: c.toISOString(), end: e.toISOString() });
      c = e;
    }
  }
  const asOfMs = asOf.getTime();
  const currentMD = mahadashas.find((m) => asOfMs >= new Date(m.start).getTime() && asOfMs < new Date(m.end).getTime()) || null;
  let currentAD = null;
  if (currentMD) currentAD = currentMD.antardashas.find((a) => asOfMs >= new Date(a.start).getTime() && asOfMs < new Date(a.end).getTime()) || null;
  return { startLord: DASHA_LORDS[startIdx], balanceYears, mahadashas, currentMD, currentAD };
}

function compute(args) {
  const timeGiven = args.time !== undefined && !args.time_unknown;
  const ctx = resolveDateTime({ date: args.date, time: args.time || '12:00', tz: args.tz, utcOffset: args['utc-offset'] });
  const lat = requireNumber(args, 'lat', { min: -90, max: 90, label: 'latitude' });
  const lon = requireNumber(args, 'lon', { min: -180, max: 180, label: 'longitude' });
  const nodeMode = String(args.node || 'mean').toLowerCase();
  if (!['mean', 'true'].includes(nodeMode)) throw new Error('--node must be mean or true');
  const date = ctx.date;
  const ayanamsa = lahiriAyanamsa(date);
  const nodeTrop = nodeMode === 'true' ? trueNodeLongitude(date) : meanNodeLongitude(date);
  const lagna = norm360(ascendantTropical(date, lat, lon) - ayanamsa);
  const lagnaSign = signIndex(lagna);

  const raw = BODIES.map((b) => ({ name: b, tropical: tropicalLongitude(b, date) }));
  raw.push({ name: 'Rahu', tropical: nodeTrop }, { name: 'Ketu', tropical: norm360(nodeTrop + 180) });

  const planets = raw.map((p) => {
    const sidereal = norm360(p.tropical - ayanamsa);
    const rashi = signIndex(sidereal);
    const d9 = navamsaSign(sidereal);
    const nak = nakshatra(sidereal);
    return {
      name: p.name, nameTh: BODY_TH[p.name], longitude: sidereal, sign: SIGNS_EN[rashi], signTh: SIGNS_TH[rashi],
      degInSign: sidereal % 30, house: ((rashi - lagnaSign + 12) % 12) + 1,
      nakshatra: nak.name, nakshatraTh: nak.nameTh, pada: nak.pada, nakLord: nak.lord,
      navamsaSign: SIGNS_EN[d9], navamsaSignTh: SIGNS_TH[d9], vargottama: d9 === rashi,
      retrograde: p.name === 'Rahu' || p.name === 'Ketu' ? true : null,
    };
  });

  const moon = planets.find((p) => p.name === 'Moon');
  const asOf = args['as-of'] ? new Date(args['as-of'] + 'T12:00:00Z') : new Date();
  const dasha = vimshottariBirth(moon.longitude, date, asOf);

  // basic yogas
  const byHouseFromMoon = (h) => planets.filter((p) => p.name !== 'Moon' && p.name !== 'Rahu' && p.name !== 'Ketu' && ((p.house - moon.house + 12) % 12) + 1 === h);
  const fromMoonHouse = (p) => ((p.house - moon.house + 12) % 12) + 1;
  const jup = planets.find((p) => p.name === 'Jupiter');
  const yogas = [];
  if ([1, 4, 7, 10].includes(fromMoonHouse(jup))) yogas.push({ name: 'Gajakesari Yoga', note: 'Jupiter in kendra (1/4/7/10) from Moon — strength, wisdom, reputation' });
  const sunP = planets.find((p) => p.name === 'Sun');
  const merc = planets.find((p) => p.name === 'Mercury');
  if (sunP.sign === merc.sign) yogas.push({ name: 'Budhaditya Yoga', note: 'Sun + Mercury in same sign — intellect, communication, learning' });
  const mars = planets.find((p) => p.name === 'Mars');
  if (mars.sign === moon.sign) yogas.push({ name: 'Chandra-Mangala Yoga', note: 'Moon + Mars in same sign — drive, earning capacity, emotional intensity' });
  const second = byHouseFromMoon(2).map((p) => p.name);
  const twelfth = byHouseFromMoon(12).map((p) => p.name);
  if (second.length && twelfth.length) yogas.push({ name: 'Durudhara Yoga', note: 'Planets in 2nd and 12th from Moon: ' + second.concat(twelfth).join(', ') });
  else if (second.length) yogas.push({ name: 'Sunapha Yoga', note: 'Planets in 2nd from Moon: ' + second.join(', ') });
  else if (twelfth.length) yogas.push({ name: 'Anapha Yoga', note: 'Planets in 12th from Moon: ' + twelfth.join(', ') });
  else yogas.push({ name: 'Kemadruma (possible)', note: 'No planets in 2nd/12th from Moon (excluding Sun/nodes) — check cancellation rules before concluding' });

  const lagnaLordIdx = lagnaSign; // whole-sign: lord by sign ruler
  const RULER = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Saturn', 'Jupiter'];

  return {
    system: 'vedic', input: { date: args.date, time: args.time || '12:00', timeGiven, tz: ctx.tz, utcOffset: ctx.offsetMinutes, lat, lon, node: nodeMode, asOf: asOf.toISOString().slice(0, 10) },
    utc: date.toISOString(), local: formatLocal(date, ctx), ayanamsa,
    lagna: { longitude: lagna, sign: SIGNS_EN[lagnaSign], signTh: SIGNS_TH[lagnaSign], degInSign: lagna % 30, lord: RULER[lagnaSign], nakshatra: nakshatra(lagna).name, nakshatraTh: nakshatra(lagna).nameTh, pada: nakshatra(lagna).pada },
    moonSign: moon.sign, moonSignTh: moon.signTh, janmaNakshatra: { name: moon.nakshatra, nameTh: moon.nakshatraTh, pada: moon.pada, lord: moon.nakLord }, planets, yogas, dasha, lagnaLord: RULER[lagnaSign],
    warnings: timeGiven ? [] : ['ไม่ระบุเวลาเกิด: ใช้ 12:00 ตำแหน่งจันทร์ ลัคนา เรือน และทักษา/ทศาไม่น่าเชื่อถือ'],
  };
}

function mdTable(d) {
  const l = [];
  l.push('| มหาทศา (Mahadasha) | ปี | เริ่ม | สิ้นสุด | อายุตอนเริ่ม | คงเหลือแรกเกิด |');
  l.push('| --- | --- | --- | --- | --- | --- |');
  for (const m of d.mahadashas) {
    l.push('| ' + m.lord + ' (' + m.lordTh + ') | ' + m.years + ' | ' + m.start.slice(0, 10) + ' | ' + m.end.slice(0, 10) + ' | ' + (m.startAge >= 0 ? m.startAge.toFixed(1) : m.startAge.toFixed(1) + ' (ก่อนเกิด)') + ' | ' + (m.balanceAtBirth !== null ? m.balanceAtBirth.toFixed(2) + ' ปี' : '') + ' |');
  }
  return l;
}

function renderMarkdown(c) {
  const l = [];
  l.push('# Vedic Chart (ดวงชะตาโหราศาสตร์อินเดีย — Jyotish)');
  l.push('');
  l.push('- วันเกิด (local): ' + c.local);
  l.push('- UTC: ' + fmtUTC(new Date(c.utc)));
  l.push('- พิกัด: ' + Math.abs(c.input.lat).toFixed(4) + '°' + (c.input.lat >= 0 ? 'N' : 'S') + ', ' + Math.abs(c.input.lon).toFixed(4) + '°' + (c.input.lon >= 0 ? 'E' : 'W'));
  l.push('- Zodiac: Sidereal (Nirayana) | Ayanamsa: Lahiri ≈ ' + c.ayanamsa.toFixed(4) + '° | Houses: Whole sign (Bhava = Rashi) | Node: ' + c.input.node);
  l.push('- As-of date สำหรับทศาปัจจุบัน: ' + c.input.asOf);
  for (const w of c.warnings) l.push('- ⚠️ ' + w);
  l.push('');
  l.push('## ลัคนาและจันทร์ (Lagna & Chandra)');
  l.push('');
  l.push('- ลัคนา (Lagna / Ascendant): ' + formatSignDegree(c.lagna.longitude, { digits: 1 }) + ' — ลัคนาธิปติ: ' + c.lagna.lord + ' | Lagna Nakshatra: ' + c.lagna.nakshatra + ' (' + c.lagna.nakshatraTh + ') pada ' + c.lagna.pada);
  l.push('- จันทร์ราศี (Janma Rashi / Moon sign): ' + c.moonSign + ' (' + c.moonSignTh + ')');
  l.push('- ดาวเกิด (Janma Nakshatra): ' + c.janmaNakshatra.name + ' (' + c.janmaNakshatra.nameTh + ') pada ' + c.janmaNakshatra.pada + ' — เจ้าเรือนนักษัตร: ' + c.janmaNakshatra.lord);
  l.push('');
  l.push('## ตำแหน่งดาว (Grahas — D1 Rashi)');
  l.push('');
  l.push('| ดาว | ราศี (D1) | องศา | องศาเต็ม (sidereal) | เรือน | นักษัตร | ฤกษ์ที่ (pada) | เจ้าเรือนฤกษ์ | D9 Navamsa | หมายเหตุ |');
  l.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const p of c.planets) {
    l.push('| ' + p.name + ' (' + p.nameTh + ') | ' + p.sign + ' (' + p.signTh + ') | ' + dms(p.longitude, 1) + ' | ' + p.longitude.toFixed(2) + '° | ' + p.house + ' | ' + p.nakshatra + ' (' + p.nakshatraTh + ') | ' + p.pada + ' | ' + p.nakLord + ' | ' + p.navamsaSign + ' (' + p.navamsaSignTh + ') | ' + (p.retrograde ? 'R ℞' : '') + (p.vargottama ? ' Vargottama' : '') + ' |');
  }
  l.push('');
  l.push('## โยคะเบื้องต้น (Selected Yogas — base checks only)');
  l.push('');
  for (const y of c.yogas) l.push('- **' + y.name + '** — ' + y.note);
  l.push('');
  l.push('## ทศาวิมศอตตรี (Vimshottari Dasha)');
  l.push('');
  l.push('- ดาวเริ่มต้น: ' + c.dasha.startLord + ' | ทศาคงเหลือแรกเกิด: ' + c.dasha.balanceYears.toFixed(2) + ' ปี');
  if (c.dasha.currentMD) l.push('- **ทศาปัจจุบัน (as of ' + c.input.asOf + '): ' + c.dasha.currentMD.lord + ' (' + c.dasha.currentMD.lordTh + ') มหาทศา' + (c.dasha.currentAD ? ' / ' + c.dasha.currentAD.lord + ' (' + c.dasha.currentAD.lordTh + ') อันตรทศา' : '') + '**');
  l.push('');
  l.push(...mdTable(c.dasha));
  if (c.dasha.currentMD) {
    l.push('');
    l.push('### อันตรทศา (Antardashas) ในมหาทศาปัจจุบัน — ' + c.dasha.currentMD.lord);
    l.push('');
    l.push('| อันตรทศา | เริ่ม | สิ้นสุด |');
    l.push('| --- | --- | --- |');
    for (const a of c.dasha.currentMD.antardashas) l.push('| ' + a.lord + ' (' + a.lordTh + ') | ' + a.start.slice(0, 10) + ' | ' + a.end.slice(0, 10) + ' |');
  }
  l.push('');
  l.push('_Ayanamsa Lahiri เป็นสูตรประมาณเชิงเส้น (±~30"): หากจุดใดอยู่ใกล้ขอบราศี/นักษัตร/ภพ ให้ตรวจซ้ำด้วยซอฟต์แวร์มาตรฐาน; ค่า D9 และทศาคำนวณจากลองจิจูด sidereal เดียวกัน_');
  return l.join('\n');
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
