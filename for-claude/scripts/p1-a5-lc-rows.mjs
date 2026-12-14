// Task P1-A5: compares the saved layout-check outputs of the Phase 0 root ("before") and of dist/ ("after"), group by
// group: counts, and the row NAMES (status + text up to the first ": "), in order. Also counts rows whose measured
// details differ (informational: details hold pixel values).
// Usage: node for-claude/scripts/p1-a5-lc-rows.mjs   (reads for-claude/scratch/p1-a5-lc-{before,after}-*.txt)
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'scratch');
const rows = (f) => readFileSync(join(dir, f), 'utf8').split('\n').filter((l) => /^(PASS|FAIL|INFO) /.test(l));
const name = (l) => { const i = l.indexOf(': '); return i < 0 ? l : l.slice(0, i); };
const tot = { before: [0, 0, 0], after: [0, 0, 0] };
let nameDiffs = 0, detailDiffs = 0;
for (const f of readdirSync(dir).filter((x) => /^p1-a5-lc-before-.*\.txt$/.test(x)).sort()) {
  const g = f.replace('p1-a5-lc-before-', '').replace('.txt', '');
  const a = rows(f), b = rows(f.replace('-before-', '-after-'));
  for (const [k, list] of [['before', a], ['after', b]]) ['PASS', 'FAIL', 'INFO'].forEach((s, i) => { tot[k][i] += list.filter((l) => l.startsWith(s)).length; });
  const diffs = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (name(a[i] ?? '') !== name(b[i] ?? '')) diffs.push(`  #${i}: ${(a[i] ?? '(none)').slice(0, 160)}\n      → ${(b[i] ?? '(none)').slice(0, 160)}`);
    else if (a[i] !== b[i]) detailDiffs++;
  }
  nameDiffs += diffs.length;
  console.log(`${g}: ${a.length} → ${b.length} rows, ${diffs.length} name differences${diffs.length ? '\n' + diffs.join('\n') : ''}`);
}
console.log(`before ${tot.before.join(' / ')}  after ${tot.after.join(' / ')}  (PASS / FAIL / INFO)`);
console.log(`row names: ${nameDiffs} differences; rows with the same name but other measured details: ${detailDiffs}`);
