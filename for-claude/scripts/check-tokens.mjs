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
  });
}

r.note(`${files.length} CSS file(s) scanned`);
r.done();
