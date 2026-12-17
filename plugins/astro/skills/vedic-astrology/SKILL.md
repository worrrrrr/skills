---
name: vedic-astrology
description: คำนวณและตีความดวงชะตาโหราศาสตร์อินเดีย (Vedic / Jyotish) แบบ sidereal Lahiri จากวันเวลาและสถานที่เกิดจริง ด้วยสคริปต์ offline (ลัคนา Rashi D1 นวางศ์ D9 นักษัตร-ฤกษ์ โยคะเบื้องต้น และทศาวิมศอตตรี Vimshottari Dasha) แล้วเขียนรายงานตีความภาษาไทยพร้อมศัพท์อังกฤษ Use when the user asks for ดูดวงอินเดีย โหราศาสตร์อินเดีย โหราศาสตร์พระเวท Jyotish Vedic chart ลัคนา นักษัตร ดาวพระเคราะห์ ทศา. Triggers include "ดูดวงอินเดีย", "โหราศาสตร์อินเดีย", "Jyotish", "Vedic chart", "ทศา".
metadata:
  icon: 🕉️
  category: astrology
  system: vedic
  version: 1.0
---

# Vedic Astrology — Jyotish Chart

คำนวณดวงชะตาแบบอินเดีย (Nirayana / sidereal, Lahiri ayanamsa, whole-sign houses) ด้วยสคริปต์ offline แล้วตีความตามหลัก Jyotish อย่างเป็นระบบ เป็นภาษาไทยพร้อมศัพท์อังกฤษ-สันสกฤต

## When to Use

- ผู้ใช้ขอ "ดูดวงอินเดีย / โหราศาสตร์อินเดีย / โหราศาสตร์พระเวท / Vedic / Jyotish"
- ต้องการลัคนา (Lagna), ราศีจันทร์ (Janma Rashi), ดาวเกิด (Janma Nakshatra), ตำแหน่งดาว D1/D9, ทศา (Dasha)
- ต้องการส่วนดวงอินเดียในรายงานเปรียบเทียบหลายระบบ (ดู skill `astro-reading`)

## When NOT to Use

- ขอ BaZi / ดวงตะวันตก / Human Design → ใช้ skill ของระบบนั้น
- ขอ remedial ritual / gemstone / puja เฉพาะทาง — อธิบายหลักการได้ แต่ไม่ควรสั่งซื้อหรือฟันธงเกินขอบเขต
- ไม่มีวันเกิด/เวลาเกิด/สถานที่เกิด → ถามก่อน

## Non-Negotiables

1. **คำนวณด้วยสคริปต์เท่านั้น** ห้ามคำนวณตำแหน่งดาว/ลัคนา/ทศาเอง และห้ามแต่งตัวเลข
2. **ค.ศ. เท่านั้น** พ.ศ. ให้ลบ 543 ก่อน
3. **ต้องมีวันเกิด + เวลา + สถานที่** (lat/lon/tz) ถ้าไม่ทราบเวลา รัน 12:00 แล้วเตือนว่าลัคนา/เรือน/จันทร์/ทศาเชื่อถือไม่ได้
4. **ระบุ system ที่ใช้ในรายงานเสมอ**: Sidereal (Lahiri), Whole-sign houses, Node = mean (หรือ true ตามที่รัน)
5. **ayanamsa เป็นสูตรประมาณ** (±~30") ถ้าจุดใดใกล้ขอบราศี/นักษัตร/นวางศ์ (< 0.5°) ให้แจ้ง borderline
6. **อ่าน reference ก่อนตีความ** — โหลด `references/interpretation.md` และ `references/calculation.md`
7. **ห้ามผสมกับ tropical zodiac** — ราศีใน Vedic เป็น sidereal ต่างจากราศี western ประมาณ 24°

## Workflow

1. **เก็บ input** — วันที่ (ค.ศ.), เวลา, สถานที่ → lat/lon/tz (ตารางเมืองใน `references/calculation.md`), เพศไม่จำเป็น
2. **รันสคริปต์**:
   ```bash
   node scripts/chart.mjs --date 1990-05-15 --time 14:30 --tz Asia/Bangkok --lat 13.7563 --lon 100.5018
   ```
   ตัวเลือก: `--node mean|true` (ค่าเริ่มต้น mean), `--as-of YYYY-MM-DD` สำหรับวันอ้างอิงทศาปัจจุบัน, `--json`
3. **ตรวจ output** — warning, borderline, วันอ้างอิงทศา, Ayanamsa ที่ใช้
4. **ตีความตามลำดับ** ใน `references/interpretation.md`: ลัคนา+ลัคนาธิปติ → จันทร์+นักษัตร → ตำแหน่งดาวในภพ → โยคะ → D9 ยืนยัน → ทศาปัจจุบัน (และอันตรทศา)
5. **เขียนรายงาน** ตาม `assets/report-template.md` (ไทย + ศัพท์อังกฤษ)
6. **ปิดท้าย** ด้วยข้อจำกัด (ayanamsa ประมาณ, whole-sign, โยคะที่ตรวจเป็นเพียงเบื้องต้น, ไม่ใช่คำทำนายแน่นอน)

## Reference Map

| When you need… | Read |
| --- | --- |
| หลักการคำนวณ, ayanamsa, เมืองเกิด/พิกัด, ข้อผิดพลาดที่พบบ่อย | `references/calculation.md` |
| ความหมายดาว ราศี ภพ นักษัตร 27 โยคะ ทศา และลำดับการตีความ | `references/interpretation.md` |
| โครงรายงานพร้อมหัวข้อ | `assets/report-template.md` |
| รวม 4 ระบบ + สังเคราะห์ข้ามระบบ | skill `astro-reading` |
