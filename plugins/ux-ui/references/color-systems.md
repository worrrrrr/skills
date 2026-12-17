# Color Systems

## The one-accent rule

Pick **one** accent color. Use it for:
- Primary buttons
- Links
- Focus rings
- Active states
- One small decorative accent (max 5% of surface area)

Semantic colors (danger/warning/success) are separate — never reuse accent
for errors.

## Deriving an accent from brand or domain

If brand color exists: derive a full ramp.
If no brand: pick a hue that fits the domain (fintech → teal/blue, health →
green/teal, creative → coral/magenta). **Never** default to purple/indigo.

## Neutral ramp (11 steps)

Tint neutrals toward the accent's hue (5–15% saturation) for cohesion.

```css
--neutral-50:  hsl(30 20% 98%);   /* page background */
--neutral-100: hsl(30 15% 96%);
--neutral-200: hsl(30 12% 91%);   /* borders */
--neutral-300: hsl(30 10% 83%);
--neutral-400: hsl(30 8%  68%);
--neutral-500: hsl(30 6%  52%);
--neutral-600: hsl(30 7%  40%);
--neutral-700: hsl(30 8%  30%);   /* muted text */
--neutral-800: hsl(30 10% 20%);   /* body text */
--neutral-900: hsl(30 12% 12%);   /* headings */
--neutral-950: hsl(30 15% 6%);    /* dark surfaces */
```

Notice: pure gray looks cheap. Tinted neutrals look intentional.

## Contrast math (WCAG 2.1)

```
relative luminance L = 0.2126·R + 0.7152·G + 0.0722·B
  where R,G,B are linearized: c/12.92 if c ≤ 0.03928 else ((c+0.055)/1.055)^2.4
contrast ratio = (L_lighter + 0.05) / (L_darker + 0.05)
```

Thresholds:
- **AA body text**: 4.5:1
- **AA large text** (≥ 18.66px bold or ≥ 24px regular): 3:1
- **AA UI controls** (borders, icons): 3:1
- **AAA body**: 7:1 (aim for this on primary text)

## Quick contrast pairs

Safe AA combos on white (#ffffff) background:

| Text | Ratio | Level |
|---|---|---|
| `#1c1917` (neutral-900) | 16.8:1 | AAA |
| `#374151` (gray-700) | 10.7:1 | AAA |
| `#57534e` (stone-600) | 7.4:1  | AAA |
| `#78716c` (stone-500) | 4.6:1  | AA (barely) |
| `#a8a29e` (stone-400) | 2.8:1  | ❌ FAIL |

**Rule:** muted text must be stone-500 or darker on light surfaces.

## Contrast checking tools

- `https://webaim.org/resources/contrastchecker/`
- Browser DevTools → accessibility pane
- `npx pa11y` for automated scan

## Focus indicator

Must be visible **against both the component and its surroundings**.

```css
:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}
```

If the surface is the same color as `--color-focus`, the ring disappears.
Use outline + offset (creates a visible gap) — never rely on color alone.

## Dark mode

- Swap **surfaces** (page/surface/raised), not just text
- Accent may need brightening (teal #0d9488 → #2dd4bf)
- Muted text needs re-checking (light gray ≠ readable on dark)
- Shadows don't work on dark — use surface elevation + 1px border instead
- Test with the OS-level theme toggle

## Common pitfalls

- ❌ Pure black `#000` on pure white `#fff` → harsh, tiring. Use `#1c1917` on `#fafaf9`.
- ❌ Blue `#3b82f6` for everything (buttons, links, focus) → monotone.
- ❌ `opacity: 0.6` on text instead of a real muted color → contrast breaks over images.
- ❌ Colored text on colored background without checking contrast → fails AA.
- ❌ Using red for decorative accents → looks like errors everywhere.