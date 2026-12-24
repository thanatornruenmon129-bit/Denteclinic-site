// Task P1-A14: fills in p1-a14-seams.playwright.js (site, pages, widths, scales) and writes it to for-claude/scratch/.
// Usage: node for-claude/scripts/p1-a14-seams.mjs <out-name> <site-url> <home|all>
//   home = the home page, 13 widths × 4 scales (52); all = every built Thai and English page, 4 widths × 3 scales.
// Needs serve.mjs (8123) and lc-sink.mjs (8125).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = resolve(here, '..', '..', 'dist');
const [name, site, set] = process.argv.slice(2);
const every = readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('.html')).map((f) => relative('.', f).replace(/\\/g, '/')).sort();
const home = set === 'home';
const values = {
  __SITE__: site,
  __NAME__: name,
  __PAGES__: JSON.stringify(home ? ['index.html'] : every),
  __WIDTHS__: JSON.stringify(home ? [360, 390, 412, 600, 768, 820, 1024, 1229, 1280, 1366, 1440, 1536, 1745] : [390, 768, 1229, 1536]),
  __SCALES__: JSON.stringify(home ? [1, 1.1, 1.25, 1.5] : [1.1, 1.25, 1.5]),
};
let src = readFileSync(join(here, 'p1-a14-seams.playwright.js'), 'utf8');
for (const [k, v] of Object.entries(values)) src = src.replaceAll(k, v);
writeFileSync(join(here, '..', 'scratch', 'p1-a14-seams.playwright.js'), src);
console.log(`${name}: ${home ? 1 : every.length} pages`);
