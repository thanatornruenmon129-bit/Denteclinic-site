// Builds for-claude/scratch/lc-block.playwright.js: the layout-check preamble + only the Task 7H/7I blocks
// (they are self-contained), for quick RED/GREEN loops. The full layout-check stays the contract.
// Usage: node for-claude/scripts/lc-block.mjs [7I|7J3|7K1|7L|7M|8-0c|8A-1|8A-4|8A-5|8B-2|8C|8D-Reviews|8D-Promotions|8E|8F-0|8F-Articles|8F-Contact|<from>..<to>]   (7I = the Why-edge block to the end; 7J3 = only the 7J-3 footer/tile
//        checks; 7K1 / 7L = that block to the end; both plus the shared hCtx helper)
//        <from>..<to> (8A-1): from the 'Task <from>:' block up to, not including, the 'Task <to>:' block, plus the shared
//        helpers (measure/assertAll/footerEnd, hCtx); e.g. 7A..7C (7A decoration + 7B main loop), 7F..7H-1, 7M..8-0c
//   then browser_run_code_unsafe { filename: "for-claude/scratch/lc-block.playwright.js" }
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, 'layout-check.playwright.js'), 'utf8');
const head = src.slice(0, src.indexOf('  const measure ='));
const only = process.argv[2];
const start = src.indexOf(only === '7I' ? '  // ---------- Task 7I' : only === '7J3' ? '  // ---------- Task 7J-3' : only === '7K1' ? '  // ---------- Task 7K-1' : only === '7L' ? '  // ---------- Task 7L' : only === '7M' ? '  // ---------- Task 7M' : only === '8-0c' ? '  // ---------- Task 8-0c' : only === '8A-1' ? '  // ---------- Task 8A-1' : only === '8A-4' ? '  // ---------- Task 8A-4' : only === '8A-5' ? '  // ---------- Task 8A-5' : only === '8B-2' ? '  // ---------- Task 8B-2' : only === '8C' ? '  // ---------- Task 8C' : only === '8D-Reviews' ? '  // ---------- Task 8D-Reviews' : only === '8D-Promotions' ? '  // ---------- Task 8D-Reviews' /* 8D-Promotions uses cr8d from 8D-Reviews: both blocks run */ : only === '8E' ? '  // ---------- Task 8E' : '  // ---------- Task 7H-1');
const end = src.indexOf('  lines.push(failures ?');
if (only && only.includes('..')) {   // 8A-1: one block range
  const [a, b] = only.split('..');
  const from = src.indexOf(`  // ---------- Task ${a}:`), to = src.indexOf(`  // ---------- Task ${b}:`);
  if (from < 0 || to <= from || end < 0) throw new Error('block markers not found');
  const body = src.slice(from, to);
  const common = src.slice(src.indexOf('  const measure ='), src.indexOf('  // ---------- Task 7A:'));
  const hc = body.includes('  const hCtx =') ? '' : `${src.match(/^  const hCtx = .*$/m)[0]}\n`;
  writeFileSync(join(here, '..', 'scratch', 'lc-block.playwright.js'), `${head}${body.includes('  const browser =') ? '' : '  const browser = page.context().browser();\n'}${hc}${common}${body}${src.slice(end)}`);
  console.log(`lc-block ${only}: ${body.split('\n').length} lines of checks`);
  process.exit(0);
}
if (only && /^8[FH]-|^8[GZ]$|^9[ABCDEFGHIJKLM]$/.test(only)) {   // 9M (P1-A17): the English pages  // 9L (P1-A16): the questions page  // 9K (P1-A15): contact, privacy, 404  // 9J (P1-A13): articles and questions  // 9I (P1-A12): reviews  // 9H (P1-A11): promotions  // 9G (P1-A10): about page   // 9F (P1-A9): dentists page  // 9D (P1-A7): services list and service pages; 9E (P1-A8): full service pages  // Task 8F/8H/8G/8Z/9A/9B/9C: one self-contained block ('Task 8F-0', 'Task 8F-Articles', 'Task 8F-Contact', 'Task 8H-0', 'Task 8H-Phone', 'Task 8G', 'Task 8Z', 'Task 9A', 'Task 9B', 'Task 9C' (P1-A6)) up to the next block or the end
  const from = src.indexOf(`  // ---------- Task ${only}:`);
  if (from < 0 || end < 0) throw new Error('block markers not found');
  const next = src.indexOf('  // ---------- Task ', from + 10);
  const body = src.slice(from, next > from && next < end ? next : end);
  // the shared 8F helpers (lum8f … row8f) live at the top of the 8F-0 block
  const helpers = (only === '8F-0' ? '' : src.slice(src.indexOf('  const lum8f ='), src.indexOf('  const m8fs =')))
    + (['9F', '9G', '9H', '9I', '9J', '9K', '9L', '9M'].includes(only) ? src.slice(src.indexOf('  const ready9d ='), src.indexOf('  const urls9d =')) : '');   // 9F and 9G measure with the 9D helpers
  writeFileSync(join(here, '..', 'scratch', 'lc-block.playwright.js'), `${head}  const browser = page.context().browser();\n${src.match(/^  const hCtx = .*$/m)[0]}\n${helpers}${body}${src.slice(end)}`);
  console.log(`lc-block ${only}: ${body.split('\n').length} lines of checks`);
  process.exit(0);
}
if (start < 0 || end < 0) throw new Error('block markers not found');
const hCtx = ['7I', '7J3', '7K1', '7L', '7M', '8-0c', '8A-1', '8A-4', '8A-5', '8B-2', '8C', '8D-Reviews', '8D-Promotions', '8E'].includes(only) ? `${src.match(/^  const hCtx = .*$/m)[0]}\n` : '';
const iStyle = only === '7L' ? `${src.match(/^  const I_STYLE = .*$/m)[0]}\n` : '';   // 7L paints with the 7I colours
const out = `${head}  const browser = page.context().browser();\n${hCtx}${iStyle}${src.slice(start)}`;
mkdirSync(join(here, '..', 'scratch'), { recursive: true });
writeFileSync(join(here, '..', 'scratch', 'lc-block.playwright.js'), out);
console.log(`lc-block${only ? ' ' + only : ''}: ${src.slice(start, end).split('\n').length} lines of checks`);
