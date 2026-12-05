#!/usr/bin/env node
/**
 * build-evidence.mjs
 * Validate an evidence manifest, then render EVIDENCE.md.
 *
 * Usage:
 *   node build-evidence.mjs evidence.json [--out EVIDENCE.md]
 *
 * Exit: 0 = all checks passed, 1 = verification failed (report still written),
 *       2 = invalid manifest (no report).
 */
import { writeFile } from 'node:fs/promises';
import { closeSync, openSync, readFileSync, readSync, statSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
  console.log('Usage: node build-evidence.mjs evidence.json [--out EVIDENCE.md]');
  process.exit(0);
}
const outIndex = argv.indexOf('--out');
const outFile = outIndex >= 0 && argv[outIndex + 1] ? argv[outIndex + 1] : 'EVIDENCE.md';
const manifestPath = argv.find((a, i) => !a.startsWith('--') && i !== outIndex + 1);
if (!manifestPath) {
  console.error('Usage: node build-evidence.mjs evidence.json [--out EVIDENCE.md]');
  process.exit(2);
}

let manifest;
try {
  manifest = JSON.parse(readFileSync(resolve(manifestPath), 'utf8'));
} catch (error) {
  console.error('Cannot read evidence manifest: ' + error.message);
  process.exit(2);
}

const errors = [];
const warnings = [];
function fail(message) { errors.push(message); }
function warn(message) { warnings.push(message); }

function text(value) {
  return typeof value === 'string' && value.trim().length > 0;
}
function validStatus(value) {
  return value === 'pass' || value === 'fail' || value === 'blocked';
}
function escapeCell(value) {
  return String(value == null ? '' : value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}
function linkPath(absPath) {
  const rel = relative(dirname(resolve(outFile)), absPath).replace(/\\/g, '/');
  return rel.split('/').map((part) => encodeURIComponent(part)).join('/');
}

if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
  console.error('Evidence root must be a JSON object.');
  process.exit(2);
}
if (!text(manifest.task)) fail('task is required.');
const ui = manifest.ui !== false;
if (!validStatus(manifest.status)) fail('status must be pass, fail, or blocked.');
if (manifest.since && Number.isNaN(Date.parse(manifest.since))) fail('since must be a valid ISO timestamp.');

const checks = Array.isArray(manifest.checks) ? manifest.checks : [];
if (checks.length === 0) fail('checks must contain at least one row.');
checks.forEach((check, index) => {
  const where = 'checks[' + index + ']';
  if (!check || typeof check !== 'object') { fail(where + ' must be an object.'); return; }
  for (const field of ['name', 'command', 'expected', 'actual', 'evidence']) {
    if (!text(check[field])) fail(where + '.' + field + ' is required.');
  }
  if (!validStatus(check.status)) fail(where + '.status must be pass, fail, or blocked.');
  if (check.status === 'pass') {
    if (/^(unknown|tbd|n\/a|none)$/i.test(String(check.actual || '').trim())) {
      fail(where + ' cannot pass with actual="' + check.actual + '".');
    }
    if (!text(check.evidence)) fail(where + ' needs evidence for a pass.');
  }
});

const screenshots = Array.isArray(manifest.screenshots) ? manifest.screenshots : [];
if (ui && screenshots.length === 0) {
  fail('screenshots are required when ui is true. Set ui: false only for non-visual work.');
}
const manifestDir = dirname(resolve(manifestPath));
const screenshotReports = [];
for (let index = 0; index < screenshots.length; index += 1) {
  const shot = screenshots[index];
  const where = 'screenshots[' + index + ']';
  if (!shot || typeof shot !== 'object') { fail(where + ' must be an object.'); continue; }
  if (!text(shot.path)) { fail(where + '.path is required.'); continue; }
  if (!/\.png$/i.test(shot.path)) { fail(where + '.path must end with .png.'); continue; }
  if (!text(shot.caption)) fail(where + '.caption is required.');
  if (shot.inspected !== true) fail(where + ' is not marked inspected. Open the .png and look at it before claiming verification.');
  const defects = Array.isArray(shot.defects) ? shot.defects : null;
  if (!defects) fail(where + '.defects must be an array (use [] when clean).');

  const absPath = resolve(manifestDir, shot.path);
  let stat;
  try {
    stat = statSync(absPath);
  } catch {
    fail(where + ' file not found: ' + shot.path);
    continue;
  }
  if (!stat.isFile()) { fail(where + ' is not a file: ' + shot.path); continue; }
  let header = Buffer.alloc(8);
  let fd;
  try {
    fd = openSync(absPath, 'r');
    readSync(fd, header, 0, 8, 0);
  } catch {
    fail(where + ' cannot be read: ' + shot.path);
    continue;
  } finally {
    if (fd !== undefined) {
      try { closeSync(fd); } catch { /* ignore */ }
    }
  }
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (!header || !header.equals(png)) {
    fail(where + ' is not a real PNG (bad signature): ' + shot.path);
    continue;
  }
  if (manifest.since) {
    const sinceMs = Date.parse(manifest.since);
    if (!Number.isNaN(sinceMs) && stat.mtimeMs + 1000 < sinceMs) {
      fail(where + ' is stale (modified before since): ' + shot.path);
      continue;
    }
  }
  screenshotReports.push({
    absPath,
    path: shot.path,
    caption: shot.caption,
    inspected: true,
    defects: defects || []
  });
}

const checkFails = checks.filter((c) => c && c.status !== 'pass').length;
const blocked = checks.filter((c) => c && c.status === 'blocked').length;
const screenshotDefects = screenshotReports.filter((s) => s.defects.length).length;
const effective = checkFails > 0 || screenshotDefects > 0
  ? (checkFails > 0 && blocked === checkFails ? 'blocked' : 'fail')
  : 'pass';
if (manifest.status === 'pass' && effective !== 'pass') {
  const reasons = [];
  if (checkFails) reasons.push(checkFails + ' check(s) not passing');
  if (screenshotDefects) reasons.push(screenshotDefects + ' screenshot(s) with defects');
  fail('status is "pass" but ' + reasons.join(' and ') + '. Report it honestly as fail/blocked.');
}

if (errors.length) {
  console.error('EVIDENCE MANIFEST INVALID');
  console.error('=========================');
  for (const error of errors) console.error('  x ' + error);
  if (warnings.length) for (const warning of warnings) console.error('  ! ' + warning);
  console.error('');
  console.error('No report written. Fix the manifest and run again.');
  process.exit(2);
}

const now = new Date().toISOString();
const lines = [];
lines.push('# Evidence: ' + manifest.task);
lines.push('');
lines.push('- Status: **' + String(manifest.status).toUpperCase() + '**');
lines.push('- Generated: ' + now);
if (manifest.since) lines.push('- Since: ' + manifest.since);
lines.push('');
lines.push('## Checks');
lines.push('');
lines.push('| Check | Command / Selector | Expected | Actual | Status | Evidence |');
lines.push('|---|---|---|---|---|---|');
for (const check of checks) {
  lines.push('| ' + escapeCell(check.name) + ' | ' + escapeCell(check.command) + ' | ' + escapeCell(check.expected) + ' | ' + escapeCell(check.actual) + ' | ' + String(check.status).toUpperCase() + ' | ' + escapeCell(check.evidence) + ' |');
}
lines.push('');
lines.push('## Screenshots');
lines.push('');
if (screenshotReports.length === 0) {
  lines.push('_No screenshots (ui: false)._');
  lines.push('');
}
for (const shot of screenshotReports) {
  lines.push('### ' + shot.caption);
  lines.push('');
  lines.push('![' + shot.caption + '](' + linkPath(shot.absPath) + ')');
  lines.push('');
  lines.push('- File: ' + shot.path);
  lines.push('- Inspected: yes');
  lines.push('- Defects: ' + (shot.defects.length ? shot.defects.join('; ') : 'none'));
  lines.push('');
}
lines.push('## Residual Risks');
lines.push('');
const risks = Array.isArray(manifest.residualRisks) ? manifest.residualRisks.filter(text) : [];
if (risks.length === 0) lines.push('- None found in the verified paths.');
else risks.forEach((risk) => lines.push('- ' + risk));
lines.push('');

await writeFile(resolve(outFile), lines.join('\n'), 'utf8');

console.log('');
console.log('EVIDENCE REPORT');
console.log('===============');
console.log('Task:        ' + manifest.task);
console.log('Status:      ' + String(manifest.status).toUpperCase() + ' (checks: ' + (checks.length - checkFails) + ' pass, ' + checkFails + ' not passing)');
console.log('Screenshots: ' + screenshotReports.length + ' inspected');
console.log('Report:      ' + resolve(outFile));
if (warnings.length) {
  console.log('');
  warnings.forEach((warning) => console.log('! ' + warning));
}
console.log('');

const failed = manifest.status !== 'pass' || effective !== 'pass';
if (failed) {
  console.error('VERIFICATION FAILED. The report was written; do not claim completion.');
  process.exit(1);
}
console.log('VERIFICATION PASSED. Attach the table and screenshots to the final response.');
process.exit(0);
