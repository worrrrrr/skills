#!/usr/bin/env node
// Human Design bodygraph calculator: 13 activations at birth (Personality) and 88 solar degrees before birth (Design), gates/lines/colors/tones, channels, defined centers, type, authority, profile, definition, incarnation cross.
// Usage: node chart.mjs --date 1990-05-15 --time 14:30 --tz Asia/Bangkok [--node true|mean] [--json]
import {
  norm360, angDiff, resolveDateTime, formatLocal, fmtUTC,
  tropicalLongitude, sunLongitude, trueNodeLongitude, meanNodeLongitude,
  parseArgs, usageError,
} from './lib/astro-core.mjs';

const USAGE = `Human Design bodygraph

Usage:
  node chart.mjs --date YYYY-MM-DD --time HH:MM --tz Asia/Bangkok [options]

Required:
  --date YYYY-MM-DD       Birth date (ค.ศ.; subtract 543 from พ.ศ.)
  --time HH:MM            Birth time 24h local (default 12:00 with warning; HD is very time-sensitive)
  --tz <IANA zone> | --utc-offset +HH:MM

Options:
  --node true|mean        Lunar node used for North/South Node (default: true — standard in most HD software)
  --json                  Print JSON instead of Markdown
  --help`;

const DAY_MS = 86400000;
const GATE_ORDER = [41, 19, 13, 49, 30, 55, 37, 63, 22, 36, 25, 17, 21, 51, 42, 3, 27, 24, 2, 23, 8, 20, 16, 35, 45, 12, 15, 52, 39, 53, 62, 56, 31, 33, 7, 4, 29, 59, 40, 64, 47, 6, 46, 18, 48, 57, 32, 50, 28, 44, 1, 43, 14, 34, 9, 5, 26, 11, 10, 58, 38, 54, 61, 60];
const WHEEL_START = 302.0; // 2°00' Aquarius tropical = start of Gate 41
const GATE_ARC = 360 / 64; // 5.625°
const LINE_ARC = GATE_ARC / 6;
const CENTERS = {
  Head: { th: 'หัว (Head)', gates: [64, 61, 63] },
  Ajna: { th: 'อัชนา (Ajna)', gates: [47, 24, 4, 17, 43, 11] },
  Throat: { th: 'ลำคอ (Throat)', gates: [62, 23, 56, 35, 12, 45, 33, 8, 31, 20, 16] },
  G: { th: 'ตัวตน (G / Identity)', gates: [1, 13, 25, 46, 2, 15, 10, 7] },
  Heart: { th: 'หัวใจ/อัตตา (Heart / Ego)', gates: [21, 40, 26, 51] },
  SolarPlexus: { th: 'สุริยะประสาท/อารมณ์ (Solar Plexus)', gates: [36, 22, 37, 6, 49, 55, 30] },
  Sacral: { th: 'ซาครัล (Sacral)', gates: [5, 14, 29, 59, 9, 3, 42, 27, 34] },
  Spleen: { th: 'ม้าม (Spleen)', gates: [48, 57, 44, 50, 32, 28, 18] },
  Root: { th: 'ราก (Root)', gates: [53, 60, 52, 19, 39, 41, 58, 38, 54] },
};
const GATE_CENTER = {};
for (const [c, info] of Object.entries(CENTERS)) for (const g of info.gates) GATE_CENTER[g] = c;
const CHANNELS = [
  [1, 8, 'Inspiration'], [2, 14, 'The Beat'], [3, 60, 'Mutation'], [4, 63, 'Logic'], [5, 15, 'Rhythm'], [6, 59, 'Mating'],
  [7, 31, 'The Alpha'], [9, 52, 'Concentration'], [10, 20, 'Awakening'], [10, 34, 'Exploration'], [10, 57, 'Perfected Form'],
  [11, 56, 'Curiosity'], [12, 22, 'Openness'], [13, 33, 'The Prodigal'], [16, 48, 'The Wavelength'], [17, 62, 'Acceptance'],
  [18, 58, 'Judgment'], [19, 49, 'Synthesis'], [20, 34, 'Charisma'], [20, 57, 'The Brainwave'], [21, 45, 'Money'],
  [23, 43, 'Structuring'], [24, 61, 'Awareness'], [25, 51, 'Initiation'], [26, 44, 'Surrender'], [27, 50, 'Preservation'],
  [28, 38, 'Struggle'], [29, 46, 'Discovery'], [30, 41, 'Recognition'], [32, 54, 'Transformation'], [34, 57, 'Power'],
  [35, 36, 'Transitoriness'], [37, 40, 'Community'], [39, 55, 'Emoting'], [42, 53, 'Maturation'], [47, 64, 'Abstraction'],
];
const BODY_TH = { Sun: 'อาทิตย์', Earth: 'โลก', Moon: 'จันทร์', 'North Node': 'ราหู (North Node)', 'South Node': 'เกตุ (South Node)', Mercury: 'พุธ', Venus: 'ศุกร์', Mars: 'อังคาร', Jupiter: 'พฤหัสบดี', Saturn: 'เสาร์', Uranus: 'ยูเรนัส', Neptune: 'เนปจูน', Pluto: 'พลูโต' };

function gateInfo(lon) {
  const x = norm360(lon - WHEEL_START);
  const gatePos = Math.floor(x / GATE_ARC) % 64;
  const gate = GATE_ORDER[gatePos];
  const withinGate = x - gatePos * GATE_ARC;
  const line = Math.floor(withinGate / LINE_ARC) + 1;
  const withinLine = withinGate - (line - 1) * LINE_ARC;
  const color = Math.floor(withinLine / (LINE_ARC / 6)) + 1;
  const withinColor = withinLine - (color - 1) * (LINE_ARC / 6);
  const tone = Math.floor(withinColor / (LINE_ARC / 36)) + 1;
  const withinTone = withinColor - (tone - 1) * (LINE_ARC / 36);
  const base = Math.min(5, Math.floor(withinTone / (LINE_ARC / 180)) + 1);
  return { gate, line, color, tone, base, center: GATE_CENTER[gate], longitude: norm360(lon) };
}

function findDesignTime(birth) {
  const target = norm360(sunLongitude(birth) - 88);
  const f = (t) => angDiff(sunLongitude(new Date(t)), target);
  let lo = birth.getTime() - 96 * DAY_MS;
  let hi = birth.getTime() - 78 * DAY_MS;
  if (f(lo) > 0 || f(hi) < 0) throw new Error('Could not bracket design time (88° solar arc before birth)');
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < 0) lo = mid; else hi = mid;
  }
  return new Date((lo + hi) / 2);
}

function compute(args) {
  const timeGiven = args.time !== undefined && !args.time_unknown;
  const ctx = resolveDateTime({ date: args.date, time: args.time || '12:00', tz: args.tz, utcOffset: args['utc-offset'] });
  const birth = ctx.date;
  const nodeMode = String(args.node || 'true').toLowerCase();
  if (!['true', 'mean'].includes(nodeMode)) throw new Error('--node must be true or mean');
  const design = findDesignTime(birth);
  const nodeAt = (d) => (nodeMode === 'true' ? trueNodeLongitude(d) : meanNodeLongitude(d));

  const makeActivations = (date, kind) => {
    const sun = tropicalLongitude('Sun', date);
    const node = nodeAt(date);
    const raw = [
      ['Sun', sun], ['Earth', norm360(sun + 180)], ['Moon', tropicalLongitude('Moon', date)],
      ['North Node', node], ['South Node', norm360(node + 180)],
      ['Mercury', tropicalLongitude('Mercury', date)], ['Venus', tropicalLongitude('Venus', date)], ['Mars', tropicalLongitude('Mars', date)],
      ['Jupiter', tropicalLongitude('Jupiter', date)], ['Saturn', tropicalLongitude('Saturn', date)], ['Uranus', tropicalLongitude('Uranus', date)],
      ['Neptune', tropicalLongitude('Neptune', date)], ['Pluto', tropicalLongitude('Pluto', date)],
    ];
    return raw.map(([body, lon]) => ({ kind, body, bodyTh: BODY_TH[body], ...gateInfo(lon) }));
  };

  const personality = makeActivations(birth, 'P');
  const designA = makeActivations(design, 'D');
  const activations = personality.concat(designA);

  // gate -> {P: lineInfo[], D: lineInfo[]}
  const gateMap = {};
  for (const a of activations) {
    if (!gateMap[a.gate]) gateMap[a.gate] = { gate: a.gate, center: a.center, P: [], D: [] };
    gateMap[a.gate][a.kind].push({ line: a.line, color: a.color, tone: a.tone, base: a.base, body: a.body });
  }
  const activeGates = Object.values(gateMap).sort((x, y) => x.gate - y.gate);

  const definedChannels = CHANNELS.filter(([a, b]) => gateMap[a] && gateMap[b]).map(([a, b, name]) => ({ gates: [a, b], name, centers: [GATE_CENTER[a], GATE_CENTER[b]] }));
  const definedCenters = new Set();
  for (const ch of definedChannels) for (const c of ch.centers) definedCenters.add(c);
  const openCenters = Object.keys(CENTERS).filter((c) => !definedCenters.has(c));

  // connectivity among defined centers
  const adj = {};
  for (const c of definedCenters) adj[c] = new Set();
  for (const ch of definedChannels) { adj[ch.centers[0]].add(ch.centers[1]); adj[ch.centers[1]].add(ch.centers[0]); }
  const comps = [];
  const seen = new Set();
  for (const c of definedCenters) {
    if (seen.has(c)) continue;
    const comp = []; const stack = [c]; seen.add(c);
    while (stack.length) { const x = stack.pop(); comp.push(x); for (const n of adj[x]) if (!seen.has(n)) { seen.add(n); stack.push(n); } }
    comps.push(comp);
  }
  const sameComp = (a, b) => comps.some((c) => c.includes(a) && c.includes(b));
  const motorToThroat = ['Heart', 'SolarPlexus', 'Root'].some((m) => definedCenters.has(m) && definedCenters.has('Throat') && sameComp(m, 'Throat'));

  let type, strategy, signature, notSelf;
  if (definedCenters.size === 0) { type = 'Reflector'; strategy = 'Wait a lunar cycle (รอรอบจันทร์ ~28 วัน)'; signature = 'Surprise (ประหลาดใจ)'; notSelf = 'Disappointment (ผิดหวัง)'; }
  else if (definedCenters.has('Sacral')) {
    if (motorToThroat) { type = 'Manifesting Generator'; strategy = 'Wait to respond, then inform (รอตอบสนองแล้วแจ้ง)'; signature = 'Satisfaction (พึงพอใจ)'; notSelf = 'Frustration (หงุดหงิด)'; }
    else { type = 'Generator'; strategy = 'Wait to respond (รอตอบสนอง)'; signature = 'Satisfaction (พึงพอใจ)'; notSelf = 'Frustration (หงุดหงิด)'; }
  } else if (motorToThroat) { type = 'Manifestor'; strategy = 'Inform before acting (แจ้งก่อนลงมือ)'; signature = 'Peace (สงบ)'; notSelf = 'Anger (โกรธ)'; }
  else { type = 'Projector'; strategy = 'Wait for invitation (รอคำเชิญ)'; signature = 'Success (สำเร็จ)'; notSelf = 'Bitterness (ขมขื่น)'; }

  let authority;
  if (type === 'Reflector') authority = 'Lunar (จันทรคติ — รอรอบจันทร์)';
  else if (definedCenters.has('SolarPlexus')) authority = 'Emotional (อารมณ์ — รอคลื่นอารมณ์ชัดเจน)';
  else if (definedCenters.has('Sacral')) authority = 'Sacral (ซาครัล — ตอบสนองทันทีในขณะนั้น)';
  else if (definedCenters.has('Spleen')) authority = 'Splenic (ม้าม — สัญชาตญาณขณะนั้น)';
  else if (definedCenters.has('Heart')) authority = 'Ego (อัตตา — ความมุ่งมั่น/เจตจำนง)';
  else if (definedCenters.has('G')) authority = 'Self-Projected (ตัวตน — พูดออกมาเพื่อฟังเสียงตัวเอง)';
  else authority = 'Mental / Outer Authority (ไม่มีอำนาจภายใน — ใช้สภาพแวดล้อม/คนอื่นสะท้อน)';

  const pSun = personality.find((a) => a.body === 'Sun');
  const dSun = designA.find((a) => a.body === 'Sun');
  const profile = pSun.line + '/' + dSun.line;
  const RA = ['1/3', '1/4', '2/4', '2/5', '3/5', '3/6', '4/6'];
  const LA = ['5/1', '5/2', '6/2', '6/3'];
  const crossAngle = profile === '4/1' ? 'Juxtaposition (Jx)' : RA.includes(profile) ? 'Right Angle (RAx)' : LA.includes(profile) ? 'Left Angle (LAx)' : 'Unknown';
  const pEarth = personality.find((a) => a.body === 'Earth');
  const dEarth = designA.find((a) => a.body === 'Earth');
  const cross = { angle: crossAngle, profile, gates: { personalitySun: pSun.gate, personalityEarth: pEarth.gate, designSun: dSun.gate, designEarth: dEarth.gate } };
  const defCount = comps.length;
  const definition = defCount === 0 ? 'None (Reflector)' : defCount === 1 ? 'Single Definition' : defCount === 2 ? 'Split Definition' : defCount === 3 ? 'Triple Split' : 'Quadruple Split';
  const splits = comps.map((c) => c.join(' + '));

  return {
    system: 'human-design', input: { date: args.date, time: args.time || '12:00', timeGiven, tz: ctx.tz, utcOffset: ctx.offsetMinutes, node: nodeMode },
    utc: birth.toISOString(), local: formatLocal(birth, ctx), designTime: { utc: design.toISOString(), local: formatLocal(design, ctx) },
    type, strategy, signature, notSelf, authority, profile, definition, splits, incarnationCross: cross,
    definedCenters: Object.keys(CENTERS).filter((c) => definedCenters.has(c)), openCenters,
    definedChannels, activeGates, personality, design: designA,
    variables: { personalitySunColor: pSun.color, personalitySunTone: pSun.tone, designSunColor: dSun.color, designSunTone: dSun.tone },
    warnings: timeGiven ? [] : ['ไม่ระบุเวลาเกิด: ใช้ 12:00 — Human Design ไวต่อเวลาเกิดมาก (จันทร์/โหนด/เส้นเปลี่ยนทุกไม่กี่ชั่วโมง) ผลลัพธ์เชื่อถือได้เฉพาะเสา Sun/Earth และ Design'],
  };
}

function actTable(list) {
  const l = ['| วัตถุ | Gate.Line | Center | Color.Tone.Base | ลองจิจูด (tropical) |', '| --- | --- | --- | --- | --- |'];
  for (const a of list) l.push('| ' + a.body + ' (' + a.bodyTh + ') | ' + a.gate + '.' + a.line + ' | ' + CENTERS[a.center].th + ' | ' + a.color + '.' + a.tone + '.' + a.base + ' | ' + a.longitude.toFixed(2) + '° |');
  return l;
}

function renderMarkdown(c) {
  const l = [];
  l.push('# Human Design Bodygraph (แผนภาพการออกแบบมนุษย์)');
  l.push('');
  l.push('- วันเกิด (local): ' + c.local);
  l.push('- UTC: ' + fmtUTC(new Date(c.utc)));
  l.push('- เวลา Design (สุริยะถอยหลัง 88°): ' + c.designTime.local + ' — UTC: ' + fmtUTC(new Date(c.designTime.utc)));
  l.push('- Node ที่ใช้: ' + c.input.node);
  for (const w of c.warnings) l.push('- ⚠️ ' + w);
  l.push('');
  l.push('## สรุปตัวตน (Summary)');
  l.push('');
  l.push('| หัวข้อ | ค่า |');
  l.push('| --- | --- |');
  l.push('| Type (ประเภท) | **' + c.type + '** |');
  l.push('| Strategy (กลยุทธ์) | ' + c.strategy + ' |');
  l.push('| Authority (อำนาจตัดสินใจ) | **' + c.authority + '** |');
  l.push('| Profile (โปรไฟล์) | **' + c.profile + '** |');
  l.push('| Definition (นิยาม) | ' + c.definition + (c.splits.length > 1 ? ' — ' + c.splits.join(' | ') : '') + ' |');
  l.push('| Incarnation Cross (กางเขนจุติ) | ' + c.incarnationCross.angle + ' — P Sun ' + c.incarnationCross.gates.personalitySun + ' / P Earth ' + c.incarnationCross.gates.personalityEarth + ' · D Sun ' + c.incarnationCross.gates.designSun + ' / D Earth ' + c.incarnationCross.gates.designEarth + ' |');
  l.push('| Signature | ' + c.signature + ' |');
  l.push('| Not-Self Theme | ' + c.notSelf + ' |');
  l.push('');
  l.push('## ศูนย์ที่กำหนดและเปิด (Centers)');
  l.push('');
  l.push('- **Defined (กำหนดแล้ว):** ' + (c.definedCenters.length ? c.definedCenters.map((x) => CENTERS[x].th).join(', ') : '— ไม่มี (Reflector)'));
  l.push('- **Open/Undefined (เปิด):** ' + c.openCenters.map((x) => CENTERS[x].th).join(', '));
  l.push('');
  l.push('## ช่องทางที่กำหนด (Defined Channels — ' + c.definedChannels.length + ')');
  l.push('');
  if (!c.definedChannels.length) l.push('_ไม่มี-defined channel_');
  for (const ch of c.definedChannels) l.push('- **' + ch.gates[0] + '-' + ch.gates[1] + ' ' + ch.name + '** — ' + CENTERS[ch.centers[0]].th + ' ↔ ' + CENTERS[ch.centers[1]].th);
  l.push('');
  l.push('## ประตูที่เปิดใช้งาน (Active Gates — ' + c.activeGates.length + ')');
  l.push('');
  l.push('| Gate | Center | Personality (line/color.tone) | Design (line/color.tone) |');
  l.push('| --- | --- | --- | --- |');
  for (const g of c.activeGates) {
    const fmt = (arr) => arr.map((x) => x.line + ' (' + x.color + '.' + x.tone + ')').join(', ');
    l.push('| ' + g.gate + ' | ' + CENTERS[g.center].th + ' | ' + fmt(g.P) + ' | ' + fmt(g.D) + ' |');
  }
  l.push('');
  l.push('## Personality Activations (เวลาปฏิทินเกิด)');
  l.push('');
  l.push(...actTable(c.personality));
  l.push('');
  l.push('## Design Activations (เวลาก่อนเกิด 88°)');
  l.push('');
  l.push(...actTable(c.design));
  l.push('');
  l.push('_Gate wheel เริ่มที่ 2°00\' กุมภ์ (tropical) ประตู 41; แต่ละประตูกว้าง 5.625°, 6 เส้น; Node เป็น true node ตามค่าเริ่มต้น; ตรวจสอบซ้ำด้วยซอฟต์แวร์ HD มาตรฐานหากเวลาเกิดคลาดเคลื่อนหรือจุดอยู่ใกล้ขอบประตู/เส้น_');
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
