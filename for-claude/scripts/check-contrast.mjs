// check-contrast: resolves semantic tokens to primitive hex from the real CSS files
// and checks WCAG 2.2 contrast for the pair list in plan Task 1 Step 3.
// Option B = :root values. Option A = :root overlaid with the [data-cta="a"] block.
import { join } from 'node:path';
import { CSS_DIR, read, reporter } from './lib.mjs';

const r = reporter('check-contrast');

/** Parse flat `selector { decls }` blocks into [{ selector, props: Map }]. */
function parseBlocks(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocks = [];
  for (const m of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const props = new Map();
    for (const d of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);?/g)) props.set(d[1], d[2].trim());
    blocks.push({ selector: m[1].trim(), props });
  }
  return blocks;
}

const primCss = read(join(CSS_DIR, 'primitives.css'));
const semCss = read(join(CSS_DIR, 'semantic.css'));
if (!primCss) r.fail('missing assets/css/primitives.css');
if (!semCss) r.fail('missing assets/css/semantic.css');
if (!primCss || !semCss) r.done();

const rootMap = new Map();
for (const b of [...parseBlocks(primCss), ...parseBlocks(semCss)]) {
  if (b.selector === ':root') for (const [k, v] of b.props) rootMap.set(k, v);
}
const optionABlock = parseBlocks(semCss).find((b) => b.selector.includes('data-cta="a"'));
if (!optionABlock) r.fail('semantic.css has no [data-cta="a"] override block');
const optionAMap = new Map([...rootMap, ...(optionABlock ? optionABlock.props : [])]);

function resolveHex(map, token, seen = new Set()) {
  if (seen.has(token)) return null;
  seen.add(token);
  const value = map.get(token);
  if (!value) return null;
  const hex = value.match(/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/);
  if (hex) return hex[1].length === 3 ? '#' + [...hex[1]].map((c) => c + c).join('') : value;
  const ref = value.match(/^var\((--[\w-]+)\)$/);
  return ref ? resolveHex(map, ref[1], seen) : null;
}

function luminance(hex) {
  const [R, G, B] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function ratio(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const SURFACES = ['--color-bg', '--color-surface', '--color-surface-warm', '--color-surface-tint', '--color-surface-soft'];
const pairs = [];
for (const fg of ['--color-text', '--color-text-strong-2', '--color-text-muted', '--color-text-accent']) {
  for (const bg of SURFACES) pairs.push({ fg, bg, min: 4.5, option: 'B' });
}
for (const option of ['B', 'A']) {
  pairs.push({ fg: '--color-on-action', bg: '--color-action', min: 4.5, option });
  pairs.push({ fg: '--color-on-action', bg: '--color-action-hover', min: 4.5, option });
}
for (const bg of ['--color-bg', '--color-surface', '--color-surface-tint']) {
  pairs.push({ fg: '--color-display-accent', bg, min: 3.0, option: 'B' });
}
// Task 7E: text on the apricot Why band (rendered-pixel checks live in layout-check)
for (const fg of ['--color-text', '--color-text-strong-2', '--color-text-muted', '--color-text-accent']) {
  pairs.push({ fg, bg: '--color-surface-apricot', min: 4.5, option: 'B' });
}
pairs.push({ fg: '--color-focus', bg: '--color-surface-apricot', min: 3.0, option: 'B' });
// Task 8A-1: heading text on the marker highlight, soft-pill text on its hover fill, focus ring next to the pill
pairs.push({ fg: '--color-text', bg: '--color-highlight', min: 4.5, option: 'B' });
pairs.push({ fg: '--color-text-accent', bg: '--color-highlight', min: 4.5, option: 'B' });
pairs.push({ fg: '--color-focus', bg: '--color-highlight', min: 3.0, option: 'B' });
// Task 8A-2: heading text on the apricot-300 heading marker (MASTER v1.11 §4.2.2)
pairs.push({ fg: '--color-text', bg: '--color-heading-mark', min: 4.5, option: 'B' });
for (const fg of ['--color-border-strong', '--color-focus', '--color-rating']) {
  for (const bg of SURFACES) pairs.push({ fg, bg, min: 3.0, option: 'B' });
}

let lowest = null;
for (const p of pairs) {
  const map = p.option === 'A' ? optionAMap : rootMap;
  const fgHex = resolveHex(map, p.fg);
  const bgHex = resolveHex(map, p.bg);
  const label = `[${p.option}] ${p.fg} on ${p.bg}`;
  if (!fgHex || !bgHex) {
    r.fail(`${label}: cannot resolve to hex (${fgHex ?? p.fg} / ${bgHex ?? p.bg})`);
    continue;
  }
  const value = ratio(fgHex, bgHex);
  if (process.argv.includes('--verbose')) r.note(`${label}: ${fgHex} on ${bgHex} = ${value.toFixed(2)} (min ${p.min})`);
  if (value < p.min) r.fail(`${label}: ${value.toFixed(2)} < ${p.min}`);
  if (!lowest || value / p.min < lowest.margin) lowest = { label, value, min: p.min, margin: value / p.min };
}

if (lowest) r.note(`${pairs.length} pairs checked; tightest: ${lowest.label} = ${lowest.value.toFixed(2)} (min ${lowest.min})`);
r.done();
