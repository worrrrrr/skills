# Playbook: Check Packages

**Skill:** `package-health-check`
**Principles:** `prove-it-works`, `evidence-over-assumptions`, `smallest-safe-blast-radius`

1. **Locate the project and ecosystem.** Use package.json for npm/pnpm/yarn projects; use the equivalent outdated command for pip/Go/Cargo when needed.
2. **Run the bundled checker** from the skill folder:

   ```bash
   node scripts/check-packages.mjs <projectDir> --color
   ```

3. **Explain findings by severity.** Red error means major version gap or deprecated package. Yellow warning means an update exists within the current major range. Green ok means current and not deprecated.
4. **Give the new way for each finding.** Show current, wanted, latest, and the exact upgrade or migration command from the suggestion field.
5. **Ask before risky upgrades.** Do not run major upgrades or `audit fix --force` without explicit approval. After any approved upgrade, run tests and record actual output.
