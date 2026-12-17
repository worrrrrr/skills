#!/usr/bin/env node
// check-prompt.mjs — heuristic checker for a ready-to-use prompt against the original brief.
// Zero dependencies. Node 18+.
// Usage: node check-prompt.mjs --prompt prompt.md [--brief brief.txt] [--json] [--strict]
import fs from 'node:fs';

const HELP = `check-prompt — heuristic quality & intent-fidelity checker

Usage:
  node check-prompt.mjs --prompt <file> [--brief <file>] [options]

Options:
  --prompt <file>   Prompt to check (required)
  --brief <file>    Original user request/brief to compare against (optional, enables coverage checks)
  --json            Machine-readable JSON output
  --strict          Exit code 1 on warnings as well as errors
  --help            Show this help

Checks:
  error   placeholders left ({{...}}, TODO, TBD, [insert ...], XXX)
  warn    missing structural sections (objective, requirements, constraints, output format, verification)
  warn    vague qualifiers that should be made measurable
  warn    likely contradictions (ask vs. don't ask, short vs. detailed, no-deps vs. install, forbidden vs. required term)
  warn    brief coverage: quoted anchors, constraint sentences, key English terms (when --brief is given)
  warn    prompt too short / too long, duplicated non-trivial lines

Exit codes: 0 ok, 1 findings (errors; or warnings with --strict), 2 usage/IO error.`;

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const eq = key.indexOf('=');
    if (eq >= 0) { out[key.slice(0, eq)] = key.slice(eq + 1); continue; }
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) out[key] = true;
    else { out[key] = next; i++; }
  }
  return out;
}

const STOP = new Set('a an the and or but if then else for of to in on at by with from as is are was were be been being this that these those it its you your we our they their he she i me my not no do does did done have has had will would can could should must may might shall about into over under than so such there here when where which who whom what how why all any both each few more most other some only own same too very just also please using use used make made need needs want wants like get gets let lets etc'.split(' '));

function stem(w) {
  if (w.length <= 3) return w;
  const s = w.replace(/(ingly|edly|ing|ed|es|s|ly)$/, '');
  return s.length >= 3 ? s : w;
}

function stripFences(text) {
  // returns text with fenced code blocks removed, keeping line count (replace with empty lines)
  return text.replace(/```[\s\S]*?```/g, (m) => m.replace(/[^\n]/g, ' '));
}

function lineOf(text, index) { return text.slice(0, index).split(/\r?\n/).length; }

function check(prompt, brief) {
  const findings = [];
  const passed = [];
  const add = (severity, rule, message, line) => findings.push({ severity, rule, message, line: line || null });

  const promptLines = prompt.split(/\r?\n/);

  // 1) placeholders
  const phRe = /(\{\{[^}\n]*\}\}|\[insert[^\]\n]*\]|\bTODO\b|\bTBD\b|\bFIXME\b|\bXXX\b)/gi;
  const phHits = [];
  promptLines.forEach((l, i) => { const m = l.match(phRe); if (m) phHits.push({ line: i + 1, text: m.join(', ') }); });
  if (phHits.length) add('error', 'placeholder', 'พบ placeholder ที่ยังไม่เติม: ' + phHits.map((h) => 'บรรทัด ' + h.line + ' (' + h.text + ')').join('; '));
  else passed.push(['placeholder', 'ไม่มี placeholder ค้าง']);

  // 2) sections
  const tests = [
    ['objective', /\b(objective|goal|mission|task)\b|เป้าหมาย|ภารกิจ|วัตถุประสงค์/i, 'warn'],
    ['requirements', /\b(requirements?|deliverables?|must|steps?)\b|ข้อกำหนด|สิ่งที่ต้อง|ต้องทำ/i, 'warn'],
    ['constraints', /\b(constraints?|limits?|restrictions?|rules?|principles?|do not|don't|must not|never)\b|ข้อจำกัด|ห้าม|กฎ/i, 'warn'],
    ['output-format', /\b(output|format|response format|return|report|deliverable)\b|ผลลัพธ์|รูปแบบ|ตอบเป็น|ส่งมอบ|รายงาน/i, 'warn'],
    ['verification', /\b(verif\w*|acceptance|quality|criteria|definition of done|self-check|checks?)\b|ตรวจสอบ|เกณฑ์|คุณภาพ/i, 'info'],
    ['role-or-context', /\b(role|persona|context|background|you are)\b|บทบาท|บริบท|คุณคือ/i, 'info'],
  ];
  const missingSections = [];
  for (const [name, re, sev] of tests) {
    if (!re.test(prompt)) {
      missingSections.push(name);
      add(sev, 'section-missing', 'ไม่พบส่วน ' + name + ' ใน Prompt');
    }
  }
  if (!missingSections.length) passed.push(['sections', 'พบส่วนโครงสร้างครบ (objective, requirements, constraints, output, verification, role/context)']);
  else if (missingSections.every((s) => ['verification', 'role-or-context'].includes(s))) passed.push(['sections', 'ส่วนหลักครบ (ขาดเพียงส่วนเสริม: ' + missingSections.join(', ') + ')']);

  // 3) vague qualifiers (skip fenced code blocks and assumption/question sections)
  const vagueRe = /\b(etc\.?|and so on|as needed|as appropriate|appropriate|properly|reasonable|good quality|high quality|user-friendly|modern|efficient|various|maybe|if possible|when necessary|nice|excellent|best possible|as much as possible|some)\b|เป็นธรรมชาติ|เหมาะสม|ดีที่สุด|มืออาชีพ|มีคุณภาพ|ประมาณ|ไม่มาก|อะไรก็ได้|แล้วแต่|ตามความเหมาะสม|พอสมควร/gi;
  const skipHeadingRe = /^\s{0,3}(#{1,6}\s*)?(\*\*)?(assumptions?|open questions?|clarifications?|notes?|questions?|สมมติฐาน|คำถาม|ข้อสังเกต|หมายเหตุ)/i;
  let inFence = false, skipSection = false;
  const vagueHits = [];
  promptLines.forEach((l, i) => {
    if (/^\s*```/.test(l)) { inFence = !inFence; return; }
    if (inFence) return;
    if (skipHeadingRe.test(l)) { skipSection = true; return; }
    if (/^\s{0,3}#{1,6}\s+/.test(l) || /^\s{0,3}\*\*[^*]+\*\*\s*$/.test(l)) skipSection = false;
    if (skipSection) return;
    const m = l.match(vagueRe);
    if (m) vagueHits.push({ line: i + 1, terms: [...new Set(m.map((x) => x.toLowerCase()))], text: l.trim().slice(0, 120) });
  });
  if (vagueHits.length) {
    for (const h of vagueHits.slice(0, 12)) add('warn', 'vague', 'คำกำกวม ' + h.terms.join(', ') + ' — ควรระบุเกณฑ์วัดหรือตัดออก: "' + h.text + '"', h.line);
    if (vagueHits.length > 12) add('warn', 'vague', 'พบคำกำกวมอีก ' + (vagueHits.length - 12) + ' บรรทัด');
  } else passed.push(['vague', 'ไม่พบคำกำกวมที่ควรระบุเกณฑ์']);

  // 4) conflicts
  const conflictHits = [];
  const noAsk = /(do not|don't|never)\s+ask|ห้ามถาม|ไม่ต้องถาม/i.test(prompt);
  const doAsk = /(ask (the user )?(a )?question|ask before|ask if|ask me|questions? (are|is) welcome|ถามก่อน|สอบถามผู้ใช้|ถ้าสงสัยให้ถาม|ให้ถาม)/i.test(prompt);
  if (noAsk && doAsk) conflictHits.push('มีทั้งข้อห้ามถามและคำสั่งให้ถาม (ask vs. do not ask)');
  const shortRe = /\b(concise|brief|short|succinct)\b|สั้น|กระชับ/i.test(prompt);
  const detailedRe = /\b(comprehensive|exhaustive|in[- ]depth|every detail|detailed|thorough)\b|ละเอียดครบ|ทุกประเด็น/i.test(prompt);
  if (shortRe && detailedRe) conflictHits.push('มีทั้งคำสั่งให้สั้น/กระชับ และละเอียด/ครบถ้วน (short vs. detailed) — ควรระบุลำดับความสำคัญ');
  const noDep = /(no (new )?dependenc|without (adding )?(any )?(new )?dependenc|zero[- ]dependenc|ห้ามเพิ่ม dependency|ห้ามใช้ library|ไม่เพิ่ม dependency)/i.test(prompt);
  const addDep = /\b(npm install|pip install|yarn add|pnpm add|add (a |an )?(new )?dependenc|ติดตั้ง dependency)/i.test(prompt);
  if (noDep && addDep) conflictHits.push('มีทั้งข้อห้ามเพิ่ม dependency และคำสั่งติดตั้ง/เพิ่ม dependency');
  const forbidden = new Set();
  const required = new Set();
  const forbidRe = /\b(?:do not|don't|never|must not|mustn't|avoid|no)\s+(?:use\s+|using\s+|add\s+)?([a-zA-Z][a-zA-Z0-9+#.-]*[a-zA-Z0-9+#-])/gi;
  const requireRe = /\b(?:must|always|should|required to|use|using)\s+(?:to\s+)?([a-zA-Z][a-zA-Z0-9+#.-]*[a-zA-Z0-9+#-])/gi;
  let m;
  while ((m = forbidRe.exec(prompt))) { const w = m[1].toLowerCase(); if (!STOP.has(w) && !['ask', 'questions', 'question', 'use', 'exceed', 'make', 'add', 'change', 'modify', 'touch', 'include', 'remove', 'delete', 'write', 'create', 'mention', 'explain', 'guess', 'hallucinate', 'invent', 'fake', 'skip', 'ignore', 'repeat', 'output', 'answer', 'reply', 'respond', 'provide', 'leave', 'omit', 'ask', 'assume', 'force', 'promise', 'claim', 'mark'].includes(w)) forbidden.add(w); }
  while ((m = requireRe.exec(prompt))) { const w = m[1].toLowerCase(); if (!STOP.has(w) && !['be', 'have', 'only', 'sure', 'not', 'the', 'a', 'an', 'it', 'them', 'this', 'that', 'to', 'be', 'do', 'your', 'you', 'their', 'its', 'all', 'any', 'every', 'each', 'json', 'markdown', 'text', 'code', 'output', 'answer', 'response', 'result', 'results', 'following', 'below', 'above', 'exactly'].includes(w)) required.add(w); }
  for (const w of forbidden) if (required.has(w)) conflictHits.push('คำว่า "' + w + '" ปรากฏทั้งในข้อห้ามและข้อบังคับ (ตรวจสอบบริบท)');
  if (conflictHits.length) for (const c of conflictHits) add('warn', 'conflict', c);
  else passed.push(['conflict', 'ไม่พบความขัดแย้งเชิงคำที่ชัดเจน']);

  // 5) brief coverage
  let coverage = null;
  if (brief) {
    const pLower = prompt.toLowerCase();
    const anchors = [];
    const anchorRe = /["“”'`]([^"“”'`\n]{2,60})["“”'`]/g;
    while ((m = anchorRe.exec(brief))) { const a = m[1].trim(); if (a && !/^https?:/.test(a)) anchors.push(a); }
    const uniqAnchors = [...new Set(anchors)];
    const missingAnchors = uniqAnchors.filter((a) => !pLower.includes(a.toLowerCase()));
    if (missingAnchors.length) add('warn', 'coverage-anchor', 'ข้อความในเครื่องหมายคำพูดจาก brief ไม่พบใน Prompt: ' + missingAnchors.map((a) => '"' + a + '"').join(', '));

    const words = (brief.match(/[A-Za-z][A-Za-z0-9+#.-]{2,}/g) || []).map((w) => w.toLowerCase());
    const freq = {};
    for (const w of words) { if (STOP.has(w) || w.length < 4) continue; const k = stem(w); freq[k] = (freq[k] || 0) + 1; }
    const keys = Object.entries(freq).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length).slice(0, 30).map(([k]) => k);
    const pStems = new Set((prompt.toLowerCase().match(/[A-Za-z][A-Za-z0-9+#.-]{2,}/g) || []).map(stem));
    const foundKeys = keys.filter((k) => pStems.has(k) || pLower.includes(k));
    const missingKeys = keys.filter((k) => !foundKeys.includes(k));
    const coveragePct = keys.length ? Math.round((foundKeys.length / keys.length) * 100) : null;
    if (keys.length && coveragePct < 60) add('warn', 'coverage-keywords', 'คำสำคัญจาก brief ปรากฏใน Prompt เพียง ' + coveragePct + '% — ตรวจว่าตกหล่นหรือใช้คำต่างกัน: ' + missingKeys.slice(0, 10).join(', '));
    else if (keys.length) passed.push(['coverage-keywords', 'คำสำคัญจาก brief ครอบคลุม ' + coveragePct + '% (' + foundKeys.length + '/' + keys.length + ')']);

    const sentences = brief.split(/[\n]+|[.!?;]+|\s{2,}/).map((s) => s.trim()).filter((s) => s.length > 3);
    const constraintRe = /\b(must|must not|should|should not|never|only|not|no|at most|at least|within|exactly|limit|max|min|without|forbid\w*|avoid)\b|ห้าม|ต้อง|ไม่เกิน|อย่างน้อย|เท่านั้น|ไม่ต้อง|เฉพาะ|ไม่ควร|ควร|ไม่ใช้|ใช้ได้เฉพาะ/i;
    let checkedConstraints = 0, unverifiedThai = 0;
    const missingCues = [];
    for (const s of sentences) {
      if (!constraintRe.test(s)) continue;
      const toks = (s.match(/[A-Za-z][A-Za-z0-9+#.-]{2,}|\d+(?:\.\d+)?/g) || []).map((w) => w.toLowerCase()).filter((w) => !STOP.has(w) && !/^(must|should|never|only|not|no|at most|at least|within|exactly|limit|max|min|without|avoid|forbid|requires?|required|have|has|with|from|that|this|they|them|their|when|then|than|also|into|more|most|less)$/.test(w));
      if (!toks.length) { unverifiedThai++; continue; }
      checkedConstraints++;
      if (!toks.some((t) => pLower.includes(t) || pLower.includes(stem(t)))) missingCues.push({ sentence: s.slice(0, 110), missing: toks.slice(0, 6) });
    }
    if (missingCues.length) for (const c of missingCues) add('warn', 'coverage-constraint', 'ข้อจำกัดจาก brief อาจไม่ปรากฏใน Prompt (ไม่พบคำ: ' + c.missing.join(', ') + '): "' + c.sentence + '"');
    else if (checkedConstraints) passed.push(['coverage-constraint', 'ข้อจำกัดจาก brief ที่ตรวจได้ (' + checkedConstraints + ' ข้อ) พบคำสำคัญใน Prompt ครบ']);
    if (unverifiedThai) add('info', 'coverage-thai', unverifiedThai + ' ข้อความจาก brief เป็นภาษาไทยล้วน—ตรวจความหมายด้วยตาอีกครั้ง');
    coverage = { anchors: uniqAnchors.length, missingAnchors, keywords: keys.length, coveragePct, missingKeys: missingKeys.slice(0, 15), constraintsChecked: checkedConstraints, constraintsMissing: missingCues.length, thaiUnverified: unverifiedThai };
  }

  // 6) length & duplication
  const wordCount = (prompt.trim().match(/\S+/g) || []).length;
  const lineCount = promptLines.length;
  if (wordCount < 25) add('warn', 'length', 'Prompt สั้นมาก (' + wordCount + ' คำ) — ตรวจว่ามีเป้าหมาย ข้อกำหนด และรูปแบบผลลัพธ์ครบหรือไม่');
  else if (wordCount > 1500) add('warn', 'length', 'Prompt ยาว ' + wordCount + ' คำ — ตรวจว่าทุกส่วนจำเป็นและไม่มีกฎซ้ำ');
  else passed.push(['length', 'ความยาวเหมาะสม (' + wordCount + ' คำ, ' + lineCount + ' บรรทัด)']);
  const seen = new Map(); const dups = [];
  promptLines.forEach((l, i) => {
    const k = l.trim().toLowerCase().replace(/\s+/g, ' ');
    if (k.length < 20 || /^[-*_#=|+ ]+$/.test(k)) return;
    if (seen.has(k)) dups.push({ line: i + 1, first: seen.get(k), text: l.trim().slice(0, 90) }); else seen.set(k, i + 1);
  });
  if (dups.length) { for (const d of dups.slice(0, 5)) add('warn', 'duplicate', 'บรรทัดซ้ำกับบรรทัด ' + d.first + ': "' + d.text + '"', d.line); }
  else passed.push(['duplicate', 'ไม่พบบรรทัดที่ซ้ำกัน']);

  const errors = findings.filter((f) => f.severity === 'error');
  const warnings = findings.filter((f) => f.severity === 'warn');
  const infos = findings.filter((f) => f.severity === 'info');
  return { file: null, wordCount, lineCount, findings, passed, coverage, summary: { errors: errors.length, warnings: warnings.length, infos: infos.length } };
}

function printHuman(res) {
  const icon = { error: '✖', warn: '⚠', info: 'ℹ' };
  console.log('Prompt check: ' + res.file);
  console.log('  ' + res.wordCount + ' words, ' + res.lineCount + ' lines' + (res.coverage ? ' · brief coverage: ' + (res.coverage.coveragePct === null ? 'n/a' : res.coverage.coveragePct + '%') + ' keywords, ' + res.coverage.anchors + ' quoted anchors' : ''));
  if (res.findings.length) {
    console.log('');
    for (const f of res.findings) console.log('  ' + icon[f.severity] + ' [' + f.severity + '][' + f.rule + ']' + (f.line ? ' line ' + f.line + ':' : '') + ' ' + f.message);
  }
  if (res.passed.length) {
    console.log('');
    for (const [rule, msg] of res.passed) console.log('  ✔ [' + rule + '] ' + msg);
  }
  console.log('');
  console.log('Summary: ' + res.summary.errors + ' error(s), ' + res.summary.warnings + ' warning(s), ' + res.summary.infos + ' info · ' + res.passed.length + ' check(s) passed');
}

const args = parseArgs(process.argv.slice(2));
if (args.help) { console.log(HELP); process.exit(0); }
if (!args.prompt || args.prompt === true) { console.error('Error: --prompt <file> is required\n\n' + HELP); process.exit(2); }
let prompt, brief = null;
try { prompt = fs.readFileSync(String(args.prompt), 'utf8'); } catch (e) { console.error('Error: cannot read prompt file: ' + args.prompt); process.exit(2); }
if (args.brief) { try { brief = fs.readFileSync(String(args.brief), 'utf8'); } catch (e) { console.error('Error: cannot read brief file: ' + args.brief); process.exit(2); } }
if (!prompt.trim()) { console.error('Error: prompt file is empty: ' + args.prompt); process.exit(2); }
const res = check(prompt, brief);
res.file = String(args.prompt);
if (args.json) console.log(JSON.stringify(res, null, 2));
else printHuman(res);
const fail = res.summary.errors > 0 || (args.strict && res.summary.warnings > 0);
process.exit(fail ? 1 : 0);
