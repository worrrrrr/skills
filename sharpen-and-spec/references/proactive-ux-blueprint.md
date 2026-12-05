# Proactive UX, Tokenized Composer & Real Tool Execution Blueprint

Use these exact architectural patterns whenever specifying or implementing chat workspaces, agent studios, or developer tools.

## 1. Zero-Blank-Slate "Workspace Radar" (`GET /api/workspace/radar`)
Never render an empty chat screen or hardcoded generic cards. Compute live context in `<200ms`:
- **Inputs Scanned Server-Side:**
  1. Top modified/untracked files from `git status --porcelain` (fallback: 8 most recently modified workspace files excluding `node_modules`, `.git`, `dist`, `data`).
  2. Enabled agent tools (`builtin`, `script`, `http`, `mcp`) so cards reference real executable capabilities.
  3. Recent failed tool executions or non-zero exit codes in SQLite history.
  4. High-priority `TODO` / `FIXME` lines across `src/`.
- **Output Payload Contract:**
```typescript
export interface StarterCard {
  id: string;
  title: string;          // e.g. "Inspect & refactor src/lib/server/tools.ts"
  subtitle: string;       // e.g. "Modified 12m ago · Uses @read_file + @search_text"
  category: 'recent-file' | 'tool-action' | 'fix-error' | 'codebase-map';
  preloadTokens: ComposerToken[]; // Real Chips mounted immediately when clicked!
  preloadDraft: string;   // Concrete actionable prompt text
  autoSubmit: boolean;    // false = populate composer & focus for tweaking; true = run immediately
}
```

## 2. Tokenized Composer State Machine (Zero Raw `@text` Hacks)
Separate structured tokens cleanly from freeform text:
```typescript
export type TokenKind = 'file' | 'tool' | 'command' | 'attachment';

export interface ComposerToken {
  id: string;             // crypto.randomUUID()
  kind: TokenKind;
  label: string;          // e.g. "write_file" or "src/app.css"
  value: string;          // canonical path, tool name, or command slug
  meta?: Record<string, string | number>;
}

export interface ComposerState {
  tokens: ComposerToken[];
  draft: string;
  ghostText: string;      // suffix completion only (never duplicates draft prefix)
  combobox: {
    open: boolean;
    trigger: '@' | '/' | null;
    query: string;
    triggerStartIndex: number;
    activeIndex: number;  // strictly 0 <= activeIndex < items.length
  };
}
```
### Mandatory Interaction Transitions:
1. **Trigger Detection:** When cursor follows `@` or `/` at start-of-input or after whitespace (`/(?:^|\s)([@/])([^\s@/]*)$/`), set `combobox.open = true`, populate filtered items, clamp `activeIndex = 0`.
2. **Single Active Highlight:** Render `data-active={i === combobox.activeIndex}` on each option. NEVER style rows with `even:bg-...` or `nth-child` zebra classes.
3. **Token Commit (`Enter`, `Tab` while open, or Mouse Click):**
   - Slice `draft` to REMOVE the entire `@query` or `/query` trigger substring cleanly.
   - Push new `ComposerToken` into `tokens` (deduplicating identical `kind + value`).
   - Close `combobox` and restore focus to `<textarea>`.
4. **Backspace Pop:** If `draft === ''` (or cursor at index `0` with no selection) and `tokens.length > 0` and `key === 'Backspace'`, remove `tokens[tokens.length - 1]`.
5. **Payload Serialization on Send:** Send `{ text: draft, tokens, attachments }` to the server so:
   - `@file` tokens automatically read and inject bounded workspace file contents into model context.
   - `@tool` tokens prioritize/enable that exact tool in the AI SDK call.
   - `/command` tokens expand their prompt template server-side or client-side cleanly.
   - User chat bubble renders visual `<Chip>` pills above the message text.

## 3. Inline Ghost-Text Completion Engine (`POST /api/composer/suggest`)
Give the user instant sentence completion without waiting 3 seconds:
- **Two-Tier Strategy:**
  1. **Tier 1 (<15ms deterministic local matcher):** Match current `draft` + mounted `tokens` against workspace filenames, tool verbs (`"Read @..." -> "and summarize key architectural risks"`), and recent user prompt patterns.
  2. **Tier 2 (180ms debounced fast model/endpoint):** Query lightweight completion endpoint using `{ draft, tokens, activeFiles, lastAssistantSummary }` with max 18 output tokens, temperature `0.1`, returning strictly the untyped suffix.
- **UI Mirror Layer:** Render an identically padded/font-matched backdrop `<div>` behind transparent-background `<textarea>`: render invisible `draft` span + muted `opacity-40` `ghostText` span + `<kbd>Tab</kbd>` badge.
- **Key Resolution Law:**
  - `if (combobox.open)` -> `Tab` commits active ComboBox item into `tokens`.
  - `else if (ghostText)` -> `Tab` sets `draft += ghostText; ghostText = ''`.

## 4. Post-Turn Next-Step Suggestion Chips
Every assistant turn MUST persist or return `followUpSuggestions: Array<{ label: string; prompt: string; tokens?: ComposerToken[] }>` (3 items):
- Derived from what just happened:
  - If files were read/analyzed -> suggest patching, generating tests, or inspecting dependencies.
  - If code/HTML was generated -> suggest opening `Preview` tab, writing to workspace file, or running verification script.
  - If a tool failed -> suggest 1-click root-cause diagnosis with stderr attached.

## 5. Single-Location UI Allocation Standard
| Capability / State | ONLY Allowed Screen Location | Forbidden Redundant Locations |
|---|---|---|
| Provider & Model Selector | Compact selector inside Composer toolbar | Center hero badges, Right Inspector static text, Header bar |
| Runtime Connection Dot | Subtle indicator next to Model Selector or bottom-left workspace footer | Large center pills + sidebar cards + right panel simultaneously |
| Command Search (`Ctrl+K`) | Single Sidebar search trigger (`Ctrl+K` global listener) | Duplicate top-right `Ctrl+K` button + Right panel static list |
| Theme / Appearance | Settings modal or bottom-left Workspace popover menu | Permanent Right Inspector section |
| Keyboard Shortcuts | `?` / `Ctrl+/` modal dialog | Permanent Right Inspector section |
| Right Sidecar Panel | Collapsible workspace drawer with `Files`, `Preview`, `Terminal` tabs ONLY | Static info dumps when New Chat is empty (auto-collapse instead!) |
