---
name: show-me-your-work
description: Use before finishing ANY engineering task to prove it actually works. Requires fresh .png screenshots that you open and visually inspect yourself, plus a final test-summary table with command/selector, expected vs actual, status, and evidence paths. This is the Pstack evidence gate. Triggers on "done", "finished", "verify", "screenshot", "show me", "evidence", or the end of every feature, fix, and rescue.
---

# Show Me Your Work (Evidence Before "Done")

A completion message without evidence is a guess. This skill forces the two things users cannot do themselves: look at the rendered screen with your own eyes, and map every claim to an artifact. If you did not open the screenshot, you did not verify the UI.

## Iron Laws

1. **NO EVIDENCE, NO DONE.** Every claim in the final message must map to a command output, a DOM assertion, a runtime log, or a screenshot path. "Should work" and "looks good" are not evidence.
2. **SCREENSHOTS ARE MANDATORY FOR UI.** Capture `.png` files for every claimed UI state: initial, key interaction, success, error, and the final state. A feature with no screenshot is not visually verified.
3. **OPEN AND INSPECT EVERY IMAGE.** Use an image-reading tool on each `.png`. File existence is not inspection. Check overlap, clipping, duplicate labels, raw @ text, missing remove buttons, double highlights, and stale panel content.
4. **FRESH ARTIFACTS ONLY.** Screenshots and logs must be generated after the last code change. Reusing yesterday's screenshot is fabrication. Record a `since` timestamp and verify file times.
5. **ALWAYS END WITH THE TABLE.** The final response contains a test-summary table: Check | Command / Selector | Expected | Actual | Status | Evidence. No exceptions, including small fixes.
6. **FAILURES STAY VISIBLE.** Never hide, delete, downgrade, or rename a failing check. If blocked, mark it `blocked` with the concrete reason. A green table with a hidden red check is worse than an honest failure.
7. **FIX WHAT THE SCREENSHOT REVEALS, THEN RESHOOT.** A clipped dropdown, overlapping chip, duplicate badge, or raw @ text in the textarea is a defect even if tests pass. Fix it, rerun, capture a new image, and inspect again.
8. **EVERY ACCEPTANCE CRITERION GETS A ROW.** If the plan says "one active row", the table has a row with the selector and the measured count.

## Workflow

### Step 1 - Collect raw evidence
- Test output: exact command, exit code, pass/fail/skip counts.
- Browser QA: `results.json` and `results.md` from `browser-dom-qa`.
- Runtime/log output for tool wiring.
- Screenshots from every key state, including failures.

### Step 2 - Visual inspection ritual
For each screenshot:
1. Open it with the image-reading tool. Actually look at the pixels.
2. Run the checks in `references/visual-review-checklist.md`.
3. If a defect appears, record it in the manifest and fix it.
4. Re-run the scenario and re-capture. Reset `inspected` to `false` until you open the new image.
5. Only then set `inspected: true` with a short note.

### Step 3 - Build the manifest
Copy `assets/evidence.example.json` and fill it:
- `checks`: one row per acceptance criterion and per test category.
- `screenshots`: every `.png` with caption, `inspected`, and `defects`.
- `since`: ISO timestamp of the last code change or the start of the verification run.
- `residualRisks`: honest unknowns, not a place to hide failures.

### Step 4 - Validate and render
~~~bash
node show-me-your-work/scripts/build-evidence.mjs evidence.json
~~~
The script:
- rejects missing fields, non-PNG files, unread images, and stale screenshots,
- refuses a `pass` status when any check failed or any screenshot has defects,
- writes `EVIDENCE.md` with the summary table and embedded screenshots,
- exits `1` when verification failed (the report is still written), `2` for an invalid manifest.

### Step 5 - Reply with the table
Use the exact final-response shape below. Link screenshots and the evidence file. State residual risks. Do not open with "Done!" before the evidence.

## Final Response Template

~~~markdown
## Summary
<What changed, in 1-3 sentences.>

## Verification
| Check | Command / Selector | Expected | Actual | Status | Evidence |
|---|---|---|---|---|---|
| Chips are DOM nodes | `[data-testid=composer-chip]` | count = 1 | count = 1 | PASS | qa/02-mention-chip.png, results.json#step-9 |
| Textarea is clean | `inputValue(composer-input)` | no "@" | "hello " | PASS | results.json#step-11 |
| Single active row | `[data-testid=mention-option][data-active=true]` | count = 1 | count = 1 | PASS | results.json#step-5 |
| Tab swaps content | click `right-tab-files` | files visible, terminal hidden | visible/hidden | PASS | qa/04-tab-files.png |
| Test suite | `bun test` | 0 failures | 42 passed, 0 failed | PASS | evidence/green.log |

## Screenshots
- ![](qa/01-picker-open.png) - picker open, one active row (inspected)
- ![](qa/02-mention-chip.png) - mention chip with remove button (inspected)
- ![](qa/04-tab-files.png) - Files panel after tab switch (inspected)

## Evidence
- `EVIDENCE.md`
- `qa/results.json`
- `evidence/green.log`

## Residual Risks
- <Only real unknowns. If none, say "None found in the verified paths.">
~~~

## Screenshot Coverage

Minimum for a composer/tool change:
1. Initial state.
2. Picker open with exactly one active row.
3. Mention or command chip inserted, remove button visible, textarea clean.
4. Chip removed and focus/state restored.
5. Right-panel tab switched with real content.
6. Error or disabled state, if the feature has one.
7. Failure screenshot if any check failed.

For a non-UI change, screenshots may be zero only when `ui: false` is set in the manifest and justified. Even then, command output and runtime logs are mandatory.

## What Counts as Evidence

| Claim | Acceptable evidence |
|---|---|
| "Tests pass" | exact command + exit code + pass/fail/skip counts |
| "Chip exists" | DOM count + screenshot showing the chip and remove button |
| "Textarea is clean" | `inputValue` assertion with the actual value |
| "One active row" | selector count === 1 + screenshot of the highlight |
| "Tool is wired" | runtime log/request/response + UI result screenshot |
| "Tab works" | target panel visible + previous hidden + screenshot |
| "No console errors" | `results.json` console error array empty |
| "Responsive" | screenshot at the narrow viewport |

## Red Flags - Stop Immediately

- You are about to write "Done" with no table.
- Screenshots exist but you never opened them.
- The table says PASS without a command, selector, or artifact.
- A screenshot is from before the last edit.
- A defect in the screenshot is described as "minor" and shipped.
- The failing check was removed from the table.
- The screenshot is cropped so the overlap/clipping is outside the frame.
- Evidence is only a test count, with no visual verification for a visual change.
- The final message claims a tab works but no panel content was asserted.

## Rationalization Prevention

| Excuse | Reality | Do instead |
|---|---|---|
| "Tests pass, screenshots are redundant." | Tests cannot see overlap, clipping, raw text, or duplicates. | Capture and inspect the key states. |
| "I generated the PNG, that is enough." | Generation is not inspection. | Open the image and record what you saw. |
| "The screenshot is from the last run, close enough." | Stale evidence hides the current bug. | Re-capture after the last change. |
| "The failure is unrelated, I'll omit it." | Omission is a false report. | Include it as FAIL/BLOCKED with the reason. |
| "The table is too long." | The table is the proof. | Keep it concise but complete. |
| "I'll fix the overlap later." | Later means shipped. | Fix, rerun, reshoot now. |
| "No time for the error state." | The error path is part of the feature. | Capture it or mark it blocked. |

## Handoff

- Plan with `atomic-plan`.
- Keep UI honest with `anti-slop-ui`.
- Wire and test with `real-wiring-tdd`.
- Generate browser evidence with `browser-dom-qa`.
- Finish here, with the table and inspected screenshots.

## Path Convention

Command examples assume the repository root, where the five skill folders live. If this skill is installed globally, set `SKILLS_DIR` to `~/.config/opencode/skills` and replace the leading folder with `$SKILLS_DIR` (PowerShell: `$env:SKILLS_DIR`). If vendored into a project, set `SKILLS_DIR` to that project root.

## Bundled Resources

- `references/evidence-template.md` - `EVIDENCE.md` structure and a filled example.
- `references/visual-review-checklist.md` - what to look for in each screenshot and what to do when you find it.
- `scripts/build-evidence.mjs` - validates the manifest, PNG signatures, freshness, inspection flags, and status consistency, then renders `EVIDENCE.md`.
- `assets/evidence.example.json` - a passing manifest to adapt.
