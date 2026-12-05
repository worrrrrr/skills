# Chip Composer Contract

Framework-agnostic. Adapt the syntax; keep the behavior and DOM contract.

## 1. State model

~~~ts
type TokenKind = "mention" | "command" | "attachment";

interface Token {
  id: string;              // stable, generated once
  kind: TokenKind;
  value: string;           // "src/app.ts", "plan", "screenshot.png"
  label: string;           // visible text
  icon?: string;           // optional visual cue
  meta?: Record<string, unknown>;
}

interface ComposerState {
  tokens: Token[];         // ordered chip tray
  draft: string;           // free text only
  picker: {
    open: boolean;
    kind: "mention" | "command" | null;
    query: string;
    activeIndex: number;
    options: TokenOption[];
  };
}
~~~

Rules:
- `tokens` is the only source of chips. Never parse `draft` to reconstruct tokens.
- `draft` never contains a completed token's text. While the user is typing an unfinished trigger (@src), that partial text may live in `draft` until selection.
- `picker.activeIndex` is the only source of the highlight. Do not keep a second `hoveredIndex` that can disagree.
- Adding a token clears the active trigger fragment from `draft` and resets the picker.

## 2. Trigger detection

Open the picker only when a trigger starts a token:
- `@` at index 0 or preceded by whitespace/punctuation, followed by 0-64 non-space characters.
- `/` at index 0 or preceded by whitespace, followed by 0-32 command characters.
- Do not trigger inside an email (name@example.com), URL, or code span.
- Do not trigger while `isComposing` is true (IME input).
- Track the trigger's start offset and remove exactly that fragment on selection.

Pseudo-code:

~~~ts
function detectTrigger(draft: string, caret: number) {
  const before = draft.slice(0, caret);
  const at = before.match(/(^|\s)([@/])([^\s@/]{0,64})$/);
  if (!at) return null;
  return {
    kind: at[2] === "@" ? "mention" : "command",
    start: caret - at[3].length - 1,
    end: caret,
    query: at[3]
  };
}

function removeTrigger(draft: string, trigger: Trigger) {
  return (draft.slice(0, trigger.start) + draft.slice(trigger.end))
    .replace(/[ \t]{2,}/g, " ");
}
~~~

## 3. Selection pipeline

~~~ts
function selectOption(option: TokenOption) {
  if (!trigger) return;
  const duplicate = tokens.find(
    (t) => t.kind === option.kind && t.value === option.value
  );
  if (duplicate) {
    focusChip(duplicate.id);       // do not add the same token twice
    closePicker();
    return;
  }
  tokens = [...tokens, makeToken(option)];
  draft = removeTrigger(draft, trigger);
  closePicker();
  focusComposerAtEnd();
}
~~~

If multi-select is explicitly supported for a kind, allow duplicates but render a count, not two identical chips.

## 4. DOM anatomy

~~~html
<div data-testid="composer-token-area" role="list" aria-label="Selected context">
  <span
    role="listitem"
    tabindex="0"
    data-testid="composer-chip"
    data-chip-kind="mention"
    data-chip-id="tok_1"
    data-chip-value="src/app.ts"
    aria-label="Mention src/app.ts"
  >
    <span data-testid="chip-label">src/app.ts</span>
    <button
      type="button"
      data-testid="chip-remove"
      aria-label="Remove mention src/app.ts"
    >x</button>
  </span>
</div>

<textarea
  data-testid="composer-input"
  aria-label="Message"
  aria-autocomplete="list"
  aria-controls="composer-picker"
  aria-expanded="false"
></textarea>
~~~

Requirements:
- The chip tray is a real list (`role="list"`) with real list items.
- Each chip is focusable and deletable from the keyboard.
- The remove button is visible without hover (hover-only affordances fail touch and keyboard users).
- The remove button is a real `button type="button"`, never a clickable span.
- The textarea remains the only free-text editor; it never receives chip HTML.

## 5. Keyboard matrix

| Context | Key | Expected |
|---|---|---|
| Picker open | ArrowDown / ArrowUp | Move `activeIndex` by one, wrap or clamp per spec; exactly one row active |
| Picker open | Enter / Tab | Select active option; insert chip; remove trigger text; close picker |
| Picker open | Escape | Close picker; keep typed trigger text in draft |
| Picker closed, draft empty, caret at 0 | Backspace | Remove the last chip; keep focus in textarea |
| Chip focused | Backspace / Delete | Remove that chip; move focus to the next chip or the textarea |
| Chip focused | Enter / Space | Activate chip details (if any); never submit the form |
| Remove button focused | Enter / Space | Remove the chip; do not submit; return focus to textarea or next chip |
| Composer | Enter | Send `{ text, tokens }`; Shift+Enter inserts a newline |
| IME composing | Enter | Commit composition; do not send or select |

## 6. Serialization and send

~~~ts
function buildMessage(state: ComposerState) {
  return {
    text: state.draft.trim(),
    tokens: state.tokens.map(({ kind, value, label, meta }) => ({
      kind, value, label, meta
    }))
  };
}
~~~

- Disable send only when `draft.trim() === "" && tokens.length === 0`.
- After a successful send, clear both `draft` and `tokens`. On failure, preserve both and show the error next to the composer.
- Never send a flattened string like `"@src/app.ts hello"` when the runtime expects structured context.

## 7. Duplicate and removal rules

- Selecting the same mention twice focuses the existing chip instead of adding a duplicate (unless the UX spec explicitly allows repeats).
- Removing a chip deletes exactly one token by stable `id`, never by index guessed from the DOM.
- Removing a chip does not modify `draft`.
- If the same label exists for different values (two files named `index.ts`), show the path in the label or tooltip; do not render two indistinguishable chips.

## 8. Picker DOM contract

~~~html
<div id="composer-picker" data-testid="mention-picker" role="listbox">
  <button
    role="option"
    data-testid="mention-option"
    data-option-value="src/app.ts"
    data-active="true"
    aria-selected="true"
  >src/app.ts</button>
  <button
    role="option"
    data-testid="mention-option"
    data-option-value="src/lib.ts"
    data-active="false"
    aria-selected="false"
  >src/lib.ts</button>
</div>
~~~

- Exactly one option has `data-active="true"` and `aria-selected="true"`.
- Hovering may update `activeIndex`, but it must not add a second highlight class.
- Filter by query; show an explicit empty result row instead of a blank box.
- Anchor the picker above the composer on small screens so the on-screen keyboard does not cover it.

## 9. Required testids

| testid | Purpose |
|---|---|
| `composer-token-area` | Chip tray container |
| `composer-chip` | Every token chip (repeatable; identity in data attrs) |
| `chip-label` | Visible chip label |
| `chip-remove` | Per-chip remove button |
| `composer-input` | Free-text textarea |
| `mention-picker` / `command-picker` | Picker listbox |
| `mention-option` / `command-option` | Picker rows |
| `composer-send` | Send button |

## 10. Edge cases

- **Paste containing "@foo"**: do not auto-convert on paste. Leave it as text; the user can select from the picker explicitly.
- **Cursor in the middle**: remove only the trigger fragment; preserve text before and after.
- **Trigger at start**: `start === 0`; removal must not leave a leading space.
- **Trailing space**: after removing the trigger, collapse double spaces but do not trim user text.
- **Unfinished trigger then Escape**: keep the partial text in the draft; do not insert a chip.
- **No results**: keep the picker open with an empty-state row; Enter does nothing and does not submit.
- **IME**: suspend trigger detection and Enter-to-send while composing.
- **Mobile**: chips wrap; remove buttons meet the 44px touch target; picker stays above the keyboard.
- **Screen reader**: announce chip insertion and removal with an `aria-live="polite"` status region.
