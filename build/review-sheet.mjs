// Task 9 (P1-A17): the sheet on which the clinic checks the English texts: Thai and English side by side, grouped by page, with an
// empty column to write in, for A4 paper. Node built-ins only; it is not part of the website.
// sheetGroups(content) → [{ path, title, rows: [{ what, th, en }] }]   every text comes from the data; a missing side is null
// sheetHtml(groups)    → one HTML page that loads nothing
// The file is written by for-claude/scripts/review-sheet.mjs. Dentists stand on no English page, so none of their data is read.
import { timeRangeText } from './units.mjs';
import { formatMonth } from './promos.mjs';

export const plain = (s) => (typeof s === 'string' ? s.replace(/<[^>]+>/g, '').replace(/⁠/g, '').trim() : null);
const fill = (s, review) => s?.replace('{initial}', review.initial).replace('{rating}', review.rating) ?? null;
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function sheetGroups(content) {
  const { th, en, clinic, services, about, seo } = content;
  const at = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);
  const row = (what, a, b) => ({ what, th: plain(a), en: plain(b) });
  const ui = (what, path) => row(what, at(th, path), at(en, path));       // a text of th.json / en.json
  const both = (what, v) => row(what, v?.th, v?.en);                       // a { th, en } field
  const list = (what, v) => (v?.th ?? []).map((t, i) => row(`${what} ${i + 1}`, t, v.en?.[i]));
  const title = (thTitle, enTitle) => row('ชื่อหน้า (แท็บและผลค้นหา)', `${thTitle} | ${th.meta.site_title}`, `${enTitle} | ${en.meta.site_title}`);
  const count = (s) => s?.replace('{count}', services.length);   // Task 11: all services stand in the sheet
  const found = (id, enText = seo.descriptions.en[id]) => row('คำอธิบายในผลค้นหา', count(seo.descriptions.th[id]), count(enText));
  const label = (s) => both('ชื่อบริการ', s.short ?? s.name);
  const nav = (key) => ui('เมนู', `nav.${key}`);

  const shared = [
    row('คำบรรยายรูปเมื่อแชร์ลิงก์', seo.share_alt.th, seo.share_alt.en), ui('ข้อความ LINE ที่พิมพ์ไว้ให้', 'line_prefill'),
    nav('home'), nav('services'), nav('contact'), row('เมนูท้ายหน้า', th.nav.dentists, `${en.nav.dentists} (Thai)`),
    ui('ลิงก์ข้ามเมนู', 'skip_link'), ui('ปุ่มเมนู', 'header.menu_button'), ui('ชื่อเมนู (เสียงอ่าน)', 'header.nav_label'), ui('ปุ่มบนหัวเว็บ', 'header.book'),
    ui('ปุ่ม LINE (เสียงอ่าน)', 'header.line_chat_label'), ui('ก่อนเบอร์โทร', 'hero.call_or'), ui('ปุ่มจอง', 'service.book_line'),
    ui('แถบล่างบนมือถือ (เสียงอ่าน)', 'action_bar.label'), ui('แถบล่างบนมือถือ', 'action_bar.call'), ui('แถบล่างบนมือถือ', 'action_bar.book_line'),
    ui('ท้ายหน้า', 'footer.licence_prefix_html'), ui('ท้ายหน้า', 'footer.phone_prefix'), ui('ท้ายหน้า', 'footer.privacy'), ui('เมนูท้ายหน้า (เสียงอ่าน)', 'footer.nav_label'),
    ui('ปุ่มเปลี่ยนภาษา (เสียงอ่าน)', 'lang_switch.label'), both('ที่อยู่', clinic.address), ui('คำชี้แจง', 'disclaimer'),
    ...['suits', 'steps', 'feel', 'aftercare', 'cost', 'cost_ask'].map((k) => ui('หัวข้อในหน้าบริการ', `service.${k}`)),
  ];
  const place = [
    ui('หัวข้อ', 'contact.hours'), ...clinic.hours.map((h) => row('วันและเวลา', `${h.days.th} ${timeRangeText(h.open, h.close, 'th')}`, `${h.days.en} ${timeRangeText(h.open, h.close, 'en')}`)),
    ui('หัวข้อ', 'contact.address'), ui('ปุ่มแผนที่', 'contact.maps_html'), ui('คำบรรยายรูป (เสียงอ่าน)', 'contact.photo_alt'),
  ];
  const h = (what, key) => ui(what, `home.${key}`);
  const review = content.reviews.find((r) => r.lang === 'en');
  const questions = content.faq.questions.filter((q) => Number.isInteger(q.home)).sort((a, b) => a.home - b.home);
  const home = [
    row('ชื่อหน้า (แท็บและผลค้นหา)', seo.titles.home.th, seo.titles.home.en), found('home', en.meta.description),   // Task 10
    h('บรรทัดเล็กบนสุด', 'hero.eyebrow_html'), h('หัวข้อใหญ่ บรรทัด 1', 'hero.title_line_1'), h('หัวข้อใหญ่ บรรทัด 2', 'hero.title_line_2_html'),
    h('ป้ายประกันสังคม', 'hero.sso_title'), h('ป้ายประกันสังคม', 'hero.sso_text'), row('ในป้ายประกันสังคม', `${th.home.hero.sso_items.join(' ')} ${th.home.hero.lead}`, en.home.hero.lead), h('ปุ่ม', 'hero.book'), h('ใต้ปุ่ม', 'hero.note'), h('ปุ่ม', 'hero.services_button'),
    h('ป้ายเล็ก', 'hero.chip_licence_html'), h('ป้ายเล็ก', 'hero.chip_dentists'), h('ป้ายเล็ก', 'hero.chip_sterilise'), both('คำบรรยายรูป (เสียงอ่าน)', clinic.hero_photo.alt),
    h('หัวข้อ', 'facts.title'), h('หัวข้อย่อย', 'facts.evening_title_html'), h('วันหยุด', 'facts.weekend_label_html'), h('หัวข้อย่อย', 'facts.dentists_title_html'), h('ลิงก์', 'facts.dentists_link_html'),
    h('หัวข้อย่อย', 'facts.kids_title'), h('ข้อความ', 'facts.kids_text_html'), both('คำบรรยายรูป (เสียงอ่าน)', about.kids_alt), h('ประโยคปิด', 'facts.quote_html'),
    h('หัวข้อ', 'first_visit.title'), h('ใต้หัวข้อ', 'first_visit.subtitle'),
    ...th.home.first_visit.steps.flatMap((step, i) => ['title_html', 'text_html'].map((k) => row(`ขั้นที่ ${i + 1}`, step[k], en.home.first_visit.steps[i]?.[k]))),
    h('หัวข้อ', 'services_title_html'), ui('ลิงก์', 'services.view_all'), ...services.filter((s) => s.featured).sort((a, b) => a.featured - b.featured).map(label),
    h('หัวข้อ', 'reviews_title_html'), h('ใต้หัวข้อ', 'reviews_subtitle'),
    ...(review ? [
      row('รีวิวที่ลูกค้าเขียนเป็นภาษาอังกฤษ (ไม่แปล ไม่แก้)', null, review.text),
      ...(review.date ? [row('เดือนของรีวิว', `· ${formatMonth(review.date, 'th')}`, `· ${formatMonth(review.date, 'en')}`)] : []),
      ...(review.rating === null ? [ui('คะแนน', 'reviews.recommends')] : [ui('คะแนน', 'reviews.rating_text')]), ui('ชื่อผู้รีวิว', 'reviews.name'), ui('ชื่อผู้รีวิว (เสียงอ่าน)', 'reviews.by'),
    ].map((r) => ({ ...r, th: fill(r.th, review), en: fill(r.en, review) })) : []),
    ui('ใต้รีวิว', 'reviews.note'),               // Task 10: the link to the Thai reviews page is gone
    h('หัวข้อ', 'faq_title'),
    ...questions.flatMap((q, i) => {
      const s = services.find((x) => x.id === q.service), name = s && (s.short ?? s.name);
      return [both(`คำถาม ${i + 1}`, q.question), both(`คำตอบ ${i + 1}`, q.answer), ...(name ? [row(`ลิงก์ ${i + 1}`, `${th.faq.service} ${name.th}`, `${en.faq.service} ${name.en}`)] : [])];
    }),
    h('หัวข้อ', 'contact_title'), ui('หัวข้อ', 'contact.phone'), ...place,
  ];
  return [
    { path: '*', title: 'ทุกหน้า: หัวเว็บ ท้ายเว็บ และข้อความที่ใช้ซ้ำ', rows: shared },
    { path: '/en/', title: 'หน้าแรก', rows: home },
    { path: '/en/services/', title: 'บริการของเรา', rows: [title(th.nav.services, en.nav.services), found('services'), ...services.map((s) => both('ชื่อบริการ', s.name))] },
    ...services.map((s) => ({
      path: `/en/services/${s.id}/`,
      title: `บริการ: ${s.name.th}`,
      rows: [
        row('ชื่อหน้า (แท็บและผลค้นหา)', `${s.name.th} | ${th.meta.site_title}`, en.meta.service_title.replace('{service}', s.name.en)),
        both('ชื่อบริการ', s.name), both('ใต้ชื่อ และในผลค้นหา', s.subtitle),
        row('ข้อความ LINE ที่พิมพ์ไว้ให้', `${th.service.line_prefill_prefix}${s.name.th}`, `${en.service.line_prefill_prefix}${s.name.en}`),
        ...list('เหมาะกับใคร', s.suits), ...list('ขั้นตอน', s.steps), both('ความรู้สึก', s.feel), ...list('การดูแลหลังทำ', s.aftercare),
        ...(s.id === 'pediatric-dentistry' ? [ui('ป้ายข้างน้องผู้หญิง', 'service.kid_press'), ui('ชื่อปุ่ม (เสียงอ่าน)', 'service.kid_next')] : []),   // P2-A8
      ],
    })),
    { path: '/en/contact/', title: 'ติดต่อและเส้นทาง', rows: [title(th.contact.title, en.contact.title), found('contact'), ui('หัวข้อใหญ่', 'contact.title'), ui('ใต้ปุ่มจอง', 'contact.note'), ...place] },
  ];
}

const STYLE = `
  @page { size: A4; margin: 14mm 12mm; }
  * { box-sizing: border-box; }
  body { margin: 0 auto; max-width: 186mm; padding: 4mm 0; font: 10.5pt/1.5 "Noto Sans Thai Looped", "Leelawadee UI", Tahoma, sans-serif; color: black; background: white; }
  h1 { font-size: 17pt; line-height: 1.3; margin: 0 0 2mm; }
  h2 { font-size: 13pt; line-height: 1.3; margin: 9mm 0 2mm; break-after: avoid; }
  h2 small { font-size: 9pt; font-weight: normal; }
  p { margin: 0 0 2mm; }
  .sign { display: flex; gap: 8mm; margin-top: 5mm; }
  .sign span { flex: 1; border-bottom: 1px solid black; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
  th, td { border: 1px solid gray; padding: 1.5mm 2mm; text-align: start; vertical-align: top; overflow-wrap: break-word; }
  thead th { background: whitesmoke; print-color-adjust: exact; }
  .what { width: 17%; font-size: 9pt; font-weight: normal; }
  .side { width: 29%; }
  .answer { width: 25%; }
  .none { font-size: 9pt; font-style: italic; }
`;

export function sheetHtml(groups) {
  const cell = (text, lang) => (text === null ? '<td class="side none">ไม่มี</td>' : `<td class="side" lang="${lang}">${esc(text)}</td>`);
  const table = (g) => `<section>
<h2>${esc(g.title)}${g.path === '*' ? '' : ` <small lang="en">${esc(g.path)}</small>`}</h2>
<table>
<thead><tr><th class="what" scope="col">ตำแหน่ง</th><th class="side" scope="col">ไทย</th><th class="side" scope="col">English</th><th class="answer" scope="col">OK / แก้เป็น</th></tr></thead>
<tbody>
${g.rows.map((r) => `<tr><th class="what" scope="row">${esc(r.what)}</th>${cell(r.th, 'th')}${cell(r.en, 'en')}<td class="answer"></td></tr>`).join('\n')}
</tbody>
</table>
</section>`;
  return `<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ตรวจข้อความอังกฤษ: Dente Clinic</title>
<style>${STYLE}</style>
</head>
<body>
<h1>ตรวจข้อความอังกฤษของเว็บไซต์ <span lang="en">Dente Clinic</span></h1>
<p>ช่องขวาสุด: เขียน <span lang="en">OK</span> ถ้าใช้ได้ หรือเขียนข้อความที่ต้องการแทน</p>
<p class="sign">ผู้ตรวจ <span></span> วันที่ <span></span></p>
${groups.map(table).join('\n')}
</body>
</html>
`;
}
