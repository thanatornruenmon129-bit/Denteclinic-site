// Task 7 (P1-A13): the home FAQ section: data, facts equal to clinic.json, links, menu, release.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { loadContent, validateContent } from '../content.mjs';
import { timeRangeText } from '../units.mjs';
import { question, contentWithArticles } from './article-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-24T05:00:00Z');
const OK = { th: true, en: false };
const json = (path) => JSON.parse(readFileSync(join(ROOT, path), 'utf8'));
const has = (lines, ...parts) => lines.some((l) => parts.every((p) => l.includes(p)));
const SEED = json('for-claude/specs/2026-12-23-phase1-task7-faq.json');

function run(lists, opts = {}) {
  const outDir = join(mkdtempSync(join(tmpdir(), 'dente-7f-')), 'dist');
  const result = build({ mode: 'preview', outDir, now: NOW, contentDir: lists ? contentWithArticles(lists) : undefined, ...opts });
  return { result, outDir, read: (p) => readFileSync(join(outDir, p), 'utf8') };
}
const once = (fn) => { let v; return () => (v ??= fn()); };
const seed = once(() => run(null));
const none = once(() => run({ faq: [] }));
const section = (site) => /<section id="faq"[\s\S]*?<\/section>/.exec(site.read('index.html'))?.[0] ?? null;
const items = (html) => html.match(/<details[\s\S]*?<\/details>/g) ?? [];
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const plain = (html) => unesc(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const asked = (d) => plain(/<summary[^>]*>([\s\S]*?)<\/summary>/.exec(d)[1]);
const answered = (d) => plain(/<p class="faq-item__answer">([\s\S]*?)<\/p>/.exec(d)[1]);
const linkOf = (d) => /<a class="faq-item__link" href="([^"]*)">([\s\S]*?)<\/a>/.exec(d)?.slice(1, 3).map(plain) ?? null;
const HEADER = /<nav id="site-nav"[^>]*>([\s\S]*?)<\/nav>/;
const FOOTER = /<nav class="site-footer__nav"[^>]*>([\s\S]*?)<\/nav>/;
const menu = (html, re) => [...re.exec(html)[1].matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]+)<\/a>/g)].map((m) => ({ href: m[1], text: m[2] }));

test('seed: the 7 questions are the source file word for word, in its order', () => {
  const facts = (l) => l.map(({ approved, ...rest }) => rest);
  assert.equal(SEED.length, 7);
  assert.deepEqual(facts(json('content/faq.json')), facts(SEED));
});

test('seed: every question and answer reaches the home unchanged, all closed', () => {
  const list = items(section(seed()));
  assert.deepEqual(list.map((d) => [asked(d), answered(d)]), SEED.map((q) => [q.question.th, q.answer.th]));
  for (const d of list) assert.doesNotMatch(d, /^<details[^>]*\sopen/);
});

// Browsers split these over two lines on narrow phones (layout check 9A at 200 % text).
test('unbreakable: "ประกันสังคม", the phone number, LINE id and times stay on one line; no yellow heading mark', () => {
  const html = section(seed()), clinic = json('content/clinic.json');
  for (const s of ['ประกันสังคม', clinic.phone.display, clinic.line_id, timeRangeText(clinic.hours[0].open, clinic.hours[0].close, 'th')]) {
    assert.ok(html.includes(`<span class="nobreak">${s}</span>`), s);
    assert.ok(!html.replaceAll(`<span class="nobreak">${s}</span>`, '').includes(s), `${s} also stands without its no-break span`);
  }
  assert.doesNotMatch(html, /heading-mark/);     // MASTER: only the four "view all" headings carry it
});

// The same facts live in clinic.json: a later change there must not leave the answers behind.
test('facts: phone number, LINE id and opening times in the answers are those of clinic.json', () => {
  const clinic = json('content/clinic.json');
  const answers = json('content/faq.json').map((q) => q.answer.th).join('\n');
  const found = (re) => [...new Set(answers.match(re) ?? [])];
  assert.deepEqual(found(/\d{2,3}[ -]\d{3}[ -]\d{4}|0\d{8,9}/g), [clinic.phone.display]);
  assert.deepEqual(found(/@[\w.-]+/g), [clinic.line_id]);
  assert.deepEqual(found(/\d{1,2}[.:]\d{2}\s*[–-]\s*\d{1,2}[.:]\d{2} น\./g), clinic.hours.map((h) => timeRangeText(h.open, h.close, 'th')));
});

function errorsFor(...over) {
  const { content } = loadContent(join(ROOT, 'content'));
  content.faq = over.map(question);
  return validateContent(content).errors;
}

test('validator: no link, a service link and an article link pass', () => {
  assert.deepEqual(errorsFor({}, { id: 'q2', link: { service: 'braces' } }, { id: 'q3', link: { article: 'baby-teeth-care' } }), []);
});

test('validator: unknown link targets, a link to two things and empty texts are errors', () => {
  for (const link of [{ service: 'no-such' }, { article: 'no-such' }, { service: 'braces', article: 'baby-teeth-care' }, {}, 'braces', { page: 'about' }]) {
    assert.ok(has(errorsFor({ link }), 'faq[0]', 'link'), JSON.stringify(link));
  }
  for (const field of ['question', 'answer']) assert.ok(has(errorsFor({ [field]: { th: '', en: null } }), 'faq[0]', field), field);
});

test('links: to the service page and the article after the answer, none elsewhere', () => {
  const links = items(section(seed())).map(linkOf);
  assert.deepEqual(links.map((l) => l?.[0] ?? null), [null, null, null, null, null, 'services/general-dentistry/index.html', 'articles/baby-teeth-care/index.html']);
  const last = items(section(seed())).at(-1);
  assert.ok(last.indexOf('faq-item__answer') < last.indexOf('faq-item__link'));
});

test('links: left out when the target page is not built', () => {
  const site = run({ faq: [question({ link: { article: 'gone' } })], articles: [{ ...json('content/articles.json')[0], id: 'gone', start: '2099-01-01' }] });
  assert.equal(site.result.exitCode, 0, site.result.report.join('\n'));
  assert.equal(linkOf(items(section(site))[0]), null);
});

test('home: the section stands between Reviews and Articles + Contact, titled "คำถามที่พบบ่อย"', () => {
  const html = seed().read('index.html');
  const at = ['<section id="reviews"', '<section id="faq"', '<section id="contact"', '<section id="articles"'].map((s) => html.indexOf(s));
  assert.ok(at.every((i) => i > 0));
  assert.deepEqual(at, [...at].sort((a, b) => a - b));
  assert.match(plain(/<h2 id="faq-title"[\s\S]*?<\/h2>/.exec(html)[0]), /^คำถามที่พบบ่อย$/);
});

test('menu: footer and phone menu have the item; in the header it is marked for the menu panel only', () => {
  for (const [p, href] of [['index.html', '#faq'], ['services/braces/index.html', '../../index.html#faq']]) {
    for (const re of [HEADER, FOOTER]) assert.equal(menu(seed().read(p), re).find((l) => l.text === 'คำถามที่พบบ่อย')?.href, href, p);
    assert.match(HEADER.exec(seed().read(p))[1], /<li class="site-nav__menu-only"><a [^>]*>คำถามที่พบบ่อย<\/a><\/li>/);
    assert.equal(HEADER.exec(seed().read(p))[1].split('site-nav__menu-only').length - 1, 1);
  }
});

test('no question: no section and no menu item', () => {
  assert.equal(section(none()), null);
  for (const re of [HEADER, FOOTER]) assert.ok(!menu(none().read('index.html'), re).some((l) => l.text === 'คำถามที่พบบ่อย'));
});

test('badge: shown while a question is unapproved, gone when all are approved', () => {
  assert.match(section(seed()), /data-ph="sample"[\s\S]*<span class="sample-badge">ตัวอย่าง<\/span>/);
  assert.doesNotMatch(section(run({ faq: [question({ approved: OK })] })), /sample-badge|data-ph|\[PH/);
});

test('release: only approved questions; none approved = the report says so', () => {
  assert.ok(has(run(null, { mode: 'release' }).result.report, 'faq: th 0 of 7', '7 not approved'));
  assert.ok(has(run({ faq: [question({ approved: OK }), question({ id: 'q2' })] }, { mode: 'release' }).result.report, 'faq: th 1 of 2'));
});
