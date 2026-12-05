# Playbook: New Application or End-to-End Feature

Copy all 9 steps below into `tasks.json` before writing application code:

1. **Sharpen Specification (`sharpen-and-spec`):**
   - Expand the user's request into `SPEC.md` covering: Core Data Flow, Single-Location UI Map (zero duplicate controls), Zero-Blank-Slate Dynamic Starters, Inline `Tab` Ghost-Text + `@` / `/` Chip Tokenization, Post-Turn Suggestion Chips, Error Recovery, and Real Tool Execution.
2. **Atomic Plan & Test Contract (`atomic-plan`):**
   - Produce `PLAN.md` and `plan.json` before touching source. Every task names exact files, `data-testid` contracts, the failing test that proves it, and the verify command. Run `node atomic-plan/scripts/validate-plan.mjs plan.json` until it exits `0`.
3. **Data, Storage & API Contract (`real-wiring-tdd`):**
   - Write failing integration tests for database repositories, schemas, and server endpoints first. Implement full persistence and validation until tests turn green. Capture RED and GREEN output.
4. **Real Agent & Tool Execution Wiring (`real-wiring-tdd`):**
   - Wire real multi-step execution (`maxSteps >= 12`) for every declared capability (`builtin` workspace tools, `script` runner, `http` caller, `mcp` transport, multimodal image payloads). Prove each with automated execution tests and a runtime log.
5. **Proactive Intelligence Endpoints (`real-wiring-tdd`):**
   - Implement live workspace context scanner (for non-empty starter cards), low-latency inline autocomplete endpoint/engine (for `Tab` ghost-text), and contextual follow-up chip generator.
6. **Interactive UI & Composer Construction (`anti-slop-ui`):**
   - Build clean layout adhering to the Single Canonical Control rule: one fact or control in one home, duplicates deleted before additions. Implement tokenized `Chip` + floating single-highlight `ComboBox`, inline ghost-text overlay, and functional sidecar tabs (`Files`, `Preview`, `Terminal`). Chips must be real DOM nodes with remove buttons, never raw text in a textarea.
7. **Static Quality Gates:**
   - Pass typechecker, linter, unit/integration test suite, and production bundle build (`bun run check && bun run lint && bun test && bun run build`) with 0 errors and 0 warnings.
8. **Browser DOM & Interaction QA (`browser-dom-qa`):**
   - Run Playwright real-browser tests asserting DOM chip creation/removal, popover single-active row, `Tab` ghost-text completion, zero duplicate badges, and live right-panel rendering. Save `results.json` and screenshots.
9. **Visual Screenshot Self-Audit & Evidence Lock (`show-me-your-work`):**
   - Capture full-page screenshots across all key states, open and visually inspect every PNG, fix any layout/spacing/overlap defect, build `EVIDENCE.md` with `build-evidence.mjs`, record evidence in `tasks.json`, and pass `check-ledger.mjs`.
