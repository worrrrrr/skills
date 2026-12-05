# Required Structure for `SPEC.md`

Write `SPEC.md` at the repository root containing ALL 7 exact headings below:

```markdown
# Product & Architecture Specification

## 1. Executive Summary & Slop Cleanup Targets
- Concrete description of end-state product behavior.
- Bullet list of every existing defect/duplication flagged by `scan-workspace-slop.mjs` to be eliminated.

## 2. Canonical Screen Zone Allocation
| UI State / Control | Canonical Zone | Removed Duplicate Locations |
|---|---|---|
| Model & Provider Picker | Composer Bottom Bar | Hero pills, Right sidebar runtime block |
| Command Palette Trigger | Left Sidebar Header (`Ctrl+K`) | Top-right chat header button, Right sidebar list |
| Theme & Shortcuts | Settings Popover / `?` Modal | Right sidebar static panels |
| Workspace Inspector | Collapsible Right Drawer (`Files`, `Preview`, `Terminal`) | Auto-collapsed on empty chat |

## 3. Proactive UX & Zero-Blank-Slate Contract
- **Workspace Radar (`GET /api/workspace/radar`):** Exact live signals scanned and 4–6 dynamic `StarterCard` structures.
- **Tokenized Mentions & Slash Commands:** Exact `ComposerToken` schema (`file`, `tool`, `command`, `attachment`), `@`/`/` trigger regex, single-highlight floating `ComboBox`, `Enter`/`Tab` chip creation, and `Backspace` chip deletion.
- **Inline Ghost-Text Autocomplete:** Mirror overlay mechanics, debounce timing, and `Tab` priority rule (`ComboBox` > `Ghost-Text`).
- **Post-Turn Suggestion Chips:** 3 contextual next-step `Chip` actions rendered below every assistant reply.

## 4. Interactive DOM & `data-testid` Contract
| Element Purpose | Required `data-testid` | Required DOM & Keyboard Behavior |
|---|---|---|
| Starter Action Card | `starter-card` | >= 4 cards bound to real workspace files/tools; click mounts tokens/draft |
| Floating Mention/Command Menu | `combobox-menu` | `position: absolute; bottom: calc(100% + 8px)`; strictly 1 `[data-active="true"]` row |
| Mounted Input Token Pill | `composer-chip` | Distinct icon/color per kind; `×` button & `Backspace` removes token; zero raw `@text` left in textarea |
| Ghost-Text Overlay | `ghost-text-hint` | Displays predicted suffix; `Tab` accepts when `combobox-menu` is closed |
| Post-Reply Next-Step Chip | `followup-chip` | 3 clickable chips rendered after assistant turn completes |
| Right Workspace Drawer | `workspace-drawer` | Houses `tab-files`, `tab-preview`, `tab-terminal`; collapsed by default when idle |

## 5. Real Tool, Multimodal & Panel Execution Architecture
- **Step Budget:** `maxSteps: 12` (or `stopWhen: stepCountIs(12)`).
- **`builtin` Tools:** `read_file`, `write_file`, `list_dir`, `search_text` with strict workspace path sandboxing.
- **`script` Tools:** `Bun.spawn` execution with timeout, exit code, bounded `stdout`/`stderr` capture, streamed/logged to `Terminal` tab.
- **`http` Tools:** Validated fetch with method, headers, body, timeout, and structured response capture.
- **`mcp` Tools:** Real MCP client (`stdio` and `http/sse` transports) dynamically listing and invoking tools.
- **Multimodal Vision Input:** Convert `image/png`, `image/jpeg`, `image/webp` uploads into real AI SDK `image` content parts alongside text extraction for text/code files.
- **Live Sidecar Tabs:** `Files` (workspace tree + chat uploads -> click to insert `@file` chip), `Preview` (sandboxed HTML/SVG iframe + unified/split file diff), `Terminal` (live tool/script stdout & stderr + 1-click "Send Error to Chat").

## 6. Failure Handling & State Preservation
- Failed message send preserves `draft`, `tokens`, and uploaded `attachments` in composer.
- Empty or aborted model stream renders explicit actionable retry banner.
- Non-zero tool/script exit returns structured stderr to model for self-correction AND surfaces 1-click diagnose action in `Terminal` tab.

## 7. Automated Verification Matrix
- Unit & Integration tests (`bun test`): DB, workspace radar, multimodal message builder, `builtin`/`script`/`http`/`mcp` execution, suggestion endpoints.
- Real Browser E2E (`Playwright`): Chip tokenization, single active combobox row, `Tab` ghost-text, zero duplicate badges, live preview/files/terminal tabs, visual PNG audit.
```
