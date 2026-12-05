---
name: anti-slop-ui
description: Use for ANY UI work - building, redesigning, debugging, or reviewing a screen. Enforces one canonical home per fact or control (delete duplicates before adding anything), no dead controls, and real DOM chips with remove buttons for @mentions, /commands, and attachments instead of raw text left in a textarea. Triggers on composer, chips, sidebar, tabs, badges, layout, "looks cluttered", duplicate UI, @mention, slash command, or any request to add another status/label/button.
---

# Anti-Slop UI (One Fact, One Home, Real Chips)

UI slop is rarely one ugly component. It is the same fact displayed three times, a button that only changes its own color, and an "@file" string sitting in a textarea pretending to be a token. This skill makes those defects impossible to miss and hard to ship.

## Iron Laws

1. **ONE FACT OR CONTROL = ONE HOME ON SCREEN.** Before adding any badge, label, status, selector, shortcut hint, or action, inventory where that fact already lives. If it exists, reuse it or move it. Never render a second copy. Delete the duplicate before adding the new thing.
2. **DELETE BEFORE ADD.** Net-new UI must answer: "Which existing element could carry this instead?" If the answer is "none", state why in the plan. Adding a second surface is a last resort, not a design instinct.
3. **TOKENS ARE REAL DOM NODES, NEVER TEXTAREA TEXT.** Selecting an @mention, /command, or attachment converts it into a focusable chip element with a visible remove button. After selection, the textarea value must not contain the raw trigger or the raw token. A textarea cannot host DOM nodes; use a chip tray above it (recommended) or a contenteditable token editor. Never fake it with styling on plain text.
4. **NO DEAD SURFACE.** Every visible button, tab, toggle, and menu item performs its real action or is disabled with a visible reason. "Coming soon", empty `onClick`, `href="#"`, static fake data, and tabs that never change content are defects, not placeholders.
5. **EXACTLY ONE ACTIVE STATE PER GROUP.** Tabs, picker rows, filters, toggles, and segmented controls expose one active item at a time. Two highlighted rows, two active tabs, or an `activeIndex` that disagrees with the rendered class is a bug.
6. **ONE SOURCE OF TRUTH.** State drives the UI, not the reverse. Never keep a second copy of a fact (model name, connection status, token list) that can drift from the canonical store.

## Workflow

### Step 1 - Inventory before design
Create or update `UI_INVENTORY.md` at the project root:

| Fact / Control | Canonical home | Existing duplicates | Decision |
|---|---|---|---|
| Active model | Composer footer selector | Header badge, sidebar footer | Move to composer; delete the other two |
| Send action | Composer send button | Header "Send" | Delete header copy |
| Connection status | Header status pill | Sidebar dot + toast | Keep header pill; delete the rest |
| Runtime shortcuts | Help modal | Footer hint + empty state | Keep modal; footer links to it |

Run the audit to find candidates:
~~~bash
node anti-slop-ui/scripts/audit-ui-slop.mjs src
~~~
Read every finding. Resolve each one as **delete**, **move**, **merge**, or **keep with a written reason**. Do not start styling until the inventory is settled.

### Step 2 - Freeze the token contract
Read `references/chip-composer-contract.md` before touching the composer. The non-negotiables:
- State is `tokens: Token[]` plus `draft: string`. Chips never live inside `draft`.
- Selecting a trigger removes the trigger text from `draft` and appends one typed token.
- Each chip renders a removable button with an accessible label and a stable `data-testid`.
- Backspace on an empty draft removes the last chip and keeps focus in the input.
- Sending serializes `{ text: draft, tokens }`. Do not reconstruct tokens by parsing textarea text.

### Step 3 - Build the smallest honest surface
- Prefer reusing one component in one zone over a second variant.
- Every control gets one job and one handler.
- Every async control has idle, loading, success, and error states. No infinite spinner with no failure path.
- Empty states explain the next real action; they do not advertise fake features.

### Step 4 - Audit again
Re-run the audit and inspect the diff for:
- New duplicate labels or testids.
- Raw `@` or `/` strings appended to input state.
- New "coming soon" copy or handlers that do nothing.
- A second active-state class that can disagree with the canonical one.

### Step 5 - Hand off to browser QA
Static review cannot prove chips pop, focus moves, or tabs swap. Run `browser-dom-qa` and capture screenshots before claiming the UI is done.

## Duplicate-UI Decision Rules

When the same fact appears twice, choose exactly one outcome:

1. **Delete the weaker copy** if the canonical home is already visible and reachable.
2. **Move the control** if the current location is wrong, then delete the old one in the same change.
3. **Merge into one control** if both copies expose different actions; the merged control owns both.
4. **Keep both only for different scopes** (e.g. global status vs per-file status) and rename them so the scopes are visibly different. "Two badges with the same label" is never different scope.

Do not leave a duplicate "temporarily". Temporarily becomes permanently.

## Composer Token Contract (summary)

~~~text
[tokens: @src/app.ts x] [tokens: /plan x] [attachment: screenshot.png x]
+--------------------------------------------------------------+
| textarea: draft free text only (no @, no /cmd after selection)|
+--------------------------------------------------------------+
| [@] [/] [attach]                              [Send]         |
+--------------------------------------------------------------+
~~~

Each chip:
~~~html
<span
  role="listitem"
  tabindex="0"
  data-testid="composer-chip"
  data-chip-kind="mention"
  data-chip-value="src/app.ts"
>
  <span data-testid="chip-label">src/app.ts</span>
  <button
    type="button"
    data-testid="chip-remove"
    aria-label="Remove mention src/app.ts"
  >x</button>
</span>
~~~

The remove button must call `preventDefault()` and `stopPropagation()` so it never submits the form or focuses the textarea by accident.

## Red Flags - Stop Immediately

- You are about to add a status badge while one already exists in the header.
- The composer still shows `hello @src/app.ts` as textarea text after selection.
- A chip has no remove button, or the button only appears on hover with no keyboard equivalent.
- The picker renders two active rows because both `index 0` and `hoveredIndex` apply a highlight.
- A tab panel changes its heading but keeps the previous panel's content mounted and visible.
- A button's handler is empty, or it shows a toast saying the feature is not ready.
- "I'll deduplicate the layout after the feature works."

## Rationalization Prevention

| Excuse | Reality | Do instead |
|---|---|---|
| "The user needs to see status everywhere." | Repeating it everywhere makes it unreadable and untrustworthy. | One canonical pill; link to details. |
| "Adding a second model selector is faster than moving the first." | Two selectors drift and confuse; users change the wrong one. | Move the existing selector; delete the old copy. |
| "Raw @text in the textarea is simpler." | It breaks deletion, ordering, keyboard behavior, and token serialization. | Implement the token array and chip DOM. |
| "The chip remove button can be an x inside the label." | Without a real button it is not keyboard reachable or accessible. | Use a `button type="button"` with aria-label. |
| "Two active rows is only a visual glitch." | It breaks ArrowDown/Enter and erodes trust in the picker. | Derive highlight from one active index. |
| "The tab is a placeholder until the API lands." | A dead tab is a lie in the UI. | Hide it or disable it with a real reason until wired. |
| "I'll clean duplicates in a follow-up." | Follow-ups disappear; the slop ships. | Delete the duplicate in this change. |

## Handoff

- Plan the work with `atomic-plan` (name files, testids, tests).
- Wire real behavior with `real-wiring-tdd`.
- Prove it in a real browser with `browser-dom-qa`.
- Show screenshots and the summary table via `show-me-your-work`.

## Path Convention

Command examples assume the repository root, where the five skill folders live. If this skill is installed globally, set `SKILLS_DIR` to `~/.config/opencode/skills` and replace the leading folder with `$SKILLS_DIR` (PowerShell: `$env:SKILLS_DIR`). If vendored into a project, set `SKILLS_DIR` to that project root.

## Bundled Resources

- `references/chip-composer-contract.md` - state model, trigger rules, DOM anatomy, keyboard matrix, serialization, edge cases, and testids.
- `references/slop-audit.md` - inventory procedure, severity definitions, and duplicate-resolution patterns.
- `scripts/audit-ui-slop.mjs` - scans source for dead handlers, placeholder copy, raw-token input state, duplicate testids, and repeated visible labels.
