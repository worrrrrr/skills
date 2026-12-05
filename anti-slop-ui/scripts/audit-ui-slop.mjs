#!/usr/bin/env node
/**
 * audit-ui-slop.mjs
 * Finds hard UI slop signals in source files.
 *
 * Usage:
 *   node audit-ui-slop.mjs [paths...] [--strict] [--warn-only] [--out file.json]
 *
 * Exit: 0 = no errors, 1 = errors found (or warnings with --strict), 2 = bad usage.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, extname, resolve, relative } from 'node:path';

const rawArgs = process.argv.slice(2);
const flags = new Set(rawArgs.filter((a) => a.startsWith('--')));
const outIndex = rawArgs.indexOf('--out');
const outFile = outIndex >= 0 && rawArgs[outIndex + 1] ? rawArgs[outIndex + 1] : 'ui-slop-audit.json';
const roots = rawArgs.filter((a, i) => !a.startsWith('--') && (outIndex < 0 || i !== outIndex + 1));

const DEFAULT_ROOTS = ['src', 'app', 'components', 'lib'];
const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'coverage', '.next', '.svelte-kit',
  '.output', '.vercel', '.turbo', 'qa-artifacts', '.agents', 'vendor', 'target'
]);
const EXTENSIONS = new Set(['.svelte', '.tsx', '.jsx', '.vue', '.html', '.ts', '.js', '.mjs', '.cjs']);
const IGNORE_LABELS = new Set(['ok', 'yes', 'no', 'on', 'off', 'x', 'new', '...']);

const findings = [];
const testIdLocations = new Map();
const labelLocations = new Map();

function add(rule, severity, file, line, message, excerpt) {
  findings.push({
    rule,
    severity,
    file,
    line,
    message,
    excerpt: (excerpt || '').trim().slice(0, 180)
  });
}

function lineAt(text, index) {
  return text.slice(0, index).split('\n').length;
}

async function scanFile(file) {
  let text;
  try {
    text = await readFile(file, 'utf8');
  } catch {
    return;
  }
  if (text.length > 1024 * 1024) return;
  const lines = text.split('\n');
  const rel = relative(process.cwd(), file) || file;

  lines.forEach((line, i) => {
    const lineNo = i + 1;

    if (/\b(coming soon|not implemented|lorem ipsum|placeholder text)\b/i.test(line)) {
      add('placeholder-copy', 'error', rel, lineNo,
        'Visible placeholder or fake-feature copy.', line);
    }

    if (
      /on(?:click|:click)\s*=\s*\{\s*\(\s*\)\s*=>\s*\{\s*\}\s*\}/i.test(line) ||
      /on(?:click|:click)\s*=\s*\{\s*\(\s*\)\s*=>\s*(?:null|undefined|void 0)\s*\}/i.test(line) ||
      /on(?:click|:click)\s*=\s*\{\s*function\s*\(\s*\)\s*\{\s*\}\s*\}/i.test(line)
    ) {
      add('empty-handler', 'error', rel, lineNo,
        'Click handler does nothing. Remove the control or wire the real action.', line);
    }

    if (/onclick\s*=\s*["'](?:return false;?|void\(0\))?["']/i.test(line)) {
      add('empty-handler', 'error', rel, lineNo,
        'Inline onclick is a no-op.', line);
    }

    if (/href\s*=\s*["']#["']/.test(line)) {
      add('dead-link', 'warn', rel, lineNo,
        'href="#" is a dead control unless the click handler opens something real.', line);
    }

    if (/(?:draft|text|input|value)\s*\+\s*["'\x60]@/.test(line)) {
      add('raw-token-concat', 'error', rel, lineNo,
        'Appending a raw @ trigger to text state. Use a token array instead.', line);
    }
    if (/(?:draft|text|input|value)\s*=\s*\x60[^\x60]*@/.test(line)) {
      add('raw-token-concat', 'error', rel, lineNo,
        'Assigning a template literal containing a raw @ trigger to text state. Use a Token and render a chip.', line);
    }
    if (/(?:setDraft|setText|setInput|updateDraft)\s*\([^)]*["'\x60]@/.test(line)) {
      add('raw-token-concat', 'error', rel, lineNo,
        'Writing a raw @ mention into draft state. Insert a Token and render a chip.', line);
    }

    if (/data-testid\s*=\s*["']([^"']+)["']/.test(line)) {
      const rx = /data-testid\s*=\s*["']([^"']+)["']/g;
      let m;
      while ((m = rx.exec(line))) {
        const id = m[1];
        if (!testIdLocations.has(id)) testIdLocations.set(id, []);
        testIdLocations.get(id).push({ file: rel, line: lineNo });
      }
    }

    const textMatch = line.match(/>\s*([A-Z][A-Za-z0-9 &/+.-]{2,30})\s*</);
    const propMatches = line.matchAll(/(?:aria-label|label|title|placeholder)\s*=\s*["']([^"']{2,30})["']/g);
    const labels = [];
    if (textMatch) labels.push(textMatch[1]);
    for (const pm of propMatches) labels.push(pm[1]);
    for (const label of labels) {
      const norm = label.replace(/\s+/g, ' ').trim().toLowerCase();
      if (!norm || IGNORE_LABELS.has(norm) || /[{}()=]/.test(norm)) continue;
      if (!labelLocations.has(norm)) labelLocations.set(norm, []);
      labelLocations.get(norm).push({ label: label.trim(), file: rel, line: lineNo });
    }
  });

  const textareaRx = /<textarea\b[^>]*>/gis;
  let tm;
  while ((tm = textareaRx.exec(text))) {
    if (/\b(?:value|defaultValue|bind:value)\s*=\s*\{[^}]*[@/][^}]*\}/.test(tm[0])) {
      add('raw-token-textarea', 'error', rel, lineAt(text, tm.index),
        'Textarea value/binding appears to contain a raw @ or / token. Use chips.', tm[0]);
    }
  }
}

async function walk(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) await walk(full);
    } else if (EXTENSIONS.has(extname(entry.name))) {
      await scanFile(full);
    }
  }
}

const realRoots = roots.length ? roots : DEFAULT_ROOTS.filter((r) => existsSync(r));
if (!realRoots.length && !roots.length) {
  console.error('No source directories found. Pass a path, e.g. audit-ui-slop.mjs src');
  process.exit(2);
}
for (const root of realRoots) await walk(resolve(root));

for (const [id, locations] of testIdLocations) {
  if (locations.length > 1) {
    add('duplicate-testid', 'warn', locations[0].file, locations[0].line,
      'data-testid "' + id + '" appears ' + locations.length + ' times. Repeated list items should share one testid on a container, not duplicate ids.',
      locations.slice(0, 5).map((l) => l.file + ':' + l.line).join(', '));
  }
}

let labelWarnings = 0;
for (const [norm, locations] of labelLocations) {
  if (locations.length < 2) continue;
  if (labelWarnings >= 25) break;
  const files = [...new Set(locations.map((l) => l.file))];
  add('duplicate-label', 'warn', locations[0].file, locations[0].line,
    'Visible label "' + locations[0].label + '" appears ' + locations.length + ' times across ' + files.length + ' file(s). Confirm it is not the same fact rendered twice.',
    locations.slice(0, 6).map((l) => l.file + ':' + l.line).join(', '));
  labelWarnings += 1;
}


findings.sort((a, b) => {
  const rank = { error: 0, warn: 1, info: 2 };
  return rank[a.severity] - rank[b.severity] || a.file.localeCompare(b.file) || a.line - b.line;
});

const summary = {
  errors: findings.filter((f) => f.severity === 'error').length,
  warnings: findings.filter((f) => f.severity === 'warn').length,
  info: findings.filter((f) => f.severity === 'info').length,
  filesScannedRoots: realRoots
};
const report = {
  generatedAt: new Date().toISOString(),
  roots: realRoots,
  summary,
  findings
};
await writeFile(resolve(outFile), JSON.stringify(report, null, 2) + '\n', 'utf8');

console.log('');
console.log('ANTI-SLOP UI AUDIT');
console.log('==================');
console.log('Roots:    ' + realRoots.join(', '));
console.log('Errors:   ' + summary.errors + ' | Warnings: ' + summary.warnings + ' | Info: ' + summary.info);
console.log('Report:   ' + outFile);
console.log('');

const shown = findings.slice(0, 60);
for (const f of shown) {
  console.log('[' + f.severity.toUpperCase() + '] ' + f.rule + ' ' + f.file + ':' + f.line);
  console.log('  ' + f.message);
  if (f.excerpt) console.log('  > ' + f.excerpt);
}
if (findings.length > shown.length) {
  console.log('... ' + (findings.length - shown.length) + ' more findings in ' + outFile);
}

const strict = flags.has('--strict');
const warnOnly = flags.has('--warn-only');
if (!warnOnly && (summary.errors > 0 || (strict && summary.warnings > 0))) {
  console.error('');
  console.error('AUDIT FAILED. Fix ERROR findings before shipping; resolve or justify WARN findings in UI_INVENTORY.md.');
  process.exit(1);
}
console.log('');
console.log('AUDIT PASSED' + (summary.warnings ? ' with warnings - record decisions in UI_INVENTORY.md.' : '.'));
process.exit(0);
