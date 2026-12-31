// Task 11 (P1-A19): the Thai sheet for the clinic, for A4 paper: page 1 = the questions only the clinic can answer, then every text a
// dentist or the owner approves, one block and one box each. Node built-ins only; it is not part of the website.
// reviewBlocks(content)  → [{ path, title, parts: [{ what, text | list | steps }] }]   every text comes from the data
// thaiSheetHtml(content) → one HTML page that loads nothing
// The file is written by for-claude/scripts/th-review-sheet.mjs. Left out: the questions and answers (52), menus, buttons, English.
// The dentists stand here as a number only; none of their data is read.
import { esc, plain } from './review-sheet.mjs';

export const QUESTIONS = [
  'เก็บข้อมูลนัดหมายและแชตของคนไข้ไว้นานเท่าไร',
  'ส่งข้อมูลคนไข้ให้ใครบ้าง เช่น แล็บทำฟัน หรือสำนักงานประกันสังคม',
  '"ไม่ต้องสำรองจ่าย" ใช้ได้กับขูดหินปูน อุดฟัน ถอนฟัน ผ่าฟันคุด และฟันปลอม ทุกอย่างหรือไม่',
  '"ฟันยาง" ในรายการบริการ หมายถึงฟันปลอมฐานนิ่ม หรือฟันยางกันกระแทกตอนเล่นกีฬา',
  'ให้ใช้รูปมุมเด็กเล่น และรูปเคาน์เตอร์ บนเว็บได้หรือไม่',
  'ทันตแพทย์ทั้ง 7 ท่านยินยอมให้ใส่ชื่อ เลขที่ใบอนุญาต วุฒิ และรูปหรือไม่',
  'รีวิวทั้ง 6 อันในหน้าตัวอย่าง ใช้ได้หรือไม่',
  'วันที่ตรวจเนื้อหาคำถามที่พบบ่อย',
  'ทันตแพทย์ท่านใดเป็นผู้ตรวจบทความ 3 เรื่อง',
  'คนไข้จัดฟันเลือกสียางเองได้หรือไม่ (หน้าจัดฟันมีฟันการ์ตูนให้กดเปลี่ยนสียาง ถ้าเลือกไม่ได้ เราจะปิดส่วนนี้)',
];

// P2-A4: how the game of the brushing article holds the brush. The game shows it, no text of the site says it all, and no dentist has read it
// yet: it stands here so that one does (for-claude/specs/2026-12-29-phase2-a4-article-games.md §3; the game: assets/js/game-mouth.js).
export const POSITIONS = [
  'ด้านนอก ฟันบนและฟันล่าง: ขนแปรงเอียง 45° เข้าหาเหงือก ขยับสั้นๆ ประมาณหนึ่งซี่',
  'แนวเหงือก: ขนแปรงเอียง 45° เข้าหาเหงือก ขยับสั้นๆ เบามือ',
  'ด้านใน ฟันข้าง: ขนแปรงเอียง 45° เข้าหาเหงือก ขยับสั้นๆ ประมาณหนึ่งซี่',
  'ด้านใน ฟันหน้า: ตั้งแปรงขึ้น ขยับขึ้นลง',
  'ด้านบดเคี้ยว: วางแปรงราบ ถูไปมาสั้นๆ',
];

export function reviewBlocks(content) {
  const { th, services, about, articles, privacy } = content;
  const one = (what, v) => (v?.th ? [{ what, text: v.th }] : []);
  const many = (what, v, kind = 'list') => (v?.th?.length ? [{ what, [kind]: v.th }] : []);
  // a section of an article or of the privacy page: its paragraphs, then its list
  const section = (s) => [{ what: s.heading.th, text: s.paragraphs.th, ...(s.list?.th ? { list: s.list.th } : {}) }];
  const label = th.service;
  // the game of an article: what it says about teeth, not its buttons
  const game = (g) => {
    const w = g.words, pairs = (names, more) => names.th.map((n, i) => `${n}: ${more.th[i]}`);
    return [
      ...one('ใต้เกม', g.intro), ...one('บนป้ายชื่อเกม', g.tag), ...many('ป้ายก่อนเริ่ม', g.goals),
      ...(g.kind === 'brushing' ? [{ what: 'ใหม่: ท่าวางแปรงที่เกมแสดง (ยังไม่มีทันตแพทย์ตรวจ)', list: POSITIONS }, { what: 'คำแนะนำแต่ละด้าน', list: pairs(w.side_names, w.side_tips) },
        { what: 'ป้ายท่าแปรง', list: [w.pose_slant, w.pose_upright, w.pose_flat].map((p) => p.th.join(': ')) }, ...one('เมื่อแปรงแรงเกินไป', w.gentle)] : []),
      ...(g.kind === 'whitening' ? [{ what: 'คำแนะนำแต่ละรอบ', list: pairs(w.round_names, w.round_tips) }, { what: 'ป้ายช่วยดู', list: [w.hint_crown, w.hint_denture].map((p) => p.th.join(': ')) }] : []),
      ...(g.kind === 'toothpaste' ? [{ what: 'ใหม่: ปริมาณยาสีฟันตามอายุ', list: [w.rice_rule.th, w.pea_rule.th] }] : []),
      ...(g.ask ? [{ what: 'คำถามท้ายเกม', text: g.ask.question.th, list: [`ถูก: ${g.ask.yes.th}`, `ผิด: ${g.ask.no.th}`] }] : []),
      ...many('ดาว 3 ดวง', g.stars), { what: 'ข้อความตอนจบ', list: [...new Set([g.why.yes.th, g.why.no.th])] }, ...one('หมายเหตุใต้เกม', g.note), ...one('เมื่อเปิดเกมไม่ได้', g.shows),
    ];
  };
  return [
    ...services.map((s) => ({
      path: `/services/${s.id}/`,
      title: `บริการ: ${s.name.th}`,
      parts: [
        ...one('ใต้ชื่อ', s.subtitle), ...many(label.suits, s.suits), ...many(label.steps, s.steps, 'steps'), ...one(label.feel, s.feel), ...one(label.hygiene, s.hygiene),
        ...many(label.aftercare, s.aftercare), ...one('ราคา', s.price), ...many('แพ็กเกจ', s.packages), ...one('ระยะเวลา', s.duration), ...one('จำนวนครั้ง', s.visits),
      ],
    })),
    {
      path: '/about/',
      title: about.title.th,
      parts: [
        ...one('ข้อความนำ', about.intro), ...one(about.kids_title.th, about.kids_text), ...one('คำบรรยายรูป (เสียงอ่าน)', about.kids_alt),
        { what: about.steps_title.th, steps: about.steps.map((s) => `${s.title.th}: ${s.text.th}`) }, ...one('ใต้ขั้นตอน', about.steps_note), ...one('หัวข้อ', about.place_title),
      ],
    },
    ...articles.flatMap((a) => [{
      path: `/articles/${a.id}/`,
      title: `บทความ: ${a.title.th}`,
      parts: [...one('ข้อความนำ', a.lead), ...a.sections.flatMap(section), { what: 'แหล่งข้อมูล', list: a.sources.map((s) => s.name) }],
    }, ...(a.game ? [{ path: `/articles/${a.id}/`, title: `ใหม่ เกมในบทความ: ${a.game.title.th}`, parts: game(a.game) }] : [])]),
    { path: '/privacy/', title: privacy.title.th, parts: [...one('ข้อความนำ', privacy.lead), ...privacy.sections.flatMap(section)] },
  ];
}

const STYLE = `
  @page { size: A4; margin: 14mm 12mm; }
  * { box-sizing: border-box; }
  body { margin: 0 auto; max-width: 186mm; padding: 4mm 0; font: 10.5pt/1.5 "Noto Sans Thai Looped", "Leelawadee UI", Tahoma, sans-serif; color: black; background: white; }
  @media screen { body { max-width: 194mm; padding-inline: 4mm; } }
  h1 { font-size: 17pt; line-height: 1.3; margin: 0 0 2mm; }
  h2 { font-size: 13pt; line-height: 1.3; margin: 0 0 1.5mm; break-after: avoid; }
  h2 small { font-size: 9pt; font-weight: normal; }
  p, ul, ol { margin: 0; }
  .sign { display: flex; gap: 8mm; margin-top: 4mm; }
  .sign span { flex: 1; border-bottom: 1px solid black; }
  .questions { margin-top: 5mm; padding-inline-start: 7mm; break-after: page; }
  .questions li { margin-bottom: 3mm; break-inside: avoid; }
  .write { height: 13mm; margin-top: 1mm; border: 1px solid gray; }
  .block { display: grid; grid-template-columns: 1fr 52mm; gap: 0 4mm; margin-top: 6mm; padding-top: 3mm; border-top: 1px solid gray; }
  .block h2 { grid-column: 1 / -1; }
  .short { break-inside: avoid; }
  .answer { border: 1px solid gray; padding: 1.5mm 2mm; font-size: 9pt; }
  .part { margin-bottom: 1.5mm; }
  .part strong { display: block; font-size: 9pt; break-after: avoid; }
  .part ul, .part ol { padding-inline-start: 5mm; }
`;

export function thaiSheetHtml(content) {
  const t = (s) => esc(plain(s));
  const items = (list) => list.map((x) => `<li>${t(x)}</li>`).join('');
  const part = (p) => `<div class="part"><strong>${t(p.what)}</strong>${[].concat(p.text ?? []).map((x) => `<p>${t(x)}</p>`).join('')}${p.list ? `<ul>${items(p.list)}</ul>` : ''}${p.steps ? `<ol>${items(p.steps)}</ol>` : ''}</div>`;
  // a long text (an article, the privacy page) may run over two pages; a service stays whole
  const block = (b) => `<section class="block${b.path.startsWith('/services/') ? ' short' : ''}">
<h2>${t(b.title)} <small lang="en">${esc(b.path)}</small></h2>
<div>${b.parts.map(part).join('\n')}</div>
<div class="answer">OK / แก้เป็น</div>
</section>`;
  return `<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>คำถามและข้อความให้คลินิกตรวจ: Dente Clinic</title>
<style>${STYLE}</style>
</head>
<body>
<h1>คำถามถึงคลินิก</h1>
<p>เขียนคำตอบในช่องใต้คำถาม หน้าถัดไปเป็นข้อความบนเว็บไซต์ เขียน <span lang="en">OK</span> ถ้าใช้ได้ หรือเขียนข้อความที่ต้องการแทน</p>
<p class="sign">ผู้ตอบ <span></span> วันที่ <span></span></p>
<ol class="questions">
${QUESTIONS.map((q) => `<li>${esc(q)}<div class="write"></div></li>`).join('\n')}
</ol>
<h1>ข้อความบนเว็บไซต์</h1>
${reviewBlocks(content).map(block).join('\n')}
</body>
</html>
`;
}
