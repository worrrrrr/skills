# Western Astrology — Calculation Notes

## Ephemeris
- ใช้ `scripts/lib/astronomy.min.js` (astronomy-engine 2.1.19, MIT) แบบ offline ไม่ต้องต่อเน็ต
- ตำแหน่งดาวเป็น **geocentric apparent ecliptic longitude of date** (tropical zodiac) — ตรงกับดวงชะตาตะวันตกมาตรฐาน
- ความละเอียดดาว ~1 พิลิปดา (Sun/Moon/planets); Pluto/outer planets เพียงพอต่อการตีความ
- ไม่มี Chiron, Ceres/Pallas/Vesta/Juno, Lilith, fixed stars — ถ้าผู้ใช้ถาม ให้บอกว่าไม่มีในสคริปต์
- Retrograde ตรวจจากความเร็วเชิงมุม (central difference ±0.5 วัน; Moon ±0.125 วัน); ค่าใกล้ 0 คือ stationary

## จุดคำนวณ
| จุด | สูตร/ที่มา |
| --- | --- |
| ASC | จุดตัดสุริยวิถี-ขอบฟ้าตะวันออก จาก GAST + ลองจิจูด + ละติจูด + true obliquity |
| MC | จุดสุริยวิถีบนเมริเดียนท้องถิ่น |
| DSC / IC | ตรงข้าม ASC / MC (+180°) |
| Lot of Fortune | กลางวัน: ASC + Moon − Sun; กลางคืน: ASC + Sun − Moon (กลางวัน = Sun อยู่เรือน 7–12) |
| Dignity | Domicile / Exaltation / Detriment / Fall ตามระบบดั้งเดิม (ศุกร์-พฤหัส-เสาร์-อังคาร-พุธ-อาทิตย์-จันทร์) |

## ระบบเรือน
- **placidus** (ค่าเริ่มต้น): ใช้ semi-arc ของแต่ละจุด แบ่ง 1/3, 2/3; ใช้ไม่ได้ที่ |lat| > 66° → สคริปต์ fallback เป็น **Porphyry** และแจ้งใน output
- **whole-sign**: เริ่มเรือน 1 ที่ต้นราศีของ ASC
- **equal**: ASC = ต้นเรือน 1, ห่างกันเรือนละ 30°
- อย่าเปรียบเทียบเรือนข้ามระบบ (เช่น BaZi ไม่มีเรือนแบบนี้; Vedic ใช้ whole-sign จากลัคนา sidereal)

## Time zone & DST
- `--tz` ใช้ฐานข้อมูล IANA ของ Node (full ICU) คิด offset ย้อนหลังตามประวัติ DST จริง
- `--utc-offset` ใช้เมื่อไม่รู้ zone (เช่น "+07:00", "-05:00", "5.5") — ระบุในรายงานด้วย
- ถ้าเวลาเกิดอยู่ช่วงเปลี่ยน DST ให้เตือนผู้ใช้ตรวจสอบ

## พิกัดเมืองที่พบบ่อย (approx.)
| เมือง | lat | lon | tz |
| --- | --- | --- | --- |
| กรุงเทพฯ | 13.7563 | 100.5018 | Asia/Bangkok |
| เชียงใหม่ | 18.7883 | 98.9853 | Asia/Bangkok |
| ภูเก็ต | 7.8804 | 98.3923 | Asia/Bangkok |
| ขอนแก่น | 16.4419 | 102.8360 | Asia/Bangkok |
| หาดใหญ่ | 7.0084 | 100.4747 | Asia/Bangkok |
| อุบลราชธานี | 15.2448 | 104.8473 | Asia/Bangkok |
| นนทบุรี | 13.8591 | 100.5217 | Asia/Bangkok |
| พัทยา | 12.9236 | 100.8825 | Asia/Bangkok |
| สิงคโปร์ | 1.3521 | 103.8198 | Asia/Singapore |
| กัวลาลัมเปอร์ | 3.1390 | 101.6869 | Asia/Kuala_Lumpur |
| ฮ่องกง | 22.3193 | 114.1694 | Asia/Hong_Kong |
| โตเกียว | 35.6762 | 139.6503 | Asia/Tokyo |
| ลอนดอน | 51.5074 | -0.1278 | Europe/London |
| นิวยอร์ก | 40.7128 | -74.0060 | America/New_York |
| ซิดนีย์ | -33.8688 | 151.2093 | Australia/Sydney |
| ลอสแอนเจลิส | 34.0522 | -118.2437 | America/Los_Angeles |

ถ้าเมืองไม่อยู่ในตาราง ให้ใช้พิกัดที่รู้ หรือประมาณ ±0.1° และแจ้งในรายงาน (ความคลาดเคลื่อน 0.1° มีผลกับ ASC/MC เล็กน้อย)

## ตรวจสอบ/ข้อผิดพลาดที่พบบ่อย
- ผู้ใช้ให้ปี พ.ศ. → ลบ 543 (2533 → 1990)
- เวลา 24:45 หรือเที่ยงคืน → ใช้ 00:15 / 00:00 ของวันถัดไป
- ระบุ timezone ผิด → ASC/MC/เรือนเพี้ยนทั้งหมด ให้ยืนยันประเทศ/เมืองก่อน
- จุดอยู่ใกล้ขอบราศี (ไม่กี่ลิปดา) หรือ cusp เรือน → แจ้ง borderline
