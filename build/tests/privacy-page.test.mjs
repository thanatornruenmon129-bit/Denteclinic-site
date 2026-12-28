// Task 8 (P1-A15): /privacy/: the text word for word, the four open fields, the release stop, the footer link, and a check on the
// built site that what the text says about the site is still true.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { loadContent, validateContent } from '../content.mjs';
import { OPEN_FIELDS, editJson, finishPrivacy, plainPages, plainWords, releaseAssets } from './release-fixtures.mjs';
import { untrueClaims } from './site-claims.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-25T05:00:00Z');
const tmp = (label) => mkdtempSync(join(tmpdir(), `dente-8p-${label}-`));
const text = (p) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
// Task 10: one sentence of the text is replaced, because the fonts now come from the site itself
const SEO = JSON.parse(text('for-claude/specs/2026-12-27-phase1-task10-seo.json'));
// P2-A2b (Pao): the controller is filled in; the rest stays character for character
const SOURCE_TEXT = text('for-claude/specs/2026-12-25-phase1-task8-privacy.json').replace(SEO.privacy_replace.old, SEO.privacy_replace.new)
  .replace('"controller": null,', '"controller": {\n    "th": "คลินิกทันตกรรมเดนเต้",\n    "en": null\n  },');
const SOURCE = JSON.parse(SOURCE_TEXT);
const has = (lines, ...parts) => lines.some((l) => parts.every((p) => l.includes(p)));

function run(change, opts = {}) {
  const contentDir = tmp('content'), outDir = join(tmp('out'), 'dist');
  cpSync(join(ROOT, 'content'), contentDir, { recursive: true });
  if (change) editJson(contentDir, 'privacy', change);
  const result = build({ mode: 'preview', outDir, now: NOW, contentDir, ...opts });
  return { result, outDir, read: (p) => plainWords(readFileSync(join(outDir, p), 'utf8')) };
}
const once = (fn) => { let v; return () => (v ??= fn()); };
const seed = once(() => run());
const main = (site) => /<main id="main">([\s\S]*?)<\/main>/.exec(site.read('privacy/index.html'))[1].replace(/<!--[\s\S]*?-->/g, '');
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const plain = (html) => unesc(html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const blocks = (html) => [...html.matchAll(/<(h1|h2|p|li)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => plain(m[2]));
const rows = (html) => Object.fromEntries([...html.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g)].map((m) => [plain(m[1]), m[2]]));
const LABELS = { controller: 'ผู้ควบคุมข้อมูลส่วนบุคคล', retention: 'ระยะเวลาเก็บข้อมูล', recipients: 'ผู้ที่ได้รับข้อมูล', effective: 'วันที่มีผล' };

// ---------- the text ----------

test('text: content/privacy.json is the source file with the one replaced sentence and the controller, character for character', () => {
  assert.notEqual(SOURCE_TEXT, text('for-claude/specs/2026-12-25-phase1-task8-privacy.json'));
  assert.equal(text('content/privacy.json'), SOURCE_TEXT);
});

test('text: title, lead, headings, paragraphs and lists reach the page unchanged and in order', () => {
  const want = [SOURCE.title.th, SOURCE.lead.th, ...SOURCE.sections.flatMap((s) => [s.heading.th, ...s.paragraphs.th, ...(s.list?.th ?? [])])];
  assert.deepEqual(blocks(main(seed())).slice(0, want.length), want);
  assert.match(seed().read('privacy/index.html'), /<title>นโยบายความเป็นส่วนตัว \| Dente Clinic นครศรีธรรมราช<\/title>/);
});

test('text: Thai only', () => {
  assert.ok(!existsSync(join(seed().outDir, 'en/privacy')));
});

// ---------- the open fields ----------

// P2-A2b (Pao): the controller is the clinic by its name, no owner's name on the site
test('controller: the clinic, without a badge', () => {
  assert.deepEqual(SOURCE.controller, { th: 'คลินิกทันตกรรมเดนเต้', en: null });
  const cell = rows(main(seed()))[LABELS.controller];
  assert.equal(plain(cell), 'คลินิกทันตกรรมเดนเต้');
  assert.doesNotMatch(cell, /sample-badge|data-ph/);
});

test('open fields: the other three are null in the data and each shows "รอข้อมูลจากคลินิก" with the badge', () => {
  const found = rows(main(seed()));
  for (const [field, label] of Object.entries(LABELS).filter(([f]) => f !== 'controller')) {
    assert.equal(SOURCE[field], null);
    assert.equal(plain(found[label] ?? ''), 'รอข้อมูลจากคลินิก ตัวอย่าง', label);
    assert.match(found[label], /class="sample-badge"/, label);
  }
});

test('open fields: a filled one shows its own text, without a badge', () => {
  const found = rows(main(run((p) => ({ ...p, ...OPEN_FIELDS }))));
  assert.deepEqual(Object.values(LABELS).map((l) => found[l].trim() && plain(found[l])), ['บริษัททดสอบ ไม่มีจริง', 'ระยะเวลาทดสอบ', 'ผู้รับทดสอบ', '2 มกราคม 2642']);
  for (const l of Object.values(LABELS)) assert.doesNotMatch(found[l], /sample-badge/);
});

test('badge at the title while the text is not approved, gone once it is', () => {
  const head = (site) => /<div class="page-header[\s\S]*?<\/h1>[\s\S]*?<\/div>/.exec(main(site))[0];
  assert.match(head(seed()), /sample-badge/);
  assert.doesNotMatch(head(run((p) => ({ ...p, approved: { th: true, en: false } }))), /sample-badge|data-ph/);
});

test('contact rows: phone, LINE, Facebook and address from clinic.json', () => {
  const clinic = JSON.parse(text('content/clinic.json')), html = main(seed());
  for (const s of [`href="${clinic.phone.tel}"`, clinic.phone.display, clinic.line_id, `href="${clinic.facebook_url}"`, clinic.address.th]) assert.ok(html.includes(s), s);
  const tpl = text('templates/pages/privacy.html');
  for (const s of [clinic.phone.display, clinic.line_id, clinic.address.th, clinic.facebook_url]) assert.ok(!tpl.includes(s), `${s} is typed into the template`);
});

// ---------- data ----------

test('validator: texts, the four fields and the approval flag', () => {
  const errors = (edit) => { const c = loadContent(join(ROOT, 'content')).content; edit(c.privacy); return validateContent(c).errors; };
  assert.deepEqual(errors(() => {}), []);
  assert.deepEqual(errors((p) => Object.assign(p, OPEN_FIELDS)), []);
  assert.ok(has(errors((p) => { delete p.approved; }), 'privacy.json', 'approved'));
  assert.ok(has(errors((p) => { p.lead.th = ''; }), 'privacy.json', 'lead'));
  assert.ok(has(errors((p) => { p.sections = []; }), 'privacy.json', 'sections'));
  assert.ok(has(errors((p) => { p.sections[1].list.th = ['']; }), 'privacy.json', 'sections[1].list'));
  assert.ok(has(errors((p) => { p.controller = { th: ' ', en: null }; }), 'privacy.json', 'controller'));
  assert.ok(has(errors((p) => { delete p.retention; }), 'privacy.json', 'retention'));
  assert.ok(has(errors((p) => { p.effective = '1 มกราคม 2570'; }), 'privacy.json', 'effective', 'YYYY-MM-DD'));
});

// ---------- release ----------

// The real privacy page in a layout without other placeholders.
function release(change) {
  const tpl = tmp('tpl'), contentDir = finishPrivacy();
  mkdirSync(join(tpl, 'pages'));
  cpSync(join(ROOT, 'templates/partials'), join(tpl, 'partials'), { recursive: true });
  writeFileSync(join(tpl, 'layout.html'), '<title>{{page.title}}</title>{{> body}}');
  plainPages(tpl, ['home', 'promotions', 'contact', '404']);
  cpSync(join(ROOT, 'templates/pages/privacy.html'), join(tpl, 'pages/privacy.html'));
  editJson(contentDir, 'clinic', (c) => { c.line_verified = true; });
  if (change) editJson(contentDir, 'privacy', change);
  return run(null, { mode: 'release', contentDir, templatesDir: tpl, assetsDir: releaseAssets() });
}

test('release: approved and complete = published, no placeholder', () => {
  const site = release();
  assert.equal(site.result.exitCode, 0, site.result.report.join('\n'));
  assert.doesNotMatch(site.read('privacy/index.html'), /data-ph|sample-badge|\[PH|รอข้อมูล/);
});

test('release: not approved = stops, writes nothing and says so', () => {
  const { result, outDir } = release((p) => ({ ...p, approved: { th: false, en: false } }));
  assert.equal(result.exitCode, 1);
  assert.ok(!existsSync(outDir));
  assert.ok(has(result.report, 'privacy', 'not approved'), result.report.join('\n'));
});

for (const field of Object.keys(LABELS)) {
  test(`release: ${field} missing = stops and names it, and only it`, () => {
    const { result } = release((p) => ({ ...p, [field]: null }));
    assert.equal(result.exitCode, 1);
    const named = result.report.filter((l) => l.includes('content/privacy.json') && l.includes('missing'));
    assert.equal(named.length, 1, named.join('\n'));
    assert.ok(named[0].includes(field));
  });
}

test('release of the seed: names the approval and the three open fields', () => {
  const { report, exitCode } = run(null, { mode: 'release' }).result;
  assert.equal(exitCode, 1);
  assert.ok(has(report, 'privacy', 'not approved'));
  for (const field of Object.keys(LABELS)) assert.equal(has(report, 'content/privacy.json', `"${field}"`, 'missing'), field !== 'controller', field);
});

test('release: a site without the privacy page stops', () => {
  const tpl = tmp('nopage');
  mkdirSync(join(tpl, 'pages'));
  writeFileSync(join(tpl, 'layout.html'), '{{> body}}');
  plainPages(tpl, ['home']);
  const { result } = run(null, { mode: 'release', contentDir: finishPrivacy(), templatesDir: tpl, assetsDir: releaseAssets(), pages: [{ id: 'home', path: '/', template: 'home', title_key: 'home' }] });
  assert.equal(result.exitCode, 1);
  assert.ok(has(result.report, 'privacy', 'no such page'), result.report.join('\n'));
});

// ---------- the footer link ----------

test('footer: the link opens the page from every page, and on English pages it is marked as Thai', () => {
  for (const p of seed().result.written) {
    const link = /<div class="site-footer__bottom">\s*(<a [^>]*>[^<]*<\/a>)/.exec(seed().read(p))[1];
    assert.match(link, p === 'privacy/index.html' ? /href="index\.html"/ : /href="[^"]*privacy\/index\.html"/, p);
    assert.doesNotMatch(link, /data-ph|href="#"/, p);
    if (p.startsWith('en/')) assert.match(link, /href="(?:\.\.\/)+privacy\/index\.html" hreflang="th">Privacy policy \(Thai\)</, p);   // Task 9: English pages stand deeper too
    else assert.match(link, />นโยบายความเป็นส่วนตัว</, p);
  }
});

// ---------- the text stays true ----------

const siteFiles = (dir) => readdirSync(dir, { recursive: true }).filter((f) => /\.(?:html|css|js)$/.test(f)).map((f) => ({ path: f.replace(/\\/g, '/'), text: readFileSync(join(dir, f), 'utf8') }));

test('claims: the built site has no form, no outside script, no tracking, and contacts no other host', () => {
  const files = siteFiles(seed().outDir);
  assert.ok(files.filter((f) => f.path.endsWith('.html')).length >= 20 && files.some((f) => f.path.endsWith('main.js')));
  assert.deepEqual(untrueClaims(files), []);
  // the sentences this test stands for; if they change, change the test with them
  assert.match(SOURCE.sections[0].paragraphs.th[0], /ไม่มีแบบฟอร์ม .*ไม่ใช้คุกกี้เพื่อการโฆษณาหรือวิเคราะห์/);
  assert.equal(SOURCE.sections[0].paragraphs.th[1], SEO.privacy_replace.new);   // names no other company (Task 10; before: Google Fonts)
});

test('claims: each thing that would make the text untrue is found', () => {
  const html = seed().read('index.html'), js = seed().read('assets/js/main.js');
  const page = (s) => untrueClaims([{ path: 'x.html', text: html.replace('</body>', `${s}</body>`) }]);
  assert.deepEqual(page(''), []);
  for (const s of [
    '<form action="/x"></form>', '<input type="email">', '<textarea></textarea>', '<iframe src="https://example.org"></iframe>',
    '<script async src="https://www.googletagmanager.com/gtag/js?id=G-1"></script>', '<script src="//example.org/a.js"></script>',
    "<script>window.dataLayer=[];function gtag(){dataLayer.push(arguments)}</script>", '<img src="https://www.facebook.com/tr?id=1" alt="">',
  ]) assert.equal(page(s).length > 0, true, s);
  for (const s of [
    '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Kanit">', '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    '<link rel="dns-prefetch" href="//example.org">', '<link rel="preload" as="image" imagesrcset="https://example.org/a.webp 1x">',
  ]) assert.ok(has(page(s), 'another host'), s);
  assert.deepEqual(page('<link rel="canonical" href="https://dente.example/"><link rel="alternate" hreflang="en" href="https://dente.example/en/"><script type="application/ld+json">{}</script>'), []);
  assert.equal(untrueClaims([{ path: 'x.css', text: '@font-face{src:url("https://fonts.gstatic.com/s/kanit/a.woff2")}' }]).length, 1);
  for (const s of ['document.cookie = "a=1";', 'navigator.sendBeacon("/x");', 'fetch("/x");', "fbq('track');", 'var s = document.createElement("script");']) {
    assert.equal(untrueClaims([{ path: 'x.js', text: `${js}\n${s}` }]).length > 0, true, s);
  }
  assert.equal(untrueClaims([{ path: 'x.css', text: 'a{background:url(https://example.org/p.gif)}' }]).length, 1);
  // P2-A1: the slider, the library and the late scripts of the braces page are allowed exactly as they are
  assert.deepEqual(page('<input type="range" id="a">'), []);
  for (const s of ['<input type="range" name="a">', '<input type="range" form="f">', '<input>']) assert.equal(page(s).length, 1, s);
  const lib = seed().read('assets/vendor/three.min.js'), piece = seed().read('assets/js/braces.js'), at = (path, text) => untrueClaims([{ path, text }]).length;
  assert.equal(at('assets/vendor/three.min.js', lib), 0);
  assert.ok(at('assets/vendor/three.min.js', `${lib} `) > 0 && at('assets/js/other.js', lib) > 0);
  assert.equal(at('assets/js/braces.js', piece), 0);
  const corner = seed().read('assets/js/about.js');   // P2-A3
  assert.equal(at('assets/js/about.js', corner), 0);
  assert.ok(at('assets/js/about.js', corner.replace("'toon.js'", "'https://example.org/a.js'")) > 0 && at('assets/js/braces.js', corner) > 0);
  assert.ok(at('assets/js/braces.js', piece.replace("'teeth.js'", "'https://example.org/a.js'")) > 0 && at('assets/js/other.js', piece) > 0);
});
