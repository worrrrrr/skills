# UI Review — `/routes/invoices/+page.svelte`

**Reviewer:** example
**Date:** 2026-01-15
**Files reviewed:** `src/routes/invoices/+page.svelte`,
  `src/routes/invoices/+page.server.ts`, `src/app.css`
**Rendered at:** Chromium 131, viewports 320 / 360 / 768 / 1280px
**Svelte version:** 5
**Commands run:** `npx svelte-check` → 0 errors, `npm run build` → pass

---

## Summary

**Overall verdict:** NEEDS WORK

**Top 3 issues:**
1. Contrast fail on muted text — **Blocker**
2. Missing empty state — **Major**
3. Emoji icons in table headers — **Major**

---

## Findings

### Blocker

#### B1. Muted text fails AA contrast

- **Location:** `+page.svelte:42`, selector `.muted`
- **Checklist item:** B4
- **Why it matters:** Muted text is 3.2:1 on `--color-surface` — below 4.5:1 AA minimum.
- **Current:**
  ```css
  .muted { color: #a8a29e; }
  ```
- **Fix:**
  ```css
  .muted { color: var(--color-text-muted); }
  ```
  (`--color-text-muted` resolves to `#57534e` → 7.4:1 ✅)
- **Effort:** S

#### B2. Horizontal scroll at 320px

- **Location:** `+page.svelte:88`, selector `.table-wrapper`
- **Checklist item:** G1
- **Why it matters:** On iPhone SE, table overflows body — no way to reach the "Status" column.
- **Current:**
  ```svelte
  <div class="table-wrapper"><table>…</table></div>
  ```
  No `overflow-x: auto`.
- **Fix:**
  ```svelte
  <div class="table-wrapper" tabindex="0" role="region" aria-label="Invoice table">
    <table>…</table>
  </div>
  ```
  ```css
  .table-wrapper {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }
  ```
- **Effort:** S

---

### Major

#### M1. No empty state

- **Location:** `+page.svelte:12`
- **Checklist item:** H8, C8
- **Why it matters:** New user sees an empty `<tbody>` with no guidance.
- **Fix:**
  ```svelte
  {#if data.invoices.length === 0}
    <section class="empty" aria-labelledby="empty-title">
      <h2 id="empty-title">No invoices yet</h2>
      <p>Create your first invoice to get paid.</p>
      <a class="btn btn--primary" href="/invoices/new">New invoice</a>
    </section>
  {:else}
    <table>…</table>
  {/if}
  ```
- **Effort:** S

#### M2. Emoji icons in table headers

- **Location:** `+page.svelte:34`, `+page.svelte:36`, `+page.svelte:38`
- **Checklist item:** L3, D12
- **Why it matters:** Emoji render differently per OS; look sloppy; break alignment.
- **Current:** `💰 Amount`, `📅 Due`, `✅ Status`
- **Fix:** Remove emoji. Column headers are self-explanatory. If icons are
  truly needed, add one consistent SVG set (e.g., inline 16×16 `<svg aria-hidden="true">`).
- **Effort:** S

#### M3. Multiple primary buttons

- **Location:** `+page.svelte:14` (top of page) and `:60` (row actions)
- **Checklist item:** C2, L31
- **Why it matters:** No visual priority — user can't tell what to do first.
- **Fix:** Keep "New invoice" as primary (`btn--primary`). Row-level actions
  become ghost buttons (`btn--ghost`) — text-only, no background.
- **Effort:** S

---

### Minor

#### m1. Off-grid spacing

- **Location:** `+page.svelte:75`, `.toolbar`
- **Checklist item:** F1
- **Why it matters:** `padding: 20px` breaks the 8px rhythm; adjacent
  elements use `--space-4` (16px) — visible 4px offset.
- **Fix:** `padding: var(--space-4);` or `var(--space-6)` (24px).
- **Effort:** XS

#### m2. Hover state uses scale

- **Location:** `+page.svelte:70`, `.card:hover`
- **Checklist item:** L33
- **Why it matters:** `transform: scale(1.02)` feels gimmicky and causes
  text reflow in adjacent cards.
- **Fix:** `border-color: var(--color-border-strong);` — subtler, more adult.
- **Effort:** XS

---

### Nit

#### n1. "Loading…" copy lacks context

- **Location:** `+page.svelte:22`
- **Why:** Generic. "Loading invoices…" is friendlier.
- **Fix:** Change string.
- **Effort:** XS

---

## Checklist Summary

| Section | ✅ | ⚠️ | ❌ | N/A |
|---|---|---|---|---|
| A. Semantic HTML | 10 | 2 | 0 | 0 |
| B. Accessibility | 16 | 2 | 2 | 0 |
| C. Hierarchy | 7 | 2 | 1 | 0 |
| D. Typography | 10 | 2 | 0 | 0 |
| E. Color | 8 | 1 | 1 | 0 |
| F. Spacing & Layout | 10 | 2 | 0 | 0 |
| G. Responsive | 7 | 2 | 1 | 0 |
| H. States | 8 | 2 | 2 | 0 |
| I. Forms | N/A | N/A | N/A | N/A |
| J. Motion | 7 | 1 | 0 | 0 |
| K. Performance | 8 | 0 | 0 | 0 |
| L. Anti-Slop | 6 | 2 | 2 | 0 |

---

## Verification Evidence

- [x] `npx svelte-check` — 0 errors, 0 warnings
- [x] `npm run build` — pass, 2.4s
- [x] Rendered at 320px — ❌ horizontal scroll (B2)
- [x] Rendered at 360px — horizontal scroll (B2)
- [x] Rendered at 768px — OK
- [x] Rendered at 1280px — OK
- [x] Keyboard tab-through — OK except table wrapper focus (B2)
- [x] Screen reader smoke test (NVDA) — OK
- [x] Contrast check — ❌ muted text 3.2:1 (B1)
- [x] Reduced-motion toggle — OK
- [x] Dark mode — not implemented (deferred)

---

## Follow-ups

- [ ] Add dark mode support
- [ ] Add tests for invoice list rendering