// Task 7b (P1-A14): the home section "ที่เดนเต้มีอะไรบ้าง" (id why): three facts instead of the six icon tiles, the kids corner
// photo with its sign-off mechanism, and at most one decoration per section heading. Dentists are invented.
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-24T05:00:00Z');
const tmp = (label) => mkdtempSync(join(tmpdir(), `dente-7b-${label}-`));
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

function privateDir() {
  const dir = tmp('private');
  writeFileSync(join(dir, 'dentists.json'), JSON.stringify(Array.from({ length: 7 }, (_, i) => ({
    id: `dentist-${i + 1}`, name: { th: `ทพ.สมมุติ คนที่${i + 1}`, en: null }, licence_no: `ท.9000${i + 1}`, qualification: null, photo: null, approved: { th: false, en: false },
  }))));
  return dir;
}
// edits: { "clinic.json": (data) => { change it } }
function run(edits = {}, opts = {}) {
  const contentDir = tmp('content'), outDir = join(tmp('out'), 'dist');
  cpSync(join(ROOT, 'content'), contentDir, { recursive: true });
  for (const [name, change] of Object.entries(edits)) {
    const data = readJson(join(contentDir, name));
    change(data);
    writeFileSync(join(contentDir, name), JSON.stringify(data));
  }
  const result = build({ mode: 'preview', outDir, contentDir, now: NOW, privateDir: privateDir(), ...opts });
  return { result, html: () => readFileSync(join(outDir, 'index.html'), 'utf8') };
}
let cached;
const home = () => (cached ??= run().html());
const section = (html, id) => new RegExp(`<section id="${id}"[\\s\\S]*?</section>`).exec(html)[0];
const why = (html = home()) => section(html, 'why');
const strip = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<\/?(?:p|h\d|li|ul|div|a)\b[^>]*>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const facts = (html) => [...why(html).matchAll(/<li class="fact[^"]*">([\s\S]*?)<\/li>/g)].map((m) => m[1]);

// ---------- the facts ----------

test('facts: heading and three facts word for word, no tiles, no icons', () => {
  assert.equal(strip(/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(why())[1]), 'ที่เดนเต้มีอะไรบ้าง');
  assert.deepEqual(facts().map(strip), [
    'เปิดช่วงเย็นวันธรรมดา จันทร์–ศุกร์ 17.00–20.00 น. เสาร์–อาทิตย์และวันหยุดเปิด 09.00–17.00 น.',
    'ทันตแพทย์ 7 ท่าน ดูรายชื่อทันตแพทย์',
    'มีมุมให้เด็กเล่น มีสไลเดอร์กับพื้นที่เล่นเล็กๆ อยู่ข้างที่นั่งรอ ตัวอย่าง',   // P2-A2b: the words stand above the photo
  ]);
  assert.equal(why().split('<h3').length - 1, 3);
  assert.equal(why().split('<svg').length - 1, 2, 'the arrow of the button to the dentists (P2-A5) and the torn paper at the end, no icon');
  assert.match(why(), /<svg class="paper-seam"[^>]* aria-hidden="true"/);
  assert.doesNotMatch(why(), /feature-tile|ประกันสังคม/);
  assert.doesNotMatch(home(), /ทำไมต้อง|ยกมือขอพักได้/);
});

test('facts: the hours come from clinic.json, and the words around them match its day labels', () => {
  const html = run({ 'clinic.json': (c) => { c.hours[0].close = '21:30'; c.hours[1].open = '08:15'; } }).html();
  assert.equal(strip(facts(html)[0]), 'เปิดช่วงเย็นวันธรรมดา จันทร์–ศุกร์ 17.00–21.30 น. เสาร์–อาทิตย์และวันหยุดเปิด 08.15–17.00 น.');
  const { hours } = readJson(join(ROOT, 'content/clinic.json'));
  assert.equal(hours.length, 2, 'the sentence names two groups of days');
  assert.equal(hours[0].days.th, 'จันทร์–ศุกร์');
  assert.ok(hours[0].open >= '17:00', '"ช่วงเย็น" is true');
  assert.match(hours[1].days.th, /^เสาร์–อาทิตย์ และวันหยุด/);
});

test('facts: the link to the dentists shows only while that page is built', () => {
  assert.match(facts()[1].replace(/<\/?(?:span|i|svg|path)\b[^>]*>/g, ''), /<a [^>]*href="dentists\/index\.html"[^>]*>ดูรายชื่อทันตแพทย์<\/a>/);
  const without = facts(run({}, { privateDir: null }).html());
  assert.equal(strip(without[1]), 'ทันตแพทย์ 7 ท่าน');
  assert.doesNotMatch(without[1], /<a /);
});

test('the reception photo, the quote and the about link stay', () => {
  assert.match(why(), /why-interior-1024\.webp/);
  assert.match(strip(why()), /ไม่ต้องกล้า แค่มาก่อนก็พอ รู้จักเดนเต้เพิ่ม$/);
});

// ---------- decoration: at most one per section heading ----------

test('headings: no line icon; a marker on Promotions, Services, Reviews; a sticker on First visit and Contact; nothing else', () => {
  const found = Object.fromEntries([...home().matchAll(/<h2 id="([a-z-]+)-title"[^>]*>([\s\S]*?)<\/h2>/g)].map(([, id, h2]) => [id, [
    ...(/section-icon/.test(h2) ? ['icon'] : []),
    ...[...h2.matchAll(/class="heading-mark"/g)].map(() => 'marker'),
    ...[...h2.matchAll(/data-decor="([a-z]+)"/g)].map((m) => m[1]),
    ...((h2.match(/<svg/g) ?? []).length > (h2.match(/data-decor=/g) ?? []).length ? ['other svg'] : []),
  ].join('+')]));
  assert.deepEqual(found, {
    promotions: 'marker', why: '', 'first-visit': 'bubble', services: 'marker', reviews: 'marker', faq: '', contact: 'pin', articles: '',
  });
});

test('paper accents: one heart in the hero, none anywhere else', () => {
  const accents = [...home().matchAll(/<img class="decor-accent ([a-z-]+)"/g)].map((m) => m[1]);
  assert.deepEqual(accents, ['decor-accent--heart-a']);
  assert.match(/<section class="hero"[\s\S]*?<\/section>/.exec(home())[0], /decor-accent--heart-a/);
});

// ---------- the kids corner photo ----------

test('kids photo: whole picture (3:4), alt from about.json, badge while the owner has not signed it off', () => {
  const li = facts()[2];
  const img = /<img [^>]*>/.exec(li)[0];
  assert.match(img, /srcset="assets\/img\/about-kids-480\.webp 480w, assets\/img\/about-kids-669\.webp 669w"/);
  assert.match(img, /width="669" height="892"/);
  assert.ok(img.includes(`alt="${readJson(join(ROOT, 'content/about.json')).kids_alt.th}"`));
  assert.match(li, /--ph-ratio: 3 \/ 4/);
  assert.match(li, /data-real="photo" data-ph="photo-signoff"/);
  assert.match(li, /sample-badge/);
});

// Task 8 (Pao): the photo has its own flag, kids_photo_approved; "approved" is for the text of the about page only.
// Task 11 (Pao): not signed off = a release leaves it out (launch.test.mjs; before: it stopped).
test('kids photo: signed off (kids_photo_approved) = no badge, whatever the about text', () => {
  const signed = run({ 'about.json': (a) => { a.kids_photo_approved = true; } }).html();
  assert.doesNotMatch(facts(signed)[2], /data-ph|sample-badge/);
  const textOnly = run({ 'about.json': (a) => { a.approved.th = true; } }).html();
  assert.match(facts(textOnly)[2], /data-ph="photo-signoff"[\s\S]*sample-badge/);
  assert.equal(readJson(join(ROOT, 'content/about.json')).kids_photo_approved, false, 'the owner has not signed it off');
});

// ---------- P2-A2b: the section's own files ----------

test('own files: home.css stands after the hero (the first view does not wait for it), home.js in the head, deferred, on both homes', () => {
  const html = home();
  assert.match(html, /<section class="hero"[\s\S]*?<\/section>\s*<!--[^>]*-->\s*<div class="tide"[\s\S]*?<\/div>\s*<div class="sea__front">\s*<link rel="stylesheet" href="assets\/css\/home\.css">/);   // P2-A5
  assert.doesNotMatch(/<head>[\s\S]*?<\/head>/.exec(html)[0], /home\.css/);
  assert.match(html, /<script defer src="assets\/js\/home\.js"><\/script>|<script src="assets\/js\/home\.js" defer><\/script>/);
});

test('the wavy photo edge: the still shapes in home.css are the ones home.js draws', () => {
  execFileSync(process.execPath, [join(ROOT, 'for-claude/scripts/make-photo-edge.mjs'), '--check'], { cwd: ROOT, stdio: 'pipe' });
});
