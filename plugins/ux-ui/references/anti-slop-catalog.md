# Anti-Slop Catalog — 40+ Patterns

Slop = patterns so overused in AI-generated or template UI that they
**signal "low effort"** to users and reviewers.

## Visual identity slop

| # | Pattern | Why it's slop | Fix |
|---|---|---|---|
| 1 | Purple → blue gradient hero | Default AI aesthetic | Solid surface, restrained accent, real content above fold |
| 2 | Glowing blobs / orbs | Decoration without meaning | Remove; use tonal step or subtle grain |
| 3 | Glassmorphism everywhere | Trendy, hurts contrast | Solid surface + 1px border or subtle shadow |
| 4 | Neon glow text | Accessibility fail + dated | Flat text with contrast |
| 5 | Gradient text | Contrast breaks mid-word | Flat color |
| 6 | Heavy drop shadows | 2010 design language | `--shadow-sm` or border only |
| 7 | Mesh gradients | 2021 crypto-startup look | One surface color |
| 8 | Emoji as icons | Inconsistent rendering across OS | SVG icon set |
| 9 | Purple/indigo as default accent | Sign of "made up brand" | Derive from domain |
| 10 | Inter / Roboto with no scale | Default without thought | System stack + fluid type |

## Layout slop

| # | Pattern | Why it's slop | Fix |
|---|---|---|---|
| 11 | 3-column equal card wall | No hierarchy | One hero + two supporting, or bento |
| 12 | Every section has `padding: 100px 0` | Rhythm-less | 8px rhythm, vary by role |
| 13 | Full-width gradient banner | Marketing noise | Content-first hero |
| 14 | Centered everything | No reading rhythm | Left-align body content |
| 15 | Carousel / slider | User-hostile | Static grid |
| 16 | Two-column split with equal weight | No priority | Asymmetric grid |
| 17 | Section with "logo cloud" of fake companies | Immediate tell | Real logos or delete |
| 18 | Decorative divider between every section | Noise | Proximity is enough |
| 19 | Pricing table with 3 identical plans + "PRO" highlight | AI-tell | Differentiate by use case |
| 20 | "Trusted by" bar with gray SVG logos | Doesn't add trust | Delete |

## Copy slop

| # | Pattern | Why it's slop | Fix |
|---|---|---|---|
| 21 | "Unlock the power of…" | Meaningless | "Connect your Stripe account" |
| 22 | "Supercharge your workflow" | Meaningless | "Cut invoice creation to 30 seconds" |
| 23 | "Seamlessly integrate" | Filler word | "Syncs with GitHub every 5 minutes" |
| 24 | "In today's fast-paced world" | Dead opener | Delete |
| 25 | "Revolutionize your X" | Overpromise | "Save 3 hours per week" |
| 26 | "Built for modern teams" | Empty | "Used by 40-person agencies" |
| 27 | "100x faster" with no baseline | Fake metric | "Processes 10k rows in 2s" |
| 28 | "Trusted by thousands" (no numbers) | Fake social proof | Real count or delete |
| 29 | Lorem ipsum in production | Placeholder leak | Real copy or `TODO:` |
| 30 | "Coming soon" landing | No product | Ship or wait |

## Component slop

| # | Pattern | Why it's slop | Fix |
|---|---|---|---|
| 31 | Multiple primary buttons | No priority | One primary, rest secondary/ghost |
| 32 | Pill-shaped everything (radius 9999) | Trendy default | Radius-tokenize; use 4/8/12 |
| 33 | Hover: slight scale + glow | 2015 startup | Hover: subtle bg change or 1px lift |
| 34 | Icon next to every label | Visual noise | Icon only when it aids scan |
| 35 | Progress bars as decoration (25% "profile complete") | Fake gamification | Show only when real progress matters |
| 36 | Toast for every action | Interrupts | Only for async failures + undo |
| 37 | Modal for everything (feedback forms, confirmations) | Hostile | Inline or page-level |
| 38 | Auto-focused search bar on every page | Steals focus from primary action | Focus only if search is the goal |
| 39 | Confetti on simple actions | Patronizing | Delete |
| 40 | Skeleton loading for 200ms async | Flash before content | Skip skeleton if < 300ms |
| 41 | Full-page spinner for route change | Blocks interaction | Route-level `loading.svelte` fallback |
| 42 | "Loading…" text (no context) | Vague | "Loading invoices…" |

## State slop

| # | Pattern | Why it's slop | Fix |
|---|---|---|---|
| 43 | No empty state | Dead end | Empty state with next action |
| 44 | No error state (silent failure) | User confused | Error state + recovery path |
| 45 | Placeholder-only form labels | Label disappears on type | `<label>` + placeholder hint |
| 46 | Disabled submit with no explanation | User stuck | Show what's missing |
| 47 | "Something went wrong" (no detail) | No recovery | "Couldn't save. Check connection and retry." |
| 48 | No pending state on submit | Double submits | Disable + show progress |

## Accessibility slop

| # | Pattern | Why it's slop | Fix |
|---|---|---|---|
| 49 | Focus ring removed globally (`outline: none`) | WCAG fail | `:focus-visible` with high-contrast ring |
| 50 | Color-only error signaling | Color-blind fail | Red + icon + text |
| 51 | Icon-only buttons with no `aria-label` | Screen reader fail | Add `aria-label` |
| 52 | Low-contrast muted text (`#999` on white) | AA fail | Use `--color-text-muted` (≥ 4.5:1) |
| 53 | Placeholder as label | A11y fail | Real `<label>` |
| 54 | Autoplay video with sound | WCAG 1.4.2 fail | Muted or delete |
| 55 | `outline: none` on `<a>` globally | Keyboard users can't see focus | `:focus-visible` |

## The "delete test"

Before shipping, ask of every element:

> "If I deleted this, what would break?"

- The **content** breaks → keep
- The **aesthetics** feel slightly less flashy → delete

Slop = elements that fail the delete test.

## The "replace test"

> "If I replaced every string with `X`, would the page still work?"

If yes → the copy is generic. Rewrite with domain-specific language.

## The "5-second test"

> "Show the page for 5 seconds. Can a new user identify the product,
> the primary action, and what to do next?"

If no → hierarchy problem, not decoration problem. Fix hierarchy first.