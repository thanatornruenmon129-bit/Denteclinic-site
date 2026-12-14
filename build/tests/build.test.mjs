import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { pages as registeredPages } from '../pages.mjs';
import { phoneHtml, timeRangeHtml } from '../units.mjs';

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

test('the header has the 8 nav items with หน้าแรก first; the footer has FAQ right after reviews', () => {
  const html = read(seedPreview().outDir, 'index.html');
  const navText = (re) => [...re.exec(html)[1].matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map((m) => m[1]);
  assert.deepEqual(navText(/<nav id="site-nav"[^>]*>([\s\S]*?)<\/nav>/), [
    'หน้าแรก', 'โปรโมชัน', 'เกี่ยวกับเรา', 'บริการของเรา', 'รีวิวจากผู้ใช้บริการ', 'คำถามที่พบบ่อย', 'บทความ', 'ติดต่อเรา',
  ]);
  assert.deepEqual(navText(/<nav class="site-footer__nav"[^>]*>([\s\S]*?)<\/nav>/), [
    'หน้าแรก', 'เกี่ยวกับเรา', 'บริการของเรา', 'โปรโมชัน', 'บทความ', 'รีวิวจากผู้ใช้บริการ', 'คำถามที่พบบ่อย', 'ติดต่อเรา',
  ]);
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
