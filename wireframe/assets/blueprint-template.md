# Product Blueprint Template

> Copy this file to `docs/design/blueprint.md` and fill every section. Keep
> the Goal visible at the top — every screen and action must trace back to it.
> Delete the hint lines when done.

## 1. Intent & Goal

- **Product / feature**:
- **Target user**:
- **Problem / job to be done**:
- **Goal (one checkable sentence)**:
- **Success criteria**:
  1.
  2.
  3.
- **Non-goals / out of scope**:
- **Assumptions**:

## 2. Screen Map

| # | Screen | Route / trigger | Purpose | Primary action | Entry from | Mobile behavior |
| --- | --- | --- | --- | --- | --- | --- |
| 1 |  |  |  |  |  |  |

Modals / drawers / overlays:

| Overlay | Trigger | Purpose | Confirm / Cancel labels |
| --- | --- | --- | --- |
|  |  |  |  |

## 3. System Model

### Entities

| Entity | Key fields | Rules / validation | Relations | Owner / permission |
| --- | --- | --- | --- | --- |
|  |  |  |  |  |

### Lifecycle

Describe allowed status transitions per entity (e.g. draft -> active ->
archived -> deleted; soft vs hard delete, cascade rules).

## 4. CRUD Matrix

| Entity | Create | Read (list/detail) | Update | Delete | Extra (search/pin/archive) |
| --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |

Each cell: **where in UI** + **who can** (e.g. `Sidebar [+ New] / owner`).
Empty cell = missing design.

## 5. Core Flows

### Flow 1 — happy path

```mermaid
flowchart LR
  A[Entry] --> B[Action] --> C{Outcome}
  C -- ok --> D[Done state]
  C -- error --> E[Error + Retry]
```

### Flow 2 — failure / empty path

```mermaid
flowchart LR
  A[Empty] --> B[CTA] --> C[Success]
```

### State diagram (if needed)

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> sent: submit
  sent --> failed: error
  failed --> sent: retry
```

## 6. Wireframes

For **each** screen: purpose, ASCII desktop sketch, mobile sketch, and the
state grid. Use `assets/chat-reference.md` as a complete example.

### Screen: `<name>`

- **Purpose**:
- **Primary action**:
- **Data shown**:

```text
┌──────────────────────────────────────────────────────────────┐
│ Header                                                       │
├──────────────┬───────────────────────────────┬───────────────┤
│ Sidebar      │ Main content                  │ Inspector     │
│              │                               │               │
├──────────────┴───────────────────────────────┴───────────────┤
│ Sticky action bar / composer                                 │
└──────────────────────────────────────────────────────────────┘
```

Annotations:

1.
2.

States:

```text
EMPTY                    LOADING                  ERROR
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│ short message    │     │ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒  │     │ ⚠ what failed    │
│ [Primary action] │     │ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒  │     │ [Retry]          │
└──────────────────┘     └──────────────────┘     └──────────────────┘
```

Mobile:

```text
┌─────────────────────┐
│ [≡] Title      [⋮]  │
├─────────────────────┤
│ content             │
├─────────────────────┤
│ sticky action       │
└─────────────────────┘
```

## 7. UX / UI Spec

- **Interaction states** (default / hover / active / focus / disabled / loading):
- **Feedback & optimistic updates**:
- **Destructive actions & undo**:
- **Panel toggles (`PanelLeft` / `PanelRight`)**: anchored in fixed header
  slots (left toggle top-left, right toggle top-right); clicking toggles the
  panel only — button/icon never moves, resizes, or swaps side.
- **Keyboard shortcuts**:
- **Accessibility** (focus order, `aria-live`, labels, contrast, targets):
- **Responsive breakpoints**:
- **Visual tokens**:

| Token role | Light | Dark |
| --- | --- | --- |
| background |  |  |
| surface |  |  |
| border |  |  |
| text |  |  |
| muted text |  |  |
| accent |  |  |
| danger |  |  |

- **Spacing / radius / typography scale**:
- **Copy tone**:

## 8. Traceability Matrix

| Goal / success criterion | Screen | Action | Data (CRUD) | State / test |
| --- | --- | --- | --- | --- |
|  |  |  |  |  |

## 9. Review Checklist

- [ ] Every goal traces to a screen and action; no orphan screens
- [ ] Every entity has full CRUD with UI location and permission
- [ ] Every screen has empty / loading / error / success / mobile states
- [ ] Happy and failure flows drawn (Mermaid)
- [ ] Destructive actions confirm / undo
- [ ] Keyboard, focus, aria-live, contrast, touch targets specified
- [ ] Design tokens and responsive behavior specified
- [ ] Open questions listed below

**Verdict**: PASS / PASS WITH NOTES / FAIL — gaps:

## 10. Open Questions

| # | Question | Owner | Blocks what |
| --- | --- | --- | --- |
| 1 |  |  |  |
