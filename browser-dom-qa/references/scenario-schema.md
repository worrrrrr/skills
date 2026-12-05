# Scenario Schema

## Top level

~~~json
{
  "name": "composer-chips",
  "baseUrl": "http://localhost:5173",
  "viewport": { "width": 1440, "height": 900 },
  "timeoutMs": 10000,
  "failOnConsoleErrors": true,
  "failOnPageErrors": true,
  "failOnFailedRequests": false,
  "failOnHttpErrors": false,
  "ignoreConsolePatterns": ["favicon.ico"],
  "ignoreRequestPatterns": ["/favicon.ico"],
  "continueOnFailure": false,
  "steps": []
}
~~~

- `baseUrl` is required. Relative `goto` URLs are resolved against it.
- `failOnConsoleErrors` / `failOnPageErrors` default to `true`.
- `failOnFailedRequests` and `failOnHttpErrors` default to `false` but are always recorded.
- `ignoreConsolePatterns` / `ignoreRequestPatterns` are substrings, matched against the message/URL.
- `continueOnFailure` `false` stops at the first failed step. The failure screenshot is still taken.

## Selectors

Each step accepts exactly one of:
- `testId`: converted to `[data-testid="..."]`.
- `selector`: raw Playwright CSS selector.

Prefer `testId`. Use `selector` for compound state such as `[data-testid="mention-option"][data-active="true"]`.

Optional `nth` (0-based) selects one match for single-target actions (click, type, fill, press, attribute, input value). Use `expectCount` for multiplicity.

## Actions

| Action | Fields | What it does |
|---|---|---|
| `goto` | `url` | Navigate; waits for load |
| `click` | `testId` / `selector`, `button`, `clickCount` | Real mouse click |
| `dblclick` | selector fields | Real double click |
| `hover` | selector fields | Real pointer hover |
| `type` | `text`, selector fields, `clear`, `delay` | Click, optionally clear, then real keyboard typing |
| `fill` | `text`, selector fields | Fill input (setup only; not for chip insertion) |
| `press` | `key`, optional selector fields | Real key press, targeted or on page |
| `keyboardType` | `text` | `page.keyboard.type` without focusing |
| `selectOption` | `value`, selector fields | Native select |
| `waitFor` | selector fields, `state` | Wait for visible/hidden/attached |
| `expectVisible` | selector fields | Locator must be visible |
| `expectHidden` | selector fields | Locator must be hidden |
| `expectCount` | selector fields, `equals` / `atLeast` / `atMost` | Count matching elements |
| `expectSingleActive` | `selector` (default `[data-active="true"]`), optional `scope` | Exactly one active element |
| `expectText` | selector fields, `contains` / `equals` | Visible text assertion |
| `expectNotText` | selector fields, `text` | Text must be absent |
| `expectTextCount` | `text`, `equals`, optional `scope` | Count visible occurrences of exact text (duplicate labels) |
| `expectAttribute` | selector fields, `name`, `equals` / `contains` | Attribute assertion |
| `expectInputValue` | selector fields, `equals` / `contains` | Input value assertion |
| `expectInputValueNotContains` | selector fields, `text` | Input must not contain text |
| `expectNoRawTokenInInput` | selector fields, `tokens` (default `["@"]`) | Input must not contain raw token text |
| `expectRequest` | `urlContains`, `method`, `bodyContains`, `timeoutMs` | Wait for a recorded request; every body part must appear |
| `screenshot` | `name`, `fullPage`, optional selector fields | Save a PNG (full page by default) |

## Assertion semantics

- `expectCount` with `equals` polls until the count matches or times out.
- `expectSingleActive` is `expectCount` on the active selector with `equals: 1`.
- `expectText` uses `innerText` on the first match.
- `expectTextCount` uses `page.getByText(text, { exact: exact !== false })`; with `scope` it counts inside the scope.
- `expectRequest` searches requests recorded since the run started, in order.
- Every wait polls every 50ms up to `timeoutMs`; there are no fixed sleeps.

## Example: composer and tabs

~~~json
{
  "name": "composer-chips-and-tabs",
  "baseUrl": "http://localhost:5173",
  "viewport": { "width": 1440, "height": 900 },
  "steps": [
    { "action": "goto", "url": "/" },
    { "action": "click", "testId": "composer-input" },
    { "action": "type", "text": "hello @" },
    { "action": "expectVisible", "testId": "mention-picker" },
    { "action": "expectSingleActive", "selector": "[data-testid=mention-option][data-active=true]" },
    { "action": "screenshot", "name": "01-picker-open" },
    { "action": "press", "key": "ArrowDown" },
    { "action": "press", "key": "Enter" },
    { "action": "expectCount", "testId": "composer-chip", "equals": 1 },
    { "action": "expectAttribute", "testId": "composer-chip", "name": "data-chip-kind", "equals": "mention" },
    { "action": "expectInputValueNotContains", "testId": "composer-input", "text": "@" },
    { "action": "screenshot", "name": "02-mention-chip" },
    { "action": "click", "testId": "chip-remove" },
    { "action": "expectCount", "testId": "composer-chip", "equals": 0 },
    { "action": "type", "testId": "composer-input", "text": "/" },
    { "action": "press", "key": "Enter" },
    { "action": "expectAttribute", "testId": "composer-chip", "name": "data-chip-kind", "equals": "command" },
    { "action": "screenshot", "name": "03-command-chip" },
    { "action": "click", "testId": "right-tab-files" },
    { "action": "expectVisible", "testId": "right-panel-files" },
    { "action": "expectHidden", "testId": "right-panel-terminal" },
    { "action": "expectSingleActive", "selector": "[data-testid^=right-tab][data-active=true]" },
    { "action": "expectTextCount", "text": "Files", "equals": 1 },
    { "action": "screenshot", "name": "04-tab-files" }
  ]
}
~~~

## Output

The runner writes `results.json` and `results.md` to the output directory, plus PNGs. `results.json` includes per-step status, timings, console errors, page errors, failed requests, responses, and the request log.

Exit codes:
- `0` all steps and final checks passed.
- `1` at least one step or final check failed.
- `2` setup error (missing scenario, Playwright, browser, or invalid JSON).
