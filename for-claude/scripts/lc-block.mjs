// Builds for-claude/scratch/lc-block.playwright.js: the layout-check preamble + only the Task 7H/7I blocks
// (they are self-contained), for quick RED/GREEN loops. The full layout-check stays the contract.
// Usage: node for-claude/scripts/lc-block.mjs [7I|7J3|7K1|7L|7M|8-0c]   (7I = the Why-edge block to the end; 7J3 = only the 7J-3 footer/tile
//        checks; 7K1 / 7L = that block to the end; both plus the shared hCtx helper)
//   then browser_run_code_unsafe { filename: "for-claude/scratch/lc-block.playwright.js" }
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, 'layout-check.playwright.js'), 'utf8');
const head = src.slice(0, src.indexOf('  const measure ='));
const only = process.argv[2];
const start = src.indexOf(only === '7I' ? '  // ---------- Task 7I' : only === '7J3' ? '  // ---------- Task 7J-3' : only === '7K1' ? '  // ---------- Task 7K-1' : only === '7L' ? '  // ---------- Task 7L' : only === '7M' ? '  // ---------- Task 7M' : only === '8-0c' ? '  // ---------- Task 8-0c' : '  // ---------- Task 7H-1');
const end = src.indexOf('  lines.push(failures ?');
if (start < 0 || end < 0) throw new Error('block markers not found');
const hCtx = ['7I', '7J3', '7K1', '7L', '7M', '8-0c'].includes(only) ? `${src.match(/^  const hCtx = .*$/m)[0]}\n` : '';
const iStyle = only === '7L' ? `${src.match(/^  const I_STYLE = .*$/m)[0]}\n` : '';   // 7L paints with the 7I colours
const out = `${head}  const browser = page.context().browser();\n${hCtx}${iStyle}${src.slice(start)}`;
mkdirSync(join(here, '..', 'scratch'), { recursive: true });
writeFileSync(join(here, '..', 'scratch', 'lc-block.playwright.js'), out);
console.log(`lc-block${only ? ' ' + only : ''}: ${src.slice(start, end).split('\n').length} lines of checks`);
