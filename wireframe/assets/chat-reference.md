# Chat / AI Agent Workspace Reference

เอกสารอ้างอิงสำหรับออกแบบระบบแชท (รวม AI agent workspace) — มีทั้ง data model,
CRUD matrix, screen map, flow, ASCII wireframe (desktop/mobile/states) และกฎ
UX/UI ที่ตรวจสอบได้ ใช้เป็นแบบอย่างหรือคัดลอกไปปรับใน `docs/design/` ได้เลย

---

## 1. Entities (โมเดลข้อมูลขั้นต่ำ)

| Entity | Fields หลัก | Rules / Lifecycle |
| --- | --- | --- |
| User | id, name, avatar, settings | local user ได้; ถ้ามีหลายคนเพิ่ม role/workspace |
| Project | id, name, description, color, pinned, archived_at | ลบ = soft delete หรือ cascade chats (ต้องยืนยัน) |
| Agent | id, name, system_prompt, model, temperature, tools[], project_id? | archive แทน hard delete ถ้ามี chat อ้างอิง; validate prompt ไม่ว่าง |
| Chat | id, project_id?, agent_id, title, pinned, archived_at, created_at, updated_at | title ตั้งอัตโนมัติจากข้อความแรก; แก้ชื่อ/pin/ย้าย project ได้ |
| Message | id, chat_id, role (user/assistant/system), content, status, parent_id?, created_at, updated_at, tokens? | status: sending/streaming/complete/stopped/failed; แก้ได้เฉพาะ user |
| Attachment | id, message_id?, name, mime, size, url/path | จำกัดชนิด/ขนาด; ลบพร้อมข้อความ |
| Run/ToolCall (optional) | id, message_id, tool_name, args, result, status | แสดงเป็น block ในข้อความ assistant |
| Settings | theme, default_agent_id, default_model, data_path | export/import/reset ต้องยืนยัน |

ความสัมพันธ์: `Project 1—* Chat`, `Agent 1—* Chat`, `Chat 1—* Message`,
`Message 1—* Attachment`.

---

## 2. CRUD Matrix

ทุกช่องต้องมี **ตำแหน่งใน UI** และ **สิทธิ์** ถ้าช่องไหนว่าง = ยังออกแบบไม่ครบ

| Entity | Create | Read | Update | Delete |
| --- | --- | --- | --- | --- |
| Project | `[+ New project]` ใน sidebar (dialog) | sidebar list + project page `/project/[id]` | rename / description / color (project menu `⋮`) | confirm dialog; เลือก cascade chats หรือย้าย chats ไป default |
| Agent | `[+ New agent]` (page `/agent` หรือ sidebar) | agent list `/agent` + detail `/agent/[id]` | name, prompt, model, tools (detail form, `[Save]`) | archive/delete (confirm; block หรือเตือนถ้ามี chat ใช้) |
| Chat | `[+ New chat]` (sidebar, `Ctrl/Cmd+N`) | sidebar list (group Today/Yesterday/older) + `/chat/[id]` | rename inline (`[Rename]`), pin, move project, auto-title | soft delete + `Undo` toast; permanent delete ใน confirm; ลบจาก project ได้ |
| Message | composer (user) / stream (assistant) | thread; paginate `Load older` | edit user message + resend (truncate หลังจุดแก้ หรือ branch), regenerate assistant | delete single / `Delete from here` (confirm) |
| Attachment | `[+]` / drag-drop / paste ใน composer | preview ใน/composer และ bubble | rename (optional) | `×` ก่อนส่ง; ลบพร้อม message |
| Settings | — | `/settings` | theme, default agent/model | reset/export ต้องยืนยัน |

Permissions (ถ้ามีผู้ใช้หลายคน): owner > member > viewer; viewer อ่าน chat/agent
ได้แต่สร้าง/แก้/ลบไม่ได้ — ปุ่มถูก disable + tooltip บอกเหตุผล

---

## 3. Screen Map

| # | Screen | Route / trigger | Purpose | Primary action |
| --- | --- | --- | --- | --- |
| 1 | Chat workspace | `/chat`, `/chat/[id]` | อ่าน/ส่งข้อความ + จัดการ chats | Send message |
| 2 | Empty state | `/chat` เมื่อไม่มี chat | เริ่มแชทแรก | New chat / suggestion |
| 3 | Project list/detail | `/project`, `/project/[id]` | จัดกลุ่ม chats | Open chat / New chat |
| 4 | Agent list/detail | `/agent`, `/agent/[id]` | ตั้งค่า agent (prompt/model/tools) | Save / New agent |
| 5 | Search overlay | `Ctrl/Cmd+K` | ค้นหา chat/message | Open result |
| 6 | Settings | `/settings` | theme, default model, data | Save |
| 7 | Modals | rename / delete / new project | ยืนยันหรือกรอกข้อมูลสั้น ๆ | Confirm / Cancel |

ทุก route ต้อง deep-link ได้ และ refresh แล้วยังอยู่หน้าเดิม

---

## 4. Flows

### 4.1 เปิดแอป -> ส่งข้อความ

```mermaid
flowchart LR
  A[Open app] --> B{Has chats?}
  B -- no --> C[Empty state: Start new chat]
  B -- yes --> D[Open most recent chat]
  C --> E[New chat]
  D --> F[Type in composer]
  E --> F
  F --> G[Send: optimistic user bubble]
  G --> H[Stream assistant reply]
  H --> I{Outcome}
  I -- done --> J[Persist + actions Copy/Regenerate/Delete]
  I -- error --> K[Inline error + Retry / Keep input]
  I -- stop --> L[Keep partial + mark Stopped]
```

### 4.2 Message lifecycle

```mermaid
stateDiagram-v2
  [*] --> draft
  draft --> sending: submit
  sending --> streaming: accepted
  sending --> failed: network error
  streaming --> complete: done
  streaming --> stopped: user Stop
  streaming --> failed: stream error
  failed --> sending: Retry
  complete --> editing: user edits message
  editing --> sending: resend (truncate after edit)
  complete --> deleted: Delete
  stopped --> deleted: Delete
```

### 4.3 ลบ chat

```mermaid
flowchart LR
  A[Chat menu ⋮] --> B[Delete chat]
  B --> C{Confirm dialog\nDelete 'Trip planning'?}
  C -- Cancel --> D[Close, no change]
  C -- Delete --> E[Soft delete + toast 'Deleted · Undo']
  E --> F{Undo within 5s?}
  F -- yes --> G[Restore chat + messages]
  F -- no --> H[Remove from list, navigate next chat/empty]
```

---

## 5. Wireframes

### 5.1 Desktop — chat workspace (1280px+)

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ [◧] Agent Workspace      [Search chats...  Ctrl+K]          [☀/☾] [Avatar][◨]│
├────────────────────┬────────────────────────────────────┬────────────────────┤
│ PROJECTS           │ Chat: Trip planning      [Rename][⋮]│ AGENT  Planner [✎] │
│  ▸ Work            │ Agent: Planner · Model: llama3      │ Model: llama3      │
│  ▸ Personal        ├────────────────────────────────────┤ Prompt  [Edit]     │
│                    │ ↕ messages (scroll)                 │  You are a planner │
│ CHATS        [+ New]│  ┌──────────────────────────────┐  │ Tools: 3           │
│  ▸ Trip planning   │  │ You · 12:01                  │  │ □ web  □ calc      │
│    Today           │  │ Plan a 3-day trip to Chiang  │  │                    │
│  ▸ Bug triage      │  │ Mai                          │  │ [Open agent]       │
│    Yesterday       │  └──────────────────────────────┘  │                    │
│  ▸ Weekly notes    │  ┌──────────────────────────────┐  │ ATTACHMENTS        │
│    Yesterday       │  │ Assistant · 12:01  [Copy][⋮] │  │ [file.pdf ×]       │
│                    │  │ Day 1: ...▌ (streaming)      │  │                    │
│  [Load more]       │  │ [Stop ■]                     │  │                    │
│                    │  └──────────────────────────────┘  │                    │
│                    ├────────────────────────────────────┤                    │
│                    │ ┌────────────────────────────────┐ │                    │
│                    │ │ Message... (Shift+Enter = newline)│                    │
│                    │ │ [+] [Agent ▾] [Model ▾] [Send ➤]│ │                    │
│                    │ └────────────────────────────────┘ │                    │
└────────────────────┴────────────────────────────────────┴────────────────────┘
```

Annotations:

1. Sidebar: Projects (collapsible) + Chats (grouped by date), `[+ New]` อยู่ติดหัวข้อ
2. Header ของ thread: ชื่อ chat (คลิกเพื่อ rename), agent/model ที่ใช้, `⋮` รวม Pin/Move/Delete
3. Message bubble: role + เวลา; hover/focus เผย `[Copy] [⋮]`; assistant มี `Regenerate`
4. Composer sticky: auto-grow, Enter=send, Shift+Enter=newline; ระหว่าง stream เปลี่ยน `[Send]` เป็น `[Stop ■]`
5. Inspector (ขวา) เปิด/ปิดได้; จอแคบยุบเป็น drawer/ซ่อน; แก้ agent แล้ว `[Save]`
6. `◧` = Lucide `PanelLeft` (ปุ่มเปิด/ปิด sidebar ซ้าย), `◨` = Lucide `PanelRight`
   (ปุ่มเปิด/ปิด inspector ขวา) — ทั้งคู่ยึดตำแหน่งเดิมใน header เสมอ กดแล้วปุ่ม
   และไอคอน**ห้ามขยับ/ย้ายที่** ดูกฎที่ 5.5

### 5.1b Desktop — headerless variant (ไม่มี global top bar)

ไม่มีแถบ header พาดเต็มความกว้าง — แต่ละคอลัมน์เริ่มจากขอบบนสุดและถือ
control ของตัวเอง:

- **Sidebar ซ้าย**: `[◧] PanelLeft` อยู่ซ้ายสุดบน, workspace name, `[+ New chat]`,
  search; theme `[☾]` + avatar ย้ายไปมุมล่างซ้าย (footer)
- **Thread กลาง**: แถวชื่อ chat + `[Rename] [⋮]` เป็น local row ของ thread
  (ไม่ใช่ header ระดับแอป), agent/model line, messages, composer
- **Inspector ขวา**: `AGENT Planner`, `[◨] PanelRight` อยู่ขวาสุดบน,
  prompt/model/tools/attachments

กฎตำแหน่งปุ่มเมื่อไม่มี header: ให้ sidebar และ inspector ยุบเหลือ **icon rail**
(width คงที่ ~48px จริง / 5 ตัวอักษรใน ASCII) ชิดขอบจอซ้าย/ขวาเสมอ ปุ่ม
`[◧]` อยู่คอลัมน์ 2-4 และ `[◨]` อยู่คอลัมน์ 76-78 **เท่ากันทั้งตอนขยายและยุบ**
กดแล้วปุ่มไม่ขยับแม้แต่คอลัมน์เดียว:

```text
┌─────────────────────┬────────────────────────────────────┬───────────────────┐
│ [◧] Agent Workspace │ Chat: Trip planning    [Rename] [⋮]│ AGENT Planner  [◨]│
│ [+ New chat]        │ Agent: Planner · Model: llama3     │ Model: llama3     │
│ [Search chats...]   │                                    │ Prompt  [Edit]    │
│ PROJECTS            │  ┌───────────────────────────────┐ │  You are a planner│
│  ▸ Work             │  │ You · 12:01                   │ │ Tools: 3          │
│  ▸ Personal         │  │ Plan a 3-day trip to Chiang   │ │ □ web  □ calc     │
│ CHATS               │  │ Mai                           │ │                   │
│  ▸ Trip planning    │  └───────────────────────────────┘ │ [Open agent]      │
│    Today            │  ┌───────────────────────────────┐ │                   │
│  ▸ Bug triage       │  │ Assistant · 12:01 [Copy] [⋮]  │ │ ATTACHMENTS       │
│    Yesterday        │  │ Day 1: ...▌ (streaming)       │ │ [file.pdf ×]      │
│  ▸ Weekly notes     │  │ [Stop ■]                      │ │                   │
│    Yesterday        │  └───────────────────────────────┘ │                   │
│  [Load more]        │                                    │                   │
│                     │  ┌───────────────────────────────┐ │                   │
│                     │  │ Message... (Shift+Enter)      │ │                   │
│                     │  │ [+] [Agent ▾] [Model ▾] [Send]│ │                   │
│                     │  └───────────────────────────────┘ │                   │
│ [☾] [Avatar]        │                                    │                   │
└─────────────────────┴────────────────────────────────────┴───────────────────┘
```

สถานะยุบทั้งสองด้าน — rail 5 คอลัมน์อยู่ติดขอบทั้งสองฝั่ง ปุ่มไม่ขยับ:

```text
┌─────┬──────────────────────────────────────────────────────────────────┬─────┐
│ [◧] │ Chat: Trip planning    [Rename] [⋮]                              │  [◨]│
│     │ Agent: Planner · Model: llama3                                   │     │
│     │  ┌────────────────────────────────────────────────────────────┐  │     │
│     │  │ You · 12:01                                                │  │     │
│     │  │ Plan a 3-day trip to Chiang Mai                            │  │     │
│     │  │ ...                                                        │  │     │
│     │  └────────────────────────────────────────────────────────────┘  │     │
│     │  ────────────────────────────────────────────────────────────    │     │
│     │  Composer spans full width: [Message...]  [Send]                 │     │
└─────┴──────────────────────────────────────────────────────────────────┴─────┘
```

หมายเหตุ: ถ้าไม่ต้องการ rail เลย ให้ใช้ปุ่ม `PanelLeft` / `PanelRight` แบบ
`position: fixed` ที่มุมบนซ้าย/ขวาของ viewport แทน (ไม่ผูกกับ panel ใด ๆ)
แต่ต้อง reserve padding ด้านบนของ panel ไม่ให้ทับข้อความ

### 5.2 State grid (ทุกหน้าจอต้องมี)

```text
EMPTY (no chats)            EMPTY (no messages)          LOADING
┌────────────────────┐      ┌────────────────────┐       ┌────────────────────┐
│   No chats yet     │      │  What can I help    │       │ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒  │
│  [Start new chat]  │      │  with today?        │       │ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒  │
│  or pick an agent  │      │  [Suggestion 1]     │       │ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒  │
│                    │      │  [Suggestion 2]     │       │ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒  │
└────────────────────┘      └────────────────────┘       └────────────────────┘

ERROR (load failed)         ERROR (send failed)          STREAMING
┌────────────────────┐      ┌────────────────────┐       ┌────────────────────┐
│ ⚠ Couldn't load    │      │ ┌────────────────┐ │       │ Assistant · 12:01  │
│   conversations    │      │ │ Your message ⚠ │ │       │ Day 1: ...▌        │
│ [Retry]            │      │ │ [Retry] [Edit] │ │       │ [Stop ■]           │
│                    │      │ └────────────────┘ │       │                    │
└────────────────────┘      └────────────────────┘       └────────────────────┘

SEARCH: no results          DELETE confirm               OFFLINE banner
┌────────────────────┐      ┌────────────────────┐       ┌────────────────────┐
│ No matches for     │      │ Delete this chat?  │       │ ⚠ Offline. Messages│
│ "xyz"              │      │ Its messages will  │       │   will send when   │
│ Try another term   │      │ be removed.        │       │   back online.     │
│                    │      │ [Cancel] [Delete]  │       │                    │
└────────────────────┘      └────────────────────┘       └────────────────────┘
```

### 5.3 Mobile (<640px)

```text
CHAT LIST (drawer)               THREAD                      KEYBOARD OPEN
┌─────────────────────┐          ┌─────────────────────┐     ┌─────────────────────┐
│ [◧] Chats  [+ New]  │          │ [←] Trip planning ⋮ │     │ [←] Trip planning ⋮ │
├─────────────────────┤          ├─────────────────────┤     ├─────────────────────┤
│ Projects ▾          │          │  You · 12:01        │     │  Assistant · 12:01  │
│  Work               │          │  Plan a 3-day trip  │     │  Day 1: ...▌        │
│ Chats               │          │                     │     ├─────────────────────┤
│  Trip planning      │          │  Assistant · 12:01  │     │ [Message...]        │
│  Bug triage         │          │  Day 1: ...         │     │ [+] [Send]          │
│                     │          │                     │     │ (sticky above kb)   │
├─────────────────────┤          ├─────────────────────┤     └─────────────────────┘
│ [Search...]         │          │ [Message...]   [➤]  │
└─────────────────────┘          └─────────────────────┘
```

Mobile rules: sidebar = slide-over drawer + backdrop, thread = full width,
composer sticky อยู่เหนือ safe-area/keyboard, touch target >= 44px, inspector
ซ่อน (เข้าจาก `⋮`), ไม่มี hover-only action (ใช้ `⋮` เมนูแทน) — ปุ่ม `[◧]`
`PanelLeft` ยังคงอยู่มุมซ้ายบนตำแหน่งเดิมเสมอ ไม่ขยับตาม drawer

### 5.4 Modal: Agent settings (`/agent/[id]`)

```text
┌──────────────────────────────────────────────┐
│ Edit agent                              [×]  │
├──────────────────────────────────────────────┤
│ Name      [ Planner                        ] │
│ Model     [ llama3                      ▾ ] │
│ Prompt    ┌────────────────────────────────┐ │
│           │ You are a helpful planner...   │ │
│           │                                │ │
│           └────────────────────────────────┘ │
│ Tools     [x] web  [ ] calculator  [ ] code  │
│                                              │
│ [Delete agent]                [Cancel][Save] │
└──────────────────────────────────────────────┘
```

Validation: name ว่าง -> inline error ใต้ช่อง + `[Save]` disable; unsaved
changes เมื่อปิด modal -> confirm "Discard changes?"

### 5.5 Panel toggle — `PanelLeft` / `PanelRight` (ต้องอยู่ตำแหน่งเดิมเสมอ)

ใช้ปุ่ม icon Lucide สำหรับเปิด/ปิด panel:

| ปุ่ม | Icon (lucide) | ตำแหน่ง |
| --- | --- | --- |
| เปิด/ปิด sidebar ซ้าย | `PanelLeft` (`@lucide/svelte/icons/panel-left`) | มุมซ้ายบนของ top bar — fixed slot |
| เปิด/ปิด inspector ขวา | `PanelRight` (`@lucide/svelte/icons/panel-right`) | ขวาสุดของ top bar (ต่อจาก theme/avatar) — fixed slot |

กฎบังคับ:

- **ตำแหน่งปุ่มต้องไม่เปลี่ยนเมื่อกด** — ปุ่มต้องอยู่นอก panel ที่ยุบ/ขยาย
  (อยู่ใน persistent top bar หรือ overlay ที่ anchor ตายตัว) ไม่ใช่ลูกของ sidebar
  ดังนั้นพิกัด (x, y) ของปุ่มเหมือนเดิมทุก state ทั้งก่อนและหลังคลิก
- วางใน **fixed-size slot** (เช่น 36×36px หรือ 40×40px) ที่มุมเดิมตลอด: ซ้าย
  อยู่ซ้ายสุด ขวาอยู่ขวาสุด — ห้ามย้ายไปอีกฝั่ง ห้ามสลับตำแหน่งกับปุ่มอื่น
  (search/theme/avatar) และห้ามเกิด layout shift ของ header
- คลิกแล้วเปลี่ยนแค่ **การแสดงผลของ panel** (open/closed) ไอคอน/ปุ่มยังอยู่ที่เดิม
  ขนาดเท่าเดิม; ถ้าใช้ variant `PanelLeftOpen`/`PanelLeftClose` หรือ
  `PanelRightOpen`/`PanelRightClose` ให้อยู่ในกรอบปุ่มขนาดเดียวกัน จัดกึ่งกลางเท่าเดิม
  และห้ามทำให้ปุ่มกว้าง/แคบลง
- ห้ามใช้ `PanelLeft` กลายเป็นปุ่มปิด sidebar แล้วย้ายไปอยู่ขวา/ซ้ายคนละมุม;
  ห้ามซ่อนปุ่มตอน panel ปิด (ต้องกดเปิดกลับได้ที่ตำแหน่งเดิม)
- Accessibility: `button` จริง, `aria-label`/`title` เช่น "Toggle left sidebar",
  `aria-controls` ชี้ panel, `aria-expanded="true|false"`, `aria-pressed` ถ้าเป็น
  toggle, focus-visible ring ชัด, ขนาดอย่างน้อย 44px บน touch (visual icon 20px)
- มือถือ/แท็บเล็ต: ปุ่ม `PanelLeft` อยู่มุมซ้ายบนของ header เสมอ (pinned นอก
  drawer); panel เปิดเป็น slide-over แต่ปุ่มไม่ขยับตาม panel; ปุ่ม `PanelRight`
  ถ้ามี ให้อยู่ตำแหน่งเดิมมุมขวาบนหรือใน header ของ thread
- ตัวอย่างโครงสร้าง: ใส่ปุ่มไว้ใน `<header class="grid grid-cols-[auto_1fr_auto] ...">
  <button aria-label="Toggle left sidebar" aria-expanded={leftOpen}><PanelLeft
  size={20} /></button> ... <button aria-label="Toggle right panel"
  aria-expanded={rightOpen}><PanelRight size={20} /></button></header>` โดยใช้
  `size` คงที่ทั้งสอง state (เช่น 20) และไม่เปลี่ยน class/width ตาม state

### 5.6 PanelLeft / PanelRight — หน้าที่และองค์ประกอบ

สรุปบทบาทของสอง panel ก่อนลงรายละเอียด:

| | PanelLeft | PanelRight |
| --- | --- | --- |
| บทบาท | **Navigation & workspace hub** — "มีอะไรบ้าง / ไปไหนต่อ" | **Context & agent inspector** — "แชทนี้ใช้ agent/context อะไรอยู่" |
| ตำแหน่งปุ่ม | ซ้ายสุดบน (fixed) | ขวาสุดบน (fixed) |
| ค่าเริ่มต้น | เปิดบน desktop; บน mobile เป็น drawer | เปิดบน desktop กว้าง >= 1280px; ปิดบน tablet/mobile |
| ความกว้าง | 260–280px / rail ~48px | 280–320px / rail ~48px |
| CRUD หลัก | Chat.Create/Read/Update/Delete, Project.Create/Update/Delete, Agent.Read, Search | Agent.Read/Update, Attachment.Create/Read/Delete, Chat.Read/Update |
| ไม่ควรมี | ปุ่ม `PanelRight` toggle | ปุ่ม `PanelLeft` toggle, chat/project list, global search |

#### PanelLeft — Navigation & Workspace Hub

**หน้าที่ (Responsibilities)**

1. **เปิด/ปิด panel** — ปุ่ม `PanelLeft` ที่ซ้ายสุดบน ยึดตำแหน่งเดิม (Δ0,0)
   จำสถานะเปิด/ปิดไว้ (localStorage) และคืนสถานะเดิมเมื่อกลับมา
2. **ระบุ/สลับ workspace** — แสดงชื่อ workspace + เมนู `▾` (ถ้ามีหลาย
   workspace: switch, workspace settings)
3. **เริ่มแชทใหม่** — ปุ่มหลัก `[+ New chat]` (`Ctrl/Cmd+N`): สร้าง `Chat`
   ใหม่แล้วโฟกัส composer; ใช้ agent ที่เลือกอยู่/default agent
4. **ค้นหา** — ช่อง/ปุ่ม search (`Ctrl/Cmd+K`) ค้นชื่อ chat และเนื้อความ;
   มี recent, loading, no-results, ปุ่ม clear, นำทางด้วยคีย์บอร์ด
5. **จัดการ Projects** — list แบบ collapsible, `[+ New project]`, active
   filter (แสดงเฉพาะ chat ใน project), rename/color/delete (confirm; เลือก
   ย้าย chat หรือ cascade)
6. **รายการ Chats** — group ตาม Today / Yesterday / Previous 7 days / Older
   หรือตาม project; **pinned** อยู่บนสุด; แต่ละ row:
   - title (truncate + tooltip), indicator (streaming dot / unread / pinned)
   - hover/focus `[⋮]`: Rename, Pin/Unpin, Move to project, Delete
   - active row แสดงชัดด้วยสี + `aria-current="page"` (ไม่ใช้สีอย่างเดียว)
   - โหลดต่อด้วย `[Load more]` / infinite scroll; รักษา scroll position
7. **ทางลัด Agents** — list agents + `[+ New agent]` (ไป `/agent/[id]`);
   คลิกเพื่อเปิด agent หรือกำหนด agent ให้แชทใหม่
8. **Utilities ส่วนท้าย** — theme toggle (`Sun`/`Moon` ตามธีมจริง), avatar
   menu (Settings, Keyboard shortcuts, Export/Import data, About), badge
   `Local · Ollama` / สถานะ local
9. **สถานะยุบ (rail ~48px)** — ปุ่ม `[◧]` อยู่ตำแหน่งเดิม + quick icons
   (`New chat`, `Search`, `Agents`) พร้อม tooltip/`aria-label`; ไม่แสดง list
10. **มือถือ** — slide-over drawer + backdrop, `Esc`/backdrop ปิด, focus trap,
    เลือก chat แล้วปิด drawer, ปุ่ม `[◧]` pinned นอก drawer

**องค์ประกอบ (บนลงล่าง)**

| ส่วน | องค์ประกอบ | รายละเอียด / Action |
| --- | --- | --- |
| Top (sticky) | Toggle `[◧] PanelLeft` | ซ้ายสุดบน, fixed slot, `aria-expanded`, `aria-controls` |
| | Workspace name + `▾` | workspace switcher / settings |
| | `[+ New chat]` | `Chat.Create` → เปิด chat ใหม่ + โฟกัส composer |
| | `[Search chats... Ctrl+K]` | เปิด search overlay/กรอง list |
| Body (scroll) | PROJECTS + `[+]` | `Project.Create/Update/Delete`; filter chats |
| | PINNED | chat ที่ pin ไว้ |
| | CHATS (group by date) | `Chat.Read`; row menu `[⋮]` ทำ rename/pin/move/delete; `[Load more]` |
| | AGENTS + `[+ New agent]` | `Agent.Read`; ลิงก์ไปหน้า agent |
| Footer (sticky) | Theme (`Sun`/`Moon`), Avatar menu | Settings, shortcuts, export/import, about |
| Collapsed rail | `[◧]` + quick icons | tooltip ทุกปุ่ม; list ถูกซ่อน |
| Mobile drawer | backdrop + close | `Esc`, focus trap, ปิดหลังเลือก chat |

**States ที่ต้องมี**: empty (ยังไม่มี chat → ข้อความ + `[Start new chat]` +
ลิงก์ agents), loading (skeleton 5–6 rows), error โหลดรายการ chat (inline +
`[Retry]`), search no results, offline/local badge, active chat, streaming
indicator, read-only/disabled (ไม่มีสิทธิ์สร้าง/ลบ), long list, กำลัง rename
(inline input + validation ชื่อว่าง/ยาวเกิน).

**CRUD mapping**

| Operation | จุดใน PanelLeft | พฤติกรรม |
| --- | --- | --- |
| Chat.Create | `[+ New chat]` / `Ctrl/Cmd+N` | สร้าง chat ใหม่ (title "New chat") + โฟกัส composer |
| Chat.Read (list) | รายการ CHATS / PINNED | group ตามวันที่; active highlight; `aria-current` |
| Chat.Update | row `[⋮]` → Rename / Pin / Move | rename inline validate; pin ย้ายขึ้นบน; move เลือก project |
| Chat.Delete | row `[⋮]` → Delete | confirm ระบุชื่อ + soft delete + `Undo` toast |
| Project.Create/Update/Delete | PROJECTS header + row menu | confirm ก่อนลบ; จัดการ chat ใน project |
| Agent.Read / Create | AGENTS section | เปิด `/agent/[id]` หรือ `[+ New agent]` |
| Search.Read | search field / `Ctrl+K` | ค้น title + message; แสดง snippet |

**Keyboard & accessibility**: `Ctrl/Cmd+K` search, `Ctrl/Cmd+N` new chat,
`Ctrl/Cmd+B` toggle sidebar; ลูกศรขึ้น/ลงเลือก row, `Enter` เปิด, `F2` หรือ
menu rename; icon-only ทุกปุ่มมี `aria-label` + tooltip; `<nav>` landmark;
focus ring ชัด; คืน focus ไปที่ปุ่ม/row ถัดไปหลังลบ; touch target >= 44px

#### PanelRight — Context & Agent Inspector

**หน้าที่ (Responsibilities)**

1. **เปิด/ปิด panel** — ปุ่ม `PanelRight` ขวาสุดบน ยึดตำแหน่งเดิม (Δ0,0)
   จำสถานะ; ปิดได้แต่ต้องเปิดกลับได้ที่เดิม
2. **แสดง agent ของแชทปัจจุบัน** — ชื่อ, model, prompt (preview), tools,
   สถานะ (saved/unsaved), ปุ่ม `[Open agent]` / `[Edit]`
3. **Quick edit ค่า agent** (ตามสิทธิ์) — แก้ model, prompt, tools แล้ว
   `[Save]`/`[Cancel]`; มี dirty indicator; validate (prompt ว่าง, ชื่อซ้ำ ฯลฯ);
   ถ้าปิด/เปลี่ยน chat ระหว่าง dirty → confirm "Discard changes?"; ข้อความแจ้ง
   ว่า "มีผลกับข้อความถัดไป"; ป้องกันการแก้แล้วหายเงียบ ๆ
4. **Chat context** — title (แก้ได้), project (move), agent, model, จำนวน
   ข้อความ, token/usage โดยประมาณ (ถ้ามี), created/updated
5. **Attachments** — list ไฟล์ (ชื่อ, ขนาด, ชนิด), เพิ่ม (`[+]`/drag-drop),
   preview/download, ลบ `×`; upload progress, error, validation ชนิด/ขนาด/จำนวน
   และแสดง limit ชัดเจน
6. **Tools & permissions** — toggle/checkbox ต่อ tool (web, calc, code),
   ป้ายความเสี่ยง/ขอบเขต (`network`, `read`, `write`, `run`), badge
   `Needs approval` ถ้ามี, disabled + tooltip ถ้าไม่มีสิทธิ์
7. **Optional tabs (อนาคต)** — `Overview | Artifacts | Activity`: รายการ
   artifact (preview/open/copy), tool calls/run history; ถ้าไม่ทำ ให้ซ่อน tab
8. **Empty / read-only** — ยังไม่เลือก chat ("Select a chat to inspect"),
   agent ถูก archive/ลบ, viewer อ่านอย่างเดียว (ปุ่มแก้ disabled + tooltip)
9. **สถานะยุบ (rail ~48px)** — ปุ่ม `[◨]` อยู่ตำแหน่งเดิม (ขวาสุดบน);
   อาจมี badge dot แจ้ง unsaved/error; ในแบบมี header ยุบเป็น 0 ได้แต่ปุ่มอยู่ใน
   top bar
10. **มือถือ** — slide-over drawer จากขวา + backdrop, focus trap, `Esc` ปิด,
    ปุ่ม `[◨]` ยังคง pinned ตำแหน่งเดิม

**องค์ประกอบ (บนลงล่าง)**

| ส่วน | องค์ประกอบ | รายละเอียด / Action |
| --- | --- | --- |
| Header (sticky) | Title "AGENT Planner", status `Saved`/`Unsaved`, `[Edit]` หรือ `[Save] [Cancel]`, toggle `[◨]` (ขวาสุด) | toggle fixed; action หลักชัดเจน |
| Body (scroll) | Agent: Model `[llama3 ▾]`, Prompt preview/textarea, Tools checkboxes | `Agent.Read/Update`; dirty + validation |
| | `[Open agent]` | ลิงก์ไป `/agent/[id]` |
| | Chat: Title, Project, Agent, Messages, Tokens/usage, Updated | `Chat.Read/Update` (title/project) |
| | Attachments: list + `[+]` + `×`, limits | `Attachment.Create/Read/Delete` |
| | (Optional) Artifacts / Activity tabs | อ่าน/เปิด artifact, ดู tool history |
| Footer (ถ้ามี) | `[Export chat]` / `[Delete chat]` | destructive ต้อง confirm + undo (หรือย้ายไป thread menu ที่เดียว) |

**States ที่ต้องมี**: no chat selected (empty), loading skeleton, error +
`[Retry]`, dirty/unsaved, saving (ปุ่ม disabled + spinner), saved toast/inline
"Saved", validation error ใต้ช่อง, upload progress/error, read-only,
agent archived, offline

**CRUD mapping**

| Operation | จุดใน PanelRight | พฤติกรรม |
| --- | --- | --- |
| Agent.Read | header + sections | แสดง agent ของ chat ปัจจุบัน; เปลี่ยน chat แล้วอัปเดต |
| Agent.Update | Model/Prompt/Tools + `[Save]` | dirty indicator; save แล้ว toast; มีผลกับข้อความถัดไป |
| Chat.Read/Update | Chat section | แก้ title / move project |
| Attachment.Create | `[+]` / drag-drop | upload + progress; validate ชนิด/ขนาด |
| Attachment.Read | list ใน section | preview/download |
| Attachment.Delete | `×` ในรายการ | ลบทันที/ยืนยันตามความเหมาะสม + toast |
| Artifact.Read (optional) | tab Artifacts | preview/open/copy |

**Keyboard & accessibility**: ปุ่ม `[◨]` มี `aria-label="Toggle right panel"`,
`aria-expanded`, `aria-controls`; ฟอร์มมี `<label>` ผูกทุกช่อง; section มี
heading ชัด; `Esc` ปิด mobile drawer; `Ctrl/Cmd+Enter` = Save (ถ้ามี); หลัง save
aria-live ประกาศ "Saved"; unsaved guard ก่อนออก; icon-only buttons มี tooltip

#### Checklist ตรวจ PanelLeft / PanelRight

- [ ] ปุ่ม `PanelLeft` / `PanelRight` อยู่ตำแหน่งเดิมทุก state (Δ0,0) และมี
      `aria-expanded` + `aria-controls`
- [ ] PanelLeft ครอบคลุม Chat.Create/Read/Update/Delete, Project.C/U/D,
      Agent.Read, Search + มีตำแหน่ง UI ครบทุก action
- [ ] PanelRight ครอบคลุม Agent.Read/Update, Attachment.Create/Read/Delete,
      Chat.Read/Update (title/project) และอัปเดตตาม chat ที่เลือก
- [ ] ทุก action มีสิทธิ์ (owner/member/viewer), confirm/undo สำหรับ destructive
- [ ] ทุก panel มี empty / loading / error / offline / read-only state
- [ ] PanelRight มี dirty guard ไม่ให้แก้ค่า agent แล้วหายเงียบ ๆ
- [ ] Mobile: drawer/backdrop/Esc/focus trap และ toggle ไม่ขยับ
- [ ] icon-only ทุกปุ่มมี `aria-label`/tooltip; touch target >= 44px;
      active state ไม่ใช้สีอย่างเดียว
- [ ] PanelLeft ไม่มีปุ่ม `PanelRight` toggle; PanelRight ไม่มี chat/project
      list/global search/theme toggle
- [ ] ไม่มี destructive action ซ้ำสองที่โดยไม่มีเหตุผล (เช่น Delete chat
      อยู่ที่เดียว)

---

## 6. UX Spec ที่ต้องมี

- **Composer**: Enter = send, Shift+Enter = newline (หรือ Ctrl+Enter ตาม OS);
  auto-grow สูงสุด ~6 บรรทัดแล้ว scroll; ปุ่ม Send disable เมื่อว่างหรือกำลัง
  stream; ระหว่าง stream โชว์ `Stop ■`; ข้อความที่พิมพ์ไว้ไม่หายเมื่อ error
- **Optimistic send**: user bubble ขึ้นทันทีพร้อมสถานะ `sending`; ถ้า fail
  แสดง `⚠` + `[Retry] [Edit]`; ไม่ลบข้อความผู้ใช้ทิ้ง
- **Streaming**: แสดง cursor/indicator + `aria-live="polite"`; `Stop` แล้ว
  เก็บข้อความบางส่วนเป็น `stopped` (แยก label ชัดเจน); scroll ตามเฉพาะเมื่อผู้ใช้
  อยู่ล่างสุด (ถ้าผู้ใช้เลื่อนขึ้น ให้หยุด auto-scroll + โชว์ `↓ Latest`)
- **Message actions**: hover/focus เผย `[Copy] [⋮]`; `⋮` = Regenerate / Edit /
  Delete / Delete from here; assistant มี `Regenerate`; user message edit แล้ว
  resend -> truncate ข้อความหลังจากจุดนั้นหรือสร้าง branch (ต้องตัดสินใจและระบุ)
- **Long threads**: `Load older messages` หรือ infinite scroll ด้านบน; เก็บ
  scroll position; ค้นหาใน chat ได้ (optional)
- **Search**: `Ctrl/Cmd+K` เปิด overlay; ค้นชื่อ chat + เนื้อความ; ผลลัพธ์แสดง
  ชื่อ chat, snippet, เวลา; Enter เปิดผลแรก; Esc ปิด
- **Keyboard shortcuts**: `Ctrl/Cmd+K` search, `Ctrl/Cmd+N` new chat,
  `Esc` ปิด modal/หยุด stream (แสดง tooltip); ปุ่ม icon-only ต้องมี `aria-label`
- **Empty / loading / error**: ครบทุกจอ (ดู state grid); skeleton สำหรับ sidebar
  และ thread; error message บอกว่าเกิดอะไร + ทางแก้ (`Retry`)
- **Destructive**: delete chat/project/agent ต้องมี confirm ที่ระบุชื่อ +
  ผลกระทบ; ใช้ soft delete + `Undo` toast 5 วินาทีเมื่อทำได้; `Delete from here`
  ต้องเตือนจำนวนข้อความที่จะหาย
- **Offline / slow**: banner "Offline — will send when back online" (queue)
  หรือ disable composer + บอกเหตุผล; ปุ่มระหว่าง request ต้อง disable กันกดซ้ำ
- **Panel toggles**: ปุ่ม `PanelLeft` / `PanelRight` ต้อง**อยู่ตำแหน่งเดิมเสมอ
  เมื่อกด** — ตรึงใน fixed slot ที่มุมเดิม, ไม่ขยับ/ไม่ย้ายฝั่ง/ไม่เกิด layout
  shift, icon size คงที่, เปลี่ยนแค่ panel ที่เปิด/ปิด (ดู 5.5)
- **Accessibility**: focus ring ชัด, tab order: sidebar -> header -> messages ->
  composer; `role="log"`/`aria-live="polite"` สำหรับข้อความใหม่; contrast >=
  4.5:1; ไม่ใช้สีอย่างเดียวบอกสถานะ (มี icon/text); respect reduced motion
- **Security/privacy**: sanitize markdown/HTML จาก model (ไม่ render raw HTML/
  script), ลิงก์เปิด external แบบปลอดภัย; จำกัด attachment type/size; ข้อมูล
  เก็บ local-first; export/delete-all ต้องยืนยัน; ไม่ log API keys

---

## 7. UI Spec (visual)

### Layout (desktop >= 1280px)

| Region | Width | Notes |
| --- | --- | --- |
| Sidebar | 260-280px (collapsible) | sticky, own scroll, border-right |
| Thread | flex 1, max content ~720-800px | message list scroll; composer sticky bottom |
| Inspector | 280-320px (toggle) | collapsed by default ถ้าไม่จำเป็น |
| Top bar | 48-56px | ปุ่ม `PanelLeft` (ซ้ายสุด, fixed) / ชื่อหน้า / search / ปุ่ม `PanelRight`+theme+avatar (ขวาสุด, fixed) |

Breakpoints: desktop >=1280 (3 คอลัมน์), tablet 768-1279 (sidebar เป็น drawer,
inspector ซ่อน), mobile <768 (1 คอลัมน์ + drawer). Touch targets >= 44px.

### Design tokens

| Role | Light | Dark |
| --- | --- | --- |
| bg | `#ffffff` | `#0b0b0f` |
| surface | `#f7f7f8` | `#15151b` |
| border | `#e5e7eb` | `#2a2a33` |
| text | `#111827` | `#f9fafb` |
| muted | `#6b7280` | `#9ca3af` |
| accent | `#4f46e5` | `#818cf8` |
| danger | `#dc2626` | `#f87171` |
| success | `#16a34a` | `#4ade80` |

Spacing scale 4/8 (`4, 8, 12, 16, 24, 32`), radius `8px` controls / `12-16px`
cards, font sans 14-15px body, mono 13px code, line-height 1.5, max message
width ~65-75ch. โหมด dark ใช้ CSS variables + `class="dark"` ที่ `<html>`.

### Component states

ทุกปุ่ม/ช่องต้องมี: default, hover, active, focus-visible, disabled, loading
( spinner + label คงที่ ); input มี error state (border danger + ข้อความใต้ช่อง)

### Message rendering

- User: bubble aligned ขวาหรือ full-width card, พื้น accent อ่อน/null
- Assistant: plain block กว้างอ่านง่าย (ไม่ใช่ bubble แคบ), รองรับ markdown
  (headings, lists, tables, code block + ปุ่ม Copy, inline code), sanitize HTML
- แสดง timestamp แบบเบา ๆ; role label ชัด; streaming indicator; error state
  ใน bubble; ปุ่ม actions ปรากฏตอน hover/focus (mobile ใช้ `⋮`)

---

## 8. Traceability + Checklist ตัวอย่าง

| Goal | Screen | Action | Data (CRUD) | State / test |
| --- | --- | --- | --- | --- |
| เริ่มแชทใหม่ได้ใน <= 2 คลิก | Sidebar / Empty | `[+ New]` -> ส่งข้อความ | Chat.Create, Message.Create | empty, offline |
| จัดการประวัติแชทได้ | Sidebar + thread menu | rename / pin / delete | Chat.Update/Delete | confirm + undo |
| ตั้งค่า agent ได้ | Agent detail | Save / Delete | Agent.Update/Delete | validation error |
| ระหว่างรอคำตอบควบคุมได้ | Thread | Stop streaming | Message.Update(status) | streaming, stopped, error |

Checklist:

- [ ] ทุก entity ในตาราง CRUD มีตำแหน่งใน UI และสิทธิ์
- [ ] ทุกจอมี empty / loading / error / success + mobile
- [ ] flow ส่งข้อความ, error/retry, delete+undo ครบ
- [ ] composer ใช้คีย์บอร์ดได้และ disable ถูกจังหวะ
- [ ] streaming/stop/regenerate/edit ทำงานตาม state diagram
- [ ] destructive action มี confirm หรือ undo
- [ ] ปุ่ม `PanelLeft` / `PanelRight` อยู่ตำแหน่งเดิมทุกครั้งที่กด (ไม่ขยับ/ไม่ย้ายฝั่ง/ไม่เกิด layout shift)
- [ ] `aria-live`, focus ring, contrast, touch target >= 44px
- [ ] token สี/ระยะห่าง/typography และ breakpoint ระบุครบ
- [ ] markdown จาก model ถูก sanitize; attachment มี limit
