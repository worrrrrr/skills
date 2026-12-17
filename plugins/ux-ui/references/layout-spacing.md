# Layout & Spacing

## The 8px rhythm

Everything is a multiple of 4. The 4px unit is for tight pairs (icon↔label).
Almost everything else is a multiple of 8.

```css
--space-1: 0.25rem;  /* 4  — tight pairs */
--space-2: 0.5rem;   /* 8  */
--space-3: 0.75rem;  /* 12 — pill padding */
--space-4: 1rem;     /* 16 — base unit */
--space-6: 1.5rem;   /* 24 — section inner */
--space-8: 2rem;     /* 32 — card padding */
--space-12: 3rem;    /* 48 — section gap */
--space-16: 4rem;    /* 64 — page section */
--space-24: 6rem;    /* 96 — hero padding */
```

## Proximity → grouping

Elements **closer** = **related**. This is Gestalt, not decoration.

```css
/* Form field */
label + input { margin-top: var(--space-1); }   /* 4px: label belongs to input */
.field + .field { margin-top: var(--space-4); } /* 16px: gap between fields */
```

Default spacing scale (rough):

| Relationship | Space |
|---|---|
| Icon + label | 4px |
| Label + input | 4px |
| Form field → next field | 16px |
| List item → next item | 8–12px |
| Card padding | 24–32px |
| Section → next section | 48–96px |

## Container

```css
.container {
  width: min(100% - 2rem, 75rem);  /* 1200px max, 16px min padding */
  margin-inline: auto;
}

/* Or with clamp for larger min padding on big viewports */
.container {
  width: min(100% - clamp(1rem, 5vw, 3rem) * 2, 75rem);
  margin-inline: auto;
}
```

Never set `width: 1200px` (breaks on mobile). Never set `max-width` without
padding on the parent (text touches the edges).

## Responsive grid

```css
.grid {
  display: grid;
  gap: var(--space-6);
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr));
}
```

- `auto-fit` collapses empty tracks; `auto-fill` keeps them
- `min(100%, 18rem)` prevents overflow on small screens
- `1fr` stretches items to fill the row

## Breakpoints

Don't chase device widths. Use content-driven breakpoints:

```css
/* Content-driven: "when does the layout stop working?" */
@media (min-width: 40rem)  { /* 640px */ }
@media (min-width: 48rem)  { /* 768px */ }
@media (min-width: 64rem)  { /* 1024px */ }
@media (min-width: 80rem)  { /* 1280px */ }
```

## Container queries (baseline 2023)

Component-level responsiveness — the future:

```css
.card-container {
  container-type: inline-size;
}

.card {
  padding: var(--space-4);
}

@container (min-width: 30rem) {
  .card {
    padding: var(--space-8);
    display: grid;
    grid-template-columns: 1fr 2fr;
  }
}
```

Container queries scale with the **component**, not the viewport. Perfect for
reusable cards that need to work in sidebars and wide layouts.

## Section spacing pattern

```css
/* Page-level sections */
section + section { margin-top: var(--space-16); }

/* Within section: heading → content → next heading */
section > h2 { margin-bottom: var(--space-6); }
```

Consistent `--space-16` between sections keeps the page rhythmic. If one
section needs more breathing room, that's a signal — **maybe it's a hero**.

## Sticky elements

```css
.site-header {
  position: sticky;
  top: 0;
  z-index: var(--z-sticky);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}
```

Critical: sticky elements need a solid background (or `backdrop-filter`),
otherwise content bleeds through.

## Safe areas (mobile notches)

```css
body {
  padding-left: env(safe-area-inset-left);
  padding-right: env(safe-area-inset-right);
}

.site-footer {
  padding-bottom: max(var(--space-8), env(safe-area-inset-bottom));
}
```

`app.html` needs:

```html
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
```

## Touch targets

- Minimum **44×44px** (Apple HIG)
- Preferred **48×48px** (Material)
- Adjacent targets separated by ≥ 8px
- Icon buttons need padding (not just icon size)

```css
.icon-btn {
  display: inline-grid;
  place-items: center;
  min-width: 44px;
  min-height: 44px;
  padding: var(--space-2);
}
```

## Anti-patterns

- ❌ `width: 1200px` — breaks mobile
- ❌ `padding: 20px` — off the 8px grid
- ❌ `margin-top: 17px` — arbitrary
- ❌ Fixed `height` on containers holding text (breaks at 200% zoom)
- ❌ `100vh` on mobile (URL bar shrinks → layout jump) — use `100dvh`
- ❌ `position: absolute` for layout (use grid/flex)
- ❌ `float` for anything except text wrap around inline media
- ❌ Negative margin hacks (use padding on parent instead)
- ❌ Overflow scrolling on `body` (breaks sticky)