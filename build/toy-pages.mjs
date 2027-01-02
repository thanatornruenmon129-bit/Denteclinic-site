// P2-A10: the service pages with a toy model at the top (toy.js, toy-stage.html) and pictures of the same toys below (templates/pages/service/toy.html).
// Here stands what a page needs beside its texts: which picture shows which entry, its line breaks, the scripts of its model. No texts here: they come from
// content/ (services.json; the words of the model: "toy" in th.json). How to add a page: CLAUDE.md, "Toy pages".
import { COMMON_PHRASES, drawn, serviceLower, wholePhrases } from './service-lower.mjs';

const SWEET = 'aftercare-sweet';
export const TOYS = {
  crowns: {
    later: ['toy-shapes', 'toy-look', 'toy-stage', 'crowns'],   // asked for by toy.js, after three.js; the first three are shared
    css: ['service-paper', 'toy'],
    suits: [
      { file: 'crowns-broken', for: /ฟันแตก|broken/i, width: 900, height: 500, spot: 'coral' },
      { file: 'crowns-prepared', for: /รักษาราก|root canal/i, width: 900, height: 500, spot: 'mint' },
    ],
    steps: [
      { file: 'crowns-step-1', for: /เลือกวัสดุ|choose the material/i, width: 640, height: 560 },
      { file: 'crowns-step-2', for: /เตรียมผิวฟัน|prepare the tooth/i, width: 640, height: 560 },
      { file: 'crowns-step-3', for: /ลองครอบ|try the crown/i, width: 640, height: 560 },
    ],
    feel: { file: 'crowns-feel', for: /เสียวฟัน|sensitive/i, width: 1040, height: 600, lines: 'M118 312l44-62 44 104 44-104 44 62M746 312l44-62 44 104 44-104 44 62' },
    aftercare: [
      { icon: 'aftercare-floss', for: /ไหมขัดฟัน|floss/i },
      { icon: SWEET, for: /ของแข็ง|hard things/i },
      { icon: 'aftercare-loose', for: /หลวม|loose/i },
    ],
    phrases: [
      'ใส่ครอบคลุมฟัน', 'ที่เสียหายมาก', 'ให้กลับมาใช้งานได้',
      'ฟันแตก', 'ฟันสึก', 'หรือมีวัสดุอุด', 'วัสดุอุด', 'ขนาดใหญ่', 'ฟันที่รักษารากแล้ว', 'ตรวจฟัน', 'และเลือกวัสดุ', 'เตรียมผิวฟัน', 'และเก็บรูปฟัน', 'ลองครอบ', 'ปรับการสบฟัน', 'แล้วยึด',
      'อาจใช้ยาชา', 'ตอนเตรียมฟัน', 'หลังทำอาจเสียวฟัน', 'ได้ระยะหนึ่ง', 'แปรงฟัน', 'และใช้ไหมขัดฟัน', 'รอบครอบทุกวัน', 'เลี่ยงกัดของแข็งมาก', 'ถ้าครอบหลวม', 'หรือกัดแล้วค้ำ', 'ให้กลับมาปรับ',
      // the questions and answers about crowns
      'ฟันบิ่น', 'สามารถซ่อมได้หรือไม่?', 'อุดฟันกับครอบฟัน', 'ต่างกันอย่างไร?', 'สามารถรักษา', 'ได้หลายวิธี', 'เช่น การอุดฟัน', 'ด้วยวัสดุ', 'สีเหมือนฟัน', 'การยึดชิ้นฟันเดิม', 'หรือการครอบฟัน', 'ขนาดและความลึก', 'ของรอยแตก',
      'การอุดฟัน', 'เป็นการซ่อมแซม', 'เฉพาะส่วน', 'ที่สูญเสียไป', 'ส่วนการครอบฟัน', 'เป็นการบูรณะ', 'คลุมตัวฟัน', 'เพื่อช่วยฟื้นฟู', 'รูปร่าง', 'และความแข็งแรง',
    ],
  },
};
const phrases = Object.fromEntries(Object.entries(TOYS).map(([id, t]) => [id, wholePhrases([...t.phrases, ...COMMON_PHRASES])]));
export const wholeToyHtml = (id) => phrases[id].html;

// The model stands on a page only when its words exist in that language: what a tap does, and that it is a picture, not a result.
export const toyWords = (id, ui) => { const t = ui?.service?.toy; return t?.note && t.turn && t[id]?.length && t[id].every(Boolean) ? { id, first: t[id][0], says: t[id].join('|') } : null; };

export function toyLower(s, more) {
  const look = TOYS[s.id], whole = phrases[s.id].text, lower = serviceLower(s, { suits: look.suits, aftercare: look.aftercare, whole }, more);
  const view = (d) => d && { src: more.asset(`img/${d.file}.webp`), width: d.width, height: d.height }, steps = drawn(look.steps, s.steps ?? []);
  return { ...lower, id: s.id, steps: lower.steps.map((step, i) => ({ ...step, picture: view(steps[i]) })), feel: s.feel && look.feel.for.test(s.feel) ? { ...view(look.feel), lines: look.feel.lines } : null };
}
