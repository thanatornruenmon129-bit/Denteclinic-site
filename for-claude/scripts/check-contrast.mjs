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
// Task 8B-2 (MASTER v1.14): hero-only overrides live in a `.hero` block of semantic.css ([H] = :root overlaid with it)
const heroBlock = parseBlocks(semCss).find((b) => b.selector === '.hero');
if (!heroBlock) r.fail('semantic.css has no .hero override block (Task 8B-2: hero display accent + blobs)');
const heroMap = new Map([...rootMap, ...(heroBlock ? heroBlock.props : [])]);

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
// Task 8B-2 (MASTER v1.14): orange-800 text on the yellow pill / promotion badge, brown text on it, focus ring next to it;
// the hero display line on the hero band; the service icons on each warm tint (non-text ≥ 3:1)
pairs.push({ fg: '--color-text-accent', bg: '--color-accent-spot', min: 4.5, option: 'B' });
pairs.push({ fg: '--color-text', bg: '--color-accent-spot', min: 4.5, option: 'B' });
pairs.push({ fg: '--color-focus', bg: '--color-accent-spot', min: 3.0, option: 'B' });
for (const bg of ['--color-surface-tint', '--color-bg', '--color-surface']) pairs.push({ fg: '--color-display-accent', bg, min: 3.0, option: 'H' });
pairs.push({ fg: '--color-on-action', bg: '--color-action', min: 4.5, option: 'H' });
for (let i = 1; i <= 7; i++) pairs.push({ fg: '--color-text-accent', bg: `--color-service-tint-${i}`, min: 3.0, option: 'B' });
// pinned values (MASTER v1.14 §3.2.2): the chosen colours, so a token typo cannot pass on contrast alone
for (const [token, map, hex] of [['--color-action', rootMap, '#BF4A0A'], ['--color-action-hover', rootMap, '#A0400C'], ['--color-heading-mark', rootMap, '#FFDA5C'],
  ['--color-accent-spot', rootMap, '#FFDA5C'], ['--color-highlight', rootMap, '#FFE58F'], ['--color-display-accent', heroMap, '#DC5A10'], ['--color-decor-soft', heroMap, '#FFC197'],
  ...['#FFDFC8', '#FFEAB0', '#FFD6C8', '#FFE3D3', '#FFE2A8', '#FFD8E0', '#F8E2C6'].map((h, i) => [`--color-service-tint-${i + 1}`, rootMap, h])]) {
  const got = resolveHex(map, token);
  if (!got || got.toUpperCase() !== hex) r.fail(`8B-2 value: ${token}${map === heroMap ? ' (.hero)' : ''} = ${got ?? 'unresolved'} (want ${hex})`);
}
for (const fg of ['--color-border-strong', '--color-focus', '--color-rating']) {
  for (const bg of SURFACES) pairs.push({ fg, bg, min: 3.0, option: 'B' });
}
// Task 8D-A (MASTER v1.16 §5.2.2): the warm brown journey path on the First visit band (cream-50) and the white cards
// (non-text ≥ 3:1), pinned to brown-500.
// P2-A2: brown-600 (was brown-500), and the coloured cards of the steps with their text.
for (const bg of ['--color-bg', '--color-surface', '--color-surface-tint', '--color-step-1', '--color-step-2', '--color-step-3']) pairs.push({ fg: '--color-path', bg, min: 3.0, option: 'B' });
for (const bg of ['--color-step-1', '--color-step-2', '--color-step-3']) pairs.push({ fg: '--color-text', bg, min: 4.5, option: 'B' });
{ const got = resolveHex(rootMap, '--color-path'); if (!got || got.toUpperCase() !== '#6B4E3A') r.fail(`8D value: --color-path = ${got ?? 'unresolved'} (want #6B4E3A)`); }
// P2-A2: braces stage and play corner (before P2-A6 the dentists stage too): white on the orange marks (non-text), orange lines on white, focus ring on the peach grounds.
pairs.push({ fg: '--color-surface', bg: '--color-stage-accent', min: 3.0, option: 'B' });
pairs.push({ fg: '--color-stage-accent', bg: '--color-surface', min: 3.0, option: 'B' });
for (const bg of ['--color-stage-sheet', '--color-stage-water']) pairs.push({ fg: '--color-focus', bg, min: 3.0, option: 'B' });
// P2-A6: /dentists/: heading, names and focus ring on the ground of each dentist and on a petal that drifts behind them; line icons on the
// ground, arrows, and the ring of the chosen portrait against white and every ground (non-text)
for (let i = 1; i <= 7; i++) {
  for (const fg of ['--color-text', '--color-person-name', '--color-focus']) pairs.push({ fg, bg: `--color-person-ground-${i}`, min: 4.5, option: 'B' });
  pairs.push({ fg: '--color-person-ring', bg: `--color-person-ground-${i}`, min: 3.0, option: 'B' });
}
for (let i = 1; i <= 3; i++) for (const fg of ['--color-text', '--color-person-name']) pairs.push({ fg, bg: `--color-petal-${i}`, min: 3.0, option: 'B' });   // only heading and name have no paper of their own: 32px bold and more
pairs.push({ fg: '--color-surface', bg: '--color-person-name', min: 4.5, option: 'B' });
// P2-A2b: the opening hours on the torn strips
pairs.push({ fg: '--color-paper-number', bg: '--color-surface', min: 4.5, option: 'B' });
// P2-A5: white text on the green booking button
pairs.push({ fg: '--color-surface', bg: '--color-go', min: 4.5, option: 'B' });
// P2-A5: the promotion card: text and focus ring on it and on its shapes, its button on it, white on the button
for (const bg of ['--color-promo', '--color-promo-light', '--color-accent-spot']) for (const fg of ['--color-text', '--color-focus']) pairs.push({ fg, bg, min: 4.5, option: 'B' });
pairs.push({ fg: '--color-promo-button', bg: '--color-promo', min: 3.0, option: 'B' });
pairs.push({ fg: '--color-surface', bg: '--color-promo-button', min: 4.5, option: 'B' });
// Pao, 31 Dec: /faq/: titles, topic buttons and focus ring on the coloured panels; the open sign; the second light shape of /promotions/ is tint 2
for (let i = 1; i <= 7; i++) for (const fg of ['--color-text', '--color-focus']) pairs.push({ fg, bg: `--color-service-tint-${i}`, min: 4.5, option: 'B' });
pairs.push({ fg: '--color-promo-button', bg: '--color-accent-spot', min: 3.0, option: 'B' });
pairs.push({ fg: '--color-promo-button', bg: '--color-service-tint-2', min: 3.0, option: 'B' });
// (The 8D "โปรเด่น" ribbon, brown-900 on --color-accent-spot, is already covered by the 8B-2 pair above.)

let lowest = null;
for (const p of pairs) {
  const map = p.option === 'A' ? optionAMap : p.option === 'H' ? heroMap : rootMap;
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
