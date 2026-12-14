// Task P1-A5 (Phase 1 Task 2a): normalised header / <main> / footer HTML, saved from the Phase 0 page and compared with
// the built page. Normalised = every whitespace run collapsed to one space. The comparison is a token diff (tags and
// text runs); the language switcher (<p class="lang-switch">…</p>, Pao 2026-12-14) is the only allowed difference and is
// listed apart. Exit 1 if any other difference remains.
// Usage: node for-claude/scripts/p1-a5-regions.mjs save [index.html]       → for-claude/scratch/p1-a5-phase0-regions.html
//        node for-claude/scripts/p1-a5-regions.mjs diff [dist/index.html]  → prints every difference
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SAVED = join(root, 'for-claude', 'scratch', 'p1-a5-phase0-regions.html');
const [mode, file] = process.argv.slice(2);

function regions(html) {
  const out = [];
  for (const re of [/<header class="site-header"[\s\S]*?<\/header>/, /<main id="main">[\s\S]*?<\/main>/, /<footer class="site-footer">[\s\S]*?<\/footer>\s*(?=<nav class="action-bar")/]) {
    const m = re.exec(html);
    if (!m) throw new Error(`region not found: ${re}`);
    out.push(m[0].replace(/\s+/g, ' ').trim());
  }
  return out.join('\n');
}

const tokens = (s) => s.match(/<!--[\s\S]*?-->|<[^>]+>|[^<]+/g) ?? [];

// Longest common subsequence diff on tokens → list of { op: '-'|'+', text, at }.
function diff(a, b) {
  const n = a.length, m = b.length, w = m + 1;
  const L = new Int32Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
    L[i * w + j] = a[i] === b[j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1]);
  }
  const ops = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { i++; j++; continue; }
    if (j < m && (i === n || L[i * w + j + 1] >= L[(i + 1) * w + j])) ops.push({ op: '+', text: b[j], at: j++ });
    else ops.push({ op: '-', text: a[i], at: i++ });
  }
  return ops;
}

if (mode === 'save') {
  writeFileSync(SAVED, regions(readFileSync(resolve(root, file ?? 'index.html'), 'utf8')));
  console.log(`saved ${SAVED}`);
} else if (mode === 'diff') {
  const before = readFileSync(SAVED, 'utf8');
  const after = regions(readFileSync(resolve(root, file ?? 'dist/index.html'), 'utf8'));
  const tb = tokens(after);
  // Token indices inside the language switcher paragraph (allowed difference).
  const inSwitch = new Set();
  for (let k = 0; k < tb.length; k++) {
    if (!/^<p class="lang-switch"/.test(tb[k])) continue;
    let depth = 0;
    for (let e = k; e < tb.length; e++) {
      inSwitch.add(e);
      if (/^<p[\s>]/.test(tb[e])) depth++;
      if (tb[e] === '</p>' && --depth === 0) { if (/^\s+$/.test(tb[e + 1] ?? '')) inSwitch.add(e + 1); break; }
    }
  }
  const ops = diff(tokens(before), tb);
  const allowed = ops.filter((o) => o.op === '+' && inSwitch.has(o.at));
  const other = ops.filter((o) => !(o.op === '+' && inSwitch.has(o.at)));
  console.log(`allowed (language switcher): ${allowed.length} tokens: ${allowed.map((o) => o.text).join('')}`);
  for (const o of other) console.log(`${o.op} ${JSON.stringify(o.text.slice(0, 300))}`);
  console.log(`regions: ${other.length} other ${other.length === 1 ? 'difference' : 'differences'}${other.length ? '' : ' (PASS)'}`);
  process.exit(other.length ? 1 : 0);
} else {
  console.error('usage: node for-claude/scripts/p1-a5-regions.mjs save|diff [file]');
  process.exit(2);
}
