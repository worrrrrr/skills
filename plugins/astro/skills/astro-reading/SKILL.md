---
name: astro-reading
description: อ่านดวงชะตาแบบองค์รวมด้วยการรันทั้ง 4 ระบบ (BaZi, Vedic/Jyotish, Western natal chart, Human Design) จากข้อมูลเกิดเดียวกัน แล้วสังเคราะห์เปรียบเทียบความสอดคล้อง ธีมร่วม และข้อจำกัดของแต่ละระบบเป็นรายงานเดียวภาษาไทย-อังกฤษ Use when the user asks for ดูดวงครบ 4 ระบบ ดูดวงองค์รวม เปรียบเทียบ BaZi กับ Vedic กับ Western กับ Human Design หรือวิเคราะห์ดวงแบบรอบด้าน. Triggers include "ดูดวงครบ", "ทั้ง 4 ระบบ", "เปรียบเทียบดวง", "ภาพรวมดวง", "astro reading".
metadata:
  icon: 🔮
  category: astrology
  system: combined
  version: 1.0
---

# Astro Reading — Combined 4-System Synthesis

รวม 4 ระบบที่คำนวณจากข้อมูลเกิดชุดเดียวกัน: **BaZi** (ตะวันออก-จีน), **Vedic/Jyotish** (อินเดีย), **Western natal chart** (สากล), **Human Design** — เรียกใช้ skill ลูกแต่ละตัว รันสคริปต์ แล้วสังเคราะห์เฉพาะสิ่งที่ "สอดคล้องกันจริง" โดยไม่บังคับให้ทุกอย่างตรงกัน

## When to Use

- ผู้ใช้ขอ "ดูดวงครบ / องค์รวม / เปรียบเทียบหลายระบบ / ภาพรวมดวง" หรือไม่ได้ระบุระบบ
- ต้องการรายงานเดียวยาวที่รวม 4 ระบบ + การสังเคราะห์ข้ามระบบ

## When NOT to Use

- ผู้ใช้ระบุระบบเดียวชัดเจน → ใช้ skill ของระบบนั้นโดยตรง (ประหยัดเวลาและลึกกว่า)
- ขาดข้อมูลเกิด (วัน/เวลา/สถานที่) → ถามก่อน; ถ้าไม่ทราบเวลา ต้องเตือนทุกส่วนที่ได้ผลไม่น่าเชื่อถือ

## Non-Negotiables

1. **รันทั้ง 4 สคริปต์จริง** ห้ามสรุปแทนหรือเดาผลลัพธ์ของระบบที่ไม่ได้รัน
2. **ใช้ข้อมูลเกิดชุดเดียวกันทุกสคริปต์** (date/time/tz/lat/lon/gender) และแปลง พ.ศ. → ค.ศ. ครั้งเดียว
3. **อ่าน reference ของแต่ละระบบก่อนตีความส่วนนั้น** (`../bazi/references/interpretation.md`, `../vedic-astrology/references/interpretation.md`, `../western-astrology/references/interpretation.md`, `../human-design/references/interpretation.md`)
4. **ห้ามผสมระบบ**: อย่าเอาราศี tropical ไปเรียกราศี Vedic, อย่าเทียบเรือนข้ามระบบ, อย่าใช้ชื่อประตู HD เป็นคำทำนายแบบ BaZi
5. **การสังเคราะห์ต้องมีหลักฐาน**: ระบุว่าธีมใดมาจากระบบใด (เช่น "ธาตุน้ำเด่นทั้ง BaZi และ Western"), และถ้าระบบขัดกันให้เขียนตรง ๆ ว่า "ต่างมุมมอง" ไม่ใช่ choose ข้างเดียว
6. **ห้ามฟันธง**: งานนี้เป็นการสะท้อนตัวตน ไม่ใช่คำทำนายเหตุการณ์
7. **ปิดท้ายด้วยข้อจำกัดและคำถามสะท้อนคิด**

## ทางลัด: รายงานแบบไม่ผ่าน AI (Deterministic Report)

ถ้าผู้ใช้ต้องการรายงานรวมทั้ง 4 ระบบแบบรวดเร็วโดยไม่ต้องใช้ token ตีความ ให้รันสคริปต์เดียวนี้ — สคริปต์จะเรียก 4 calculator ให้อัตโนมัติแล้วพ่น Markdown ออกมาเลย (ตีความจากกฎที่ฝังในสคริปต์):

```bash
node scripts/report.mjs --date 1992-08-08 --time 16:49 --city yala --gender male
node scripts/report.mjs --date 1992-08-08 --time 16:49 --tz Asia/Bangkok --lat 6.5411 --lon 101.2804 --gender male --out report.md
node scripts/report.mjs --list-cities   # ดูรายชื่อเมืองที่ฝังไว้ (~50 เมือง)
```

- ตัวเลือก: `--house`, `--node`, `--hd-node`, `--as-of`, `--utc-offset`, `--skills-root <dir>`, `--out <file>`, `--json`
- ใช้เมื่อผู้ใช้ขอ "รายงานพร้อมพิมพ์ด่วน" หรือ "ไม่ต้องผ่าน AI" — ถ้าต้องการการตีความเชิงลึก/เฉพาะบุคคลกว่า ให้ใช้ Workflow ปกติด้านล่างแทน

## Workflow

1. **รวบรวม input ครั้งเดียว**: วันที่ (ค.ศ.), เวลา (HH:MM), สถานที่ → lat/lon/tz, เพศ (สำหรับ Da Yun), ตัวเลือก house/node (ถ้าไม่ระบุใช้ค่าเริ่มต้น)
2. **รัน 4 สคริปต์** (resolve path ของแต่ละ skill; ถ้าติดตั้งรวมเป็น plugin เดียวกันจะอยู่เป็น sibling ใต้ plugin skills/):
   ```bash
   node ../bazi/scripts/chart.mjs --date 1990-05-15 --time 14:30 --tz Asia/Bangkok --gender female
   node ../vedic-astrology/scripts/chart.mjs --date 1990-05-15 --time 14:30 --tz Asia/Bangkok --lat 13.7563 --lon 100.5018
   node ../western-astrology/scripts/chart.mjs --date 1990-05-15 --time 14:30 --tz Asia/Bangkok --lat 13.7563 --lon 100.5018
   node ../human-design/scripts/chart.mjs --date 1990-05-15 --time 14:30 --tz Asia/Bangkok
   ```
   ถ้าติดตั้งแยกกัน ให้ใช้ base directory ของแต่ละ skill นั้น (`<skill-dir>/scripts/chart.mjs`)
3. **ตรวจ output ทั้ง 4** — warning, จุด borderline, ค่า default ที่ใช้
4. **เขียนส่วนรายงานของแต่ละระบบ** (สรุปกระชับ 6–10 บรรทัดตาม template ของระบบนั้น ไม่ต้องยาวเท่ารายงานเดี่ยว) โดยอ่าน reference การตีความของระบบนั้น
5. **สังเคราะห์ข้ามระบบ** ตาม `references/synthesis.md`: ตารางเทียบมิติ (ธาตุ/พลังงาน/จังหวะชีวิต/จุดแข็ง/จุดตึง) → ธีมร่วม 3–5 ข้อที่มีหลักฐานจาก ≥ 2 ระบบ → ความต่างที่ควรเคารพ → ข้อเสนอแนะที่รวมทุกเสียง
6. **ประกอบรายงาน** ตาม `assets/combined-report-template.md`

## Reference Map

| When you need… | Read |
| --- | --- |
| หลักการสังเคราะห์ข้ามระบบ, ตารางเทียบมิติ, ตัวอย่างการอ้างหลักฐาน | `references/synthesis.md` |
| โครงรายงานรวม | `assets/combined-report-template.md` |
| การตีความรายระบบ | reference ในโฟลเดอร์ skill ของแต่ละระบบ |
