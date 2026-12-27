// Task 6 (P1-A12): reviews data, /reviews/, the home section with 0, 1, 2 and 3+ reviews, links and release.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { loadContent, validateContent } from '../content.mjs';
import * as dates from '../promos.mjs';
import { plainWords } from './release-fixtures.mjs';
import { review, SIX, contentWithReviews } from './review-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-23T05:00:00Z');
const json = (path) => JSON.parse(readFileSync(join(ROOT, path), 'utf8'));
const has = (lines, ...parts) => lines.some((l) => parts.every((p) => l.includes(p)));

function run(reviews, opts = {}) {
  const outDir = join(mkdtempSync(join(tmpdir(), 'dente-6-')), 'dist');
  const result = build({ mode: 'preview', outDir, now: NOW, contentDir: reviews ? contentWithReviews(reviews) : undefined, ...opts });
  return { result, outDir, read: (p) => plainWords(readFileSync(join(outDir, p), 'utf8')) };
}
const once = (fn) => { let v; return () => (v ??= fn()); };
const seed = once(() => run(null));
const none = once(() => run([]));
const one = once(() => run(SIX.slice(0, 1)));
const two = once(() => run(SIX.slice(0, 2)));
const six = once(() => run(SIX));

const page = (site) => /<main id="main">([\s\S]*?)<\/main>/.exec(site.read('reviews/index.html'))[1];
const section = (site) => /<section id="reviews"[\s\S]*?<\/section>/.exec(site.read('index.html'))?.[0] ?? null;
const cards = (html) => html.match(/<article class="review-card[\s\S]*?<\/article>/g) ?? [];
const quote = (card) => /<blockquote class="review-card__quote"><p[^>]*>([\s\S]*?)<\/p>/.exec(card)[1];
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const menuLink = (html, re) => [...re.exec(html)[1].matchAll(/<a ([^>]*)>([^<]+)<\/a>/g)].map((m) => ({ attrs: m[1], text: m[2], href: /href="([^"]*)"/.exec(m[1])[1] })).find((l) => l.text === 'รีวิวจากผู้ใช้บริการ');
const HEADER = /<nav id="site-nav"[^>]*>([\s\S]*?)<\/nav>/;
const FOOTER = /<nav class="site-footer__nav"[^>]*>([\s\S]*?)<\/nav>/;

// ---------- the data ----------

test('seed: the 6 reviews are the source file word for word, in its order', () => {
  const facts = (list) => list.map(({ approved, ...rest }) => rest);
  const source = json('for-claude/specs/2026-12-23-phase1-task6-reviews.json');
  assert.equal(source.length, 6);
  assert.deepEqual(facts(json('content/reviews.json')), facts(source));
});

test('seed: every text reaches /reviews/ unchanged, line breaks and emoji included', () => {
  assert.deepEqual(cards(page(seed())).map((c) => unesc(quote(c))), json('content/reviews.json').map((r) => r.text));
});

function errorsFor(...list) {
  const { content } = loadContent(join(ROOT, 'content'));
  content.reviews = list.map(review);
  return validateContent(content).errors;
}

test('validator: a complete review passes, also without a date, and as a Facebook recommendation', () => {
  assert.deepEqual(errorsFor({}, { id: 'r2', date: '2024-06', service: 'braces', home: 1 }, { id: 'r3', source: 'facebook', rating: null, recommends: true }), []);
});

test('validator: text, source and initial are required', () => {
  for (const field of ['text', 'source', 'initial']) {
    for (const value of [null, '', undefined]) assert.ok(has(errorsFor({ [field]: value }), 'reviews[0]', field), `${field} ${value}`);
  }
});

test('validator: the initial is one letter, so a name cannot be stored', () => {
  for (const initial of ['สมชาย', 'AB', 'A.', '1']) assert.ok(has(errorsFor({ initial }), 'reviews[0]', 'initial'), initial);
});

test('validator: rating is 1 to 5, or null only for a Facebook recommendation', () => {
  for (const rating of [0, 6, 4.5, '5', undefined]) assert.ok(has(errorsFor({ rating }), 'reviews[0]', 'rating'), String(rating));
  assert.ok(has(errorsFor({ rating: null }), 'reviews[0]', 'rating'), 'Google without a score');
  assert.ok(has(errorsFor({ rating: null, source: 'facebook' }), 'reviews[0]', 'rating'), 'Facebook without a recommendation');
});

test('validator: wrong date, service, language, source, home slot and id are errors', () => {
  for (const [field, value] of [['date', '2024-13'], ['date', '2024-06-01'], ['date', 'ปีที่แล้ว'], ['service', 'no-such-service'], ['lang', 'de'], ['source', 'line'], ['home', 0], ['home', 4], ['id', 'a b']]) {
    assert.ok(has(errorsFor({ [field]: value }), 'reviews[0]', field), `${field} ${value}`);
  }
});

test('validator: each home slot is used once', () => {
  assert.ok(has(errorsFor({ home: 1 }, { id: 'r2', home: 1 }), 'home', '"r1"', '"r2"'));
});

test('formatMonth: Thai month with the Buddhist year, English month; a bad month throws', () => {
  assert.equal(dates.formatMonth('2020-03', 'th'), 'มีนาคม 2563');
  assert.equal(dates.formatMonth('2024-06', 'en'), 'June 2024');
  assert.throws(() => dates.formatMonth('2024-13', 'th'), /2024-13/);
});

// ---------- the page ----------

test('page: title, h1, every review in file order with its own id', () => {
  const html = six().read('reviews/index.html');
  assert.match(html, /<title>รีวิวจากผู้ใช้บริการ \| Dente Clinic นครศรีธรรมราช<\/title>/);
  assert.match(page(six()), /<h1[^>]*>รีวิวจากผู้ใช้บริการ<\/h1>/);
  assert.deepEqual(cards(page(six())).map((c) => / id="([^"]*)"/.exec(c)[1]), SIX.map((r) => r.id));
  assert.deepEqual(cards(page(six())).map((c) => unesc(quote(c))), SIX.map((r) => r.text));
  assert.ok(!existsSync(join(six().outDir, 'en/reviews')));
});

test('page: stars only with a score; a recommendation says so and has no stars', () => {
  const list = cards(page(six()));
  assert.match(list[0], /role="img" aria-label="คะแนน 5 จาก 5"/);
  assert.match(list[4], /role="img" aria-label="คะแนน 4 จาก 5"/);
  assert.equal(list[4].split('star--empty').length - 1, 1);
  assert.match(list[1], /แนะนำบน Facebook/);
  assert.doesNotMatch(list[1], /class="star|จาก 5/);
});

test('page: initial, source, and the date only when it is known', () => {
  const meta = cards(page(six())).map((c) => [/review-card__name">([^<]*)</.exec(c)[1], /review-card__meta">([\s\S]*?)<\/span>\s*<\/span>\s*<\/footer>/.exec(c)[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()]);
  assert.deepEqual(meta, [['คุณ A.', 'Google'], ['คุณ ข.', 'Facebook · มีนาคม 2563'], ['คุณ C.', 'Google'], ['คุณ ง.', 'Google'], ['คุณ จ.', 'Google · มิถุนายน 2567'], ['คุณ F.', 'Google']]);
});

test('page: the service name links to its page when set; the English review has lang="en"', () => {
  const list = cards(page(six()));
  assert.match(list[0], /<a [^>]*href="\.\.\/services\/braces\/index\.html"[^>]*>จัดฟัน<\/a>/);
  assert.doesNotMatch(list[1], /\/services\//);
  assert.deepEqual(list.map((c) => /<blockquote[^>]*><p lang="en">/.test(c)), [false, false, false, false, false, true]);
});

test('page: the note stands before the list; Google link, LINE and phone after it', () => {
  const html = page(six());
  const at = (s) => { const i = html.indexOf(s); assert.ok(i >= 0, s); return i; };
  assert.ok(at('รีวิวเป็นประสบการณ์เฉพาะบุคคล') < at('<article class="review-card'));
  assert.ok(html.lastIndexOf('</article>') < at(json('content/clinic.json').maps_url));
  assert.match(html, /<a class="btn btn-pill-link" href="https:\/\/maps\.app\.goo\.gl\/[^"]*"[^>]*><span>ดูรีวิวบน <span lang="en">Google<\/span><\/span><\/a>/);
  assert.ok(at('maps.app.goo.gl') < at('class="btn btn-primary"') && at('class="btn btn-primary"') < at('tel:+66918242256'));
});

test('no average, count or star summary, and no review structured data on any page', () => {
  for (const p of seed().result.written) assert.doesNotMatch(seed().read(p), /AggregateRating|"@type":\s*"Review"|itemprop="review|คะแนนเฉลี่ย|\d+ รีวิว/i, p);
});

// ---------- the home section ----------

test('home, none: no section and no page', () => {
  assert.equal(section(none()), null);
  assert.ok(!existsSync(join(none().outDir, 'reviews')));
});

test('home, one and two: a static row, no carousel', () => {
  for (const [site, n] of [[one(), 1], [two(), 2]]) {
    assert.equal(cards(section(site)).length, n);
    assert.match(section(site), /<ul class="review-row" role="list">/);
    assert.doesNotMatch(section(site), /carousel/);
  }
});

test('home, six: slots 1 to 3 in the carousel, in slot order whatever the file order', () => {
  const html = section(run([...SIX].reverse()));
  assert.match(html, /data-carousel/);
  assert.deepEqual(cards(html).map((c) => unesc(quote(c))), SIX.slice(0, 3).map((r) => r.text));
});

test('home, reviews without a slot only: no section, but the page exists', () => {
  const site = run(SIX.slice(3));
  assert.equal(section(site), null);
  assert.equal(cards(page(site)).length, 3);
});

test('home: the invented samples are gone', () => {
  assert.doesNotMatch(section(seed()), /มาขูดหินปูนตามนัด|พาลูกมาตรวจฟันครั้งแรก|อธิบายขั้นตอนก่อนเริ่ม/);
});

// Task 7 (Pao): every home card has the link, also when its text is not cut; the reviewer's initial makes each name distinct.
test('home: "ดูรีวิวทั้งหมด" opens the page; "ดูในหน้ารีวิว" on every card opens that review, and the target exists', () => {
  const html = section(six());
  assert.match(html, /<a class="view-all view-all-pill" href="reviews\/index\.html">ดูรีวิวทั้งหมด/);
  const more = cards(html).map((c) => /<a class="review-card__more" href="([^"]*)" aria-label="(ดูในหน้ารีวิว รีวิวจาก คุณ .\.)">ดูในหน้ารีวิว<\/a>/.exec(c)?.slice(1) ?? null);
  assert.deepEqual(more, SIX.slice(0, 3).map((r) => [`reviews/index.html#${r.id}`, `ดูในหน้ารีวิว รีวิวจาก คุณ ${r.initial}.`]));
  assert.equal(new Set(more.map((m) => m[1])).size, 3);
  for (const r of SIX.slice(0, 3)) assert.ok(page(six()).includes(`id="${r.id}"`), r.id);
  assert.doesNotMatch(html, /อ่านต่อ/);
  assert.doesNotMatch(html, /href="#"/);
});

// ---------- links, badge, release ----------

test('menu: header and footer open the page from every Thai page', () => {
  for (const p of seed().result.written.filter((f) => !f.startsWith('en/'))) {
    for (const re of [HEADER, FOOTER]) {
      const link = menuLink(seed().read(p), re);
      assert.match(link.href, p === 'reviews/index.html' ? /^index\.html$/ : /reviews\/index\.html$/, p);
      assert.equal(/aria-current="page"/.test(link.attrs), p === 'reviews/index.html', p);
    }
  }
});

test('menu: with no page and no home section the item is left out', () => {
  for (const re of [HEADER, FOOTER]) assert.equal(menuLink(none().read('index.html'), re), undefined);
});

test('an unapproved review carries the badge; an approved one has none', () => {
  for (const c of [...cards(page(seed())), ...cards(section(seed()))]) assert.match(c, /data-ph="sample"[\s\S]*<span class="sample-badge">ตัวอย่าง<\/span>/);
  const site = run([review({ home: 1, approved: { th: true, en: false } })]);
  for (const c of [...cards(page(site)), ...cards(section(site))]) assert.doesNotMatch(c, /sample-badge|data-ph/);
});

test('release: unapproved reviews are left out, with their page', () => {
  const { report } = run(null, { mode: 'release' }).result;
  assert.ok(has(report, 'reviews: th 0 of 6', '6 not approved'), report.join('\n'));
  assert.ok(has(report, 'reviews (th): page not built'), report.join('\n'));
  assert.ok(!has(report, 'reviews/index.html: placeholder marker'));
});

test('release: an approved review is published on its page without a placeholder', () => {
  const { report } = run([review({ home: 1, approved: { th: true, en: false } })], { mode: 'release' }).result;
  assert.ok(has(report, 'reviews: th 1 of 1'), report.join('\n'));
  assert.ok(!report.some((l) => l.includes('reviews/index.html') && l.includes('sample-badge')), report.join('\n'));
});
