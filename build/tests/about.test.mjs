// Task 4b (P1-A10): the /about/ page, its approval flag, the menu fallback and the link on the home. Dentists are invented.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { loadContent, validateContent } from '../content.mjs';
import * as units from '../units.mjs';
import { finishPrivacy, plainPages, releaseAssets } from './release-fixtures.mjs';

const keepTogether = (...args) => units.keepTogether(...args);

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-23T05:00:00Z');
const tmp = (label) => mkdtempSync(join(tmpdir(), `dente-4b-${label}-`));
const has = (lines, ...parts) => lines.some((l) => parts.every((p) => l.includes(p)));
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

function privateDir({ people = 7, approved = false } = {}) {
  const dir = tmp('private');
  writeFileSync(join(dir, 'dentists.json'), JSON.stringify(Array.from({ length: people }, (_, i) => ({
    id: `dentist-${i + 1}`, name: { th: `ทพ.สมมุติ คนที่${i + 1}`, en: null }, licence_no: `ท.9000${i + 1}`, qualification: null, photo: null, approved: { th: approved, en: false },
  }))));
  return dir;
}
function run(opts = {}) {
  const outDir = join(tmp('out'), 'dist');
  const result = build({ mode: 'preview', outDir, now: NOW, privateDir: privateDir(), ...opts });
  return { result, outDir, read: (p) => readFileSync(join(outDir, p), 'utf8') };
}
let cached;
const preview = () => (cached ??= run());
const mainOf = (html) => /<main id="main">([\s\S]*?)<\/main>/.exec(html)[1];
const page = () => mainOf(preview().read('about/index.html'));
const strip = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<span class="nobreak">([^<]*)<\/span>/g, '$1').replace(/<(?:caption|svg)[\s\S]*?<\/(?:caption|svg)>/g, '').replace(/<\/(?:p|h\d|li|div|span|dt|dd|th|td)>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const h2s = (html) => [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => strip(m[1].replace(/<\/span><span>/g, '')));   // P2-A3b: the lines of a title are spans side by side
const links = (html, re) => [...re.exec(html)[1].matchAll(/<a ([^>]*)>([^<]+)<\/a>/g)].map((m) => ({ attrs: m[1], text: m[2], href: /href="([^"]*)"/.exec(m[1])[1] }));
const HEADER = /<nav id="site-nav"[^>]*>([\s\S]*?)<\/nav>/;
const FOOTER = /<nav class="site-footer__nav"[^>]*>([\s\S]*?)<\/nav>/;
const why = (html) => /<section id="why"[\s\S]*?<\/section>/.exec(html)[0];

// ---------- the page ----------

test('page: title, h1, intro and exactly one badge', () => {
  const html = preview().read('about/index.html');
  assert.match(html, /<title>เกี่ยวกับเดนเต้ \| Dente Clinic นครศรีธรรมราช<\/title>/);
  assert.equal(strip(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(page())[1]), 'เกี่ยวกับเดนเต้');
  assert.ok(strip(page()).includes('คลินิกทันตกรรมเดนเต้อยู่บนถนนราชนิคม ในเมืองนครศรีธรรมราช ดูแลฟันทั้งเด็กและผู้ใหญ่ วันธรรมดาเปิดช่วงเย็น ส่วนเสาร์ อาทิตย์ และวันหยุดนักขัตฤกษ์เปิดตั้งแต่เช้า'));
  assert.equal(page().split('class="sample-badge"').length - 1, 1);
});

test('page: the sections in the order of the brief', () => {
  assert.deepEqual(h2s(page()), ['ระหว่างรอ มีมุมให้เด็กเล่น', 'มาครั้งแรก ทำอะไรบ้าง', 'ทันตแพทย์ 7 ท่าน', 'เวลาเปิดและที่ตั้ง']);
  assert.ok(page().indexOf('service-cta') > page().indexOf('เวลาเปิดและที่ตั้ง'), 'LINE and phone come last');
});

test('kids corner: the photo with both sizes, its alt text, and the sign-off comment', () => {
  const img = /<img [^>]*about-kids[^>]*>/.exec(page())[0];
  assert.match(img, /srcset="\.\.\/assets\/img\/about-kids-480\.webp 480w, \.\.\/assets\/img\/about-kids-669\.webp 669w"/);
  assert.match(img, /width="669" height="892"/);
  assert.match(img, /alt="มุมเด็กเล่นในคลินิก มีสไลเดอร์สีชมพู ตุ๊กตาเด้งสีเหลือง และป้ายเดนเต้บนผนัง"/);
  assert.match(page(), /<!-- \[REAL\][^>]*sign-off pending[^>]*framed photos[^>]*licence cards[^>]*-->/);
  assert.ok(strip(page()).includes('มีสไลเดอร์กับพื้นที่เล่นเล็กๆ อยู่ข้างที่นั่งรอ ผู้ปกครองนั่งดูลูกได้จากตรงนั้นเลย'));
});

test('first visit: id first-visit, four numbered steps word for word, then the note', () => {
  const section = /<section id="first-visit"[\s\S]*?<\/section>/.exec(page())[0];
  assert.deepEqual([...section.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => strip(m[1])), [
    '1 นัดหมาย ทัก LINE หรือโทรมาบอกวันที่สะดวก กับอาการหรือเรื่องที่อยากทำ',
    '2 เตรียมตัวมา พกบัตรประชาชน ถ้ามีโรคประจำตัว แพ้ยา หรือกินยาอะไรอยู่ จดมาด้วย',
    '3 ตรวจและคุยกัน ทันตแพทย์ตรวจช่องปาก แล้วอธิบายว่าควรทำอะไร มีทางเลือกอะไรบ้าง',
    '4 ตัดสินใจ ถามค่าใช้จ่ายและเวลาให้ครบก่อน แล้วค่อยตัดสินใจว่าจะเริ่มเมื่อไหร่',
  ]);
  assert.ok(strip(section).endsWith('กลัวหมอฟัน หรือลูกเคยร้องไม่ยอมอ้าปาก บอกเราตั้งแต่ตอนนัดได้เลย'));
  assert.match(section, /<ol [^>]*role="list"/);
  assert.match(section, /class="steps__path" aria-hidden="true"/);
});

test('Thai words the browser would split ("วัน|ธรรมดา", "แพ้|ยา", "ที่นั่ง|รอ") are one no-break unit each', () => {
  for (const word of ['วันธรรมดา', 'แพ้ยา', 'ที่นั่งรอ']) {
    assert.ok(page().includes(`<span class="nobreak">${word}</span>`), word);
  }
});

test('keepTogether: escapes the text and wraps only the listed words', () => {
  assert.equal(keepTogether('ก<ข แพ้ยา ค', ['แพ้ยา']), 'ก&lt;ข <span class="nobreak">แพ้ยา</span> ค');
  assert.equal(keepTogether('ก & ข', []), 'ก &amp; ข');
});

test('dentists section: the number is the data count, with a link to the dentists page and no names', () => {
  assert.match(page(), /<a [^>]*href="\.\.\/dentists\/index\.html"[^>]*>ดูทันตแพทย์ของเรา/);
  assert.doesNotMatch(page(), /สมมุติ|ท\.9000|img\/dentists/);
  assert.ok(h2s(mainOf(run({ privateDir: privateDir({ people: 3 }) }).read('about/index.html'))).includes('ทันตแพทย์ 3 ท่าน'));
});

test('dentists section: left out when the dentists page is not built', () => {
  const html = mainOf(run({ privateDir: undefined }).read('about/index.html'));
  assert.deepEqual(h2s(html), ['ระหว่างรอ มีมุมให้เด็กเล่น', 'มาครั้งแรก ทำอะไรบ้าง', 'เวลาเปิดและที่ตั้ง']);
  assert.doesNotMatch(html, /dentists\//);
});

test('hours and place: the same rows as the home contact block, and the Maps link from clinic.json', () => {
  const rows = (html) => [...html.matchAll(/<div class="contact-row">[\s\S]*?<\/dd>/g)].slice(0, 2).map((m) => m[0].replace(/\s+/g, ' '));
  const { read } = preview();
  assert.equal(rows(page()).length, 2);
  assert.deepEqual(rows(page()), rows(read('index.html')));
  const clinic = readJson(join(ROOT, 'content/clinic.json'));
  assert.ok(strip(page()).includes(clinic.address.th));
  assert.ok(page().includes(`href="${clinic.maps_url}"`));
});

test('contact: the LINE button and phone of the service pages, with the general prefill', () => {
  const cta = (html) => /<a class="btn btn-primary"[\s\S]*?<p class="service-cta__call">[\s\S]*?<\/p>/.exec(html)[0].replace(/\s+/g, ' ').replace(/href="https:[^"]*"/, '');
  assert.equal(cta(page()), cta(mainOf(preview().read('services/braces/index.html'))));
  assert.ok(page().includes(encodeURIComponent('สวัสดีค่ะ/ครับ ต้องการนัดหมาย')));
});

// ---------- links ----------

test('menu: "เกี่ยวกับเรา" opens /about/ from every Thai page and is current only there', () => {
  const { result, read } = preview();
  for (const p of result.written.filter((f) => !f.startsWith('en/'))) {
    for (const re of [HEADER, FOOTER]) {
      const link = links(read(p), re).find((l) => l.text === 'เกี่ยวกับเรา');
      assert.match(link.href, /about\/index\.html$|^index\.html$/, p);
      assert.equal(/aria-current="page"/.test(link.attrs), p === 'about/index.html', p);
    }
  }
  assert.equal(links(read('index.html'), HEADER).find((l) => l.text === 'เกี่ยวกับเรา').href, 'about/index.html');
});

test('home: the Why section stays and ends with the link "รู้จักเดนเต้เพิ่ม"; the hero dentists chip stays plain text', () => {
  const html = preview().read('index.html');
  assert.match(why(html), /<a class="btn btn-pill-link" href="about\/index\.html">รู้จักเดนเต้เพิ่ม<\/a>\s*<\/div>\s*<\/div>\s*<\/div>\s*(?:<!--[^>]*-->\s*)?<svg class="paper-seam"[\s\S]*?<\/svg>\s*<\/section>$/);
  assert.doesNotMatch(html, /<a [^>]*>(?:(?!<\/a>)[\s\S])*ทันตแพทย์ 7 ท่าน/);
});

test('English: no about page, and the English home has no about link', () => {
  const { outDir, read } = preview();
  assert.ok(!existsSync(join(outDir, 'en/about')));
  assert.doesNotMatch(read('en/index.html'), /about\//);
});

// ---------- release ----------

// The real about page in a layout without placeholders, so that a release can pass the gate.
function cleanTemplates() {
  const dir = tmp('tpl');
  mkdirSync(join(dir, 'pages'));
  cpSync(join(ROOT, 'templates/partials'), join(dir, 'partials'), { recursive: true });
  for (const f of ['about', 'dentists']) cpSync(join(ROOT, `templates/pages/${f}.html`), join(dir, `pages/${f}.html`));
  writeFileSync(join(dir, 'layout.html'), '<title>{{page.title}}</title><nav id="site-nav">{{#each nav}}<a href="{{this.href}}">{{this.label}}</a>{{/each}}</nav>{{> body}}');
  plainPages(dir);
  writeFileSync(join(dir, 'pages/home.html'), '<main id="main"><h1>{{page.title}}</h1><section id="why">{{#if u.about}}<a href="{{u.about}}">{{about.home_link}}</a>{{/if}}</section></main>');
  return dir;
}
function release(aboutApproved, dentistsApproved = true, photoSigned = true) {
  const contentDir = finishPrivacy();
  const edit = (name, over) => writeFileSync(join(contentDir, name), JSON.stringify({ ...readJson(join(contentDir, name)), ...over }));
  edit('clinic.json', { line_verified: true, maps_verified: true });
  edit('about.json', { approved: { th: aboutApproved, en: false }, kids_photo_approved: photoSigned });
  return run({ mode: 'release', contentDir, templatesDir: cleanTemplates(), assetsDir: releaseAssets(), privateDir: privateDir({ approved: dentistsApproved }) });
}

test('release, approved: the page is built with no badge and no marker, and the menu opens it', () => {
  const { result, read } = release(true);
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  assert.doesNotMatch(read('about/index.html'), /sample-badge|data-ph|\[PH/);
  assert.equal(links(read('index.html'), HEADER).find((l) => l.text === 'เกี่ยวกับเรา').href, 'about/');
});

// Task 8 (Pao): the photo and the text are approved apart. Task 11 (Pao): without its sign-off the photo is left out (before: the
// release stopped on it); the text about the play corner stays.
test('release, text approved but the kids photo not signed off: the page is built without the photo', () => {
  const { result, read } = release(true, true, false);
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  assert.doesNotMatch(read('about/index.html'), /about-kids__photo|about-kids-\d|data-ph|sample-badge/);
  assert.match(read('about/index.html'), /<h2 id="kids-title">/);
  assert.match(release(true).read('about/index.html'), /about-kids-480\.webp/);
});

test('release, not approved: no page, the menu falls back to the home #why, no home link, and the report says why', () => {
  const { result, outDir, read } = release(false);
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  assert.ok(!existsSync(join(outDir, 'about')));
  assert.equal(links(read('index.html'), HEADER).find((l) => l.text === 'เกี่ยวกับเรา').href, '#why');
  assert.equal(links(read('dentists/index.html'), HEADER).find((l) => l.text === 'เกี่ยวกับเรา').href, '../#why');
  assert.doesNotMatch(read('index.html'), /about\/|รู้จักเดนเต้เพิ่ม/);
  assert.ok(has(result.report, 'nav (th)', '"about"', '#why', 'instead'), result.report.join('\n'));
  assert.ok(has(result.report, 'Thai', 'about', 'not approved'), result.report.join('\n'));
});

test('release: approved page without a dentists page leaves the dentists section out', () => {
  assert.doesNotMatch(release(true, false).read('about/index.html'), /ทันตแพทย์ \d ท่าน|dentists\//);
});

// ---------- data ----------

test('seed: the page is not approved yet', () => {
  assert.deepEqual(readJson(join(ROOT, 'content/about.json')).approved, { th: false, en: false });
});

test('validator: about needs its approval flag, its texts and its steps; a nav fallback needs a page', () => {
  const errors = (edit) => { const c = loadContent(join(ROOT, 'content')).content; edit(c); return validateContent(c).errors; };
  assert.deepEqual(errors(() => {}), []);
  assert.ok(has(errors((c) => { delete c.about.approved; }), 'about.json', 'approved'));
  for (const bad of [undefined, 'yes', { th: true }]) assert.ok(has(errors((c) => { c.about.kids_photo_approved = bad; }), 'about.json', 'kids_photo_approved'));
  assert.ok(has(errors((c) => { c.about.title.th = ''; }), 'about.json', 'title'));
  assert.ok(has(errors((c) => { c.about.steps = []; }), 'about.json', 'steps'));
  assert.ok(has(errors((c) => { c.about.steps[1].text = null; }), 'about.json', 'steps[1]'));
  assert.ok(has(errors((c) => { c.about.dentists_title.th = 'ทันตแพทย์ 7 ท่าน'; }), 'about.json', '{count}'));
  assert.ok(has(errors((c) => { c.nav[2].fallback = { anchor: 'why' }; }), 'nav[2]', 'fallback'));
});
