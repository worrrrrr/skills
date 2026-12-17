# Playbook: Build or Improve a Prompt

**Skill:** `prompt`
**Principles:** `distill-not-dump`, `structure-over-instructions`, `prove-it-works`

1. **Load the skill.** Read `plugins/prompt-tools/SKILL.md` (repo) or `~/.agents/skills/prompt/SKILL.md` (installed), plus its relevant reference (`references/intent-analysis.md` for analysis/verification, `references/prompt-patterns.md` for drafting).
2. **Run the 6-step workflow:**
   - Step 1 Understand the real intent.
   - Step 2 Separate Goal / Requirement / Constraint / Non-goal / Success criteria, tagging each `[E]` explicit, `[I]` inferred, `[Q]` open question.
   - Step 3 Fill gaps neutrally (derive / assume / ask / defer); never invent requirements.
   - Step 4 Detect ambiguity and conflicts; resolve or ask at most 3 blocking questions.
   - Step 5 Draft the ready-to-use prompt (clean, copy-pasteable code block; analysis stays outside it).
   - Step 6 Verify intent fidelity with a fidelity matrix.
3. **Check the draft.** If you saved the prompt to a file, run `node <prompt-skill>/scripts/check-prompt.mjs --prompt <prompt.md> [--brief <brief.txt>]` and fix every error before delivering.
4. **Deliver:** intent summary, component table with tags, gaps/assumptions, ambiguities/conflicts, the ready-to-use prompt, and the verification result.
