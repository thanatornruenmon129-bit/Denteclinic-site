// check-tokens: no raw colors outside primitives.css, no literal font families
// outside semantic.css, never `transition: all`. (Plan Task 1 Step 3; MASTER §7.3 rule 1.)
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CSS_DIR, ROOT, cssFiles, read, reporter } from './lib.mjs';

const r = reporter('check-tokens');
const files = cssFiles();

if (files.length === 0) r.fail('no CSS files in assets/css/');
for (const required of ['main.css', 'primitives.css', 'semantic.css', 'base.css', 'layout.css', 'components.css', 'motion.css']) {
  if (files.length && !files.includes(required)) r.fail(`missing assets/css/${required}`);
}

const HEX = /#[0-9a-fA-F]{3,8}\b/;
const FUNC_COLOR = /\b(rgba?|hsla?)\(/i;
const FONT_FAMILY = /font-family\s*:\s*([^;}]*)/gi;
const TRANSITION_ALL = /transition(-property)?\s*:\s*[^;}]*\ball\b/i;
const COLOR_ONLY = new Set(['color', 'background-color', 'border-color', 'outline-color', 'outline', 'text-decoration-color']);

for (const file of files) {
  const lines = read(join(CSS_DIR, file)).split(/\r?\n/);
  lines.forEach((line, i) => {
    const where = `${file}:${i + 1}`;
    const colorExempt = file === 'primitives.css' || (file === 'semantic.css' && line.includes('--shadow-card'));
    if (!colorExempt && (HEX.test(line) || FUNC_COLOR.test(line))) {
      r.fail(`${where} raw color literal: ${line.trim()}`);
    }
    // P1-A18 (Task 10): the @font-face rules of fonts.css name the families; everywhere else only the tokens do.
    if (file !== 'semantic.css' && !(file === 'fonts.css' && line.startsWith('@font-face {'))) {
      for (const m of line.matchAll(FONT_FAMILY)) {
        const value = m[1].trim();
        if (!/^(var\(|inherit\b|initial\b|unset\b|revert\b)/.test(value)) {
          r.fail(`${where} literal font-family: ${line.trim()}`);
        }
      }
    }
    if (TRANSITION_ALL.test(line)) r.fail(`${where} transition: all`);
    // Zero motion (plan Global Constraints): no animation, no smooth scrolling, and a transition
    // may only name plain color/outline properties.
    if (/(^|[\s{;])(animation(-name)?\s*:|@keyframes)/.test(line)) r.fail(`${where} animation: ${line.trim()}`);
    if (/scroll-behavior\s*:\s*smooth/.test(line)) r.fail(`${where} smooth scrolling: ${line.trim()}`);
    const t = line.match(/(?:^|[\s{;])transition(?:-property)?\s*:\s*([^;}]*)/);
    if (t && !/^(none|0s?)$/.test(t[1].trim())) {
      const props = t[1].split(',').map((part) => part.trim().split(/\s+/)[0]);
      const bad = props.filter((p) => !COLOR_ONLY.has(p));
      if (bad.length) r.fail(`${where} transition on non-color property: ${bad.join(', ')}`);
    }
  });
}

// Task 7E: apricot primitives with exact values (hex only in primitives.css) and their semantic roles
const prim = read(join(CSS_DIR, 'primitives.css')) ?? '';
const sem = read(join(CSS_DIR, 'semantic.css')) ?? '';
for (const [name, hex] of [['--apricot-100', '#FFE0BF'], ['--apricot-300', '#FFBD85'], ['--apricot-400', '#FFA866']]) {
  if (!new RegExp(`${name}\\s*:\\s*${hex}\\s*;`, 'i').test(prim)) r.fail(`primitives.css: ${name} must be ${hex}`);
}
for (const [role, ref] of [['--color-surface-apricot', '--apricot-100'], ['--color-decor-apricot', '--apricot-300'], ['--color-chip-apricot', '--apricot-400']]) {
  if (!new RegExp(`${role}\\s*:\\s*var\\(${ref}\\)\\s*;`).test(sem)) r.fail(`semantic.css: ${role} must be var(${ref})`);
}

// Task 7F: card tokens. --color-card-border is a peach primitive; --shadow-raised has at most 2 layers and is
// brown-tinted (brown-900 via color-mix, or rgb 59 35 20), never grey/black.
const cardBorder = sem.match(/--color-card-border\s*:\s*([^;]+);/);
if (!cardBorder || !/^var\(--peach-\d+\)$/.test(cardBorder[1].trim())) r.fail('semantic.css: --color-card-border must be var(--peach-NNN)');
const raised = sem.match(/--shadow-raised\s*:\s*([^;]+);/);
if (!raised) r.fail('semantic.css: --shadow-raised missing');
else {
  const layers = [];   // split on top-level commas only (color-mix() has commas inside)
  let depth = 0, cur = '';
  for (const ch of raised[1]) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { layers.push(cur.trim()); cur = ''; } else cur += ch; }
  if (cur.trim()) layers.push(cur.trim());
  if (layers.length > 2) r.fail(`semantic.css: --shadow-raised has ${layers.length} layers (max 2)`);
  for (const l of layers) if (!/var\(--brown-900\)|rgb\(59 35 20/.test(l)) r.fail(`semantic.css: --shadow-raised layer not brown-tinted: ${l}`);
}

// Task 7J: no-external-mask. Chrome blocks mask images from other files on file:// (a failed mask = fully transparent),
// so every url() inside a mask declaration, and every --why-edge-* value, must be a data: URI (or the mask uses var()).
const MASK_DECL = /(?:^|[;{\s])((?:-webkit-)?mask(?:-image)?|--why-edge-[\w-]+|--edge-[\w-]+)\s*:\s*([^;}]*)/g;
for (const file of files) {
  const css = (read(join(CSS_DIR, file)) ?? '').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(MASK_DECL)) {
    for (const u of m[2].matchAll(/url\(\s*(['"]?)([^'")\s]*)/g)) {
      if (!u[2].startsWith('data:')) r.fail(`no-external-mask: ${file} ${m[1]} loads an external file (${u[2].slice(0, 60)}); use the data-URI properties from why-edge-data.css`);
    }
    if ((m[1].startsWith('--why-edge-') || m[1].startsWith('--edge-')) && !/^url\(\s*"data:image\/svg\+xml,/.test(m[2].trim())) r.fail(`no-external-mask: ${file} ${m[1]} is not a data:image/svg+xml URI`);
  }
}
// Task 7J: regenerate-and-diff. why-edge-data.css must equal what make-why-edge.mjs builds from assets/img/shape-why-edge.svg
// (the generated shape or Pao's own drawing). Fix: node for-claude/scripts/make-why-edge.mjs --from-svg
const genPath = join(dirname(fileURLToPath(import.meta.url)), 'make-why-edge.mjs');
const edgeSvg = read(join(ROOT, 'assets', 'img', 'shape-why-edge.svg'));
const edgeCss = read(join(CSS_DIR, 'why-edge-data.css'));
if (!/export function cssFromSvg\b/.test(read(genPath) ?? '')) r.fail('why-edge-data: make-why-edge.mjs exports no cssFromSvg()');
else if (edgeSvg === null) r.fail('why-edge-data: assets/img/shape-why-edge.svg missing');
else if (edgeCss === null) r.fail('why-edge-data: assets/css/why-edge-data.css missing (run make-why-edge.mjs)');
else {
  const { cssFromSvg } = await import(pathToFileURL(genPath).href);
  if (cssFromSvg(edgeSvg) !== edgeCss.replace(/\r\n/g, '\n')) r.fail('why-edge-data: assets/css/why-edge-data.css is stale or hand-edited; run node for-claude/scripts/make-why-edge.mjs --from-svg');
}
// Task 7L: why-top-straight (static). The desktop hump (7J-2 #top, 7K-2 #top-back, --why-hump) was removed by the owner;
// the photo's top edge is straight at the section line. Fail if any of it comes back: a <view>/path id top*, an
// --why-edge-top* property, or --why-hump in any CSS file. (To bring the hump back on purpose, remove this block.)
if (edgeSvg !== null && /\bid=["']top(-back)?(-edge)?["']/.test(edgeSvg)) r.fail('why-top-straight: shape-why-edge.svg has a #top / #top-back view or path (the hump was removed in 7L)');
for (const file of files) {
  const css = read(join(CSS_DIR, file)) ?? '';
  if (/--why-edge-top/.test(css)) r.fail(`why-top-straight: ${file} uses --why-edge-top* (the hump was removed in 7L)`);
  if (/--why-hump/.test(css)) r.fail(`why-top-straight: ${file} uses --why-hump (the hump was removed in 7L)`);
}
const mainCss = read(join(CSS_DIR, 'main.css')) ?? '';
const iData = mainCss.indexOf('why-edge-data.css'), iComp = mainCss.indexOf('components.css');
if (iData < 0 || iData > iComp) r.fail('main.css must import why-edge-data.css before components.css');
// Task 8E (MASTER v1.17 §5.2.2, R3): section-edge-data. The section edge masks come from ONE generated file that must
// equal what make-section-edges.mjs builds, imported before components.css; no mask in components.css is written inline
// as a data: URI any more (every edge shape reads --edge-*), and at most 2 --edge-* shapes exist.
const secGen = join(dirname(fileURLToPath(import.meta.url)), 'make-section-edges.mjs');
const secCss = read(join(CSS_DIR, 'section-edge-data.css'));
if (!/export function buildCss\b/.test(read(secGen) ?? '')) r.fail('section-edge-data: make-section-edges.mjs exports no buildCss()');
else if (secCss === null) r.fail('section-edge-data: assets/css/section-edge-data.css missing (run node for-claude/scripts/make-section-edges.mjs)');
else {
  const { buildCss } = await import(pathToFileURL(secGen).href);
  if (buildCss() !== secCss.replace(/\r\n/g, '\n')) r.fail('section-edge-data: assets/css/section-edge-data.css is stale or hand-edited; run node for-claude/scripts/make-section-edges.mjs');
  const n = (secCss.match(/^\s*--edge-[\w-]+\s*:/gm) || []).length;
  if (n < 1 || n > 2) r.fail(`section-edge-data: ${n} --edge-* shapes (want 1–2, R3 max 2 different edge shapes)`);
}
const iSec = mainCss.indexOf('section-edge-data.css');
if (iSec < 0 || iSec > iComp) r.fail('main.css must import section-edge-data.css before components.css');
const compCss = (read(join(CSS_DIR, 'components.css')) ?? '').replace(/\/\*[\s\S]*?\*\//g, '');
if (/\.hero::after\s*\{[^}]*mask\s*:\s*url\(/.test(compCss)) r.fail('section-edge-data: .hero::after still writes its wave inline; use var(--edge-wave)');

const motion = read(join(CSS_DIR, 'motion.css'));
if (motion !== null && motion.trim() !== '') r.fail('motion.css must stay empty in Phase 0');

r.note(`${files.length} CSS file(s) scanned`);
r.done();
