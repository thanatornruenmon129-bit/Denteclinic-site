// P1-A17 (Task 9): writes for-claude/review-sheets/th-en-review.html from content/ (build/review-sheet.mjs). Run it again after
// any change of a Thai or English text: node for-claude/scripts/review-sheet.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../../build/content.mjs';
import { sheetGroups, sheetHtml } from '../../build/review-sheet.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const { content, errors } = loadContent(join(ROOT, 'content'));
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
const groups = sheetGroups(content), dir = join(ROOT, 'for-claude/review-sheets');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'th-en-review.html'), sheetHtml(groups));
const rows = groups.flatMap((g) => g.rows);
console.log(`th-en-review.html: ${groups.length} groups, ${rows.length} rows, ${rows.filter((r) => r.en === null).length} without English`);
for (const r of rows.filter((x) => x.en === null)) console.log(`  no English: ${r.what}: ${r.th}`);
