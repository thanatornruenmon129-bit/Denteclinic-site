// Runs every check, prints PASS/FAIL per check, exits 1 on any FAIL.
// Phase 0: tokens, contrast, html. Phase 1 (Task 1C): build unit tests and a preview smoke build.
// Since P1-A5 (Task 2a) check-html checks a fresh preview build of the Thai home (temp folder, removed afterwards).
// Usage: node for-claude/scripts/check.mjs
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');
const smokeOut = join(root, 'for-claude', 'scratch', 'dist-smoke');

const checks = [
  { name: 'check-tokens', args: [join(here, 'check-tokens.mjs')] },
  { name: 'check-contrast', args: [join(here, 'check-contrast.mjs')] },
  { name: 'check-html', args: [join(here, 'check-html.mjs')] },
  { name: 'check-private', args: [join(here, 'check-private.mjs')] },   // Task 4a: no dentist's name, licence number or portrait in git
  // Printed by this script, not by the child: node --test output is long, so only its totals are shown.
  { name: 'build-tests', args: ['--test', 'build/tests/*.test.mjs'], summary: true, own: true },
  { name: 'build-smoke', args: [join(root, 'build.mjs'), '--preview', '--out', smokeOut], own: true, cleanup: smokeOut },
];

// Task 10: all of them at the same time (each writes only into its own temp folder); printed in the order of the list.
const run = (args) => new Promise((done) => {
  const child = spawn(process.execPath, args, { cwd: root }), res = { stdout: '', stderr: '' };
  for (const k of ['stdout', 'stderr']) child[k].setEncoding('utf8').on('data', (d) => { res[k] += d; });
  child.on('error', (e) => done({ ...res, stderr: `${res.stderr}${e.message}\n`, status: 1 }));
  child.on('close', (status) => done({ ...res, status }));
});
const results = await Promise.all(checks.map((check) => run(check.args)));

let failed = 0;
for (const [i, check] of checks.entries()) {
  const res = results[i];
  if (check.cleanup) rmSync(check.cleanup, { recursive: true, force: true });
  const ok = res.status === 0;
  if (!ok) failed++;
  if (!check.own) {
    process.stdout.write(res.stdout);
    if (res.stderr) process.stdout.write(res.stderr);
    continue;
  }
  if (check.summary) {
    const totals = res.stdout.split('\n').filter((l) => /^ℹ (tests|pass|fail) \d+/.test(l.trim()));
    for (const t of totals) console.log(`  ${t.trim()}`);
  } else {
    const last = res.stdout.trim().split('\n').pop();
    if (last) console.log(`  ${last}`);
  }
  if (!ok) {
    process.stdout.write(res.stdout.split('\n').slice(-40).join('\n'));
    if (res.stderr) process.stdout.write(res.stderr);
  }
  console.log(`${check.name}: ${ok ? 'PASS' : 'FAIL'}`);
}

console.log('---');
console.log(failed ? `RESULT: FAIL (${failed} of ${checks.length} checks failed)` : `RESULT: PASS (${checks.length} of ${checks.length} checks passed)`);
process.exit(failed ? 1 : 0);
