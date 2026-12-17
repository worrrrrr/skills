# Design Tokens

Semantic CSS custom properties live in `src/app.css`. Components **never**
hard-code hex, px spacing, or magic numbers.

## Naming convention

- `--color-*` — color
- `--space-*` — spacing
- `--radius-*` — border radius
- `--shadow-*` — elevation
- `--text-*` — typography size
- `--weight-*` — font weight
- `--leading-*` — line height
- `--duration-*` — motion time
- `--ease-*` — easing function
- `--z-*` — stacking order

**Semantic over literal**: `--color-accent` ✅, `--color-purple` ❌.
Exception: neutral ramp steps (`--color-neutral-500`) — a gray is a gray.

## Minimum viable token set

See `assets/app.css` for the copy-paste file. Required groups:

1. **Color** — surface, surface-raised, surface-sunken, border, border-strong,
   text, text-muted, text-inverse, accent, accent-hover, accent-pressed,
   on-accent, focus, danger, warning, success
2. **Space** — 1,2,3,4,6,8,12,16,24,32 (all multiples of 4, most multiples of 8)
3. **Radius** — sm, md, lg, full
4. **Shadow** — sm, md, lg (elevation only, not decoration)
5. **Type** — text-xs…text-4xl + weights + leading
6. **Motion** — duration-fast/base/slow + ease-out/in-out

## The 8px rhythm

All `--space-*` tokens are multiples of 4. Use 4 only for tight pairs
(icon↔label). Everything else is 8, 16, 24, 32, 48, 64.

```css
--space-1: 0.25rem;  /* 4px  — tight pairs only */
--space-2: 0.5rem;   /* 8px  */
--space-3: 0.75rem;  /* 12px */
--space-4: 1rem;     /* 16px */
--space-6: 1.5rem;   /* 24px */
--space-8: 2rem;     /* 32px */
--space-12: 3rem;    /* 48px */
--space-16: 4rem;    /* 64px */
```

## Color tokens — light + dark

Use `light-dark()` (baseline 2024) or a `[data-theme="dark"]` override.

```css
:root {
  color-scheme: light dark;
  --color-surface:        light-dark(#fafaf9, #0c0a09);
  --color-surface-raised: light-dark(#ffffff, #1c1917);
  --color-surface-sunken: light-dark(#f5f5f4, #0c0a09);
  --color-border:         light-dark(#e7e5e4, #292524);
  --color-border-strong:  light-dark(#d6d3d1, #44403c);
  --color-text:           light-dark(#1c1917, #fafaf9);
  --color-text-muted:     light-dark(#57534e, #a8a29e);
  --color-text-inverse:   light-dark(#fafaf9, #1c1917);
  --color-accent:         light-dark(#0d9488, #2dd4bf); /* teal */
  --color-accent-hover:   light-dark(#0f766e, #5eead4);
  --color-accent-pressed: light-dark(#115e59, #99f6e4);
  --color-on-accent:      light-dark(#fafaf9, #0c0a09);
  --color-focus:          light-dark(#0d9488, #5eead4);
  --color-danger:         light-dark(#dc2626, #f87171);
  --color-warning:        light-dark(#d97706, #fbbf24);
  --color-success:        light-dark(#16a34a, #4ade80);
}
```

## Radius tokens

```css
--radius-sm:   0.25rem;   /* 4px  — chips, tags */
--radius-md:   0.5rem;    /* 8px  — buttons, inputs */
--radius-lg:   0.75rem;   /* 12px — cards, dialogs */
--radius-full: 9999px;    /* avatars, pills */
```

Pick **one** radius per component class and stick to it. Mixing radii in the
same visual group looks accidental.

## Shadow tokens (elevation only)

```css
--shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
--shadow-md: 0 4px 6px -1px rgb(0 0 0 / 0.10), 0 2px 4px -2px rgb(0 0 0 / 0.06);
--shadow-lg: 0 10px 15px -3px rgb(0 0 0 / 0.10), 0 4px 6px -4px rgb(0 0 0 / 0.05);
```

Shadows separate layers — never decorate. If a card needs a shadow **to look
interesting**, the card has no content worth showing.

## Typography tokens

```css
--font-sans: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
--font-mono: ui-monospace, "SF Mono", "Cascadia Code", Menlo, monospace;

--text-xs:   0.75rem;   /* 12 */
--text-sm:   0.875rem;  /* 14 */
--text-base: 1rem;      /* 16 */
--text-lg:   1.125rem;  /* 18 */
--text-xl:   1.25rem;   /* 20 */
--text-2xl:  1.5rem;    /* 24 */
--text-3xl:  1.875rem;  /* 30 */
--text-4xl:  2.25rem;   /* 36 */

--weight-normal: 400;
--weight-medium: 500;
--weight-semibold: 600;
--weight-bold: 700;

--leading-tight:  1.15;  /* big headings */
--leading-snug:   1.3;   /* small headings */
--leading-normal: 1.5;   /* body */
```

## Motion tokens

```css
--duration-fast:   120ms;
--duration-base:   180ms;
--duration-slow:   280ms;
--ease-out:        cubic-bezier(0.16, 1, 0.3, 1);
--ease-in-out:     cubic-bezier(0.65, 0, 0.35, 1);
```

## Z-index tokens

```css
--z-base:     0;
--z-dropdown: 100;
--z-sticky:   200;
--z-modal:    300;
--z-toast:    400;
```

## Enforcement

- ❌ `padding: 16px` → ✅ `padding: var(--space-4)`
- ❌ `color: #0d9488` → ✅ `color: var(--color-accent)`
- ❌ `transition: 0.2s` → ✅ `transition: var(--duration-base) var(--ease-out)`
- ❌ `z-index: 999` → ✅ `z-index: var(--z-modal)`

When a value doesn't fit a token, **add a token** — don't inline.