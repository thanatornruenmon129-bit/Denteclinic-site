// P2-A5: writes the still water under the hero, templates/partials/tide.html, from the formula in assets/js/home.js (tide:start … tide:end):
// the same shape home.js draws at its first moment, on 1440px. Phones show it 840px wide (components.css), which gives their wave length.
// Usage: node for-claude/scripts/make-tide.mjs [--check]   (--check: only compares, exit 1 when the file is old)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..'), file = join(root, 'templates/partials/tide.html');
const text = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const part = /\/\/ tide:start[^\n]*\n([\s\S]*?)\/\/ tide:end/.exec(text(join(root, 'assets/js/home.js')))[1];
const { SHEETS, REST, DEEP, STILL, length, ripple } = new Function('clamp', `${part}; return { SHEETS, REST, DEEP, STILL, length, ripple };`)((v, a, b) => Math.max(a, Math.min(b, v)));
const W = 1440, H = 102, k = 2 * Math.PI / length(W);
const path = (s) => {
  let d = `M0 ${H}`;
  for (let x = 0; x <= W; x += 24) d += `L${x} ${(H - 2 - REST - s[2] - DEEP * s[3] * ripple(s, x, k, STILL, 0)).toFixed(1)}`;
  return `${d}L${W} ${H}Z`;
};
const html = `      <!-- P2-A5: the water at the lower edge of the hero, still. Written by for-claude/scripts/make-tide.mjs, never by hand; home.js lets it flow -->
      <div class="tide" aria-hidden="true"><svg class="tide__still" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" focusable="false">${['back', 'middle', 'front'].map((n, i) => `<path class="tide__${n}" d="${path(SHEETS[i])}"/>`).join('')}</svg></div>
`;
if (process.argv.includes('--check')) {
  let old = '';
  try { old = text(file); } catch { /* not there yet */ }
  if (old !== html) { console.error('templates/partials/tide.html is old: node for-claude/scripts/make-tide.mjs'); process.exit(1); }
} else { writeFileSync(file, html); console.log(`tide.html written, ${html.length} bytes`); }
