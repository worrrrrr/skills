# Motion

Motion exists to **explain** state changes, not to entertain.
If it doesn't clarify, delete it.

## Durations

```css
--duration-fast:  120ms;  /* hover, focus, small state */
--duration-base:  180ms;  /* most UI transitions */
--duration-slow:  280ms;  /* page/modal transitions */
```

- **< 100ms**: imperceptible — pointless
- **> 400ms**: feels sluggish — user waits
- **120–280ms**: sweet spot for UI

## Easing

```css
--ease-out:    cubic-bezier(0.16, 1, 0.3, 1);      /* enter (ease-out-expo) */
--ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);     /* move */
--ease-in:     cubic-bezier(0.7, 0, 0.84, 0);      /* exit */
--ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);  /* playful (use sparingly) */
```

- **Enter**: `ease-out` (fast start, gentle settle)
- **Exit**: `ease-in` (gentle start, fast leave)
- **Move**: `ease-in-out`
- **Never** `linear` for UI (looks robotic)
- **Never** `ease` (browser default, unremarkable)

## Animate cheap properties only

✅ `transform` (translate, scale, rotate)
✅ `opacity`
❌ `width`, `height`, `top`, `left`, `margin`, `padding` (triggers layout)
❌ `box-shadow`, `filter` (expensive — use sparingly for small areas)

```css
/* ✅ Cheap */
.card {
  transition: transform var(--duration-base) var(--ease-out);
}
.card:hover { transform: translateY(-2px); }

/* ❌ Expensive */
.card {
  transition: margin-top var(--duration-base);
}
.card:hover { margin-top: -2px; } /* triggers layout */
```

## Reduced motion

```css
@media (prefers-reduced-motion: no-preference) {
  .card { transition: transform var(--duration-base) var(--ease-out); }
  .card:hover { transform: translateY(-2px); }
}

/* Everything else stays functional without animation */
```

**Rule:** if the animation is removed, does the feature still work?
If no → the animation is load-bearing and must be redesigned.

## Svelte transitions

```svelte
<script>
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';

  let open = $state(true);
</script>

{#if open}
  <div
    transition:fade={{ duration: prefersReducedMotion.current ? 0 : 180 }}
  >
    Content
  </div>
{/if}
```

Use `prefersReducedMotion` from `svelte/motion` to zero out durations.

## Motion patterns

### Hover lift (subtle)

```css
.card {
  transition: transform var(--duration-fast) var(--ease-out);
}
.card:hover { transform: translateY(-1px); }
```

**1px**, not 8px. Big lifts feel gimmicky.

### Fade in on mount

```css
@media (prefers-reduced-motion: no-preference) {
  .fade-in {
    animation: fade-in var(--duration-base) var(--ease-out) both;
  }
  @keyframes fade-in {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
}
```

### Skeleton shimmer

```css
.skeleton {
  background: linear-gradient(
    90deg,
    var(--color-surface-sunken) 0%,
    var(--color-border) 50%,
    var(--color-surface-sunken) 100%
  );
  background-size: 200% 100%;
}

@media (prefers-reduced-motion: no-preference) {
  .skeleton {
    animation: shimmer 1.4s linear infinite;
  }
  @keyframes shimmer {
    to { background-position: -200% 0; }
  }
}
```

### Reduced-motion fallback

```css
@media (prefers-reduced-motion: reduce) {
  .skeleton { background: var(--color-surface-sunken); }
}
```

## Anti-patterns

- ❌ **Carousels** — user-hostile + cliché
- ❌ **Auto-playing video/audio** — battery + attention theft
- ❌ **Scroll-jacking** — hijacks native scroll
- ❌ **Parallax on everything** — motion sickness
- ❌ **Bounce / spring on every interaction** — feels toy-like
- ❌ **Infinite animated gradients** — GPU killer + distracting
- ❌ **Delays on entrance animations** — content should appear immediately
- ❌ **Motion > 400ms** — user perceives lag
- ❌ **Animating layout properties** — jank on low-end devices
- ❌ **No reduced-motion support** — fails WCAG 2.3.3