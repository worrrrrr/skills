# Playbook: UX/UI Design and Review

**Skill:** `ux-ui`
**Principles:** `focus-on-signal`, `distill-not-dump`, `prove-it-works`, `smallest-safe-blast-radius`

1. **Clarify the goal.** Identify the user goal, primary action, audience, and whether the task is new UI, a review/fix, or a polish pass.
2. **Load `ux-ui`.** Follow its non-negotiables: semantic HTML, accessible interaction, tokens first, complete states, and anti-AI-slop rules.
3. **Design or audit.** For new UI, choose hierarchy, layout, and tokens before component code. For review, inspect the rendered UI and use `references/ui-audit-checklist.md` (plus `references/svelte-patterns.md`, `assets/component-recipes.md`, and `assets/app.css` when relevant).
4. **Report or apply.** For reviews, list blocker/major/minor/nit findings with exact file/selector and concrete fix using `assets/ui-review-template.md`. Apply the smallest safe fix unless a redesign is requested.
5. **Verify.** Check keyboard, contrast, 360px and 1280px, states, and run svelte-check/lint/build when available. Mark anything not rendered as `UNKNOWN`.
