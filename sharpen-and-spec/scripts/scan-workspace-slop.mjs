#!/usr/bin/env bun
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, relative, extname } from 'node:path';

const root = process.cwd();
const IGNORE_DIRS = new Set(['node_modules', '.git', '.svelte-kit', 'dist', 'build', '.artifacts', 'data', 'coverage']);
const CODE_EXTS = new Set(['.svelte', '.ts', '.tsx', '.js', '.jsx', '.mjs']);

const BANNED_FILLER_PHRASES = [
  'Teach me something',
  'Review my thinking',
  'Plan a task',
  'Ask me anything',
  'Lorem ipsum',
  'Coming soon',
  'Not implemented yet'
];

const DUPLICATE_WATCH_TERMS = [
  { label: 'Ctrl+K / Command Search label', regex: /Ctrl\s*\+?\s*K|⌘\s*K/g, maxFiles: 2 },
  { label: 'Ollama hardcoded label in UI', regex: /\bOllama\b/g, maxFiles: 2 },
  { label: 'On device badge text', regex: /\bon[- ]device\b/gi, maxFiles: 1 },
  { label: 'Static SHORTCUTS heading', regex: /\bSHORTCUTS\b/g, maxFiles: 1 },
  { label: 'Static APPEARANCE heading', regex: /\bAPPEARANCE\b/g, maxFiles: 1 }
];

function walk(dir, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const entry of readdirSync(dir)) {
    if (IGNORE_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    let st;
    try { st = statSync(full); } catch { continue; }
    if (st.isDirectory()) walk(full, acc);
    else if (CODE_EXTS.has(extname(entry))) acc.push(full);
  }
  return acc;
}

const files = walk(join(root, 'src'));
const report = {
  scannedAt: new Date().toISOString(),
  totalSourceFiles: files.length,
  emptyOrTinyFiles: [],
  todoAndStubMarkers: [],
  bannedFillerStrings: [],
  duplicateUiSignals: [],
  plainTextMentionSuspects: [],
  zebraStripeInMenuSuspects: [],
  unexecutedToolBranches: []
};

const watchHits = new Map(DUPLICATE_WATCH_TERMS.map((t) => [t.label, []]));

for (const file of files) {
  const rel = relative(root, file).replaceAll('\\', '/');
  const content = readFileSync(file, 'utf8');
  const trimmed = content.trim();

  if (trimmed.length < 10) {
    report.emptyOrTinyFiles.push(rel);
  }

  const lines = content.split(/\r?\n/);
  lines.forEach((line, idx) => {
    if (/\b(TODO|FIXME|HACK|XXX)\b/.test(line) || /throw new Error\(['"`]Not implemented/i.test(line)) {
      report.todoAndStubMarkers.push({ file: rel, line: idx + 1, snippet: line.trim().slice(0, 120) });
    }
    for (const phrase of BANNED_FILLER_PHRASES) {
      if (line.toLowerCase().includes(phrase.toLowerCase())) {
        report.bannedFillerStrings.push({ file: rel, line: idx + 1, phrase, snippet: line.trim().slice(0, 120) });
      }
    }
    if (rel.endsWith('.svelte') && /(?:even:|odd:|nth-child)/.test(line) && /(?:menu|option|item|combo|mention)/i.test(content)) {
      report.zebraStripeInMenuSuspects.push({ file: rel, line: idx + 1, snippet: line.trim().slice(0, 120) });
    }
    if (rel.endsWith('.svelte') && /`@\$\{|\+\s*['"`]@|replace\([^)]*@/.test(line)) {
      report.plainTextMentionSuspects.push({ file: rel, line: idx + 1, snippet: line.trim().slice(0, 120) });
    }
    if (/\b(builtin|mcp|script)\b/.test(line) && /(?:not supported|skip|ignore|return null|continue;\s*\/\/)/i.test(line)) {
      report.unexecutedToolBranches.push({ file: rel, line: idx + 1, snippet: line.trim().slice(0, 120) });
    }
  });

  if (rel.endsWith('.svelte')) {
    for (const term of DUPLICATE_WATCH_TERMS) {
      const matches = content.match(term.regex);
      if (matches && matches.length > 0) {
        watchHits.get(term.label).push({ file: rel, count: matches.length });
      }
    }
  }
}

for (const term of DUPLICATE_WATCH_TERMS) {
  const hits = watchHits.get(term.label);
  const totalOccurrences = hits.reduce((sum, h) => sum + h.count, 0);
  if (hits.length > term.maxFiles || totalOccurrences > term.maxFiles + 1) {
    report.duplicateUiSignals.push({
      signal: term.label,
      totalOccurrences,
      locations: hits
    });
  }
}

mkdirSync(join(root, '.artifacts'), { recursive: true });
const outPath = join(root, '.artifacts/slop-scan.json');
writeFileSync(outPath, JSON.stringify(report, null, 2));

console.log(`🔍 WSTACK SLOP SCAN COMPLETE (${report.totalSourceFiles} source files scanned)`);
console.log(`   Report saved to: .artifacts/slop-scan.json`);
console.log(`   - Empty/Tiny files:           ${report.emptyOrTinyFiles.length}`);
console.log(`   - TODO/Stub markers:          ${report.todoAndStubMarkers.length}`);
console.log(`   - Banned filler UI phrases:   ${report.bannedFillerStrings.length}`);
console.log(`   - Duplicate UI signals:       ${report.duplicateUiSignals.length}`);
console.log(`   - Plain-text @mention hacks:  ${report.plainTextMentionSuspects.length}`);
console.log(`   - Menu zebra-stripe bugs:     ${report.zebraStripeInMenuSuspects.length}`);
console.log(`   - Unexecuted tool branches:   ${report.unexecutedToolBranches.length}`);

if (report.duplicateUiSignals.length > 0) {
  console.log('\n⚠️ DUPLICATE UI SIGNALS TO ELIMINATE IN SPEC.md:');
  for (const dup of report.duplicateUiSignals) {
    console.log(`   * ${dup.signal} (${dup.totalOccurrences}x): ${dup.locations.map((l) => `${l.file}(${l.count})`).join(', ')}`);
  }
}
if (report.bannedFillerStrings.length > 0) {
  console.log('\n⚠️ BANNED GENERIC FILLER PHRASES TO REPLACE:');
  for (const hit of report.bannedFillerStrings) {
    console.log(`   * ${hit.file}:${hit.line} -> "${hit.phrase}"`);
  }
}
