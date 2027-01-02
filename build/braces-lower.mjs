// P2-A9, P2-A10: what the lower part of /services/braces/ needs beside its texts: its pictures, line breaks, and the five buttons for the colour of the
// elastics in the panel under the model. No texts here: they come from content/ (services.json, th.json, en.json).
import { COMMON_PHRASES, serviceLower, wholePhrases } from './service-lower.mjs';

const SUITS = [
  { file: 'braces-crowded', for: /ซ้อน.*ห่าง.*ยื่น|crowded.*spaced.*protruding/i, width: 860, height: 311, spot: 'wide' },
  { file: 'braces-bite', for: /ฟันบน.*ฟันล่าง.*ไม่|upper and lower.*not meet/i, width: 760, height: 587, spot: 'tall' },
];
const AFTERCARE = [
  { icon: 'aftercare-brush', for: /แปรงฟัน|brush/i },
  { icon: 'aftercare-sweet', for: /ของเหนียว|sticky/i },
  { icon: 'aftercare-wire', for: /ทิ่ม|digs in/i },
];

// Phrases a browser cuts in two at the end of a line on this page. See every line on phones: p2-a10-lines.playwright.js.
const PHRASES = [
  // the page's own texts
  'เคลื่อนฟัน', 'ให้เรียงตัว', 'และสบกันดีขึ้น',
  'ฟันซ้อน', 'ฟันห่าง', 'กัดฟันแล้ว', 'ฟันบนกับฟันล่าง', 'ไม่ลงกัน', 'หรือฟันยื่น', 'ตรวจช่องปาก', 'และเก็บข้อมูลฟัน', 'คุยแผนการรักษา', 'และค่าใช้จ่าย', 'ก่อนเริ่ม', 'ติดเครื่องมือ', 'แล้วมาปรับตามนัด', 'ถอดเครื่องมือ',
  'แล้วใส่รีเทนเนอร์', 'ตามที่ทันตแพทย์', 'แนะนำ', 'ช่วงแรก', 'และหลังปรับเครื่องมือ', 'อาจตึงหรือปวดฟันอยู่บ้าง', 'เครื่องมืออาจเสียดสี', 'กระพุ้งแก้ม', 'จนกว่าจะชิน', 'แปรงฟันให้ทั่ว', 'รอบเครื่องมือ', 'หลังอาหาร',
  'เลี่ยงของแข็ง', 'และของเหนียว', 'ที่ทำให้เครื่องมือหลุด', 'ถ้าเครื่องมือหลุด', 'เครื่องมือหลุด', 'หรือทิ่ม', 'ให้ติดต่อคลินิก', 'ติดต่อคลินิก', 'ค่าใช้จ่ายและเวลา', 'ได้ทาง LINE', 'หรือโทร',
  // the questions and answers about braces
  'ควรเริ่มตรวจ', 'ประเมินการจัดฟัน', 'เมื่ออายุเท่าไหร่?', 'ใช้เวลานานเท่าไหร่?', 'เท่าไหร่', 'ผู้ใหญ่', 'ยังจัดฟัน', 'ได้หรือไม่?', 'จัดฟันแบบโลหะ', 'กับ Self-ligating', 'ส่วน Self-ligating', 'ต่างกันอย่างไร?', 'แตกต่างกัน', 'ต่างกันอย่างไร',
  'การสบฟัน', 'และการเจริญเติบโต', 'ของขากรรไกรครั้งแรก', 'ประมาณอายุ 7 ปี', 'แต่ไม่ได้หมายความว่า', 'หมายความว่า', 'เด็กทุกคน', 'ต้องเริ่มจัดฟัน', 'ในวัยนี้', 'สามารถจัดฟันได้', 'หากสุขภาพฟัน', 'และกระดูกรองรับฟัน', 'อายุไม่ใช่ข้อจำกัด', 'เพียงอย่างเดียว',
  'ที่กลไก', 'การยึดลวดจัดฟัน', 'มักใช้ยางรัดลวด', 'แบบทั่วไป', 'ใช้กลไกเปิดปิด', 'ในแบร็กเก็ต', 'ทั้งสองระบบ', 'ผลการรักษาที่ดีได้', 'เมื่อเลือกใช้', 'อย่างเหมาะสม',
  ...COMMON_PHRASES,
];
const phrases = wholePhrases(PHRASES);
export const wholeHtml = phrases.html;
export const whole = phrases.text;

// The colours of the elastics, in the order of the buttons: 0 = orange and yellow in turn, 1 to 4 = all in one (braces-tooth-<n>.webp, braces.js).
const COLOURS = ['mix', 'orange', 'yellow', 'green', 'pink'];
// One switch, services.json "elastics": the clinic has not said yet whether patients choose the colour. Without labels in this language there are no
// buttons either: they would have no name. Off: orange and yellow in turn, as plain pictures.
export function bracesLower(s, more) {
  const words = more.ui.service?.elastics, on = s.elastics === true && !!words?.title && COLOURS.every((c) => words[c]), tooth = (n) => more.asset(`img/braces-tooth-${n}.webp`);
  const lower = serviceLower(s, { suits: SUITS, aftercare: AFTERCARE, whole }, more);
  return {
    ...lower,
    elastics: on ? { title: words.title, buttons: COLOURS.map((c, n) => ({ n, label: words[c], pressed: n === 0 })) } : null,
    steps: lower.steps.map((step, i) => { const own = (i % 2) + 1; return { ...step, elastic: own, picture: tooth(own), others: on ? [1, 2, 3, 4].filter((n) => n !== own).map((n) => ({ n, src: tooth(n) })) : null }; }),
  };
}
