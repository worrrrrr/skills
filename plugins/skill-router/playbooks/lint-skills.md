# Playbook: Lint Skills Repo

**Skill:** `skill-lint`
**Principles:** `prove-it-works`, `evidence-over-assumptions`, `structure-over-instructions`

1. **Run the linter from the repo root.** From the installed skill folder run:

   ```bash
   node scripts/lint-skills.mjs . --color
   ```

   Add `--json` when a tool or editor needs structured diagnostics.
2. **Read red errors first.** Errors block discovery or runtime: invalid JSON, missing frontmatter, name format, missing plugin.json, missing skill path, broken bundled reference, duplicate skill name.
3. **Read yellow warnings next.** Warnings hurt trigger accuracy or maintainability: short description, missing trigger cue, name/folder mismatch, unlisted plugin, SKILL.md over 500 lines, orphan plugin.
4. **Apply each "New way" suggestion.** Make the smallest safe edit, then rerun the linter until errors reach zero.
5. **Report evidence.** Include the exact command, exit code, and summary counts. Never claim lint passes without running it.
