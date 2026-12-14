// Task P1-A6: wraps for-claude/scratch/lc-block.playwright.js (made by lc-block.mjs) so the Playwright MCP run saves
// the full result to a file and returns only the counts + FAIL lines (keeps the long result out of the session).
// The MCP code runs in a sandbox without file access: it POSTs the result to lc-sink.mjs (port 8125), which writes it.
// Usage: node for-claude/scripts/lc-sink.mjs (running) ; node for-claude/scripts/lc-block.mjs <group> &&
//   node for-claude/scripts/lc-save.mjs <out-name> ; then browser_run_code_unsafe { filename: "for-claude/scratch/lc-save.playwright.js" }
//   → for-claude/scratch/<out-name>.txt
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scratch = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'scratch');
const name = process.argv[2];
if (!name || !/^[\w.-]+$/.test(name)) throw new Error('usage: lc-save.mjs <out-name> (letters, digits, . _ -)');
const block = readFileSync(join(scratch, 'lc-block.playwright.js'), 'utf8').trim().replace(/;\s*$/, '');
const out = join(scratch, `${name}.txt`).replace(/\\/g, '/');
writeFileSync(join(scratch, 'lc-save.playwright.js'), `async (page) => {
  const run = ${block};
  const text = await run(page);
  const saved = await page.request.post('http://127.0.0.1:8125/${name}', { data: text, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  if (!saved.ok()) throw new Error('lc-sink did not save the result: ' + saved.status());
  const rows = text.split('\\n');
  const n = (k) => rows.filter((l) => l.startsWith(k + ' ')).length;
  return [\`${name}: PASS \${n('PASS')} / FAIL \${n('FAIL')} / INFO \${n('INFO')}\`, ...rows.filter((l) => l.startsWith('FAIL') || l.startsWith('RESULT'))].join('\\n');
}
`);
console.log(`lc-save: wrapper written; result → ${out}`);
