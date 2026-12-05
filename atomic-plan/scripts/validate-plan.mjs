#!/usr/bin/env node
/**
 * atomic-plan validator
 * Usage: node validate-plan.mjs <path-to-plan.json> [--strict]
 *
 * Exit codes: 0 = plan locked, 1 = invalid plan, 2 = bad invocation.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const planPath = args.find((a) => !a.startsWith('--'));
const strict = args.includes('--strict');

if (!planPath) {
  console.error('Usage: node validate-plan.mjs <plan.json> [--strict]');
  process.exit(2);
}

let plan;
try {
  plan = JSON.parse(readFileSync(resolve(planPath), 'utf8'));
} catch (error) {
  console.error('Cannot read plan JSON: ' + error.message);
  process.exit(2);
}

const errors = [];
const warnings = [];
const err = (task, message) => errors.push((task ? task + ': ' : '') + message);
const warn = (task, message) => warnings.push((task ? task + ': ' : '') + message);

const KINDS = ['test', 'implement', 'refactor', 'verify', 'docs'];
const STATUSES = ['pending', 'in_progress', 'passed', 'blocked'];
const VAGUE_TITLE = [
  /\bimplement ui\b/i,
  /\bfix bugs?\b/i,
  /\bupdate (components?|stuff|things)\b/i,
  /\bmisc\b/i,
  /\bvarious\b/i,
  /\bpolish\b/i,
  /\bclean ?up\b/i,
];
const FAKE_VERIFY = /^(true|echo\b|:\s*$|exit 0|manual|looks? good)/i;
const PLACEHOLDER_PATH = /(<[^>]+>|\*|\.\.\.|^\/|^[A-Za-z]:[\\/])/;

function nonEmptyString(value, minLength = 1) {
  return typeof value === 'string' && value.trim().length >= minLength;
}

if (!plan || typeof plan !== 'object' || Array.isArray(plan)) {
  console.error('Plan root must be a JSON object.');
  process.exit(1);
}
if (plan.schema !== 'atomic-plan/v1') err(null, 'schema must be "atomic-plan/v1".');
if (!nonEmptyString(plan.feature, 5)) err(null, 'feature must describe the work (>= 5 chars).');
if (plan.createdAt && Number.isNaN(Date.parse(plan.createdAt))) warn(null, 'createdAt is not a valid ISO date.');
if (!Array.isArray(plan.invariants) || plan.invariants.length === 0) {
  err(null, 'invariants must contain at least one must-remain-true statement.');
}

const declaredIds = new Map();
if (!Array.isArray(plan.testIds)) {
  err(null, 'testIds must be an array (use [] only when the plan has no UI).');
} else {
  for (const entry of plan.testIds) {
    if (!entry || !nonEmptyString(entry.id)) {
      err(null, 'every testIds entry needs a non-empty id.');
      continue;
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.id)) {
      err(null, 'testid "' + entry.id + '" must be kebab-case.');
    }
    if (declaredIds.has(entry.id)) err(null, 'duplicate testid declaration: ' + entry.id);
    declaredIds.set(entry.id, entry);
  }
}

if (!Array.isArray(plan.tasks) || plan.tasks.length === 0) {
  console.error('tasks must contain at least one task.');
  process.exit(1);
}

const ids = new Set();
const byBehavior = new Map();
const usedTestIds = new Set();
const order = new Map();

plan.tasks.forEach((task, index) => {
  const where = 'tasks[' + index + ']';
  if (!task || typeof task !== 'object') {
    err(where, 'task must be an object.');
    return;
  }
  if (!nonEmptyString(task.id)) {
    err(where, 'id is required.');
    return;
  }
  if (ids.has(task.id)) err(task.id, 'duplicate task id.');
  ids.add(task.id);
  order.set(task.id, index);
  const id = task.id;

  if (!/^[A-Z]+[0-9]+$/.test(id)) warn(id, 'id should look like T01, T02 ...');

  if (!nonEmptyString(task.title, 8)) {
    err(id, 'title must be at least 8 characters.');
  } else {
    if (VAGUE_TITLE.some((rx) => rx.test(task.title))) err(id, 'title is vague: "' + task.title + '". Name one outcome.');
    if (/\band\b/i.test(task.title)) warn(id, 'title contains "and"; confirm this is one outcome, not two.');
  }

  if (!KINDS.includes(task.kind)) err(id, 'kind must be one of: ' + KINDS.join(', ') + '.');
  if (!nonEmptyString(task.behavior) || !/^B[0-9]+$/.test(task.behavior)) {
    err(id, 'behavior must look like B1, B2 ...');
  } else {
    if (!byBehavior.has(task.behavior)) byBehavior.set(task.behavior, []);
    byBehavior.get(task.behavior).push(task);
  }

  if (!nonEmptyString(task.outcome, 10)) err(id, 'outcome must state the observable result (>= 10 chars).');

  if (!Array.isArray(task.files) || task.files.length === 0) {
    err(id, 'files must name at least one exact path.');
  } else {
    if (task.files.length > 3) err(id, 'touches ' + task.files.length + ' files; max 3 per atomic task.');
    for (const file of task.files) {
      if (!nonEmptyString(file)) err(id, 'files contains an empty entry.');
      else if (PLACEHOLDER_PATH.test(file)) err(id, 'file path is not exact: ' + file);
      else if (file.includes('\\')) warn(id, 'use forward slashes in path: ' + file);
    }
  }

  if (!Array.isArray(task.testIds)) {
    err(id, 'testIds must be an array.');
  } else {
    for (const testId of task.testIds) {
      if (!nonEmptyString(testId)) err(id, 'testIds contains an empty entry.');
      else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(testId)) err(id, 'testid "' + testId + '" must be kebab-case.');
      else if (!declaredIds.has(testId)) err(id, 'testid "' + testId + '" is not declared in top-level testIds.');
      else usedTestIds.add(testId);
    }
    const uiWords = /\b(ui|render|display|button|chip|tab|picker|composer|panel|menu|modal|badge)\b/i;
    if (task.testIds.length === 0 && uiWords.test((task.title || '') + ' ' + (task.outcome || ''))) {
      warn(id, 'looks like UI work but declares no data-testid.');
    }
  }

  if (!task.test || typeof task.test !== 'object') {
    err(id, 'test object is required: { file, name, command }.');
  } else {
    if (!nonEmptyString(task.test.file)) err(id, 'test.file is required.');
    if (!nonEmptyString(task.test.name, 12)) err(id, 'test.name must describe the assertion (>= 12 chars).');
    else if (/^(test|works|it works)$/i.test(task.test.name.trim())) err(id, 'test.name is not descriptive.');
    if (!nonEmptyString(task.test.command)) err(id, 'test.command is required.');
    else if (FAKE_VERIFY.test(task.test.command.trim())) err(id, 'test.command cannot be a no-op: ' + task.test.command);
  }

  if (!nonEmptyString(task.verify)) err(id, 'verify command is required.');
  else if (FAKE_VERIFY.test(task.verify.trim())) err(id, 'verify cannot be a no-op or manual claim: ' + task.verify);

  if (!Array.isArray(task.acceptance) || task.acceptance.length === 0) {
    err(id, 'acceptance must contain at least one checkable criterion.');
  } else {
    for (const criterion of task.acceptance) {
      if (!nonEmptyString(criterion, 8)) err(id, 'acceptance criterion is too short: ' + String(criterion));
    }
  }

  if (!Array.isArray(task.dependsOn)) {
    err(id, 'dependsOn must be an array (use [] when independent).');
  } else {
    for (const dep of task.dependsOn) {
      if (!ids.has(dep) && !plan.tasks.some((t) => t && t.id === dep)) err(id, 'dependsOn unknown task: ' + dep);
      else if (dep === id) err(id, 'task cannot depend on itself.');
      else if (order.has(dep) && order.get(dep) > index) err(id, 'dependsOn a later task: ' + dep);
    }
  }

  if (!Number.isInteger(task.estimateMinutes) || task.estimateMinutes < 1 || task.estimateMinutes > 20) {
    err(id, 'estimateMinutes must be an integer from 1 to 20. Split larger tasks.');
  }

  if (!STATUSES.includes(task.status)) err(id, 'status must be one of: ' + STATUSES.join(', ') + '.');
});

for (const testId of declaredIds.keys()) {
  if (!usedTestIds.has(testId)) warn(null, 'testid "' + testId + '" is declared but no task uses it.');
}

let totalTestTasks = 0;
for (const [behavior, tasks] of byBehavior) {
  const first = tasks[0];
  if (!first || first.kind !== 'test') {
    err(first ? first.id : behavior, behavior + ' must start with a test task (RED before code).');
  }
  tasks.forEach((task, position) => {
    if (task.kind === 'test') totalTestTasks += 1;
    if (task.kind === 'implement') {
      const priorTest = tasks.slice(0, position).some((t) => t.kind === 'test');
      if (!priorTest) err(task.id, behavior + ' implements before any RED test in this behavior.');
    }
  });
}
if (totalTestTasks === 0) err(null, 'plan has no test tasks. Test-first is mandatory.');

const printed = [];
printed.push('');
printed.push('ATOMIC PLAN VALIDATION');
printed.push('======================');
printed.push('Feature: ' + plan.feature);
printed.push('Tasks:   ' + plan.tasks.length + ' | Behaviors: ' + byBehavior.size + ' | Testids: ' + declaredIds.size);
printed.push('');

if (warnings.length) {
  printed.push('WARNINGS (' + warnings.length + ')');
  warnings.forEach((w) => printed.push('  ! ' + w));
  printed.push('');
}
if (errors.length) {
  printed.push('ERRORS (' + errors.length + ')');
  errors.forEach((e) => printed.push('  x ' + e));
  printed.push('');
  console.log(printed.join('\n'));
  console.error('PLAN NOT LOCKED. Fix every error above before touching source.');
  process.exit(1);
}

if (strict && warnings.length) {
  console.log(printed.join('\n'));
  console.error('PLAN NOT LOCKED (--strict): warnings must be resolved.');
  process.exit(1);
}

printed.push('PLAN LOCKED - no source edits before task execution.');
console.log(printed.join('\n'));
process.exit(0);
