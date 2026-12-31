// P2-A8: what the page /services/pediatric-dentistry/ needs beside its texts: which child stands beside which entry, the drawings of the
// steps, the pictures of the girl. No texts here: they come from content/ (services.json, th.json).

// The child with the aching cheek stands beside the entry about pain, the one who brushes beside the one for parents (the picture shows the
// child who is cared for); entries that name neither get the next free child. Up to five entries have a child of their own.
const CHILDREN = [
  { file: 'kids-care-hat', for: /ครั้งแรก|first/i },
  { file: 'kids-care-dungarees', for: /ปวด|ผุ|ache|decay|pain/i },
  { file: 'kids-care-bow', for: /ผู้ปกครอง|พ่อแม่|parent/i },
  { file: 'kids-care-stripes', for: null },
  { file: 'kids-care-hat-sits', for: null },
];
const STEPS = ['step-card', 'step-exam', 'step-decide', 'pediatric', 'step-calendar'];
// the poses in the order of the presses; the page opens with the last one
export const POSES = ['cheer', 'brush', 'star', 'sit', 'shy', 'wave'];

// Phrases a browser cuts in two at the end of a line on this page. The text stays as it is; only the break is moved (as KEEP_WORDS in units.mjs).
// The first that fits wins, so a longer phrase stands before its parts. See every line on phones: p2-a8-lines.playwright.js.
const PHRASES = [
  // the page's own texts
  'เด็กที่มาหา', 'หมอฟันครั้งแรก', 'เด็กที่ฟันผุ', 'หรือปวดฟัน', 'ที่อยากรู้วิธี', 'ดูแลฟันลูก', 'ที่กำลังขึ้น', 'เรื่องสุขภาพ', 'หรือไม่ยอมอ้าปาก', 'ในครั้งแรก', 'บอกทันตแพทย์ได้', 'เคยกลัวหมอฟัน', 'มาก่อน',
  'ช่วยลูก', 'แปรงฟันทุกวัน', 'การแปรงฟัน', 'และอาหาร', 'แปรงฟัน', 'ทันตแพทย์นัด', 'ทันตแพทย์', 'และเวลา', 'ได้ทาง LINE', 'หรือโทร',
  // the questions and answers about children
  'เมื่ออายุเท่าไหร่?', 'ได้เมื่อไหร่?', 'เมื่อไหร่', 'เท่าไหร่', 'ผสมฟลูออไรด์', 'หรือไม่เกินอายุ 1 ขวบ', 'เพื่อประเมิน', 'ความเสี่ยงฟันผุ', 'และรับคำแนะนำ', 'ในการดูแลฟัน', 'เพราะฟันน้ำนม', 'ฟันน้ำนม', 'มีบทบาท', 'ในการบดเคี้ยว', 'การออกเสียง',
  'และรักษาพื้นที่', 'สำหรับฟันแท้', 'หากปล่อยให้', 'ผุลุกลาม', 'อาจเกิดอาการปวด', 'และติดเชื้อได้', 'อีกทั้งการสูญเสียฟัน', 'ก่อนกำหนด', 'อาจทำให้', 'ฟันแท้ซ้อนเก', 'หรืออาจขึ้นไม่ได้', 'โดยเด็กอายุต่ำกว่า 3 ปี', 'เด็กอายุ 3–6 ปี', 'ใช้ปริมาณ', 'เท่าเมล็ดข้าวสาร',
  'เท่าเมล็ดถั่วลันเตา', 'ผู้ปกครอง', 'และควบคุม', 'ปริมาณยาสีฟัน',
  // the notice at the end
  'ไม่ใช่การวินิจฉัย', 'หรือการรักษา', 'ผลการรักษา', 'ขึ้นอยู่กับ', 'แต่ละบุคคล', 'กรุณาปรึกษาทันตแพทย์', 'เพื่อรับการตรวจ', 'และคำแนะนำ', 'ที่เหมาะสม',
  'การรักษา', 'หมอฟัน', 'ครั้งแรก', 'ปวดฟัน', 'ฟันผุ',
];
const WHOLE = new RegExp(`<span class="nobreak">[^<]*</span>|<[^>]+>|(${PHRASES.map((p) => p.replace('?', '\\?')).join('|')})`, 'g');
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// for a text that is markup already (the questions): tags and what is kept together before stay as they are
export const wholeHtml = (html) => html.replace(WHOLE, (m, phrase) => (phrase ? `<span class="nobreak">${phrase}</span>` : m));
export const whole = (t) => (t ? wholeHtml(esc(t)) : null);

export function childrenFor(entries) {
  const free = [...CHILDREN], got = entries.map(() => null);
  entries.forEach((text, i) => { const at = free.findIndex((c) => c.for?.test(text)); if (at >= 0) [got[i]] = free.splice(at, 1); });
  return got.map((c, i) => (c ?? free.shift() ?? CHILDREN[i % CHILDREN.length]).file);
}

// ui: the texts of the page's language; thai: th.json, for the name of the button while the English one is missing (marked as Thai then)
export function kidsCare(s, { icons, asset, ui, thai, cost }) {
  const img = (name) => asset(`img/${name}.webp`), who = childrenFor(s.suits ?? []), named = ui.service?.kid_next;
  return {
    still: { src: img('kids-care-wave-640'), srcset: `${img('kids-care-wave-640')} 640w, ${img('kids-care-wave-1140')} 1140w` },
    poses: POSES.map((p) => img(p === 'wave' ? 'kids-care-wave-1140' : `kids-care-${p}`)).join(' '),
    subtitle_html: whole(s.subtitle),
    disclaimer_html: whole(ui.disclaimer),
    press: ui.service?.kid_press ?? null,
    next: named ?? thai.service.kid_next,
    next_lang: named ? '' : ' lang="th"',
    suits_n: s.suits?.length ?? 0,
    suits: (s.suits ?? []).map((text, i) => ({ text_html: whole(text), picture: img(who[i]) })),
    steps_n: s.steps?.length ?? 0,
    steps: (s.steps ?? []).map((text, i) => ({ n: i + 1, text_html: whole(text), art_html: icons?.get(STEPS[i % STEPS.length]) ?? '', road: i < s.steps.length - 1 })),
    feel_html: whole(s.feel),
    hygiene_html: whole(s.hygiene),
    aftercare: (s.aftercare ?? []).map(whole),
    cost: (cost.length ? cost : [ui.service?.cost_ask]).map(whole),   // facts the clinic has approved, else one neutral line, never a number (MASTER §8.1)
    shy: img('kids-care-shy-bow'),
  };
}
