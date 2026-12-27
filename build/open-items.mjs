// Task 11 (P1-A19): everything that is still open in the data, in one place. Node built-ins only.
// openItems(content, today) → [{ group, stops, file, fields, text, out }]
//   group   who can close it: "client", "dentist" or "pao"
//   stops   a release stops on it
//   file, fields   what to change
//   text    what is open, in Thai (node build.mjs --status)
//   out     what a release leaves out because of it, in plain English (the build report); null = nothing
// statusReport(content, today) → the lines of node build.mjs --status
// content: as loadContent gives it, with the private dentists when there are any. Only ids and numbers of dentists are used here,
// never a name, a licence number or a photo.
import { isBlank } from './lang.mjs';

// The AI pictures of Phase 0: they carry the "ตัวอย่าง" badge whatever their flag says, so a release stops on them. A real picture
// gets a new name.
export const AI_HERO_IMAGES = new Set(['hero']);
export const AI_PROMO_IMAGES = new Set(['promo-braces', 'promo-implant', 'promo-kids', 'promo-whitening']);
export const AI_ARTICLE_IMAGES = new Set(['article-brushing', 'article-whitening', 'article-kids']);
export const heroPhotoReady = (photo) => photo.approved === true && !AI_HERO_IMAGES.has(photo.image);

const okTh = (x) => x.approved.th === true;
const okEn = (x) => x.approved.en === true;
const titleOf = (x) => `"${(x.title ?? x.name).th}"`;
const nullPaths = (v, path) => (v === null ? [path] : typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => nullPaths(x, path ? `${path}.${k}` : k)) : []);

export function openItems(content, today) {
  const { clinic, about, privacy, services, dentists, reviews, articles, faq, promotions, en } = content;
  const items = [];
  const adder = (group) => (open, file, fields, text, { stops = false, out = null } = {}) => {
    if (open) items.push({ group, stops, file, fields: [].concat(fields), text, out });
  };
  const [client, dentist, pao] = ['client', 'dentist', 'pao'].map(adder);
  const CLINIC = 'content/clinic.json', PRIVACY = 'content/privacy.json', ABOUT = 'content/about.json', SERVICES = 'content/services.json';
  const FAQ = 'content/faq.json', ARTICLES = 'content/articles.json', REVIEWS = 'content/reviews.json', PROMOTIONS = 'content/promotions.json', EN = 'content/en.json';
  const STOPS = { stops: true };
  const no = (list, ok) => list.filter((x) => !ok(x));
  const partOf = (list, name, rest = '') => {
    const n = no(list, okTh).length;
    return `${n} of ${list.length} ${name}${rest && n === list.length ? rest : ''}`;
  };
  const partTh = (list, name, ok = okTh) => `${name} ${no(list, ok).length} จาก ${list.length}`;
  const publishedArticles = articles.filter(okTh), publishedFaq = faq.questions.some(okTh);
  const waitingPromos = promotions.filter((p) => isBlank(p.end) || p.end >= today);

  // ---------- the clinic ----------
  client(privacy.controller === null, PRIVACY, 'controller', 'ชื่อเจ้าของคลินิกหรือบริษัทที่จะใส่ในนโยบายความเป็นส่วนตัว', STOPS);
  client(privacy.retention === null, PRIVACY, 'retention', 'เก็บข้อมูลนัดหมายและแชตของคนไข้ไว้นานเท่าไร', STOPS);
  client(privacy.recipients === null, PRIVACY, 'recipients', 'ส่งข้อมูลคนไข้ให้ใครบ้าง เช่น แล็บทำฟัน หรือสำนักงานประกันสังคม', STOPS);
  client(!okTh(privacy), PRIVACY, 'approved.th', 'อนุมัติข้อความนโยบายความเป็นส่วนตัว', STOPS);
  const aiHero = AI_HERO_IMAGES.has(clinic.hero_photo.image);
  client(!heroPhotoReady(clinic.hero_photo), CLINIC, ['hero_photo.image', 'hero_photo.shape', 'hero_photo.alt.th', 'hero_photo.approved'],
    aiHero ? 'รูปจริงสำหรับหน้าแรก ที่คลินิกอนุมัติแล้ว (ตอนนี้ยังเป็นภาพ AI)' : 'อนุมัติรูปใหญ่ในหน้าแรก', STOPS);
  client(!clinic.confirmed.sso_no_upfront, CLINIC, 'confirmed.sso_no_upfront', '"ไม่ต้องสำรองจ่าย" ใช้ได้กับขูดหินปูน อุดฟัน ถอนฟัน ผ่าฟันคุด และฟันปลอม ทุกอย่างหรือไม่', { out: '"no advance payment", the second line of the social security badge on the home' });
  client(!clinic.confirmed.hero_note, CLINIC, 'confirmed.hero_note', '"แอดมินตอบกลับในเวลาทำการ" (ใต้ปุ่มจองในหน้าแรก) ตรงกับที่คลินิกทำหรือไม่', { out: 'the note under the booking button of the home ("replies in opening hours")' });
  client(!clinic.confirmed.chip_sterilise, CLINIC, 'confirmed.chip_sterilise', 'ป้าย "ฆ่าเชื้ออุปกรณ์" ในหน้าแรก ใช้ได้หรือไม่', { out: 'the small label about sterilised instruments on the home' });
  client(!clinic.confirmed.first_visit, CLINIC, 'confirmed.first_visit', 'สามขั้นตอน "มาครั้งแรก ทำอะไรบ้าง" ในหน้าแรก ตรงกับที่คลินิกทำหรือไม่', { out: 'the "First visit" section of the home (three steps)' });
  client(!about.kids_photo_approved, ABOUT, 'kids_photo_approved', 'ให้ใช้รูปมุมเด็กเล่นบนเว็บได้หรือไม่', { out: 'the play corner photo, on the home and the about page (the text about the play corner stays)' });
  client(!clinic.interior_photo_approved, CLINIC, 'interior_photo_approved', 'ให้ใช้รูปเคาน์เตอร์บนเว็บได้หรือไม่', { out: 'the reception photo, on the home and the contact page' });
  client(clinic.address_verified !== true, CLINIC, 'address_verified', 'ยืนยันที่อยู่ของคลินิก');
  for (const s of services.filter((x) => x.meaning_verified === false)) client(true, SERVICES, 'meaning_verified', `"${s.name.th}" ในรายการบริการ หมายถึงฟันปลอมฐานนิ่ม หรือฟันยางกันกระแทกตอนเล่นกีฬา`, { stops: okTh(s) });
  client(!okTh(about), ABOUT, 'approved.th', 'อนุมัติข้อความหน้าเกี่ยวกับเรา', { out: 'the about page' });
  const ready = (d) => okTh(d) && d.placeholder !== true;
  const reviewers = new Set([...publishedArticles.map((a) => a.reviewer), publishedFaq ? faq.reviewer : null].filter(Boolean));
  client(!dentists.every(ready), 'content-private/dentists.json', 'approved.th', `${partTh(dentists, 'ทันตแพทย์', ready)} ท่าน ยังไม่ได้ยินยอมให้ใส่ชื่อ เลขที่ใบอนุญาต วุฒิ และรูป`,
    { stops: dentists.some((d) => reviewers.has(d.id) && !ready(d)), out: partOf(dentists, 'dentists', ', so the whole dentists page') });
  client(!reviews.every(okTh), REVIEWS, 'approved.th', `${partTh(reviews, 'รีวิว')} อัน ยังไม่ได้อนุมัติ`, { out: partOf(reviews, 'reviews', ', so the reviews page and the section on the home') });
  client(faq.reviewed === null || !faq.reviewer, FAQ, ['reviewed', ...(faq.reviewer ? [] : ['reviewer'])], 'วันที่ตรวจเนื้อหาคำถามที่พบบ่อย', { stops: publishedFaq });
  const unread = (a) => !a.reviewer || !a.reviewed;
  client(articles.some(unread), ARTICLES, ['reviewer', 'reviewed'], `ทันตแพทย์ท่านใดเป็นผู้ตรวจบทความ และตรวจวันไหน: ${articles.filter(unread).map(titleOf).join(', ')}`, { stops: publishedArticles.some(unread) });
  const unsigned = waitingPromos.filter((p) => !okTh(p));
  for (const p of unsigned) client(true, PROMOTIONS, ['price', 'condition', 'end', 'approved.th'], `โปรโมชัน ${titleOf(p)}: ราคา เงื่อนไข วันหมดเขต และอนุมัติ`, { out: `the promotion "${p.id}"` });
  client(!en._approved, EN, '_approved', 'ตรวจข้อความอังกฤษ ด้วยแผ่น for-claude/review-sheets/th-en-review.html', { out: 'the English pages' });
  client(!services.every(okEn), SERVICES, 'approved.en', `${partTh(services, 'ชื่อและข้อความบริการภาษาอังกฤษ', okEn)} อย่าง ยังไม่ได้อนุมัติ`, { out: en._approved ? `${no(services, okEn).length} of ${services.length} services in English` : null });
  const homeQuestions = faq.questions.filter((q) => Number.isInteger(q.home)), enReviews = reviews.filter((r) => r.lang === 'en');
  client(!homeQuestions.every(okEn), FAQ, 'approved.en', `${partTh(homeQuestions, 'คำถามในหน้าแรกภาษาอังกฤษ', okEn)} ข้อ ยังไม่ได้อนุมัติ`, { out: en._approved ? `${no(homeQuestions, okEn).length} of ${homeQuestions.length} questions on the English home` : null });
  client(!enReviews.every(okEn), REVIEWS, 'approved.en', 'รีวิวที่ลูกค้าเขียนเป็นภาษาอังกฤษ ยังไม่ได้อนุมัติสำหรับหน้าภาษาอังกฤษ', { out: en._approved ? 'the review on the English home' : null });
  const noEnglish = nullPaths(en, '');
  client(noEnglish.length > 0, EN, noEnglish, 'ข้อความอังกฤษที่ยังไม่มี');
  client(clinic.hero_photo.alt.en === null, CLINIC, 'hero_photo.alt.en', 'คำบรรยายรูปในหน้าแรก ภาษาอังกฤษ');

  // ---------- a dentist ----------
  dentist(!services.every(okTh), SERVICES, 'approved.th', `${partTh(services, 'บริการ')} อย่าง ยังไม่ได้ตรวจ: ${no(services, okTh).map((s) => s.id).join(', ')}`, { stops: !services.some(okTh), out: `${partOf(services, 'services')}, each with its own page` });
  dentist(!faq.questions.every(okTh), FAQ, 'approved.th', `${partTh(faq.questions, 'คำถามที่พบบ่อย')} ข้อ ยังไม่ได้ตรวจ`, { out: partOf(faq.questions, 'questions', ', so the questions page and the section on the home') });
  dentist(!articles.every(okTh), ARTICLES, 'approved.th', `${partTh(articles, 'บทความ')} เรื่อง ยังไม่ได้ตรวจ: ${no(articles, okTh).map((a) => a.id).join(', ')}`, { out: partOf(articles, 'articles', ', so the articles page and the section on the home') });

  // ---------- Pao ----------
  pao(!clinic.site_url, CLINIC, 'site_url', 'ที่อยู่เว็บไซต์จริง (ขึ้นต้นด้วย https://)', STOPS);
  pao(clinic.line_verified !== true, CLINIC, 'line_verified', `กดปุ่มจองบนมือถือจริง แล้วดูว่าเปิดแชต LINE ${clinic.line_id} ของคลินิก`, STOPS);
  pao(privacy.effective === null, PRIVACY, 'effective', 'วันที่นโยบายความเป็นส่วนตัวเริ่มใช้ (ปี ค.ศ. เช่น 2027-01-31)', STOPS);
  const aiArticles = articles.filter((a) => AI_ARTICLE_IMAGES.has(a.image));
  pao(aiArticles.length > 0, ARTICLES, 'image', `เปลี่ยนรูปบทความที่ยังเป็นภาพ AI: ${aiArticles.map((a) => a.id).join(', ')}`, { stops: aiArticles.some(okTh) });
  const aiPromos = waitingPromos.filter((p) => AI_PROMO_IMAGES.has(p.image));
  pao(aiPromos.length > 0, PROMOTIONS, 'image', `เปลี่ยนรูปโปรโมชันที่ยังเป็นภาพ AI: ${aiPromos.map((p) => p.id).join(', ')}`, { stops: aiPromos.some(okTh) });
  pao(clinic.licence.verified !== true, CLINIC, 'licence.verified', `เทียบเลขที่ใบอนุญาตคลินิก ${clinic.licence.number} กับใบอนุญาตจริง`);
  pao(clinic.maps_verified !== true, CLINIC, 'maps_verified', 'เปิดลิงก์ Google Maps บนมือถือ แล้วดูว่าหมุดอยู่ที่คลินิก');
  for (const p of waitingPromos.filter((x) => okTh(x) && isBlank(x.approval_ref))) pao(true, PROMOTIONS, 'approval_ref', `เลขที่อนุมัติโฆษณาของโปรโมชัน ${titleOf(p)}`);
  pao(clinic.line_icon_official !== true, CLINIC, 'line_icon_official', 'ไอคอน LINE ทางการ (ตอนนี้ใช้รูปที่เราวาดเอง)');
  return items;
}

export const leftOut = (content, today) => openItems(content, today).map((i) => i.out).filter(Boolean);

const GROUPS = [['client', 'ลูกค้าต้องตอบ'], ['dentist', 'ทันตแพทย์ต้องตรวจ'], ['pao', 'เปาต้องทำ']];

export function statusReport(content, today) {
  const items = openItems(content, today);
  if (!items.length) return [`สิ่งที่ยังรออยู่ (${today}): ไม่มีอะไรค้าง`];
  const stops = items.filter((i) => i.stops).length;
  return [
    `สิ่งที่ยังรออยู่ (${today}): ${items.length} เรื่อง`,
    `* = ต้องเสร็จก่อน ถึงจะสร้างเว็บจริงได้ (${stops} เรื่อง)   - = เปิดเว็บก่อนได้`,
    ...GROUPS.flatMap(([id, title]) => {
      const own = items.filter((i) => i.group === id).sort((a, b) => b.stops - a.stops);
      return own.length ? ['', `${title} (${own.length})`, ...own.flatMap((i) => [`  ${i.stops ? '*' : '-'} ${i.text}`, `      ไฟล์ ${i.file}  ช่อง ${i.fields.join(', ')}`])] : [];
    }),
  ];
}
