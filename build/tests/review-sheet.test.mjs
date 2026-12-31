// Task 9 (P1-A17): the sheet on which the clinic checks the English: Thai and English side by side, grouped by page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { loadContent } from '../content.mjs';
import { sheetGroups, sheetHtml } from '../review-sheet.mjs';
import { privateWithReviewer } from './article-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const content = () => loadContent(join(ROOT, 'content')).content;
const norm = (s) => s.replace(/⁠/g, '').replace(/\s+/g, ' ').trim();
const ESC = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
const unesc = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, k) => ESC[k]);
const FILE = join(ROOT, 'for-claude/review-sheets/th-en-review.html');

test('groups: every page once, in the order of the site: shared parts, home, services, each service, contact', () => {
  const c = content();
  assert.deepEqual(sheetGroups(c).map((g) => g.path), ['*', '/en/', '/en/services/', ...c.services.map((s) => `/en/services/${s.id}/`), '/en/contact/']);
});

test('rows: each row has its Thai and its English; a missing English is empty, never invented', () => {
  const rows = sheetGroups(content()).flatMap((g) => g.rows);
  assert.ok(rows.length > 150, String(rows.length));
  for (const r of rows) assert.ok(r.th || r.en, JSON.stringify(r));
  assert.ok(rows.some((r) => r.th === 'เด็กผู้หญิงยิ้มกว้าง เท้าคางด้วยสองมือ' && r.en === null));
  assert.ok(rows.some((r) => r.th === 'จันทร์–ศุกร์ 17.00–20.00 น.' && r.en === 'Monday–Friday 5:00 pm–8:00 pm'));
  // Task 11: the number of services is filled in, and no mark of the build is left in a text
  assert.ok(rows.some((r) => r.th?.includes('บริการทันตกรรม 11 อย่าง') && r.en?.includes('The 11 dental services')));
  for (const r of rows) assert.doesNotMatch(`${r.th} ${r.en}`, /\{\w+\}/);
});

test('data: en.json holds no text for the Thai reviews page any more (the English review stands whole, without a link)', () => {
  assert.equal('more' in content().en.reviews, false);
});

test('complete: every text, picture text, label, title and description of the built English pages is in the sheet', () => {
  const outDir = join(mkdtempSync(join(tmpdir(), 'dente-sheet-')), 'dist');
  const { written } = build({ mode: 'preview', outDir, now: new Date('2026-12-27T05:00:00Z'), privateDir: privateWithReviewer() });
  const c = content();
  const groups = sheetGroups(c), shared = groups[0].rows.map((r) => r.en);
  // facts and names that are the same in every language, and the marker of a preview
  const FACTS = [c.clinic.phone.display, c.clinic.line_id, c.clinic.licence.number, 'Dente Clinic', 'LINE', 'LINE Official', 'Facebook', 'Google', 'Your Smile, Our Care', '©', '5/5', 'G', 'G.', 'ตัวอย่าง', 'ไทย', ':'];
  for (const p of written.filter((x) => x.startsWith('en/'))) {
    const html = readFileSync(join(outDir, p), 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '');
    const group = groups.find((g) => g.path === `/${p.replace(/index\.html$/, '')}`);
    // P2-A8: a Thai name marked as Thai stands in for one the sheet asks the clinic for
    const lent = group.rows.filter((r) => r.en === null).map((r) => `aria-label="${r.th}" lang="th"`), own = lent.reduce((h, l) => h.replace(l, ''), html);
    const known = norm([...shared, ...group.rows.map((r) => r.en)].filter(Boolean).join(' | '));
    const found = [...own.matchAll(/>([^<]+)</g)].map((m) => m[1]).concat([...own.matchAll(/\s(?:alt|aria-label|content)="([^"]+)"/g)].map((m) => m[1]).filter((t) => !/width=device|^(?:noindex|website|en_US|summary_large_image)$/.test(t)));   // Task 10: words for machines
    for (const raw of found) {
      let t = norm(unesc(raw));
      if (!t || /^\d$/.test(t) || FACTS.includes(t)) continue;
      for (const f of [c.clinic.phone.display, c.clinic.line_id]) t = t.replace(` ${f}`, '');   // "Call 091 824 2256"
      t = t.replace(/:$/, '');
      assert.ok(known.includes(t), `${p}: "${t}" is not in the sheet`);
    }
  }
});

test('html: a table of Thai, English and an empty column for the clinic, for A4 paper; nothing loaded, no dentist data', () => {
  const c = content(), html = sheetHtml(sheetGroups(c));
  assert.match(html, /<html lang="th">/);
  assert.match(html, /@page\s*\{[^}]*size:\s*A4/);
  assert.match(html, /<th[^>]*>OK \/ แก้เป็น<\/th>/);
  const rows = [...html.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => m[1]).filter((r) => r.includes('<td'));
  assert.equal(rows.length, sheetGroups(c).flatMap((g) => g.rows).length);
  for (const r of rows) assert.match(r, /<td class="answer"><\/td>\s*$/);
  assert.doesNotMatch(html, /<(?:script|link|img|iframe)\b|https?:\/\/|#[0-9a-f]{3,6}\b/i);
  assert.ok(!html.includes(c.clinic.licensee));
  assert.doesNotMatch(html, /ทพ\.|ทพญ\.|ท\.\d/);
});

test('the saved sheet is up to date (run: node for-claude/scripts/review-sheet.mjs)', () => {
  assert.equal(readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n'), sheetHtml(sheetGroups(content())));
});
