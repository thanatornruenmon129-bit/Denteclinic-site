// Task 4a (P1-A9): the private dentists file, the /dentists/ page, its photos and the footer link. Every name is invented.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { loadContent, validateContent } from '../content.mjs';
import { finishPrivacy, plainPages, releaseAssets } from './release-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-23T05:00:00Z');
const tmp = (label) => mkdtempSync(join(tmpdir(), `dente-4a-${label}-`));
const has = (lines, ...parts) => lines.some((l) => parts.every((p) => l.includes(p)));
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));

const NAMES = ['ทพญ.กานดา สมมุติหนึ่ง', 'ทพ.ขจร สมมุติสอง', 'ทพญ.คะนึง สมมุติสาม', 'ทพ.งามตา สมมุติสี่', 'ทพญ.จารุ สมมุติห้า', 'ทพ.ฉลอง สมมุติหก', 'ทพญ.ชบา สมมุติเจ็ด'];
const people = () => NAMES.map((th, i) => ({
  id: `dentist-${i + 1}`, name: { th, en: null }, licence_no: `ท.9000${i + 1}`, qualification: { th: `ท.บ. สถาบันสมมุติ <${i + 1}>`, en: null },
  photo: `p-${i + 1}`, placeholder: false, approved: { th: false, en: false },
}));

function privateDir(list = people(), { skip = [] } = {}) {
  const dir = tmp('private');
  mkdirSync(join(dir, 'dentists'));
  writeFileSync(join(dir, 'dentists.json'), typeof list === 'string' ? list : JSON.stringify(list));
  for (let n = 1; n <= 7; n++) for (const w of [320, 640]) if (!skip.includes(`p-${n}-${w}`)) writeFileSync(join(dir, 'dentists', `p-${n}-${w}.webp`), `${n}-${w}`);
  return dir;
}
function run(opts = {}) {
  const outDir = join(tmp('out'), 'dist');
  const result = build({ mode: 'preview', outDir, now: NOW, privateDir: privateDir(), ...opts });
  return { result, outDir, read: (p) => readFileSync(join(outDir, p), 'utf8') };
}
let cached;
const preview = () => (cached ??= run());
const main = (html) => /<main id="main">([\s\S]*?)<\/main>/.exec(html)[1];
const page = () => main(preview().read('dentists/index.html'));
const strip = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const cards = (html) => [...html.matchAll(/<li class="dentist-card"[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
const navOf = (html, re) => [...re.exec(html)[1].matchAll(/<a ([^>]*)>([^<]+)<\/a>/g)].map((m) => ({ attrs: m[1], text: m[2] }));
const HEADER = /<nav id="site-nav"[^>]*>([\s\S]*?)<\/nav>/;
const FOOTER = /<nav class="site-footer__nav"[^>]*>([\s\S]*?)<\/nav>/;

// ---------- private data ----------

test('private file: it replaces the skeleton; the page is built', () => {
  const { result } = preview();
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  assert.ok(result.written.includes('dentists/index.html'));
  assert.ok(!has(result.report, 'skeleton'));
});

for (const [label, dir] of [['no folder', () => join(tmp('none'), 'nothing')], ['no option', () => undefined]]) {
  test(`private file missing (${label}): the build works with the skeleton, warns once, and has no page and no link`, () => {
    const { result, outDir, read } = run({ privateDir: dir() });
    assert.equal(result.exitCode, 0, result.report.join('\n'));
    assert.equal(result.report.filter((l) => l.includes('skeleton')).length, 1, result.report.join('\n'));
    assert.ok(!existsSync(join(outDir, 'dentists')) && !existsSync(join(outDir, 'assets/img/dentists')));
    assert.ok(!navOf(read('index.html'), FOOTER).some((l) => l.text === 'ทันตแพทย์'));
  });
}

test('private file: the same validation as content/, and a broken file names its place', () => {
  const bad = people(); bad[2].licence_no = '90003'; bad[3].id = 'dentist-1';
  const a = run({ privateDir: privateDir(bad) }).result;
  assert.equal(a.exitCode, 1);
  assert.ok(has(a.report, 'dentists[2]', 'licence_no') && has(a.report, 'duplicate id'), a.report.join('\n'));
  const b = run({ privateDir: privateDir('[\n{ "id": }\n]') }).result;
  assert.equal(b.exitCode, 1);
  assert.ok(has(b.report, 'content-private/dentists.json', 'line 2'), b.report.join('\n'));
});

test('validator: photo is a base name or null; name and qualification have the {th, en} shape', () => {
  const errors = (over) => { const c = loadContent(join(ROOT, 'content')).content; c.dentists = [{ ...people()[0], ...over }]; return validateContent(c).errors; };
  assert.deepEqual(errors({}), []);
  assert.deepEqual(errors({ photo: null, qualification: null }), []);
  for (const over of [{ photo: '../x' }, { photo: 'a/b' }, { photo: 'a.webp' }, { photo: 5 }, { photo: '' }]) assert.ok(has(errors(over), 'dentists[0]', 'photo'), JSON.stringify(over));
  for (const over of [{ name: 'x' }, { name: null }, { name: { th: ['x'], en: null } }]) assert.ok(has(errors(over), 'dentists[0]', 'name'), JSON.stringify(over));
  for (const over of [{ qualification: 'x' }, { qualification: { th: 1, en: null } }]) assert.ok(has(errors(over), 'dentists[0]', 'qualification'), JSON.stringify(over));
});

// ---------- photos ----------

test('photos: both sizes of every shown dentist are copied unchanged, and nothing else', () => {
  const { outDir, read } = preview();
  assert.equal(readdirSync(join(outDir, 'assets/img/dentists')).length, 14);
  assert.equal(read('assets/img/dentists/p-3-640.webp'), '3-640');
});

test('photos: a missing file stops the build and is named; the old output stays', () => {
  const { result, outDir } = run({ privateDir: privateDir(people(), { skip: ['p-4-640'] }) });
  assert.equal(result.exitCode, 1);
  assert.ok(has(result.report, 'p-4-640.webp', 'not found'), result.report.join('\n'));
  assert.ok(!existsSync(outDir));
});

test('photos: a dentist with no photo set gets the drawn silhouette, not a broken image', () => {
  const list = people(); list[1].photo = null;
  const { result, outDir, read } = run({ privateDir: privateDir(list) });
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  const card = cards(main(read('dentists/index.html')))[1];
  assert.doesNotMatch(card, /<img/);
  assert.match(card, /<svg class="dentist-card__blank"[^>]*aria-hidden="true"/);
  assert.equal(readdirSync(join(outDir, 'assets/img/dentists')).length, 12);
});

// ---------- P2-A2: the stage ----------

const OUTLINE = { white: ['M1 1Z', 'M2 1Z', 'M3 1Z'], orange: ['M4 1Z', 'M5 1Z', 'M6 1Z'] };
function withStage(dir, n, skip = '') {
  for (const [end, text] of [['-cutout.webp', 'c'], ['-face.webp', 'f'], ['-outline.json', JSON.stringify(OUTLINE)]]) if (end !== skip) writeFileSync(join(dir, 'dentists', `p-${n}${end}`), text);
  return dir;
}
const liOf = (html) => [...html.matchAll(/<li class="dentist-card"([^>]*)>/g)].map((m) => m[1]);

test('stage: name parts, strips and licence number stand on the list item; cut-out, face and outline only where they exist', () => {
  const list = people(); list[1].qualification = { th: 'ก.ข. (คงจ) + ฉชซ', en: null }; list[1].qualification_parts = ['ก.ข.', 'คง|จ ฉชซ']; list[2].qualification = null;
  const { result, outDir, read } = run({ privateDir: withStage(privateDir(list), 1) });
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  const li = liOf(read('dentists/index.html'));
  assert.ok(li[0].includes('data-title="ทพญ." data-first="กานดา" data-last="สมมุติหนึ่ง"'), li[0]);
  assert.ok(li[0].includes('data-cutout="../assets/img/dentists/p-1-cutout.webp" data-face="../assets/img/dentists/p-1-face.webp" data-outline="M1 1Z|M2 1Z|M3 1Z;M4 1Z|M5 1Z|M6 1Z"'), li[0]);
  assert.ok(li[1].includes('data-parts="ก.ข.;;คง|จ ฉชซ"') && li[1].includes('data-print="../assets/img/dentists/p-2-640.webp"') && !li[1].includes('data-cutout'), li[1]);
  assert.ok(li[2].includes('data-parts=""'), li[2]);
  assert.match(read('dentists/index.html'), /<link rel="preload" href="\.\.\/assets\/img\/dentists\/p-1-cutout\.webp" as="image"/);
  assert.deepEqual(readdirSync(join(outDir, 'assets/img/dentists')).filter((f) => !/-(320|640)\./.test(f)).sort(), ['p-1-cutout.webp', 'p-1-face.webp']);   // the outline is in the page, not a file
});

test('stage: a cut-out without its outline or small portrait stops the build and is named', () => {
  for (const end of ['-outline.json', '-face.webp']) {
    const { result } = run({ privateDir: withStage(privateDir(), 3, end) });
    assert.equal(result.exitCode, 1);
    assert.ok(has(result.report, `p-3${end}`, 'not found'), result.report.join('\n'));
  }
});

test('validator: qualification_parts holds every word of the qualification, in 1 to 3 texts', () => {
  const errors = (parts) => { const c = loadContent(join(ROOT, 'content')).content; c.dentists = [{ ...people()[0], qualification: { th: 'ก.ข. (คงจ) + ฉชซ', en: null }, qualification_parts: parts }]; return validateContent(c).errors; };
  for (const ok of [null, ['ก.ข. (คงจ) + ฉชซ'], ['ก.ข.', 'คง|จ', 'ฉชซ']]) assert.deepEqual(errors(ok), [], JSON.stringify(ok));
  for (const bad of ['x', [], [''], ['ก.ข.', 'คงจ'], ['คงจ', 'ก.ข.', 'ฉชซ'], ['ก', '.ข.', 'คงจ', 'ฉชซ']]) assert.ok(has(errors(bad), 'dentists[0]', 'qualification_parts'), JSON.stringify(bad));
});

// ---------- the page ----------

test('page: h1 and title from the brief, no lead text, one badge', () => {
  const html = preview().read('dentists/index.html');
  assert.match(main(html), /<h1 class="page-header__title">ทันตแพทย์ของเรา<\/h1>/);
  assert.match(html, /<title>ทันตแพทย์ของเรา \| Dente Clinic นครศรีธรรมราช<\/title>/);
  assert.equal(page().match(/<span class="sample-badge">ตัวอย่าง<\/span>/g).length, 1);
  assert.equal(strip(page().slice(0, page().indexOf('class="dentist-list"')).replace(/<ul $/, '')), 'ทันตแพทย์ของเรา ตัวอย่าง');
});

test('page: 7 cards in file order, each only name, qualification and labelled licence number, exactly as in the data', () => {
  const list = people();
  const esc = (s) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  assert.deepEqual(cards(page()).map(strip), list.map((d) => esc(`${d.name.th} ${d.qualification.th} เลขที่ใบอนุญาต ${d.licence_no}`)));   // label: Task 4b
  assert.deepEqual(cards(page()).map((c) => strip(/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(c)[1])), NAMES);
});

test('page: names and qualifications break only between phrases (each phrase one .nowrap unit), never inside a word that fits', () => {
  const card = cards(page())[0];
  assert.ok(card.includes('<span class="nowrap">ทพญ.กานดา</span> <span class="nowrap">สมมุติหนึ่ง</span>'), card);
  assert.ok(card.includes('<p><span class="nowrap">ท.บ.</span> <span class="nowrap">สถาบันสมมุติ</span> <span class="nowrap">&lt;1&gt;</span></p>'), card);
});

test('page: a "+" stays with the phrase after it, never alone on a line; the text itself is unchanged', () => {
  const list = people(); list[0].qualification.th = 'ก.ข. คงจ + ฉชซ';
  const card = cards(main(run({ privateDir: privateDir(list) }).read('dentists/index.html')))[0];
  assert.ok(card.includes('<p><span class="nowrap">ก.ข.</span> <span class="nowrap">คงจ</span> <span class="nowrap">+ ฉชซ</span></p>'), card);
});

test('page: alt = the name; srcset and size attributes of the two files', () => {
  cards(page()).forEach((c, i) => {
    const img = /<img [^>]*>/.exec(c)[0];
    assert.ok(img.includes(`alt="${NAMES[i]}"`), img);
    assert.ok(img.includes(`src="../assets/img/dentists/p-${i + 1}-320.webp"`), img);
    assert.ok(img.includes(`srcset="../assets/img/dentists/p-${i + 1}-320.webp 320w, ../assets/img/dentists/p-${i + 1}-640.webp 640w"`), img);
    assert.match(img, /width="640" height="853"/);
  });
});

test('page: ends with the LINE button and phone of the service pages (same component, general prefill)', () => {
  const cta = (html) => /<div class="service-cta[^"]*">[\s\S]*?<\/div>/.exec(html)[0].replace(/\s+/g, ' ').replace(/class="service-cta[^"]*"/, '').replace(/href="https:[^"]*"/, '');
  assert.equal(cta(page()), cta(main(preview().read('services/braces/index.html'))));
  assert.ok(page().includes(encodeURIComponent('สวัสดีค่ะ/ครับ ต้องการนัดหมาย')));
  assert.ok(page().indexOf('service-cta') > page().lastIndexOf('dentist-card'));
});

test('page: a dentist without a name or licence number gets no card, with a warning', () => {
  const list = people(); list[0].licence_no = null; list[1].name.th = null;
  const { result, read } = run({ privateDir: privateDir(list) });
  assert.equal(cards(main(read('dentists/index.html'))).length, 5);
  assert.ok(has(result.report, 'dentists (th)', '2 left out', 'licence number'), result.report.join('\n'));
});

// Task 9: the footer of an English page has the link too, marked as a Thai page (before: no link there).
test('footer: the last menu link is "ทันตแพทย์" on every Thai page, "Dentists (Thai)" on English ones; the header has none', () => {
  const { result, read } = preview();
  for (const p of result.written) {
    const foot = navOf(read(p), FOOTER);
    assert.equal(foot.at(-1).text, p.startsWith('en/') ? 'Dentists (Thai)' : 'ทันตแพทย์', p);
    assert.equal(/hreflang="th"/.test(foot.at(-1).attrs), p.startsWith('en/'), p);
    assert.ok(!navOf(read(p), HEADER).some((l) => /dentists/.test(l.attrs)), p);
  }
  assert.match(navOf(read('index.html'), FOOTER).at(-1).attrs, /href="dentists\/index\.html"/);
  assert.match(navOf(read('dentists/index.html'), FOOTER).at(-1).attrs, /aria-current="page"/);
});

// ---------- release ----------

// The real dentists page in a layout without placeholders, so that a release can pass the gate.
function cleanTemplates() {
  const dir = tmp('tpl');
  mkdirSync(join(dir, 'pages'));
  cpSync(join(ROOT, 'templates/partials'), join(dir, 'partials'), { recursive: true });
  cpSync(join(ROOT, 'templates/pages/dentists.html'), join(dir, 'pages/dentists.html'));
  writeFileSync(join(dir, 'layout.html'), '<title>{{page.title}}</title>{{> body}}<nav class="site-footer__nav">{{#each footer_nav}}<a href="{{this.href}}">{{this.label}}</a>{{/each}}</nav>');
  plainPages(dir, ['home', 'promotions', 'contact', 'privacy', '404']);
  return dir;
}
function release(approvedIds) {
  const contentDir = finishPrivacy();
  writeFileSync(join(contentDir, 'clinic.json'), JSON.stringify({ ...readJson(join(contentDir, 'clinic.json')), line_verified: true }));
  const list = people().map((d) => (approvedIds.includes(d.id) ? { ...d, approved: { th: true, en: false } } : d));
  return run({ mode: 'release', contentDir, templatesDir: cleanTemplates(), assetsDir: releaseAssets(), privateDir: withStage(withStage(privateDir(list, { skip: ['p-7-320'] }), 2), 7) });
}

test('release: only approved dentists and their photos; no badge and no marker', () => {
  const { result, outDir, read } = release(['dentist-2', 'dentist-5']);
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  const html = read('dentists/index.html');
  assert.deepEqual(cards(html).map((c) => strip(/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(c)[1])), [NAMES[1], NAMES[4]]);
  assert.doesNotMatch(html, /sample-badge|data-ph|\[PH/);
  assert.deepEqual(readdirSync(join(outDir, 'assets/img/dentists')).sort(), ['p-2-320.webp', 'p-2-640.webp', 'p-2-cutout.webp', 'p-2-face.webp', 'p-5-320.webp', 'p-5-640.webp']);
  for (const n of [NAMES[0], NAMES[6]]) assert.ok(!html.includes(n));
});

test('release: none approved = no page, no photo, no link', () => {
  const { result, outDir, read } = release([]);
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  assert.ok(!existsSync(join(outDir, 'dentists')) && !existsSync(join(outDir, 'assets/img/dentists')));
  assert.doesNotMatch(read('index.html'), /ทันตแพทย์/);
});

// ---------- copy fix from Task 3b ----------

test('general-dentistry: the corrected subtitle and steps (three treatments are no longer consecutive steps)', () => {
  const s = readJson(join(ROOT, 'content/services.json')).find((x) => x.id === 'general-dentistry');
  assert.equal(s.subtitle.th, 'ดูแลฟันพื้นฐาน ตั้งแต่ตรวจฟันไปจนถึงรักษาฟันผุ');
  assert.deepEqual(s.steps.th, ['ตรวจช่องปาก แล้วบอกว่าต้องทำอะไรบ้าง', 'คุยทางเลือกและค่าใช้จ่ายก่อนเริ่ม', 'ทำการรักษาที่ตกลงกัน เช่น ขูดหินปูน อุดฟัน หรือถอนฟัน', 'แนะนำวิธีดูแล และนัดตรวจครั้งต่อไป']);
});
