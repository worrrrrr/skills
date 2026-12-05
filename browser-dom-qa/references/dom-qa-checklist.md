# DOM QA Checklist

## Preflight

- [ ] App is running; `baseUrl` responds.
- [ ] Playwright package and browser binary are installed.
- [ ] Testids from `plan.json` exist in the DOM.
- [ ] Scenario starts with a fresh context and a clean storage state.
- [ ] Viewport matches the target (desktop 1440x900 and at least one narrow width for the composer).
- [ ] Console, pageerror, and request listeners are attached before the first navigation.

## Composer input

- [ ] Clicking `composer-input` focuses the real textarea.
- [ ] Typing @ with a real keyboard opens the picker.
- [ ] Typing @ mid-word (email/URL) does **not** open the picker.
- [ ] Typing after the @ filters options.
- [ ] Backspace in the query updates the filter and closes at the trigger boundary.
- [ ] Escape closes the picker and keeps the typed text.
- [ ] No results shows an explicit empty row, not a blank box.
- [ ] IME composition does not trigger selection or submit.

## Picker and highlight

- [ ] Exactly one row has `data-active="true"`.
- [ ] Exactly one row has `aria-selected="true"`.
- [ ] ArrowDown/ArrowUp move the active row; the previous row loses active state.
- [ ] Hovering a row updates the active row without creating a second highlight.
- [ ] Enter/Tab selects the active row; the picker closes.
- [ ] Mouse click selects the clicked row.
- [ ] The picker is not clipped by the composer container and is not covered by a footer.

## Chip insertion

- [ ] `composer-chip` exists as an element (not a substring).
- [ ] `data-chip-kind` is correct (`mention` / `command` / `attachment`).
- [ ] `data-chip-value` matches the selected option.
- [ ] The chip label is visible and readable.
- [ ] `chip-remove` is a real `button type="button"`.
- [ ] The remove button is visible without hover.
- [ ] `composer-input` value no longer contains the trigger text or the selected token.
- [ ] The draft text before/after the trigger is preserved.
- [ ] Selecting the same token twice does not create two identical chips (or, if allowed, shows a count).

## Chip removal

- [ ] Clicking `chip-remove` removes exactly one chip by id.
- [ ] The draft text is unchanged by removal.
- [ ] Backspace on an empty draft removes the last chip.
- [ ] Focus returns to the textarea after keyboard removal.
- [ ] A focused chip can be removed with Backspace/Delete.
- [ ] No orphan chip remains hidden in the DOM.
- [ ] Sending after removal does not include the removed token.

## Serialization and send

- [ ] Clicking send issues a request (or calls the runtime) with `{ text, tokens }`.
- [ ] The request body contains the selected tokens; use `expectRequest` with `bodyContains`.
- [ ] Send is disabled only when both draft and tokens are empty.
- [ ] After success, draft and chips are cleared.
- [ ] After failure, draft and chips are preserved and an error is visible.
- [ ] Enter sends; Shift+Enter inserts a newline.

## Right-side tabs

- [ ] Exactly one right tab has the active state.
- [ ] Clicking a tab makes its panel visible.
- [ ] The previously visible panel is hidden (not just covered).
- [ ] The panel content is the real content for that tab (not a reused heading).
- [ ] No stale content from the previous panel remains visible.
- [ ] No duplicate heading with the same label exists elsewhere on screen.
- [ ] Tab state is keyboard reachable (Arrow keys/Enter per spec).
- [ ] Rapid tab switching does not leave two panels visible.

## Layout and visual

- [ ] No overlap between chips, textarea, send button, and picker.
- [ ] Long chip labels truncate with a tooltip, not push the send button off-screen.
- [ ] Picker dropdown is within the viewport and above the mobile keyboard.
- [ ] Remove buttons meet the 44px touch target on mobile.
- [ ] Focus rings are visible on chips, buttons, and tabs.
- [ ] Dark/light theme (if supported) keeps text contrast readable.
- [ ] Loading, empty, error, and disabled states are visually distinct.

## Console and network

- [ ] No uncaught page errors.
- [ ] No console errors (or each ignored pattern is documented in the scenario).
- [ ] No failed requests for app assets or API calls.
- [ ] No HTTP 4xx/5xx during the happy path.
- [ ] No duplicate send requests from a double click.
- [ ] The request payload is structured tokens, not a flattened string with @ text.

## Evidence

- [ ] Screenshots captured: initial, picker open, chip inserted, chip removed, command chip, tab switch, failure (if any).
- [ ] `results.json` saved with per-step status and timings.
- [ ] Every screenshot was opened and visually inspected, not just generated.
- [ ] Failures include a screenshot and a clear error message.
- [ ] The final summary table maps each check to its command/selector and evidence.
