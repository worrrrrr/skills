# Plan Format

## 1. `PLAN.md` template

~~~markdown
# Plan: <feature or fix>

## Goal
<One paragraph. What the user can do after this that they could not do before.>

## Baseline
- Branch / commit:
- Existing tests: <command> -> <pass/fail count>
- Dev server:
- Known failures:

## Invariants (must remain true)
1. <e.g. The textarea never contains raw @mention text after selection.>
2. <e.g. Exactly one right-panel tab is active.>

## Behavior Contracts
- B1: Given ..., when ..., then ...; on failure ...
- B2: ...

## data-testid Contract
| testid | Element | Behavior | Task |
|---|---|---|---|
| composer-input | textarea | B1 | T01 |
| mention-picker | listbox | B1 | T02 |
| composer-chip | chip node | B2 | T03 |

## Tasks
| # | Kind | Task | Files | Test | Verify | Est |
|---|---|---|---|---|---|---|
| T01 | test | RED: @ opens picker | tests/composer.spec.ts | composer opens picker | bun test composer | 8m |
| T02 | implement | Render picker | src/Composer.svelte | same | bun run check | 12m |

## Execution Log
| Task | Status | Evidence |
|---|---|---|
| T01 | passed | RED output: 1 failed ... |

## Risks / Unknowns
- ...

## Revisions
- Rev 2 (reason): ...
~~~

## 2. `plan.json` schema

~~~json
{
  "schema": "atomic-plan/v1",
  "feature": "Composer mention chips",
  "createdAt": "2026-12-05T00:00:00.000Z",
  "invariants": [
    "The textarea never contains raw @mention text after selection.",
    "Exactly one option row is active while the picker is open."
  ],
  "testIds": [
    { "id": "composer-input", "element": "textarea", "behaviors": ["B1"] },
    { "id": "mention-picker", "element": "listbox", "behaviors": ["B1"] },
    { "id": "composer-chip", "element": "chip", "behaviors": ["B2"] },
    { "id": "chip-remove", "element": "button", "behaviors": ["B2"] }
  ],
  "tasks": [
    {
      "id": "T01",
      "title": "Add RED test for @ opening the mention picker",
      "kind": "test",
      "behavior": "B1",
      "outcome": "A failing test proves typing @ shows one active option.",
      "files": ["tests/composer.spec.ts"],
      "testIds": ["composer-input", "mention-picker"],
      "test": {
        "file": "tests/composer.spec.ts",
        "name": "typing @ opens the mention picker with one active option",
        "command": "bun test tests/composer.spec.ts"
      },
      "verify": "bun test tests/composer.spec.ts",
      "acceptance": [
        "The test fails for the expected reason before implementation.",
        "The failure output names the missing picker, not a syntax error."
      ],
      "dependsOn": [],
      "estimateMinutes": 8,
      "status": "pending"
    }
  ]
}
~~~

## 3. Worked slice: composer mention chip

~~~text
B1  @ opens picker with exactly one active row
    T01 test: RED - picker appears, active count === 1
    T02 implement: render filtered picker, single activeIndex
    T03 test: RED - ArrowDown moves active row, wrap behavior
    T04 implement: keyboard navigation without double highlight
    T05 verify: run unit tests + screenshot picker

B2  Enter converts selection into a real chip
    T06 test: RED - chip node exists with remove button
    T07 implement: append token, remove trigger text from textarea
    T08 test: RED - textarea value contains no "@" after insert
    T09 implement: serialize tokens + draft, keep textarea clean
    T10 verify: browser QA + screenshot

B3  Backspace on empty draft removes the last chip
    T11 test: RED - chip count drops, focus returns to input
    T12 implement: keyboard handler

B4  /command uses the same token pipeline
    T13 test: RED - command chip kind === "command"
    T14 implement: shared picker source for mentions and commands
~~~

## 4. Acceptance criteria quality

Good:
- `[data-testid="mention-option"][data-active="true"]` count is exactly 1.
- `[data-testid="composer-input"]` value does not include `@`.
- Clicking `[data-testid="chip-remove"]` removes that chip and leaves the draft untouched.

Bad:
- "Picker looks good."
- "Chips work."
- "No errors."
- "Tests pass" (which tests? which command? what output?).
