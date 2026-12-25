// Task P1-A13: builds the fixture sites of the articles and questions checks into for-claude/scratch/articles-<name>/ (gitignored):
//   articles-0 (no article), articles-2 (two: no home section), articles-3 (three; the first one with an invented reviewer),
//   articles-q0 (no question), articles-bare (no article, no question, no review: the bands around Contact alone).
// The data is the invented test data of build/tests/article-fixtures.mjs, never site data. Everything else is the real content.
//   P1-A16: faq-9 (nine invented questions, one category empty, invented reviewer, no date), faq-dated (the same with a date).
// Layout check: blocks 9J and 9L read them from /for-claude/scratch/ beside dist/.
// Usage: node for-claude/scripts/article-fixtures.mjs
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../../build/build.mjs';
import { THREE, contentWithArticles, privateWithReviewer } from '../../build/tests/article-fixtures.mjs';
import { NINE, faqFile } from '../../build/tests/faq-fixtures.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const privateDir = privateWithReviewer();
for (const [name, lists] of [
  ['articles-0', { articles: [] }], ['articles-2', { articles: THREE.slice(0, 2) }], ['articles-3', { articles: THREE }],
  ['articles-q0', { faq: faqFile([]) }], ['articles-bare', { articles: [], faq: faqFile([]), reviews: [] }],
  ['faq-9', { faq: faqFile(NINE) }], ['faq-dated', { faq: faqFile(NINE, { reviewed: '2026-12-20' }) }],
]) {
  const r = build({ mode: 'preview', outDir: join(root, 'for-claude', 'scratch', name), contentDir: contentWithArticles(lists), privateDir });
  if (r.exitCode) { console.error(r.report.join('\n')); process.exit(1); }
  console.log(`${name}: ${r.report.at(-1)}`);
}
