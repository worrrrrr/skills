---
name: skill-lint
description: Lint a skills/plugin repository like a code linter. Validates .claude-plugin/marketplace.json, plugin.json, SKILL.md frontmatter, skill names, descriptions, bundled file references, and length, then reports red errors and yellow warnings with the new way to fix each one. Use when the user asks to lint or check skills or plugins, validate a marketplace repo before publishing, or explain why npx skills does not discover a skill.
metadata:
  icon: 🧹
---
# Skill Lint

Run a zero-dependency linter over this repository's skill and plugin files, then explain and fix every red error and yellow warning.

## When to Use

- Before committing or publishing skill/plugin changes, or when CI validation fails.
- When `npx skills add . --list` misses a skill or shows it under the wrong plugin.
- When the user asks to check skill quality, frontmatter, or "วิธีเขียนแบบใหม่" for a skill file.

## Workflow

1. Run the bundled linter from the repository root:

   ```bash
   node scripts/lint-skills.mjs . --color
   ```

   Bundled script path is `scripts/lint-skills.mjs` relative to this skill folder; pass the repo root as the first argument (default: current directory). Add `--json` for machine-readable diagnostics and `--max-warnings N` to fail on warnings.
2. Read the diagnostics:
   - **Red error**: broken structure that blocks discovery or runtime, such as missing frontmatter, invalid JSON, missing plugin.json, missing skill path, or broken bundled reference.
   - **Yellow warning**: works but can fail review or trigger accuracy, such as short description, missing trigger cue, name/folder mismatch, unlisted plugin, or SKILL.md over 500 lines.
3. For each diagnostic, propose the concrete "New way" fix from the `suggestion` field, apply safe edits, and rerun the linter until errors are zero.
4. Report the final command, exit code, and summary counts. Never claim lint passes without running it.

## Rules Checked

- Marketplace: kebab-case name, owner, pluginRoot starting with ./, plugin sources exist, skills arrays are grouped.
- Plugin: .claude-plugin/plugin.json exists, name matches marketplace, semver version, skills paths contain SKILL.md.
- Skill: YAML frontmatter with kebab-case name and trigger-rich description, name matches folder, length <= 500 lines, referenced `references/`, `assets/`, `scripts/`, `agents/`, `playbooks/`, or `principles/` files exist, no duplicate names.

## Output Template

```text
✖ error [broken-reference] plugins/core/skills/core/SKILL.md:42:1
  Referenced bundled file "references/missing.md" does not exist.
  New way: Create references/missing.md relative to plugins/core/skills/core/ or update the path.

3 error(s), 2 warning(s)
```
