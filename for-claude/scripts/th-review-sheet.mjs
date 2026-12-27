// P1-A19 (Task 11): writes for-claude/review-sheets/th-review.html from content/ (build/th-review.mjs): the questions for the clinic
// and the Thai texts to approve. Run it again after any change of a Thai text: node for-claude/scripts/th-review-sheet.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../../build/content.mjs';
import { QUESTIONS, reviewBlocks, thaiSheetHtml } from '../../build/th-review.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const { content, errors } = loadContent(join(ROOT, 'content'));
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
const dir = join(ROOT, 'for-claude/review-sheets');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'th-review.html'), thaiSheetHtml(content));
console.log(`th-review.html: ${QUESTIONS.length} questions, ${reviewBlocks(content).length} blocks`);
