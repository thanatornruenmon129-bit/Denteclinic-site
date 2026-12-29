import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, moveInto } from '../build.mjs';
import { pages as registeredPages } from '../pages.mjs';
import { phoneHtml, timeRangeHtml, timeRangeText, daysHtml, daysShortHtml } from '../units.mjs';
import { finishPrivacy, plainPages, plainWords, releaseAssets } from './release-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TEMPLATES = join(ROOT, 'templates');
const NOW = new Date('2026-12-14T05:00:00Z');

const tmp = (label) => mkdtempSync(join(tmpdir(), `dente-${label}-`));
const read = (dir, path) => plainWords(readFileSync(join(dir, path), 'utf8'));
const has = (lines, ...parts) => lines.some((l) => parts.every((p) => l.includes(p)));

function listTree(dir, prefix = '') {
  const out = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = prefix + e.name;
    out.push(p);
    if (e.isDirectory()) out.push(...listTree(join(dir, e.name), `${p}/`));
  }
  return out;
}

// One preview build of the seed, shared by the read-only tests below.
let seed;
function seedPreview() {
  if (!seed) {
    const outDir = join(tmp('preview'), 'dist');
    seed = { outDir, result: build({ mode: 'preview', outDir, now: NOW }) };
  }
  return seed;
}

// Minimal templates with no placeholder markers, so a release build can pass the gate.
function cleanTemplates() {
  const dir = tmp('tpl');
  mkdirSync(join(dir, 'partials'));
  mkdirSync(join(dir, 'pages'));
  writeFileSync(join(dir, 'layout.html'), '<!doctype html>\n<html lang="{{lang}}">\n<head><title>{{page.title}}</title></head>\n<body>\n{{> body}}\n</body>\n</html>\n');
  plainPages(dir, ['home', 'promotions', 'contact', 'privacy', '404']);   // the pages that are always built
  return dir;
}

// ---------- units (amendment 19) ----------

test('phoneHtml keeps the phone number in one nowrap link', () => {
  assert.equal(
    phoneHtml({ display: '091 824 2256', tel: 'tel:+66918242256' }),
    '<a class="nowrap" href="tel:+66918242256">091 824 2256</a>',
  );
});

test('timeRangeHtml keeps a Thai time range in one nobreak unit', () => {
  assert.equal(timeRangeHtml('09:00', '17:00', 'th'), '<span class="nobreak">09.00–17.00 น.</span>');
  assert.equal(timeRangeHtml('17:00', '20:00', 'en'), '<span class="nobreak">5:00 pm–8:00 pm</span>');   // Task 9: 12-hour (before: 17:00–20:00)
  assert.throws(() => timeRangeHtml('9', '17:00', 'th'), /HH:MM/);
});

// Task 2a: the Phase 0 day labels, character for character (contact table and hero).
const WEEKDAY = { days: [['จันทร์–ศุกร์']], short: [['จ.–ศ.']] };
const WEEKEND = { days: [['เสาร์–อาทิตย์'], ['และ', 'วันหยุด', 'นักขัตฤกษ์']], short: [['ส.–อา.'], ['และ', 'วันหยุด', 'นักขัตฤกษ์']] };

test('timeRangeText is the plain Thai time range of the contact table', () => {
  assert.equal(timeRangeText('17:00', '20:00', 'th'), '17.00–20.00 น.');
  assert.equal(timeRangeText('09:00', '17:00', 'en'), '9:00 am–5:00 pm');
});

test('daysHtml: each group is one nowrap unit; later words in a group are nobreak (Phase 0 contact table)', () => {
  assert.equal(daysHtml(WEEKDAY.days), '<span class="nowrap">จันทร์–ศุกร์</span>');
  assert.equal(
    daysHtml(WEEKEND.days),
    '<span class="nowrap">เสาร์–อาทิตย์</span> <span class="nowrap">และ<span class="nobreak">วันหยุด</span><span class="nobreak">นักขัตฤกษ์</span></span>',
  );
});

test('daysShortHtml: groups are not wrapped; later words are nobreak (Phase 0 hero)', () => {
  assert.equal(daysShortHtml(WEEKDAY.short), 'จ.–ศ.');
  assert.equal(daysShortHtml(WEEKEND.short), 'ส.–อา. และ<span class="nobreak">วันหยุด</span><span class="nobreak">นักขัตฤกษ์</span>');
  assert.equal(daysShortHtml([['a&b', '<c>']]), 'a&amp;b<span class="nobreak">&lt;c&gt;</span>');
});

// ---------- preview build of the seed ----------

test('preview build writes the Thai and English home pages', () => {
  const { outDir, result } = seedPreview();
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  assert.match(read(outDir, 'index.html'), /<html lang="th">/);
  assert.match(read(outDir, 'en/index.html'), /<html lang="en">/);
  assert.ok(result.written.includes('index.html'));
  assert.ok(result.written.includes('en/index.html'));
});

test('preview pages show the phone, use relative URLs only, and EN links back to ../index.html', () => {
  const { outDir } = seedPreview();
  for (const page of ['index.html', 'en/index.html']) {
    const html = read(outDir, page);
    assert.ok(html.includes('091 824 2256'), `${page}: phone`);
    assert.doesNotMatch(html, /(?:href|src|srcset)="\//, `${page}: root-absolute URL`);
  }
  assert.match(read(outDir, 'en/index.html'), /href="\.\.\/index\.html"/);
  assert.ok(existsSync(join(outDir, 'assets', 'css', 'main.css')));
  assert.ok(existsSync(join(outDir, 'assets', 'js', 'main.js')));   // Task 10: made smaller (bundle.test.mjs); before: a byte-for-byte copy
});

test('the phone is emitted inside the Phase 0 nowrap unit (amendment 19)', () => {
  const html = read(seedPreview().outDir, 'index.html');
  assert.ok(html.includes('<a class="nowrap" href="tel:+66918242256">091 824 2256</a>'));
  assert.ok(html.includes('<span class="nowrap">80103008462</span>'));
});

const navText = (html, re) => [...re.exec(html)[1].matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map((m) => m[1]);
const HEADER_NAV = /<nav id="site-nav"[^>]*>([\s\S]*?)<\/nav>/;
const FOOTER_NAV = /<nav class="site-footer__nav"[^>]*>([\s\S]*?)<\/nav>/;

// Task 2a, nav omission rule: without the questions their menu item would be a dead link. Task 7: the seed has questions, so the
// case without is a content copy with none. Task 8b: the item goes to /faq/ (before: #faq on the home). Task 9: an English menu
// has English pages only, so it never falls back to a section (before: "about" went to #why); an item left out for a missing
// anchor is seen here in Thai, without reviews: their item falls back to #reviews, which is not there either.
test('nav omission: an item whose page is not built, or whose anchor is not there, is left out, with a warning naming it', () => {
  const contentDir = tmp('nofaq');
  cpSync(join(ROOT, 'content'), contentDir, { recursive: true });
  writeFileSync(join(contentDir, 'faq.json'), JSON.stringify({ categories: [], reviewer: null, reviewed: null, questions: [] }));
  writeFileSync(join(contentDir, 'reviews.json'), '[]');
  const outDir = join(tmp('nofaqout'), 'dist');
  const result = build({ mode: 'preview', outDir, now: NOW, contentDir });
  const html = read(outDir, 'index.html');
  assert.deepEqual(navText(html, HEADER_NAV), [
    'หน้าแรก', 'โปรโมชัน', 'เกี่ยวกับเรา', 'บริการของเรา', 'บทความ', 'ติดต่อเรา',
  ]);
  assert.deepEqual(navText(html, FOOTER_NAV), [
    'หน้าแรก', 'เกี่ยวกับเรา', 'บริการของเรา', 'โปรโมชัน', 'บทความ', 'ติดต่อเรา',
  ]);
  assert.doesNotMatch(html, /href="[^"]*faq[^"]*"/);
  assert.ok(has(result.report, 'nav (th)', '"faq"', 'left out', 'no faq page'), result.report.join('\n'));
  assert.ok(has(result.report, 'nav (th)', '"reviews"', '#reviews', 'left out'), result.report.join('\n'));
  assert.ok(!has(result.report, 'nav (en)', '#'), result.report.join('\n'));
  assert.ok(!has(result.report, 'nav (th)', '"promotions"'), result.report.join('\n'));
});

test('nav omission: the item is there once the section with that id exists (FAQ after reviews in the footer)', () => {
  const { outDir, result: r } = seedPreview();
  assert.equal(r.exitCode, 0, r.report.join('\n'));
  const html = read(outDir, 'index.html');
  assert.deepEqual(navText(html, HEADER_NAV), [
    'หน้าแรก', 'โปรโมชัน', 'เกี่ยวกับเรา', 'บริการของเรา', 'รีวิวจากผู้ใช้บริการ', 'คำถามที่พบบ่อย', 'บทความ', 'ติดต่อเรา',
  ]);
  assert.deepEqual(navText(html, FOOTER_NAV), [
    'หน้าแรก', 'เกี่ยวกับเรา', 'บริการของเรา', 'โปรโมชัน', 'บทความ', 'รีวิวจากผู้ใช้บริการ', 'คำถามที่พบบ่อย', 'ติดต่อเรา',
  ]);
  assert.ok(!has(r.report, 'nav (th)', '"faq"'), r.report.join('\n'));
});

// ---------- Task 9: both homes have the full body (before: the English one was a stub with its h1 only) ----------

test('both homes are made from the same template: the hero is there in both languages', () => {
  const { outDir } = seedPreview();
  for (const p of ['index.html', 'en/index.html']) assert.match(read(outDir, p), /<section class="hero" aria-labelledby="hero-title">/, p);
});

test('hours: the hero and the contact table print the Phase 0 markup, character for character', () => {
  const html = read(seedPreview().outDir, 'index.html');
  assert.ok(html.includes('<p class="hero__hours"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span><span class="hero__hours-line">จ.–ศ. <span class="nobreak">17.00–20.00 น.</span></span><span class="hero__hours-line">ส.–อา. และ<span class="nobreak">วันหยุด</span><span class="nobreak">นักขัตฤกษ์</span> <span class="nobreak">09.00–17.00 น.</span></span></span></p>'));
  assert.ok(html.includes('<tr><th scope="row" role="rowheader"><span class="nowrap">จันทร์–ศุกร์</span></th><td role="cell">17.00–20.00 น.</td></tr>'));
  assert.ok(html.includes('<tr><th scope="row" role="rowheader"><span class="nowrap">เสาร์–อาทิตย์</span> <span class="nowrap">และ<span class="nobreak">วันหยุด</span><span class="nobreak">นักขัตฤกษ์</span></span></th><td role="cell">09.00–17.00 น.</td></tr>'));
});

// Task 2b (P1-A6): the hero phone line is the one addition to the Phase 0 <main>; with it taken out, the rest is equal.
const HERO_CALL = /\s*<p class="hero__call">[^\n]*?<\/p>/;
// Task 3a (P1-A7): the services section is built from services.json (its own tests: services.test.mjs), so it is
// compared apart: everything else in <main> still equals Phase 0.
const SERVICES = /\s*(?:<!-- \[PH - confirm list\][^\n]*-->\s*)?<section id="services"[\s\S]*?<\/section>/;
// Task 4b (P1-A10): the link to the about page at the end of the Why section is the third addition.
const ABOUT_LINK = /\s*<a class="btn btn-pill-link" href="about\/index\.html">[^<]*<\/a>/;
// Task 5 (P1-A11): the promotions section is built from promotions.json (its own tests: promotions.test.mjs), compared apart.
const PROMOTIONS = /\s*<!-- (?:\[PH\] promotions:|Task 5: the active promotions)(?:(?!-->)[\s\S])*-->\s*<section id="promotions"[\s\S]*?<\/section>/;
// Task 6 (P1-A12): the reviews section is built from reviews.json (its own tests: reviews.test.mjs), compared apart.
const REVIEWS = /\s*<!-- (?:\[PH\] reviews:|Task 6: the reviews)(?:(?!-->)[\s\S])*-->\s*<section id="reviews"[\s\S]*?<\/section>/;
// Task 7 (P1-A13): the articles section is built from articles.json and the FAQ section is new (their own tests:
// articles.test.mjs, faq.test.mjs), compared apart. The Maps link and the address are verified (Pao 2026-12-22, client
// 2026-11-28): the marker on the link and the two notes "to confirm" are gone.
const ARTICLES = /\s*<!-- (?:\[PH\] articles:|Task 7: the articles)(?:(?!-->)[\s\S])*-->\s*<section id="articles"[\s\S]*?<\/section>/;
const FAQ = /\s*<!-- Task 7: the questions(?:(?!-->)[\s\S])*-->\s*<section id="faq"[\s\S]*?<\/section>/;
// Task 7b (P1-A14): the section #why holds three facts instead of the six tiles (its own tests: home-facts.test.mjs), compared apart.
const WHY = /\s*<section id="why"[\s\S]*?<\/section>/;
const VERIFIED = [/ data-ph="map-link"/, /<!-- Address (?:(?!-->)[\s\S])*-->/, /<!-- Map link (?:(?!-->)[\s\S])*-->/];
// Task 7b: the line icons before the headings and two of the three hero accents are gone (home-facts.test.mjs counts what is left).
const DECORATION = [/<svg class="section-icon"[\s\S]*?<\/svg>/g, /\s*<img class="decor-accent decor-accent--(?:sparkle-a|heart-b)"[^>]*>/g];
// Task 8 (P1-A15): the contact block has no map box and no QR box any more (its own tests: contact.test.mjs), compared apart.
const CONTACT = /\s*<section id="contact"[\s\S]*?<\/section>/;
test('the Thai home <main> equals the Phase 0 index.html <main> (whitespace collapsed) apart from the hero phone line, the about link, the verified map and address notes, the removed decoration, and the promotions, why, services, reviews, FAQ, articles and contact sections', () => {
  // Task 11: the notes in the page (comments) changed with the new flags, so only what a visitor gets is compared
  const main = (html) => [SERVICES, PROMOTIONS, WHY, REVIEWS, FAQ, ARTICLES, CONTACT,...VERIFIED, ...DECORATION, /<!--[\s\S]*?-->/g].reduce((s, re) => s.replace(re, ''), /<main id="main">[\s\S]*?<\/main>/.exec(html)[0]).replace(/\s+/g, ' ');
  const built = /<main id="main">[\s\S]*?<\/main>/.exec(read(seedPreview().outDir, 'index.html'))[0];
  assert.match(built, HERO_CALL, 'the hero phone line is present');
  assert.match(built, ABOUT_LINK, 'the about link is present');
  assert.match(built, SERVICES, 'the services section is present');
  // Task 10: two attributes of hero images changed for speed: the sso logo is chosen by its width, the small heart waits
  const SPEED = [['sso-logo.webp 152w, assets/img/sso-logo-2x.webp 304w" sizes="(min-width: 1320px) 67px, 46px"', 'sso-logo.webp 1x, assets/img/sso-logo-2x.webp 2x"'],
    ['width="96" height="96" loading="lazy" decoding', 'width="96" height="96" decoding'],
    // Task 11: the second line of the social security badge waits for the clinic, so a preview marks it
    ['<span class="sso-badge__sub" data-ph="sample">ไม่ต้องสำรองจ่าย <span class="sample-badge">ตัวอย่าง</span></span>', '<span class="sso-badge__sub">ไม่ต้องสำรองจ่าย</span>']];
  // P2-A2: each step of the first visit has its drawing around the number; the words are the same
  const ART = /<span class="step__art" aria-hidden="true"><svg class="drawing"[\s\S]*?<\/svg><span class="step__num">(\d)<\/span><\/span>/g;
  assert.equal(built.match(ART).length, 3);
  let asBefore = built.replace(HERO_CALL, '').replace(ABOUT_LINK, '').replace(ART, '<span class="step__num" aria-hidden="true">$1</span>');
  for (const [now, before] of SPEED) { assert.equal(asBefore.split(now).length, 2, now); asBefore = asBefore.replace(now, before); }
  assert.equal(main(asBefore), main(read(ROOT, 'index.html')));
});

// ---------- Task 2b (P1-A6): contact facts from data, flags drive the markers, phone beside LINE ----------

// A copy of the seed content with every verified flag false (Task 7: two are true in the seed), then changed by `edit`.
function contentWith(edit) {
  const dir = tmp('content2b');
  cpSync(join(ROOT, 'content'), dir, { recursive: true });
  const clinic = JSON.parse(read(dir, 'clinic.json'));
  Object.assign(clinic, { line_verified: false, maps_verified: false, address_verified: false });
  edit(clinic);
  writeFileSync(join(dir, 'clinic.json'), JSON.stringify(clinic, null, 2));
  return dir;
}
const count = (html, s) => html.split(s).length - 1;
// How often the release gate found a marker in index.html ("found once" = 1).
const gateCount = (report, marker) => {
  const line = report.find((l) => l.includes('index.html: placeholder marker') && l.includes(`"${marker}"`));
  if (!line) return 0;
  return /found once/.test(line) ? 1 : Number(/found (\d+) times/.exec(line)[1]);
};

test('LINE id from data: a fixture id changes the hero button, the contact link and every LINE URL', () => {
  const outDir = join(tmp('lineid'), 'dist');
  const r = build({ mode: 'preview', outDir, now: NOW, contentDir: contentWith((c) => { c.line_id = '@testline'; }) });
  assert.equal(r.exitCode, 0, r.report.join('\n'));
  const html = read(outDir, 'index.html');
  assert.ok(html.includes('<span>จองคิวผ่าน LINE <span class="nowrap">@testline</span></span>'), 'hero button text');
  assert.match(html, /<a class="nowrap" href="https:\/\/line\.me\/R\/ti\/p\/%40testline" data-ph="line-id">@testline<\/a>\s*<\/dd>/,'contact link text + URL');
  assert.ok(html.includes('https://line.me/R/oaMessage/%40testline/?'), 'booking (oaMessage) URL');
  // Task 7: the answers of the FAQ are the client's texts, word for word; faq.test.mjs compares their facts with clinic.json.
  assert.equal(count(html.replace(/<section id="faq"[\s\S]*?<\/section>/, ''), '@dente'), 0, 'no hard-coded @dente left');
  assert.equal(count(html, '%40dente'), 0, 'no hard-coded LINE URL left');
});

test('seed: the LINE markers stay as in Phase 0; the verified Maps link has none, on any page', () => {
  const { outDir, result } = seedPreview();
  const html = read(outDir, 'index.html');
  assert.equal(count(html, 'data-ph="line-id"'), 7);
  for (const p of result.written) assert.equal(count(read(outDir, p), 'data-ph="map-link"'), 0, p);
  assert.equal(count(html, 'https://line.me/R/ti/p/%40dente'), 3);
});

test('line_verified and maps_verified true: their markers go and the release gate no longer counts them', () => {
  const rel = (contentDir) => build({ mode: 'release', outDir: join(tmp('flags'), 'dist'), now: NOW, contentDir });
  const prev = (contentDir) => { const outDir = join(tmp('flagsp'), 'dist'); build({ mode: 'preview', outDir, now: NOW, contentDir }); return read(outDir, 'index.html'); };
  const off = contentWith(() => {});
  const on = contentWith((c) => { c.line_verified = true; c.maps_verified = true; });
  const [htmlOff, htmlOn] = [prev(off), prev(on)];
  assert.equal(count(htmlOff, 'data-ph="line-id"'), 7);
  assert.equal(count(htmlOff, 'data-ph="map-link"'), 1);
  assert.equal(count(htmlOn, 'data-ph="line-id"'), 0);
  assert.equal(count(htmlOn, 'data-ph="map-link"'), 0);
  // The LINE-link [PH] comments go with the flag (header: ID + oaMessage; footer: link).
  assert.equal(count(htmlOff, '[PH] LINE ID') + count(htmlOff, 'link [PH]'), 2);
  assert.equal(count(htmlOn, '[PH] LINE ID') + count(htmlOn, 'link [PH]'), 0);
  const [rOff, rOn] = [rel(off), rel(on)];
  assert.equal(rOff.exitCode, 1);
  assert.equal(gateCount(rOff.report, 'data-ph') - gateCount(rOn.report, 'data-ph'), 8, rOn.report.join('\n'));
  assert.equal(gateCount(rOff.report, '[PH') - gateCount(rOn.report, '[PH'), 2, rOn.report.join('\n'));
  assert.equal(rOn.exitCode, 1, 'the sample content still fails the gate');
});

test('a missing line_verified or maps_verified counts as not verified: the markers stay', () => {
  const outDir = join(tmp('flagsmissing'), 'dist');
  build({ mode: 'preview', outDir, now: NOW, contentDir: contentWith((c) => { delete c.line_verified; delete c.maps_verified; }) });
  const html = read(outDir, 'index.html');
  assert.equal(count(html, 'data-ph="line-id"'), 7);
  assert.equal(count(html, 'data-ph="map-link"'), 1);
});

test('release report: "To confirm before launch" names each false flag; a true flag is not listed', () => {
  const rel = (contentDir) => build({ mode: 'release', outDir: join(tmp('confirm'), 'dist'), now: NOW, contentDir }).report;
  const section = (report) => report.slice(report.findIndex((l) => l.startsWith('To confirm before launch')));
  const off = section(rel(contentWith(() => {})));
  for (const flag of ['maps_verified', 'line_verified', 'address_verified', 'licence.verified']) {
    assert.ok(has(off, flag), `${flag}\n${off.join('\n')}`);
  }
  assert.ok(has(off, 'line_verified', '@dente'), off.join('\n'));
  const on = section(rel(contentWith((c) => {
    c.maps_verified = true; c.line_verified = true; c.address_verified = true; c.licence.verified = true;
  })));
  for (const flag of ['maps_verified', 'line_verified', 'address_verified', 'licence.verified']) {
    assert.ok(!has(on, flag), `${flag}\n${on.join('\n')}`);
  }
});

test('hero: "หรือโทร <phone>" sits in .hero__primary directly under the LINE button, before the sample note', () => {
  const html = read(seedPreview().outDir, 'index.html');
  const primary = /<div class="hero__primary">([\s\S]*?)<\/div>/.exec(html)[1];
  assert.match(primary, /^\s*<a class="btn btn-primary"[\s\S]*?<\/a>\s*<p class="hero__call">หรือโทร <a class="nowrap" href="tel:\+66918242256">091 824 2256<\/a><\/p>\s*<p class="cta-note" data-ph="sample">แอดมินตอบกลับในเวลาทำการ <span class="sample-badge">ตัวอย่าง<\/span><\/p>\s*$/);
  assert.equal(count(html, 'class="hero__call"'), 1);
});

test('release gate still fails on the home body: its sample content carries the markers', () => {
  const outDir = join(tmp('gatebody'), 'dist');
  const r = build({ mode: 'release', outDir, now: NOW });
  assert.equal(r.exitCode, 1);
  for (const marker of ['"sample-badge"', '"ตัวอย่าง badge"', '"[PH"', '"data-ph"']) {
    assert.ok(has(r.report, 'index.html: placeholder marker', marker), `${marker}\n${r.report.join('\n')}`);
  }
  assert.ok(!existsSync(outDir));
});

test('the output tree has no private folders and no .json files', () => {
  const tree = listTree(seedPreview().outDir);
  for (const p of tree) {
    const top = p.split('/')[0];
    assert.ok(!['content', 'for-claude', 'build', 'templates'].includes(top), p);
    assert.ok(!p.endsWith('.json'), p);
  }
});

test('missing English gives warnings but exit 0, and only en_pages get an English page', () => {
  const outDir = join(tmp('enpages'), 'dist');
  // an extra page of every language (until Task 4b this fixture was called "about")
  const pages = [...registeredPages, { id: 'extra', path: '/extra/', template: 'home', title_key: 'about' }];
  const r = build({ mode: 'preview', outDir, now: NOW, pages });
  assert.equal(r.exitCode, 0, r.report.join('\n'));
  assert.ok(has(r.report, 'clinic.hero_photo.alt.en: missing English text'), r.report.join('\n'));   // Task 9: the address has its English now; Task 11: the alt is in clinic.json
  assert.ok(existsSync(join(outDir, 'extra', 'index.html')));
  assert.ok(existsSync(join(outDir, 'en', 'index.html')));
  assert.ok(!existsSync(join(outDir, 'en', 'extra')), 'extra is not in en_pages');
  assert.deepEqual(readdirSync(join(outDir, 'en')).sort(), ['contact', 'index.html', 'services']);   // Task 9 (before: the home only)
  assert.match(read(outDir, 'extra/index.html'), /class="lang-switch"[\s\S]*?href="\.\.\/en\/index\.html"/);
  assert.match(read(outDir, 'index.html'), /class="lang-switch"[\s\S]*?href="en\/index\.html"/);
});

// ---------- release ----------

test('release build of the seed: Thai built, English skipped as not approved, exit code follows the gate', () => {
  const outDir = join(tmp('release'), 'dist');
  const r = build({ mode: 'release', outDir, now: NOW });
  const text = r.report.join('\n');
  assert.ok(has(r.report, 'English not approved'), text);
  assert.ok(has(r.report, 'Thai (th): 5 pages built: index.html, promotions/index.html, contact/index.html, privacy/index.html, 404.html'), text);   // these always exist
  assert.ok(!has(r.report, 'en/index.html'), text);
  const gateFailed = has(r.report, 'Release gate: FAILED');
  assert.ok(gateFailed || has(r.report, 'Release gate: PASSED'), text);
  assert.equal(r.exitCode, gateFailed ? 1 : 0);
  // `written` lists files actually written: none when the gate fails.
  assert.deepEqual(r.written, gateFailed ? [] : ['index.html', 'promotions/index.html', 'contact/index.html', 'privacy/index.html', '404.html']);
  assert.equal(existsSync(outDir), !gateFailed);
  assert.ok(has(r.report, 'To confirm before launch'), text);
  assert.ok(has(r.report, '80103008462'), text);
});

test('release with clean templates passes, has no switcher to an unbuilt English site, and lists unverified facts', () => {
  const outDir = join(tmp('clean'), 'dist');
  const r = build({ mode: 'release', outDir, now: NOW, templatesDir: cleanTemplates(), contentDir: finishPrivacy(), assetsDir: releaseAssets() });
  assert.equal(r.exitCode, 0, r.report.join('\n'));
  assert.ok(has(r.report, 'Release gate: PASSED'));
  assert.doesNotMatch(read(outDir, 'index.html'), /en\/index\.html/);
  assert.ok(!existsSync(join(outDir, 'en')));
});

test('a failed release (data-ph in a template) exits 1 and leaves the old dist untouched', () => {
  const parent = tmp('gate');
  const outDir = join(parent, 'dist');
  mkdirSync(outDir);
  writeFileSync(join(outDir, 'index.html'), 'OLD');
  writeFileSync(join(outDir, 'keep.txt'), 'old file');
  const tpl = cleanTemplates();
  writeFileSync(join(tpl, 'pages', 'home.html'), '<main><h1>{{page.title}}</h1><a href="#" data-ph="page-todo">x</a></main>\n');
  const r = build({ mode: 'release', outDir, now: NOW, templatesDir: tpl, contentDir: finishPrivacy(), assetsDir: releaseAssets() });
  assert.equal(r.exitCode, 1);
  assert.ok(has(r.report, 'index.html', 'data-ph'), r.report.join('\n'));
  assert.deepEqual(readdirSync(outDir).sort(), ['index.html', 'keep.txt']);
  assert.equal(read(outDir, 'index.html'), 'OLD');
  assert.deepEqual(readdirSync(parent), ['dist'], 'no temp folder left behind');
});

test('a validation error stops the build with exit 1 and writes nothing', () => {
  const content = tmp('badcontent');
  cpSync(join(ROOT, 'content'), content, { recursive: true });
  writeFileSync(join(content, 'faq.json'), '[{"id": "q1"},]');
  const outDir = join(tmp('bad'), 'dist');
  const r = build({ mode: 'preview', outDir, now: NOW, contentDir: content });
  assert.equal(r.exitCode, 1);
  assert.ok(has(r.report, 'faq.json', 'line 1'), r.report.join('\n'));
  assert.ok(!existsSync(outDir));
});

test('build refuses an output folder that holds the source', () => {
  assert.throws(() => build({ mode: 'preview', outDir: ROOT, now: NOW }), /output folder/);
  assert.throws(() => build({ mode: 'preview', outDir: join(ROOT, 'content', 'x'), now: NOW }), /output folder/);
});

test('build accepts an output folder inside the project, such as dist/ or a scratch folder', () => {
  const outDir = join(ROOT, 'for-claude', 'scratch', `dist-test-${process.pid}`);
  try {
    const r = build({ mode: 'preview', outDir, now: NOW });
    assert.equal(r.exitCode, 0, r.report.join('\n'));
    assert.ok(existsSync(join(outDir, 'index.html')));
  } finally {
    rmSync(outDir, { recursive: true, force: true });
  }
});

// ---------- structure parity with the Phase 0 reference ----------
// Tag + class sequence of header, footer and action bar; text, attribute values and comments ignored.
// Runs of identical siblings collapse to one (the nav grows from 7 to 8 items), and the new
// .lang-switch element is skipped (Pao 2026-12-14: switcher in the footer bottom row).

const VOID = new Set(['img', 'br', 'wbr', 'meta', 'link', 'input', 'hr', 'source']);

function shape(html) {
  const root = { sig: '', kids: [] };
  const stack = [root];
  let skip = 0;
  for (const m of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)([a-z][a-z0-9]*)([^>]*?)(\/?)>/g)) {
    const [, close, tag, attrs, selfClose] = m;
    if (close) {
      if (skip) skip--;
      else stack.pop();
      continue;
    }
    const cls = (/\bclass="([^"]*)"/.exec(attrs)?.[1] ?? '').split(/\s+/).filter(Boolean);
    const leaf = selfClose || VOID.has(tag);
    if (skip || ['lang-switch', 'lang-link', 'site-nav__lang'].some((c) => cls.includes(c))) {   // Task 10: also in the header and the menu panel
      if (!leaf) skip++;
      continue;
    }
    const node = { sig: [tag, ...cls].join('.'), kids: [] };
    stack[stack.length - 1].kids.push(node);
    if (!leaf) stack.push(node);
  }
  const ser = (n) => n.sig + '(' + n.kids.map(ser).filter((s, i, a) => s !== a[i - 1]).join(' ') + ')';
  return ser(root);
}

const region = (html, re) => {
  const m = re.exec(html);
  assert.ok(m, `region not found: ${re}`);
  return m[0];
};

for (const [name, re] of [
  ['header', /<header class="site-header"[\s\S]*?<\/header>/],
  ['footer', /<footer class="site-footer"[\s\S]*?<\/footer>/],
  ['action bar', /<nav class="action-bar"[\s\S]*?<\/nav>/],
]) {
  test(`structure parity: ${name} matches the Phase 0 index.html`, () => {
    const ref = region(read(ROOT, 'index.html'), re);
    // Task 7: the menu item that only the menu panel shows carries a class
    const out = region(read(seedPreview().outDir, 'index.html'), re).replace(' class="site-nav__menu-only"', '')
      // Task 8b: the Facebook page's Thai name is longer than "Dente Clinic" and carries its one allowed line break
      .replace('<span>คลินิกทันตกรรม<wbr><span class="nobreak">เดนเต้</span></span>', 'Dente Clinic');
    assert.equal(shape(out), shape(ref));
  });
}

// P2-A4: Windows may hold a new folder for a moment
test('the finished site is moved again when Windows holds the folder for a moment; any other error stops at once', () => {
  let calls = 0;
  const fail = (code, times) => { calls = 0; return () => { calls += 1; if (calls <= times) throw Object.assign(new Error(code), { code }); }; };
  moveInto('a', 'b', fail('EPERM', 2));
  assert.equal(calls, 3);
  assert.throws(() => moveInto('a', 'b', fail('ENOENT', 2)), /ENOENT/);
  assert.equal(calls, 1);
});
