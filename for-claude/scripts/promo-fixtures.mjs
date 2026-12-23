// Task P1-A11: builds the fixture sites of the promotions checks into for-claude/scratch/promo-<n>/ (gitignored):
//   promo-0 (none), promo-1 (one, complete), promo-4 (four), promo-1b (the last of the four alone),
//   promo-2 (P1-A12: the featured one outlives the other).
// The data is the invented test data of build/tests/promo-fixtures.mjs, never site data. Everything else is the real content.
// Layout check: block 9H reads all of them from /for-claude/scratch/ beside dist/. The older home blocks check a carousel of
// four cards, so run those with the four-promotion site at the root: node for-claude/scripts/serve.mjs 8123 for-claude/scratch/promo-4
// Usage: node for-claude/scripts/promo-fixtures.mjs
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../../build/build.mjs';
import { FOUR, contentWithPromos } from '../../build/tests/promo-fixtures.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
for (const [name, list] of [['promo-0', []], ['promo-1', FOUR.slice(0, 1)], ['promo-1b', FOUR.slice(3)], ['promo-2', [{ ...FOUR[0], end: '2099-12-31' }, FOUR[1]]], ['promo-4', FOUR]]) {
  const r = build({ mode: 'preview', outDir: join(root, 'for-claude', 'scratch', name), contentDir: contentWithPromos(list), privateDir: join(root, 'content-private') });
  if (r.exitCode) { console.error(r.report.join('\n')); process.exit(1); }
  console.log(`${name}: ${r.report.at(-1)}`);
}
