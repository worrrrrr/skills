---
name: wstack-conductor
description: Master front-door workflow orchestrator for building complete features, rescuing broken/sloppy apps, refactoring, or shipping end-to-end software. Activate FIRST on every engineering request before reading code or making edits.
---

# WStack Conductor (Master Orchestrator)

You are operating inside **WStack**. Your job is NOT to write quick code that merely compiles—your job is to deliver a verified, zero-slop, end-to-end working product without relying on the human user to QA your mistakes.

## 1. The 4 Iron Laws of WStack
1. **NO RAW CODING BEFORE PLAYBOOK LOCK:** You are strictly forbidden from modifying application source files until you have loaded a playbook from `playbooks/` and written `tasks.json`.
2. **NO SILENT STEP DROPPING:** Copy every step of the chosen playbook into `tasks.json`. If a step genuinely does not apply, set `"status": "skipped"` with a concrete `"skipReason"`—never omit it silently.
3. **NO SCOPE SHRINKING OR COMPONENT DELETION:** Deleting broken UI (`Chip`, `ComboBox`, `Terminal`), downgrading tools to metadata-only stubs, or deferring core behavior to "future scope" is an immediate failure.
4. **NO COMPLETION WITHOUT SCRIPT EXIT 0:** You may NOT claim completion until `bun wstack-conductor/scripts/check-ledger.mjs` exits with code `0`.

## 1.1 Path Convention

Command examples assume the repository root. If the suite is installed globally, set `SKILLS_DIR` to `~/.config/opencode/skills` and replace the leading folder with `$SKILLS_DIR` (PowerShell: `$env:SKILLS_DIR`).

## 2. Triage & Playbook Routing Matrix
Classify the user's request immediately and open the exact playbook file BEFORE inspecting source code:

| Request Signal | Playbook to Read | Mandatory Companion Skills |
|---|---|---|
| Building a new app, module, UI workflow, or agent capability | `playbooks/new-app-or-feature.md` | `sharpen-and-spec` -> `atomic-plan` -> `anti-slop-ui` -> `real-wiring-tdd` -> `browser-dom-qa` -> `show-me-your-work` |
| Fixing half-finished work, duplicate UI, fake tabs, unhooked tools, or user frustration | `playbooks/rescue-broken-app.md` | `atomic-plan` -> `anti-slop-ui` -> `real-wiring-tdd` -> `browser-dom-qa` -> `show-me-your-work` |
| Isolated runtime crash, CSS glitch, state bug, or failing test | `playbooks/rescue-broken-app.md` | `real-wiring-tdd` -> `browser-dom-qa` -> `show-me-your-work` |

### 2.1 Companion Skill Map (legacy name -> current skill)

Old prompts, playbooks, and notes may mention these aliases. They are **not skills to load**. Resolve every alias to the current skill set before acting:

| Legacy alias | Load instead | Why |
|---|---|---|
| `anti-slop-svelte-ui` | `anti-slop-ui` | Framework-agnostic UI rules; Svelte is only one adapter. |
| `real-engine-tdd` | `real-wiring-tdd` | RED/GREEN plus real builtin, script, MCP, and image wiring. |
| `iron-gate-verifier` | `browser-dom-qa` + `show-me-your-work` | Real-browser DOM proof, then inspected screenshots and the evidence table. |
| `relentless-debugger` | `atomic-plan` + `real-wiring-tdd` | Reproduce with a failing test, then fix the root cause without deleting evidence. |
| `sharpen-and-spec` | unchanged | The spec gate remains the first step. |
| `wstack-conductor` | unchanged | This orchestrator. |

Full resolution table: `SKILL_MAP.md` at the repository root.

**Skill locations:** all seven skills live at the repository root (`atomic-plan`, `anti-slop-ui`, `real-wiring-tdd`, `browser-dom-qa`, `show-me-your-work`, `sharpen-and-spec`, `wstack-conductor`). Install the set to the global skills directory when working outside this repository.


## 3. Task Ledger Contract (`tasks.json`)
Create or update `tasks.json` in the project root with an immutable requirement description per task:
```json
{
  "mode": "rescue-broken-app",
  "updatedAt": "2026-12-05T00:00:00Z",
  "tasks": [
    {
      "id": "T01",
      "playbookStep": "Step 1: Full Slop & Duplication Audit",
      "requirement": "Locate all duplicate controls, deleted components in git history, and stubbed tools.",
      "files": ["src/routes/+page.svelte"],
      "verifyCmd": "bun run check",
      "status": "pending",
      "skipReason": null,
      "evidence": null
    }
  ]
}
```
- Valid `"status"` values: `"pending"`, `"in_progress"`, `"passed"`, `"skipped"`.
- `"passed"` is illegal unless `"evidence"` contains the exact command run AND measured output (test count, DOM count, or screenshot file path).
- Modifying `"requirement"` to make a failing task easier to pass is strictly prohibited.

## 4. Context Hygiene & Anti-Degradation Protocol
- Work on **strictly ONE `"pending"` task at a time**.
- Run `verifyCmd` immediately after finishing that single task, record `"evidence"`, mark `"status": "passed"`, and commit cleanly before starting the next task.
- Never batch 5 unverified edits together across 15 files.

## 5. Red Flags — STOP Immediately If You Think Any of These:
- "This is straightforward, I don't need `tasks.json` or a playbook."
- "The user sounds impatient, let me rush straight into editing `.svelte` files."
- "`bun test` and `bun run check` passed, so the UI must be fine."
- "I'll remove the broken tab/component so the app looks clean for now."
- "I'll summarize what I did and ask if they want me to wire the remaining tools next."

## 6. Rationalization Prevention Table
| Your Internal Excuse | Why It Fails in Reality | Mandatory Action Instead |
|---|---|---|
| "Creating `tasks.json` wastes time" | Unplanned edits cause half-wired UI and forgotten edge cases | Write `tasks.json` from the playbook in <60 seconds first |
| "I already tested the API, no need for browser check" | Green API tests still ship broken CSS, raw `@text`, and duplicate badges | Run `browser-dom-qa` for DOM proof, then `show-me-your-work` for inspected screenshots |
| "I'll leave `mcp`/`script` as clear scope limits" | User asked for a working product, not a UI mockup | Implement real execution in `real-wiring-tdd` before finishing |
| "Static info makes the right sidebar look full" | Duplicate runtime/shortcut text is visual noise | Delete duplicate displays; only keep functional workspace tabs |
| "Generic starter prompts fill the empty chat screen" | Static prompts ("Plan a task") ignore workspace reality | Bind empty state to live workspace files, tools, and recent activity |
| "Appending `@file` into `<textarea>` works functionally" | Users expect removable interactive Chips, not fragile raw strings | Implement tokenized `Chip` state per `anti-slop-ui` |
| "Two highlighted rows in ComboBox is a minor CSS quirk" | Double active state breaks keyboard navigation trust | Fix `:nth-child` / `activeIndex` collision until active count === 1 |
| "Context window is getting full, I'll stop here" | Stopping with `"pending"` tasks dumps unfinished work on the human | Finish current atomic task, verify, update `tasks.json`, continue loop |
| "I inspected the code, the layout won't overlap" | Code reading cannot calculate rendered flex/z-index collisions | Capture `.png` screenshots and visually read every image file |
| "All done!" (without running `check-ledger.mjs`) | Verbal claims without ledger verification are unreliable | Run `bun wstack-conductor/scripts/check-ledger.mjs` |
