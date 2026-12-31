// Task 10 (P1-A18): the fonts come from the site itself: the files, their @font-face rules, the preloads, and the fallback faces that
// keep the text in place until the real font is there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const once = (fn) => { let v; return () => (v ??= fn()); };
const site = once(() => {
  const outDir = join(mkdtempSync(join(tmpdir(), 'dente-fonts-')), 'dist');
  const result = build({ mode: 'preview', outDir, now: new Date('2026-12-27T05:00:00Z') });
  return { result, outDir, read: (p) => readFileSync(join(outDir, p), 'utf8') };
});
const css = once(() => readFileSync(join(ROOT, 'assets/css/fonts.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''));
// every @font-face as { family, weight, src, range, ... }
const facesOf = (text) => [...text.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => Object.fromEntries(
  body.split(';').map((d) => /^\s*([\w-]+)\s*:\s*([\s\S]*?)\s*$/.exec(d)).filter(Boolean).map((m) => [m[1], m[2].replace(/^"(.*)"$/, '$1')])));
// P2-A8: Mali 500 and 700 stand in the stylesheet of the children's dentistry, for that page alone
const CARE = 'services/pediatric-dentistry/index.html';
const faces = once(() => [...facesOf(css()), ...facesOf(readFileSync(join(ROOT, 'assets/css/pediatric-dentistry.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))]);
const web = () => faces().filter((f) => f.src.includes('url('));
const fallback = () => faces().filter((f) => !f.src.includes('url('));
const FILES = [['Kanit', 500, 'kanit'], ['Kanit', 600, 'kanit'], ['Noto Sans Thai Looped', 400, 'noto-sans-thai-looped'], ['Noto Sans Thai Looped', 500, 'noto-sans-thai-looped'], ['Mali', 400, 'mali'], ['Mali', 500, 'mali'], ['Mali', 700, 'mali']];
const semantic = readFileSync(join(ROOT, 'assets/css/semantic.css'), 'utf8');
const stack = (token) => [...new RegExp(`${token}:([^;]*);`).exec(semantic)[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);

test('files: the fourteen fonts and a licence for each family are in the built site', () => {
  const have = readdirSync(join(site().outDir, 'assets/fonts')).sort();
  const want = [...FILES.flatMap(([, wt, file]) => [`${file}-thai-${wt}.woff2`, `${file}-latin-${wt}.woff2`]), 'OFL-Kanit.txt', 'OFL-Mali.txt', 'OFL-NotoSansThaiLooped.txt'];
  assert.deepEqual(have, want.sort());
});

test('@font-face: one for Thai and one for Latin per weight, swap, only WOFF2 of this site, ranges that do not overlap', () => {
  const got = web().map((f) => [f['font-family'], Number(f['font-weight']), /^url\("\.\.\/fonts\/([^"]+)"\) format\("woff2"\)$/.exec(f.src)?.[1]]);
  const want = FILES.flatMap(([fam, wt, file]) => [[fam, wt, `${file}-thai-${wt}.woff2`], [fam, wt, `${file}-latin-${wt}.woff2`]]);
  assert.deepEqual(got.sort().join('\n'), want.sort().join('\n'));
  for (const f of web()) {
    assert.equal(f['font-display'], 'swap', f.src);
    assert.equal(f['unicode-range'].includes('U+0E01-0E5B'), /-thai-\d/.test(f.src), f.src);
    assert.equal(f['unicode-range'].includes('U+0000-00FF'), f.src.includes('-latin-'), f.src);
  }
});

test('fallback faces: for every weight, on Windows, Android and Apple, Thai and Latin, with the line metrics of the real font', () => {
  const METRICS = { Kanit: [110, 39.5], 'Noto Sans Thai Looped': [125, 35], Mali: [105, 25] };
  for (const [fam, wt] of FILES) for (const os of ['Windows', 'Android', 'Apple']) {
    const list = fallback().filter((f) => f['font-family'] === `${fam} ${os}` && Number(f['font-weight']) === wt);
    assert.equal(list.length, 2, `${fam} ${wt} ${os}`);
    assert.deepEqual(list.map((f) => f['unicode-range'].includes('U+0E01-0E5B')).sort(), [false, true]);
    for (const f of list) {
      const size = parseFloat(f['size-adjust']) / 100, [up, down] = METRICS[fam];
      assert.ok(size > 0.8 && size < 1.3, f.src);
      assert.match(f.src, /^(?:local\("[^"]+"\)(?:, )?)+$/);
      assert.ok(Math.abs(parseFloat(f['ascent-override']) * size - up) < 0.1, `${fam} ${wt} ${os} ascent`);
      assert.ok(Math.abs(parseFloat(f['descent-override']) * size - down) < 0.1, `${fam} ${wt} ${os} descent`);
      assert.equal(f['line-gap-override'], '0%');
    }
  }
});

test('Mali 500 and 700 are named by one page only, the shared stylesheet has the light weight alone', () => {
  assert.deepEqual(facesOf(css()).filter((f) => f['font-family'].startsWith('Mali') && f['font-weight'] !== '400'), []);
  for (const p of site().result.written) assert.equal(/mali-|css\/pediatric-dentistry\.css/.test(site().read(p)), p.endsWith(CARE), p);
});

test('tokens: each stack has the real font first, then its three fallback faces', () => {
  for (const [token, fam] of [['--font-heading', 'Kanit'], ['--font-body', 'Noto Sans Thai Looped'], ['--font-accent', 'Mali']]) {
    assert.deepEqual(stack(token).slice(0, 4), [fam, `${fam} Windows`, `${fam} Android`, `${fam} Apple`]);
  }
});

test('preload: only fonts of the first screen, each one a file that a rule uses, as the browser asks for it', () => {
  for (const p of site().result.written) {
    const html = site().read(p), links = [...html.matchAll(/<link rel="preload"[^>]*>/g)].map((m) => m[0]).filter((l) => l.includes('as="font"'));
    assert.ok(links.length >= 1 && links.length <= 6, `${p}: ${links.length}`);
    const en = p.startsWith('en/');
    for (const l of links) {
      assert.match(l, /type="font\/woff2" crossorigin>$/, p);          // without crossorigin the file is loaded twice
      const href = /href="([^"]+)"/.exec(l)[1], file = href.split('/').at(-1);
      const path = href.startsWith('/') ? href.slice(1) : posix.join(dirname(p), href);
      assert.ok(existsSync(join(site().outDir, path)), `${p}: ${href}`);
      assert.ok(web().some((f) => f.src.includes(`/${file}"`)), file);
      if (p.endsWith(CARE) && file === `mali-${en ? 'latin' : 'thai'}-700.woff2`) continue;     // its title
      assert.match(file, /^(?:kanit-(?:thai|latin)-(?:500|600)|noto-sans-thai-looped-(?:thai|latin)-400)\.woff2$/, `${p}: ${file} is not on the first screen`);
      if (en) assert.doesNotMatch(file, /-thai-\d/, p);
    }
  }
});
