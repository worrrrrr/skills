# Human Design — Calculation Notes

## หลักการคำนวณ
| รายการ | วิธี |
| --- | --- |
| Personality ( conscious) | ดาว 13 จุด ณ เวลาเกิดจริง: Sun, Earth (= Sun + 180°), Moon, North Node, South Node (= Node + 180°), Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto |
| Design (unconscious) | ดาว 13 จุดเดียวกัน ณ เวลาที่ **ดวงอาทิตย์ apparent longitude = birth Sun longitude − 88°** (ก่อนเกิด ~86–92 วัน; สคริปต์หาแบบ bisection) |
| Gate wheel | ประตู 41 เริ่มที่ **2°00′ กุมภ์ (302° tropical)**; กว้างประตูละ `360/64 = 5.625°` เรียงตาม GATE_ORDER |
| Line / Color / Tone / Base | เส้นละ `5.625/6 = 0.9375°`; สีละ `0.9375/6`; โทนละ `0.9375/36`; ฐานละ `0.9375/180` (1–6 / 1–6 / 1–6 / 1–5) |
| North Node | ค่าเริ่มต้น **true node** (จุดตัดจริงของละติจูดจันทร์); `--node mean` ใช้ mean node (ต่างได้ถึง ~1.5°) |
| Defined Center | ศูนย์ถูกกำหนดเมื่อมีช่องทาง (Channel) ที่ประตูทั้งสองเปิด (ไม่ว่าจะมาจาก Personality, Design หรืออย่างละครึ่ง) |
| Type | ไม่มีศูนย์กำหนด = Reflector; มี Sacral: มอเตอร์ (Heart/SP/Root) ต่อถึง Throat = Manifesting Generator ไม่งั้น Generator; ไม่มี Sacral: มอเตอร์ต่อถึง Throat = Manifestor ไม่งั้น Projector |
| Authority | ลำดับ: Emotional (Solar Plexus) → Sacral → Splenic → Ego (Heart) → Self-Projected (G) → Mental (Head/Ajna/Throat เท่านั้น); Reflector = Lunar |
| Profile | `Personality Sun line / Design Sun line` |
| Definition | จำนวน connected components ของศูนย์ที่กำหนด: 1 Single, 2 Split, 3 Triple, 4 Quadruple |
| Incarnation Cross | Profile กำหนดมุม: RAx (1/3, 1/4, 2/4, 2/5, 3/5, 3/6, 4/6), LAx (5/1, 5/2, 6/2, 6/3), Jx (4/1); รายงานประตู P Sun/P Earth/D Sun/D Earth |

- Ephemeris: astronomy-engine 2.1.19 (offline, ~1′)
- ลองจิจูดใช้ tropical zodiac of date (ตรงกับ Human Design มาตรฐาน)

## Time zone
- `--tz` IANA zone (เช่น `Asia/Bangkok`, `America/New_York`) คิด DST ย้อนหลังผ่าน ICU
- `--utc-offset +07:00` เมื่อไม่รู้ zone
- **เวลาเกิดสำคัญมาก**: ดวงจันทร์เคลื่อน ~0.5°/ชม. (ข้ามเส้นทุก ~1.9 ชม.), Nodes/แกน Earth เปลี่ยนช้าแต่ก็มีผล; ถ้าไม่แน่ใจเวลา ±1 ชม. ให้ระบุว่าผลอาจเปลี่ยน

## ตรวจสอบ/ข้อผิดพลาดที่พบบ่อย
- **พ.ศ. → ค.ศ.** ลบ 543
- อย่าใช้ 88 วันแทน 88° (ฤดูหนาว/ฤดูร้อนความเร็วโลกต่างกัน → คลาดได้ 1–3 วัน)
- อย่าใช้ tropical ราศีแบบ astrology ตรง ๆ ในการหาประตู — ต้องใช้ wheel offset 302° + GATE_ORDER
- ถ้า Sun อยู่ใกล้ขอบประตู/เส้น (< 0.05°) และเวลาเกิดไม่แน่นอน → แจ้งว่า Gate/Line อาจเปลี่ยน
- โปรแกรม HD บางตัวใช้ mean node — ถ้าผลไม่ตรงกับที่ผู้ใช้เคยเห็น ให้ลอง `--node mean` และรายงานทั้งสองแบบว่าใช้ node ใด
