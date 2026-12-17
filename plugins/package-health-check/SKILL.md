---
name: package-health-check
description: Check a project's packages for outdated, major-gap, and deprecated dependencies, then explain each finding as red errors or yellow warnings with the modern replacement or upgrade command. Use when the user asks if packages are old, wants an npm outdated/deprecated report, plans dependency upgrades, or asks how to rewrite code for a newer package version.
metadata:
  icon: 📦
---
# Package Health Check

Inspect project dependencies and report which packages are old, deprecated, or stuck behind a major version, with the new way to upgrade or migrate each one.

## When to Use

- The user asks whether a package is old, outdated, deprecated, or still maintained.
- The user wants a dependency health report before a release or upgrade.
- The user asks for the modern way to write code that uses an old library.

## Workflow

1. Locate the project root and check which ecosystem it uses (package.json for npm/pnpm/yarn). For Node projects run the bundled checker:

   ```bash
   node scripts/check-packages.mjs <projectDir> --color
   ```

   Bundled script path is `scripts/check-packages.mjs` relative to this skill folder. Use `--json` for machine-readable output or `--skip-deprecated` for a fast offline pass.
2. Read the result:
   - **Red error** (`major-outdated` or `deprecated-package`): package is a major version behind or deprecated. Explain the breaking-change risk and the replacement/upgrade command. Do not silently upgrade a major version without user approval.
   - **Yellow warning** (`outdated-package`): update exists within the current major. Suggest `npm update <pkg>` or `npm install <pkg>@latest`.
   - **Green ok**: package is current and not deprecated.
3. For each red or yellow finding, show the current version, wanted/latest version, and the "New way" suggestion. If the user asks for code changes, search the codebase for usages of the old API, apply the replacement for the major version, then run tests to verify.
4. For non-npm ecosystems (pip, Go, Cargo), run the equivalent outdated audit command and present the same red/yellow/green table.
5. Report the exact command run, exit code, and counts. Mark unverified items `UNKNOWN` instead of guessing whether a package is maintained.

## Output Template

```text
Package health check: my-app
✖ error express  [major-outdated]
  express 4.22.3 is behind latest 5.3.0 (major version gap).
  New way: npm install express@latest — read the breaking-change migration guide and run tests.
⚠ warn  lodash   [outdated-package]
  lodash 4.17.20 has an update (wanted 4.17.21, latest 4.18.1).
  New way: npm update lodash for the safe range, or npm install lodash@latest for the newest version.
✓ ok    typescript 5.6.3

Checked 3 package(s): 1 up to date, 1 warning(s), 1 error(s).
```

## Guidelines

- Never run `npm audit fix --force` or major upgrades without explicit approval; they can break builds.
- Treat deprecation notices from npm as authoritative evidence; quote the notice briefly.
- Check tests after applying any upgrade and report whether verification actually ran.
