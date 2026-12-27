// Task P1-A18: what a fixture release contains (canonical, hreflang, sitemap, robots, JSON-LD, sharing, noindex, placeholders).
// Usage: node for-claude/scripts/p1-a18-inspect.mjs t10-after-release [t10-after-thai]   (folders in for-claude/scratch/)
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { releaseGate } from '../../build/gate.mjs';
const SCRATCH = fileURLToPath(new URL('../scratch/', import.meta.url));
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
for (const name of process.argv.slice(2)) {
  const dir = join(SCRATCH, name), files = walk(dir).filter((f) => f.endsWith('.html')).map((f) => ({ path: relative(dir, f).replaceAll('\\', '/'), html: readFileSync(f, 'utf8') }));
  const n = (re) => files.filter((f) => re.test(f.html)).length, types = {};
  for (const f of files) for (const [, j] of f.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { const t = JSON.parse(j)['@type']; (types[t] ??= []).push(f.path); }
  const urls = [...readFileSync(join(dir, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const files404 = urls.filter((u) => !existsSync(join(dir, new URL(u).pathname, 'index.html')));
  const canon = files.map((f) => /<link rel="canonical" href="([^"]+)"/.exec(f.html)?.[1]).filter(Boolean);
  console.log(`\n${name}: ${files.length} pages (${files.filter((f) => f.path.startsWith('en/')).length} English)`);
  console.log(`  canonical on ${canon.length}; the same addresses as the sitemap: ${JSON.stringify([...canon].sort()) === JSON.stringify([...urls].sort())}`);
  console.log(`  hreflang on ${n(/rel="alternate" hreflang/)}; sitemap ${urls.length} addresses, without a file: ${files404.length}, 404 in it: ${urls.some((u) => u.includes('404'))}`);
  console.log(`  robots.txt: ${JSON.stringify(readFileSync(join(dir, 'robots.txt'), 'utf8'))}`);
  console.log(`  JSON-LD: ${Object.entries(types).map(([t, p]) => `${t} on ${p.length}`).join(', ')}`);
  console.log(`  og:title ${n(/og:title/)}, og:image ${n(/og:image"/)}, alt ${n(/og:image:alt/)}, twitter:card ${n(/twitter:card/)}`);
  console.log(`  noindex on: ${files.filter((f) => /<meta[^>]*noindex/.test(f.html)).map((f) => f.path).join(', ')}; gate: ${releaseGate(files).ok ? 'no placeholder' : releaseGate(files).problems.length + ' problems'}`);
}
