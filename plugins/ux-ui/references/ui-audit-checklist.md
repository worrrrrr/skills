# UI Audit Checklist — 100+ Items

Mark each item: ✅ pass · ⚠️ needs work · ❌ fail · N/A · UNKNOWN.

## A. Semantic HTML (12 items)

- [ ] A1. One `<h1>` per page
- [ ] A2. Heading levels never skip (h1 → h2 → h3)
- [ ] A3. Landmarks: `<header>`, `<nav>`, `<main>`, `<footer>`
- [ ] A4. `<main>` present and unique per page
- [ ] A5. Actions use `<button type="button">`
- [ ] A6. Navigation uses `<a href>` — no click handlers on divs
- [ ] A7. Lists (`<ul>`/`<ol>`) for list content
- [ ] A8. `<table>` with `<caption>` + `scope` for tabular data
- [ ] A9. `<figure>` + `<figcaption>` for media with captions
- [ ] A10. `<details>` + `<summary>` for disclosure
- [ ] A11. Native `<dialog>` for modals (with focus management)
- [ ] A12. No ARIA where HTML semantics suffice

## B. Accessibility (20 items)

- [ ] B1. Skip-to-content link is first focusable element
- [ ] B2. `lang` set on `<html>` (in `app.html`)
- [ ] B3. Unique `<title>` per page via `<svelte:head>`
- [ ] B4. Text contrast ≥ 4.5:1 (normal) / ≥ 3:1 (large ≥ 18.66px bold or ≥ 24px)
- [ ] B5. UI controls contrast ≥ 3:1 (borders, icons, focus)
- [ ] B6. Visible focus indicator on every interactive element
- [ ] B7. Focus indicator contrast ≥ 3:1 against adjacent colors
- [ ] B8. Tab order matches visual order
- [ ] B9. No positive `tabindex` values
- [ ] B10. No focus traps (except modal, with escape)
- [ ] B11. Every input has `<label for>`
- [ ] B12. Errors linked with `aria-describedby` + `aria-invalid`
- [ ] B13. Icon-only buttons have accessible name (`aria-label` or sr-only text)
- [ ] B14. Decorative SVG has `aria-hidden="true"`
- [ ] B15. Meaningful images have `alt`; decorative have `alt=""`
- [ ] B16. `aria-live="polite"` on async status regions
- [ ] B17. Modal traps focus, Escape closes, focus returns on close
- [ ] B18. Form fieldsets use `<fieldset>` + `<legend>`
- [ ] B19. Required fields marked `aria-required` (or HTML `required`)
- [ ] B20. No autoplaying audio/video; if any, has controls

## C. Hierarchy (10 items)

- [ ] C1. First-view content is what user came for (not hero/marketing)
- [ ] C2. One primary action per view — visually dominant
- [ ] C3. Secondary/tertiary actions visually distinguishable
- [ ] C4. Heading size hierarchy (h1 > h2 > h3 visually, not only semantically)
- [ ] C5. Eye path is intentional (top-left → primary action)
- [ ] C6. No three equal-weight cards — one hero, others supporting
- [ ] C7. Primary CTA not hidden below fold on mobile
- [ ] C8. Empty states have a next action
- [ ] C9. Error states explain what happened + what to do
- [ ] C10. No dead ends (every page has a clear next step)

## D. Typography (12 items)

- [ ] D1. Body ≥ 16px on mobile
- [ ] D2. Line-height ~1.5 for body, 1.1–1.25 for headings
- [ ] D3. Line length 60–75ch for body text
- [ ] D4. Max two font families
- [ ] D5. `font-display: swap` on webfonts (avoid FOIT)
- [ ] D6. Headings tightened (`letter-spacing: -0.02em` for large)
- [ ] D7. No gradient text (accessibility + slop)
- [ ] D8. Weight contrast used (400 body / 600 headings), not weight bloat
- [ ] D9. No `<b>`/`<strong>` for styling — semantic meaning only
- [ ] D10. All-caps headings have `letter-spacing`
- [ ] D11. Fluid type via `clamp()` on large headings
- [ ] D12. No text rendered as images

## E. Color (10 items)

- [ ] E1. One accent color (not two competing)
- [ ] E2. Tinted neutrals (not pure gray), not pure black on pure white
- [ ] E3. Text contrast AA met
- [ ] E4. Accent has hover + pressed states
- [ ] E5. Danger/warning/success are visually distinct from accent
- [ ] E6. No color-only signaling (always + icon/text)
- [ ] E7. Dark mode tested (or explicitly deferred)
- [ ] E8. Focus ring visible on all backgrounds
- [ ] E9. Semantic colors not used decoratively (red ≠ decoration)
- [ ] E10. Alpha-blended overlays don't break text contrast

## F. Spacing & Layout (12 items)

- [ ] F1. 8px rhythm throughout (4px for tight pairs)
- [ ] F2. Related elements grouped by proximity
- [ ] F3. Content width constrained (~1200–1280px max)
- [ ] F4. Padding scales with viewport (`clamp()`)
- [ ] F5. Vertical rhythm consistent across sections
- [ ] F6. Alignment edges coherent (no 1px misalignments)
- [ ] F7. Grid responsive: `auto-fit`/`auto-fill` over fixed columns
- [ ] F8. No orphaned single-column items at odd breakpoints
- [ ] F9. Container queries used for component-level responsiveness (or fallback documented)
- [ ] F10. Consistent use of `<main>` padding — no double padding
- [ ] F11. Sticky elements don't overlap content
- [ ] F12. Section spacing consistent (heading-to-content vs section-to-section)

## G. Responsive (10 items)

- [ ] G1. 320px (iPhone SE) — no horizontal scroll
- [ ] G2. 360px (typical Android) — verified
- [ ] G3. 768px (tablet) — verified
- [ ] G4. 1280px (desktop) — verified
- [ ] G5. 1440px+ (large) — not stretched absurdly
- [ ] G6. Touch targets ≥ 44×44px (48px if you can afford it)
- [ ] G7. `min-height: 100dvh` (not `100vh`)
- [ ] G8. Safe-area insets respected (`env(safe-area-inset-*)`)
- [ ] G9. Images scale (no `width` without `max-width: 100%`)
- [ ] G10. Text doesn't overflow at 200% browser zoom

## H. States (12 items)

- [ ] H1. Default state designed
- [ ] H2. Hover state designed (non-touch)
- [ ] H3. Active/pressed state designed
- [ ] H4. Focus state designed (focus-visible)
- [ ] H5. Disabled state designed (visual + `disabled` attr + `aria-disabled`)
- [ ] H6. Loading state designed
- [ ] H7. Skeleton matches final dimensions (no CLS)
- [ ] H8. Empty state with next action
- [ ] H9. Error state with recovery path
- [ ] H10. Success state (confirmation)
- [ ] H11. Pending state on form submit (disables + shows progress)
- [ ] H12. Async status announced via `aria-live`

## I. Forms (8 items)

- [ ] I1. Every input has a visible label (never placeholder-only)
- [ ] I2. `autocomplete` set appropriately (`email`, `given-name`, etc.)
- [ ] I3. `inputmode` set for numeric fields
- [ ] I4. Errors appear inline near the field, not just at top
- [ ] I5. Success message clear + dismissable or auto-clears
- [ ] I6. Submit button disables while pending
- [ ] I7. Server-side errors surface to the user with `use:enhance`
- [ ] I8. Multi-step forms preserve data on back

## J. Motion (8 items)

- [ ] J1. All non-essential motion wrapped in `prefers-reduced-motion`
- [ ] J2. Durations 120–280ms for UI feedback
- [ ] J3. Only `transform` and `opacity` animated (perf)
- [ ] J4. No autoplaying carousels
- [ ] J5. No infinite loops (unless loading spinner)
- [ ] J6. Entrance animations don't delay content
- [ ] J7. No motion on scroll-jack
- [ ] J8. No parallax that causes motion sickness

## K. Performance (8 items)

- [ ] K1. Images have `width` + `height` (prevent CLS)
- [ ] K2. Below-fold images lazy-loaded (`loading="lazy"`)
- [ ] K3. Hero/LCP image eager-loaded with `fetchpriority="high"`
- [ ] K4. No layout shift from webfonts (use `size-adjust` or metric-matched fallback)
- [ ] K5. No unused CSS in component `<style>`
- [ ] K6. No runtime-loaded UI libraries
- [ ] K7. SVGs are inline or optimized (no 20KB icon files)
- [ ] K8. `svelte-check` passes, build passes, no console errors

## L. Anti-Slop (10 items)

- [ ] L1. No purple/blue gradient hero
- [ ] L2. No glassmorphism everywhere
- [ ] L3. No emoji as icons
- [ ] L4. No wall of identical cards
- [ ] L5. No gradient text
- [ ] L6. No neon glows / heavy shadows
- [ ] L7. No carousels
- [ ] L8. No default Inter with no scale
- [ ] L9. No vague marketing copy ("Unlock the power…")
- [ ] L10. No fake metrics / fake testimonials / fake logos

## Scoring

Count failures per section. Prioritize:

1. **Any A/B failure** → Blocker (accessibility/semantics)
2. **Any G1 failure** → Blocker (broken on the most common phone)
3. **Any L failure** → Major (slop is visible to every user)
4. **Any C/D/E/F failure** → Major
5. **Any H failure** → Major if interactive, Minor otherwise
6. **Any I/J/K failure** → Minor unless user-visible

Report using `assets/ui-review-template.md`.