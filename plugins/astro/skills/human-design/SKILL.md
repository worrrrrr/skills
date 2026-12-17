---
name: human-design
description: คำนวณและตีความ Human Design Bodygraph จากวันเวลาและสถานที่เกิดจริง ด้วยสคริปต์ offline ที่หาเวลา Design (สุริยะถอยหลัง 88°) คำนวณ 13 การเปิดใช้งานทั้ง Personality และ Design เป็นประตู-เส้น-สี-โทน (Gate.Line.Color.Tone) ช่องทางที่กำหนด (Channels) ศูนย์กำหนด/เปิด (Centers) แล้วสรุป Type Strategy Authority Profile Definition Incarnation Cross Signature และ Not-Self Theme พร้อมรายงานตีความภาษาไทย-อังกฤษ Use when the user asks for Human Design ฮิวแมนดีไซน์ Bodygraph ประตู ช่องทาง Type Authority Profile โปรไฟล์ 6/2 2/4. Triggers include "Human Design", "ฮิวแมนดีไซน์", "bodygraph", "ดู Human Design", "Type Authority Profile".
metadata:
  icon: 🧬
  category: astrology
  system: human-design
  version: 1.0
---

# Human Design — Bodygraph

คำนวณ Bodygraph จากเวลาเกิดจริง (Personality) และเวลาที่ดวงอาทิตย์ถอยหลัง 88° (Design) แล้วตีความ Type, Strategy, Authority, Profile, Centers, Channels, Gates และ Incarnation Cross เป็นภาษาไทยพร้อมศัพท์อังกฤษ

## When to Use

- ผู้ใช้ขอ "Human Design / ฮิวแมนดีไซน์ / ดู bodygraph / ดู Type Authority Profile / ประตู ช่องทาง ศูนย์"
- ต้องการวิเคราะห์ว่าเป็น Generator / Manifesting Generator / Projector / Manifestor / Reflector และอำนาจตัดสินใจ (Authority)
- ต้องการส่วน Human Design ในรายงานเปรียบเทียบหลายระบบ (ดู skill `astro-reading`)

## When NOT to Use

- ขอ BaZi / Vedic / Western astrology → ใช้ skill ของระบบนั้น
- ขอการวิเคราะห์ Transit / Return / Connection Chart / Penta → สคริปต์นี้ทำ natal bodygraph เท่านั้น ให้บอกข้อจำกัด
- ไม่มีวันเกิดหรือเวลาเกิด → Human Design ไวต่อเวลามาก ถ้าไม่รู้เวลา ให้รัน 12:00 แล้วเตือนชัดว่าใช้ได้เฉพาะ Sun/Earth และ Design; ส่วนที่เหลือเชื่อถือไม่ได้

## Non-Negotiables

1. **คำนวณด้วยสคริปต์เท่านั้น** ห้ามคำนวณประตู/เส้น/Type/Authority เอง และห้ามแต่งตัวเลข
2. **ค.ศ. เท่านั้น** พ.ศ. → ลบ 543 ก่อน
3. **เวลาเกิดสำคัญมาก** — ระบุว่าและเตือนถ้าไม่ทราบเวลา; จุดที่อยู่ใกล้ขอบประตู/เส้น (< 0.1°) ให้แจ้ง borderline
4. **Design time** = เวลาที่ดวงอาทิตย์อยู่ที่ `birthSunLongitude − 88°` (สคริปต์หาให้อัตโนมัติ) — อย่าคำนวณ 88 วันแบบหยาบ ๆ เอง
5. **Gate wheel เริ่มที่ 2°00′ กุมภ์ (tropical) = ประตู 41**; Node ค่าเริ่มต้น true node (`--node mean` เปลี่ยนได้) — ระบุในรายงาน
6. **อ่าน reference ก่อนตีความ** — โหลด `references/interpretation.md` และ `references/calculation.md`
7. **ห้ามตีความ Gate แบบตายตัว** — Gate ต้องอ่านคู่กับ Center, Channel และ Defined/Open เสมอ

## Workflow

1. **เก็บ input** — วันที่ (ค.ศ.), เวลา (HH:MM), สถานที่/timezone → lat/lon ไม่จำเป็นสำหรับ HD (ใช้เฉพาะ tz/เวลา)
2. **รันสคริปต์**:
   ```bash
   node scripts/chart.mjs --date 1990-05-15 --time 14:30 --tz Asia/Bangkok
   ```
   ตัวเลือก: `--node true|mean`, `--utc-offset +07:00`, `--json`
3. **ตรวจ output** — warning (ไม่ระบุเวลา), Design time, ศูนย์/ช่องทางที่กำหนด, ประตูที่อยู่ใกล้ขอบ
4. **ตีความตามลำดับ** ใน `references/interpretation.md`: Type + Strategy → Authority → Profile → Definition → ศูนย์กำหนด/เปิด → ช่องทางและประตู → Incarnation Cross → Signature/Not-Self
5. **เขียนรายงาน** ตาม `assets/report-template.md` (ไทย + ศัพท์อังกฤษ)
6. **ปิดท้าย** ด้วยข้อจำกัด (เวลาเกิด, node, ขอบประตู, เป็นเครื่องมือสะท้อนตัวตนไม่ใช่คำทำนาย)

## Reference Map

| When you need… | Read |
| --- | --- |
| หลักการคำนวณ, Design time, gate/line/color/tone, node, ข้อผิดพลาดที่พบบ่อย | `references/calculation.md` |
| Type, Authority, Profile, 9 Centers, 64 Gates, 36 Channels, Cross, วิธีตีความ | `references/interpretation.md` |
| โครงรายงานพร้อมหัวข้อ | `assets/report-template.md` |
| รวม 4 ระบบ + สังเคราะห์ข้ามระบบ | skill `astro-reading` |
