// check-tokens: no raw colors outside primitives.css, no literal font families
// outside semantic.css, never `transition: all`. (Plan Task 1 Step 3; MASTER §7.3 rule 1.)
import { join } from 'node:path';
import { CSS_DIR, cssFiles, read, reporter } from './lib.mjs';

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
    if (file !== 'semantic.css') {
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

const motion = read(join(CSS_DIR, 'motion.css'));
if (motion !== null && motion.trim() !== '') r.fail('motion.css must stay empty in Phase 0');

r.note(`${files.length} CSS file(s) scanned`);
r.done();
