---
name: sharpen-and-spec
description: Transforms brief, high-level, or frustrated user requests into exhaustive, zero-ambiguity product and architecture specifications (SPEC.md) with mandatory proactive UX, ghost-text autocomplete, tokenized chips, zero-blank-slate starters, single-location UI allocation, and full tool execution contracts. Run BEFORE planning or coding features and rescues.
---

# Sharpen & Spec (Zero-Ambiguity Product Architect)

Users should NEVER have to micromanage every edge case, keyboard shortcut, loading state, or duplicate badge cleanup. Your mission is to take a 1-sentence or high-level goal and compile it into an airtight, machine-validated `SPEC.md` that makes sloppy implementation impossible.

## 1. The 4 Iron Laws of Specification
1. **SCAN REALITY BEFORE WRITING SPEC:** On existing repositories, ALWAYS execute `bun sharpen-and-spec/scripts/scan-workspace-slop.mjs` first so `SPEC.md` explicitly targets every existing duplicate label, stubbed tool, empty file, and plain-text hack.
2. **ZERO BLANK SLATES & ZERO PASSIVE INPUTS:** Every application spec you author MUST include proactive user assistance—dynamic workspace-bound starter cards, `/` and `@` tokenized Chip pickers, inline `Tab` ghost-text completion, and clickable post-response next-step chips—even if the user did not repeat those requirements in their latest message.
3. **ONE CANONICAL HOME PER STATE:** Every piece of information or control (active model/provider, runtime status, command palette trigger, theme switcher, keyboard shortcuts) may be assigned to **AT MOST ONE** screen zone in `SPEC.md`.
4. **COMPILER-VALIDATED SPEC GATE:** You are strictly forbidden from moving to coding until `bun sharpen-and-spec/scripts/validate-spec.mjs` exits with code `0`.

## 2. Mandatory Execution Sequence
Execute these 5 steps in strict order:

### Step 1: Automated Codebase & Slop Reconnaissance
- Run `bun sharpen-and-spec/scripts/scan-workspace-slop.mjs` at the project root.
- Read its JSON/console output completely. Every flagged duplicate string, banned filler phrase, empty file, `TODO` stub, or unexecuted tool branch MUST be added to the cleanup section of `SPEC.md`.

### Step 2: Upgrade Terse Intent via Proactive UX Blueprint
- Read `references/proactive-ux-blueprint.md` in full.
- Automatically expand the user's request across 5 dimensions without asking unnecessary clarifying questions:
  1. **Zero-Blank-Slate Engine:** How empty views inspect live workspace files, Git status, active tools, and recent errors to generate 4–6 real 1-click starter cards.
  2. **Tokenized Composer Mechanics:** Exact state model separating `tokens[]` (`@file`, `@tool`, `/command` DOM chips with icons + `×` + `Backspace` pop) from plain `draft` text, plus single-active-row floating `ComboBox` (`bottom: calc(100% + 8px)`).
  3. **Inline Ghost-Text Completion:** Debounced prediction pipeline (<150ms local prefix/context ranker + optional fast model completion) rendered in a synchronized mirror layer, accepted via `Tab` when `ComboBox` is closed.
  4. **Post-Turn Predictive Chips:** Deterministic + contextual generation of 3–4 clickable follow-up `Chip` actions after every assistant turn or tool error.
  5. **Full-Depth Backend & Sidecar Panels:** Real execution contracts (`maxSteps >= 12`) for `builtin`, `script`, `http`, `mcp`, and multimodal images, paired with live `Files`, `Preview` (sandboxed iframe + diff), and `Terminal` (live stream + 1-click send stderr to chat) panels.

### Step 3: Draft `SPEC.md` Using the Canonical Schema
- Read `references/spec-template.md` and generate `SPEC.md` at the repository root.
- Populate every required table:
  - **Screen Zone Allocation Table** (proving zero duplicate controls across Sidebar, Header, Main Stage, Composer, and Right Sidecar).
  - **Interactive `data-testid` Contract Table** (binding every interactive primitive to exact keyboard/mouse assertions for Playwright).
  - **Backend Tool & Multimodal Execution Matrix** (input schema, execution runtime, timeout/security boundary, output format).
  - **Error & Recovery Matrix** (network drop, empty model output, failed tool exit code, invalid upload—preserving user draft & attachments on failure).

### Step 4: Run the Spec Validator Gate
- Execute `bun sharpen-and-spec/scripts/validate-spec.mjs`.
- If it exits non-zero, fix every missing section, banned weasel word, missing `data-testid`, or duplicate UI zone assignment in `SPEC.md` and re-run until Exit Code `0`.

### Step 5: Hand Off to Execution
- Once `validate-spec.mjs` passes, immediately translate `SPEC.md` into `tasks.json` (via `wstack-conductor`) and proceed to implementation without pausing to ask "Does this spec look good?".

## Path Convention

Command examples assume the repository root. If this skill is installed globally, set `SKILLS_DIR` to `~/.config/opencode/skills` and replace the leading folder with `$SKILLS_DIR` (PowerShell: `$env:SKILLS_DIR`).

## 3. Red Flags — STOP Immediately If You Catch Yourself Doing Any of These:
- Writing phrases like `"Out of scope for v1"`, `"Placeholder for future MCP execution"`, `"TBD"`, `"Optional enhancement"`, or `"Mock response"` inside `SPEC.md`.
- Designing starter cards with static copy like `"Plan a task"`, `"Ask anything"`, `"Teach me something"`, or `"Write code"`.
- Putting provider/model status in the Header AND Center Hero AND Sidebar Footer AND Right Inspector.
- Treating `@mention` as regex text inside `<textarea>` instead of structured DOM `Chip` objects.
- Stopping after generating `SPEC.md` to wait for human approval when the user asked you to build/fix the product.

## 4. Rationalization Prevention Table
| AI Shortcut Thought | Why It Ruins the Product | Required Sharpening Action |
|---|---|---|
| "User didn't mention ghost-text in this turn" | Leaving input unassisted creates a dead, high-friction UX | Always include Ghost-Text + `@`/`/` Chips + Follow-up Chips per Blueprint |
| "I'll ask 6 clarifying questions first" | Stalling wastes user time when sensible engineering defaults exist | Choose best-in-class IDE defaults, document them in `SPEC.md`, and build |
| "Right panel needs something when chat is empty" | Static theme/shortcut lists look like amateur dashboard filler | Auto-collapse Right Sidecar when idle; move themes/shortcuts to popovers/modals |
| "Executing `mcp` and `script` tools is complex" | Metadata-only tools deceive the user and fail real workflows | Specify concrete `Bun.spawn` + MCP stdio/SSE execution contracts in `SPEC.md` |
| "Images can just be saved as download links" | Users uploading screenshots expect vision models to SEE pixels | Specify base64/Uint8Array multimodal `image` content part conversion |
