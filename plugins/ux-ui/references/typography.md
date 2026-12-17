# Typography

## The two-family rule

- **Body + headings**: one family (usually system sans or one webfont)
- **Code/mono**: optional second family for `<code>` and IDs

More than two = inconsistent. If you need three, ask why.

## System stack (zero network cost)

```css
--font-sans: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto,
             "Helvetica Neue", Arial, "Noto Sans", sans-serif,
             "Apple Color Emoji", "Segoe UI Emoji";
--font-mono: ui-monospace, "SF Mono", "Cascadia Code", "Roboto Mono",
             Menlo, Consolas, monospace;
```

## Fluid type scale

```css
--text-sm:  clamp(0.875rem, 0.8rem + 0.375vw, 1rem);
--text-base: 1rem;
--text-lg:  clamp(1.125rem, 1.05rem + 0.375vw, 1.25rem);
--text-xl:  clamp(1.25rem, 1.1rem + 0.75vw, 1.5rem);
--text-2xl: clamp(1.5rem, 1.2rem + 1.5vw, 2rem);
--text-3xl: clamp(1.875rem, 1.4rem + 2.375vw, 2.75rem);
--text-4xl: clamp(2.25rem, 1.6rem + 3.25vw, 3.5rem);
```

Fluid types scale smoothly between 320px and 1280px viewports. No media
queries needed for typography.

## Modular scale (static alternative)

```css
--text-xs:   0.75rem;   /* 12 */
--text-sm:   0.875rem;  /* 14 */
--text-base: 1rem;      /* 16 */
--text-lg:   1.125rem;  /* 18 */
--text-xl:   1.25rem;   /* 20 */
--text-2xl:  1.5rem;    /* 24 */
--text-3xl:  1.875rem;  /* 30 */
--text-4xl:  2.25rem;   /* 36 */
--text-5xl:  3rem;      /* 48 */
```

Ratio: 1.125 (small) or 1.25 (large). Don't mix ratios.

## Heading defaults

```css
h1, h2, h3, h4, h5, h6 {
  font-family: var(--font-sans);
  line-height: 1.15;
  letter-spacing: -0.02em;
  text-wrap: balance;
  color: var(--color-text);
}

h1 { font-size: var(--text-4xl); font-weight: 700; }
h2 { font-size: var(--text-3xl); font-weight: 700; }
h3 { font-size: var(--text-2xl); font-weight: 600; }
h4 { font-size: var(--text-xl);  font-weight: 600; }
h5 { font-size: var(--text-lg);  font-weight: 600; }
h6 { font-size: var(--text-base); font-weight: 600; }

p {
  line-height: 1.5;
  max-width: 65ch;
  text-wrap: pretty;
}
```

`text-wrap: balance` for headings, `text-wrap: pretty` for body — both are
baseline 2024 and eliminate awkward single-word orphan lines.

## Line length

- Body: **60–75ch** (use `max-width` on `<p>` or container)
- Headings: no limit — they should wrap naturally
- Code: 80–100ch

## Line height rules

| Context | Range |
|---|---|
| Big headings (≥ 24px) | 1.1 – 1.15 |
| Small headings (18–24px) | 1.2 – 1.3 |
| Body | 1.45 – 1.6 |
| Dense UI (labels, tables) | 1.3 – 1.4 |
| Longform reading | 1.5 – 1.7 |

## Weight strategy

Use **400** (body) + **600** (headings/emphasis). Avoid 500 (indistinct)
unless using a variable font that renders it well. Avoid 700+ for body —
looks shouty.

## Letter-spacing rules

| Size | Letter-spacing |
|---|---|
| ≥ 32px | -0.02em to -0.03em |
| 20–32px | -0.01em |
| 16–20px | 0 to -0.01em |
| 14–16px | 0 |
| ≤ 14px | 0.01em |
| All caps | 0.05em to 0.1em |

## Anti-patterns

- ❌ **Gradient text** — accessibility killer + 100% AI-slop
- ❌ **Default Inter with no scale** — every AI startup looks the same
- ❌ **Letter-spacing on italic** — kerning breaks
- ❌ **Font-size below 14px for body copy** — unreadable on mobile
- ❌ **Line-height below 1.3 for body** — cramped
- ❌ **All-caps without letter-spacing** — reads like shouting
- ❌ **Using `<strong>` for styling** — semantic meaning for screen readers
- ❌ **Loading a 200KB webfont with no `font-display: swap`** — FOIT
- ❌ **`<h1>` styled smaller than `<h2>`** — hierarchy inversion

## Webfonts (only if approved)

```css
@font-face {
  font-family: "Inter";
  src: url("/fonts/inter-variable.woff2") format("woff2-variations");
  font-weight: 100 900;
  font-display: swap;
  /* metric-matched fallback to reduce CLS */
  size-adjust: 100%;
}
```

- Use `woff2` only
- Subset to Latin if site is Latin-only
- `font-display: swap` to avoid invisible text
- Preload only the critical weight