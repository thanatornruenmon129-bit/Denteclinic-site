// Builds for-claude/scratch/lc-block.playwright.js: the layout-check preamble + only the Task 7H/7I blocks
// (they are self-contained), for quick RED/GREEN loops. The full layout-check stays the contract.
// Usage: node for-claude/scripts/lc-block.mjs   then browser_run_code_unsafe { filename: "for-claude/scratch/lc-block.playwright.js" }
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, 'layout-check.playwright.js'), 'utf8');
const head = src.slice(0, src.indexOf('  const measure ='));
const start = src.indexOf('  // ---------- Task 7H-1');
const end = src.indexOf('  lines.push(failures ?');
if (start < 0 || end < 0) throw new Error('7H block markers not found');
const out = `${head}  const browser = page.context().browser();\n${src.slice(start)}`;
mkdirSync(join(here, '..', 'scratch'), { recursive: true });
writeFileSync(join(here, '..', 'scratch', 'lc-block.playwright.js'), out);
console.log(`lc-block: ${src.slice(start, end).split('\n').length} lines of 7H/7I checks`);
