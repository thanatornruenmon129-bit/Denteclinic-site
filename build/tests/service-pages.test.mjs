// Task 3b (P1-A8): full service pages: data shape, section order, omitted sections, the neutral cost line, the one
// preview badge, and what a release publishes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { loadContent, validateContent } from '../content.mjs';
import { plainWords } from './release-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-23T05:00:00Z');
const tmp = (label) => mkdtempSync(join(tmpdir(), `dente-3b-${label}-`));
const has = (lines, ...parts) => lines.some((l) => parts.every((p) => l.includes(p)));
const seed = () => loadContent(join(ROOT, 'content')).content;
const SEED = seed().services;

const NEUTRAL = 'สอบถามค่าใช้จ่ายและเวลาได้ทาง LINE หรือโทร';
const H = {
  suits: 'เหมาะกับใคร', steps: 'ขั้นตอน', feel: 'รู้สึกอย่างไร', hygiene: 'ความสะอาดและการฆ่าเชื้อ',
  aftercare: 'การดูแลหลังทำ', cost: 'ค่าใช้จ่ายและเวลา', faq: 'คำถามที่พบบ่อย',
};
// Task 8b: the last row of the page; it has its own approval and its own tests (faq.test.mjs).
const withoutFaq = (html) => html.replace(/<section class="info-row info-row--faq"[\s\S]*?<\/section>/, '');

// Builds with braces changed by `over` (and other services by `more`: id → fields); returns the result and a page reader.
function buildWith(over = {}, { mode = 'preview', more = {}, clinic = {} } = {}) {
  const contentDir = tmp('content');
  cpSync(join(ROOT, 'content'), contentDir, { recursive: true });
  const edit = (name, fn) => {
    const file = join(contentDir, `${name}.json`);
    writeFileSync(file, JSON.stringify(fn(JSON.parse(readFileSync(file, 'utf8'))), null, 2));
  };
  const changes = { braces: over, ...more };
  edit('services', (list) => list.map((s) => ({ ...s, ...changes[s.id] })));
  edit('clinic', (c) => ({ ...c, ...clinic }));
  const outDir = join(tmp('out'), 'dist');
  const result = build({ mode, outDir, now: NOW, contentDir });
  return { result, outDir, page: (id) => /<main id="main"(?: class="care")?>([\s\S]*?)<\/main>/.exec(plainWords(readFileSync(join(outDir, 'services', id, 'index.html'), 'utf8')))[1] };
}
let cached;
const preview = () => (cached ??= buildWith());

const strip = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const headings = (html) => [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => strip(m[1]));
// The <section> under a heading, without the heading.
const sectionOf = (html, heading) => [...html.matchAll(/<section[\s\S]*?<\/section>/g)].map((m) => m[0]).find((s) => headings(s)[0] === heading);
const listItems = (html, tag) => [...(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`).exec(html)?.[1] ?? '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1]);

// ---------- data ----------

// Task 9: with the English drafts (before: en was null everywhere), lists of the same length; still unapproved in both languages.
test('seed: every service has the drafted copy in both languages; the unknown facts are null; people-only notes stay out', () => {
  for (const s of SEED) {
    for (const f of ['subtitle', 'feel']) {
      for (const lang of ['th', 'en']) assert.ok(typeof s[f]?.[lang] === 'string' && s[f][lang] !== '', `${s.id}.${f}.${lang}`);
    }
    for (const f of ['suits', 'steps', 'aftercare']) {
      assert.ok(Array.isArray(s[f]?.th) && s[f].th.length > 0, `${s.id}.${f}`);
      assert.equal(s[f].en?.length, s[f].th.length, `${s.id}.${f}`);
    }
    for (const f of ['hygiene', 'price', 'packages', 'duration', 'visits', 'summary']) assert.equal(s[f], null, `${s.id}.${f}`);
    assert.ok(!('missing_facts' in s) && !('note' in s), s.id);
    assert.deepEqual(s.approved, { th: false, en: false }, s.id);
  }
  assert.deepEqual(SEED.filter((s) => 'meaning_verified' in s).map((s) => [s.id, s.meaning_verified]), [['flexible-dentures', false]]);
});

const errorsFor = (over) => {
  const c = seed();
  c.services = c.services.map((s) => (s.id === 'crowns' ? { ...s, ...over } : s));
  return validateContent(c).errors;
};

test('validator: null and empty fields are fine', () => {
  for (const f of ['subtitle', 'feel', 'hygiene', 'price', 'duration', 'visits']) {
    for (const ok of [null, undefined, { th: null, en: null }, { th: '', en: null }, { th: 'ก', en: null }]) assert.deepEqual(errorsFor({ [f]: ok }), [], `${f} ${JSON.stringify(ok)}`);
  }
  for (const f of ['suits', 'steps', 'aftercare', 'packages']) {
    for (const ok of [null, undefined, { th: null, en: null }, { th: [], en: null }, { th: ['ก', 'ข'], en: ['a', 'b'] }]) assert.deepEqual(errorsFor({ [f]: ok }), [], `${f} ${JSON.stringify(ok)}`);
  }
});

test('validator: suits, steps and aftercare must be lists of non-empty texts; the error names the service', () => {
  for (const f of ['suits', 'steps', 'aftercare']) {
    for (const bad of ['ก', ['ก'], { th: 'ก', en: null }, { th: ['ก', ''], en: null }, { th: ['  '], en: null }, { th: [1], en: null }, { th: ['ก'], fr: ['x'] }, 7]) {
      assert.ok(has(errorsFor({ [f]: bad }), '(id "crowns")', f), `${f} ${JSON.stringify(bad)}`);
    }
  }
});

test('validator: subtitle and feel must be text; the error names the service', () => {
  for (const f of ['subtitle', 'feel']) {
    for (const bad of ['ก', ['ก'], { th: ['ก'], en: null }, { th: '  ', en: null }, { th: 5, en: null }, false]) {
      assert.ok(has(errorsFor({ [f]: bad }), '(id "crowns")', f), `${f} ${JSON.stringify(bad)}`);
    }
  }
});

test('validator: meaning_verified must be true or false', () => {
  assert.ok(has(errorsFor({ meaning_verified: 'no' }), '(id "crowns")', 'meaning_verified'));
  assert.deepEqual(errorsFor({ meaning_verified: true }), []);
});

// ---------- the page ----------

test('page order: h1, subtitle, LINE and phone, suits, steps, feel, aftercare, cost, questions, disclaimer last', () => {
  const html = preview().page('braces').replace(/<span class="nobreak">([^<]*)<\/span>/g, '$1');   // P2-A9: phrases kept whole on this page
  const s = SEED.find((x) => x.id === 'braces');
  assert.deepEqual(headings(html), [H.suits, H.steps, H.feel, H.aftercare, H.cost, H.faq]);
  const marks = ['<h1', s.subtitle.th, 'class="btn btn-primary"', 'class="service-cta__call"', H.suits, H.steps, H.feel, s.feel.th, H.aftercare, H.cost, NEUTRAL, H.faq, 'class="service-disclaimer"'];
  const at = marks.map((m) => html.indexOf(m));
  assert.ok(at.every((v) => v >= 0), JSON.stringify(at));
  assert.deepEqual(at, [...at].sort((a, b) => a - b));
  assert.doesNotMatch(html.slice(at.at(-1)), /<(?:section|h2|a) /);
});

test('page copy: every service shows its own texts, whole and in order: lists for suits and aftercare, a numbered list for steps', () => {
  for (const s of SEED) {
    const html = preview().page(s.id);
    assert.equal(strip(/<p class="page-header__sub"[^>]*>([\s\S]*?)<\/p>/.exec(html)[1]), s.subtitle.th, s.id);
    assert.deepEqual(listItems(sectionOf(html, H.suits), 'ul').map(strip), s.suits.th, s.id);
    assert.deepEqual(listItems(sectionOf(html, H.aftercare), 'ul').map(strip), s.aftercare.th, s.id);
    // each step: a number for the eye (the <ol> already counts for screen readers), then the text
    const steps = listItems(sectionOf(html, H.steps), 'ol');
    assert.deepEqual(steps.map((li) => /<span class="step__num" aria-hidden="true">(\d+)<\/span>/.exec(li)?.[1]), s.steps.th.map((_, i) => String(i + 1)), s.id);
    assert.deepEqual(steps.map((li) => strip(li.replace(/<span class="step__num"[\s\S]*?<\/span>/, ''))), s.steps.th, s.id);
    assert.ok([...sectionOf(html, H.feel).matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].some((m) => strip(m[1]) === s.feel.th), s.id);
  }
});

test('each section is labelled by its own heading', () => {
  const html = preview().page('braces');
  const ids = [...html.matchAll(/<section [^>]*aria-labelledby="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, 6);
  for (const id of ids) assert.match(html, new RegExp(`<h2 id="${id}"`));
});

test('a null or empty field leaves out its whole section, heading included', () => {
  const blanks = { suits: { th: [], en: null }, steps: null, feel: { th: '', en: null }, aftercare: { th: null, en: null } };
  for (const [f, v] of Object.entries(blanks)) {
    const { result, page } = buildWith({ [f]: v });
    assert.equal(result.exitCode, 0, result.report.join('\n'));
    assert.deepEqual(headings(page('braces')), ['suits', 'steps', 'feel', 'aftercare', 'cost', 'faq'].filter((k) => k !== f).map((k) => H[k]), f);
  }
});

test('a null subtitle leaves out its element; with every text null the page still builds with the cost line only', () => {
  const { result, page } = buildWith({ subtitle: null, suits: null, steps: null, feel: null, aftercare: null });
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  assert.doesNotMatch(page('braces'), /page-header__sub/);
  assert.deepEqual(headings(withoutFaq(page('braces'))), [H.cost]);
});

test('hygiene shows between "feel" and "aftercare" once it has a text', () => {
  const html = buildWith({ hygiene: { th: 'ข้อความทดสอบ', en: null } }).page('braces');
  assert.deepEqual(headings(html), [H.suits, H.steps, H.feel, H.hygiene, H.aftercare, H.cost, H.faq]);
  assert.ok(sectionOf(html, H.hygiene).includes('>ข้อความทดสอบ</p>'));
});

test('cost: one neutral line and never a number while price, packages, duration and visits are null', () => {
  for (const s of SEED) {
    const sec = sectionOf(preview().page(s.id), H.cost);
    assert.equal(strip(sec), `${H.cost} ${NEUTRAL}`, s.id);
    assert.doesNotMatch(strip(sec), /[0-9๐-๙]/, s.id);
  }
});

test('cost: a known fact replaces the neutral line, in the order price, packages, duration, visits', () => {
  const html = buildWith({
    visits: { th: 'ค-ครั้ง', en: null }, duration: { th: 'ค-เวลา', en: null },
    packages: { th: ['ค-ชุดหนึ่ง', 'ค-ชุดสอง'], en: null }, price: { th: 'ค-ราคา', en: null },
  }).page('braces');
  const sec = sectionOf(html, H.cost);
  assert.deepEqual([...sec.matchAll(/<p[^>]*>([^<]*)<\/p>/g)].map((m) => m[1]), ['ค-ราคา', 'ค-ชุดหนึ่ง', 'ค-ชุดสอง', 'ค-เวลา', 'ค-ครั้ง']);
  assert.ok(!html.includes(NEUTRAL));
});

// ---------- preview markers and release ----------

test('preview: exactly one ตัวอย่าง badge on an unapproved service page, and no pending note', () => {
  for (const s of SEED) {
    const html = preview().page(s.id);
    assert.equal(html.match(/<span class="sample-badge">ตัวอย่าง<\/span>/g)?.length, 1, s.id);
    assert.match(html, /data-ph="service-copy"/, s.id);
    assert.doesNotMatch(html, /pending-note|ข้อความรอลูกค้า/, s.id);
  }
});

test('preview: only flexible-dentures carries the [PH] comment about its unconfirmed meaning', () => {
  for (const s of SEED) assert.equal(/<!--\s*\[PH\][^>]*meaning/.test(preview().page(s.id)), s.id === 'flexible-dentures', s.id);
  const ok = buildWith({}, { more: { 'flexible-dentures': { meaning_verified: true } } });
  assert.doesNotMatch(ok.page('flexible-dentures'), /\[PH\]/);
});

const APPROVED = { approved: { th: true, en: false } };

test('release: an approved service page has no marker of its own even with blank optional fields; unapproved ones get no page', () => {
  const { result, outDir } = buildWith({ ...APPROVED, feel: { th: null, en: null } }, { mode: 'release', clinic: { line_verified: true, maps_verified: true } });
  assert.ok(has(result.report, 'services: th 1 of 11', '10 not approved'), result.report.join('\n'));
  assert.ok(has(result.report, 'services/braces/index.html'));
  // The shared header, footer and head still carry data-ph and [PH] markers, so those two are checked on <main> below.
  for (const marker of ['"sample-badge"', '"ตัวอย่าง badge"']) assert.ok(!has(result.report, 'services/braces/index.html: placeholder marker', marker), marker);
  const main = withoutFaq(buildWith(APPROVED, { clinic: { line_verified: true } }).page('braces'));   // in a preview the unapproved questions stay, marked
  assert.doesNotMatch(main, /data-ph|\[PH|sample-badge/);
  assert.deepEqual(headings(main), [H.suits, H.steps, H.feel, H.aftercare, H.cost]);
  for (const s of SEED) if (s.id !== 'braces') assert.ok(!has(result.report, `services/${s.id}/`), s.id);
  assert.ok(!existsSync(outDir), 'the home still has placeholders, so nothing is written');
});

test('release: flexible-dentures approved while its meaning is unconfirmed adds a [PH] marker of its own for the gate', () => {
  const { result } = buildWith(APPROVED, { mode: 'release', more: { 'flexible-dentures': APPROVED }, clinic: { line_verified: true, maps_verified: true } });
  assert.equal(result.exitCode, 1);
  // Task 11: the layout has no [PH] comment of its own any more, so the marker stands on this page alone.
  const count = (id) => { const n = new RegExp(`services/${id}/index\\.html: placeholder marker "\\[PH" found (once|\\d+ times)`).exec(result.report.join('\n'))?.[1] ?? '0'; return n === 'once' ? 1 : parseInt(n, 10); };
  assert.equal(count('braces'), 0);
  assert.equal(count('flexible-dentures'), 1, result.report.join('\n'));
});
