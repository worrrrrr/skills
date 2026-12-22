# Wireframe Kit (ASCII + fixed panel toggles)

คู่มือวาด wireframe แบบ low-fi ใน Markdown ให้เห็นภาพเร็ว อ่านง่าย และ
ตรวจสอบกฎ layout ได้ (เช่น ปุ่ม `PanelLeft` / `PanelRight` ต้องไม่ขยับเมื่อกด)

## 1. กติกาพื้นฐาน

- วาดใน fenced code block (` ```text `) ใช้ monospace เท่านั้น
- ความกว้าง desktop = **80 คอลัมน์** (เส้นขอบบน/ล่างยาวเท่ากันทุกแถว)
- 1 กล่อง = 1 หน้าจอ; ใส่กรอบ desktop และ mobile แยกกัน
- ใช้ข้อความจริงสั้น ๆ แทน lorem ipsum; ภาษาใน UI ใช้ภาษาอังกฤษสม่ำเสมอ
- ระบุตัวเลข `1 2 3` ใต้ภาพแล้วอธิบายเป็น annotation
- ทุกจอต้องมี state grid: empty / loading / error / success (+ streaming)
- อักขระ ambiguous-width (`↕ ▸ ↕ □ ■`) อาจเพี้ยนในบางฟอนต์ — ถ้าต้องการ
  เป๊ะ ๆ ให้ใช้ ASCII หรือเช็กความยาวทุกบรรทัดด้วยสคริปต์ก่อนส่ง

## 2. สัญลักษณ์มาตรฐาน

| องค์ประกอบ | สัญลักษณ์ | หมายเหตุ |
| --- | --- | --- |
| ปุ่ม | `[Send]` `[+ New chat]` | verb + object |
| ปุ่ม icon | `[◧]` `[◨]` `[☀]` `[☾]` `[🔍]`→ใช้ `[Q]` แทนได้ | ต้องมี `aria-label` |
| ช่อง input | `[ Message...            ]` | แสดง placeholder |
| Dropdown | `[Agent ▾]` | ลูกศร ▾ |
| Checkbox | `[x] web  [ ] calc` | |
| Radio | `(•) option` | |
| Toggle | `[on ]` / `[off]` | |
| เมนูเพิ่มเติม | `[⋮]` | hover/focus actions |
| Modal | `┌─ Title ───── [×] ┐` | มี Cancel + Confirm |
| Toast | `[ Chat deleted · Undo ]` | 5 วินาที |
| Skeleton | `▒▒▒▒▒▒▒▒▒▒` | ระหว่าง loading |
| Error | `⚠ Couldn't load ... [Retry]` | บอกสาเหตุ + ทางแก้ |
| Empty | ข้อความสั้น + `[Primary action]` | ห้ามว่างเปล่า |
| Scroll | `↕ messages (scroll)` | |

### ไอคอน Lucide ที่ใช้บ่อย (Svelte: `@lucide/svelte/icons/<kebab>`)

| การใช้งาน | Component | ASCII |
| --- | --- | --- |
| เปิด/ปิด sidebar ซ้าย | `PanelLeft` / `PanelLeftOpen` / `PanelLeftClose` | `◧` |
| เปิด/ปิด inspector ขวา | `PanelRight` / `PanelRightOpen` / `PanelRightClose` | `◨` |
| ค้นหา | `Search` | `[Q]` |
| แชทใหม่ | `Plus` / `SquarePen` | `[+]` |
| ส่งข้อความ | `Send` / `ArrowUp` | `[Send]` |
| หยุด stream | `Square` | `[Stop ■]` |
| คัดลอก | `Copy` | `[Copy]` |
| เมนู | `Ellipsis` / `EllipsisVertical` | `[⋮]` |
| ธีม | `Sun` / `Moon` | `☀` / `☾` |
| ลบ | `Trash2` | `[Delete]` |
| เตือน | `TriangleAlert` / `CircleAlert` | `⚠` |
| โหลด | `LoaderCircle` | `◌` |

> กฎ: หนึ่งปุ่ม = หนึ่งไอคอน (เช่น เลือก `Sun` หรือ `Moon` ตามธีมปัจจุบัน
> ไม่ใช่ `[☀/☾]` ในปุ่มเดียว — ใน wireframe เขียน `☀/☾` ได้เพื่อย่อ)

## 3. รูปแบบ layout

### 3.1 มี global top bar (มี header)

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ [◧] Agent Workspace      [Search chats...  Ctrl+K]          [☀/☾] [Avatar][◨]│
├─────────────────────┬────────────────────────────────────┬───────────────────┤
│ Sidebar             │ Thread                             │ Inspector         │
└─────────────────────┴────────────────────────────────────┴───────────────────┘
```

- ปุ่ม `PanelLeft` = ซ้ายสุดของ top bar, `PanelRight` = ขวาสุดของ top bar
- top bar เป็นแถวเต็มความกว้างแยกจากคอลัมน์ → ยุบ sidebar/inspector แล้วปุ่มไม่ขยับ

### 3.2 ไม่มี header (headerless + fixed edge rails)

```text
┌─────────────────────┬────────────────────────────────────┬───────────────────┐
│ [◧] Agent Workspace │ Chat: Trip planning    [Rename] [⋮]│ AGENT Planner  [◨]│
│ [+ New chat]        │ ...                                │ ...               │
└─────────────────────┴────────────────────────────────────┴───────────────────┘
```

- ไม่มีแถว header พาดเต็ม; sidebar/inspector ถือ control เอง
- ยุบแต่ละฝั่งเหลือ **icon rail กว้างคงที่ (~48px)** ชิดขอบจอ:
  `[◧]` อยู่คอลัมน์ 2–4, `[◨]` อยู่คอลัมน์ 76–78 **เท่ากันทั้งขยาย/ยุบ**
- ทางเลือกถ้าไม่ทำ rail: ใช้ปุ่ม `position: fixed` ที่มุมบนซ้าย/ขวาของ
  viewport + reserve padding ด้านบนของ panel

### 3.3 ตารางตรวจตำแหน่งปุ่ม (ตรวจด้วยสคริปต์หรือ DevTools)

| State | `PanelLeft` x (คอลัมน์) | `PanelRight` x (คอลัมน์) |
| --- | --- | --- |
| ซ้ายเปิด + ขวาเปิด | 2–4 | 76–78 |
| ซ้ายยุบ (rail) | 2–4 | 76–78 |
| ขวายุบ (rail) | 2–4 | 76–78 |
| ยุบทั้งสอง | 2–4 | 76–78 |

## 4. ตัวอย่าง Svelte: ปุ่ม panel ที่ไม่ขยับเมื่อกด

```svelte
<script lang="ts">
  import PanelLeft from '@lucide/svelte/icons/panel-left';
  import PanelRight from '@lucide/svelte/icons/panel-right';

  let { leftOpen = $bindable(true), rightOpen = $bindable(false) } = $props();
</script>

<!-- top bar เต็มความกว้าง: ซ้ายสุด = PanelLeft, ขวาสุด = PanelRight -->
<header class="grid h-12 grid-cols-[auto_1fr_auto] items-center gap-2 px-2">
  <button
    type="button"
    class="grid size-9 shrink-0 place-items-center rounded-lg"
    aria-label="Toggle left sidebar"
    aria-controls="left-sidebar"
    aria-expanded={leftOpen}
    onclick={() => (leftOpen = !leftOpen)}
  >
    <PanelLeft size={20} strokeWidth={1.75} />
  </button>

  <div class="flex justify-center"><!-- search --></div>

  <div class="flex items-center gap-2">
    <!-- theme, avatar -->
    <button
      type="button"
      class="grid size-9 shrink-0 place-items-center rounded-lg"
      aria-label="Toggle right panel"
      aria-controls="right-panel"
      aria-expanded={rightOpen}
      onclick={() => (rightOpen = !rightOpen)}
    >
      <PanelRight size={20} strokeWidth={1.75} />
    </button>
  </div>
</header>
```

Checklist สำหรับ implementation:

- ปุ่มอยู่นอก container ที่ถูก hide/collapse (header หรือ fixed rail)
- `size-9` (36×36) คงที่ทุก state, ไอคอน `size={20}` คงที่, `shrink-0`
- ไม่มี conditional render ปุ่ม; เปลี่ยนแค่ `leftOpen`/`rightOpen`
- ไม่สลับลำดับกับ theme/avatar; ไม่เปลี่ยนเป็น `PanelLeftOpen/Close` ที่มี
  viewBox/ขนาดต่างจนปุ่มกระตุก
- ตรวจด้วย `getBoundingClientRect()` ก่อน/หลังคลิก: `x, y` ต้องเท่ากันเป๊ะ

## 5. Wireframe state grid template

```text
EMPTY                     LOADING                   ERROR
┌────────────────────┐    ┌────────────────────┐    ┌────────────────────┐
│ short message      │    │ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒  │    │ ⚠ what failed      │
│ [Primary action]   │    │ ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒  │    │ [Retry]            │
└────────────────────┘    └────────────────────┘    └────────────────────┘
```

## 6. Interactive asset

ดู `assets/chat-wireframe.html` — wireframe แบบคลิกได้ (เปิดในเบราว์เซอร์
local) มีทั้งแบบมี header และ headerless พร้อมตัวเลขพิสูจน์ว่าปุ่ม
`PanelLeft` / `PanelRight` ไม่ขยับเมื่อคลิก
