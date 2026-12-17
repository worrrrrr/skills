---
name: ux-ui
description: Design, build, and review high-craft UX/UI for SvelteKit web apps using semantic HTML, accessibility, strong hierarchy, and anti-AI-slop rules. Use when the user asks to design or improve a page or component, review UX/UI, fix layout, typography, color, responsive, or interaction states, or write production-grade SvelteKit UI. Triggers include "ออกแบบ UI", "รีวิว UX/UI", "ปรับหน้าเว็บให้สวยขึ้น", "no AI slop", "semantic HTML".
metadata:
  icon: 🎨
  category: frontend
  stack: sveltekit
  version: 2.0
---

# UX/UI Design and Audit — SvelteKit

Design SvelteKit interfaces with intention: clear hierarchy, semantic HTML,
accessible interaction, complete states, and zero generic AI-slop patterns.

## Reference Map (load when needed)

| When you need… | Read |
|---|---|
| CSS token definitions, naming, starter `app.css` | `references/design-tokens.md` |
| Full audit criteria (100+ items) | `references/ui-audit-checklist.md` |
| Svelte 4 vs 5 patterns, form actions, `use:enhance` | `references/svelte-patterns.md` |
| Palette derivation, WCAG contrast math | `references/color-systems.md` |
| Type scales, pairings, fluid typography | `references/typography.md` |
| Grid, rhythm, breakpoints, container queries | `references/layout-spacing.md` |
| Easing curves, durations, reduced-motion | `references/motion.md` |
| 40+ concrete slop patterns to catch | `references/anti-slop-catalog.md` |
| Copy-paste component implementations | `assets/component-recipes.md` |
| Ready-to-fill review report | `assets/ui-review-template.md` |
| Worked review example | `assets/audit-report-example.md` |

## When to Use

- Designing a new page, flow, layout, or component in a SvelteKit app.
- Reviewing or fixing an existing UI: hierarchy, spacing, typography, color,
  contrast, responsive, keyboard, or states.
- Replacing generic template-looking UI with a deliberate design system.
- Writing semantic SvelteKit markup and CSS that passes accessibility + build.

## When NOT to Use

- Backend/API work with no UI surface.
- Non-SvelteKit projects (React/Vue/plain HTML) — SvelteKit sections won't apply.
- Copywriting-only with no layout work.
- Performance-only optimization without visual/UX changes.

## Non-Negotiables

1. **Semantic HTML before ARIA.**
2. **User goal before decoration.**
3. **Accessible by default** (WCAG AA, focus, keyboard, reduced-motion).
4. **Tokens before values.**
5. **Complete states** (loading/empty/error/success/pending/disabled/focus/hover).
6. **No AI slop.**
7. **Verify, do not assume** — 320px, 1280px, keyboard, project's own checks.

## Workflow A — Build New UI

1. Clarify goal, audience, primary action, one success metric.
   Ask **one** focused question if context is genuinely missing.
2. Sketch hierarchy: seen first/second/third. Write **real domain copy**, not lorem.
3. Choose layout + tokens **before** writing components. State visual direction
   in 1–2 sentences.
4. Build semantic markup + scoped CSS using tokens. Cover all states + breakpoints.
5. Verify → run `svelte-check`, list what was checked.

## Workflow B — Review or Fix

1. Read relevant `.svelte` files; inspect rendered UI (browser/Playwright).
   Mark visual claims `UNKNOWN` if UI cannot render.
2. Audit against `references/ui-audit-checklist.md`.
3. Report findings as **blocker / major / minor / nit** with selector + why + fix.
   Use `assets/ui-review-template.md`.
4. Apply smallest safe change unless redesign was requested; rerun checks.

**Severity:**

| Level | Criteria |
|---|---|
| Blocker | A11y failure, broken 320px layout, runtime error |
| Major | Semantic HTML violation, missing state, hierarchy problem |
| Minor | Spacing/type inconsistency, non-token color, suboptimal focus order |
| Nit | Stylistic preference, micro-copy polish |

## Workflow C — Polish Pass

1. Tighten spacing rhythm, alignment, type scale, contrast, focus, micro-interactions.
2. Remove slop instead of adding decoration.
3. Confirm no regression on mobile or keyboard.

## Verification Checklist (quick)

- [ ] Landmarks, single `h1`, logical headings, labels, button vs link roles
- [ ] Tab order, visible focus, skip link, dialog focus return, no traps
- [ ] AA contrast for text + UI controls; focus visible on adjacent colors
- [ ] 320/360, 768, 1280 px verified; no horizontal scroll; 44px targets
- [ ] Loading / empty / error / pending / disabled / focus / hover / active
- [ ] Reduced-motion respected; no CLS from media/async content
- [ ] Tokens used, no dead styles, `svelte-check` + build passed

Full list in `references/ui-audit-checklist.md`.

## Output Format

**Builds:** goal + hierarchy · visual direction · files changed · tokens/components
added · states covered · responsive breakpoints verified · verification evidence.

**Reviews:** use `assets/ui-review-template.md`.

## Guidelines

- Be opinionated and specific — name exact CSS/element/token/copy change.
- Preserve sound existing brand/patterns; don't redesign for taste alone.
- Real content and real states — never invent testimonials/metrics/logos.
- Cite only checks that actually ran.
- If request is ambiguous, ask one focused question before editing.

## Absolute Do-Not List

- ❌ Click handlers on `div`/`span` — use `<button>` or `<a href>`
- ❌ Placeholder as the only form label
- ❌ `100vh` on mobile — use `100dvh`
- ❌ Mixing Svelte 4 (`on:click`) and Svelte 5 (`onclick`) in one file
- ❌ Adding a UI library/icon pack/font without approval
- ❌ Purple gradient hero, glassmorphism everywhere, emoji icons
- ❌ Vague copy ("Unlock the power…") or fake metrics
- ❌ `!important` to fix specificity
- ❌ Inline `style="..."` for anything that belongs in tokens
- ❌ Claiming "tested at 360px" when you didn't render it