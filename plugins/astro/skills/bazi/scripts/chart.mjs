#!/usr/bin/env node
// BaZi (Four Pillars of Destiny) calculator: year/month by solar terms, day/hour pillars, ten gods, hidden stems, five elements, luck cycles (Da Yun).
// Usage: node chart.mjs --date 1990-05-15 --time 14:30 --tz Asia/Bangkok --gender female [--day-boundary 23|0] [--json]
import {
  A, norm360, resolveDateTime, formatLocal, fmtUTC, sunLongitude, formatSignDegree,
  parseArgs, usageError,
} from './lib/astro-core.mjs';

const USAGE = `BaZi (Four Pillars of Destiny — 四柱推命)

Usage:
  node chart.mjs --date YYYY-MM-DD --time HH:MM --tz Asia/Bangkok [--gender male|female] [options]

Required:
  --date YYYY-MM-DD       Birth date (ค.ศ.; subtract 543 from พ.ศ.)
  --time HH:MM            Birth time 24h local (default 12:00 with warning)
  --tz <IANA zone> | --utc-offset +HH:MM

Options:
  --gender male|female    Needed for Luck Cycles (Da Yun / 大運) direction and start age
  --day-boundary 23|0     Day changes at 23:00 (default, Zi hour starts new day) or 00:00 midnight
  --json                  Print JSON instead of Markdown
  --help`;

const STEM_CH = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const STEM_PY = ['Jia', 'Yi', 'Bing', 'Ding', 'Wu', 'Ji', 'Geng', 'Xin', 'Ren', 'Gui'];
const STEM_TH = ['เจี่ย', 'อี้', 'ปิ่ง', 'ติง', 'อู้', 'จี่', 'เกิง', 'ซิน', 'เหริน', 'กุ่ย'];
const STEM_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
const EL_EN = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
const EL_TH = ['ไม้', 'ไฟ', 'ดิน', 'ทอง', 'น้ำ'];
const EL_CH = ['木', '火', '土', '金', '水'];
const BR_CH = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const BR_PY = ['Zi', 'Chou', 'Yin', 'Mao', 'Chen', 'Si', 'Wu', 'Wei', 'Shen', 'You', 'Xu', 'Hai'];
const BR_TH = ['จื่อ', 'โฉ่ว', 'หยิน', 'เหมา', 'เฉิน', 'ซื่อ', 'อู้', 'เว่ย', 'เซิน', 'โหย่ว', 'ซวี', 'ไฮ่'];
const BR_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
const ANIMAL_EN = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
const ANIMAL_TH = ['หนู', 'ฉลู', 'เสือ', 'กระต่าย', 'มังกร', 'งู', 'ม้า', 'แพะ', 'ลิง', 'ไก่', 'หมา', 'หมู'];
const HIDDEN = [[9], [5, 9, 7], [0, 2, 4], [1], [4, 1, 9], [2, 4, 6], [3, 5], [5, 3, 1], [6, 8, 4], [7], [4, 7, 3], [8, 0]];
// month branch order starting at Yin (寅) = month 1; boundary solar longitude of each month start (Jie)
const MONTH_JIE = [315, 345, 15, 45, 75, 105, 135, 165, 195, 225, 255, 285];
const MONTH_EN = ['Yin (1st)', 'Mao (2nd)', 'Chen (3rd)', 'Si (4th)', 'Wu (5th)', 'Wei (6th)', 'Shen (7th)', 'You (8th)', 'Xu (9th)', 'Hai (10th)', 'Zi (11th)', 'Chou (12th)'];
const DAY_MS = 86400000;
const YEAR_DAYS = 365.2425;

function tenGod(dm, other) {
  const dmEl = Math.floor(dm / 2), oEl = Math.floor(other / 2);
  const same = dm % 2 === other % 2;
  if (oEl === dmEl) return same ? '比肩' : '劫財';
  if (oEl === (dmEl + 1) % 5) return same ? '食神' : '傷官';
  if (oEl === (dmEl + 2) % 5) return same ? '偏財' : '正財';
  if (oEl === (dmEl + 3) % 5) return same ? '七殺' : '正官';
  return same ? '偏印' : '正印';
}

function pillar(stem, branch, dmForGod) {
  return {
    stem, branch,
    stemCh: STEM_CH[stem], stemPy: STEM_PY[stem], stemTh: STEM_TH[stem], stemElement: EL_EN[STEM_EL[stem]], stemPolarity: stem % 2 === 0 ? 'Yang' : 'Yin',
    branchCh: BR_CH[branch], branchPy: BR_PY[branch], branchTh: BR_TH[branch], branchElement: EL_EN[BR_EL[branch]], branchAnimal: ANIMAL_EN[branch],
    text: STEM_CH[stem] + BR_CH[branch],
    stemGod: dmForGod === undefined ? null : tenGod(dmForGod, stem),
    hidden: HIDDEN[branch].map((s) => ({ stem: s, ch: STEM_CH[s], py: STEM_PY[s], element: EL_EN[STEM_EL[s]], god: dmForGod === undefined ? null : tenGod(dmForGod, s) })),
    branchGod: dmForGod === undefined ? null : tenGod(dmForGod, HIDDEN[branch][0]),
  };
}

function searchJie(targetLon, fromDate, dir) {
  // dir < 0: latest crossing at or before fromDate; dir > 0: earliest at or after fromDate
  const from = fromDate.getTime();
  if (dir > 0) {
    const t = A.SearchSunLongitude(targetLon, new Date(from), 38);
    return t ? t.date : null;
  }
  let t = A.SearchSunLongitude(targetLon, new Date(from - 38 * DAY_MS), 38);
  if (!t || t.date.getTime() > from + 60000) {
    t = A.SearchSunLongitude(targetLon, new Date(from - 400 * DAY_MS), 38);
    if (!t) t = A.SearchSunLongitude(targetLon, new Date(from - 38 * DAY_MS), 38);
  }
  return t ? t.date : null;
}

function compute(args) {
  const timeGiven = args.time !== undefined && !args.time_unknown;
  const ctx = resolveDateTime({ date: args.date, time: args.time || '12:00', tz: args.tz, utcOffset: args['utc-offset'] });
  const birth = ctx.date;
  const gender = args.gender ? String(args.gender).toLowerCase() : null;
  if (gender && !['male', 'female', 'm', 'f'].includes(gender)) throw new Error('--gender must be male or female');
  const dayBoundary = Number(args['day-boundary'] ?? 23);
  if (![0, 23].includes(dayBoundary)) throw new Error('--day-boundary must be 23 or 0');
  const offMs = ctx.offsetMinutes * 60000;
  const local = new Date(birth.getTime() + offMs);
  const localY = local.getUTCFullYear(), localMo = local.getUTCMonth() + 1, localD = local.getUTCDate(), localH = local.getUTCHours(), localMi = local.getUTCMinutes();

  // --- Year & month by solar terms ---
  const sunLon = sunLongitude(birth);
  const monthOrder = Math.floor(norm360(sunLon - 315) / 30); // 0 = Yin month (from Li Chun)
  const monthBranch = (2 + monthOrder) % 12;
  const prevJieLon = MONTH_JIE[monthOrder];
  const nextJieLon = MONTH_JIE[(monthOrder + 1) % 12];
  const prevJie = searchJie(prevJieLon, birth, -1);
  const nextJie = searchJie(nextJieLon, birth, +1);
  const liChun = A.SearchSunLongitude(315, new Date(Date.UTC(localY, 1, 1)), 40).date;
  const baziYear = birth.getTime() >= liChun.getTime() ? localY : localY - 1;

  const yearStem = ((baziYear - 4) % 10 + 10) % 10;
  const yearBranch = ((baziYear - 4) % 12 + 12) % 12;
  const monthStem = ((yearStem % 5) * 2 + 2 + monthOrder) % 10;

  // --- Day pillar ---
  let jdn = Math.floor(Date.UTC(localY, localMo - 1, localD) / DAY_MS) + 2440588;
  if (dayBoundary === 23 && localH >= 23) jdn += 1;
  const dayStem = (((jdn + 9) % 10) + 10) % 10;
  const dayBranch = (((jdn + 1) % 12) + 12) % 12;

  // --- Hour pillar ---
  const hourBranch = Math.floor(((localH + 1) % 24) / 2);
  const hourStem = ((dayStem % 5) * 2 + hourBranch) % 10;

  const pillars = {
    year: pillar(yearStem, yearBranch, dayStem),
    month: pillar(monthStem, monthBranch, dayStem),
    day: pillar(dayStem, dayBranch, dayStem),
    hour: pillar(hourStem, hourBranch, dayStem),
  };

  // --- Five elements ---
  const dmEl = STEM_EL[dayStem];
  const visibleCounts = EL_EN.map(() => 0);
  for (const k of ['year', 'month', 'day', 'hour']) {
    visibleCounts[STEM_EL[pillars[k].stem]]++;
    visibleCounts[BR_EL[pillars[k].branch]]++;
  }
  const hiddenCounts = EL_EN.map(() => 0);
  for (const k of ['year', 'month', 'day', 'hour']) {
    for (const h of pillars[k].hidden) hiddenCounts[STEM_EL[h.stem]]++;
  }
  const producerEl = (dmEl + 4) % 5;
  const monthEl = BR_EL[monthBranch];
  const seasonalSupport = monthEl === dmEl || monthEl === producerEl;
  const supportScore = visibleCounts[dmEl] + visibleCounts[producerEl] + (seasonalSupport ? 2 : 0) + hiddenCounts[dmEl] * 0.5 + hiddenCounts[producerEl] * 0.5;
  const strength = supportScore >= 5 ? 'Strong (แข็ง)' : supportScore <= 3 ? 'Weak (อ่อน)' : 'Balanced (ค่อนข้างสมดุล)';
  const favorableEls = supportScore > 4.5 ? [(dmEl + 1) % 5, (dmEl + 2) % 5, (dmEl + 3) % 5] : supportScore < 3.5 ? [producerEl, dmEl] : [(dmEl + 1) % 5, (dmEl + 4) % 5];

  // --- Luck cycles (Da Yun) ---
  let luck = null;
  if (gender) {
    const isMale = gender === 'male' || gender === 'm';
    const yangYear = yearStem % 2 === 0;
    const forward = (yangYear && isMale) || (!yangYear && !isMale);
    const startDays = forward ? (nextJie.getTime() - birth.getTime()) / DAY_MS : (birth.getTime() - prevJie.getTime()) / DAY_MS;
    const startYears = startDays / 3;
    const y = Math.floor(startYears);
    const remMonths = (startYears - y) * 12;
    const mo = Math.floor(remMonths);
    const d = Math.round((remMonths - mo) * 30);
    const cycles = [];
    const now = Date.now();
    for (let i = 1; i <= 10; i++) {
      const step = forward ? i : -i;
      const s = (((monthStem + step) % 10) + 10) % 10;
      const b = (((monthBranch + step) % 12) + 12) % 12;
      const p = pillar(s, b, dayStem);
      const ageStart = startYears + (i - 1) * 10;
      const startDate = new Date(birth.getTime() + ageStart * YEAR_DAYS * DAY_MS);
      const endDate = new Date(birth.getTime() + (ageStart + 10) * YEAR_DAYS * DAY_MS);
      cycles.push({ index: i, ...p, ageStart, startDate: startDate.toISOString(), endDate: endDate.toISOString(), current: now >= startDate.getTime() && now < endDate.getTime() });
    }
    luck = { gender: isMale ? 'male' : 'female', forward, startDays, startAgeText: y + ' ปี ' + mo + ' เดือน ' + d + ' วัน', startAgeYears: startYears, cycles };
  }

  // annual pillar for current year (by Li Chun)
  const nowY = new Date().getFullYear();
  const nowLiChun = A.SearchSunLongitude(315, new Date(Date.UTC(nowY, 1, 1)), 40).date;
  const annualYear = new Date().getTime() >= nowLiChun.getTime() ? nowY : nowY - 1;
  const annualStem = ((annualYear - 4) % 10 + 10) % 10, annualBranch = ((annualYear - 4) % 12 + 12) % 12;

  return {
    system: 'bazi', input: { date: args.date, time: args.time || '12:00', timeGiven, tz: ctx.tz, utcOffset: ctx.offsetMinutes, gender, dayBoundary },
    utc: birth.toISOString(), local: formatLocal(birth, ctx), sunLongitude: sunLon,
    solarTerm: { currentJie: { longitude: prevJieLon, time: prevJie.toISOString(), local: formatLocal(prevJie, ctx) }, nextJie: { longitude: nextJieLon, time: nextJie.toISOString(), local: formatLocal(nextJie, ctx) }, liChun: { local: formatLocal(liChun, ctx), utc: liChun.toISOString() } },
    baziYear, zodiac: { en: ANIMAL_EN[yearBranch], th: ANIMAL_TH[yearBranch] }, monthOrder: monthOrder + 1, monthName: MONTH_EN[monthOrder],
    pillars, dayMaster: { stem: dayStem, ch: STEM_CH[dayStem], py: STEM_PY[dayStem], th: STEM_TH[dayStem], element: EL_EN[dmEl], elementTh: EL_TH[dmEl], polarity: dayStem % 2 === 0 ? 'Yang' : 'Yin', tenGodLabel: STEM_PY[dayStem] + ' ' + EL_EN[dmEl] + ' (' + (dayStem % 2 === 0 ? 'Yang' : 'Yin') + ' ' + EL_EN[dmEl] + ')' },
    elements: { visible: Object.fromEntries(EL_EN.map((e, i) => [e, visibleCounts[i]])), hidden: Object.fromEntries(EL_EN.map((e, i) => [e, hiddenCounts[i]])), seasonalSupport, supportScore: Math.round(supportScore * 100) / 100, strengthHeuristic: strength, favorableHeuristic: favorableEls.map((i) => EL_EN[i] + ' (' + EL_TH[i] + ')') },
    luck, annual: { year: annualYear, pillar: pillar(annualStem, annualBranch, dayStem) },
    warnings: timeGiven ? [] : ['ไม่ระบุเวลาเกิด: ใช้ 12:00 เสาชั่วโมงและวัน (กรณีใกล้ 23:00) ไม่น่าเชื่อถือ'],
  };
}

function renderMarkdown(c) {
  const l = [];
  const p = c.pillars;
  l.push('# BaZi Chart (สี่เสาแห่งชะตา — 四柱)');
  l.push('');
  l.push('- วันเกิด (local): ' + c.local);
  l.push('- UTC: ' + fmtUTC(new Date(c.utc)));
  l.push('- ปีจันทรคติจีน (BaZi year): ' + c.baziYear + ' — ปี ' + p.year.stemCh + p.year.branchCh + ' (' + p.year.stemPy + ' ' + p.year.branchPy + ') ราศี ' + c.zodiac.en + ' (' + c.zodiac.th + ')');
  l.push('- เดือนตามสุริยคติ (Jie): เดือนที่ ' + c.monthOrder + ' — ' + c.monthName + ' | สุริยลองจิจูด ณ เกิด: ' + c.sunLongitude.toFixed(2) + '°');
  l.push('- Day boundary: ' + (c.input.dayBoundary === 23 ? '23:00 (เริ่มวันใหม่ที่ชั่วยามจื่อ)' : '00:00') + ' | Gender: ' + (c.input.gender || 'ไม่ระบุ (ไม่มี Da Yun)'));
  for (const w of c.warnings) l.push('- ⚠️ ' + w);
  l.push('');
  l.push('## สี่เสา (Four Pillars)');
  l.push('');
  l.push('| เสา | ก้าน/กิ่ง (Ganzhi) | Pinyin | ธาตุ | Ten God (stem) | ซ่อนเร้น (Hidden stems → Ten God) |');
  l.push('| --- | --- | --- | --- | --- | --- |');
  const rows = [['ปี Year (年)', p.year], ['เดือน Month (月)', p.month], ['วัน Day (日) — Day Master', p.day], ['ชั่วยาม Hour (時)', p.hour]];
  for (const [label, x] of rows) {
    l.push('| ' + label + ' | ' + x.stemCh + x.branchCh + ' | ' + x.stemPy + ' ' + x.branchPy + ' (' + x.branchTh + ' ' + x.branchAnimal + ') | ' + x.stemElement + '/' + x.branchElement + ' | ' + x.stemGod + ' | ' + x.hidden.map((h) => h.ch + ' ' + h.element + ' → ' + h.god).join(', ') + ' |');
  }
  l.push('');
  l.push('## ธาตุเจ้าชะตา (Day Master)');
  l.push('');
  l.push('- **' + c.dayMaster.ch + ' ' + c.dayMaster.py + ' — ' + c.dayMaster.polarity + ' ' + c.dayMaster.element + ' (' + c.dayMaster.elementTh + ')**');
  l.push('- กำลังเจ้าชะตา (heuristic): **' + c.elements.strengthHeuristic + '** — คะแนนสนับสนุน ' + c.elements.supportScore + ' (รองรับตามฤดูกาลเดือน: ' + (c.elements.seasonalSupport ? 'ใช่' : 'ไม่ใช่') + ')');
  l.push('- ธาตุที่เกื้อหนุน (heuristic): ' + c.elements.favorableHeuristic.join(', '));
  l.push('- _heuristic นี้พิจารณาแค่ธาตุใน 8 ตัวอักษร + ฤดูกาล ไม่ได้แทนการวิเคราะห์โครงสร้าง (格局) และธาตุใช้ (用神) แบบมืออาชีพ_');
  l.push('');
  l.push('## สรุปธาตุทั้งห้า (Five Elements)');
  l.push('');
  l.push('| ธาตุ | ไม้ Wood | ไฟ Fire | ดิน Earth | ทอง Metal | น้ำ Water |');
  l.push('| --- | --- | --- | --- | --- | --- |');
  l.push('| ตัวอักษร 8 ตัว (干+支) | ' + EL_EN.map((e) => c.elements.visible[e]).join(' | ') + ' |');
  l.push('| Hidden stems (藏干) | ' + EL_EN.map((e) => c.elements.hidden[e]).join(' | ') + ' |');
  l.push('');
  l.push('## ขอบเขตฤดูกาล (Solar Terms)');
  l.push('');
  l.push('- Jie ก่อนเกิด: ' + c.solarTerm.currentJie.local + ' (สุริยลองจิจูด ' + c.solarTerm.currentJie.longitude + '°)');
  l.push('- Jie ถัดไป: ' + c.solarTerm.nextJie.local + ' (สุริยลองจิจูด ' + c.solarTerm.nextJie.longitude + '°)');
  l.push('- ลี่ชุน (立春) ของปี: ' + c.solarTerm.liChun.local);
  l.push('');
  l.push('## วัฏจักรโชค (Da Yun / 大運)');
  l.push('');
  if (!c.luck) {
    l.push('_ไม่ได้ระบุ --gender จึงคำนวณ Da Yun ไม่ได้ — ถามผู้ใช้หรือรันใหม่ด้วย --gender male|female_');
  } else {
    l.push('- ทิศทาง: ' + (c.luck.forward ? 'ไปข้างหน้า (順行)' : 'ย้อนหลัง (逆行)') + ' | เริ่มต้นอายุ: ' + c.luck.startAgeText + ' (ห่าง Jie ' + c.luck.startDays.toFixed(2) + ' วัน ÷ 3)');
    l.push('');
    l.push('| # | Pillar | Pinyin | Ten God (stem) | Ten God (branch) | อายุเริ่ม | เริ่ม (UTC) | สิ้นสุด (UTC) | ปัจจุบัน |');
    l.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const x of c.luck.cycles) l.push('| ' + x.index + ' | ' + x.text + ' | ' + x.stemPy + ' ' + x.branchPy + ' | ' + x.stemGod + ' | ' + x.branchGod + ' | ' + x.ageStart.toFixed(1) + ' | ' + x.startDate.slice(0, 10) + ' | ' + x.endDate.slice(0, 10) + ' | ' + (x.current ? '◀ ปัจจุบัน' : '') + ' |');
  }
  l.push('');
  l.push('- ปีปัจจุบัน (Li Chun ' + c.annual.year + '): ' + c.annual.pillar.text + ' (' + c.annual.pillar.stemPy + ' ' + c.annual.pillar.branchPy + ') — Ten God (stem): ' + c.annual.pillar.stemGod);
  l.push('');
  l.push('_คำนวณจากสุริยคติจริง (astronomy-engine): ปีเปลี่ยนที่ลี่ชุน, เดือนเปลี่ยนที่ Jie 12 ครั้ง; วันเปลี่ยนที่ 23:00 ตามค่าเริ่มต้น; ใช้เวลานาฬิกาท้องถิ่น (ไม่ปรับ True Solar Time)_');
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
