---
name: browser-dom-qa
description: Use after any UI or wiring change and before claiming completion. Forces real-browser Playwright QA with real keyboard and mouse input: verifies @mention and /command chips exist as DOM nodes with working remove buttons, exactly one picker row is highlighted, and right-side tabs actually swap live panels. Triggers on "QA", "test in the browser", "does it work", "chip", "tab", "highlight", "screenshot", or any UI claim.
---

# Browser DOM QA (Real Input, Real DOM)

Unit tests cannot prove that typing @ opens a picker, that Enter creates a chip, or that a tab swaps content. Only a real browser with real keyboard and mouse events can. This skill turns "I think it works" into measured DOM facts and screenshots.

## Iron Laws

1. **REAL BROWSER, REAL INPUT.** Launch Chromium (or Firefox/WebKit) through Playwright. Use `locator.click()`, `page.keyboard.type()`, and `locator.press()`. Do not use `element.click()` via `evaluate`, synthetic `dispatchEvent`, jsdom, or direct state mutation.
2. **SELECT BY CONTRACT.** Use `data-testid` from the plan. Raw CSS/text selectors are only for assertions about visible copy or structural counts. If a needed testid is missing, add it first (see `atomic-plan`).
3. **ASSERT DOM FACTS.** Count elements, read attributes, read input values, check visibility, record console/page/network errors. "Looks fine" is not a result.
4. **CHIPS ARE NODES, NOT TEXT.** After selecting an @mention or /command, assert: a chip element exists, it contains a real remove button, and the textarea value no longer contains the raw trigger/token.
5. **EXACTLY ONE ACTIVE ROW.** While a picker or tab group is open, assert exactly one element has the active state. Two highlights is a failure, not a style preference.
6. **TABS MUST SWAP CONTENT.** Clicking a right-panel tab must show the target panel, hide the previous one, and leave exactly one active tab. A heading swap over stale content fails.
7. **FRESH CONTEXT, CONDITION WAITS.** New browser context per scenario. No `waitForTimeout`; wait for a condition or a locator state.
8. **SCREENSHOT EVERY KEY STATE.** Happy path, picker open, chip inserted, chip removed, tab switched, and every failure. A run without artifacts is not evidence.

## Preflight

The runner needs the Playwright package and a browser binary:
~~~bash
bun add -D playwright
bunx playwright install chromium
# or: npm i -D playwright && npx playwright install chromium
~~~
The runner also works if only `@playwright/test` is installed.

Start the app and confirm the URL. The scenario's `baseUrl` must point at the running app.

## Workflow

### Step 1 - Map testids from the plan
Every step should target a `data-testid`. Required for the composer flow:
`composer-input`, `mention-picker`, `mention-option`, `composer-chip`, `chip-remove`, `composer-send`.
Required for the right panel: `right-tab-*`, `right-panel-*`.

### Step 2 - Write the scenario
Use `references/scenario-schema.md`. Start from `assets/composer-scenario.json` and adapt selectors/URLs.

### Step 3 - Run
~~~bash
node browser-dom-qa/scripts/dom-qa-run.mjs \
  --scenario qa/composer.json \
  --out qa-artifacts/composer
~~~
Add `--headed` to watch the run. Add `--browser firefox` to cross-check.

### Step 4 - Read the result, not just the exit code
- Open `results.json`: any failed step, console error, page error, failed request.
- Open every screenshot and inspect it (see `show-me-your-work`).
- If the run failed, fix the application, not the assertion. Never delete a failing step to get green.

### Step 5 - Run regression scenarios
At minimum:
- Keyboard-only chip insertion and removal.
- Mouse insertion and remove-button click.
- Duplicate insertion prevention.
- Right-panel tab switching.
- Error state (submit failure) if the feature has one.

### Step 6 - Hand off evidence
Pass `results.json` and the screenshots to `show-me-your-work`. The final report must include the DOM counts and the screenshot paths.

## Canonical Composer Scenario (what must be true)

| # | Real action | DOM assertion |
|---|---|---|
| 1 | Click `composer-input`, type `hello @` | Input value contains the typed text |
| 2 | Type `@` | `mention-picker` visible |
| 3 | Read active options | Exactly one `mention-option[data-active="true"]` and one `aria-selected="true"` |
| 4 | Press ArrowDown, Enter | Chip appears; picker closes |
| 5 | Count chips | Exactly 1 `composer-chip` with `data-chip-kind="mention"` |
| 5b | Count remove buttons | Exactly 1 `chip-remove` inside the chip |
| 5c | Read the remove button label | `aria-label` contains "Remove" |
| 6 | Read textarea value | Does not contain `@` |
| 7 | Click `chip-remove` | Chip count returns to 0; draft text preserved |
| 8 | Type `/`, select a command | Exactly 1 command chip; textarea has no `/cmd` text |
| 9 | Type a new mention, press Backspace on empty draft | Last chip removed; focus returns to textarea |
| 10 | Click `right-tab-files` | Files panel visible; previous panel hidden; one active tab |
| 11 | Screenshot each state | `01-picker`, `02-mention-chip`, `03-command-chip`, `04-tab-switch` |

## Red Flags - Stop Immediately

- The test calls `page.evaluate(() => document.querySelector(...).click())`.
- The test sets component state directly instead of typing/clicking.
- The test waits with `waitForTimeout(1000)`.
- A "chip" assertion only checks that the string "@src/app.ts" appears somewhere.
- The picker test does not assert the number of active rows.
- The tab test only checks the tab's own active class, not the panel content.
- Screenshots are taken only after everything passes.
- A failing scenario is deleted, skipped, or marked `test.fixme`.
- The app shows a console error but the run exits 0 because console errors are ignored.

## Rationalization Prevention

| Excuse | Reality | Do instead |
|---|---|---|
| "The unit test covers the chip." | Units do not prove DOM nodes, focus, or real key events. | Run the browser scenario. |
| "Clicking via evaluate is faster." | It bypasses hit-testing, overlays, and real event order. | Use `locator.click()`. |
| "The chip text is in the textarea, close enough." | That is the exact defect this skill exists to catch. | Assert a chip node and a clean textarea. |
| "Two highlights look fine visually." | Keyboard selection becomes ambiguous. | Assert active count === 1. |
| "The tab heading changed, the tab works." | Stale content is still visible. | Assert target panel visible and previous hidden. |
| "The test is flaky, add a sleep." | Sleeps hide races and slow the suite. | Wait for the condition with a locator. |
| "No time for screenshots." | Then there is no evidence to review. | Capture at least the four canonical states. |
| "Console errors are unrelated." | They often reveal the broken wiring. | Fix or explicitly ignore with a documented pattern. |

## Handoff

- Plan selectors and steps with `atomic-plan`.
- Keep UI contracts honest with `anti-slop-ui`.
- Wire the runtime with `real-wiring-tdd`.
- Package screenshots and the test table with `show-me-your-work`.

## Path Convention

Command examples assume the repository root, where the five skill folders live. If this skill is installed globally, set `SKILLS_DIR` to `~/.config/opencode/skills` and replace the leading folder with `$SKILLS_DIR` (PowerShell: `$env:SKILLS_DIR`). If vendored into a project, set `SKILLS_DIR` to that project root.

## Bundled Resources

- `references/dom-qa-checklist.md` - composer, picker, chip, tab, layout, accessibility, console/network checks.
- `references/scenario-schema.md` - scenario JSON schema, every supported action, and examples.
- `assets/composer-scenario.json` - a ready-to-adapt scenario for chips, backspace removal, and right-tab switching.
- `scripts/dom-qa-run.mjs` - Playwright runner with real input, DOM assertions, screenshots, console/network capture, and JSON results.
