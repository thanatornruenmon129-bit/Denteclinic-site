// Task 5 (P1-A11): promotions data, /promotions/, the home section with 0, 1 and 4 promotions, links and expiry in the build.
// The browser part of the expiry (main.js) is checked in a real browser: layout check, block 9H.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { releaseGate } from '../gate.mjs';
import { loadContent, validateContent } from '../content.mjs';
import { promo, FOUR, contentWithPromos } from './promo-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-23T05:00:00Z');
const t = (th) => ({ th, en: null });
const tmp = (label) => mkdtempSync(join(tmpdir(), `dente-5-${label}-`));
const has = (lines, ...parts) => lines.some((l) => parts.every((p) => l.includes(p)));
const APPROVED = { th: true, en: false };

function run(promotions, opts = {}, edits) {
  const outDir = join(tmp('out'), 'dist');
  const result = build({ mode: 'preview', outDir, now: NOW, contentDir: promotions ? contentWithPromos(promotions, edits) : undefined, ...opts });
  return { result, outDir, read: (p) => readFileSync(join(outDir, p), 'utf8') };
}
const once = (fn) => { let v; return () => (v ??= fn()); };
const seed = once(() => run(null));
const none = once(() => run([]));
const four = once(() => run(FOUR));

const mainOf = (html) => /<main id="main">([\s\S]*?)<\/main>/.exec(html)[1];
const page = (site) => mainOf(site.read('promotions/index.html'));
const strip = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<\/?(?:p|h\d|li|div|dt|dd|a)\b[^>]*>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const section = (site) => /<section id="promotions"[\s\S]*?<\/section>/.exec(site.read('index.html'))?.[0] ?? null;
const blocks = (html) => [...html.matchAll(/<article class="promo-block"[\s\S]*?<\/article>/g)].map((m) => m[0]);
const cards = (html) => [...html.matchAll(/<article class="promo-card[\s\S]*?<\/article>/g)].map((m) => m[0]);
const rowsOf = (block) => [...block.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g)].map((m) => [strip(m[1]), strip(m[2])]);
const menu = (html, re) => [...re.exec(html)[1].matchAll(/<a ([^>]*)>([^<]+)<\/a>/g)].map((m) => ({ attrs: m[1], text: m[2], href: /href="([^"]*)"/.exec(m[1])[1] })).find((l) => l.text === 'โปรโมชัน');
const HEADER = /<nav id="site-nav"[^>]*>([\s\S]*?)<\/nav>/;
const FOOTER = /<nav class="site-footer__nav"[^>]*>([\s\S]*?)<\/nav>/;
const emptyState = (html) => /<div class="promo-empty[^"]*"([^>]*)>([\s\S]*?)<\/div>/.exec(html);

// ---------- the data ----------

test('seed: braces has ended, the new year whitening promotion is next, unapproved, with nothing invented', () => {
  const list = JSON.parse(readFileSync(join(ROOT, 'content/promotions.json'), 'utf8'));
  assert.deepEqual(list.map((p) => p.id), ['braces-2569-11', 'whitening-newyear-2570']);
  assert.equal(list[0].end, '2026-11-30');
  const { id, title, service, image, featured, approved, ...rest } = list[1];
  assert.deepEqual([title.th, service, image, approved], ['ฟอกสีฟันรับปีใหม่', 'whitening', 'promo-whitening', { th: false, en: false }]);
  assert.equal(list[0].image, null);   // P2-A2 (Pao): the whitening promotion shows its AI picture again, with the badge (Task 7b: none)
  assert.deepEqual(Object.keys(rest).sort(), ['approval_ref', 'condition', 'end', 'excludes', 'includes', 'not_with', 'price', 'start', 'terms']);
  assert.ok(Object.values(rest).every((v) => v === null), JSON.stringify(rest));
});

function errorsFor(over) {
  const { content } = loadContent(join(ROOT, 'content'));
  content.promotions = [promo(over)];
  return validateContent(content);
}
const COMPLETE = { approved: APPROVED, end: '2099-01-31', condition: t('หลังตรวจประเมิน'), price: t('1,234 บาท') };

test('validator: a complete approved promotion passes; so does an unapproved one with nothing filled in', () => {
  assert.deepEqual(errorsFor(COMPLETE).errors, []);
  assert.deepEqual(errorsFor({}).errors, []);
});

test('validator: an approved promotion needs an end date and a condition', () => {
  assert.ok(has(errorsFor({ ...COMPLETE, end: null }).errors, 'p1', 'end'));
  assert.ok(has(errorsFor({ ...COMPLETE, condition: null }).errors, 'p1', 'condition'));
  assert.ok(has(errorsFor({ ...COMPLETE, condition: t('') }).errors, 'p1', 'condition'));
});

test('validator: an approved promotion has a price text, or null (which is said to show "สอบถามราคา")', () => {
  assert.ok(has(errorsFor({ ...COMPLETE, price: t('') }).errors, 'p1', 'price'));
  const { errors, warnings } = errorsFor({ ...COMPLETE, price: null });
  assert.deepEqual(errors, []);
  assert.ok(has(warnings, 'p1', 'สอบถามราคา'));
});

test('validator: approval_ref may stay null; wrong service, image, title, terms, featured and id are errors', () => {
  assert.deepEqual(errorsFor({ ...COMPLETE, approval_ref: null }).errors, []);
  for (const [field, value] of [['service', 'no-such-service'], ['image', '../x.webp'], ['title', null], ['terms', t('ไม่ใช่รายการ')], ['featured', 1], ['id', 'a b'], ['price', '99'], ['approval_ref', 5]]) {
    assert.ok(has(errorsFor({ [field]: value }).errors, 'promotions[0]', field), field);
  }
});

test('build: an image without its three files stops the build', () => {
  const { result } = run([promo({ image: 'promo-nothing' })]);
  assert.equal(result.exitCode, 1);
  assert.ok(has(result.report, 'promo-nothing-640.webp'), result.report.join('\n'));
});

// ---------- the page ----------

test('page: always built, title and h1; the expired braces promotion is on no page', () => {
  const site = seed();
  const html = site.read('promotions/index.html');
  assert.match(html, /<title>โปรโมชัน \| Dente Clinic นครศรีธรรมราช<\/title>/);
  assert.equal(strip(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)[1]), 'โปรโมชัน');
  for (const p of site.result.written) assert.doesNotMatch(site.read(p), /โปรโมชันจัดฟัน|braces-2569-11/, p);
  assert.ok(!existsSync(join(site.outDir, 'en/promotions')));
});

test('page, seed: one block with the AI picture and its badge; the price placeholder and the missing date with a badge, other empty lines are left out', () => {
  const list = blocks(page(seed()));
  assert.equal(list.length, 1);
  assert.match(list[0], /id="whitening-newyear-2570"/);
  assert.match(list[0], /<div class="photo promo-block__img"[^>]*data-ph="image"><img src="[^"]*promo-whitening-640\.webp"[\s\S]*?<span class="sample-badge photo__badge" aria-hidden="true">ตัวอย่าง<\/span><\/div>/);
  assert.deepEqual(rowsOf(list[0]), [
    ['ราคา/ส่วนลด', 'X,XXX บาท ตัวอย่าง'],
    ['ระยะเวลา', 'รอข้อมูลจากคลินิก ตัวอย่าง'],
  ]);
});

test('page: full terms in the MASTER order, on the page itself', () => {
  assert.deepEqual(rowsOf(blocks(page(four()))[0]), [
    ['ราคา/ส่วนลด', '1,234 บาท ตัวอย่าง'],
    ['ระยะเวลา', '1 มกราคม 2569 – 28 ธันวาคม 2642 ตัวอย่าง'],
    ['เงื่อนไข', 'เงื่อนไขทดสอบ หลังตรวจประเมิน'],
    ['ไม่ร่วมกับ', 'โปรทดสอบอื่น'],
    ['ราคานี้รวม', 'รายการทดสอบ ก'],
    ['ราคานี้ไม่รวม', 'รายการทดสอบ ข'],
    ['เงื่อนไขอื่น', 'ข้อทดสอบที่หนึ่ง ข้อทดสอบที่สอง'],
    ['เลขที่อนุมัติโฆษณา', 'TEST-1/2642'],
  ]);
  assert.equal(rowsOf(blocks(page(four()))[1])[1][1], 'ถึง 29 ธันวาคม 2642 ตัวอย่าง');
});

test('page: LINE with the promotion prefilled and the phone, after the conditions', () => {
  for (const [i, block] of blocks(page(four())).entries()) {
    const line = /<a class="btn btn-primary" href="([^"]*)"/.exec(block);
    assert.equal(decodeURIComponent(line[1].split('?')[1]), `สนใจโปรโมชัน: ${FOUR[i].title.th}`);
    assert.ok(line.index > block.lastIndexOf('</dl>'), 'LINE comes after the terms');
    assert.ok(block.indexOf('tel:+66918242256') > line.index);
  }
});

test('page: every block and home card carries its end date for the browser; none when there is no date', () => {
  const ends = (html) => [...html.matchAll(/data-promo-end="([^"]*)"/g)].map((m) => m[1]);
  assert.deepEqual(ends(page(four())), FOUR.map((p) => p.end));
  assert.deepEqual(ends(section(four())), FOUR.map((p) => p.end));
  assert.deepEqual(ends(page(seed())), []);
});

test('page, empty state: text, services link and LINE; hidden while there are promotions', () => {
  const [, attrs, body] = emptyState(page(none()));
  assert.doesNotMatch(attrs, /hidden/);
  assert.ok(strip(body).startsWith('ตอนนี้ยังไม่มีโปรโมชัน'));
  assert.match(body, /href="\.\.\/services\/index\.html"/);
  assert.ok(body.includes(encodeURIComponent('สวัสดีค่ะ/ครับ ต้องการนัดหมาย')));
  assert.equal(blocks(page(none())).length, 0);
  assert.match(emptyState(page(four()))[1], /hidden/);
});

test('AI placeholder images keep their badge, also on an approved promotion; another image has none', () => {
  const [, img] = /(<div class="photo[\s\S]*?<\/div>)/.exec(blocks(page(run([promo({ ...COMPLETE, image: 'promo-kids' })])))[0]);
  assert.match(img, /data-ph="image"/);
  assert.match(img, /sample-badge/);
  const assetsDir = tmp('assets');
  mkdirSync(join(assetsDir, 'img'));
  // Task 7: the articles of the seed need their pictures too; Task 11: so does the hero
  for (const w of [480, 768, 1024, 1440]) writeFileSync(join(assetsDir, 'img', `hero-${w}.webp`), 'x');
  for (const name of ['real-one', 'article-brushing', 'article-whitening', 'article-kids']) for (const w of [320, 640, 960]) writeFileSync(join(assetsDir, 'img', `${name}-${w}.webp`), 'x');
  const block = blocks(page(run([promo({ ...COMPLETE, image: 'real-one' })], { assetsDir })))[0];
  assert.match(block, /real-one-640\.webp/);
  assert.doesNotMatch(block, /sample-badge|data-ph="(?:image|sample)"/);
});

test('approved with no price: "สอบถามราคา" without a badge', () => {
  const block = blocks(page(run([promo({ ...COMPLETE, price: null })])))[0];
  assert.deepEqual(rowsOf(block)[0], ['ราคา/ส่วนลด', 'สอบถามราคา']);
});

// ---------- the home section ----------

test('home, none: no section at all', () => {
  assert.equal(section(none()), null);
  assert.doesNotMatch(none().read('index.html'), /promo-card/);
});

test('home, one: a single featured card and no carousel', () => {
  const html = section(seed());
  assert.equal(cards(html).length, 1);
  assert.match(cards(html)[0], /^<article class="promo-card promo-card--featured"/);
  assert.match(html, /class="promo-solo"/);
  assert.doesNotMatch(html, /carousel/);
});

// Task 6 (Pao, 2026-12-23): a single promotion is not "the featured one" of anything.
test('home, one: no "โปรเด่น", neither the ribbon nor the hidden label, and the card is named by its title', () => {
  const html = section(seed());
  assert.doesNotMatch(html, /โปรเด่น|promo-ribbon/);
  assert.match(cards(html)[0], /^<article [^>]*aria-labelledby="whitening-newyear-2570-title">/);
  assert.match(cards(section(four()))[0], /^<article [^>]*aria-labelledby="fx-implant-featured fx-implant-title">/);
});

test('home: the subtitle is "ดูเงื่อนไขก่อนนัดหมาย"', () => {
  const sub = /<p class="section-head__sub">(.*?)<\/p>/.exec(section(seed()))[1];
  assert.equal(sub.replace(/<[^>]+>/g, ''), 'ดูเงื่อนไขก่อนนัดหมาย');
  assert.ok(sub.includes('<span class="nowrap">นัดหมาย</span>'), 'the word นัดหมาย stays in one piece at large text (layout check 9A thai-words)');
});

test('home, four: the carousel, the featured promotion first and only one featured', () => {
  const list = [...FOUR.slice(1), FOUR[0]];
  const html = section(run(list));
  assert.match(html, /data-carousel/);
  assert.equal(cards(html).length, 4);
  assert.equal(html.split('promo-card--featured').length - 1, 1);
  assert.equal(html.split('class="promo-ribbon"').length - 1, 1);
  assert.match(cards(html)[0], /รากฟันเทียม/);
  assert.match(cards(html)[1], /โปรแกรมฟันเด็ก/);
});

// Task 7b (Pao, 2026-12-24): badge, title, price, button; an end date only when there is one.
test('home, seed: badge, title, price placeholder with a badge and the button, nothing else', () => {
  const html = section(seed());
  assert.equal(strip(cards(html)[0]), 'ตัวอย่าง โปรโมชัน ฟอกสีฟันรับปีใหม่ X,XXX บาท ตัวอย่าง ดูเงื่อนไข');   // the first badge is the picture's
  assert.match(html, /<div class="photo promo-card__img"[^>]*data-ph="image"><img /);
  assert.doesNotMatch(html, /รอข้อมูลจากคลินิก|39,999|\{วันที่\}/);
});

// Task 8 (Pao, 2026-12-25): the condition is back on the card, one line under the price (MASTER §14.3.2 C).
test('home, with data: the real price, the condition under it, then the end date', () => {
  const list = cards(section(four()));
  assert.equal(strip(list[0].replace(/<div class="photo[\s\S]*?<\/div>/, '').replace(/<span[^>]*class="(?:visually-hidden|promo-ribbon)"[\s\S]*?<\/span>/g, '')), 'โปรโมชัน รากฟันเทียม 1,234 บาท ตัวอย่าง เงื่อนไขทดสอบ หลังตรวจประเมิน ถึง 28 ธันวาคม 2642 ดูเงื่อนไข');
  for (const card of list) assert.equal(card.split('class="promo-card__condition"').length - 1, 1);
});

test('home: a promotion without a condition has no condition line', () => {
  const [card] = cards(section(run([promo({ price: t('1,000 บาท'), end: '2099-12-31' })])));
  assert.doesNotMatch(card, /promo-card__condition/);
  assert.equal(strip(card), 'โปรโมชัน โปรทดสอบ 1,000 บาท ตัวอย่าง ถึง 31 ธันวาคม 2642 ดูเงื่อนไข');
});

test('the price placeholder is in the templates only: not in content/, never beside an approved promotion, and it stops a release', () => {
  for (const name of ['promotions', 'th', 'en']) assert.doesNotMatch(readFileSync(join(ROOT, `content/${name}.json`), 'utf8'), /X,XXX/, name);
  const approved = run([promo({ ...COMPLETE, price: null })]);
  for (const html of [section(approved), page(approved)]) {
    assert.doesNotMatch(html, /X,XXX/);
    assert.match(html, /สอบถามราคา/);
  }
  const { ok, problems } = releaseGate([{ path: 'x.html', html: '<p>\nX,XXX บาท</p>' }]);
  assert.equal(ok, false);
  assert.ok(has(problems, 'x.html', 'X,XXX', 'line 2'), problems.join('\n'));
});

// Task 6: one link per card, the button (before: a text link "ดูเงื่อนไข" and a button "ดูรายละเอียด" to the same place).
test('home: "ดูโปรโมชันทั้งหมด" opens the page, the one link of a card opens the item on it, and every target exists', () => {
  const html = section(four());
  assert.match(html, /<a class="view-all view-all-pill" href="promotions\/index\.html">ดูโปรโมชันทั้งหมด/);
  for (const [i, card] of cards(html).entries()) {
    assert.equal(card.split('<a ').length - 1, 1, card);
    assert.ok(card.includes(`<a class="btn btn-secondary promo-card__cta" href="promotions/index.html#${FOUR[i].id}" aria-label="ดูเงื่อนไข ${FOUR[i].title.th}">ดูเงื่อนไข</a>`), card);
    assert.ok(page(four()).includes(`id="${FOUR[i].id}"`));
  }
  assert.doesNotMatch(html, /href="#"/);
});

test('menu: header and footer "โปรโมชัน" open the page from every Thai page, with or without promotions', () => {
  for (const site of [seed(), none()]) {
    for (const p of site.result.written.filter((f) => !f.startsWith('en/'))) {
      for (const re of [HEADER, FOOTER]) {
        const link = menu(site.read(p), re);
        assert.match(link.href, p === 'promotions/index.html' ? /^index\.html$/ : /promotions\/index\.html$/, p);
        assert.equal(/aria-current="page"/.test(link.attrs), p === 'promotions/index.html', p);
      }
    }
  }
});

// ---------- expiry in the build ----------

const shownOn = (iso, list) => blocks(page(run(list, { now: new Date(iso) }))).map((b) => / id="([^"]*)"/.exec(b)[1]);
const DATED = [promo({ id: 'a', start: '2026-12-25', end: '2026-12-31' }), promo({ id: 'b', start: '2026-12-25', end: '2027-01-31' })];

test('expiry: before the start nothing shows, from the first day both, on the last day still, the day after not', () => {
  assert.deepEqual(shownOn('2026-12-24T16:59:59Z', DATED), []);          // 24 Dec 23:59 Bangkok
  assert.deepEqual(shownOn('2026-12-24T17:00:00Z', DATED), ['a', 'b']);  // 25 Dec 00:00
  assert.deepEqual(shownOn('2026-12-31T16:59:59Z', DATED), ['a', 'b']);  // 31 Dec 23:59
  assert.deepEqual(shownOn('2026-12-31T17:00:00Z', DATED), ['b']);       // 1 Jan 00:00
});

test('expiry: when the last one ends, the page shows the empty state and the home has no section', () => {
  const site = run(DATED, { now: new Date('2027-01-31T17:00:00Z') });
  assert.doesNotMatch(emptyState(page(site))[1], /hidden/);
  assert.equal(section(site), null);
});

// ---------- release ----------

test('release report: an approved promotion without an approval number is listed to confirm; with a number it is not', () => {
  const list = [promo({ ...COMPLETE, id: 'no-ref' }), promo({ ...COMPLETE, id: 'with-ref', approval_ref: 'TEST-9' })];
  const { result } = run(list, { mode: 'release' });
  const confirm = result.report.slice(result.report.findIndex((l) => l.startsWith('To confirm before launch')));
  assert.ok(has(confirm, 'no-ref', 'approval_ref'), confirm.join('\n'));
  assert.ok(!has(confirm, 'with-ref'), confirm.join('\n'));
});

test('release: an unapproved promotion does not show, and the gate stops an AI placeholder image', () => {
  assert.ok(has(run(null, { mode: 'release' }).result.report, 'promotions: th 0 of 2', '1 expired', '1 not approved'));
  const gate = (image) => run([promo({ ...COMPLETE, image })], { mode: 'release' }).result.report.filter((l) => l.includes('promotions/index.html') && l.includes('placeholder marker'));
  assert.ok(has(gate('promo-kids'), 'sample-badge'));
  assert.ok(!has(gate(null), 'sample-badge'));
});
