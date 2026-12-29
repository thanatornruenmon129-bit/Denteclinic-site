// Task 7 (P1-A13): articles data, /articles/, the article pages, the home section, links and release. The reviewer is invented.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, cpSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { loadContent, validateContent } from '../content.mjs';
import { article, THREE, REVIEWER, contentWithArticles, privateWithReviewer } from './article-fixtures.mjs';
import { finishPrivacy, plainPages, releaseAssets } from './release-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-24T05:00:00Z');
const OK = { th: true, en: false };
const json = (path) => JSON.parse(readFileSync(join(ROOT, path), 'utf8'));
const has = (lines, ...parts) => lines.some((l) => parts.every((p) => l.includes(p)));
const SEED = json('for-claude/specs/2026-12-23-phase1-task7-articles.json');

function run(articles, opts = {}) {
  const outDir = join(mkdtempSync(join(tmpdir(), 'dente-7a-')), 'dist');
  const result = build({ mode: 'preview', outDir, now: NOW, contentDir: articles ? contentWithArticles({ articles }) : undefined, privateDir: privateWithReviewer(), ...opts });
  return { result, outDir, read: (p) => readFileSync(join(outDir, p), 'utf8') };
}
const once = (fn) => { let v; return () => (v ??= fn()); };
const seed = once(() => run(null));
const none = once(() => run([]));
const two = once(() => run(THREE.slice(0, 2)));
const three = once(() => run(THREE));

const mainOf = (html) => /<main id="main">([\s\S]*?)<\/main>/.exec(html)[1];
const page = (site, id) => mainOf(site.read(`articles/${id}/index.html`));
const list = (site) => mainOf(site.read('articles/index.html'));
const section = (site) => /<section id="articles"[\s\S]*?<\/section>/.exec(site.read('index.html'))?.[0] ?? null;
const cards = (html) => html.match(/<article class="article-card">[\s\S]*?<\/article>/g) ?? [];
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const plain = (html) => unesc(html.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const title = (card) => plain(/<h[23] class="article-card__title">([\s\S]*?)<\/h[23]>/.exec(card)[1]);
const href = (card) => /<a class="article-card__link" href="([^"]*)"/.exec(card)[1];
const HEADER = /<nav id="site-nav"[^>]*>([\s\S]*?)<\/nav>/;
const FOOTER = /<nav class="site-footer__nav"[^>]*>([\s\S]*?)<\/nav>/;
const menuLink = (html, re) => [...re.exec(html)[1].matchAll(/<a ([^>]*)>([^<]+)<\/a>/g)].map((m) => ({ attrs: m[1], text: m[2], href: /href="([^"]*)"/.exec(m[1])[1] })).find((l) => l.text === 'บทความ');
// Every text of an article in reading order.
const textsOf = (a) => [a.title.th, a.lead.th, ...a.sections.flatMap((s) => [s.heading.th, ...s.paragraphs.th, ...(s.list?.th ?? [])]), ...a.sources.map((s) => s.name)];

// ---------- the data ----------

// P2-A4: each has got a game, a picture drawn from it, and the first one the source for how its game holds the brush.
const GAME_SOURCE = 'https://www.mouthhealthy.org/all-topics-a-z/brushing-your-teeth/';
test('seed: the 3 articles are the source file word for word, in its order', () => {
  const facts = (l) => l.map(({ approved, reviewer, reviewed, image, game, sources, ...rest }) => ({ ...rest, sources: sources.filter((s) => s.url !== GAME_SOURCE) }));
  assert.equal(SEED.length, 3);
  assert.deepEqual(json('content/articles.json').map((a) => [a.image, a.game.kind, a.sources.some((s) => s.url === GAME_SOURCE)]), [['card-brushing', 'brushing', true], ['card-whitening', 'whitening', false], ['card-toothpaste', 'toothpaste', false]]);
  assert.deepEqual(facts(json('content/articles.json')), facts(SEED));
});

test('seed: every text of every article reaches its page unchanged and in order', () => {
  for (const a of SEED) {
    const body = page(seed(), a.id).replace(/<nav class="breadcrumb"[\s\S]*?<\/nav>/, '').replace(/<section class="game"[\s\S]*?<\/section>/, '');
    // every heading, paragraph, list item and source link, up to the disclaimer
    const got = [...body.slice(0, body.indexOf('ข้อมูลนี้เป็นความรู้ทั่วไป')).matchAll(/<(h1|h2|p|li)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => plain(m[2])).filter((t) => t !== 'ที่มา' && !t.startsWith('American Dental Association, MouthHealthy: Brushing'));
    assert.deepEqual(got, textsOf(a), a.id);
  }
});

function errorsFor(...over) {
  const { content } = loadContent(join(ROOT, 'content'));
  content.articles = over.map(article);
  return validateContent(content).errors;
}

test('validator: a complete article passes, waiting or approved', () => {
  assert.deepEqual(errorsFor({}, { id: 'fx-two', reviewer: 'dentist-3', reviewed: '2026-12-20', approved: OK }), []);
});

test('validator: an approved article needs a reviewer, a review date and a source', () => {
  const full = { reviewer: 'dentist-3', reviewed: '2026-12-20', approved: OK };
  for (const [field, value] of [['reviewer', null], ['reviewed', null], ['sources', []]]) {
    assert.ok(has(errorsFor({ ...full, [field]: value }), 'articles[0]', 'approved', field), field);
  }
});

test('validator: the title has at most 70 characters', () => {
  assert.deepEqual(errorsFor({ title: { th: 'ก'.repeat(70), en: null } }), []);
  assert.ok(has(errorsFor({ title: { th: 'ก'.repeat(71), en: null } }), 'articles[0]', 'title', '70'));
});

test('validator: unknown service and dentist ids are errors, and a name is not an id', () => {
  assert.ok(has(errorsFor({ service: 'no-such-service' }), 'articles[0]', 'service'));
  for (const reviewer of ['dentist-99', REVIEWER.name]) assert.ok(has(errorsFor({ reviewer }), 'articles[0]', 'reviewer'), reviewer);
});

test('validator: wrong date, image, id, source link and empty texts are errors', () => {
  const bad = [
    ['reviewed', '20 ธ.ค. 2569'], ['reviewed', '2026-02-30'], ['image', 'a/b.webp'], ['image', null], ['id', 'a b'], ['sources', [{ name: 'x', url: 'example.org' }]], ['sources', [{ name: '', url: 'https://example.org' }]],
    ['title', null], ['lead', { th: '', en: null }], ['sections', []], ['sections', [{ heading: { th: '', en: null }, paragraphs: { th: ['ก'], en: null }, list: null }]],
    ['sections', [{ heading: { th: 'ก', en: null }, paragraphs: { th: [], en: null }, list: null }]], ['sections', [{ heading: { th: 'ก', en: null }, paragraphs: { th: ['ก'], en: null }, list: { th: [''], en: null } }]],
  ];
  for (const [field, value] of bad) assert.ok(has(errorsFor({ [field]: value }), 'articles[0]', field), `${field} ${JSON.stringify(value)}`);
});

test('build: a missing image file stops the build and is named', () => {
  const { result } = run([article({ image: 'no-such-picture' })]);
  assert.equal(result.exitCode, 1);
  assert.ok(has(result.report, 'no-such-picture-320.webp'), result.report.join('\n'));
});

// ---------- the list page ----------

test('list: title, h1, every article in file order, each card one link to its page; Thai only', () => {
  const html = seed().read('articles/index.html');
  assert.match(html, /<title>บทความน่ารู้ \| Dente Clinic นครศรีธรรมราช<\/title>/);
  assert.match(list(seed()), /<h1[^>]*>บทความน่ารู้<\/h1>/);
  assert.deepEqual(cards(list(seed())).map(title), SEED.map((a) => a.title.th));
  assert.deepEqual(cards(list(seed())).map(href), SEED.map((a) => `${a.id}/index.html`));
  for (const c of cards(list(seed()))) assert.equal(c.split('<a ').length - 1, 1);
  assert.ok(!existsSync(join(seed().outDir, 'en/articles')));
});

test('list: built with one or two articles, not with none', () => {
  assert.equal(cards(list(two())).length, 2);
  assert.ok(!existsSync(join(none().outDir, 'articles')));
});

// ---------- the article page ----------

test('page: breadcrumb home, list, this article', () => {
  const nav = /<nav class="breadcrumb" aria-label="[^"]+">([\s\S]*?)<\/nav>/.exec(page(three(), 'fx-two'))[1];
  assert.match(nav, /<a href="\.\.\/\.\.\/index\.html">หน้าแรก<\/a>[\s\S]*<a href="\.\.\/index\.html">บทความ<\/a>[\s\S]*<span aria-current="page">บทความทดสอบที่สอง ชื่อยาวขึ้นอีกหน่อย<\/span>/);
});

test('page: h1, image, lead, sections, sources, disclaimer, reviewer, service, LINE, phone in this order; one LINE button', () => {
  const html = page(three(), 'fx-one');
  const at = ['<nav class="breadcrumb"', '<h1', 'card-brushing-640.webp', 'ย่อหน้าเปิด', 'หัวข้อทดสอบหนึ่ง', 'ย่อหน้าทดสอบสอง', 'หัวข้อทดสอบสอง', 'ย่อหน้าทดสอบสาม', '<li>ข้อทดสอบสอง', '>ที่มา<', 'https://example.org/one',
    'ข้อมูลนี้เป็นความรู้ทั่วไป ไม่ใช่การวินิจฉัย ผลการรักษาขึ้นอยู่กับแต่ละบุคคล', 'ตรวจทานโดย', '../../services/whitening/index.html', 'class="btn btn-primary"', 'tel:+66918242256'].map((s) => { const i = html.indexOf(s); assert.ok(i >= 0, s); return i; });
  assert.deepEqual(at, [...at].sort((a, b) => a - b));
  assert.equal(html.split('btn-primary').length - 1, 1);
});

test('page: with a reviewer: name, licence number and the date in Thai; no waiting line', () => {
  const html = page(three(), 'fx-one');
  assert.match(plain(html), new RegExp(`ตรวจทานโดย ${REVIEWER.name} เลขที่ใบอนุญาต ${REVIEWER.licence_no} เมื่อ 20 ธันวาคม 2569`));
  assert.doesNotMatch(html, /รอทันตแพทย์ตรวจทาน/);
});

test('page: no reviewer, no date, or no private data: the waiting line with the badge, never a name or a date', () => {
  const waiting = /รอทันตแพทย์ตรวจทาน <span class="sample-badge">ตัวอย่าง<\/span>/;
  const sites = [[three(), 'fx-two'], [run([article({ reviewer: REVIEWER.id })]), 'fx-one'], [run([THREE[0]], { privateDir: undefined }), 'fx-one'], ...SEED.map((a) => [seed(), a.id])];
  for (const [site, id] of sites) {
    assert.match(page(site, id), waiting, id);
    assert.doesNotMatch(page(site, id), /ตรวจทานโดย|ท\.\d/, id);
  }
});

// P2-A4: the pictures are our own drawings: only the text can be a sample.
test('page: the picture has no badge of its own; the text keeps its one until it is approved', () => {
  assert.match(page(three(), 'fx-one'), /data-ph="article-copy"/);
  const site = run([article({ ...THREE[0], approved: OK })]);
  assert.match(page(site, 'fx-one'), /<div class="photo article-photo" style="[^"]*"><img /);
  assert.doesNotMatch(page(site, 'fx-one') + list(site), /data-ph="image"|photo__badge/);
});

test('page: a game takes the place of the picture: under the header, before the lead, with the picture for a page without it', () => {
  for (const a of json('content/articles.json')) {
    const html = page(seed(), a.id), at = ['<h1', 'data-game="' + a.game.kind + '"', `game-${a.game.kind}-tall.webp`, `game-${a.game.kind}-wide.webp`, 'data-start', 'class="game__shows"', 'class="article-lead"'].map((s) => html.indexOf(s));
    assert.ok(at.every((n) => n > 0), a.id);
    assert.deepEqual(at, [...at].sort((x, y) => x - y), a.id);
    assert.doesNotMatch(html, /article-photo|photo__badge/);
  }
  assert.doesNotMatch(page(three(), 'fx-one'), /data-game|game\.(?:css|js)/);
});

test('the three AI pictures of Phase 0 are gone from the site', () => {
  for (const p of seed().result.written) assert.doesNotMatch(seed().read(p), /article-(?:brushing|whitening|kids)-\d+\.webp/, p);
});

test('page: a list only where the data has one; source links are https', () => {
  const html = page(three(), 'fx-one');
  assert.equal(html.split('class="dot-list"').length - 1, 1);
  assert.match(html, /<a [^>]*href="https:\/\/example\.org\/one"[^>]*>Test source: one<\/a>/);
});

// Task 10: articles get the path to them (BreadcrumbList, search.test.mjs), but no Article data, which would name the reviewer
test('no Article structured data on any page', () => {
  for (const p of seed().result.written) assert.doesNotMatch(seed().read(p), /"@type":"(?:\w*Article|Person|MedicalWebPage)"|itemtype=/i, p);
});

// ---------- the home section ----------

test('home, three: the section with links to the real pages', () => {
  const html = section(seed());
  assert.deepEqual(cards(html).map(title), SEED.map((a) => a.title.th));
  assert.deepEqual(cards(html).map(href), SEED.map((a) => `articles/${a.id}/index.html`));
  assert.match(html, /<a class="view-all view-all-pen" href="articles\/index\.html">ดูบทความทั้งหมด/);
  assert.doesNotMatch(html, /href="#"|page-todo/);
});

test('home, more than three: the first three', () => {
  assert.equal(cards(section(run([...THREE, article({ id: 'fx-four' })]))).length, 3);
});

test('home, none or two: no section, Contact stays, and the report says why', () => {
  for (const site of [none(), two()]) {
    assert.equal(section(site), null);
    assert.match(site.read('index.html'), /<section id="contact"/);
  }
  assert.ok(has(two().result.report, 'home (th)', 'articles section', '2 of 3'), two().result.report.join('\n'));
});

// ---------- links, release ----------

test('menu: "บทความ" opens /articles/ from every Thai page and is current on the list and the article pages', () => {
  for (const p of seed().result.written.filter((f) => !f.startsWith('en/'))) {
    for (const re of [HEADER, FOOTER]) {
      const link = menuLink(seed().read(p), re);
      assert.match(link.href, p === 'articles/index.html' ? /^index\.html$/ : p.startsWith('articles/') ? /^\.\.\/index\.html$/ : /articles\/index\.html$/, p);
      assert.equal(/aria-current="page"/.test(link.attrs), p.startsWith('articles/'), p);
    }
  }
});

test('menu: with no article the item is left out', () => {
  for (const re of [HEADER, FOOTER]) assert.equal(menuLink(none().read('index.html'), re), undefined);
});

test('release: unapproved articles are left out with their pages', () => {
  const { report } = run(null, { mode: 'release' }).result;
  assert.ok(has(report, 'articles: th 0 of 3', '3 not approved'), report.join('\n'));
  assert.ok(has(report, 'articles (th): page not built'), report.join('\n'));
  assert.ok(!report.some((l) => l.includes('articles/') && l.includes('placeholder marker')));
});

test('release: an approved article whose reviewer is not approved for the site stops at the gate, without the name', () => {
  const { result, outDir } = run([article({ ...THREE[0], approved: OK })], { mode: 'release' });
  assert.equal(result.exitCode, 1);
  assert.ok(has(result.report, 'articles/fx-one/index.html', 'sample-badge'), result.report.join('\n'));
  assert.ok(has(result.report, 'articles', 'fx-one', 'reviewer', 'dentist-3'), result.report.join('\n'));
  assert.ok(!has(result.report, REVIEWER.name));
  assert.ok(!existsSync(outDir));
});

// The real article templates in a layout without other placeholders, with a picture that is not one of the AI ones.
test('release: an approved article with an approved reviewer and a real picture is published without a placeholder', () => {
  const tpl = mkdtempSync(join(tmpdir(), 'dente-7a-tpl-'));
  mkdirSync(join(tpl, 'pages'));
  cpSync(join(ROOT, 'templates/partials'), join(tpl, 'partials'), { recursive: true });
  for (const f of ['article', 'articles']) cpSync(join(ROOT, `templates/pages/${f}.html`), join(tpl, `pages/${f}.html`));
  writeFileSync(join(tpl, 'layout.html'), '<title>{{page.title}}</title>{{> body}}');
  plainPages(tpl, ['home', 'promotions', 'dentists', 'contact', 'privacy', '404']);
  const assetsDir = mkdtempSync(join(tmpdir(), 'dente-7a-assets-'));
  cpSync(releaseAssets(), assetsDir, { recursive: true });
  for (const w of [320, 640, 960]) cpSync(join(ROOT, `assets/img/card-toothpaste-${w}.webp`), join(assetsDir, `img/fx-real-${w}.webp`));
  const contentDir = finishPrivacy(contentWithArticles({ articles: [article({ ...THREE[0], image: 'fx-real', approved: OK })], clinic: { line_verified: true } }));
  const site = run(null, { mode: 'release', contentDir, templatesDir: tpl, assetsDir, privateDir: privateWithReviewer({ approved: true }) });
  assert.equal(site.result.exitCode, 0, site.result.report.join('\n'));
  assert.match(plain(page(site, 'fx-one')), new RegExp(`ตรวจทานโดย ${REVIEWER.name}`));
  assert.doesNotMatch(page(site, 'fx-one') + list(site), /sample-badge|data-ph|\[PH/);
});
