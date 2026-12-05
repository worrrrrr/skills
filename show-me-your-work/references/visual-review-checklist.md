# Visual Review Checklist

Open every `.png` with an image-reading tool. Walk this list against the pixels, not against your memory of the code.

## 1. Composition and layout

- [ ] No element overlaps another unless intentionally layered (dropdown over content is allowed).
- [ ] No text is clipped, truncated without an ellipsis, or hidden behind a sticky header/footer.
- [ ] Chips wrap instead of overflowing the composer.
- [ ] The send button stays reachable with long chips and at narrow widths.
- [ ] The picker is fully inside the viewport and not covered by other UI.
- [ ] Spacing is consistent; no accidental double padding or collapsed gaps.
- [ ] Empty areas are intentional, not a sign that content failed to load.

## 2. Duplicate UI

- [ ] Each fact appears once: status, model, provider, token count, shortcuts, account.
- [ ] No two identical labels for the same action.
- [ ] No duplicated badge, heading, or total in another panel.
- [ ] The right panel does not repeat a heading already in the main stage unless the scope differs and is labeled.
- [ ] One active tab, one active filter, one active picker row.

## 3. Composer and chips

- [ ] Chips are visible rounded elements, not raw text in the textarea.
- [ ] Each chip shows a label and a remove button.
- [ ] The remove button is visible without hover.
- [ ] The textarea contains only free text; no leftover trigger or token.
- [ ] The chip tray does not push the input off-screen.
- [ ] Focus ring is visible on the chip or remove button.
- [ ] Typing does not leave a stray @ or / before the caret.

## 4. Picker

- [ ] Exactly one row is highlighted.
- [ ] The highlighted row is clearly distinguishable from hover and default rows.
- [ ] The dropdown is anchored to the composer, not floating far away.
- [ ] The empty-result state is explicit.
- [ ] The dropdown is not clipped by overflow: hidden.
- [ ] Long option labels truncate or wrap without breaking the row height.

## 5. Right panel and tabs

- [ ] The target panel is visible after the click.
- [ ] The previous panel is hidden, not merely behind the new one.
- [ ] Panel content is specific to the tab (not a generic heading swap).
- [ ] No stale content from the previous tab remains.
- [ ] The active tab is visually obvious.
- [ ] Panel scroll position and width are sane.
- [ ] No duplicate tab labels in the header and body.

## 6. States

- [ ] Loading state is visible and does not look frozen.
- [ ] Error state is specific and actionable, not a blank box.
- [ ] Empty state explains the next real action.
- [ ] Disabled state is visibly disabled and has a reason.
- [ ] Success state does not leave a stale spinner or ghost chip.
- [ ] Failure preserves the user's draft and chips.

## 7. Responsive and accessibility

- [ ] At 390px wide, chips wrap and the composer remains usable.
- [ ] Touch targets for remove buttons are at least 44px.
- [ ] Text contrast is readable in light and dark themes.
- [ ] Focus order is logical; the remove button is keyboard reachable.
- [ ] No horizontal scrollbar caused by a wide element.
- [ ] Images have alt text where applicable.

## 8. Evidence hygiene

- [ ] Screenshots are from after the last code change.
- [ ] Screenshots show the whole relevant area, not a crop that hides the defect.
- [ ] The failure screenshot is included when a check failed.
- [ ] Every image was opened and inspected; `inspected: true` is honest.
- [ ] Defects are listed in the manifest, not silently fixed without a new screenshot.
- [ ] The final table links the exact screenshot or JSON step.

## 9. When you find a defect

1. Record it in `defects` with a one-line description.
2. Fix the code.
3. Re-run the scenario that produced the screenshot.
4. Re-capture the same state.
5. Open the new image and inspect again.
6. Remove the defect only after the new image proves it is gone.
7. Set `inspected: true` only after step 5.

Never crop, hide, or replace a defect with a previous passing screenshot.
