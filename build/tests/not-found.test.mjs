// Task 8 (P1-A15): 404.html. A host serves it at any path, so it alone has root-absolute URLs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { rootUrl } from '../urls.mjs';
import { editJson, finishPrivacy, plainPages, releaseAssets } from './release-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-25T05:00:00Z');
const tmp = (label) => mkdtempSync(join(tmpdir(), `dente-8n-${label}-`));

function run(opts = {}) {
  const outDir = join(tmp('out'), 'dist');
  const result = build({ mode: 'preview', outDir, now: NOW, ...opts });
  return { result, outDir, read: (p) => readFileSync(join(outDir, p), 'utf8') };
}
const once = (fn) => { let v; return () => (v ??= fn()); };
const seed = once(() => run());
const main = (html) => /<main id="main">([\s\S]*?)<\/main>/.exec(html)[1].replace(/<!--[\s\S]*?-->/g, '');
const strip = (html) => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<\/(?:p|h\d|li|div|a)>/g, ' ').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
// every URL of a page, srcset entries apart
const urls = (html) => [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/\s(href|src|srcset)="([^"]*)"/g)]
  .flatMap(([, name, v]) => (name === 'srcset' ? v.split(',').map((s) => s.trim().split(/\s+/)[0]) : [v]));

test('rootUrl: root-absolute; pages end in index.html in preview and in / in release; files and anchors as they are', () => {
  assert.equal(rootUrl('/services/', 'preview'), '/services/index.html');
  assert.equal(rootUrl('/services/', 'release'), '/services/');
  assert.equal(rootUrl('/', 'release'), '/');
  assert.equal(rootUrl('/#faq', 'preview'), '/index.html#faq');
  assert.equal(rootUrl('/assets/css/main.css', 'release'), '/assets/css/main.css');
  assert.throws(() => rootUrl('services/', 'preview'), /site path/);
  assert.throws(() => rootUrl('/', 'other'), /mode/);
});

test('404: written to the top of the output, Thai, with its title', () => {
  assert.ok(seed().result.written.includes('404.html'));
  assert.match(seed().read('404.html'), /<html lang="th">[\s\S]*<title>ไม่พบหน้านี้ \| Dente Clinic นครศรีธรรมราช<\/title>/);
  assert.ok(!existsSync(join(seed().outDir, 'en/404.html')) && !existsSync(join(seed().outDir, '404')));
});

test('404: h1 and the one line, word for word; links to the home page, services and contact, LINE and phone', () => {
  const html = main(seed().read('404.html'));
  assert.equal(strip(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)[1]), 'ไม่พบหน้านี้');
  assert.ok(strip(html).startsWith('ไม่พบหน้านี้ ลิงก์อาจเปลี่ยนไป หรือพิมพ์ที่อยู่ไม่ครบ '), strip(html));
  for (const [href, label] of [['/index.html', 'หน้าแรก'], ['/services/index.html', 'บริการของเรา'], ['/contact/index.html', 'ติดต่อเรา']]) {
    assert.match(html, new RegExp(`<a [^>]*href="${href}"[^>]*>${label}</a>`));
  }
  assert.match(html, /href="https:\/\/line\.me\/R\/oaMessage\//);
  assert.match(html, /href="tel:\+66918242256"/);
});

test('404: no relative URL anywhere on the page, and every local target exists', () => {
  const list = urls(seed().read('404.html'));
  assert.ok(list.length > 25);
  assert.deepEqual(list.filter((u) => !/^(?:\/(?!\/)|#main$|https:\/\/|tel:)/.test(u)), []);
  for (const u of list.filter((x) => x.startsWith('/'))) assert.ok(existsSync(join(seed().outDir, u.replace(/#.*/, ''))), u);
});

test('every other page keeps relative URLs only', () => {
  for (const p of seed().result.written.filter((f) => f !== '404.html')) assert.deepEqual(urls(seed().read(p)).filter((u) => u.startsWith('/')), [], p);
});

// Task 10: the preview has noindex on every page; "404 only" is true for a release (search.test.mjs)
test('noindex: 404.html has it', () => {
  assert.match(seed().read('404.html'), /<meta name="robots" content="noindex">/);
});

test('404: nothing in the menus is marked as the current page', () => {
  assert.doesNotMatch(seed().read('404.html'), /aria-current/);
});

// Task 11: a release has at least one service, so the services page is always there (before: tested with none).
test('release: "/"-ending root-absolute links, no placeholder of its own', () => {
  const tpl = tmp('tpl'), contentDir = finishPrivacy();
  mkdirSync(join(tpl, 'pages'));
  cpSync(join(ROOT, 'templates/partials'), join(tpl, 'partials'), { recursive: true });
  writeFileSync(join(tpl, 'layout.html'), '<title>{{page.title}}</title>{{> body}}');
  plainPages(tpl, ['home', 'promotions', 'contact', 'privacy']);
  cpSync(join(ROOT, 'templates/pages/404.html'), join(tpl, 'pages/404.html'));
  editJson(contentDir, 'clinic', (c) => { c.line_verified = true; });
  const site = run({ mode: 'release', contentDir, templatesDir: tpl, assetsDir: releaseAssets() });
  assert.equal(site.result.exitCode, 0, site.result.report.join('\n'));
  const html = site.read('404.html');
  assert.match(html, /href="\/"/);
  assert.match(html, /href="\/contact\/"/);
  assert.match(html, /href="\/services\/"/);
  assert.doesNotMatch(html, /data-ph|sample-badge|\[PH/);
});
