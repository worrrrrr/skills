---
name: atomic-plan
description: Superpowers-style planning that must run BEFORE any code edit on a feature, refactor, rescue, or bug fix. Splits work into atomic, independently verifiable tasks with exact file paths, data-testid contracts, test-first steps, and verification commands. Triggers on "plan", "break it down", "tasks", "roadmap", "what's the order", or any change touching more than one file / taking longer than 15 minutes.
---

# Atomic Plan (Superpowers-style)

A plan is not a wish list. It is a sequence of small, falsifiable steps. If a step cannot be verified in isolation, it is not atomic yet, and ambiguity will turn into slop during implementation.

## Iron Laws

1. **NO SOURCE EDIT BEFORE PLAN LOCK.** Read code, run existing tests, inspect the runtime. Do not modify application files until `PLAN.md` and `plan.json` exist and `validate-plan.mjs` exits `0`.
2. **ONE TASK = ONE OBSERVABLE OUTCOME.** A task that says "build the composer" is five tasks wearing a trench coat. Target 2-15 minutes and at most 3 files per task. If the title needs "and", split it.
3. **EVERY TASK NAMES ITS CONTRACT.** Exact file paths, exact `data-testid`s, exact test file + test name, exact verification command, and acceptance criteria that a machine or a screenshot can check. Missing any field means the task is not ready.
4. **TEST TASK BEFORE IMPLEMENT TASK.** For every behavior slice, the first task is a failing test (RED). The implementation task follows. A slice with no red test is not allowed to start.
5. **EXECUTE ONE TASK AT A TIME.** Finish, verify, record evidence, mark it passed, then start the next. Never batch five unverified edits and hope.
6. **SCOPE CHANGES ARE APPENDED, NOT REWRITTEN.** New facts may add a revision with a reason. Never silently rewrite a requirement to make failing work look complete.

## Workflow

### Step 0 - Read-only reconnaissance
- Locate the real entry points, state owners, tool registry, and existing `data-testid`s.
- Run the current test/check commands and record the baseline (pass count, known failures). A plan built on a false baseline is fiction.
- Note constraints: framework, router, state library, test runner, dev server URL, existing conventions.

### Step 1 - Write the behavior contract
For each user-visible behavior, write one line in this shape:

`Given <state>, when <real user action>, then <observable DOM/runtime result>; on failure <visible error path>.`

Examples:
- `When the user types "@" in the composer, a picker appears with exactly one active row; ArrowDown/Enter inserts a mention chip and removes the trigger text from the textarea.`
- `When the user clicks the "Files" right-panel tab, the Files panel becomes visible, the previous panel is hidden, and no duplicate "Files" heading remains elsewhere.`

### Step 2 - Slice vertically
Each slice must produce observable behavior end to end (UI + state + runtime + error path), not a horizontal layer.

Good slices:
1. `@` opens the picker with one active row.
2. Enter inserts a removable mention chip and cleans the textarea.
3. Backspace on empty draft removes the last chip.
4. Sending serializes `tokens + draft` into the request payload.
5. `/command` uses the same chip pipeline.
6. The right-panel tab switches live content.

Bad slices: "build all components", "add all CSS", "wire the backend", "polish UI later".

### Step 3 - Write the plan
Read `references/plan-format.md` and produce:
- `PLAN.md` - human-readable goal, invariants, test-id contract, ordered task table, risks.
- `plan.json` - machine-readable tasks validated by the script.

Every behavior gets at least a RED test task, an implement task, and a verify task. UI tasks also name their `data-testid`s.

### Step 4 - Validate the plan
~~~bash
node atomic-plan/scripts/validate-plan.mjs plan.json
~~~
Exit `0` is the plan lock. On failure, fix the plan - do not start coding.

### Step 5 - Execute the loop
For each task in order:
1. Mark `in_progress`.
2. If `kind: "test"`, write the failing test and run it. Save the RED output.
3. If `kind: "implement"`, write the smallest change that makes the red test green.
4. Run `verify` plus the task's test command. Save the GREEN output.
5. Check every acceptance criterion. For UI, capture a screenshot and inspect it.
6. Mark `passed` with evidence. Only then start the next task.

### Step 6 - Replan on new facts
If reconnaissance or a failing test reveals a wrong assumption, append a revision to `PLAN.md` (`Revision 2: reason`) and add/remove tasks in `plan.json`. Never edit the goal silently.

## Task Schema (minimum)

| Field | Meaning |
|---|---|
| `id` | Stable ID: `T01`, `T02` ... |
| `title` | One outcome, imperative, no "and". |
| `kind` | `test`, `implement`, `refactor`, `verify`, or `docs`. |
| `behavior` | Behavior-contract ID (`B1`, `B2`). Test and implement tasks share it. |
| `files` | Exact repo-relative paths that will change. No globs, no `<placeholder>`. |
| `testIds` | Exact `data-testid` values added or relied on. Empty only for non-UI work. |
| `test` | `{ file, name, command }` for the test that proves this task. |
| `verify` | Command that must exit `0` after the task. |
| `acceptance` | Checkable statements, at least one. |
| `dependsOn` | Task IDs that must be `passed` first. |
| `estimateMinutes` | 1-20. If larger, split. |
| `status` | `pending`, `in_progress`, `passed`, `blocked`. |

## data-testid Rules

- Kebab-case, semantic, stable: `composer-chip`, `chip-remove`, `mention-picker`, `right-tab-files`.
- Never encode position (`chip-1`), color, or framework internals (`svelte-abc`).
- Repeated list items share one testid and carry identity in `data-chip-value` / `data-tab-id`.
- Every interactive element named in a behavior gets a testid. Every testid in the plan is used by at least one test.
- A testid is a public contract: `browser-dom-qa` will select it. Renaming it is a breaking change, not cleanup.

## Red Flags - Stop and Fix the Plan

- A task says "implement UI", "fix bugs", "update components", "misc", or "various".
- A task lists more than 3 files or has no file path.
- The plan has implementation tasks before any test task.
- A UI task has no testids.
- Verification is "looks good", "manual check", or a command that cannot fail.
- The plan hides a whole subsystem behind one task ("wire all tools").
- You are about to skip planning because "it's obvious".

## Rationalization Prevention

| Excuse | Reality | Do instead |
|---|---|---|
| "This is a small change, planning wastes time." | Small changes touching shared state are where regressions hide. | Write a 5-task plan in under two minutes; validate it. |
| "I'll write tests after it works." | After-the-fact tests encode the implementation's bugs as expected behavior. | Write the RED test first; save its failure output. |
| "The task is clear enough without file paths." | Unnamed files become 14-file diffs and merge conflicts. | Name every file in `plan.json`. |
| "I can do these three tasks together." | Unverified batches make failures unattributable. | Finish and verify one task, then the next. |
| "The test is hard to write, I'll verify manually." | Manual verification is not repeatable and gets skipped under pressure. | Find the lowest testable seam; if still blocked, write a TODO task with a concrete reason. |
| "I'll adjust the requirement so the failing check passes." | Rewriting scope is how fake completion ships. | Append a revision with evidence; keep the original goal visible. |

## Handoff

- Execute RED/GREEN tasks with `real-wiring-tdd`.
- Enforce UI invariants and chip DOM with `anti-slop-ui`.
- Verify interactions in a real browser with `browser-dom-qa`.
- Finish with screenshots and the test-summary table from `show-me-your-work`.

## Path Convention

Command examples assume the repository root, where the five skill folders live. If this skill is installed globally, set `SKILLS_DIR` to `~/.config/opencode/skills` and replace the leading folder with `$SKILLS_DIR` (PowerShell: `$env:SKILLS_DIR`). If vendored into a project, set `SKILLS_DIR` to that project root.

## Bundled Resources

- `references/plan-format.md` - full `PLAN.md` template, `plan.json` example, and a worked composer-chip plan.
- `scripts/validate-plan.mjs` - schema, ordering, testid, and vagueness gate. Run before coding.
- `assets/example-plan.json` - a passing reference plan for the validator.
