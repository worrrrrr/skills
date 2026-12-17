# UI Review — {Page / Component Name}

**Reviewer:** {name}
**Date:** {YYYY-MM-DD}
**Files reviewed:** `{path1}`, `{path2}`
**Rendered at:** {browser + version}, viewports {320, 360, 768, 1280}px
**Svelte version:** {4 | 5}
**Commands run:** `svelte-check` {pass/fail}, `npm run build` {pass/fail}

---

## Summary

**Overall verdict:** {BLOCK | NEEDS WORK | SHIP-READY}

**Top 3 issues:**
1. {issue} — {severity}
2. {issue} — {severity}
3. {issue} — {severity}

---

## Findings

### Blocker

> Fix before shipping. Accessibility failures, broken layout, runtime errors.

#### B1. {Short title}

- **Location:** `{file}:{line}` / `{selector}`
- **Checklist item:** `{A5, B6, G1, ...}`
- **Why it matters:** {one sentence}
- **Current:**
  ```svelte
  {current code}
  ```
- **Fix:**
  ```svelte
  {fixed code}
  ```
- **Effort:** {S | M | L}

---

### Major

> Should fix before shipping. Semantic violations, missing states, hierarchy issues.

#### M1. {Short title}

*(same structure as blockers)*

---

### Minor

> Improve when adjacent work happens. Inconsistencies, suboptimal choices.

#### m1. {Short title}

*(same structure)*

---

### Nit

> Optional polish.

#### n1. {Short title}

*(same structure)*

---

## Checklist Summary

| Section | ✅ | ⚠️ | ❌ | N/A |
|---|---|---|---|---|
| A. Semantic HTML | | | | |
| B. Accessibility | | | | |
| C. Hierarchy | | | | |
| D. Typography | | | | |
| E. Color | | | | |
| F. Spacing & Layout | | | | |
| G. Responsive | | | | |
| H. States | | | | |
| I. Forms | | | | |
| J. Motion | | | | |
| K. Performance | | | | |
| L. Anti-Slop | | | | |

---

## Verification Evidence

- [ ] `npx svelte-check` — {output}
- [ ] `npm run build` — {output}
- [ ] Rendered at 320px — {notes}
- [ ] Rendered at 360px — {notes}
- [ ] Rendered at 768px — {notes}
- [ ] Rendered at 1280px — {notes}
- [ ] Keyboard tab-through — {notes}
- [ ] Screen reader smoke test (VoiceOver / NVDA) — {notes}
- [ ] Contrast check (DevTools accessibility pane) — {notes}
- [ ] Reduced-motion toggle — {notes}
- [ ] Dark mode (if supported) — {notes}

---

## Screenshots

| Viewport | Before | After |
|---|---|---|
| 320px | {link} | {link} |
| 1280px | {link} | {link} |

---

## Follow-ups

- [ ] {item}
- [ ] {item}