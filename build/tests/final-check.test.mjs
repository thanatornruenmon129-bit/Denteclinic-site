// Task 11 (P1-A19), section E: what the final check of the finished pages found wrong, so that it stays fixed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { KEEP_WORDS, keepWords } from '../units.mjs';
import { privateWithReviewer } from './article-fixtures.mjs';
import { editJson, finishPrivacy, releaseAssets } from './release-fixtures.mjs';
import { wholeSite } from './search-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-28T05:00:00Z');
const once = (fn) => { let v; return () => (v ??= fn()); };
const site = (make) => {
  const outDir = join(mkdtempSync(join(tmpdir(), 'dente-final-')), 'dist'), result = make(outDir);
  return { result, html: Object.fromEntries(result.written.filter((p) => p.endsWith('.html')).map((p) => [p, readFileSync(join(outDir, p), 'utf8')])) };
};
const release = once(() => site((outDir) => wholeSite({ outDir, now: NOW })));
const preview = once(() => site((outDir) => build({ mode: 'preview', outDir, now: NOW, privateDir: privateWithReviewer() })));

// ---------- Thai words that the browser cuts in two at the end of a line ----------

test('keepWords: wraps the listed words in the text, once each, and changes no letter', () => {
  assert.equal(keepWords('<p>กรอกระดูกเล็กน้อย</p>'), '<p>กรอ<span class="nobreak">กระดูก</span>เล็กน้อย</p>');
  assert.equal(keepWords('<p>ยาสีฟันผสมฟลูออไรด์ <b>ฟลูออไรด์</b></p>'), '<p>ยาสีฟันผสม<span class="nobreak">ฟลูออไรด์</span> <b><span class="nobreak">ฟลูออไรด์</span></b></p>');
});

test('keepWords: the province in the address stays whole (Firefox cuts it: นครศรี|ธรรมราช)', () => {
  assert.match(release().html['contact/index.html'], /<span class="nobreak">นครศรีธรรมราช<\/span>/);
});

test('keepWords: a piece that is already whole is not wrapped again', () => {
  assert.equal(keepWords('คลินิก<span class="nobreak">ทันตกรรม</span>'), 'คลินิก<span class="nobreak">ทันตกรรม</span>');
});

test('keepWords: a page title may break a word: at 200 % text on a small phone "ทันตกรรม" alone is wider than the screen', () => {
  const h1 = '<h1 class="page-header__title"><span class="nowrap">ทันตกรรมทั่วไป</span></h1>';
  assert.equal(keepWords(h1), h1);
});

test('keepWords: never touches tags, comments, scripts, drawings, links, buttons or the head', () => {
  const head = '<head><title>ทันตกรรม</title><script type="application/ld+json">{"name":"ทันตกรรม"}</script></head>';
  for (const s of [head, '<img alt="ทันตกรรม">', '<!-- ทันตกรรม > ทันตกรรม -->', '<script>"ทันตกรรม"</script>', '<svg><title>ทันตกรรม</title></svg>', '<a aria-label="ทันตกรรม" href="#x">x</a>',
    '<a class="btn" href="#x">หมวดทันตกรรมจัดฟัน</a>', '<button type="button">ทันตกรรม</button>']) assert.equal(keepWords(s), s);
});

test('every page: a listed word in the text always stands in one unbroken piece', () => {
  for (const [path, html] of Object.entries(release().html)) {
    const text = html.slice(html.indexOf('<body')).replace(/<!--[\s\S]*?-->|<(script|svg|a|button|h1)\b[\s\S]*?<\/\1>/g, '').replace(/<span class="nobreak">[^<]*<\/span>/g, '').replace(/<[^>]+>/g, '\n');
    for (const word of KEEP_WORDS) assert.ok(!text.includes(word), `${path}: ${word}`);
  }
});

// ---------- our own notes ----------

test('a release publishes none of our notes (HTML comments); a preview keeps them', () => {
  assert.equal(release().result.exitCode, 0, release().result.report.join('\n'));
  for (const [path, html] of Object.entries(release().html)) {
    assert.ok(!html.includes('<!--'), path);
    assert.ok(!/\n[ \t]*\n[ \t]*\n[ \t]*\n/.test(html), `${path}: no holes left behind`);
  }
  assert.ok(preview().html['index.html'].includes('<!--'));
});

test('the gate still reads the notes: a [PH in a comment stops a release', () => {
  const contentDir = finishPrivacy();
  editJson(contentDir, 'services', (list) => list.map((s) => ({ ...s, approved: { th: true, en: false } })));
  const templates = mkdtempSync(join(tmpdir(), 'dente-final-t-'));
  cpSync(join(ROOT, 'templates'), templates, { recursive: true });
  const file = join(templates, 'pages/contact.html');
  writeFileSync(file, `${readFileSync(file, 'utf8')}<!-- [PH - test] -->\n`);
  const r = build({ mode: 'release', outDir: join(mkdtempSync(join(tmpdir(), 'dente-final-o-')), 'dist'), contentDir, templatesDir: templates, assetsDir: releaseAssets(), privateDir: privateWithReviewer(), now: NOW });
  assert.equal(r.exitCode, 1);
  assert.match(r.report.join('\n'), /contact\/index\.html: placeholder marker "\[PH"/);
});

// ---------- small things ----------

test('a pill whose text has an English part holds it in one piece: the gap of the button must not open between the words', () => {
  for (const [path, html] of Object.entries(release().html)) for (const [pill] of html.matchAll(/<a class="btn btn-pill-link"[^>]*>[\s\S]*?<\/a>/g)) {
    const inside = pill.replace(/^<a[^>]*>|<\/a>$/g, '');
    if (inside.includes('<')) assert.match(inside, /^(?:<svg[\s\S]*?<\/svg>)?<span>[\s\S]*<\/span>$/, path);
  }
});

test('the links of the footer are as wide as a finger too (44px): "ไทย" on the English pages was 24px', () => {
  const css = readFileSync(join(ROOT, 'assets/css/components.css'), 'utf8');
  assert.match(/\.site-footer a \{([^}]*)\}/.exec(css)[1], /min-inline-size: var\(--target-min\)/);
});
