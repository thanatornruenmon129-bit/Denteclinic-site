// Task 10 (P1-A18): one small stylesheet and one small script in the built site, and images that suit a phone.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { build } from '../build.mjs';
import { bundleCss, minifyCss, minifyJs } from '../bundle.mjs';
import { wholeSite } from './search-fixtures.mjs';
import { TOYS } from '../toy-pages.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const CSS = join(ROOT, 'assets/css');
const NOW = new Date('2026-12-27T05:00:00Z');
const once = (fn) => { let v; return () => (v ??= fn()); };
const site = (make) => { const outDir = join(mkdtempSync(join(tmpdir(), 'dente-bundle-')), 'dist'), result = make(outDir); return { result, outDir, read: (p) => readFileSync(join(outDir, p), 'utf8') }; };
const preview = once(() => site((outDir) => build({ mode: 'preview', outDir, now: NOW })));
const release = once(() => site((outDir) => wholeSite({ outDir, now: NOW })));
const cssDir = (files) => { const d = mkdtempSync(join(tmpdir(), 'dente-css-')); for (const [k, v] of Object.entries(files)) writeFileSync(join(d, k), v); return d; };

test('minifyCss: comments and spare spaces go, everything with a meaning stays', () => {
  const cases = [
    ['a { color: red; }\n\n/* x */ b { margin: 0 auto; }', 'a{color:red}b{margin:0 auto}'],
    ['a { width: calc(1px + (2px - 3px)); }', 'a{width:calc(1px + (2px - 3px))}'],
    ['.a :hover , .b > .c { color : red }', '.a :hover,.b > .c{color :red}'],
    ['@media (min-width: 1px) and (max-width: 2px) { a { b: c } }', '@media (min-width:1px) and (max-width:2px){a{b:c}}'],
    ['a::after { content: "a  /* b */ ; { "; }', 'a::after{content:"a  /* b */ ; { "}'],
    [`a { b: url("data:x,%3Csvg a='1  2'/%3E") no-repeat; }`, `a{b:url("data:x,%3Csvg a='1  2'/%3E") no-repeat}`],
    ['a { margin: 1px/* x */2px; }', 'a{margin:1px 2px}'],
    ['a { b: "x\\"  y"; }', 'a{b:"x\\"  y"}'],
  ];
  for (const [from, to] of cases) assert.equal(minifyCss(from), to);
  assert.throws(() => minifyCss('a { b: "x }'), /string/);
  assert.throws(() => minifyCss('a { } /* x'), /comment/);
  assert.throws(() => minifyCss('a { b: url(x y.png); }'), /url/);
});

test('bundleCss: every import in its layer, in order; motion.css last, only when it holds something', () => {
  const files = { 'main.css': '@layer x, y;\n@import url("a.css") layer(x); /* c */\n@import url("b.css");\n', 'a.css': 'a { b: c; }', 'b.css': '@layer y { d { e: f; } }', 'motion.css': '' };
  assert.equal(bundleCss(cssDir(files)), '@layer x,y;@layer x{a{b:c}}@layer y{d{e:f}}\n');
  assert.equal(bundleCss(cssDir({ ...files, 'motion.css': 'm { n: o; }' })), '@layer x,y;@layer x{a{b:c}}@layer y{d{e:f}}m{n:o}\n');
  assert.throws(() => bundleCss(cssDir({ ...files, 'a.css': '@import url("z.css");' })), /a\.css.*@import/);
  assert.throws(() => bundleCss(cssDir({ ...files, 'main.css': `${files['main.css']} p { q: r; }` })), /main\.css/);
  assert.throws(() => bundleCss(cssDir({ ...files, 'main.css': '@import url("a.css") print;' })), /main\.css/);
});

test('bundleCss: what only the frozen Phase 0 page uses is not in the site', () => {
  const files = { 'main.css': '@layer x;\n@import url("a.css") layer(x);\n@import url("why-edge-data.css") layer(x);\n@import url("phase0.css") layer(x);\n', 'a.css': 'a { b: c; }', 'why-edge-data.css': 'e { f: g; }', 'phase0.css': 'h { i: j; }' };
  assert.equal(bundleCss(cssDir(files)), '@layer x;@layer x{a{b:c}}\n');
  const real = bundleCss(join(ROOT, 'assets/css'));
  assert.doesNotMatch(real, /why__|feature-tile|--why-edge/);
});

test('minifyJs: comments and indents go, strings stay, what it cannot read safely stops the build', () => {
  assert.equal(minifyJs("// a\n(function () {\n  var a = 'x // y'; /* z */\n  if (a)\n    b()\n  c();\n})();\n"), "(function () {var a = 'x // y';if (a)\nb()\nc();})();\n");
  assert.equal(minifyJs('var a = b / c / d;\n'), 'var a = b / c / d;\n');
  assert.throws(() => minifyJs('var a = `x`;'), /template/);
  assert.throws(() => minifyJs('var a = /x"y/.test(b);'), /regular expression/);
});

test('the real script stays the same program, and gets smaller', () => {
  const src = readFileSync(join(ROOT, 'assets/js/main.js'), 'utf8'), out = minifyJs(src);
  new vm.Script(out);
  const bare = (s) => s.replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/[ \t]\/\/ .*$/gm, '').replace(/\s+/g, '');
  assert.equal(bare(out), bare(src));
  assert.ok(out.length < src.length * 0.8, `${out.length} of ${src.length}`);
});

test('the real styles: no comment, no import, all sources in it, fonts found, clearly smaller', () => {
  const out = bundleCss(CSS), bare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/[\s;]+/g, '');
  assert.doesNotMatch(out, /\/\*|@import/);
  // P2-A2: a page's own file (dentists.css, home.css) stays out of the shared one; P2-A2b: so does what only the frozen Phase 0 page uses
  const frozen = ['phase0.css', 'why-edge-data.css'];
  const shared = readdirSync(CSS).filter((x) => !frozen.includes(x) && !['braces.css' /* P2-A1: one service page */, 'service-paper.css', 'braces-lower.css' /* P2-A9: the same page, below its header */, 'toy.css' /* P2-A10: the pages with a toy model */, 'pediatric-dentistry.css' /* P2-A8: another */, 'game.css', 'game-play.css' /* P2-A4: the articles with a game */].includes(x) && !existsSync(join(ROOT, 'templates/pages', x.replace(/\.css$/, '.html'))));
  for (const f of shared.filter((x) => x !== 'main.css')) assert.ok(bare(out).includes(bare(readFileSync(join(CSS, f), 'utf8'))), f);
  const count = (s, c) => s.split(c).length;
  assert.equal(count(out, '{'), count(out, '}'));
  const all = shared.reduce((n, f) => n + readFileSync(join(CSS, f)).length, 0);
  assert.ok(out.length < all * 0.75, `${out.length} of ${all}`);
  for (const [, u] of out.matchAll(/url\("(\.\.[^"]+)"\)/g)) assert.ok(existsSync(join(CSS, u)), u);
});

// P2-A2 (Phase 2 rules): beside the shared pair only a page's own files, asked for by that page alone.
test('built site: one shared stylesheet and script, linked once, no sources beside them; a page\'s own ones only on that page', () => {
  for (const s of [preview(), release()]) {
    const own = (dir) => readdirSync(join(s.outDir, dir)).filter((f) => !/^main\./.test(f)).map((f) => f.replace(/\.\w+$/, ''));
    assert.ok(readdirSync(join(s.outDir, 'assets/css')).includes('main.css') && readdirSync(join(s.outDir, 'assets/js')).includes('main.js'));
    // P2-A1: the braces page has files of its own too, and scripts it asks for later; they come and go with that page. P2-A3: so does /about/.
    const braces = s.result.written.includes('services/braces/index.html'), piece = ['braces', 'teeth', 'teeth-fit', 'teeth-scene'];
    const about = s.result.written.includes('about/index.html'), corner = ['about', 'toon', 'kids-model', 'kids-room', 'kids-play'];
    // P2-A8: and the page of the children's dentistry, with the girl.
    const care = s.result.written.includes('services/pediatric-dentistry/index.html'), girl = ['pediatric-dentistry', 'kids-friend', 'toon', 'kids-model'];
    // P2-A4: and the articles with a game. toon, teeth and kids-model belong to two pieces, so they are here as long as one of them is.
    const games = s.result.written.some((p) => /^articles\/[^/]+\/index\.html$/.test(p) && s.read(p).includes('data-game=')), play = ['game', 'game-play', 'toon', 'teeth', 'teeth-fit', 'kids-model', 'game-kit', 'game-world', 'game-brush', 'game-mouth', 'game-children', 'game-brushing', 'game-whitening', 'game-toothpaste'];
    // P2-A10: and the service pages with a toy model: toy.js starts it, three shared parts, one script of the page itself; styles in the page.
    const toys = Object.keys(TOYS).filter((id) => s.result.written.includes(`services/${id}/index.html`)), toyParts = ['toy', ...toys.flatMap((id) => TOYS[id].later)];
    for (const name of [...own('assets/css'), ...own('assets/js')]) assert.ok((toys.length && toyParts.includes(name)) || existsSync(join(ROOT, 'templates/pages', `${name}.html`)) || (braces && piece.includes(name)) || (about && corner.includes(name)) || (games && play.includes(name)) || (care && girl.includes(name)), name);
    assert.deepEqual([...piece.map((n) => `js/${n}.js`), 'css/braces.css'].filter((f) => existsSync(join(s.outDir, 'assets', f)) !== (braces || (games && play.some((n) => f === `js/${n}.js`)))), []);
    // P2-A9: the lower part of the braces page asks for no file of its own: styles in the page, script joined to braces.js (the model would come later)
    if (braces) assert.equal(s.read('assets/js/braces.js'), ['braces', 'service-waits', 'braces-lower'].map((n) => minifyJs(readFileSync(join(ROOT, `assets/js/${n}.js`), 'utf8'))).join('\n'));
    assert.deepEqual([...corner.map((n) => `js/${n}.js`), 'css/about.css'].filter((f) => existsSync(join(s.outDir, 'assets', f)) !== (about || (games && play.some((n) => f === `js/${n}.js`)) || (care && girl.some((n) => f === `js/${n}.js`)))), []);
    assert.deepEqual(['css/pediatric-dentistry.css', 'js/pediatric-dentistry.js', 'js/kids-friend.js'].filter((f) => existsSync(join(s.outDir, 'assets', f)) !== care), []);
    assert.deepEqual(['css/game.css', 'css/game-play.css', 'js/game.js', 'js/game-kit.js', 'js/game-world.js'].filter((f) => existsSync(join(s.outDir, 'assets', f)) !== games), []);
    assert.deepEqual(['vendor/three.min.js', 'vendor/LICENSE-three.txt'].filter((f) => existsSync(join(s.outDir, 'assets', f)) !== (braces || about || games || care || toys.length > 0)), []);
    assert.deepEqual(['toy', ...new Set(Object.values(TOYS).flatMap((t) => t.later))].filter((n) => existsSync(join(s.outDir, `assets/js/${n}.js`)) !== (toys.length > 0 && toyParts.includes(n))), []);
    if (toys.length) assert.equal(s.read('assets/js/toy.js'), ['toy', 'service-waits'].map((n) => minifyJs(readFileSync(join(ROOT, `assets/js/${n}.js`), 'utf8'))).join('\n'));
    assert.equal(s.read('assets/css/main.css'), bundleCss(CSS));
    assert.equal(s.read('assets/js/main.js'), minifyJs(readFileSync(join(ROOT, 'assets/js/main.js'), 'utf8')));
    for (const p of s.result.written) {
      const page = p.replace(/^en\//, '').split('/').at(-2) ?? 'home', files = (re) => [...s.read(p).matchAll(re)].map((m) => m[1]);
      const css = files(/<link rel="stylesheet" href="[^"]*?([\w-]+)\.css"/g), js = files(/<script[^>]* src="[^"]*?([\w-]+)\.js"/g);
      assert.deepEqual([css[0], js[0]], ['main', 'main'], p);
      const own1 = s.read(p).includes('data-game=') ? 'game' : page;
      const toy = Object.hasOwn(TOYS, page);
      for (const x of [...css.slice(1), ...js.slice(1)]) assert.equal(x, toy ? 'toy' : own1, p);
      if (toy) assert.deepEqual([css.slice(1), js.slice(1)], [[], p.startsWith('en/') ? [] : ['toy']], p);   // no English words for the model yet
      if (own1 === 'game') assert.deepEqual([css.slice(1), js.slice(1)], [['game'], ['game']], p);
      if (page === 'braces') assert.deepEqual([css.slice(1), js.slice(1)], p.startsWith('en/') ? [[], []] : [['braces'], ['braces']], p);
      if (page === 'pediatric-dentistry') assert.deepEqual([css.slice(1), js.slice(1)], [['pediatric-dentistry'], ['pediatric-dentistry']], p);
      assert.doesNotMatch(s.read(p), /three\.min|(?:teeth[\w-]*|toon|kids-\w+|game-\w+|toy-\w+|crowns)\.js/, `${p}: the model is asked for by its script, later, never by the page`);
      assert.ok(s.read(p).indexOf('<link rel="stylesheet"') < s.read(p).indexOf('<link rel="preload"'), `${p}: the styles are asked for before the fonts (measured: 0.5 s earlier first paint)`);
    }
  }
});

test('images: every one has its size and a file; the hero is loaded first, no other one is hurried', () => {
  for (const p of preview().result.written) {
    const html = preview().read(p).replace(/<!--[\s\S]*?-->/g, ''), imgs = html.match(/<img\b[^>]*>/g) ?? [];
    for (const i of imgs) {
      assert.match(i, / width="\d+" height="\d+"/, `${p}: ${i}`);
      const src = / src="([^"]+)"/.exec(i)[1];
      for (const u of [src, ...(/ srcset="([^"]+)"/.exec(i)?.[1] ?? src).split(',').map((x) => x.trim().split(/\s+/)[0])]) assert.ok(existsSync(join(preview().outDir, u.startsWith('/') ? u : posix.join(posix.dirname(p), u))), `${p}: ${u}`);
    }
    const hurried = imgs.filter((i) => /fetchpriority="high"/.test(i));
    assert.equal(hurried.length, /^(?:en\/)?index\.html$/.test(p) ? 1 : 0, p);
    for (const i of hurried) { assert.match(i, /hero-/); assert.doesNotMatch(i, /loading="lazy"/); }
  }
});

test('images: a phone with a sharp screen takes the small logo files; the drawing below the first screen waits', () => {
  const html = preview().read('index.html'), img = (re) => html.match(/<img\b[^>]*>/g).find((i) => re.test(i));
  assert.match(img(/alt="Dente Clinic"/), /dente-logo-120\.png 120w, [^"]*dente-logo-240\.png 240w" sizes="\(min-width: 1024px\) 52px, 40px"/);
  assert.match(img(/sso-card__logo/), /sso-logo\.webp 152w, [^"]*sso-logo-2x\.webp 304w" sizes="\(min-width: 1100px\) 74px, 53px"/);
  assert.match(img(/decor-accent--heart-a/), /loading="lazy"/);
});

test('/articles/: the pictures of the first row, on the first screen, do not wait; on the home they do', () => {
  const pics = (p) => preview().read(p).match(/<img\b[^>]*\/card-[^>]*>/g).map((i) => /loading="lazy"/.test(i));
  assert.deepEqual(pics('articles/index.html'), [false, false, false]);
  assert.deepEqual(pics('index.html'), [true, true, true]);
});
