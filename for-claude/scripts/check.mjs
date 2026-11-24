// Runs every Phase 0 check, prints PASS/FAIL per check, exits 1 on any FAIL.
// Usage: node for-claude/scripts/check.mjs
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const checks = ['check-tokens.mjs', 'check-contrast.mjs', 'check-html.mjs'];

let failed = 0;
for (const file of checks) {
  const res = spawnSync(process.execPath, [join(here, file)], { encoding: 'utf8' });
  process.stdout.write(res.stdout);
  if (res.stderr) process.stdout.write(res.stderr);
  if (res.status !== 0) failed++;
}

console.log('---');
console.log(failed ? `RESULT: FAIL (${failed} of ${checks.length} checks failed)` : `RESULT: PASS (${checks.length} of ${checks.length} checks passed)`);
process.exit(failed ? 1 : 0);
