// P2-A2b: writes the still shapes of the clinic photo's edge into assets/css/home.css, from the same lines that home.js moves
// (between "shape:start" and "shape:end"), at the moment START. After a change of the shape: node for-claude/scripts/make-photo-edge.mjs
// With --check it only compares (exit 1 when home.css is out of date).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './lib.mjs';

const js = readFileSync(join(ROOT, 'assets/js/home.js'), 'utf8'), path = join(ROOT, 'assets/css/home.css');
const part = js.slice(js.indexOf('// shape:start'), js.indexOf('// shape:end')), start = Number(/START = ([\d.]+)/.exec(js)[1]);
const shapes = new Function(`${part}\nreturn shapes;`)();
const names = [['foot', false, 0], ['foot-back', false, 1], ['side', true, 0], ['side-back', true, 1]];
const before = readFileSync(path, 'utf8');
let css = before;
for (const [name, wide, i] of names) {
  const line = new RegExp(`--swell-${name}: polygon\\([^)]*\\);`);
  if (!line.test(css)) throw new Error(`home.css has no --swell-${name}`);
  css = css.replace(line, `--swell-${name}: ${shapes(wide, start)[i]};`);
}
if (process.argv.includes('--check')) { console.log(css === before ? 'photo edge: home.css is up to date' : 'photo edge: home.css is out of date'); process.exit(css === before ? 0 : 1); }
writeFileSync(path, css);
console.log('photo edge: written to assets/css/home.css');
