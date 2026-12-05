# Evidence Template

## 1. Manifest schema

~~~json
{
  "task": "Composer mention chips",
  "ui": true,
  "status": "pass",
  "since": "2026-12-05T10:00:00.000Z",
  "checks": [
    {
      "name": "Chip is a DOM node",
      "command": "dom-qa-run.mjs --scenario composer.json",
      "expected": "composer-chip count = 1",
      "actual": "count = 1, kind = mention",
      "status": "pass",
      "evidence": "qa/results.json#step-9"
    }
  ],
  "screenshots": [
    {
      "path": "qa/02-mention-chip.png",
      "caption": "Mention chip with a visible remove button",
      "inspected": true,
      "defects": []
    }
  ],
  "residualRisks": []
}
~~~

Field rules:
- `task` non-empty.
- `ui` defaults to `true`. Set `false` only for non-visual work, with a reason in `residualRisks`.
- `status` is `pass`, `fail`, or `blocked`.
- `since` optional ISO time. When present, every screenshot must be modified at or after it.
- `checks` at least one. Each check needs `name`, `command`, `expected`, `actual`, `status`, `evidence`.
- A `pass` check needs a non-empty `actual` and `evidence`.
- `screenshots` at least one when `ui` is true. Each needs a `.png` path, caption, `inspected: true`, and a `defects` array.
- Any screenshot with defects forces the overall status away from `pass`.
- Any failed or blocked check forces the overall status away from `pass`.

## 2. EVIDENCE.md structure

~~~markdown
# Evidence: <task>

- Status: **PASS**
- Generated: 2026-12-05T10:20:00.000Z
- Since: 2026-12-05T10:00:00.000Z

## Checks

| Check | Command / Selector | Expected | Actual | Status | Evidence |
|---|---|---|---|---|---|
| Chip is a DOM node | [data-testid=composer-chip] | count = 1 | count = 1 | PASS | qa/results.json#step-9 |
| Textarea is clean | inputValue(composer-input) | no @ | "hello " | PASS | qa/results.json#step-11 |
| One active row | [data-testid=mention-option][data-active=true] | count = 1 | count = 1 | PASS | qa/results.json#step-5 |
| Tab switches panels | click right-tab-files | files visible, terminal hidden | visible/hidden | PASS | qa/results.json#step-23 |
| Full suite | bun test | 0 failures | 42 passed | PASS | evidence/green.log |

## Screenshots

### 01-picker-open
![01-picker-open](qa/01-picker-open.png)

- File: qa/01-picker-open.png
- Inspected: yes
- Defects: none

### 02-mention-chip
![02-mention-chip](qa/02-mention-chip.png)

- File: qa/02-mention-chip.png
- Inspected: yes
- Defects: none

## Residual Risks

- None found in the verified paths.
~~~

## 3. Filled example (composer)

~~~json
{
  "task": "Composer mention chips and right-panel tabs",
  "ui": true,
  "status": "pass",
  "since": "2026-12-05T10:00:00.000Z",
  "checks": [
    {
      "name": "Mention picker opens with one active row",
      "command": "dom-qa-run.mjs --scenario qa/composer.json",
      "expected": "picker visible, active count = 1",
      "actual": "visible, active count = 1",
      "status": "pass",
      "evidence": "qa/results.json#step-5"
    },
    {
      "name": "Enter creates a mention chip",
      "command": "dom-qa-run.mjs --scenario qa/composer.json",
      "expected": "composer-chip count = 1, kind = mention",
      "actual": "count = 1, kind = mention",
      "status": "pass",
      "evidence": "qa/results.json#step-9"
    },
    {
      "name": "Textarea has no raw token",
      "command": "inputValue(composer-input)",
      "expected": "no @",
      "actual": "hello ",
      "status": "pass",
      "evidence": "qa/results.json#step-11"
    },
    {
      "name": "Remove button deletes the chip",
      "command": "click chip-remove",
      "expected": "composer-chip count = 0",
      "actual": "count = 0",
      "status": "pass",
      "evidence": "qa/results.json#step-14"
    },
    {
      "name": "Backspace removes the last chip",
      "command": "press Backspace on empty composer",
      "expected": "composer-chip count = 0",
      "actual": "count = 0, focus restored",
      "status": "pass",
      "evidence": "qa/results.json#step-22"
    },
    {
      "name": "Right tab swaps live content",
      "command": "click right-tab-files",
      "expected": "files visible, terminal hidden, one active tab",
      "actual": "visible/hidden, active count = 1",
      "status": "pass",
      "evidence": "qa/results.json#step-26"
    }
  ],
  "screenshots": [
    {
      "path": "qa/01-picker-open.png",
      "caption": "Mention picker with exactly one active row",
      "inspected": true,
      "defects": []
    },
    {
      "path": "qa/02-mention-chip.png",
      "caption": "Mention chip with visible remove button",
      "inspected": true,
      "defects": []
    },
    {
      "path": "qa/03-command-chip.png",
      "caption": "Command chip created from the slash picker",
      "inspected": true,
      "defects": []
    },
    {
      "path": "qa/04-tab-files.png",
      "caption": "Files panel after switching tabs",
      "inspected": true,
      "defects": []
    }
  ],
  "residualRisks": [
    "Mobile viewport not part of this run; verify at 390px before shipping."
  ]
}
~~~

## 4. Final chat response

Use the table from the SKILL.md final-response template. Every row must have a real command or selector and an artifact. Put screenshots under a separate heading, and list residual risks even when the status is pass.
