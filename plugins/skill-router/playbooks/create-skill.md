# Playbook: Create or Improve a Skill

**Skill:** `skill-creator`
**Principles:** `distill-not-dump`, `structure-over-instructions`, `prove-it-works`

1. **Understand intent and scope.** Task, expected output, trigger phrases, constraints, and whether evals make sense. Pull workflow details already present in the conversation instead of asking again.
2. **Draft or revise the skill.** Put all triggering context in the description, use imperative lean instructions, and explain why rules matter.
3. **Package it.** In this repo, place it at `plugins/<plugin>/skills/<skill>/SKILL.md`, add `plugin.json`, and register it in `.claude-plugin/marketplace.json`. Add only the bundled assets/references/scripts that reduce repeated work.
4. **Test and evaluate.** Propose 2 to 3 realistic test prompts and confirm with the user before running them. Check workflow behavior and output quality.
5. **Iterate.** Generalize fixes, cut low-value instructions, and move repeated logic into bundled files.
6. **Optimize triggers.** Check should-trigger and should-not-trigger cases, including near-misses.
7. **Verify packaging.** Run `npx skills add . --list` and confirm the skill is discovered before declaring done.
