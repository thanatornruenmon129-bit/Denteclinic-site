// Task P1-A19: the fixture releases to look at and to check: "full" (everything approved), "least" (the least that can be released)
// and "rect" (full, with a rectangular hero photo). The approvals are set in temporary copies of content/, never in content/ itself;
// dentists, promotions and the address are invented; the pictures are drawn (first: py -3 for-claude/scripts/test-pictures.py).
// Usage: node for-claude/scripts/p1-a19-release.mjs   → for-claude/scratch/rel-full, rel-least, rel-rect
import { copyFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { wholeSite } from '../../build/tests/search-fixtures.mjs';
import { leastRelease } from '../../build/tests/launch-fixtures.mjs';
import { releaseAssets } from '../../build/tests/release-fixtures.mjs';

const scratch = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'scratch');
const pictures = join(scratch, 'test-pictures');
const assets = releaseAssets(pictures);
for (const w of [480, 768, 1024, 1440]) copyFileSync(join(pictures, `hero-rect-${w}.webp`), join(assets, `img/hero-rect-${w}.webp`));
const rect = (edit) => edit('clinic', (c) => { Object.assign(c.hero_photo, { image: 'hero-rect', shape: 'photo' }); });
let exit = 0;
for (const [name, make] of [
  ['rel-full', (outDir) => wholeSite({ outDir, pictures })],
  ['rel-least', (outDir) => leastRelease({ outDir, pictures })],
  ['rel-rect', (outDir) => wholeSite({ outDir, pictures, more: rect })],
]) {
  const r = make(join(scratch, name));
  exit ||= r.exitCode;
  console.log(r.exitCode ? r.report.join('\n') : `${name}: ${r.report.at(-1)}`);
}
process.exit(exit);
