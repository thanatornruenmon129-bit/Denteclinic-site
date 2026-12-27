// Task P1-A18: a release build with a FIXTURE address and FIXTURE approvals, to see and measure what a real release would hold.
// Nothing here is approved by the clinic: the approvals are set in a temporary copy of content/, never in content/ itself.
// The dentists are the invented ones of build/tests/article-fixtures.mjs; the promotions are invented too.
// Usage: node for-claude/scripts/p1-a18-release.mjs <folder in for-claude/scratch/> [--thai]   (--thai: English not approved)
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../../build/build.mjs';
import { approvedContent, templatesWithoutMarkers } from '../../build/tests/english-fixtures.mjs';
import { REVIEWER, privateWithReviewer } from '../../build/tests/article-fixtures.mjs';
import { FOUR } from '../../build/tests/promo-fixtures.mjs';

const scratch = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'scratch');
const name = process.argv[2];
if (!name || !/^[\w-]+$/.test(name)) throw new Error('usage: p1-a18-release.mjs <folder name> [--thai]');
const ok = { th: true, en: false };
const contentDir = approvedContent({
  english: !process.argv.includes('--thai'),
  more: (edit) => {
    edit('about', (a) => ({ ...a, approved: ok, kids_photo_approved: true }));
    edit('articles', (list) => list.map((a) => ({ ...a, approved: ok, reviewer: REVIEWER.id, reviewed: '2026-12-20' })));
    edit('faq', (f) => ({ ...f, reviewer: REVIEWER.id }));
    edit('promotions', () => FOUR.map((p) => ({ ...p, price: p.price ?? { th: '3,456 บาท', en: null }, approved: ok })));
  },
});
const r = build({ mode: 'release', outDir: join(scratch, name), contentDir, templatesDir: templatesWithoutMarkers(), privateDir: privateWithReviewer({ approved: true }) });
console.log(r.report.join('\n'));
process.exit(r.exitCode);
