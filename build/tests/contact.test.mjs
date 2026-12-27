// Task 8 (P1-A15): /contact/, and the home contact block without the empty map and QR boxes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { editJson, finishPrivacy, plainPages, releaseAssets } from './release-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-25T05:00:00Z');
const tmp = (label) => mkdtempSync(join(tmpdir(), `dente-8c-${label}-`));
const clinic = JSON.parse(readFileSync(join(ROOT, 'content/clinic.json'), 'utf8'));

function run(editClinic, opts = {}) {
  const contentDir = tmp('content'), outDir = join(tmp('out'), 'dist');
  cpSync(join(ROOT, 'content'), contentDir, { recursive: true });
  if (editClinic) editJson(contentDir, 'clinic', editClinic);
  const result = build({ mode: 'preview', outDir, now: NOW, contentDir, ...opts });
  return { result, outDir, contentDir, read: (p) => readFileSync(join(outDir, p), 'utf8') };
}
const once = (fn) => { let v; return () => (v ??= fn()); };
const seed = once(() => run());
const main = (site) => /<main id="main">([\s\S]*?)<\/main>/.exec(site.read('contact/index.html'))[1].replace(/<!--[\s\S]*?-->/g, '');
const block = (site) => /<section id="contact"[\s\S]*?<\/section>/.exec(site.read('index.html'))[0].replace(/<!--[\s\S]*?-->/g, '');
const strip = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<\/(?:p|h\d|li|div|a|dt|dd|th|td)>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const HEADER = /<nav id="site-nav"[^>]*>([\s\S]*?)<\/nav>/;
const FOOTER = /<nav class="site-footer__nav"[^>]*>([\s\S]*?)<\/nav>/;
const item = (html, re) => [...re.exec(html)[1].matchAll(/<a ([^>]*)>([^<]+)<\/a>/g)].find((m) => m[2] === 'ติดต่อเรา')[1];
// where each part starts, in the order of the page
const orderOf = (html) => Object.entries({
  hours: 'class="hours"', phone: 'href="tel:', line: 'href="https://line.me/', facebook: 'href="https://www.facebook.com/',
  note: 'แล้วรอคลินิกยืนยันคิว', address: '<address>', maps: 'href="https://maps.app.goo.gl/', licence: clinic.licence.number,
}).map(([k, s]) => { const at = html.indexOf(s); assert.ok(at > 0, `${k} is missing`); return [k, at]; }).sort((a, b) => a[1] - b[1]).map(([k]) => k);

// ---------- /contact/ ----------

test('contact: title and h1 "ติดต่อและเส้นทาง"', () => {
  assert.match(seed().read('contact/index.html'), /<title>ติดต่อและเส้นทาง \| Dente Clinic นครศรีธรรมราช<\/title>/);
  assert.equal(strip(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(main(seed()))[1]), 'ติดต่อและเส้นทาง');
});

test('contact: hours, phone, LINE, Facebook, the line about the queue, address, Google Maps, licence', () => {
  assert.deepEqual(orderOf(main(seed())), ['hours', 'phone', 'line', 'facebook', 'note', 'address', 'maps', 'licence']);
});

test('contact: phone, LINE and Facebook follow booking_order', () => {
  const site = run((c) => { c.booking_order = ['line', 'phone', 'facebook']; });
  assert.deepEqual(orderOf(main(site)).slice(0, 4), ['hours', 'line', 'phone', 'facebook']);
});

test('contact: every fact comes from clinic.json, none from the template', () => {
  const other = run((c) => {
    c.phone = { digits: '0800000000', display: '080 000 0000', tel: 'tel:+66800000000' };
    c.line_id = '@testline'; c.facebook_url = 'https://example.org/fb'; c.maps_url = 'https://example.org/map';
    c.address.th = 'ที่อยู่ทดสอบ'; c.licence.number = '99999999999'; c.hours[0].open = '16:15';
  });
  const html = main(other);
  for (const s of ['080 000 0000', 'tel:+66800000000', '@testline', '%40testline', 'https://example.org/fb', 'https://example.org/map', 'ที่อยู่ทดสอบ', '99999999999', '16.15–20.00 น.']) assert.ok(html.includes(s), s);
  for (const s of [clinic.phone.display, clinic.phone.tel, '@dente', '%40dente', clinic.facebook_url, clinic.maps_url, clinic.address.th, clinic.licence.number, '17.00–20.00']) assert.ok(!html.includes(s), s);
});

test('contact: the line under the buttons, word for word; LINE is the one orange button and opens the booking chat', () => {
  assert.ok(strip(main(seed())).includes('บอกวันที่สะดวกและบริการที่สนใจ แล้วรอคลินิกยืนยันคิว'));
  const orange = main(seed()).match(/<a class="btn btn-primary[^>]*>/g);
  assert.equal(orange.length, 1);
  assert.match(orange[0], /href="https:\/\/line\.me\/R\/oaMessage\/%40dente\/\?/);
});

test('contact: no landmark = no line about it; a landmark in the data shows', () => {
  assert.equal(clinic.landmark, null);
  assert.doesNotMatch(main(seed()), /contact-landmark/);
  assert.match(strip(main(run((c) => { c.landmark = { th: 'ข้างที่ทดสอบ', en: null }; }))), /ข้างที่ทดสอบ/);
});

test('contact: the reception photo once, no form, no box for a map or a QR code', () => {
  const html = main(seed());
  assert.equal(html.match(/<img /g).length, 1);
  assert.match(html, /<img [^>]*src="\.\.\/assets\/img\/why-interior-768\.webp"[^>]*alt="[^"]+"/);
  assert.doesNotMatch(html, /<form|<input|<iframe|ph-img|map-card|contact-qr|QR|แผนที่/);
});

test('contact: hours and address are the rows of the home contact block', () => {
  const row = (html, s) => html.match(/<div class="contact-row">[\s\S]*?<\/dd>\s*<\/div>/g).find((r) => r.includes(s)).replace(/\s+/g, ' ');
  for (const s of ['class="hours"', '<address>']) assert.equal(row(main(seed()), s), row(block(seed()), s), s);
});

test('contact: the licence line reads as in the footer', () => {
  const html = seed().read('contact/index.html');
  const want = strip(/<p class="site-footer__licence">([\s\S]*?)<\/p>/.exec(html)[1]);
  assert.ok(strip(main(seed())).includes(want), want);
});

test('menu: "ติดต่อเรา" opens /contact/ from every Thai page, in the header and the footer, and is current only there', () => {
  for (const p of seed().result.written.filter((f) => !f.startsWith('en/'))) {
    for (const re of [HEADER, FOOTER]) {
      const attrs = item(seed().read(p), re), here = p === 'contact/index.html';
      assert.match(attrs, here ? /href="index\.html"/ : /href="[^"]*contact\/index\.html"/, p);
      assert.equal(/aria-current="page"/.test(attrs), here, p);
    }
  }
});

test('contact: built in English too (Task 9; before: Thai only)', () => {
  assert.ok(existsSync(join(seed().outDir, 'en/contact/index.html')));
  assert.ok(!seed().result.report.some((l) => l.includes('contact (en)')));
});

test('release: with the LINE id confirmed the page has no placeholder', () => {
  const tpl = tmp('tpl');
  mkdirSync(join(tpl, 'pages'));
  cpSync(join(ROOT, 'templates/partials'), join(tpl, 'partials'), { recursive: true });
  writeFileSync(join(tpl, 'layout.html'), '<title>{{page.title}}</title>{{> body}}');
  plainPages(tpl, ['home', 'promotions', 'privacy', '404']);
  cpSync(join(ROOT, 'templates/pages/contact.html'), join(tpl, 'pages/contact.html'));
  const contentDir = finishPrivacy();
  editJson(contentDir, 'clinic', (c) => { c.line_verified = true; });
  const site = run(null, { mode: 'release', contentDir, templatesDir: tpl, assetsDir: releaseAssets() });
  assert.equal(site.result.exitCode, 0, site.result.report.join('\n'));
  assert.doesNotMatch(site.read('contact/index.html'), /data-ph|sample-badge|\[PH/);
});

// ---------- the home block ----------

test('home: the contact block stays, without the map box and the QR box', () => {
  const html = block(seed());
  assert.match(strip(html), /^ติดต่อเดนเต้ /);
  assert.doesNotMatch(html, /ph-img|map-card|contact-qr|QR|แผนที่|สแกน/);
  for (const s of ['<address>', 'class="hours"', clinic.phone.display, clinic.line_id]) assert.ok(html.includes(s), s);
});

test('home: the Google Maps button is a full button and stands once in the block', () => {
  const buttons = block(seed()).match(/<a class="btn [^>]*>[\s\S]*?<\/a>/g);
  assert.equal(buttons.length, 1);
  assert.match(buttons[0], /^<a class="btn btn-secondary[^"]*" href="https:\/\/maps\.app\.goo\.gl\/[^"]+" target="_blank" rel="noopener">/);
  assert.equal(strip(buttons[0]), 'ดูเส้นทางใน Google Maps');
});
