# Playbook: Rescue Broken, Sloppy, or Half-Finished Application

Copy all 8 steps below into `tasks.json` before touching any code:

1. **Forensic Slop, Git & Reproduction Audit (`atomic-plan` + `real-wiring-tdd`):**
   - Inspect `git log -p -n 5` to identify components or tabs deleted by prior shortcuts (e.g., deleted `Chip.svelte`, `ComboBox.svelte`, `Terminal` tab).
   - Scan all routes/components to list every duplicate badge/selector/shortcut, every hardcoded filler string, and every unexecuted tool type (`builtin`, `script`, `mcp`, image parts). Write findings to `AUDIT.md`.
   - Write a failing reproduction test for the broken behavior before fixing it. Never delete a file or test to make the audit look clean.
2. **UI Deduplication & Layout Cleanup (`anti-slop-ui`):**
   - BEFORE adding features, delete redundant status pills, duplicate `Ctrl+K` buttons, duplicate runtime readouts, and static sidebar filler (`APPEARANCE`, `SHORTCUTS`, `RUNTIME`). Move settings/themes into a single clean popover. Delete duplicates before adding anything.
3. **Restore & Wire Interactive Primitives (`anti-slop-ui`):**
   - Restore/rebuild `Chip.svelte` and `ComboBox.svelte`. Convert `/command` selection into structured removable DOM Chips (`[data-testid="composer-chip"]`), fix popover positioning (`bottom: calc(100% + 8px)`), and enforce strictly ONE `[data-active="true"]` row. The textarea must not retain raw trigger text.
4. **Upgrade Proactive UX (`sharpen-and-spec` + `anti-slop-ui`):**
   - Replace generic hardcoded starter cards with live workspace-aware action cards. Add inline `Tab` ghost-text completion (respecting ComboBox open priority) and 3 clickable follow-up suggestion chips under every assistant turn.
5. **Complete Unfinished Tool & Multimodal Pipelines (`real-wiring-tdd`):**
   - Write failing integration tests first, then implement real execution for `builtin` file/search tools, `script` (`Bun.spawn`), `mcp` client tools, and multimodal image content parts (`maxSteps >= 12`). No stub success, no fake progress.
6. **Upgrade Right Workspace Panel (`anti-slop-ui`):**
   - Make `Files` browse workspace + chat uploads (click to insert `@file` chip), make `Preview` render sandboxed HTML/SVG + file diffs, and restore `Terminal` / live tool execution stream with 1-click "Send Error to Chat". Auto-collapse when idle on empty chat.
7. **Full Static + Playwright Real-DOM Suite (`real-wiring-tdd` + `browser-dom-qa`):**
   - Pass `bun run check`, `bun run lint`, `bun test`, `bun run build`, and Playwright browser E2E tests proving every rescued interaction in real Chromium DOM. Run `verify-wiring.mjs` and fix every ERROR.
8. **Visual Screenshot Self-Critique & Evidence Lock (`browser-dom-qa` + `show-me-your-work`):**
   - Capture screenshots of Empty State, Open the `@` / `/` Menu, Mounted Chips, and Active Chat + Workspace Tabs. Open and visually inspect every PNG, fix any visual defect, build `EVIDENCE.md`, update `tasks.json` evidence, and pass `check-ledger.mjs`.
