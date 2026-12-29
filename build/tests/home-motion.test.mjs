// P2-A5: the home page comes alive. What stands in the built page and in the sources; how it moves is looked at in a browser
// (for-claude/scripts/p2-a5-*.playwright.js). Dentists are invented.
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-29T05:00:00Z');
const tmp = (label) => mkdtempSync(join(tmpdir(), `dente-a5-${label}-`));
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const source = (p) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
// edits: { "clinic.json": (data) => { change it } }
function run(edits = {}) {
  const contentDir = tmp('content'), outDir = join(tmp('out'), 'dist'), privateDir = tmp('private');
  writeFileSync(join(privateDir, 'dentists.json'), JSON.stringify(Array.from({ length: 7 }, (_, i) => ({
    id: `dentist-${i + 1}`, name: { th: `ทพ.สมมุติ คนที่${i + 1}`, en: null }, licence_no: `ท.9000${i + 1}`, qualification: null, photo: null, approved: { th: false, en: false },
  }))));
  cpSync(join(ROOT, 'content'), contentDir, { recursive: true });
  for (const [name, change] of Object.entries(edits)) {
    const data = json(join(contentDir, name));
    change(data);
    writeFileSync(join(contentDir, name), JSON.stringify(data));
  }
  const result = build({ mode: 'preview', outDir, contentDir, now: NOW, privateDir });
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  return (p = 'index.html') => readFileSync(join(outDir, p), 'utf8');
}
let cached;
const seed = (p) => (cached ??= run())(p);

// ---------- the water at the lower edge of the hero ----------

test('water: between the hero and what follows, hidden from a screen reader, on both homes', () => {
  for (const p of ['index.html', 'en/index.html']) {
    assert.match(seed(p), /<main id="main">\s*<section class="hero"[\s\S]*?<\/section>(?:\s|<!--[\s\S]*?-->)*<div class="tide" aria-hidden="true"><svg [^>]*focusable="false">(?:<path class="tide__(?:back|middle|front)" d="[^"]+"\/>){3}<\/svg><\/div>\s*<link rel="stylesheet" [^>]*>(?:\s|<!--[\s\S]*?-->)*<section id="(?:promotions|why)"/, p);
  }
});

test('water: the still picture is the first moment of the moving one', () => {
  execFileSync(process.execPath, [join(ROOT, 'for-claude/scripts/make-tide.mjs'), '--check'], { cwd: ROOT, stdio: 'pipe' });
});

test('water: without a promotion it stands before the next section and takes its colour', () => {
  const html = run({ 'promotions.json': (list) => { list.length = 0; } })();
  assert.doesNotMatch(html, /id="promotions"/);
  assert.match(html, /<div class="tide"[\s\S]*?<\/svg><\/div>\s*<link [^>]*>(?:\s|<!--[\s\S]*?-->)*<section id="why"/);
  assert.match(source('assets/css/components.css'), /main:not\(:has\(> \.promotions\)\) > \.tide \{ --tide-front: var\(--color-surface-apricot\); \}/);
});

// ---------- the social security ticket and the two buttons ----------

const TH = json(join(ROOT, 'content/th.json')).home.hero, EN = json(join(ROOT, 'content/en.json')).home.hero;
const card = (p) => /<div class="sso-card">[\s\S]*?<\/p>\s*<\/div>\s*<\/div>/.exec(seed(p))[0];

test('ticket: the five treatments of confirmed-facts.md, each with its tick, and the line under them', () => {
  assert.deepEqual(TH.sso_items, ['ขูดหินปูน', 'อุดฟัน', 'ถอนฟัน', 'ผ่าฟันคุด', 'ฟันปลอม']);
  assert.deepEqual([...card('index.html').matchAll(/<li style="--i: (\d)"><svg [\s\S]*?<\/svg>([^<]+)<\/li>/g)].map((m) => [Number(m[1]), m[2]]), TH.sso_items.map((t, i) => [i, t]));
  assert.ok(card('index.html').includes(`<p class="sso-card__note">${TH.lead}</p>`));
});

test('ticket: the English page keeps its one sentence and gets no list; no Thai text but the badge', () => {
  assert.deepEqual(EN.sso_items, []);
  assert.ok(card('en/index.html').includes(`<p class="sso-card__note">${EN.lead}</p>`));
  assert.doesNotMatch(card('en/index.html').replace(/<span class="sample-badge"[\s\S]*?<\/span>/g, ''), /<li|[\u0E00-\u0E7F]/);
});

test('ticket: the official logo stands upright: only the paper behind it is turned, and no filter or stretch touches it', () => {
  const css = source('assets/css/components.css').replace(/\/\*[\s\S]*?\*\//g, ''), rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => /\.sso-card(?:__(?:stub|mark|logo))?\s*$/.test(m[1].trim()));
  assert.ok(rules.length >= 4);
  for (const [, name, body] of rules) assert.doesNotMatch(body, /(?:^|[\s;])(?:transform|rotate|scale|clip-path|mix-blend-mode|opacity|object-fit)\s*:/, name.trim());
});

test('buttons: the booking button keeps its link and text and carries the clinic\'s own bubble; seven drawings can look out', () => {
  for (const p of ['index.html', 'en/index.html']) {
    const a = /<a class="btn btn-primary btn-go" href="https:\/\/line\.me\/[^"]+"[\s\S]*?<\/a>/.exec(seed(p))[0];
    assert.match(a, /<span class="btn-go__icon" aria-hidden="true"><svg class="icon"[\s\S]*?<svg class="btn-go__chat"/, p);
    assert.match(seed(p), /<span class="peek"><a class="btn btn-secondary" href="#services">/, p);
    assert.equal(seed(p).match(/<svg class="service-item__icon"/g).length, 7, p);
  }
});

// ---------- promotions ----------

test('promotions: the shapes are decoration, and one card stands in the page however many there are', () => {
  const html = seed('index.html');
  assert.match(html, /<section id="promotions"[^>]*>\s*(?:<!--[^>]*-->\s*)?<div class="promotions__shapes" aria-hidden="true">/);
  assert.equal(html.match(/<span class="promo-card__shapes" aria-hidden="true"><\/span>/g).length, html.match(/<article class="promo-card/g).length);
});

// ---------- the page scrolls like any other ----------
test('no section of the home stays in place or is covered while scrolling, and "why" stands there finished (Pao, 2026-12-29)', () => {
  const js = source('assets/js/home.js'), css = source('assets/css/home.css').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(css, /position:\s*(?:sticky|fixed)|is-live|is-waiting|is-coming|@keyframes (?:slip|print|quote|dentists)/);
  assert.doesNotMatch(js, /webgl|scrollY|scrollTo|'scroll'|is-live|is-waiting/);
  for (const p of ['index.html', 'en/index.html']) assert.doesNotMatch(seed(p), /class="(?:sea|sea__front|rip|rip__under)"/, p);
});

// ---------- the badges ----------
test('the badges are only not drawn: the marks stay in every preview page and the gate still stops on them', async () => {
  const css = readFileSync(new URL('../../assets/css/components.css', import.meta.url), 'utf8');
  assert.match(css, /:root:not\(\[data-badges\]\) \.sample-badge \{ display: none; \}/);
  const { releaseGate } = await import('../gate.mjs');
  const found = releaseGate([{ path: 'x.html', html: '<p data-ph="sample">1<span class="sample-badge">ตัวอย่าง</span></p>' }]);
  assert.equal(found.ok, false);
  for (const mark of ['data-ph', 'sample-badge', 'ตัวอย่าง badge']) assert.ok(found.problems.some((l) => l.includes('"' + mark + '"')), mark);
  assert.match(readFileSync(new URL('../../templates/partials/promo-card.html', import.meta.url), 'utf8'), /class="sample-badge/);
});
