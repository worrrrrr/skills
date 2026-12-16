# Wor Lint VS Code extension

Shows red and yellow squiggles in VS Code for:

- **Skill/plugin repo files**: `.claude-plugin/marketplace.json`, `plugin.json`, `SKILL.md` using `plugins/skill-lint/skills/skill-lint/scripts/lint-skills.mjs`
- **package.json**: outdated, major-gap, and deprecated packages using `plugins/package-health-check/skills/package-health-check/scripts/check-packages.mjs`

Each diagnostic includes the **New way** suggestion (how to rewrite/fix/upgrade).

## Install locally

Copy this folder into VS Code's extensions folder and reload VS Code:

```powershell
powershell -ExecutionPolicy Bypass -File tools/vscode-worlint/install.ps1
```

Or run the extension development host:

```bash
code --extensionDevelopmentPath="$(pwd)/tools/vscode-worlint"
```

Requires `node` on PATH. Run `Wor Lint: Check Skills and Packages` from the Command Palette to refresh manually.
