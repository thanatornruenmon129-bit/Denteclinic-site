// Task P1-A12: builds the fixture sites of the reviews checks into for-claude/scratch/reviews-<n>/ (gitignored):
//   reviews-0 (none), reviews-1, reviews-2, reviews-6, reviews-fit / -fit2 (three / two home texts of exactly 50 characters,
//   which are never cut; since P1-A13 every home card has "ดูในหน้ารีวิว").
// The data is the invented test data of build/tests/review-fixtures.mjs, never site data. Everything else is the real content.
// Layout check: block 9I reads them from /for-claude/scratch/ beside dist/.
// Usage: node for-claude/scripts/review-fixtures.mjs
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../../build/build.mjs';
import { visibleLength } from '../../build/content.mjs';
import { SIX, review, contentWithReviews } from '../../build/tests/review-fixtures.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const long = 'ข้อความทดสอบความยาว คลินิกทดสอบระบบแสดงผล ตัวอักษรกว้างณฌญฒ ทดสอบทดสอบทดสอบ';
let text = '';
for (const ch of long) { if (visibleLength(text + ch) > 50) break; text += ch; }
if (visibleLength(text) !== 50) throw new Error(`the fit text has ${visibleLength(text)} characters`);
const fit = [1, 2, 3].map((n) => review({ id: `fit-${n}`, initial: 'ฟ', home: n, text }));
for (const [name, list] of [['reviews-0', []], ['reviews-1', SIX.slice(0, 1)], ['reviews-2', SIX.slice(0, 2)], ['reviews-6', SIX], ['reviews-fit', fit], ['reviews-fit2', fit.slice(0, 2)]]) {
  const r = build({ mode: 'preview', outDir: join(root, 'for-claude', 'scratch', name), contentDir: contentWithReviews(list), privateDir: join(root, 'content-private') });
  if (r.exitCode) { console.error(r.report.join('\n')); process.exit(1); }
  console.log(`${name}: ${r.report.at(-1)}`);
}
