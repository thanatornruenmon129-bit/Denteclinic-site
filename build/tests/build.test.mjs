import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { pages as registeredPages } from '../pages.mjs';
import { phoneHtml, timeRangeHtml, timeRangeText, daysHtml, daysShortHtml } from '../units.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TEMPLATES = join(ROOT, 'templates');
const NOW = new Date('2026-12-14T05:00:00Z');

const tmp = (label) => mkdtempSync(join(tmpdir(), `dente-${label}-`));
const read = (dir, path) => readFileSync(join(dir, path), 'utf8');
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
  writeFileSync(join(dir, 'pages', 'home.html'), '<main><h1>{{page.title}}</h1></main>\n');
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
  assert.equal(timeRangeHtml('17:00', '20:00', 'en'), '<span class="nobreak">17:00–20:00</span>');
  assert.throws(() => timeRangeHtml('9', '17:00', 'th'), /HH:MM/);
});

// Task 2a: the Phase 0 day labels, character for character (contact table and hero).
const WEEKDAY = { days: [['จันทร์–ศุกร์']], short: [['จ.–ศ.']] };
const WEEKEND = { days: [['เสาร์–อาทิตย์'], ['และ', 'วันหยุด', 'นักขัตฤกษ์']], short: [['ส.–อา.'], ['และ', 'วันหยุด', 'นักขัตฤกษ์']] };

test('timeRangeText is the plain Thai time range of the contact table', () => {
  assert.equal(timeRangeText('17:00', '20:00', 'th'), '17.00–20.00 น.');
  assert.equal(timeRangeText('09:00', '17:00', 'en'), '09:00–17:00');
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
  assert.equal(read(outDir, 'assets/js/main.js'), read(ROOT, 'assets/js/main.js'));
});

test('the phone is emitted inside the Phase 0 nowrap unit (amendment 19)', () => {
  const html = read(seedPreview().outDir, 'index.html');
  assert.ok(html.includes('<a class="nowrap" href="tel:+66918242256">091 824 2256</a>'));
  assert.ok(html.includes('<span class="nowrap">80103008462</span>'));
});

const navText = (html, re) => [...re.exec(html)[1].matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map((m) => m[1]);
const HEADER_NAV = /<nav id="site-nav"[^>]*>([\s\S]*?)<\/nav>/;
const FOOTER_NAV = /<nav class="site-footer__nav"[^>]*>([\s\S]*?)<\/nav>/;

// Task 2a, nav omission rule: no #faq section yet, so its menu item would be a dead link.
test('nav omission: an item whose anchor is not on the page is left out, with a warning naming key and anchor', () => {
  const { outDir, result } = seedPreview();
  const html = read(outDir, 'index.html');
  assert.deepEqual(navText(html, HEADER_NAV), [
    'หน้าแรก', 'โปรโมชัน', 'เกี่ยวกับเรา', 'บริการของเรา', 'รีวิวจากผู้ใช้บริการ', 'บทความ', 'ติดต่อเรา',
  ]);
  assert.deepEqual(navText(html, FOOTER_NAV), [
    'หน้าแรก', 'เกี่ยวกับเรา', 'บริการของเรา', 'โปรโมชัน', 'บทความ', 'รีวิวจากผู้ใช้บริการ', 'ติดต่อเรา',
  ]);
  assert.doesNotMatch(html, /href="#faq"/);
  assert.ok(has(result.report, 'nav (th)', '"faq"', '#faq', 'left out'), result.report.join('\n'));
  assert.ok(!has(result.report, 'nav (th)', '"promotions"'), result.report.join('\n'));
});

test('nav omission: the item comes back once a section with that id exists (FAQ after reviews in the footer)', () => {
  const tpl = tmp('faqtpl');
  cpSync(TEMPLATES, tpl, { recursive: true });
  const home = join(tpl, 'pages', 'home.html');
  writeFileSync(home, `${readFileSync(home, 'utf8')}<section id="faq"></section>\n`);
  const outDir = join(tmp('faq'), 'dist');
  const r = build({ mode: 'preview', outDir, now: NOW, templatesDir: tpl });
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

// ---------- Task 2a: the Thai home body is the Phase 0 <main>; the English home keeps the stub ----------

test('per-language body: the Thai home has the full body, the English home keeps the stub (h1 only) and its home item', () => {
  const { outDir } = seedPreview();
  const th = read(outDir, 'index.html');
  const en = read(outDir, 'en/index.html');
  assert.match(th, /<section class="hero" aria-labelledby="hero-title">/);
  const enMain = /<main id="main">([\s\S]*?)<\/main>/.exec(en)[1];
  assert.match(enMain, /^\s*<div class="container">\s*<h1>[^<]+<\/h1>\s*<\/div>\s*$/);
  assert.equal(navText(en, HEADER_NAV).length, 1, 'English stub has no sections, so only the home item stays');
});

test('hours: the hero and the contact table print the Phase 0 markup, character for character', () => {
  const html = read(seedPreview().outDir, 'index.html');
  assert.ok(html.includes('<p class="hero__hours"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span><span class="hero__hours-line">จ.–ศ. <span class="nobreak">17.00–20.00 น.</span></span><span class="hero__hours-line">ส.–อา. และ<span class="nobreak">วันหยุด</span><span class="nobreak">นักขัตฤกษ์</span> <span class="nobreak">09.00–17.00 น.</span></span></span></p>'));
  assert.ok(html.includes('<tr><th scope="row" role="rowheader"><span class="nowrap">จันทร์–ศุกร์</span></th><td role="cell">17.00–20.00 น.</td></tr>'));
  assert.ok(html.includes('<tr><th scope="row" role="rowheader"><span class="nowrap">เสาร์–อาทิตย์</span> <span class="nowrap">และ<span class="nobreak">วันหยุด</span><span class="nobreak">นักขัตฤกษ์</span></span></th><td role="cell">09.00–17.00 น.</td></tr>'));
});

test('the Thai home <main> equals the Phase 0 index.html <main> (whitespace collapsed)', () => {
  const main = (html) => /<main id="main">[\s\S]*?<\/main>/.exec(html)[0].replace(/\s+/g, ' ');
  assert.equal(main(read(seedPreview().outDir, 'index.html')), main(read(ROOT, 'index.html')));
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
  const pages = [...registeredPages, { id: 'about', path: '/about/', template: 'home', title_key: 'about' }];
  const r = build({ mode: 'preview', outDir, now: NOW, pages });
  assert.equal(r.exitCode, 0, r.report.join('\n'));
  assert.ok(has(r.report, 'address.en'), r.report.join('\n'));
  assert.ok(existsSync(join(outDir, 'about', 'index.html')));
  assert.ok(existsSync(join(outDir, 'en', 'index.html')));
  assert.ok(!existsSync(join(outDir, 'en', 'about')), 'about is not in en_pages');
  assert.deepEqual(readdirSync(join(outDir, 'en')), ['index.html']);
  assert.match(read(outDir, 'about/index.html'), /class="lang-switch"[\s\S]*?href="\.\.\/en\/index\.html"/);
  assert.match(read(outDir, 'index.html'), /class="lang-switch"[\s\S]*?href="en\/index\.html"/);
});

// ---------- release ----------

test('release build of the seed: Thai built, English skipped as not approved, exit code follows the gate', () => {
  const outDir = join(tmp('release'), 'dist');
  const r = build({ mode: 'release', outDir, now: NOW });
  const text = r.report.join('\n');
  assert.ok(has(r.report, 'English not approved'), text);
  assert.ok(has(r.report, 'Thai (th): 1 page built: index.html'), text);
  assert.ok(!has(r.report, 'en/index.html'), text);
  const gateFailed = has(r.report, 'Release gate: FAILED');
  assert.ok(gateFailed || has(r.report, 'Release gate: PASSED'), text);
  assert.equal(r.exitCode, gateFailed ? 1 : 0);
  // `written` lists files actually written: none when the gate fails.
  assert.deepEqual(r.written, gateFailed ? [] : ['index.html']);
  assert.equal(existsSync(outDir), !gateFailed);
  assert.ok(has(r.report, 'To confirm before launch'), text);
  assert.ok(has(r.report, '80103008462'), text);
});

test('release with clean templates passes, has no switcher to an unbuilt English site, and lists unverified facts', () => {
  const outDir = join(tmp('clean'), 'dist');
  const r = build({ mode: 'release', outDir, now: NOW, templatesDir: cleanTemplates() });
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
  const r = build({ mode: 'release', outDir, now: NOW, templatesDir: tpl });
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
    if (skip || cls.includes('lang-switch')) {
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
    const out = region(read(seedPreview().outDir, 'index.html'), re);
    assert.equal(shape(out), shape(ref));
  });
}
