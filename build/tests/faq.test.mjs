// Task 8b (P1-A16): the questions: data, facts equal to clinic.json, /faq/, home, service pages, links, menu, release.
// (Task 7 had seven questions on the home only.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { loadContent, validateContent } from '../content.mjs';
import { timeRangeText } from '../units.mjs';
import { REVIEWER, contentWithArticles, privateWithReviewer } from './article-fixtures.mjs';
import { CATEGORIES, NINE, faqFile, question } from './faq-fixtures.mjs';
import { editJson, finishPrivacy, releaseAssets } from './release-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-25T05:00:00Z');
const OK = { th: true, en: false };
const json = (path) => JSON.parse(readFileSync(join(ROOT, path), 'utf8'));
const has = (lines, ...parts) => lines.some((l) => parts.every((p) => l.includes(p)));
const SOURCE = json('for-claude/specs/2026-12-25-phase1-task8b-faq.json');

function run(faq, opts = {}) {
  const outDir = join(mkdtempSync(join(tmpdir(), 'dente-8b-')), 'dist');
  const result = build({ mode: 'preview', outDir, now: NOW, contentDir: faq ? contentWithArticles({ faq }) : undefined, ...opts });
  return { result, outDir, read: (p) => readFileSync(join(outDir, p), 'utf8'), exists: (p) => existsSync(join(outDir, p)) };
}
const once = (fn) => { let v; return () => (v ??= fn()); };
const seed = once(() => run(null));
const none = once(() => run(faqFile([])));
const nine = once(() => run(faqFile(NINE), { privateDir: privateWithReviewer() }));
const PAGE = 'faq/index.html';
const mainOf = (html) => /<main id="main">[\s\S]*?<\/main>/.exec(html)[0];
const homeFaq = (site) => /<section id="faq"[\s\S]*?<\/section>/.exec(site.read('index.html'))?.[0] ?? null;
const serviceFaq = (site, id) => /<section class="(?:info-row info-row--faq|care-part care-faq)"[\s\S]*?<\/section>/.exec(site.read(`services/${id}/index.html`))?.[0] ?? null;
const items = (html) => html.match(/<details[\s\S]*?<\/details>/g) ?? [];
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const plain = (html) => unesc(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const asked = (d) => plain(/<summary[^>]*>([\s\S]*?)<\/summary>/.exec(d)[1]);
const answered = (d) => plain(/<p class="faq-item__answer">([\s\S]*?)<\/p>/.exec(d)[1]);
const linkOf = (d) => /<a class="faq-item__link" href="([^"]*)">([\s\S]*?)<\/a>/.exec(d)?.slice(1, 3).map(plain) ?? null;
const groups = (html) => [...html.matchAll(/<section id="([^"]+)" class="faq-group[^"]*"[\s\S]*?<\/section>/g)].map((m) => ({ id: m[1], html: m[0], title: plain(/<h2[\s\S]*?<\/h2>/.exec(m[0])[0]) }));
const pills = (html) => [...(/<ul class="faq-topics"[\s\S]*?<\/ul>/.exec(html)?.[0] ?? '').matchAll(/<a [^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g)].map((m) => [m[1], m[2]]);
const HEADER = /<nav id="site-nav"[^>]*>([\s\S]*?)<\/nav>/;
const FOOTER = /<nav class="site-footer__nav"[^>]*>([\s\S]*?)<\/nav>/;
const menu = (html, re) => [...re.exec(html)[1].matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]+)<\/a>/g)].map((m) => ({ href: m[1], text: m[2] }));
const texts = (q) => [q.question.th, q.answer.th];

// ---------- the data ----------

test('seed: content/faq.json is the source file: 10 categories, 52 questions, nothing approved', () => {
  assert.deepEqual(json('content/faq.json'), SOURCE);
  assert.equal(SOURCE.categories.length, 10);
  assert.equal(SOURCE.questions.length, 52);
  assert.ok(SOURCE.questions.every((q) => q.approved.th === false && q.approved.en === false));
});

// The same facts live in clinic.json: a later change there must not leave the answers behind.
test('facts: phone number, LINE id, opening times and Facebook name in the answers are those of clinic.json', () => {
  const clinic = json('content/clinic.json');
  const answers = json('content/faq.json').questions.map((q) => q.answer.th).join('\n');
  const found = (re) => [...new Set(answers.match(re) ?? [])];
  assert.deepEqual(found(/\d{2,3}[ -]\d{3}[ -]\d{4}|0\d{8,9}/g), [clinic.phone.display]);
  assert.deepEqual(found(/@[\w.-]+/g), [clinic.line_id]);
  assert.deepEqual(found(/\d{1,2}[.:]\d{2}\s*[–-]\s*\d{1,2}[.:]\d{2} น\./g), clinic.hours.map((h) => timeRangeText(h.open, h.close, 'th')));
  assert.deepEqual(found(/Facebook \S+/g), [`Facebook ${clinic.name.th}`]);
});

// ---------- validator ----------

function errorsFor(questions, over) {
  const { content } = loadContent(join(ROOT, 'content'));
  content.faq = faqFile(questions, over);
  return validateContent(content).errors;
}

test('validator: the fixture passes, waiting, and approved with reviewer and date', () => {
  assert.deepEqual(errorsFor(NINE), []);
  assert.deepEqual(errorsFor([question({ approved: OK })], { reviewed: '2026-12-20' }), []);
  assert.deepEqual(errorsFor([question()], { reviewer: null }), []);
});

test('validator: unknown category or service, a bad home place and empty texts are errors that name the question', () => {
  for (const [field, bad] of [['category', ['no-such', null]], ['service', ['no-such', 3]], ['home', [0, 9, 1.5, '1']], ['question', [{ th: '', en: null }, null]], ['answer', [{ th: '', en: null }, null]]]) {
    for (const v of bad) assert.ok(has(errorsFor([question({ [field]: v })]), 'faq[0] (id "q1")', field), `${field} ${JSON.stringify(v)}`);
  }
});

test('validator: ids are used once, also between questions and categories (both are addresses on one page)', () => {
  assert.ok(has(errorsFor([question(), question()]), 'faq', 'duplicate id "q1"'));
  assert.ok(has(errorsFor([question({ id: 'emergency' })]), '"emergency"', 'category'));
  assert.ok(has(errorsFor([question()], { categories: [...CATEGORIES, CATEGORIES[0]] }), 'fx-general', 'duplicate'));
  for (const id of ['with space', 'main', 'site-nav']) assert.ok(has(errorsFor([question({ id })]), 'faq[0]', 'id'), id);
});

test('validator: each home place is used once', () => {
  assert.ok(has(errorsFor([question({ home: 1 }), question({ id: 'q2', home: 1 })]), 'faq', 'home 1', '"q1"', '"q2"'));
});

test('validator: the reviewer is a dentist id (never a name), reviewed a date; an approved question needs both', () => {
  assert.ok(has(errorsFor([question()], { reviewer: 'dentist-99' }), 'faq.json', 'reviewer'));
  assert.ok(!errorsFor([question()], { reviewer: REVIEWER.name }).join('\n').includes(REVIEWER.name), 'the message does not repeat a name');
  assert.ok(has(errorsFor([question()], { reviewed: '25/12/2026' }), 'faq.json', 'reviewed'));
  assert.ok(has(errorsFor([question({ approved: OK })]), 'faq[0]', 'approved', 'reviewed'));
  assert.ok(has(errorsFor([question({ approved: OK })], { reviewer: null, reviewed: '2026-12-20' }), 'faq[0]', 'approved', 'reviewer'));
});

test('validator: the old list shape and a category without a title are errors', () => {
  const { content } = loadContent(join(ROOT, 'content'));
  content.faq = [question()];
  assert.ok(has(validateContent(content).errors, 'faq.json'));
  assert.ok(has(errorsFor([question()], { categories: [{ id: 'fx-general', title: { th: '', en: null } }] }), 'faq.json', 'categories[0]', 'title'));
  assert.ok(has(errorsFor([question()], { categories: null }), 'faq.json', 'categories'));
});

// ---------- /faq/ ----------

test('/faq/: h1, every category in file order with its questions, word for word, all closed, each with its own address', () => {
  const html = mainOf(seed().read(PAGE));
  assert.match(html, /<h1 class="page-header__title">คำถามที่พบบ่อย<\/h1>/);
  const list = groups(html);
  assert.deepEqual(list.map((g) => [g.id, g.title]), SOURCE.categories.map((c) => [c.id, c.title.th]));
  for (const g of list) {
    const want = SOURCE.questions.filter((q) => q.category === g.id);
    assert.deepEqual(items(g.html).map((d) => [asked(d), answered(d)]), want.map(texts), g.id);
    assert.deepEqual(items(g.html).map((d) => /^<details id="([^"]+)"/.exec(d)?.[1]), want.map((q) => q.id), g.id);
  }
  assert.equal(items(html).length, 52);
  for (const d of items(html)) assert.doesNotMatch(d, /^<details[^>]*\sopen/);
});

test('/faq/: category links are plain text pills to their category; no search box, no source, no English', () => {
  const html = mainOf(seed().read(PAGE));
  assert.deepEqual(pills(html), SOURCE.categories.map((c) => [`#${c.id}`, c.title.th]));   // the inner HTML is the text alone: no icon
  assert.doesNotMatch(html, /<input|<form|type="search"|tech-lead/);
  for (const q of SOURCE.questions.filter((x) => x.question.en)) assert.ok(!html.includes(q.question.en) && !html.includes(q.answer.en), q.id);
});

test('/faq/: every id on the page is used once', () => {
  const ids = [...seed().read(PAGE).matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, ids.filter((x, i) => ids.indexOf(x) !== i).join(', '));
});

test('/faq/: a category without a question has no section and no link', () => {
  const html = mainOf(nine().read(PAGE));
  assert.deepEqual(groups(html).map((g) => g.id), ['fx-general', 'emergency']);
  assert.deepEqual(pills(html).map((p) => p[0]), ['#fx-general', '#emergency']);
  assert.ok(!html.includes('หมวดทดสอบที่ว่าง'));
});

test('/faq/: the service link "ดูบริการ <name>" after an answer with a service, none elsewhere', () => {
  const list = items(mainOf(seed().read(PAGE)));
  const names = Object.fromEntries(json('content/services.json').map((s) => [s.id, s.short?.th ?? s.name.th]));
  assert.deepEqual(list.map(linkOf), SOURCE.categories.flatMap((c) => SOURCE.questions.filter((q) => q.category === c.id))
    .map((q) => (q.service ? [`../services/${q.service}/index.html`, `ดูบริการ ${names[q.service]}`] : null)));
});

test('/faq/: the phone stands above the questions of the emergency category only', () => {
  const clinic = json('content/clinic.json');
  for (const g of groups(mainOf(seed().read(PAGE)))) {
    const before = g.html.slice(0, g.html.indexOf('<details'));
    assert.equal(before.includes(`href="${clinic.phone.tel}"`), g.id === 'emergency', g.id);
  }
});

const endOf = (site) => { const html = mainOf(site.read(PAGE)); return html.slice(html.lastIndexOf('</details>')); };

test('/faq/ end: reviewer, date, short disclaimer, then the closing question with phone, LINE and Facebook', () => {
  const site = run(faqFile(NINE, { reviewed: '2026-12-20' }), { privateDir: privateWithReviewer() });
  const end = endOf(site), txt = plain(end), clinic = json('content/clinic.json');
  assert.ok(txt.includes(`ผู้ตรวจสอบเนื้อหา: ${REVIEWER.name}`), txt);
  assert.ok(txt.includes(REVIEWER.licence_no));
  assert.match(txt, /ปรับปรุงเมื่อ 20 ธันวาคม 2569/);
  assert.doesNotMatch(txt, /รอวันที่จากคลินิก|รอทันตแพทย์ตรวจทาน/);
  const at = ['ผู้ตรวจสอบเนื้อหา', 'ปรับปรุงเมื่อ', json('content/th.json').articles.disclaimer, 'ยังมีข้อสงสัยเกี่ยวกับสุขภาพฟัน?'].map((s) => txt.indexOf(s));
  assert.ok(at.every((i) => i >= 0), at.join());
  assert.deepEqual(at, [...at].sort((a, b) => a - b));
  assert.match(end, /<h2>ยังมีข้อสงสัย<span class="nobreak">เกี่ยวกับ<\/span>สุขภาพฟัน\?<\/h2>/);   // never broken inside "เกี่ยวกับ"
  const contact = end.slice(end.indexOf('ยังมีข้อสงสัย'));
  for (const s of [`href="${clinic.phone.tel}"`, 'href="https://line.me/', `href="${clinic.facebook_url}"`]) assert.ok(contact.includes(s), s);
});

test('/faq/ end: no date yet = "รอวันที่จากคลินิก" with the badge; the reviewer is named all the same', () => {
  const end = endOf(nine());
  assert.match(end, /data-ph="reviewed"[^>]*>[^<]*รอวันที่จากคลินิก <span class="sample-badge">ตัวอย่าง<\/span>/);
  assert.ok(plain(end).includes(REVIEWER.name));
});

test('/faq/ end: a reviewer the site cannot show = the waiting line with the badge, and the report says so', () => {
  const site = seed();                           // no private data here
  assert.match(endOf(site), /data-ph="reviewer"[^>]*>[^<]*รอทันตแพทย์ตรวจทาน <span class="sample-badge">ตัวอย่าง<\/span>/);
  assert.ok(has(site.result.report, 'faq (th)', 'reviewer', SOURCE.reviewer), site.result.report.join('\n'));
});

test('FAQ structured data on /faq/ only (Task 10; its texts: search.test.mjs)', () => {
  assert.match(seed().read(PAGE), /<script type="application\/ld\+json">\{"@context":"https:\/\/schema\.org","@type":"FAQPage"/);
  for (const p of seed().result.written.filter((x) => x !== PAGE)) assert.doesNotMatch(seed().read(p), /FAQPage|itemscope/, p);
});

// ---------- the home ----------

test('home: the 8 home questions in their order, word for word, all closed, no address of their own; then "ดูคำถามทั้งหมด"', () => {
  const html = homeFaq(seed());
  const want = SOURCE.questions.filter((q) => q.home).sort((a, b) => a.home - b.home);
  assert.equal(want.length, 8);
  assert.deepEqual(items(html).map((d) => [asked(d), answered(d)]), want.map(texts));
  for (const d of items(html)) assert.doesNotMatch(d, /^<details[^>]*\s(open|id)/);
  const after = html.slice(html.lastIndexOf('</details>'));
  assert.match(after, /<a class="view-all view-all-pen" href="faq\/index\.html">ดูคำถามทั้งหมด <svg class="doodle-arrow"/);   // as every "ดู…ทั้งหมด" link (MASTER §6.2.2)
});

test('home: the order is the home number, not the file order; no home question = no section, but the page stays', () => {
  assert.deepEqual(items(homeFaq(nine())).map(asked), ['คำถามทดสอบฉุกเฉินหนึ่ง', 'คำถามทดสอบจัดฟันหนึ่ง', 'คำถามทดสอบไม่มีบริการ']);
  const site = run(faqFile([question()]));
  assert.equal(homeFaq(site), null);
  assert.ok(site.exists(PAGE));
});

// Browsers split these over two lines on narrow phones (layout check 9A at 200 % text).
test('unbreakable: "ประกันสังคม", the phone number, LINE id and times stay on one line; no yellow heading mark', () => {
  const clinic = json('content/clinic.json');
  const units = ['ประกันสังคม', 'เดนเต้', 'เตรียม', clinic.phone.display, clinic.line_id, timeRangeText(clinic.hours[0].open, clinic.hours[0].close, 'th')];
  for (const [name, html, list] of [['faq', items(seed().read(PAGE)).join(''), units], ['home', homeFaq(seed()), units.slice(0, 3)]]) {
    for (const s of list) {
      assert.ok(html.includes(`<span class="nobreak">${s}</span>`), `${name}: ${s}`);
      assert.ok(!html.replaceAll(`<span class="nobreak">${s}</span>`, '').includes(s), `${name}: ${s} also stands without its no-break span`);
    }
  }
  assert.doesNotMatch(homeFaq(seed()), /heading-mark/);     // MASTER: only the "view all" headings carry it
});

test('home: the section stands between Reviews and Articles + Contact, titled "คำถามที่พบบ่อย"', () => {
  const html = seed().read('index.html');
  const at = ['<section id="reviews"', '<section id="faq"', '<section id="contact"', '<section id="articles"'].map((s) => html.indexOf(s));
  assert.ok(at.every((i) => i > 0));
  assert.deepEqual(at, [...at].sort((a, b) => a - b));
  assert.match(plain(/<h2 id="faq-title"[\s\S]*?<\/h2>/.exec(html)[0]), /^คำถามที่พบบ่อย$/);
});

// ---------- service pages ----------

test('service page: 0, 1 and 5 questions give no section, one, and the first three in file order', () => {
  assert.equal(serviceFaq(nine(), 'dentures'), null);
  assert.deepEqual(items(serviceFaq(nine(), 'whitening')).map(asked), ['คำถามทดสอบฟอกสีฟัน']);
  assert.deepEqual(items(serviceFaq(nine(), 'braces')).map(asked), ['คำถามทดสอบจัดฟันหนึ่ง', 'คำถามทดสอบจัดฟันสอง', 'คำถามทดสอบจัดฟันสาม']);
});

test('service page: heading, the link to the category of its questions, no link to the page itself, after the cost row', () => {
  const html = serviceFaq(nine(), 'whitening');
  assert.match(plain(/<h2[\s\S]*?<\/h2>/.exec(html)[0]), /^คำถามที่พบบ่อย/);
  assert.match(html, /<a class="btn btn-pill-link" href="\.\.\/\.\.\/faq\/index\.html#emergency">ดูคำถามหมวดหมวดทดสอบฉุกเฉิน<\/a>/);
  assert.equal(linkOf(items(html)[0]), null);
  const page = nine().read('services/whitening/index.html');
  assert.ok(page.indexOf('id="cost-title"') < page.indexOf('info-row--faq') && page.indexOf('info-row--faq') < page.indexOf('service-disclaimer'));
});

test('service pages, site data: the shown questions are the source text', () => {
  for (const s of json('content/services.json')) {
    const want = SOURCE.questions.filter((q) => q.service === s.id).slice(0, 3), html = serviceFaq(seed(), s.id);
    if (want.length === 0) assert.equal(html, null, s.id);
    else assert.deepEqual(items(html).map((d) => [asked(d), answered(d)]), want.map(texts), s.id);
  }
});

// ---------- links, menu, Facebook name ----------

test('menu: header (menu panel only) and footer go to /faq/ from every kind of page; marked as current on it', () => {
  for (const [p, href] of [['index.html', 'faq/index.html'], ['services/braces/index.html', '../../faq/index.html'], [PAGE, 'index.html']]) {
    for (const re of [HEADER, FOOTER]) assert.equal(menu(seed().read(p), re).find((l) => l.text === 'คำถามที่พบบ่อย')?.href, href, p);
    assert.match(HEADER.exec(seed().read(p))[1], /<li class="site-nav__menu-only"><a [^>]*>คำถามที่พบบ่อย<\/a><\/li>/);
    assert.equal(HEADER.exec(seed().read(p))[1].split('site-nav__menu-only').length - 1, 1);
  }
  assert.match(FOOTER.exec(seed().read(PAGE))[1], /aria-current="page">คำถามที่พบบ่อย</);
});

test('Facebook: the link text is the page name on Thai pages, the English name on English pages; the address stays', () => {
  const { facebook_url, name } = json('content/clinic.json');
  const links = (html) => [...html.matchAll(/<a [^>]*href="https:\/\/www\.facebook\.com[^>]*>[\s\S]*?<\/a>/g)].map((m) => m[0]);
  let n = 0;
  for (const p of seed().result.written) {
    for (const a of links(seed().read(p))) {
      n++;
      assert.ok(a.includes(`href="${facebook_url}"`), p);
      assert.equal(plain(a).replace(/^Facebook /, ''), p.startsWith('en/') ? name.en : name.th, p);
      if (p.startsWith('en/')) continue;
      assert.doesNotMatch(a, /^<a [^>]*lang="en"/, `${p}: a Thai name is not marked as English`);
      // too long for a phone at 200 % text: it may break before "เดนเต้", never inside it
      assert.ok(a.includes('<span>คลินิกทันตกรรม<wbr><span class="nobreak">เดนเต้</span></span>'), p);
    }
  }
  assert.ok(n > seed().result.written.length, 'every footer, and /contact/, /privacy/ and /faq/');
});

// ---------- nothing to show, badge, release ----------

test('no question: no page, no sections, no links and no menu item', () => {
  assert.equal(none().result.exitCode, 0, none().result.report.join('\n'));
  assert.ok(!none().exists(PAGE));
  assert.equal(homeFaq(none()), null);
  for (const p of none().result.written) {
    assert.doesNotMatch(none().read(p), /faq\/index\.html|info-row--faq/, p);
    for (const re of [HEADER, FOOTER]) assert.ok(!menu(none().read(p), re).some((l) => l.text === 'คำถามที่พบบ่อย'), p);
  }
});

test('badge: shown while a question is unapproved, gone when all are approved', () => {
  assert.match(homeFaq(seed()), /data-ph="sample"[\s\S]*<span class="sample-badge">ตัวอย่าง<\/span>/);
  assert.match(mainOf(seed().read(PAGE)), /<h1[^>]*>[^<]*<\/h1>\s*<span class="sample-badge">ตัวอย่าง<\/span>/);
  const all = NINE.map((q) => ({ ...q, approved: OK }));
  const site = run(faqFile(all, { reviewed: '2026-12-20' }), { privateDir: privateWithReviewer({ approved: true }) });
  for (const html of [homeFaq(site), serviceFaq(site, 'braces')]) assert.doesNotMatch(html, /sample-badge|data-ph|\[PH/);
  assert.doesNotMatch(mainOf(site.read(PAGE)).replace(/ data-ph="line-id"/g, ''), /sample-badge|data-ph|\[PH/);   // LINE has its own flag
});

// Task 3b: one badge on a service page. The one at its title stands for the questions too, until the service is approved.
test('badge on a service page: at the title while the service waits; at the questions when only they wait', () => {
  const badges = (html) => html.split('<span class="sample-badge">').length - 1;
  assert.equal(badges(mainOf(seed().read('services/braces/index.html'))), 1);
  assert.equal(badges(serviceFaq(seed(), 'braces')), 0);
  const contentDir = contentWithArticles({});
  editJson(contentDir, 'services', (list) => list.map((s) => ({ ...s, approved: OK })));
  const site = run(null, { contentDir });
  assert.equal(badges(mainOf(site.read('services/braces/index.html'))), 1);
  assert.match(serviceFaq(site, 'braces'), /data-ph="sample"[\s\S]*<\/h2>\s*<span class="sample-badge">ตัวอย่าง<\/span>/);
});

test('release: nothing approved = no page; only approved questions are published', () => {
  const report = run(null, { mode: 'release' }).result.report;
  assert.ok(has(report, 'faq: th 0 of 52', '52 not approved'), report.join('\n'));
  assert.ok(!report.some((l) => l.includes('pages built') && l.includes(PAGE)));
  const two = faqFile([question({ approved: OK, home: 1 }), question({ id: 'q2' })], { reviewed: '2026-12-20' });
  const some = run(null, { mode: 'release', contentDir: finishPrivacy(contentWithArticles({ faq: two })), assetsDir: releaseAssets(), privateDir: privateWithReviewer({ approved: true }) }).result.report;
  assert.ok(has(some, 'faq: th 1 of 2'), some.join('\n'));
  assert.ok(has(some, 'pages built', PAGE), some.join('\n'));
});

test('release: an approved question whose reviewer the site cannot show stops at the gate', () => {
  const one = faqFile([question({ approved: OK })], { reviewed: '2026-12-20' });
  const { result } = run(null, { mode: 'release', contentDir: finishPrivacy(contentWithArticles({ faq: one })), assetsDir: releaseAssets() });
  assert.equal(result.exitCode, 1);
  assert.ok(has(result.report, `${PAGE}: placeholder marker "sample-badge"`), result.report.join('\n'));
});
