// Task P1-A18: runs the layout-check groups in one call, a few side by side (one at a time took 21 minutes).
// Every group gets its own page and is saved by lc-sink.mjs as soon as it is done: for-claude/scratch/<prefix>-<nn>.txt
// Servers: lc-sink.mjs (8125); serve.mjs 8123 (dist/) for groups 18-27; serve.mjs 8124 for-claude/scratch/promo-4 for 01-17.
// Usage: node for-claude/scripts/lc-all.mjs <prefix> [lanes=3] [group numbers, e.g. 1 15 27]
//   then browser_run_code_unsafe { filename: "for-claude/scratch/lc-all.playwright.js" }
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), scratch = join(resolve(here, '..'), 'scratch');
const GROUPS = ['7A..7E', '7E..7H-1', '7H-1..7M', '7M..8A-1', '8A-1..8B-2', '8B-2..8D-Reviews', '8D-Reviews..8F-0', '8F-0', '8F-Articles', '8F-Contact',
  '8H-0', '8H-Phone', '8G', '8Z', '9A', '9B', '9C', '9D', '9E', '9F', '9G', '9H', '9I', '9J', '9K', '9L', '9M'];
const [prefix, lanes = '3', ...only] = process.argv.slice(2);
if (!prefix || !/^[\w.-]+$/.test(prefix)) throw new Error('usage: lc-all.mjs <prefix> [lanes] [group numbers]');
const wanted = only.length ? only.map(Number) : GROUPS.map((_, i) => i + 1);
const jobs = wanted.map((n) => {
  execFileSync(process.execPath, [join(here, 'lc-block.mjs'), GROUPS[n - 1]]);
  const code = readFileSync(join(scratch, 'lc-block.playwright.js'), 'utf8').trim().replace(/;\s*$/, '');
  return `['${prefix}-${String(n).padStart(2, '0')}', '${GROUPS[n - 1]}', ${n <= 17 ? code.replaceAll('127.0.0.1:8123', '127.0.0.1:8124') : code}]`;
});
writeFileSync(join(scratch, 'lc-all.playwright.js'), `async (page) => {
  const jobs = [${jobs.join(',\n')}];
  const browser = page.context().browser(), out = [], total = { PASS: 0, FAIL: 0, INFO: 0 }, t0 = Date.now();
  const lane = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const [name, group, run] = job, t = Date.now(), ctx = await browser.newContext(), p = await ctx.newPage();
      let text;
      try { text = await run(p); } catch (e) { text = 'FAIL ' + group + ' stopped: ' + e.message.split('\\n')[0]; }
      await page.request.post('http://127.0.0.1:8125/' + name, { data: text, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      await ctx.close().catch(() => {});
      const rows = text.split('\\n'), n = (k) => rows.filter((l) => l.startsWith(k + ' ')).length;
      for (const k of Object.keys(total)) total[k] += n(k);
      out.push([name, name + ' ' + group + ': PASS ' + n('PASS') + ' / FAIL ' + n('FAIL') + ' / INFO ' + n('INFO') + ', ' + Math.round((Date.now() - t) / 1000) + ' s\\n' + rows.filter((l) => l.startsWith('FAIL')).slice(0, 12).map((l) => '   ' + l.slice(0, 330) + '\\n').join('')]);
    }
  };
  await Promise.all(Array.from({ length: ${Number(lanes)} }, lane));
  return out.sort((a, b) => (a[0] < b[0] ? -1 : 1)).map((x) => x[1]).join('') + 'TOTAL PASS ' + total.PASS + ' / FAIL ' + total.FAIL + ' / INFO ' + total.INFO + ', ' + Math.round((Date.now() - t0) / 1000) + ' s';
}
`);
console.log(`lc-all: ${jobs.length} groups, ${lanes} side by side`);
