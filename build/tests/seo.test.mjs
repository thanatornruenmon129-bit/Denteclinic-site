// Task 10 (P1-A18): titles and descriptions of every page, word for word from the source file, each one used once.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { loadContent, validateContent } from '../content.mjs';
import { privateWithReviewer } from './article-fixtures.mjs';
import { wholeSite } from './search-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-27T05:00:00Z');
const json = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const SEO = json('for-claude/specs/2026-12-27-phase1-task10-seo.json');
const C = loadContent(join(ROOT, 'content')).content;
const once = (fn) => { let v; return () => (v ??= fn()); };
const seed = once(() => {
  const outDir = join(mkdtempSync(join(tmpdir(), 'dente-seo-')), 'dist');
  const result = build({ mode: 'preview', outDir, now: NOW, privateDir: privateWithReviewer() });
  return { result, outDir, read: (p) => readFileSync(join(outDir, p), 'utf8') };
});
const unesc = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, k) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[k]);
const one = (html, re) => { const all = [...html.matchAll(re)]; assert.equal(all.length, 1, String(re)); return unesc(all[0][1]); };
const title = (p) => one(seed().read(p), /<title>([^<]*)<\/title>/g);
const description = (p) => one(seed().read(p), /<meta name="description" content="([^"]*)">/g);
const file = (id) => (id === 'home' ? 'index.html' : `${id}/index.html`);

// Task 11: the number of services in the two "services" texts is {count}, filled in by the build; the words are the same.
test('data: content/seo.json holds the titles, descriptions and share texts of the source file, unchanged', () => {
  const own = json('content/seo.json');
  for (const lang of ['th', 'en']) assert.match(own.descriptions[lang].services, /\{count\}/, lang);
  const filled = JSON.parse(JSON.stringify(own).replaceAll('{count}', '11'));
  assert.deepEqual(filled, { titles: SEO.titles, descriptions: SEO.descriptions, share_alt: SEO.share_alt });
});

test('description of the services page: the number is the number of published services, per language', () => {
  const outDir = join(mkdtempSync(join(tmpdir(), 'dente-seo-count-')), 'dist');
  const result = wholeSite({
    outDir, now: NOW,
    more: (edit) => edit('services', (list) => list.map((s, i) => ({ ...s, approved: { th: i < 4, en: i < 2 } }))),
  });
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  const text = (p) => /<meta name="description" content="([^"]*)">/.exec(readFileSync(join(outDir, p), 'utf8'))[1];
  assert.equal(text('services/index.html'), SEO.descriptions.th.services.replace('11', '4'));
  assert.equal(text('en/services/index.html'), SEO.descriptions.en.services.replace('11', '2'));
});

test('titles: the two home titles from the source; the other pages keep "name | clinic"', () => {
  assert.equal(title('index.html'), SEO.titles.home.th);
  assert.equal(title('en/index.html'), SEO.titles.home.en);
  assert.equal(title('faq/index.html').split(' | ')[1], C.th.meta.site_title);
  assert.equal(title('en/contact/index.html'), `Contact and directions | ${C.en.meta.site_title}`);
});

test('descriptions: every Thai page and every Thai service page has its own', () => {
  for (const [id, text] of Object.entries(SEO.descriptions.th)) assert.equal(description(file(id)), text, id);
  assert.deepEqual(Object.keys(SEO.descriptions.services_th).sort(), C.services.map((s) => s.id).sort());
  for (const [id, text] of Object.entries(SEO.descriptions.services_th)) assert.equal(description(`services/${id}/index.html`), text, id);
});

test('descriptions: an article uses its lead; English pages their own, an English service page its subtitle', () => {
  for (const a of C.articles) assert.equal(description(`articles/${a.id}/index.html`), a.lead.th, a.id);
  assert.equal(description('en/index.html'), C.en.meta.description);
  for (const [id, text] of Object.entries(SEO.descriptions.en)) assert.equal(description(`en/${id}/index.html`), text, id);
  for (const s of C.services) assert.equal(description(`en/services/${s.id}/index.html`), s.subtitle.en, s.id);
});

test('no page without a title or a description, and no two pages with the same one', () => {
  for (const [what, get] of [['title', title], ['description', description]]) {
    const seen = new Map();
    for (const p of seed().result.written) {
      const text = get(p);
      assert.ok(text.trim() !== '' && !/undefined|null|\{/.test(text), `${p}: ${what} "${text}"`);
      assert.ok(!seen.has(text), `${p} and ${seen.get(text)} have the same ${what}: ${text}`);
      seen.set(text, p);
    }
  }
});

test('validator: a title or description that is empty, repeated, or for a service that is not there', () => {
  const errors = (edit) => { const c = loadContent(join(ROOT, 'content')).content; edit(c.seo); return validateContent(c).errors.filter((e) => e.includes('seo.json')); };
  assert.deepEqual(errors(() => {}), []);
  assert.match(errors((s) => { s.descriptions.th.faq = ' '; }).join('\n'), /descriptions\.th\.faq/);
  assert.match(errors((s) => { s.titles.home.th = null; }).join('\n'), /titles\.home\.th/);
  assert.match(errors((s) => { s.descriptions.services_th.braces = s.descriptions.services_th.whitening; }).join('\n'), /braces.*whitening|whitening.*braces/);
  assert.match(errors((s) => { s.descriptions.services_th.veneers = 'x'; }).join('\n'), /veneers/);
  assert.match(errors((s) => { s.share_alt.th = ''; }).join('\n'), /share_alt\.th/);
  for (const lang of ['th', 'en']) assert.match(errors((s) => { s.descriptions[lang].services = 'บริการ 11 อย่าง'; }).join('\n'), new RegExp(`descriptions\\.${lang}\\.services needs \\{count\\}`));
  const c = loadContent(join(ROOT, 'content')).content;
  delete c.seo.descriptions.services_th.braces;
  assert.ok(validateContent(c).warnings.some((w) => w.includes('seo.json') && w.includes('braces')), 'a new service without a description is reported');
});
