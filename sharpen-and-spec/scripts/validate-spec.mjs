#!/usr/bin/env bun
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const specPath = resolve(process.cwd(), 'SPEC.md');
if (!existsSync(specPath)) {
  console.error('❌ SPEC GATE FAILED: SPEC.md does not exist at project root.');
  process.exit(1);
}

const raw = readFileSync(specPath, 'utf8');
const errors = [];

if (raw.trim().length < 1800) {
  errors.push(`SPEC.md is too shallow (${raw.trim().length} chars; minimum 1800 chars required for production depth).`);
}

const REQUIRED_SECTIONS = [
  'Executive Summary',
  'Canonical Screen Zone Allocation',
  'Proactive UX & Zero-Blank-Slate Contract',
  'Interactive DOM',
  'Real Tool, Multimodal & Panel Execution Architecture',
  'Failure Handling',
  'Automated Verification Matrix'
];

for (const sec of REQUIRED_SECTIONS) {
  if (!raw.toLowerCase().includes(sec.toLowerCase())) {
    errors.push(`Missing mandatory section heading containing: "${sec}"`);
  }
}

const REQUIRED_TEST_IDS = [
  'starter-card',
  'combobox-menu',
  'composer-chip',
  'ghost-text-hint',
  'followup-chip',
  'workspace-drawer'
];

for (const tid of REQUIRED_TEST_IDS) {
  if (!raw.includes(tid)) {
    errors.push(`Missing mandatory Playwright data-testid contract: "${tid}"`);
  }
}

const REQUIRED_CAPABILITIES = [
  { name: 'Builtin tools contract', regex: /\bbuiltin\b/i },
  { name: 'Script execution (Bun.spawn)', regex: /\bscript\b/i },
  { name: 'MCP client execution', regex: /\bmcp\b/i },
  { name: 'Multimodal image content parts', regex: /\bmultimodal\b|\bimage\/png\b/i },
  { name: 'Backspace chip deletion rule', regex: /\bBackspace\b/ },
  { name: 'Tab ghost-text completion rule', regex: /\bTab\b/ },
  { name: 'Multi-step budget >= 12', regex: /\bmaxSteps\b|\bstepCountIs\b/ }
];

for (const cap of REQUIRED_CAPABILITIES) {
  if (!cap.regex.test(raw)) {
    errors.push(`Missing architectural specification for: ${cap.name}`);
  }
}

const BANNED_WEASEL_PATTERNS = [
  { label: '"out of scope" excuse', regex: /\bout of scope\b/i },
  { label: '"future work / future enhancement" deferral', regex: /\bfuture (?:work|enhancement|version|phase)\b/i },
  { label: '"TBD / TODO" placeholder', regex: /\b(?:TBD|TODO|FIXME)\b/ },
  { label: '"metadata-only" tool cop-out', regex: /leave as metadata[- ]only|metadata only for now/i }
];

for (const banned of BANNED_WEASEL_PATTERNS) {
  if (banned.regex.test(raw)) {
    errors.push(`SPEC.md contains forbidden scope-shrinking phrase (${banned.label}). Specify complete working behavior instead.`);
  }
}

if (errors.length > 0) {
  console.error('❌ SPEC VALIDATION REJECTED — DO NOT WRITE APPLICATION CODE YET:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}

console.log('✅ SPEC.md PASSED ALL WSTACK ARCHITECTURAL & PROACTIVE UX GATES!');
