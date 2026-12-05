#!/usr/bin/env bun
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ledgerPath = resolve(process.cwd(), 'tasks.json');
if (!existsSync(ledgerPath)) {
  console.error('❌ LEDGER BLOCKED: tasks.json does not exist at repo root. Load a playbook first.');
  process.exit(1);
}

let ledger;
try {
  ledger = JSON.parse(readFileSync(ledgerPath, 'utf8'));
} catch (err) {
  console.error(`❌ LEDGER BLOCKED: Invalid JSON in tasks.json (${err.message}).`);
  process.exit(1);
}

if (!Array.isArray(ledger.tasks) || ledger.tasks.length < 5) {
  console.error('❌ LEDGER BLOCKED: tasks.json must contain all steps from the selected WStack playbook (>= 5 tasks).');
  process.exit(1);
}

const errors = [];
for (const task of ledger.tasks) {
  if (!task.id || !task.requirement) {
    errors.push(`Task missing id or requirement: ${JSON.stringify(task)}`);
    continue;
  }
  if (task.status === 'pending' || task.status === 'in_progress') {
    errors.push(`[${task.id}] Still "${task.status}": ${task.playbookStep || task.requirement}`);
  } else if (task.status === 'skipped') {
    if (!task.skipReason || task.skipReason.trim().length < 15) {
      errors.push(`[${task.id}] Marked "skipped" without a concrete technical skipReason (>= 15 chars).`);
    }
  } else if (task.status === 'passed') {
    if (!task.evidence || task.evidence.trim().length < 20) {
      errors.push(`[${task.id}] Marked "passed" WITHOUT concrete measured evidence (>= 20 chars).`);
    }
  } else {
    errors.push(`[${task.id}] Unknown status "${task.status}".`);
  }
}

if (errors.length > 0) {
  console.error('❌ WSTACK COMPLETION REJECTED — UNFINISHED OR UNVERIFIED WORK:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}

console.log(`✅ WSTACK LEDGER VERIFIED: All ${ledger.tasks.length} playbook tasks passed with recorded evidence.`);
