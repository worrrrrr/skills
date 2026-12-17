#!/usr/bin/env node
// Combined 4-system astro report generator (deterministic, no AI in the loop).
// Runs the sibling chart calculators (bazi, vedic-astrology, western-astrology, human-design) with --json
// and renders a Thai-English Markdown report from built-in rule tables.
//
// Usage:
//   node report.mjs --date 1992-08-08 --time 16:49 --city yala --gender male
//   node report.mjs --date 1992-08-08 --time 16:49 --tz Asia/Bangkok --lat 6.5411 --lon 101.2804 --gender male
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const USAGE = `Combined 4-system astro report (BaZi + Vedic + Western + Human Design)

Usage:
  node report.mjs --date YYYY-MM-DD --time HH:MM (--city <name> | --lat <deg> --lon <deg>) [--tz <IANA zone>] [--gender male|female] [options]

Required:
  --date YYYY-MM-DD       Birth date (ค.ศ.; subtract 543 from พ.ศ.)
  --time HH:MM            Birth time 24h local (default 12:00 with warning)
  --city <name>           Built-in city table (see --list-cities), or
  --lat <deg> --lon <deg>  Latitude (N+) and longitude (E+)
  --tz <IANA zone>        Time zone (default from --city, else Asia/Bangkok)
  --gender male|female    Needed for BaZi Da Yun

Options:
  --utc-offset +HH:MM     Alternative to --tz
  --house placidus|whole-sign|equal   Western houses (default placidus)
  --node mean|true        Vedic node (default mean)
  --hd-node true|mean     Human Design node (default true)
  --as-of YYYY-MM-DD      Reference date for current dasha (default today)
  --skills-root <dir>     Folder containing the 4 sibling skill directories (auto-detected)
  --out <file>            Write report to file instead of stdout
  --json                  Print the combined raw chart data as JSON (no report)
  --list-cities           Print built-in city table and exit
  --help`;

const CITIES = {
  bangkok: ['กรุงเทพฯ', 13.7563, 100.5018, 'Asia/Bangkok'], chiangmai: ['เชียงใหม่', 18.7883, 98.9853, 'Asia/Bangkok'],
  chiangrai: ['เชียงราย', 19.9105, 99.8406, 'Asia/Bangkok'], maesot: ['แม่สอด', 16.7167, 98.5667, 'Asia/Bangkok'],
  phitsanulok: ['พิษณุโลก', 16.8211, 100.2659, 'Asia/Bangkok'], udon: ['อุดรธานี', 17.4138, 102.7872, 'Asia/Bangkok'],
  udonthani: ['อุดรธานี', 17.4138, 102.7872, 'Asia/Bangkok'], khonkaen: ['ขอนแก่น', 16.4419, 102.836, 'Asia/Bangkok'],
  nakhonratchasima: ['นครราชสีมา', 14.9799, 102.0978, 'Asia/Bangkok'], korat: ['นครราชสีมา', 14.9799, 102.0978, 'Asia/Bangkok'],
  ubon: ['อุบลราชธานี', 15.2448, 104.8473, 'Asia/Bangkok'], surin: ['สุรินทร์', 14.8829, 103.4936, 'Asia/Bangkok'],
  'roi-et': ['ร้อยเอ็ด', 16.0538, 103.652, 'Asia/Bangkok'], sakonnakhon: ['สกลนคร', 17.1664, 104.1476, 'Asia/Bangkok'],
  nakhonphanom: ['นครพนม', 17.392, 104.7745, 'Asia/Bangkok'], nonthaburi: ['นนทบุรี', 13.8591, 100.5217, 'Asia/Bangkok'],
  pathumthani: ['ปทุมธานี', 14.0208, 100.525, 'Asia/Bangkok'], ayutthaya: ['พระนครศรีอยุธยา', 14.353, 100.5684, 'Asia/Bangkok'],
  saraburi: ['สระบุรี', 14.5289, 100.9104, 'Asia/Bangkok'], chonburi: ['ชลบุรี', 13.3611, 100.9847, 'Asia/Bangkok'],
  pattaya: ['พัทยา', 12.9236, 100.8825, 'Asia/Bangkok'], rayong: ['ระยอง', 12.6814, 101.2816, 'Asia/Bangkok'],
  chanthaburi: ['จันทบุรี', 12.6113, 102.1035, 'Asia/Bangkok'], trat: ['ตราด', 12.2428, 102.5175, 'Asia/Bangkok'],
  kanchanaburi: ['กาญจนบุรี', 14.0228, 99.5328, 'Asia/Bangkok'], rachaburi: ['ราชบุรี', 13.5283, 99.8134, 'Asia/Bangkok'],
  'hua-hin': ['หัวหิน', 12.5684, 99.9577, 'Asia/Bangkok'], prachuap: ['ประจวบคีรีขันธ์', 11.8126, 99.7974, 'Asia/Bangkok'],
  chumphon: ['ชุมพร', 10.493, 99.18, 'Asia/Bangkok'], suratthani: ['สุราษฎร์ธานี', 9.1382, 99.3215, 'Asia/Bangkok'],
  phuket: ['ภูเก็ต', 7.8804, 98.3923, 'Asia/Bangkok'], krabi: ['กระบี่', 8.0863, 98.9063, 'Asia/Bangkok'],
  trang: ['ตรัง', 7.5645, 99.6239, 'Asia/Bangkok'], songkhla: ['สงขลา', 7.2064, 100.5968, 'Asia/Bangkok'],
  'hua-yai': ['หาดใหญ่', 7.0084, 100.4747, 'Asia/Bangkok'], pattani: ['ปัตตานี', 6.8697, 101.2504, 'Asia/Bangkok'],
  yala: ['ยะลา', 6.5411, 101.2804, 'Asia/Bangkok'], narathiwat: ['นราธิวาส', 6.4264, 101.8236, 'Asia/Bangkok'],
  singapore: ['สิงคโปร์', 1.3521, 103.8198, 'Asia/Singapore'], kualalumpur: ['กัวลาลัมเปอร์', 3.139, 101.6869, 'Asia/Kuala_Lumpur'],
  hongkong: ['ฮ่องกง', 22.3193, 114.1694, 'Asia/Hong_Kong'], taipei: ['ไทเป', 25.033, 121.5654, 'Asia/Taipei'],
  tokyo: ['โตเกียว', 35.6762, 139.6503, 'Asia/Tokyo'], seoul: ['โซล', 37.5665, 126.978, 'Asia/Seoul'],
  newdelhi: ['นิวเดลี', 28.6139, 77.209, 'Asia/Kolkata'], mumbai: ['มุมไบ', 19.076, 72.8777, 'Asia/Kolkata'],
  london: ['ลอนดอน', 51.5074, -0.1278, 'Europe/London'], paris: ['ปารีส', 48.8566, 2.3522, 'Europe/Paris'],
  berlin: ['เบอร์ลิน', 52.52, 13.405, 'Europe/Berlin'], newyork: ['นิวยอร์ก', 40.7128, -74.006, 'America/New_York'],
  losangeles: ['ลอสแอนเจลิส', 34.0522, -118.2437, 'America/Los_Angeles'], sydney: ['ซิดนีย์', -33.8688, 151.2093, 'Australia/Sydney'],
  melbourne: ['เมลเบิร์น', -37.8136, 144.9631, 'Australia/Melbourne'], dubai: ['ดูไบ', 25.2048, 55.2708, 'Asia/Dubai'],
};

// ---------- argument parsing ----------
function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const key = a.slice(2);
    const eq = key.indexOf('=');
    if (eq >= 0) { out[key.slice(0, eq)] = key.slice(eq + 1); continue; }
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) out[key] = true;
    else { out[key] = next; i++; }
  }
  return out;
}
function normCity(s) { return String(s || '').toLowerCase().replace(/[\s_]+/g, '-').replace(/[^a-z0-9-]/g, ''); }

// ---------- locate sibling chart scripts ----------
function findChart(skill, skillsRoot) {
  const candidates = [];
  if (skillsRoot) candidates.push(path.join(skillsRoot, skill, 'scripts', 'chart.mjs'));
  candidates.push(
    path.resolve(__dirname, '..', '..', skill, 'scripts', 'chart.mjs'),
    path.resolve(__dirname, '..', skill, 'scripts', 'chart.mjs'),
    path.resolve(__dirname, '..', '..', 'skills', skill, 'scripts', 'chart.mjs'),
  );
  const home = os.homedir();
  for (const base of ['.agents/skills', '.config/opencode/skills', '.claude/skills', '.local/share/opencode/skills', '.codex/skills']) {
    candidates.push(path.join(home, base, skill, 'scripts', 'chart.mjs'));
  }
  for (const c of candidates) if (fs.existsSync(c)) return c;
  throw new Error('Cannot find ' + skill + '/scripts/chart.mjs. Install the astro plugin skills together or pass --skills-root <dir>. Tried:\n' + candidates.join('\n'));
}

function runChart(skill, args, skillsRoot) {
  const chart = findChart(skill, skillsRoot);
  const out = execFileSync(process.execPath, [chart, ...args, '--json'], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  return JSON.parse(out);
}

// =====================================================================
// Interpretation tables (deterministic text)
// =====================================================================

// ----- BaZi -----
const DM_TEXT = {
  Jia: ['ต้นไม้ใหญ่ — ตรงไปตรงมา มุ่งมั่น ผู้นำ ใจกว้าง', 'ดื้อและยืดหยุ่นน้อยเมื่อถูกบังคับ'],
  Yi: ['ไม้เลื้อย/หญ้า — อ่อนโยน ปรับตัว เอาตัวรอดเก่ง', 'คิดมากและพึ่งพาคนอื่นมากเกินไป'],
  Bing: ['ดวงอาทิตย์ — ร่าเริง ใจเปิด เผยแพร่ ตรงไปตรงมา', 'ร้อนแรงและรีบร้อน'],
  Ding: ['เทียน/ประกายไฟ — ละเอียดอ่อน มีจิตใจ ใส่ใจคน', 'อ่อนไหวและขี้กังวล'],
  Wu: ['ภูเขา — มั่นคง น่าเชื่อถือ รับผิดชอบ', 'หัวแข็งและเชื่องช้า'],
  Ji: ['ดินร่วน/ไร่นา — ยืดหยุ่น ปรับตัว เอาใจใส่', 'คิดมากและไม่กล้าตัดสิน'],
  Geng: ['เหล็ก/ดาบ — เด็ดขาด กล้าหาญ มีหลักการ', 'กระด้างและชอบเผชิญหน้า'],
  Xin: ['เครื่องประดับ — ละเอียด ประณีต มีรสนิยม', 'เปราะบางและหยิ่งในศักดิ์ศรี'],
  Ren: ['มหาสมุทร — กว้างขวาง ปรับตามสถานการณ์', 'ไร้ขอบเขต'],
  Gui: ['น้ำค้าง/ฝน — ละเอียด ลึกซึ้ง เมตตา', 'ขี้น้อยใจและเก็บกด'],
};
const TEN_GOD = {
  '比肩': ['Bi Jian เพื่อน/คู่แข่ง', 'ความเป็นตัวของตัวเอง เพื่อนพ้อง การทำงานอิสระ'],
  '劫財': ['Jie Cai ชิงทรัพย์', 'การแข่งขัน มิตรภาพผันผวน ระวังการใช้จ่าย/หุ้นส่วน'],
  '食神': ['Shi Shen อาหาร', 'ความคิดสร้างสรรค์ ความสุข การแสดงออก ศิลปะ การสอน'],
  '傷官': ['Shang Guan ทำลายขุนนาง', 'ความคิดนอกกรอบ ท้าทาย วาทศิลป์ นวัตกรรม ระวังปากกับผู้ใหญ่'],
  '偏財': ['Pian Cai ทรัพย์นอก', 'การค้า โอกาสระยะสั้น รายได้หลายทาง'],
  '正財': ['Zheng Cai ทรัพย์ใน', 'เงินเดือน ความมั่นคง ครอบครัว การเงินมีระเบียบ'],
  '七殺': ['Qi Sha อำนาจกดดัน', 'ความกล้า การแข่งขัน ผู้นำ ระวังความเครียด'],
  '正官': ['Zheng Guan ขุนนาง', 'วินัย เกียรติ ตำแหน่ง ราชการ/องค์กร กฎระเบียบ'],
  '偏印': ['Pian Yin ปัญญาเฉียบ', 'การเรียนรู้ลึก งานวิเคราะห์ งานเฉพาะทาง ญาณ'],
  '正印': ['Zheng Yin อุปถัมภ์', 'ความรู้ มารดา การศึกษา งานวิชาการ ที่ปรึกษา'],
};
const BAZI_BRANCH_PAIRS = {
  liuhe: [['子', '丑'], ['寅', '亥'], ['卯', '戌'], ['辰', '酉'], ['巳', '申'], ['午', '未']],
  chong: [['子', '午'], ['丑', '未'], ['寅', '申'], ['卯', '酉'], ['辰', '戌'], ['巳', '亥']],
  hai: [['子', '未'], ['丑', '午'], ['寅', '巳'], ['卯', '辰'], ['申', '亥'], ['酉', '戌']],
  sanhe: [[['申', '子', '辰'], 'Water'], [['亥', '卯', '未'], 'Wood'], [['寅', '午', '戌'], 'Fire'], [['巳', '酉', '丑'], 'Metal']],
};
const EL_TH = { Wood: 'ไม้', Fire: 'ไฟ', Earth: 'ดิน', Metal: 'ทอง', Water: 'น้ำ' };

function baziInteractions(pillars) {
  const brs = ['year', 'month', 'day', 'hour'].map((k) => pillars[k].branchCh);
  const has = (set, needed) => needed.every((n) => set.includes(n));
  const out = [];
  const uniq = [...new Set(brs)];
  for (const [a, b] of BAZI_BRANCH_PAIRS.liuhe) if (has(brs, [a, b])) out.push('六合 (Liu He): ' + a + '–' + b + ' — การรวมตัว ความร่วมมือ');
  for (const [a, b] of BAZI_BRANCH_PAIRS.chong) if (has(brs, [a, b])) out.push('六沖 (Liu Chong): ' + a + '–' + b + ' — ความขัดแย้ง/การเปลี่ยนแปลง');
  for (const [a, b] of BAZI_BRANCH_PAIRS.hai) if (has(brs, [a, b])) out.push('六害 (Liu Hai): ' + a + '–' + b + ' — ความระคายเคืองเล็กน้อย');
  for (const [trio, el] of BAZI_BRANCH_PAIRS.sanhe) {
    if (has(brs, trio)) out.push('三合 (San He): ' + trio.join('') + ' → ธาตุ' + (EL_TH[el] || el) + 'แรงขึ้น');
    else {
      for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
        const pair = [trio[i], trio[j]];
        if (has(brs, pair)) out.push('半合 (Ban He): ' + pair.join('') + ' → โน้มเอียงไปทางธาตุ' + (EL_TH[el] || el));
      }
    }
  }
  const counts = {}; for (const x of uniq) counts[x] = brs.filter((y) => y === x).length;
  for (const [k, v] of Object.entries(counts)) if (v >= 2) out.push('กิ่งซ้ำ: ' + k + ' × ' + v + ' — พลังของกิ่งนั้นเข้มข้นเป็นพิเศษ');
  return [...new Set(out)];
}

// ----- Western -----
const SIGN_STYLE = {
  Aries: 'กล้า ริเริ่ม ตรงไปตรงมา แข่งขัน', Taurus: 'มั่นคง สัมผัส ทรัพย์ ความสบาย อดทน', Gemini: 'สื่อสาร อยากรู้ หลายทางเลือก คล่องตัว',
  Cancer: 'ดูแล อุปถัมภ์ ครอบครัว ความรู้สึก', Leo: 'สร้างสรรค์ ภาคภูมิใจ ใจกว้าง ต้องการการยอมรับ', Virgo: 'ละเอียด วิเคราะห์ บริการ ปรับปรุง',
  Libra: 'สมดุล ความสัมพันธ์ ยุติธรรม สุนทรียะ', Scorpio: 'ลึกซึ้ง เข้มข้น ความจริง อำนาจ', Sagittarius: 'แสวงหาความหมาย เสรีภาพ การเดินทาง',
  Capricorn: 'เป้าหมาย ความรับผิดชอบ โครงสร้าง เวลา', Aquarius: 'ระบบใหม่ สังคม ความเป็นปัจเจก', Pisces: 'เห็นอกเห็นใจ จินตนาการ ขอบเขตบาง',
};
const HOUSE_DOMAIN = {
  1: 'ตัวตน ภาพลักษณ์ วิธีเริ่มต้น', 2: 'ทรัพย์สิน คุณค่าในตน การหารายได้', 3: 'การสื่อสาร พี่น้อง การเรียนรู้ระยะใกล้',
  4: 'ครอบครัว รากเหง้า บ้าน ความมั่นคงภายใน', 5: 'ความรักโรแมนติก ลูก ศิลปะ ความสนุก', 6: 'งานประจำ สุขภาพ กิจวัตร การบริการ',
  7: 'คู่สมรส หุ้นส่วน สัญญา การเผชิญหน้า', 8: 'ทรัพย์ร่วม วิกฤต ความใกล้ชิด การเกิดใหม่', 9: 'อุดมศึกษา ความเชื่อ การเดินทางไกล กฎหมาย',
  10: 'อาชีพ ชื่อเสียง เป้าหมายสาธารณะ', 11: 'เพื่อน กลุ่ม เครือข่าย ความหวัง', 12: 'โลกภายใน ความฝัน สิ่งซ่อนเร้น การปล่อยวาง',
};
const PLANET_TH = { Sun: 'อาทิตย์', Moon: 'จันทร์', Mercury: 'พุธ', Venus: 'ศุกร์', Mars: 'อังคาร', Jupiter: 'พฤหัสบดี', Saturn: 'เสาร์', Uranus: 'ยูเรนัส', Neptune: 'เนปจูน', Pluto: 'พลูโต' };
const SIGN_TH = { Aries: 'เมษ', Taurus: 'พฤษภ', Gemini: 'เมถุน', Cancer: 'กรกฎ', Leo: 'สิงห์', Virgo: 'กันย์', Libra: 'ตุล', Scorpio: 'พิจิก', Sagittarius: 'ธนู', Capricorn: 'มังกร', Aquarius: 'กุมภ์', Pisces: 'มีน' };
const ASC_RULER = { Aries: 'Mars', Taurus: 'Venus', Gemini: 'Mercury', Cancer: 'Moon', Leo: 'Sun', Virgo: 'Mercury', Libra: 'Venus', Scorpio: 'Mars', Sagittarius: 'Jupiter', Capricorn: 'Saturn', Aquarius: 'Saturn', Pisces: 'Jupiter' };
const ASPECT_MEANING = {
  Conjunction: 'หลอมรวม สองพลังทำงานเป็นหนึ่งเดียวกัน', Opposition: 'ตึงเครียดแบบขั้ว ต้องสร้างสมดุลระหว่างสองด้าน', Trine: 'ไหลลื่น พรสวรรค์ที่ใช้ง่าย',
  Square: 'ตึงเครียดแบบลงมือ ผลักให้เติบโต', Sextile: 'โอกาส/ความสามารถที่ต้องลงมือจึงเกิดผล', Quincunx: 'ปรับตัว สองด้านไม่เข้าใจกัน ต้องดูแล',
  Semisextile: 'โน้ตเสริม/จุดที่ต้องประสาน', Semisquare: 'แรงรบกวนเล็กน้อย', Sesquiquadrate: 'แรงรบกวนที่ต้องจัดการ',
};

// ----- Vedic -----
const RASHI_TEXT = {
  Aries: 'กล้า ริเริ่ม ตรงไปตรงมา', Taurus: 'มั่นคง อดทน รักสบาย', Gemini: 'สื่อสาร ช่างคิด หลายบทบาท', Cancer: 'อ่อนไหว ดูแล ครอบครัว',
  Leo: 'ภาคภูมิ ผู้นำ สร้างสรรค์', Virgo: 'ละเอียด วิเคราะห์ รับใช้', Libra: 'สมดุล ความสัมพันธ์ ยุติธรรม', Scorpio: 'ลึกซึ้ง เข้มข้น ปกปิด',
  Sagittarius: 'แสวงหาความจริง อุดมคติ', Capricorn: 'มุ่งเป้า รับผิดชอบ อดทน', Aquarius: 'คิดนอกกรอบ เพื่อสังคม', Pisces: 'เมตตา จินตนาการ ศรัทธา',
};
const BHAVA_TEXT = {
  1: 'ตัวตน ร่างกาย ลักษณะนิสัย', 2: 'ทรัพย์สิน ครอบครัว คำพูด การกิน', 3: 'พี่น้อง ความกล้า การสื่อสาร ความพยายาม', 4: 'มารดา บ้าน ที่ดิน ความสุขใจ การศึกษาเบื้องต้น',
  5: 'บุตร ความคิดสร้างสรรค์ ความรัก โชค', 6: 'อุปสรรค หนี้สิน ศัตรู สุขภาพ การบริการ', 7: 'คู่ครอง หุ้นส่วน การพบปะสาธารณะ', 8: 'การเปลี่ยนแปลง ทรัพย์ร่วม ความลับ อายุขัย',
  9: 'บิดา ครู ความเชื่อ การเดินทางไกล โชค', 10: 'อาชีพ ชื่อเสียง ภารกิจสาธารณะ', 11: 'รายได้ เครือข่าย ความปรารถนาที่สำเร็จ', 12: 'การสูญเสีย การปล่อยวาง ต่างแดน จิตวิญญาณ',
};
const GRAHA_TEXT = {
  Sun: ['อาทิตย์ Surya', 'ตัวตน อำนาจ บิดา สุขภาพพื้นฐาน'], Moon: ['จันทร์ Chandra', 'อารมณ์ ความคิด ความผูกพัน มารดา'], Mars: ['อังคาร Mangala', 'แรงขับ ความกล้า ที่ดิน พี่น้องชาย'],
  Mercury: ['พุธ Budha', 'การค้า การเรียนรู้ ภาษา คณิต'], Jupiter: ['พฤหัสบดี Guru', 'ปัญญา จริยธรรม บุตร ทรัพย์ การเติบโต'], Venus: ['ศุกร์ Shukra', 'คู่ครอง ความงาม ความสุข ทรัพย์สิน'],
  Saturn: ['เสาร์ Shani', 'ความรับผิดชอบ ความยากลำบาก วัยชรา'], Rahu: ['ราหู', 'ความทะเยอทะยาน สิ่งแปลกใหม่ ต่างแดน'], Ketu: ['เกตุ', 'การปล่อยวาง ปัญญาญาณ อดีตกรรม'],
};
const NAK_KEYWORD = {
  Ashwini: 'เริ่มต้น รวดเร็ว บำบัด', Bharani: 'แบกรับ ความปรารถนา ความรับผิดชอบ', Krittika: 'เฉียบคม กล้า ตัดขาด', Rohini: 'เสน่ห์ สร้างสรรค์ วัตถุ',
  Mrigashira: 'ค้นหา อยากรู้ ไม่หยุดนิ่ง', Ardra: 'พายุ การเปลี่ยนแปลง ความคิดลึก', Punarvasu: 'ฟื้นฟู กลับมาใหม่ เมตตา', Pushya: 'เลี้ยงดู ภักดี รับผิดชอบ',
  Ashlesha: 'พันเกี่ยว วิเคราะห์ ลึกซึ้ง', Magha: 'บรรพบุรุษ เกียรติ อำนาจ', 'Purva Phalguni': 'สนุก ศิลปะ ความสุข', 'Uttara Phalguni': 'ซื่อสัตย์ ช่วยเหลือ สัญญา',
  Hasta: 'ฝีมือ ละเอียด เฉลียวฉลาด', Chitra: 'ออกแบบ สร้างสรรค์ สวยงาม', Swati: 'อิสระ การค้า การปรับตัว', Vishakha: 'มุ่งเป้า ทะเยอทะยาน แตกแขนง',
  Anuradha: 'ภักดี มิตรภาพ ความต่อเนื่อง', Jyeshtha: 'อาวุโส ปกป้อง ผู้นำ', Mula: 'รากเหง้า ค้นหาความจริง รื้อใหม่', 'Purva Ashadha': 'ไม่ยอมแพ้ ความเชื่อมั่น',
  'Uttara Ashadha': 'ชัยชนะ วินัย ความรับผิดชอบ', Shravana: 'ฟัง เรียนรู้ เชื่อมโยง', Dhanishta: 'ทรัพย์ ดนตรี กลุ่ม', Shatabhisha: 'บำบัด ความลับ วิทยาศาสตร์',
  'Purva Bhadrapada': 'เข้มข้น เปลี่ยนแปลง จิตวิญญาณ', 'Uttara Bhadrapada': 'สงบ ลึกซึ้ง เมตตา', Revati: 'ผู้นำทาง การเดินทาง จุดจบ',
};
const YOGA_TEXT = {
  'Gajakesari Yoga': 'พฤหัสบดีในภพเชิงมุม (1/4/7/10) จากจันทร์ — ปัญญา เกียรติยศ ชื่อเสียง',
  'Budhaditya Yoga': 'อาทิตย์ + พุธราศีเดียวกัน — สติปัญญา การสื่อสาร การเรียนรู้',
  'Chandra-Mangala Yoga': 'จันทร์ + อังคารราศีเดียวกัน — แรงขับ การหาเงิน ความเข้มข้นทางอารมณ์',
  'Sunapha Yoga': 'ดาวในภพ 2 จากจันทร์ — จิตใจเอื้อเฟื้อ การพึ่งพาตนเอง',
  'Anapha Yoga': 'ดาวในภพ 12 จากจันทร์ — ความพอเพียง การปลีกวิเวก',
  'Durudhara Yoga': 'ดาวทั้งภพ 2 และ 12 จากจันทร์ — ทั้งการสะสมและการปล่อยวาง',
  'Kemadruma (possible)': 'ไม่มีดาวในภพ 2/12 จากจันทร์ — ต้องตรวจเงื่อนไขยกเว้นก่อนสรุป',
};

// ----- Human Design -----
const HD_TYPE = {
  Generator: ['พลังงานชีวิตแบบเปิดกว้าง ต้องตอบสนองต่อสิ่งที่เข้ามา', 'Satisfaction (พึงพอใจ)', 'Frustration (หงุดหงิด)'],
  'Manifesting Generator': ['พลังงานรวดเร็ว หลายความสนใจ ต้องตอบสนองแล้วจึงลงมือ', 'Satisfaction (พึงพอใจ)', 'Frustration (หงุดหงิด)'],
  Manifestor: ['ผู้เริ่มต้น พลังปิด ลงมือเองก่อนแจ้งให้ผู้อื่นรู้', 'Peace (สงบ)', 'Anger (โกรธ)'],
  Projector: ['ผู้มองเห็น/แนะแนวทาง ต้องรอคำเชิญหรือการยอมรับ', 'Success (สำเร็จ)', 'Bitterness (ขมขื่น)'],
  Reflector: ['กระจกสะท้อนสภาพแวดล้อม ต้องรอรอบจันทร์ ~28 วัน', 'Surprise (ประหลาดใจ)', 'Disappointment (ผิดหวัง)'],
};
const HD_AUTHORITY = {
  Emotional: 'อารมณ์ (Solar Plexus) — รอผ่านคลื่นอารมณ์ให้ชัดเจนก่อนตัดสินใจ ไม่ตัดสินใจที่จุดสูง/ต่ำสุด',
  Sacral: 'ซาครัล — ตอบสนองทันทีต่อสิ่งที่เข้ามา (เสียง/ความรู้สึกในท้อง) ไม่ใช่ความคิด',
  Splenic: 'ม้าม — สัญชาตญาณวูบแรกในขณะนั้น เงียบและครั้งเดียว',
  Ego: 'อัตตา (Heart) — ตัดสินจากความมุ่งมั่น/สิ่งที่พูดแล้วรักษาได้',
  'Self-Projected': 'ตัวตน (G) — พูดออกมาเพื่อฟังเสียงตัวเองกับคนที่ไว้ใจ',
  'Mental / Outer': 'สภาพแวดล้อม/คนอื่นสะท้อน — ไม่มีอำนาจภายใน ต้องรอความชัดเจน',
  Lunar: 'จันทรคติ — รอรอบจันทร์ ~28 วันก่อนตัดสินใจเรื่องใหญ่',
};
const HD_PROFILE = {
  '1/3': 'นักสืบ/ผู้ทดลอง — ต้องหาข้อมูลก่อน แล้วเรียนรู้ผ่านการลองผิดลองถูก',
  '1/4': 'นักสืบ/นักเครือข่าย — ข้อมูลแน่น + โอกาสผ่านคนรู้จัก',
  '2/4': 'ฤๅษี/นักเครือข่าย — พรสวรรค์ที่เรียกใช้เมื่อถูกขอ + ความสัมพันธ์',
  '2/5': 'ฤๅษี/ผู้แก้ปัญหา — ถูกเรียกใช้ในวิกฤต ต้องระวังภาพลักษณ์',
  '3/5': 'ผู้ทดลอง/ผู้แก้ปัญหา — เรียนรู้จากการลอง + แบกความคาดหวัง',
  '3/6': 'ผู้ทดลอง/แบบอย่าง — สามช่วงชีวิต: ลอง (0–30), ถอนตัวสร้างบ้าน (30–50), แบบอย่าง (50+)',
  '4/6': 'นักเครือข่าย/แบบอย่าง — โอกาสผ่านเครือข่าย + ค่อย ๆ เป็นแบบอย่าง (สามช่วงชีวิตแบบ 6)',
  '4/1': 'Juxtaposition — นักเครือข่าย/นักสืบ ต้องลงลึกก่อน',
  '5/1': 'ผู้แก้ปัญหา/นักสืบ — ภาพลักษณ์ผู้ช่วย + ต้องมีข้อมูลรองรับ',
  '5/2': 'ผู้แก้ปัญหา/พรสวรรค์ — ถูกเรียกใช้ + ต้องมีพื้นที่ส่วนตัว',
  '6/2': 'แบบอย่าง/พรสวรรค์ — สามช่วงชีวิต + พรสวรรค์ตามสัญชาตญาณ',
  '6/3': 'แบบอย่าง/ผู้ทดลอง — สามช่วงชีวิต + เรียนรู้จากการลอง',
};
const HD_CENTER = {
  Head: ['หัว (Head)', 'แรงบันดาลใจ คำถาม ความคิดสร้างสรรค์ที่มั่นคง', 'รับแรงบันดาลใจจากคนอื่น ระวังคิดไม่หยุด'],
  Ajna: ['อัชนา (Ajna)', 'วิธีคิด/ประมวลผลที่แน่นอน', 'ยืดหยุ่น คิดตามคนอื่น ระวังไม่มั่นใจในความคิดตน'],
  Throat: ['ลำคอ (Throat)', 'การสื่อสาร/การแสดงออกที่มั่นคง', 'แรงกดดันให้พูด/เรียกร้องความสนใจ'],
  G: ['ตัวตน (G)', 'ทิศทาง/ตัวตนที่มั่นคง', 'ค้นหาตัวเองผ่านสถานที่และคน'],
  Heart: ['หัวใจ/อัตตา (Heart)', 'เจตจำนง คุณค่า ความมุ่งมั่น', 'ต้องพิสูจน์คุณค่า ระวังสัญญาเกินตัว'],
  SolarPlexus: ['สุริยะประสาท (Solar Plexus)', 'อารมณ์เป็นคลื่น รู้สึกได้', 'รับอารมณ์คนอื่น ระวังหลีกเลี่ยงความขัดแย้ง'],
  Sacral: ['ซาครัล (Sacral)', 'พลังงานชีวิต/การทำงานต่อเนื่อง', 'ไม่มีพลังงานสำรองคงที่ รู้จักหยุดเมื่อหมด'],
  Spleen: ['ม้าม (Spleen)', 'สัญชาตญาณ สุขภาพ ภูมิคุ้มกัน', 'ระวังยึดติดสิ่งที่ไม่ดีต่อสุขภาพ/ไม่มั่นใจในสัญชาตญาณ'],
  Root: ['ราก (Root)', 'แรงขับ/ความกดดันที่ใช้สร้างแรง', 'รับความเร่งรีบจากคนอื่น ระวังรีบจนเกินพอดี'],
};
const HD_CHANNEL_THEME = {
  '1-8': 'แบบอย่าง/แรงบันดาลใจ', '2-14': 'ทิศทาง/พลังขับเคลื่อน', '3-60': 'การเปลี่ยนแปลง/ใหม่', '4-63': 'ตรรกะ/ตั้งข้อสงสัย', '5-15': 'จังหวะชีวิต/กระแส', '6-59': 'การสร้างชีวิตใหม่/ความใกล้ชิด',
  '7-31': 'ผู้นำทาง/อิทธิพล', '9-52': 'สมาธิ/จุดมุ่งเน้น', '10-20': 'ตื่นรู้/รักตัวเอง', '10-34': 'สำรวจ/ทำตามใจตน', '10-57': 'สัญชาตญาณ/รูปแบบสมบูรณ์', '11-56': 'อยากรู้/เล่าเรื่อง',
  '12-22': 'เปิดรับ/อารมณ์ศิลป์', '13-33': 'ประสบการณ์/การกลับบ้าน', '16-48': 'พรสวรรค์/ความเชี่ยวชาญ', '17-62': 'ตรรกะ/รายละเอียด', '18-58': 'การปรับปรุง/ความสุข', '19-49': 'ความต้องการ/หลักการ',
  '20-34': 'ลงมือทำ/เสน่ห์', '20-57': 'สัญชาตญาณขณะนั้น', '21-45': 'ควบคุม/บริหารทรัพยากร', '23-43': 'หยั่งรู้/โครงสร้าง', '24-61': 'ความคิดลึก/แรงบันดาลใจ', '25-51': 'กล้าหาญ/บริสุทธิ์',
  '26-44': 'การตลาด/สัญชาตญาณ', '27-50': 'ดูแล/คุณค่า', '28-38': 'นักสู้/ความหมาย', '29-46': 'การอุทิศ/ค้นพบ', '30-41': 'ความรู้สึก/จินตนาการ', '32-54': 'ความทะเยอทะยาน/การเปลี่ยน',
  '34-57': 'พลัง/สัญชาตญาณ', '35-36': 'ประสบการณ์/อารมณ์', '37-40': 'ชุมชน/ข้อตกลง', '39-55': 'อารมณ์/จิตวิญญาณ', '42-53': 'การเติบโต/ความเป็นผู้ใหญ่', '47-64': 'ความคิดนามธรรม/ความสับสน',
};
const GATE_KEYWORD = {
  1: 'สร้างสรรค์', 2: 'ทิศทางตน', 3: 'ความเป็นระเบียบ', 4: 'คำตอบ', 5: 'จังหวะคงที่', 6: 'เสียดทาน', 7: 'บทบาท', 8: 'การมีส่วนร่วม', 9: 'จุดมุ่งเน้น', 10: 'พฤติกรรมตน',
  11: 'ไอเดีย', 12: 'ความระวัง', 13: 'ผู้ฟัง', 14: 'พลังทักษะ', 15: 'ความสุดขั้ว', 16: 'ทักษะ', 17: 'ความคิดเห็น', 18: 'การแก้ไข', 19: 'ความต้องการ', 20: 'ปัจจุบันขณะ',
  21: 'ล่า/ควบคุม', 22: 'เปิดรับ', 23: 'กลืนรวม', 24: 'หาเหตุผล', 25: 'ความบริสุทธิ์', 26: 'ฝึกฝน', 27: 'การหล่อเลี้ยง', 28: 'ผู้เล่น', 29: 'ความเพียร', 30: 'ความรู้สึก',
  31: 'การนำ', 32: 'ความต่อเนื่อง', 33: 'การถอย', 34: 'พลัง', 35: 'ความก้าวหน้า', 36: 'วิกฤต', 37: 'มิตรภาพ', 38: 'นักสู้', 39: 'ยั่วยุ', 40: 'ความโดดเดี่ยว',
  41: 'การหดตัว', 42: 'การเติบโต', 43: 'ความหยั่งรู้', 44: 'ความตื่นตัว', 45: 'ผู้รวบรวม', 46: 'ความมุ่งมั่น', 47: 'การตระหนัก', 48: 'ความลึก', 49: 'หลักการ', 50: 'คุณค่า',
  51: 'ความสั่นสะเทือน', 52: 'ความนิ่ง', 53: 'การพัฒนา', 54: 'ความทะเยอทะยาน', 55: 'จิตใจ', 56: 'นักเดินทาง', 57: 'สัญชาตญาณ', 58: 'พลังชีวิต', 59: 'ความใกล้ชิด', 60: 'การยอมรับ',
  61: 'ความลึกลับ', 62: 'รายละเอียด', 63: 'ความสงสัย', 64: 'ความสับสน',
};

// =====================================================================
// Rendering helpers
// =====================================================================
const pct = (n, d = 2) => Number(n).toFixed(d);
function hasAspect(w, a, b, name) {
  return w.aspects.some((x) => x.aspect === name && ((x.a === a && x.b === b) || (x.a === b && x.b === a)));
}
function fmtDate(iso) { return String(iso).slice(0, 10); }
function bGodSetSummary(b) {
  const m = { '食神': '食神 (สร้างสรรค์/สอน)', '傷官': '傷官 (นอกกรอบ/วาทศิลป์)', '正印': '正印 (ความรู้/ที่ปรึกษา)', '偏印': '偏印 (ปัญญาเฉพาะทาง)', '正財': '正財 (มั่นคง)', '偏財': '偏財 (การค้า)', '正官': '正官 (วินัย/ตำแหน่ง)', '七殺': '七殺 (กล้า/ผู้นำ)', '比肩': '比肩 (พึ่งตน)', '劫財': '劫財 (แข่งขัน)' };
  const out = [];
  for (const k of ['year', 'month', 'day', 'hour']) { if (b.pillars[k].stemGod && m[b.pillars[k].stemGod]) out.push(m[b.pillars[k].stemGod]); }
  return out;
}

// =====================================================================
// Section builders
// =====================================================================
function sectionBaZi(b) {
  const L = [];
  const p = b.pillars;
  const dm = b.dayMaster;
  const dmTxt = DM_TEXT[dm.py] || ['', ''];
  const els = Object.entries(b.elements.visible).map(([k, v]) => k + ' ' + v).join(', ');
  const hid = Object.entries(b.elements.hidden).map(([k, v]) => k + ' ' + v).join(', ');
  L.push('## 1. BaZi — สี่เสาและธาตุเจ้าชะตา');
  L.push('');
  L.push('- **สี่เสา:** ปี **' + p.year.text + '** (' + p.year.stemPy + ' ' + p.year.branchPy + ', ' + p.year.branchAnimal + ') · เดือน **' + p.month.text + '** (' + p.month.stemPy + ' ' + p.month.branchPy + ') · วัน **' + p.day.text + '** (' + p.day.stemPy + ' ' + p.day.branchPy + ') · ชั่วยาม **' + p.hour.text + '** (' + p.hour.stemPy + ' ' + p.hour.branchPy + ')');
  L.push('- **Day Master:** ' + dm.ch + ' ' + dm.py + ' (' + dm.polarity + ' ' + dm.element + ' / ' + EL_TH[dm.element] + ') · **กำลังเจ้าชะตา (heuristic):** ' + b.elements.strengthHeuristic + ' (คะแนน ' + b.elements.supportScore + ', ฤดูกาลเกื้อหนุน: ' + (b.elements.seasonalSupport ? 'ใช่' : 'ไม่ใช่') + ') · ธาตุเกื้อหนุน: ' + b.elements.favorableHeuristic.join(', '));
  L.push('- **ธาตุ:** visible — ' + els + ' | hidden — ' + hid);
  L.push('- **Ten Gods บนก้าน:** ปี ' + p.year.stemGod + ' · เดือน ' + p.month.stemGod + ' · วัน ' + p.day.stemGod + ' · ชั่วยาม ' + p.hour.stemGod + ' | กิ่งหลัก: ปี ' + p.year.branchGod + ' · เดือน ' + p.month.branchGod + ' · วัน ' + p.day.branchGod + ' · ชั่วยาม ' + p.hour.branchGod);
  L.push('- **ฤดูกาล:** เดือนที่ ' + b.monthOrder + ' (' + b.monthName + ') · Jie ก่อนเกิด ' + b.solarTerm.currentJie.local + ' · Jie ถัดไป ' + b.solarTerm.nextJie.local);
  L.push('- **Da Yun:** ' + (b.luck ? (b.luck.forward ? 'ไปข้างหน้า (順行)' : 'ย้อนหลัง (逆行)') + ' · เริ่มอายุ ' + b.luck.startAgeText : 'ไม่ได้ระบุเพศ — ไม่มีส่วน Da Yun'));
  if (b.luck) {
    const cur = b.luck.cycles.find((c) => c.current) || b.luck.cycles[0];
    L.push('- **รอบปัจจุบัน:** ' + cur.text + ' (' + cur.stemPy + ' ' + cur.branchPy + ') อายุ ' + pct(cur.ageStart, 1) + '–' + pct(cur.ageStart + 10, 1) + ' ปี (' + fmtDate(cur.startDate) + ' → ' + fmtDate(cur.endDate) + ') — Ten God: ' + cur.stemGod + ' / ' + cur.branchGod);
  }
  L.push('- **ปีจุบัน (Li Chun ' + b.annual.year + '):** ' + b.annual.pillar.text + ' (' + b.annual.pillar.stemPy + ' ' + b.annual.pillar.branchPy + ') — Ten God (stem): ' + b.annual.pillar.stemGod);
  L.push('');
  L.push('**ความหมายหลัก**');
  L.push('- **' + dm.py + ' Day Master:** ' + dmTxt[0] + ' — จุดที่ต้องระวัง: ' + dmTxt[1] + '.');
  const strengthTxt = b.elements.supportScore >= 5
    ? 'เจ้าชะตาแข็ง (Strong) — มีพลังธาตุเดียวกัน/ธาตุผลิตหนุนพอ จะรับมือกับความกดดันและทรัพย์/อำนาจได้ดี แต่ต้องระวังความดื้อ/ใช้พลังเกินจำเป็น'
    : b.elements.supportScore <= 3
      ? 'เจ้าชะตาอ่อน (Weak) — ไฟ/พลังภายในยังไม่พอสำหรับแรงกดดันจากภายนอก ต้องพึ่งพาความรู้ (印) และคนที่ไว้ใจ (比劫) เป็นหลัก ก่อนจะขยายตัว'
      : 'เจ้าชะตาค่อนข้างสมดุล — ปรับตัวได้ทั้งรับและรุก';
  L.push('- **กำลังเจ้าชะตา:** ' + strengthTxt + ' · ธาตุที่เกื้อหนุนตาม heuristic: ' + b.elements.favorableHeuristic.join(', '));
  const allGods = [];
  for (const k of ['year', 'month', 'day', 'hour']) { allGods.push(p[k].stemGod); for (const h of p[k].hidden) allGods.push(h.god); }
  const godCount = {}; for (const g of allGods) godCount[g] = (godCount[g] || 0) + 1;
  const topGods = Object.entries(godCount).sort((a, c) => c[1] - a[1]).slice(0, 4);
  L.push('- **Ten Gods เด่น:** ' + topGods.map(([g, n]) => g + ' ' + (TEN_GOD[g] ? '(' + TEN_GOD[g][0] + ') ×' + n : '')).join(' · '));
  for (const [g] of topGods.slice(0, 2)) if (TEN_GOD[g]) L.push('  - ' + TEN_GOD[g][0] + ': ' + TEN_GOD[g][1]);
  if (b.luck) {
    const cur = b.luck.cycles.find((c) => c.current) || b.luck.cycles[0];
    const g1 = TEN_GOD[cur.stemGod], g2 = TEN_GOD[cur.branchGod];
    L.push('- **Da Yun ปัจจุบัน:** ' + (g1 ? g1[0] + ' → ' + g1[1] : cur.stemGod) + ' | กิ่งรอบ: ' + (g2 ? g2[0] + ' → ' + g2[1] : cur.branchGod));
  }
  const a = TEN_GOD[b.annual.pillar.stemGod];
  L.push('- **ปีนี้ (annual):** ' + (a ? a[0] + ' → ' + a[1] : b.annual.pillar.stemGod));
  const inter = baziInteractions(p);
  if (inter.length) { L.push('- **ปฏิสัมพันธ์ของกิ่ง (Branch interactions):**'); for (const x of inter) L.push('  - ' + x); }
  L.push('- _heuristic นี้พิจารณาแค่ธาตุ 8 ตัว + ฤดูกาล ไม่ได้แทนการวิเคราะห์格局/用神 แบบมืออาชีพ_');
  return L;
}

function sectionVedic(v) {
  const L = [];
  const lag = v.lagna;
  const lagLord = v.planets.find((p) => p.name === lag.lord);
  const moon = v.planets.find((p) => p.name === 'Moon');
  const sun = v.planets.find((p) => p.name === 'Sun');
  L.push('## 2. Vedic — ลัคนา จันทร์ และทศา');
  L.push('');
  L.push('- **ลัคนา:** ' + lag.sign + ' (' + lag.signTh + ') ' + pct(lag.degInSign, 2) + '° · ลัคนาธิปติ **' + lag.lord + '** · Lagna Nakshatra: ' + lag.nakshatra + ' pada ' + lag.pada);
  L.push('- **จันทร์ราศี:** ' + v.moonSign + ' (' + v.moonSignTh + ') · **Janma Nakshatra:** ' + v.janmaNakshatra.name + ' (' + v.janmaNakshatra.nameTh + ') pada ' + v.janmaNakshatra.pada + ' — เจ้าเรือนนักษัตร: ' + v.janmaNakshatra.lord);
  L.push('- **Ayanamsa:** Lahiri ≈ ' + pct(v.ayanamsa, 4) + '° · Whole-sign houses · Node: ' + v.input.node + ' · as-of: ' + v.input.asOf);
  L.push('');
  L.push('| ดาว | ราศี (D1) | องศา | ภพ | นักษัตร/ฤกษ์ | D9 Navamsa | หมายเหตุ |');
  L.push('| --- | --- | --- | --- | --- | --- | --- |');
  for (const p of v.planets) {
    L.push('| ' + p.name + ' (' + p.nameTh + ') | ' + p.sign + ' (' + p.signTh + ') | ' + pct(p.degInSign, 2) + '° | ' + p.house + ' | ' + p.nakshatra + ' pada ' + p.pada + ' | ' + p.navamsaSign + ' | ' + (p.retrograde ? 'R ℞' : '') + (p.vargottama ? ' Vargottama' : '') + ' |');
  }
  L.push('');
  L.push('**ความหมายหลัก**');
  L.push('- **ลัคนา ' + lag.sign + ':** ' + (RASHI_TEXT[lag.sign] || '') + ' — ลัคนาธิปติ ' + lag.lord + ' อยู่ในภพ ' + lagLord.house + ' (' + lagLord.sign + ') → ' + (BHAVA_TEXT[lagLord.house] || '') + '; ' + (GRAHA_TEXT[lag.lord] ? GRAHA_TEXT[lag.lord][1] : '') + ' เป็นตัวขับเคลื่อนชีวิต');
  L.push('- **จันทร์ในภพ ' + moon.house + ' (' + moon.sign + ', ' + moon.nakshatra + '):** ' + (NAK_KEYWORD[moon.nakshatra] || '') + ' — จิตใจ/อารมณ์ผูกกับ ' + (BHAVA_TEXT[moon.house] || ''));
  L.push('- **อาทิตย์ในภพ ' + sun.house + ' (' + sun.sign + ', ' + sun.nakshatra + '):** ' + (NAK_KEYWORD[sun.nakshatra] || '') + ' — ตัวตน/อำนาจผูกกับ ' + (BHAVA_TEXT[sun.house] || ''));
  const strong = v.planets.filter((p) => p.vargottama).map((p) => p.name + ' (Vargottama ภพ ' + p.house + ')');
  if (strong.length) L.push('- **ดาวแข็งแกร่ง (Vargottama):** ' + strong.join(', '));
  const dusthana = v.planets.filter((p) => [6, 8, 12].includes(p.house)).map((p) => p.name + ' ภพ ' + p.house);
  if (dusthana.length) L.push('- **ดาวในภพ 6/8/12 (Dusthana):** ' + dusthana.join(', ') + ' → ชีวิตมีมิติของความท้าทาย การเปลี่ยนแปลง และการปล่อยวาง');
  for (const y of v.yogas) L.push('- **' + y.name + ':** ' + (YOGA_TEXT[y.name] || y.note));
  L.push('');
  const d = v.dasha;
  L.push('- **ทศาเริ่มต้น:** ' + d.startLord + ' · คงเหลือแรกเกิด ' + pct(d.balanceYears, 2) + ' ปี');
  if (d.currentMD) {
    const mdl = d.currentMD.lord, adl = d.currentAD ? d.currentAD.lord : null;
    L.push('- **ทศาปัจจุบัน (ณ ' + v.input.asOf + '):** ' + mdl + ' มหาทศา (' + fmtDate(d.currentMD.start) + ' → ' + fmtDate(d.currentMD.end) + ')' + (d.currentAD ? ' / ' + adl + ' อันตรทศา (' + fmtDate(d.currentAD.start) + ' → ' + fmtDate(d.currentAD.end) + ')' : ''));
    const mp = v.planets.find((p) => p.name === mdl);
    const ap = adl ? v.planets.find((p) => p.name === adl) : null;
    if (mp) L.push('  - เจ้าทศา ' + mdl + ' อยู่ในภพ ' + mp.house + ' (' + mp.sign + ') → ธีมช่วงเวลาหลัก: ' + (BHAVA_TEXT[mp.house] || '') + ' (' + (NAK_KEYWORD[mp.nakshatra] || '') + ')');
    if (ap) L.push('  - อันตรทศา ' + adl + ' อยู่ในภพ ' + ap.house + ' (' + ap.sign + ') → ตัวขยาย/ตัวแทน: ' + (BHAVA_TEXT[ap.house] || ''));
    const next = d.currentMD.antardashas.find((a2) => new Date(a2.start).getTime() > new Date(v.input.asOf + 'T12:00:00Z').getTime());
    if (next) L.push('  - อันตรทศาถัดไป: ' + next.lord + ' (' + fmtDate(next.start) + ' → ' + fmtDate(next.end) + ')');
  }
  L.push('');
  L.push('_Ayanamsa Lahiri เป็นสูตรประมาณ (±~30″) · โยคะเป็นการตรวจเบื้องต้น · ทศาใช้ปี 365.2425 วัน_');
  return L;
}

function sectionWestern(w) {
  const L = [];
  const by = Object.fromEntries(w.planets.map((p) => [p.name, p]));
  const sun = by.Sun, moon = by.Moon;
  const asc = w.points.find((p) => p.name === 'ASC');
  const mc = w.points.find((p) => p.name === 'MC');
  const rulerName = ASC_RULER[asc.sign];
  const ruler = by[rulerName];
  L.push('## 3. Western — Big 3 และโครงสร้างจิตใจ');
  L.push('');
  L.push('- **Sun:** ' + sun.sign + ' (' + SIGN_TH[sun.sign] + ') ' + pct(sun.degInSign, 2) + '° ' + (sun.retrograde ? '℞ ' : '') + 'ภพ ' + sun.house + ' · ' + sun.dignity);
  L.push('- **Moon:** ' + moon.sign + ' (' + SIGN_TH[moon.sign] + ') ' + pct(moon.degInSign, 2) + '° ภพ ' + moon.house);
  L.push('- **ASC:** ' + asc.sign + ' (' + SIGN_TH[asc.sign] + ') ' + pct(asc.degInSign, 2) + '° · **MC:** ' + mc.sign + ' ' + pct(mc.degInSign, 2) + '° · ระบบเรือน: ' + w.houseSystem + ' · ' + (w.dayChart ? 'Day chart' : 'Night chart'));
  L.push('- **ธาตุ:** ' + Object.entries(w.elementCounts).map(([k, n]) => k + ' ' + n).join(', ') + ' · **โหมด:** ' + Object.entries(w.modeCounts).map(([k, n]) => k + ' ' + n).join(', '));
  L.push('');
  L.push('| ดาว | ราศี | องศา | ภพ | ความเร็ว °/วัน | Dignity |');
  L.push('| --- | --- | --- | --- | --- | --- |');
  for (const p of w.planets) L.push('| ' + p.name + ' (' + PLANET_TH[p.name] + ') | ' + p.sign + ' (' + p.signTh + ') | ' + pct(p.degInSign, 2) + '° | ' + p.house + ' | ' + (p.speed >= 0 ? '+' : '') + pct(p.speed, 3) + (p.retrograde ? ' ℞' : '') + ' | ' + p.dignity + ' |');
  L.push('');
  L.push('**ความหมายหลัก**');
  L.push('- **อาทิตย์ในราศี ' + sun.sign + ' ภพ ' + sun.house + ':** ' + (SIGN_STYLE[sun.sign] || '') + ' — แก่นตัวตนผูกกับ ' + (HOUSE_DOMAIN[sun.house] || '') + (sun.dignity !== '—' ? ' (' + sun.dignity + ')' : ''));
  L.push('- **จันทร์ในราศี ' + moon.sign + ' ภพ ' + moon.house + ':** ' + (SIGN_STYLE[moon.sign] || '') + ' — ความต้องการทางใจผูกกับ ' + (HOUSE_DOMAIN[moon.house] || ''));
  L.push('- **ลัคนา ' + asc.sign + ':** ' + (SIGN_STYLE[asc.sign] || '') + ' — หน้ากาก/วิธีเข้าโลก; เจ้าของลัคนาคือ ' + rulerName + ' อยู่ในภพ ' + (ruler ? ruler.house + ' (' + ruler.sign + ', ' + ruler.dignity + ')' : '—'));
  const tight = w.aspects.filter((a) => ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars'].includes(a.a) || ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars'].includes(a.b)).slice(0, 14);
  L.push('- **มุมสัมพันธ์สำคัญ (เรียงตาม orb):**');
  for (const a of tight) L.push('  - ' + a.a + ' ' + a.aspect + ' ' + a.b + ' (orb ' + pct(a.orb) + '°) — ' + (ASPECT_MEANING[a.aspect] || ''));
  const retro = w.planets.filter((p) => p.retrograde).map((p) => p.name);
  if (retro.length) L.push('- **Retrograde:** ' + retro.join(', ') + ' → พลังงานที่แสดงออกภายในมากขึ้น ต้องทบทวน/ย้อนกลับมา');
  const dign = w.planets.filter((p) => p.dignity !== '—').map((p) => p.name + ': ' + p.dignity);
  if (dign.length) L.push('- **Dignity:** ' + dign.join(' · '));
  const houseGroups = {};
  for (const p of w.planets) { (houseGroups[p.house] = houseGroups[p.house] || []).push(p.name); }
  const crowded = Object.entries(houseGroups).filter(([, arr]) => arr.length >= 2).sort((a, c) => c[1].length - a[1].length);
  if (crowded.length) L.push('- **เรือนหนาแน่น:** ' + crowded.map(([h, arr]) => 'ภพ ' + h + ' (' + (HOUSE_DOMAIN[h] || '') + '): ' + arr.join(', ')).join(' | '));
  L.push('');
  L.push('_Tropical zodiac · astronomy-engine ~1′ · ไม่รวม Chiron/ดาวเคราะห์น้อย_');
  return L;
}

function sectionHD(h) {
  const L = [];
  L.push('## 4. Human Design — พลังงานและการตัดสินใจ');
  L.push('');
  L.push('- **Type:** **' + h.type + '** · **Strategy:** ' + h.strategy + ' · **Authority:** **' + h.authority + '**');
  L.push('- **Profile:** **' + h.profile + '** · **Definition:** ' + h.definition + ' · **Cross:** ' + h.incarnationCross.angle + ' — P Sun ' + h.incarnationCross.gates.personalitySun + ' / P Earth ' + h.incarnationCross.gates.personalityEarth + ' · D Sun ' + h.incarnationCross.gates.designSun + ' / D Earth ' + h.incarnationCross.gates.designEarth);
  L.push('- **Signature:** ' + h.signature + ' · **Not-Self:** ' + h.notSelf);
  L.push('- **เวลา Design (สุริยะ −88°):** ' + h.designTime.local + ' · Node: ' + h.input.node);
  L.push('- **ศูนย์กำหนด (' + h.definedCenters.length + '):** ' + (h.definedCenters.length ? h.definedCenters.map((c) => HD_CENTER[c][0]).join(', ') : '— ไม่มี (Reflector)'));
  L.push('- **ศูนย์เปิด (' + h.openCenters.length + '):** ' + h.openCenters.map((c) => HD_CENTER[c][0]).join(', '));
  L.push('- **ช่องทางที่กำหนด (' + h.definedChannels.length + '):** ' + (h.definedChannels.length ? h.definedChannels.map((c) => c.gates.join('-') + ' ' + c.name + ' (' + (HD_CHANNEL_THEME[c.gates.join('-')] || '') + ')').join(' · ') : '— ไม่มี'));
  L.push('');
  const typeTxt = HD_TYPE[h.type] || ['', '', ''];
  const authKey = Object.keys(HD_AUTHORITY).find((k) => h.authority.startsWith(k)) || '';
  L.push('**ความหมายหลัก**');
  L.push('- **' + h.type + ':** ' + typeTxt[0] + ' — Signature: ' + typeTxt[1] + ' / Not-Self: ' + typeTxt[2]);
  if (authKey) L.push('- **Authority (' + authKey + '):** ' + HD_AUTHORITY[authKey]);
  L.push('- **Profile ' + h.profile + ':** ' + (HD_PROFILE[h.profile] || ''));
  for (const c of h.definedChannels) L.push('- **ช่องทาง ' + c.gates.join('-') + ' ' + c.name + ':** ' + (HD_CHANNEL_THEME[c.gates.join('-')] || c.name) + ' — ศูนย์ ' + HD_CENTER[c.centers[0]][0] + ' ↔ ' + HD_CENTER[c.centers[1]][0]);
  L.push('- **ศูนย์กำหนด:** ' + h.definedCenters.map((c) => HD_CENTER[c][0] + ' → ' + HD_CENTER[c][1]).join(' · '));
  L.push('- **ศูนย์เปิด (บทเรียน/จุดรับอิทธิพล):** ' + h.openCenters.map((c) => HD_CENTER[c][0] + ' → ' + HD_CENTER[c][2]).join(' · '));
  const sunGates = [h.personality.find((a) => a.body === 'Sun'), h.personality.find((a) => a.body === 'Earth'), h.design.find((a) => a.body === 'Sun'), h.design.find((a) => a.body === 'Earth')];
  L.push('- **ประตูแกน (Sun/Earth):** ' + sunGates.map((a) => a.kind + ' ' + a.gate + '.' + a.line + ' (' + (GATE_KEYWORD[a.gate] || '') + ')').join(' · '));
  const gateList = h.activeGates.map((g) => g.gate + ' ' + (GATE_KEYWORD[g.gate] || '') + ' [' + HD_CENTER[g.center][0].split(' ')[0] + ']').join(' · ');
  L.push('- **ประตูที่เปิดใช้งาน (' + h.activeGates.length + '):** ' + gateList);
  L.push('');
  L.push('_Gate wheel เริ่ม 2°00′ กุมภ์ = ประตู 41 · แต่ละประตูกว้าง 5.625° · ตรวจซ้ำด้วยซอฟต์แวร์ HD มาตรฐานหากเวลาเกิดคลาดเคลื่อน_');
  return L;
}

// =====================================================================
// Synthesis (rule-based)
// =====================================================================
function synthesize(b, v, w, h) {
  const byW = Object.fromEntries(w.planets.map((p) => [p.name, p]));
  const byV = Object.fromEntries(v.planets.map((p) => [p.name, p]));
  const asc = w.points.find((p) => p.name === 'ASC');
  const mc = w.points.find((p) => p.name === 'MC');
  const chSet = new Set(h.definedChannels.map((c) => c.gates.join('-')));
  const hasCh = (g) => chSet.has(g);
  const wIn = (names, houses) => w.planets.filter((p) => names.includes(p.name) && houses.includes(p.house));
  const bGodSet = new Set();
  for (const k of ['year', 'month', 'day', 'hour']) { bGodSet.add(b.pillars[k].stemGod); for (const hid of b.pillars[k].hidden) bGodSet.add(hid.god); }
  const vIn = (houses) => v.planets.filter((p) => houses.includes(p.house));
  const wgIn = (houses) => w.planets.filter((p) => houses.includes(p.house));

  const detectors = [
    {
      id: 'guide', title: 'ผู้แนะนำ/นักสื่อสารที่ต้องอาศัยความสัมพันธ์และจังหวะคำเชิญ',
      check() {
        const ev = [];
        if (hasCh('7-31')) ev.push(['HD', 'ช่องทาง 7-31 The Alpha (ผู้นำทาง/อิทธิพล)']);
        if (h.type === 'Projector') ev.push(['HD', 'Type Projector — ต้องรอคำเชิญ/การยอมรับ']);
        if (['Libra', 'Gemini', 'Sagittarius'].includes(mc.sign)) ev.push(['Western', 'MC ราศี ' + mc.sign + ' (' + (SIGN_STYLE[mc.sign] || '') + ')']);
        const wc = wIn(['Sun', 'Mercury', 'Jupiter'], [3, 7, 9]);
        if (wc.length) ev.push(['Western', wc.map((p) => p.name + ' ภพ ' + p.house).join(', ')]);
        if (['Sagittarius', 'Pisces', 'Gemini'].includes(v.lagna.sign) || [9, 5, 1].includes(byV.Jupiter.house)) ev.push(['Vedic', 'ลัคนา ' + v.lagna.sign + ' · Jupiter ภพ ' + byV.Jupiter.house]);
        const bg = [...bGodSet].filter((g) => ['食神', '傷官', '正印', '偏印'].includes(g));
        if (bg.length) ev.push(['BaZi', 'Ten Gods: ' + bg.join(', ') + ' (การแสดงออก/ความรู้)']);
        return ev;
      },
    },
    {
      id: 'energy', title: 'ไฟที่ต้องเติมจากความรู้และพื้นที่ส่วนตัว ไม่ใช่เครื่องผลิตพลังงานต่อเนื่อง',
      check() {
        const ev = [];
        if (b.elements.supportScore <= 3.5) ev.push(['BaZi', 'Day Master ' + b.dayMaster.py + ' ' + b.elements.strengthHeuristic + ' (คะแนน ' + b.elements.supportScore + ')']);
        if (!h.definedCenters.includes('Sacral')) ev.push(['HD', 'Sacral เปิด' + (h.type === 'Projector' ? ' + Projector' : '')]);
        if (hasAspect(w, 'Sun', 'Saturn', 'Opposition') || hasAspect(w, 'Sun', 'Saturn', 'Square')) ev.push(['Western', 'Sun–Saturn ' + (hasAspect(w, 'Sun', 'Saturn', 'Opposition') ? 'Opposition' : 'Square')]);
        else if ([1, 4, 7, 10].includes(byW.Saturn.house)) ev.push(['Western', 'Saturn ภพ ' + byW.Saturn.house]);
        const w12 = wgIn([12]);
        if (w12.length >= 2) ev.push(['Western', 'ดาวภพ 12: ' + w12.map((p) => p.name).join(', ')]);
        if ([12, 8].includes(byV.Moon.house)) ev.push(['Vedic', 'จันทร์ภพ ' + byV.Moon.house]);
        return ev;
      },
    },
    {
      id: 'depth', title: 'ความลึก/การเปลี่ยนแปลงภายในและการค้นหาความหมาย (Depth & Transformation)',
      check() {
        const ev = [];
        const vd = vIn([8, 12]);
        if (vd.length >= 2) ev.push(['Vedic', 'ดาวภพ 8/12: ' + vd.map((p) => p.name + ' ภพ ' + p.house).join(', ')]);
        const wd = wgIn([8, 12]);
        if (wd.length >= 2) ev.push(['Western', 'ดาวภพ 8/12: ' + wd.map((p) => p.name).join(', ')]);
        if ([1, 10, 4, 7].includes(byW.Pluto.house)) ev.push(['Western', 'Pluto ภพ ' + byW.Pluto.house + (byW.Pluto.house === 10 ? ' (ใกล้ MC = การแปลงสภาพในอาชีพ)' : '')]);
        if (b.elements.visible.Water + b.elements.hidden.Water >= 4) ev.push(['BaZi', 'ธาตุน้ำรวม ' + (b.elements.visible.Water + b.elements.hidden.Water) + ' (เจ็ดสังหาร/การไตร่ตรอง)']);
        if (h.activeGates.some((g) => g.gate === 43) && h.openCenters.includes('Ajna')) ev.push(['HD', 'ประตู 43 (หยั่งรู้) เปิด + Ajna เปิด']);
        return ev;
      },
    },
    {
      id: 'structure', title: 'วินัย โครงสร้าง และความรับผิดชอบ (Structure & Discipline)',
      check() {
        const ev = [];
        const earthMetal = b.elements.visible.Earth + b.elements.visible.Metal;
        if (earthMetal >= 4) ev.push(['BaZi', 'ธาตุดิน+ทอง (visible) ' + earthMetal + '/8']);
        if ((w.elementCounts.Earth || 0) >= 4 || byW.Saturn.dignity.startsWith('Domicile')) ev.push(['Western', 'ธาตุดิน ' + (w.elementCounts.Earth || 0) + ' · Saturn ' + byW.Saturn.sign + ' ' + byW.Saturn.dignity]);
        if (['Capricorn', 'Aquarius'].includes(byV.Saturn.sign) || [1, 2, 10].includes(byV.Saturn.house)) ev.push(['Vedic', 'เสาร์ในราศี ' + byV.Saturn.sign + ' ภพ ' + byV.Saturn.house]);
        if (h.definedCenters.includes('Heart') || h.definedCenters.includes('Root')) ev.push(['HD', 'ศูนย์ ' + [h.definedCenters.includes('Heart') ? 'Heart' : '', h.definedCenters.includes('Root') ? 'Root' : ''].filter(Boolean).join('+') + ' กำหนด']);
        return ev;
      },
    },
    {
      id: 'relational', title: 'เส้นทางชีวิตที่เติบโตผ่านความสัมพันธ์และเครือข่าย',
      check() {
        const ev = [];
        if (w.planets.some((p) => [7, 11].includes(p.house))) ev.push(['Western', w.planets.filter((p) => [7, 11].includes(p.house)).map((p) => p.name + ' ภพ ' + p.house).join(', ')]);
        if (h.profile.includes('4') || h.profile.includes('2')) ev.push(['HD', 'Profile ' + h.profile + ' (เครือข่าย/พรสวรรค์ที่ถูกเรียกใช้)']);
        const vr = vIn([7, 11]);
        if (vr.length) ev.push(['Vedic', 'ดาวภพ 7/11: ' + vr.map((p) => p.name + ' ภพ ' + p.house).join(', ')]);
        return ev;
      },
    },
    {
      id: 'meaning', title: 'แรงจูงใจจากความหมาย การเรียนรู้ และการเป็นแบบอย่าง',
      check() {
        const ev = [];
        if ([9, 5, 1].includes(byV.Jupiter.house) || vIn([9]).length >= 2) ev.push(['Vedic', 'Jupiter ภพ ' + byV.Jupiter.house + ' · ดาวภพ 9: ' + (vIn([9]).map((p) => p.name).join(', ') || '—')]);
        if (w.planets.some((p) => p.house === 9) || (w.planets.filter((p) => ['Sagittarius', 'Pisces'].includes(p.sign)).length >= 2)) ev.push(['Western', 'ภพ 9: ' + (wgIn([9]).map((p) => p.name).join(', ') || '—')]);
        const bg = [...bGodSet].filter((g) => ['正印', '偏印'].includes(g));
        if (bg.length) ev.push(['BaZi', bg.join(', ') + ' (ทรัพยากรความรู้/ที่ปรึกษา)']);
        if (h.definedCenters.includes('G')) ev.push(['HD', 'ศูนย์ G กำหนด — ตัวตน/ทิศทางที่มั่นคง']);
        return ev;
      },
    },
  ];

  const themes = [];
  for (const d of detectors) {
    const ev = d.check();
    const systems = new Set(ev.map((e) => e[0]));
    if (systems.size >= 2) themes.push({ id: d.id, title: d.title, ev });
  }

  // ----- divergences -----
  const div = [];
  div.push('**Vedic กับ Western ให้ลัคนาคนละราศี:** Vedic ลัคนา' + v.lagna.signTh + ' (' + v.lagna.sign + ', sidereal Lahiri) ขณะที่ Western ASC ' + asc.sign + ' (' + SIGN_TH[asc.sign] + ', tropical) — ต่างกันเพราะระบบ zodiac ต่างกัน ~23.75° ไม่ใช่ความขัดแย้ง และไม่ควรนำราศีข้ามระบบมาเทียบตรง ๆ');
  if (h.type === 'Projector' && b.elements.supportScore > 3.5) div.push('**HD Projector (รอคำเชิญ) แต่ BaZi Day Master ไม่ได้อ่อนมาก:** ภายในมีแรงส่งของตัวเอง แต่รูปแบบการเข้าสังคม/การทำงานที่ยั่งยืนที่สุดคือผ่านการถูกเชิญ/การยอมรับจากผู้อื่น แล้วจึงนำเสนอ');
  div.push('**ภาษาเชิงสัญลักษณ์ต่างกัน:** Western อธิบายอาทิตย์ในราศี ' + byW.Sun.sign + ' ภพ ' + byW.Sun.house + ' (ต้องผ่าน ' + (HOUSE_DOMAIN[byW.Sun.house] || '') + ') ขณะที่ BaZi อธิบายผ่าน Day Master ' + b.dayMaster.py + ' + ฤดูกาล — เป็นสองภาษาที่พูดถึงคนเดียวกัน');
  if (!v.lagna.signTh.includes(SIGN_TH[asc.sign])) div.push('**การแปลงธาตุข้ามระบบ:** ธาตุของ BaZi (ไฟ/ดิน/ทอง/น้ำ/ไม้) กับธาตุของ Western (Fire/Earth/Air/Water) เทียบกันได้เพียงเชิงอุปมา ไม่ใช่ 1:1');

  // ----- shared tensions / guidance -----
  const ids = new Set(themes.map((t) => t.id));
  const tension = [];
  if (ids.has('energy')) tension.push('**พลังงานจำกัด vs ความคาดหวัง:** มีแนวโน้มแบกความรับผิดชอบ/ความคาดหวังจนเกินพลังงาน → จัดเวลาพักและเวลาเงียบเป็นวาระสำคัญ ไม่ตอบรับทุกคำขอโดยอัตโนมัติ');
  if (ids.has('guide')) tension.push('**การนำเสนอตัว:** พรสวรรค์ด้านการแนะแนว/สื่อสารจะทำงานดีที่สุดเมื่อถูกเชิญหรือเมื่อมีความสัมพันธ์เดิมรองรับ — หลีกเลี่ยงการเสนอตัวแบบผลักดัน');
  if (ids.has('depth')) tension.push('**ความลึก vs ความเร็ว:** ใจชอบลงลึก/ตั้งคำถาม (ภพ 8/12, ประตู 43) ขณะที่โลกภายนอกเรียกรวดเร็ว → แบ่งเวลาโซนสงบสำหรับคิดและวิจัย');
  if (ids.has('structure')) tension.push('**วินัยกับความยืดหยุ่น:** มีโครงสร้างภายในที่เข้มกับตัวเอง (Saturn/ธาตุดิน-ทอง) ระวังการตำหนิตัวเองเมื่อไม่ได้ตามมาตรฐาน');
  const guidance = [];
  if (ids.has('energy') || ids.has('guide')) guidance.push('เลือกสนามอย่างจงใจ: รับงานผ่านคำเชิญ/ความสัมพันธ์ที่มีอยู่แล้ว และเว้นที่ว่างในตารางสำหรับการพักฟื้น');
  if (ids.has('meaning') || ids.has('structure')) guidance.push('ลงทุนในการเรียนรู้/มี mentor หรือระบบที่ช่วยให้คิดเป็นขั้นตอน (印/เสาร์/ภพ 9)');
  if (ids.has('depth')) guidance.push('ทำงานที่ต้องใช้การวิเคราะห์/วิจัย/แก้ปัญหาซับซ้อนเป็นแกนอาชีพ แล้วถ่ายทอดผลลัพธ์เป็นภาษาง่าย ๆ');
  if (ids.has('relational')) guidance.push('รักษาเครือข่ายระยะยาว: โอกาสส่วนใหญ่มาจากคนที่รู้จักและไว้ใจ');
  if (!guidance.length) guidance.push('ใช้จุดแข็งที่มีอยู่ให้เต็มที่ และเว้นพื้นที่ให้ระบบอื่น ๆ ของชีวิตได้พัฒนา');

  const questionBank = {
    energy: 'ช่วงนี้คุณกำลังแบกความคาดหวังหรือความรับผิดชอบของใครอยู่ และจะคืนพื้นที่ให้ตัวเองได้อย่างไร?',
    guide: 'คุณเคยเปล่งแสงได้เต็มที่ที่สุดตอนที่ถูกเชิญ/ถูกขอให้ช่วย มากกว่าตอนที่เสนอตัวเองหรือไม่?',
    depth: 'ถ้าเลือก "สนามเดียว" ที่จะทุ่มพลังอย่างมีขอบเขต จะเลือกอะไร และเพราะอะไร?',
    structure: 'มาตรฐานที่คุณใช้ตัดสินตัวเอง เข้มเท่ากับที่คุณใช้กับคนอื่นหรือไม่?',
    meaning: 'อะไรคือสิ่งที่คุณอยากสอนหรือฝากไว้ให้คนรุ่นหลังมากที่สุดตอนนี้?',
    relational: 'ความสัมพันธ์ใดในชีวิตที่คุณอยากลงทุนให้ลึกขึ้นในปีนี้?',
  };
  const questions = [];
  for (const t of themes) { if (questionBank[t.id] && questions.length < 2) questions.push(questionBank[t.id]); }
  if (!questions.length) questions.push('อะไรคือสิ่งที่คุณอยากรู้เพิ่มเติมเกี่ยวกับตัวเองจากดวงนี้?');
  return { themes, div, tension, guidance, questions };
}

// =====================================================================
// Main report renderer
// =====================================================================
function renderReport(b, v, w, h, opts) {
  const L = [];
  const syn = synthesize(b, v, w, h);
  const timeGiven = opts.timeGiven;
  L.push('# รายงานดวงชะตาองค์รวม 4 ระบบ (Combined Astro Reading)');
  L.push('');
  L.push('> **ข้อมูลเกิด:** ' + opts.date + ' เวลา ' + opts.time + ' น. — ' + opts.place + ' (' + pct(opts.lat, 4) + '°' + (opts.lat >= 0 ? 'N' : 'S') + ', ' + pct(opts.lon, 4) + '°' + (opts.lon >= 0 ? 'E' : 'W') + ', ' + opts.tz + ') · เพศ: ' + (opts.gender || 'ไม่ระบุ'));
  L.push('> ค่า default: Western = ' + w.houseSystem + '/Tropical · Vedic = Sidereal Lahiri/Whole-sign/' + v.input.node + ' · BaZi = day boundary 23:00 · HD = ' + h.input.node + ' node');
  L.push('> สร้างโดยสคริปต์ astro-reading/scripts/report.mjs (ตีความจากกฎในสคริปต์ ไม่ได้ผ่าน AI) · วันที่สร้าง: ' + new Date().toISOString().slice(0, 10));
  L.push('');
  if (!timeGiven) L.push('> ⚠️ ไม่ระบุเวลาเกิด: ใช้ 12:00 ตามค่าเริ่มต้น — ลัคนา/เรือน/จันทร์/ทศา/HD ส่วนใหญ่ไม่น่าเชื่อถือ');
  L.push('');

  const byW = Object.fromEntries(w.planets.map((p) => [p.name, p]));
  const byV = Object.fromEntries(v.planets.map((p) => [p.name, p]));
  const asc = w.points.find((p) => p.name === 'ASC');
  L.push('## 0. ภาพรวมหนึ่งประโยค (One-line Snapshot)');
  L.push('> Day Master **' + b.dayMaster.ch + ' ' + b.dayMaster.py + '** (' + b.elements.strengthHeuristic + ') · ลัคนา Vedic **' + v.lagna.sign + '** (เจ้า ' + v.lagna.lord + ') · Western **Sun ' + byW.Sun.sign + ' / Moon ' + byW.Moon.sign + ' / ASC ' + asc.sign + '** · HD **' + h.type + ' · ' + h.authority.split(' ')[0] + ' · ' + h.profile + '**');
  L.push('> ธีมร่วม: ' + (syn.themes.length ? syn.themes.map((t) => t.title).join(' · ') : 'ไม่พบธีมร่วมที่ชัดเจนจากกฎ'));
  L.push('');

  L.push(...sectionBaZi(b)); L.push('');
  L.push(...sectionVedic(v)); L.push('');
  L.push(...sectionWestern(w)); L.push('');
  L.push(...sectionHD(h)); L.push('');

  L.push('## 5. การสังเคราะห์ข้ามระบบ (Cross-System Synthesis)');
  L.push('');
  L.push('### 5.1 ตารางเทียบมิติ');
  L.push('| มิติ | BaZi | Vedic | Western | Human Design |');
  L.push('| --- | --- | --- | --- | --- |');
  const curCycle = b.luck ? (b.luck.cycles.find((c) => c.current) || b.luck.cycles[0]) : null;
  L.push('| แก่นตัวตน | ' + b.dayMaster.py + ' ' + b.dayMaster.element + ' (' + b.elements.strengthHeuristic.split(' ')[0] + ') | ลัคนา ' + v.lagna.sign + ' (เจ้า ' + v.lagna.lord + ' ภพ ' + byV[v.lagna.lord].house + ') | Sun ' + byW.Sun.sign + ' ภพ ' + byW.Sun.house + ' · ASC ' + asc.sign + ' | ' + h.type + ' · ' + h.profile + ' |');
  L.push('| ใจ/อารมณ์ | ' + b.pillars.month.stemGod + '/' + b.pillars.day.branchGod + ' · ธาตุไฟ ' + b.elements.visible.Fire + ' | จันทร์ ' + v.moonSign + ' ภพ ' + byV.Moon.house + ' · ' + v.janmaNakshatra.name + ' | Moon ' + byW.Moon.sign + ' ภพ ' + byW.Moon.house + ' | Solar Plexus ' + (h.definedCenters.includes('SolarPlexus') ? 'กำหนด' : 'เปิด') + ' |');
  L.push('| พลังขับเคลื่อน | ' + (curCycle ? 'Da Yun ' + curCycle.text + ' (' + curCycle.stemGod + '/' + curCycle.branchGod + ')' : 'Da Yun —') + ' | ' + (v.dasha.currentMD ? v.dasha.currentMD.lord + ' MD' + (v.dasha.currentAD ? ' / ' + v.dasha.currentAD.lord + ' AD' : '') : '—') + ' | Mars ' + byW.Mars.sign + ' ภพ ' + byW.Mars.house + ' · Saturn ภพ ' + byW.Saturn.house + ' | Defined ' + (h.definedChannels.map((c) => c.gates.join('-')).join(', ') || '—') + (h.definedCenters.includes('Sacral') ? '' : ' · Sacral เปิด') + ' |');
  const strongW = w.planets.filter((p) => p.dignity.startsWith('Domicile') || p.dignity.startsWith('Exaltation')).map((p) => p.name + ' ' + p.dignity.split(' ')[0]);
  L.push('| จุดแข็ง | ' + [...new Set(bGodSetSummary(b))].slice(0, 4).join(', ') + ' | ' + (v.yogas.filter((y) => !y.name.startsWith('Kemadruma')).map((y) => y.name.replace(' Yoga', '')).join(', ') || '—') + (v.planets.filter((p) => p.vargottama).length ? ' · ' + v.planets.filter((p) => p.vargottama).map((p) => p.name + ' Vargottama').join(', ') : '') + ' | ' + (strongW.join(', ') || '—') + ' | ' + (h.definedChannels.map((c) => c.name).join(', ') || '—') + ' |');
  L.push('| บทเรียน/จุดตึง | ธาตุอ่อน/ขาด: ' + (Object.entries(b.elements.visible).filter(([, n]) => n === 0).map(([k]) => k).join(', ') || '—') + ' | ภพ 6/8/12: ' + (v.planets.filter((p) => [6, 8, 12].includes(p.house)).map((p) => p.name).join(', ') || '—') + ' | ' + (w.aspects.filter((a) => ['Opposition', 'Square'].includes(a.aspect) && (['Sun', 'Moon'].includes(a.a) || ['Sun', 'Moon'].includes(a.b))).slice(0, 2).map((a) => a.a + ' ' + a.aspect + ' ' + a.b + ' ' + pct(a.orb) + '°').join(' · ') || '—') + ' | Open: ' + h.openCenters.map((c) => HD_CENTER[c][0].split(' ')[0]).join(', ') + ' |');
  L.push('');
  L.push('### 5.2 ธีมร่วม (Convergence — มีหลักฐานจาก ≥ 2 ระบบ)');
  if (!syn.themes.length) L.push('_ไม่พบธีมร่วมที่เข้าเงื่อนไขกฎ (อาจเป็นเพราะดวงมีความสมดุลหลายด้าน) — อ่านรายระบบข้างต้นประกอบ_');
  syn.themes.forEach((t, i) => {
    L.push((i + 1) + '. **' + t.title + '** — หลักฐาน: ' + t.ev.map((e) => e[0] + ': ' + e[1]).join(' / '));
  });
  L.push('');
  L.push('### 5.3 ความต่างที่ควรเคารพ (Divergence)');
  for (const d of syn.div) L.push('- ' + d);
  L.push('');
  L.push('### 5.4 จุดตึงร่วมและข้อเสนอแนะ (Shared Tensions & Integrated Guidance)');
  for (const t of syn.tension) L.push('- ' + t);
  L.push('');
  L.push('**ข้อเสนอแนะรวม**');
  syn.guidance.forEach((g, i) => L.push((i + 1) + '. ' + g));
  L.push('');

  L.push('## 6. ข้อจำกัด & คำถามสะท้อนคิด (Limitations & Reflection)');
  L.push('- **ค่า default/ความคลาดเคลื่อน:** Western = Tropical/Placidus (astronomy-engine ~1′); Vedic = Sidereal Lahiri สูตรประมาณ (±~30″), ' + v.input.node + ' node, whole-sign, ปีทศา 365.2425 วัน; BaZi = day boundary 23:00, ยังไม่ปรับ True Solar Time, กำลังเจ้าชะตาเป็น heuristic; HD = ' + h.input.node + ' node, เวลา Design = ' + h.designTime.local);
  L.push('- ราศีของ Vedic กับ Western ต่างระบบกัน อย่านำมาเทียบตรงตัว; โยคะ Vedic เป็นการตรวจเบื้องต้น; Da Yun/Dasha เป็นกรอบเวลา/ธีม ไม่ใช่คำพยากรณ์เหตุการณ์');
  L.push('- รายงานนี้สร้างจากกฎตีความในสคริปต์ (ไม่ใช่ AI) — อ่านเป็นเครื่องมือสะท้อนตัวตน ไม่ใช่คำทำนายที่แน่นอน');
  L.push('- **คำถามสะท้อนคิด:**');
  syn.questions.forEach((q, i) => L.push('  ' + (i + 1) + '. ' + q));
  L.push('');
  return L.join('\n');
}

// =====================================================================
// CLI
// =====================================================================
const args = parseArgs(process.argv.slice(2));
if (args.help) { console.log(USAGE); process.exit(0); }
if (args['list-cities']) {
  console.log(Object.entries(CITIES).map(([k, c]) => k.padEnd(18) + c[0] + ' (' + c[1] + ', ' + c[2] + ', ' + c[3] + ')').join('\n'));
  process.exit(0);
}

try {
  if (!args.date) throw new Error('Missing --date YYYY-MM-DD');
  const date = String(args.date);
  if (!/^\d{4}-\d{1,2}-\d{1,2}$/.test(date)) throw new Error('Invalid --date "' + date + '" (expected YYYY-MM-DD; if พ.ศ. subtract 543).');
  const timeGiven = args.time !== undefined && !args['time-unknown'];
  const time = args.time ? String(args.time) : '12:00';
  let lat, lon, tz, place;
  if (args.city) {
    const key = normCity(args.city);
    const c = CITIES[key];
    if (!c) throw new Error('Unknown --city "' + args.city + '". Use --list-cities or pass --lat/--lon/--tz.');
    place = c[0] + ' (' + args.city + ')'; lat = c[1]; lon = c[2]; tz = args.tz || c[3];
  } else {
    if (args.lat === undefined || args.lon === undefined) throw new Error('Provide --city <name> or both --lat and --lon.');
    lat = Number(args.lat); lon = Number(args.lon);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new Error('Invalid --lat');
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) throw new Error('Invalid --lon');
    tz = args.tz || 'Asia/Bangkok';
    place = 'พิกัดกำหนดเอง';
  }
  if (args['utc-offset']) tz = undefined;
  const gender = args.gender ? String(args.gender).toLowerCase() : null;
  if (gender && !['male', 'female', 'm', 'f'].includes(gender)) throw new Error('--gender must be male or female');

  const common = ['--date', date, '--time', time];
  const zoneArgs = args['utc-offset'] ? ['--utc-offset', String(args['utc-offset'])] : ['--tz', tz];
  const locArgs = ['--lat', String(lat), '--lon', String(lon)];
  const skillsRoot = args['skills-root'] || process.env.ASTRO_SKILLS_ROOT || null;

  const bazi = runChart('bazi', [...common, ...zoneArgs, ...(gender ? ['--gender', gender] : [])], skillsRoot);
  const vedic = runChart('vedic-astrology', [...common, ...zoneArgs, ...locArgs, ...(args.node ? ['--node', args.node] : []), ...(args['as-of'] ? ['--as-of', String(args['as-of'])] : [])], skillsRoot);
  const western = runChart('western-astrology', [...common, ...zoneArgs, ...locArgs, ...(args.house ? ['--house', args.house] : [])], skillsRoot);
  const hd = runChart('human-design', [...common, ...zoneArgs, ...(args['hd-node'] ? ['--node', args['hd-node']] : [])], skillsRoot);

  if (args.json) {
    console.log(JSON.stringify({ bazi, vedic, western, humanDesign: hd }, null, 2));
    process.exit(0);
  }
  const report = renderReport(bazi, vedic, western, hd, {
    date, time, timeGiven, place, lat, lon, tz: args['utc-offset'] ? 'UTC' + args['utc-offset'] : tz, gender: gender ? (gender === 'm' ? 'male' : gender === 'f' ? 'female' : gender) : null,
  });
  if (args.out) { fs.writeFileSync(String(args.out), report + '\n', 'utf8'); console.error('Written: ' + args.out); }
  else console.log(report);
} catch (err) {
  console.error('Error: ' + err.message + '\n\n' + USAGE);
  process.exit(1);
}
