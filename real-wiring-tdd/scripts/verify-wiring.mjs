#!/usr/bin/env node
/**
 * verify-wiring.mjs
 * Git-diff gate against fake wiring and tests weakened to hide failures.
 *
 * Usage:
 *   node verify-wiring.mjs [--base <git-ref>] [--strict] [--help]
 *
 * Defaults to --base HEAD (changes since the last commit).
 * Exit: 0 = no errors, 1 = errors (or warnings with --strict), 2 = usage/git error.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
  console.log('Usage: node verify-wiring.mjs [--base <git-ref>] [--strict]');
  process.exit(0);
}
const baseIndex = argv.indexOf('--base');
const baseRef = baseIndex >= 0 && argv[baseIndex + 1] ? argv[baseIndex + 1] : 'HEAD';
const strict = argv.includes('--strict');

function git(args, allowFailure) {
  try {
    return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  } catch (error) {
    if (allowFailure) return null;
    console.error('git ' + args.join(' ') + ' failed: ' + (error.stderr || error.message));
    process.exit(2);
  }
}

const inside = git(['rev-parse', '--is-inside-work-tree'], true);
if (!inside || inside.trim() !== 'true') {
  console.error('Not inside a git work tree.');
  process.exit(2);
}
const head = git(['rev-parse', '--verify', baseRef], true);
if (!head) {
  console.error('Cannot resolve base ref: ' + baseRef + '. Pass --base <commit> or make an initial commit.');
  process.exit(2);
}

const SOURCE_EXT = /\.(?:[cm]?[jt]sx?|svelte|vue|astro|html|mdx|css|scss|sass|less|py|go|rs|java|rb|php)$/i;
const TEST_FILE = /(?:\.(?:test|spec)\.[cm]?[jt]sx?$)|(?:(?:^|\/)(?:__tests__|tests?|spec|e2e)\/(?:.*\.(?:[cm]?[jt]sx?|py|go|rs|java|rb|php))$)/i;
const IGNORE = /^(?:\.agents\/|node_modules\/|dist\/|build\/|coverage\/|\.git\/|vendor\/|target\/|qa-artifacts\/|evidence\/)/;

function isIgnored(file) {
  return IGNORE.test(file.replace(/\\/g, '/'));
}
function isSource(file) {
  return SOURCE_EXT.test(file) && !isIgnored(file);
}
function isTest(file) {
  return TEST_FILE.test(file.replace(/\\/g, '/')) && !isIgnored(file);
}
function isRelevant(file) {
  return isSource(file) || isTest(file);
}

const nameStatus = git(['diff', '--name-status', '-M', baseRef, '--', '.']);
const statuses = [];
for (const line of nameStatus.split('\n')) {
  if (!line.trim()) continue;
  const parts = line.split('\t');
  const status = parts[0];
  if (status.startsWith('R') || status.startsWith('C')) {
    statuses.push({ status: status[0], oldPath: parts[1], path: parts[2] });
  } else {
    statuses.push({ status: status[0], path: parts[1] });
  }
}

const addedPaths = new Set(
  statuses.filter((s) => (s.status === 'A' || s.status === 'R' || s.status === 'C') && s.path).map((s) => s.path)
);

const errors = [];
const warnings = [];
function error(file, line, message) {
  errors.push({ file, line, message, severity: 'error' });
}
function warn(file, line, message) {
  warnings.push({ file, line, message, severity: 'warn' });
}

const changedSources = new Set();
const changedTests = new Set();
const changedFiles = new Set();

for (const entry of statuses) {
  if (!entry.path || isIgnored(entry.path)) continue;
  if (entry.status === 'D') {
    if (isTest(entry.path)) {
      error(entry.path, 0, 'Test file deleted. Restore it and fix the root cause; deleting evidence is forbidden.');
    } else if (isSource(entry.path)) {
      if (addedPaths.size === 0) {
        error(entry.path, 0, 'Source file deleted with no replacement in this change. Restore or rename it; deleting a broken file to hide a failure is forbidden.');
      } else {
        warn(entry.path, 0, 'Source file deleted. Name the replacement in the evidence; deleting a broken file to hide a failure is forbidden.');
      }
    }
    continue;
  }
  if (entry.status === 'R' && entry.oldPath && isTest(entry.oldPath) && !isTest(entry.path)) {
    error(entry.path, 0, 'Test file renamed out of a test path (' + entry.oldPath + ' -> ' + entry.path + '). This disables it.');
  }
  if (isTest(entry.path)) changedTests.add(entry.path);
  else if (isSource(entry.path)) changedSources.add(entry.path);
  if (isRelevant(entry.path)) changedFiles.add(entry.path);
}

function checkAddedLine(file, lineNo, text) {
  const line = text;

  if (/(?:\bit\b|\btest\b|\bdescribe\b)\.(?:skip|todo|fixme)\s*\(/.test(line) || /\b(?:xit|xdescribe|xtest|xspecify)\s*\(/.test(line)) {
    error(file, lineNo, 'Skipped/todo/fixme test added. A skipped test is an unverified claim; fix the test or the code.');
  }
  if (/\.only\s*\(/.test(line)) {
    error(file, lineNo, '.only committed. It silently disables the rest of the suite.');
  }
  if (/expect\s*\(\s*(?:true|1)\s*\)\s*\.\s*(?:toBe|toEqual|toStrictEqual)\s*\(\s*(?:true|1)\s*\)/.test(line) || /expect\s*\(\s*true\s*\)\s*\.\s*toBeTruthy\s*\(\s*\)/.test(line)) {
    error(file, lineNo, 'Assertion is a tautology (expect(true)). It proves nothing.');
  }
  if (/assert\s*\(\s*true\s*\)/.test(line)) {
    error(file, lineNo, 'assert(true) proves nothing.');
  }
  if (/(?:it|test)\(\s*["'][^"']+["']\s*,\s*(?:async\s*)?\(\s*\)\s*=>\s*\{\s*\}\s*\)/.test(line)) {
    error(file, lineNo, 'Empty test body added. It cannot fail.');
  }
  if (/throw\s+new\s+Error\s*\(\s*["'\x60](?:not implemented|todo|unimplemented)/i.test(line)) {
    error(file, lineNo, 'Stub "not implemented" error added. Wire the real runtime.');
  }
  if (/\b(?:TODO|FIXME)\b\s*:?\s*(?:implement|wire|finish|stub)/i.test(line)) {
    warn(file, lineNo, 'TODO/FIXME about implementing or wiring. Evidence is required before completion.');
  }
  if (/\breturn\s*\{\s*(?:ok|success)\s*:\s*true\s*\}/.test(line)) {
    warn(file, lineNo, 'Returning a hardcoded success object. Confirm it is not a stub; real runtime results must be awaited.');
  }
  if (/catch\s*(?:\([^)]*\))?\s*\{\s*\}/.test(line)) {
    warn(file, lineNo, 'Empty catch swallows the failure. Surface the error.');
  }
  if (/setTimeout\s*\([^;]{0,200}(?:success|complete|done|progress)/i.test(line)) {
    warn(file, lineNo, 'Timer-driven success/progress. Confirm it reflects real work, not a fake animation.');
  }
  if (/(?:vi|jest)\.mock\s*\(/.test(line) && /(?:integration|e2e)/i.test(file)) {
    error(file, lineNo, 'Mocking inside an integration/e2e test. Use the real runtime or a real local fixture.');
  }
}

function scanDiffForFile(file) {
  const diff = git(['diff', '-U0', '--no-color', '--no-ext-diff', baseRef, '--', file], true);
  if (!diff) return;
  let newLine = 0;
  for (const raw of diff.split('\n')) {
    if (raw.startsWith('@@')) {
      const match = raw.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
      if (match) newLine = parseInt(match[1], 10);
      continue;
    }
    if (raw.startsWith('+++') || raw.startsWith('---')) continue;
    if (raw.startsWith('+')) {
      checkAddedLine(file, newLine, raw.slice(1));
      newLine += 1;
    } else if (raw.startsWith('-')) {
      if (isTest(file) && /(?:expect\s*\(|assert\.)/.test(raw.slice(1))) {
        warn(file, newLine, 'Assertion removed from a test. Confirm it was replaced, not weakened.');
      }
    } else if (raw.startsWith(' ')) {
      newLine += 1;
    }
  }
}

for (const file of changedFiles) scanDiffForFile(file);

const untracked = git(['ls-files', '--others', '--exclude-standard'], true) || '';
for (const raw of untracked.split('\n')) {
  const file = raw.trim();
  if (!file || !isRelevant(file) || isIgnored(file) || !existsSync(join(process.cwd(), file))) continue;
  if (isTest(file)) changedTests.add(file);
  else if (isSource(file)) changedSources.add(file);
  if (changedFiles.has(file)) continue;
  changedFiles.add(file);
  let text;
  try {
    text = readFileSync(join(process.cwd(), file), 'utf8');
  } catch {
    continue;
  }
  if (text.length > 1024 * 1024) continue;
  text.split('\n').forEach((line, index) => checkAddedLine(file, index + 1, line));
}

if (changedSources.size > 0 && changedTests.size === 0) {
  warn('(suite)', 0, 'Source files changed but no test file changed. Add a RED test or justify the evidence.');
}

const all = errors.concat(warnings).sort((a, b) => {
  const rank = { error: 0, warn: 1 };
  return rank[a.severity] - rank[b.severity] || a.file.localeCompare(b.file) || a.line - b.line;
});

console.log('');
console.log('WIRING GATE');
console.log('===========');
console.log('Base:    ' + baseRef);
console.log('Changed: ' + changedSources.size + ' source, ' + changedTests.size + ' test file(s)');
console.log('Errors:  ' + errors.length + ' | Warnings: ' + warnings.length);
console.log('');

for (const item of all.slice(0, 80)) {
  const loc = item.file + (item.line ? ':' + item.line : '');
  console.log('[' + item.severity.toUpperCase() + '] ' + loc);
  console.log('  ' + item.message);
}
if (all.length > 80) console.log('... ' + (all.length - 80) + ' more');

if (errors.length || (strict && warnings.length)) {
  console.error('');
  console.error('WIRING GATE FAILED. Errors must be fixed; warnings need written evidence.');
  process.exit(1);
}
console.log('');
console.log('WIRING GATE PASSED' + (warnings.length ? ' with warnings - justify each in EVIDENCE.md.' : '.'));
process.exit(0);
