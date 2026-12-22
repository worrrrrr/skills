---
name: wireframe
description: Wireframing and system blueprint skill for turning a product idea into screen maps, low-fidelity wireframes, data models, CRUD matrices, user flows, and UX/UI checklists so the team can visualize the product and verify it is on the right track before coding. Use when planning or reviewing UI/screens, designing a chat or AI agent workspace, or checking whether a design covers all CRUD operations, states, and UX details.
---

# Wireframe Skill

A local-first, deterministic workflow for designing a product before building
it: map the screens, model the data, draw low-fidelity wireframes for every
state, and verify the design against the original goal with explicit gates.

The goal is **visual clarity + proof of alignment** — not pretty mockups.

## When to use

- A user has an idea or requirement and needs to see what to build.
- Planning screens/routes for an app, especially a **chat / AI agent workspace**.
- Reviewing whether an existing plan or UI covers CRUD, edge states, UX, and UI.
- Producing a design document that a developer (or agent) can implement from.

## Workflow

Run in order; each phase ends with a check. Show the user the artifact for
that phase before moving on if the request is large.

| Phase | Produce | Gate |
| --- | --- | --- |
| 1. Intent & Goal | Restate the product, target user, jobs, success criteria, non-goals | Every later screen traces to a goal |
| 2. Screen map | Table of screens/routes/modals/panels + navigation | Every goal has a screen/action; no orphan screens |
| 3. System model | Entities, relationships, field rules, permissions | Every entity has owners and lifecycle |
| 4. CRUD matrix | Entities × Create/Read/Update/Delete (+ list/search/archive) | Each cell says screen + who can do it |
| 5. Flows | 1-3 core flows as Mermaid flowcharts/state diagrams | Happy path + failure/empty path both shown |
| 6. Wireframes | Low-fi ASCII wireframe per screen, with states | Empty, loading, error, success, mobile variants |
| 7. UX/UI spec | Interaction rules, copy, keyboard, a11y, responsive, visual tokens | Actions have feedback; destructive actions confirm |
| 8. Verify | Traceability matrix + review checklist + open questions | All checklist items pass or are flagged |

Stop and ask the user when: the primary user/goal is unknown, a flow has
irreversible data loss, or scope conflicts between two goals.

## Phase 1-2: Goal and screen map

Write the goal in one checkable sentence, then list screens with:

```markdown
| Screen | Route / trigger | Purpose | Primary action | Entry from |
| --- | --- | --- | --- | --- |
| Chat list | `/chat` or left sidebar | Find/start conversations | New chat | App open |
| Chat thread | `/chat/[id]` | Read and send messages | Send message | List / New chat |
| Agent detail | `/agent/[id]` | Configure an agent | Save changes | Sidebar / thread header |
```

Include modals, drawers, command palettes, and settings as rows too. A
screen with no inbound path or purpose is an orphan — remove or connect it.

## Phase 3-4: System model and CRUD matrix

List entities with fields, rules, and relations, then build the CRUD matrix.
Every entity needs: Create, Read (list + detail), Update, Delete (soft vs
hard, cascade rules), and Search if the user will look it up.

```markdown
| Entity | Create | Read | Update | Delete | Notes |
| --- | --- | --- | --- | --- | --- |
| Project | New project dialog | Sidebar list + project page | Rename/archive | Confirm; cascade or reassign chats | Owner only |
| Chat | New chat button | Sidebar + `/chat/[id]` | Rename, move, pin | Soft delete + undo toast | Auto-title from first message |
| Message | Composer | Thread pagination | Edit + resend (truncate/branch) | Delete single / from here | Streaming states |
| Agent | Agent create form | Agent list + detail | Edit prompt/model/tools | Archive (not hard delete if chats use it) | Version prompt? |
```

Mark **who** can do each action (owner/member/guest) and **where** in the UI
it lives. If a CRUD operation has no UI entry point, the design is incomplete.

## Phase 5: Flows

Use Mermaid for flows and states. Always draw the failure/empty branches.

```mermaid
flowchart LR
  A[Open app] --> B{Any chats?}
  B -- no --> C[Empty state -> New chat]
  B -- yes --> D[Open recent chat]
  C --> E[Compose message]
  D --> E
  E --> F[Optimistic user message]
  F --> G[Stream assistant reply]
  G --> H{Outcome}
  H -- done --> I[Persist + message actions]
  H -- error --> J[Inline error + Retry]
  H -- stop --> K[Keep partial + mark stopped]
```

For chat, also draw the message lifecycle state diagram (draft -> sending ->
streaming -> complete/stopped/failed -> editing -> deleted).

## Phase 6: Low-fidelity wireframes

Draw in a fenced code block using monospace ASCII boxes. Keep it grayscale
and structural: regions first, then components, then labels. Use realistic
short labels (not lorem ipsum). Annotate numbers below the drawing.

Rules:

- 80-100 columns for desktop; separate narrow sketch (~30 cols) for mobile.
- Mark regions clearly: `Header`, `Sidebar`, `Thread`, `Composer`, `Inspector`.
- Show content hierarchy: title, primary action, secondary actions in `⋮`.
- Show **every state** for the screen: empty, loading/skeleton, error, success,
  and (for chat) streaming/stopped/long thread. A grid of small state boxes
  works well.
- Mark scroll areas (`↕ scroll`), sticky regions, overlays/modals.
- Below the drawing, list annotations: `1 Sidebar collapses to drawer on mobile`,
  `2 Send disabled while empty or streaming`, etc.
- Include keyboard/focus and accessibility notes per screen.

Desktop chat example sketch (full reference in `assets/chat-reference.md`):

```text
┌────────────────────────────────────────────────────────────────────────────┐
│ [◧] Workspace       [Search chats...  Ctrl+K]                 [☾] [Avatar][◨]│
├───────────────────┬────────────────────────────────────────┬───────────────┤
│ PROJECTS          │ Chat: Trip planning      [Rename] [⋮] │ AGENT         │
│  ▸ Work           │ Agent: Planner · Model: llama3        │ Name: Planner │
│  ▸ Personal       ├────────────────────────────────────────┤ Model: llama3 │
│ CHATS      [+ New]│  You · 12:01                           │ Prompt [Edit] │
│  ▸ Trip planning  │  Plan a 3-day trip to Chiang Mai       │ Tools: 3      │
│  ▸ Bug triage     │                                        │               │
│    Today          │  Assistant · 12:01        [Copy] [⋮]  │ [Open agent]  │
│                   │  Day 1: ...▌ (streaming)               │               │
│                   │  [Stop ■]                              │               │
│                   ├────────────────────────────────────────┤               │
│                   │ [ Message...  Shift+Enter newline ]    │               │
│                   │ [+] [Agent ▾] [Model ▾]        [Send ➤]│               │
└───────────────────┴────────────────────────────────────────┴───────────────┘
```

## Phase 7: UX/UI spec

Write concrete rules, not adjectives:

- **States**: every async view defines empty, loading, error, success, and
  partial/streaming states. Show skeleton for loads; keep user input on error.
- **Feedback**: optimistic updates for sends; disable buttons during requests;
  toast for background success/failure; inline errors near the cause.
- **Destructive actions**: confirm dialogs naming the object and consequence;
  prefer soft delete + undo toast where possible.
- **Navigation**: breadcrumb/title shows where you are; back preserves list
  scroll; deep links work for every entity (`/chat/[id]`, `/project/[id]`).
- **Accessibility**: keyboard reachable, visible focus ring, `aria-live` for
  streaming/new messages, labels on icon-only buttons, contrast >= 4.5:1,
  touch targets >= 44px, respect reduced motion.
- **Responsive**: define desktop (>=1280), tablet, mobile (<640) behavior;
  sidebar becomes drawer, composer stays reachable, safe-area padding.
- **Panel toggles (`PanelLeft` / `PanelRight`)**: use Lucide `PanelLeft` for
  the left sidebar/panel and `PanelRight` for the right inspector/panel. The
  toggle button stays anchored in a fixed header slot — clicking it must
  **never change its position**: same corner, same fixed-size box, same icon
  size; only the panel's open/closed visibility changes. Do not move the
  button to the opposite side, do not place it inside the collapsible panel,
  and do not swap it with other header buttons. Use `aria-expanded`/
  `aria-controls`; if using open/close glyph variants, keep them centered in
  the same fixed box. On mobile, the toggle stays pinned top-left/top-right
  while the panel opens as an overlay/drawer.
- **Visual tokens**: define roles in one table (bg, surface, border, text,
  muted, accent, danger, success), spacing scale (4/8), radius, type scale,
  max text measure ~65-75ch, light/dark via CSS variables. Do not rely on
  color alone — pair with icon/text.
- **Copy**: short action labels (verb + object: "Delete chat", "Save agent"),
  confirmation states ("Chat deleted · Undo"), empty-state next action.

## Chat / AI agent workspace: must-haves

For a chat system, cover at least:

- **Entities**: User, Project/Workspace, Agent, Chat, Message, Attachment,
  (optional) Run/ToolCall, Settings.
- **CRUD**: see the full matrix and wireframes in `assets/chat-reference.md`.
  Minimum: create/rename/archive/delete chats, send/edit/regenerate/delete
  messages, create/edit/delete agents, organize into projects, search chats.
- **Layout**: left sidebar (projects, chats, search, new chat), thread with
  header (title, agent/model, actions), message list, sticky composer, optional
  right inspector (agent prompt/model/tools, attachments). Panel toggles use
  `PanelLeft` (top-left) and `PanelRight` (top-right) in fixed slots — clicking
  toggles the panel without moving the icon/button. `assets/chat-reference.md`
  §5.1b shows a headerless variant where side panels collapse to fixed edge
  rails so the toggles keep identical coordinates.
- **Composer**: multiline auto-grow, Enter send / Shift+Enter newline, attach,
  agent/model picker, disabled send, Stop generating while streaming.
- **Message actions**: copy, retry/regenerate, edit user message, delete with
  confirm, timestamps, code-block copy, markdown sanitized.
- **States**: no chats / no messages / suggestions, skeleton loading, infinite
  scroll for history, network error + retry, streaming with Stop, stopped
  partial, offline banner, empty search results.
- **Safety**: render model markdown as sanitized HTML (no raw HTML/scripts),
  cap attachment type/size, confirm delete-all/export, keep data local by
  default, never log secrets.

## Phase 8: Verify alignment ("are we on the right track?")

Build a traceability matrix and fill it before delivery:

```markdown
| Goal / success criterion | Screen | Action | Data (CRUD) | State / test |
| --- | --- | --- | --- | --- |
| Start a new conversation fast | Sidebar + Empty state | [New chat] -> send | Chat.Create, Message.Create | Happy, empty, offline |
| Manage agents | Agent detail | Save/Delete | Agent.Update/Delete | Validation error, confirm |
```

Then run the review checklist:

- [ ] Every goal has at least one screen/action; no orphan screens
- [ ] Every entity has complete CRUD cells with UI location + permission
- [ ] Every screen has empty, loading, error, success, and mobile states
- [ ] Happy path and failure path exist as flows
- [ ] Destructive actions confirm and/or offer undo
- [ ] Keyboard, focus, screen reader, contrast, touch target notes exist
- [ ] `PanelLeft` / `PanelRight` toggles stay in the same position when clicked
- [ ] Visual tokens and responsive breakpoints defined
- [ ] Open questions / assumptions listed explicitly

Report as **PASS** / **PASS WITH NOTES** / **FAIL (missing items)** with the
specific gaps. Never claim a screen is designed if its states are missing.

## Deliverables layout

When writing artifacts for a project, prefer:

```text
docs/design/
  blueprint.md          # filled assets/blueprint-template.md
  wireframes/<screen>.md
  flows.md
  chat-reference.md     # if applicable, copy/adapt assets/chat-reference.md
```

Keep the source goal visible at the top of `blueprint.md` so every review can
check alignment against it. Local-first: plain Markdown + Mermaid, no external
tools or network required.

## Files

- `assets/blueprint-template.md` — fill-in template for phases 1-8.
- `assets/chat-reference.md` — worked example / reference: chat CRUD matrix,
  desktop (with header + headerless §5.1b) + mobile ASCII wireframes, states,
  flows, UX/UI rules, and §5.6 PanelLeft/PanelRight responsibilities,
  anatomy, states, and CRUD mapping.
- `assets/wireframe-kit.md` — ASCII symbol/component kit, Lucide icon naming,
  fixed `PanelLeft`/`PanelRight` toggle pattern + Svelte snippet.
- `assets/chat-wireframe.html` — self-contained interactive wireframe (open
  locally) for with-header and headerless layouts; clicking panel toggles
  updates a coordinate probe proving the buttons do not move.
- `assets/chat-reference.md` §5.5 — mandatory `PanelLeft`/`PanelRight`
  fixed-slot rule.
