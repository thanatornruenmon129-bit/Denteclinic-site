// P2-A9: what the lower part of /services/braces/ needs beside its texts: which drawing stands beside which entry, line breaks, the colour toy.
// No texts here: they come from content/ (services.json, th.json, en.json).
import { keepPhrases } from './units.mjs';

// A drawing says what its entry says, so it stands only beside an entry with that meaning; any other entry shows its text alone.
const SUITS = [
  { file: 'braces-crowded', for: /ซ้อน.*ห่าง.*ยื่น|crowded.*spaced.*protruding/i, width: 848, height: 286, wide: true },
  { file: 'braces-bite', for: /ฟันบน.*ฟันล่าง.*ไม่|upper and lower.*not meet/i, width: 948, height: 722, wide: false },
];
const AFTERCARE = [
  { icon: 'aftercare-brush', for: /แปรงฟัน|brush/i },
  { icon: 'aftercare-sweet', for: /ของเหนียว|sticky/i },
  { icon: 'aftercare-wire', for: /ทิ่ม|digs in/i },
];
const drawn = (drawings, texts) => { const free = [...drawings]; return texts.map((text) => { const at = free.findIndex((d) => d.for.test(text)); return at < 0 ? null : free.splice(at, 1)[0]; }); };

// Phrases a browser cuts in two at the end of a line on this page. See every line on phones: p2-a9-lines.playwright.js.
const PHRASES = [
  // the page's own texts
  'ฟันซ้อน', 'ฟันห่าง', 'กัดฟันแล้ว', 'ลองกด', 'เปลี่ยน', 'สียาง', 'ฟันบนกับฟันล่าง', 'ไม่ลงกัน', 'หรือฟันยื่น', 'ตรวจช่องปาก', 'และเก็บข้อมูลฟัน', 'คุยแผนการรักษา', 'และค่าใช้จ่าย', 'ก่อนเริ่ม', 'ติดเครื่องมือ', 'แล้วมาปรับตามนัด', 'ถอดเครื่องมือ',
  'แล้วใส่รีเทนเนอร์', 'ตามที่ทันตแพทย์', 'แนะนำ', 'ช่วงแรก', 'และหลังปรับเครื่องมือ', 'อาจตึงหรือปวดฟันอยู่บ้าง', 'เครื่องมืออาจเสียดสี', 'กระพุ้งแก้ม', 'จนกว่าจะชิน', 'แปรงฟันให้ทั่ว', 'รอบเครื่องมือ', 'หลังอาหาร',
  'เลี่ยงของแข็ง', 'และของเหนียว', 'ที่ทำให้เครื่องมือหลุด', 'ถ้าเครื่องมือหลุด', 'เครื่องมือหลุด', 'หรือทิ่ม', 'ให้ติดต่อคลินิก', 'ติดต่อคลินิก', 'ค่าใช้จ่ายและเวลา', 'ได้ทาง LINE', 'หรือโทร',
  // the questions and answers about braces
  'ควรเริ่มตรวจ', 'ประเมินการจัดฟัน', 'เมื่ออายุเท่าไหร่?', 'ใช้เวลานานเท่าไหร่?', 'เท่าไหร่', 'ผู้ใหญ่', 'ยังจัดฟัน', 'ได้หรือไม่?', 'จัดฟันแบบโลหะ', 'กับ Self-ligating', 'ส่วน Self-ligating', 'ต่างกันอย่างไร?', 'แตกต่างกัน', 'ต่างกันอย่างไร',
  'การสบฟัน', 'และการเจริญเติบโต', 'ของขากรรไกรครั้งแรก', 'ประมาณอายุ 7 ปี', 'แต่ไม่ได้หมายความว่า', 'หมายความว่า', 'เด็กทุกคน', 'ต้องเริ่มจัดฟัน', 'ในวัยนี้', 'สามารถจัดฟันได้', 'หากสุขภาพฟัน', 'และกระดูกรองรับฟัน', 'อายุไม่ใช่ข้อจำกัด', 'เพียงอย่างเดียว',
  'ที่กลไก', 'การยึดลวดจัดฟัน', 'มักใช้ยางรัดลวด', 'แบบทั่วไป', 'ใช้กลไกเปิดปิด', 'ในแบร็กเก็ต', 'ทั้งสองระบบ', 'ผลการรักษาที่ดีได้', 'เมื่อเลือกใช้', 'อย่างเหมาะสม',
  // the notice at the end
  'ไม่ใช่การวินิจฉัย', 'หรือการรักษา', 'ผลการรักษา', 'ขึ้นอยู่กับ', 'แต่ละบุคคล', 'กรุณาปรึกษาทันตแพทย์', 'เพื่อรับการตรวจ', 'และคำแนะนำ', 'คำแนะนำ', 'ที่เหมาะสม',
  'การรักษา', 'เครื่องมือ', 'ทันตแพทย์',
];
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const wholeHtml = keepPhrases(PHRASES);
export const whole = (t) => (t ? wholeHtml(esc(t)) : null);

// ui: the texts of the page's language. toy: the elastics change colour when a tooth is pressed. One switch, services.json "elastics": the clinic has
// not said yet whether patients choose the colour. Without a label in this language there is no toy either: its buttons would have no name.
export function bracesLower(s, { icons, asset, ui, cost, css = '' }) {
  const suits = s.suits ?? [], steps = s.steps ?? [], care = s.aftercare ?? [], label = ui.service?.elastics_press ?? null;
  const suitDrawings = drawn(SUITS, suits), careDrawings = drawn(AFTERCARE, care);
  return {
    css,
    toy: s.elastics === true && label !== null && steps.length > 0 ? { label, label_html: whole(label) } : null,
    suits_n: suits.length,
    suits: suits.map((text, i) => { const d = suitDrawings[i]; return { text_html: whole(text), tear: i % 2 ? 'end' : 'side', picture: d && { src: asset(`img/${d.file}.svg`), width: d.width, height: d.height, shape: d.wide ? 'wide' : 'tall' } }; }),
    steps_n: steps.length,
    steps: steps.map((text, i) => ({ n: i + 1, text_html: whole(text), elastic: (i % 2) + 1 })),
    feel_html: whole(s.feel),
    hygiene_html: whole(s.hygiene),
    hygiene_icon_html: icons?.get('aftercare-clean') ?? '',
    aftercare_icons: careDrawings.some(Boolean),
    aftercare: care.map((text, i) => ({ text_html: whole(text), icon_html: careDrawings[i] ? icons?.get(careDrawings[i].icon) ?? '' : '' })),
    cost_title_html: whole(ui.service?.cost),
    cost: (cost.length ? cost : [ui.service?.cost_ask]).map(whole),   // facts the clinic has approved, else one neutral line, never a number (MASTER §8.1)
    disclaimer_html: whole(ui.disclaimer),
  };
}
