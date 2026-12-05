# Slop Audit Procedure

## Severity

- **ERROR** - ships a broken or dishonest surface. Must be fixed before completion.
- **WARN** - suspicious; inspect and either fix or record why it is intentional.
- **INFO** - inventory signal (for example, repeated labels across different scopes).

## What to inventory

For every screen touched, list:
1. Facts shown more than once: model name, provider, connection status, token count, shortcut hints, account name, workspace name, version.
2. Actions available more than once: send, stop, new chat, settings, theme, attach, clear.
3. State indicators rendered in multiple zones: running, error, offline, unsaved, selected.
4. Tabs/panels that render static or stale content.
5. Inputs that accept @ or / but keep completed tokens as text.

## Resolution patterns

### Delete
Canonical home is visible and sufficient. Remove the duplicate markup, styles, and state that fed it. Do not leave a hidden copy that can reappear.

### Move
The control is in the wrong zone. Move the component and delete the old instance in the same commit. Update tests and testids; never keep both for "backwards compatibility" in the UI.

### Merge
Two controls expose related actions. Create one control that owns both actions, with a clear label. Example: a single "Connection" pill that opens details, replacing a status dot plus a separate settings button.

### Different scopes
Only keep both when the scopes genuinely differ. Rename so the difference is visible ("Workspace status" vs "This file"). Identical labels with different scopes are still slop.

## Common slop patterns

| Pattern | Why it is slop | Fix |
|---|---|---|
| Header badge + sidebar footer + toast all say "Connected" | Three sources drift and compete | One status pill in the header; details on click |
| Two model selectors | Users change the wrong one | Move the one selector into the composer footer |
| A "Send" button in the header and composer | Duplicate primary action | Keep the composer send; delete the header copy |
| Right-panel tab changes heading only | Content is stale; tab is fake | Swap the panel content and hide the previous panel |
| Static "Recent files" list | Pretends to be live | Bind to real workspace data or remove it |
| "Coming soon" tab | Dead surface | Hide until wired, or disable with a concrete reason and no fake content |
| Chip implemented as styled text in a textarea | Cannot remove/order/serialize reliably | Token array + DOM chip tray |
| Remove "x" as a span | Not keyboard accessible; may submit the form | Real button with aria-label and type="button" |
| Two active picker rows | Keyboard selection is ambiguous | One activeIndex; derive all highlight state from it |

## Audit command behavior

`scripts/audit-ui-slop.mjs` scans source extensions and reports:
- placeholder copy ("coming soon", "not implemented", "lorem ipsum"),
- empty click handlers and dead links,
- textarea value/binding containing raw `@` or `/` tokens,
- draft/text concatenation that appends raw trigger characters,
- duplicate `data-testid` literals,
- repeated visible labels across files.

It exits non-zero on ERROR findings. WARN findings require a written decision in `UI_INVENTORY.md`.
