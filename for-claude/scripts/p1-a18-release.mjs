// Task P1-A18: a release build with a FIXTURE address and FIXTURE approvals, to see and measure what a real release would hold.
// Nothing here is approved by the clinic: the approvals are set in a temporary copy of content/ (build/tests/search-fixtures.mjs),
// never in content/ itself. The dentists and the promotions are invented.
// Usage: node for-claude/scripts/p1-a18-release.mjs <folder in for-claude/scratch/> [--thai]   (--thai: English not approved)
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { wholeSite } from '../../build/tests/search-fixtures.mjs';

const scratch = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'scratch');
const name = process.argv[2];
if (!name || !/^[\w-]+$/.test(name)) throw new Error('usage: p1-a18-release.mjs <folder name> [--thai]');
const r = wholeSite({ outDir: join(scratch, name), english: !process.argv.includes('--thai') });
console.log(r.report.join('\n'));
process.exit(r.exitCode);
