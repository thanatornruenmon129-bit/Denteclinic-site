// Shared helpers for the Phase 0 check scripts. Node built-ins only.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// CHECK_ROOT lets a self-test point the checks at a mutated copy in for-claude/scratch/.
export const ROOT = process.env.CHECK_ROOT
  ? resolve(process.env.CHECK_ROOT)
  : resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const CSS_DIR = join(ROOT, 'assets', 'css');

export function read(path) {
  return existsSync(path) ? readFileSync(path, 'utf8') : null;
}

export function cssFiles() {
  if (!existsSync(CSS_DIR)) return [];
  return readdirSync(CSS_DIR).filter((f) => f.endsWith('.css')).sort();
}

/** Collects failure messages and prints a result. Exit code 1 on any failure. */
export function reporter(name) {
  const fails = [];
  const notes = [];
  return {
    fail: (msg) => fails.push(msg),
    note: (msg) => notes.push(msg),
    done() {
      for (const n of notes) console.log(`  ${n}`);
      for (const f of fails) console.log(`  FAIL: ${f}`);
      console.log(fails.length ? `${name}: FAIL (${fails.length})` : `${name}: PASS`);
      process.exit(fails.length ? 1 : 0);
    },
  };
}

// Phase 2 (P2-A2, MASTER v1.34 §7.7): what moves in a stylesheet stands inside @media (prefers-reduced-motion: no-preference).
// → the lines that move something outside of it: @keyframes, animation, smooth scrolling, a transition of more than colours.
const COLOR_ONLY = new Set(['color', 'background-color', 'border-color', 'outline-color', 'outline', 'text-decoration-color']);
export function motionOutside(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/"[^"\n]*"/g, (t) => `"${' '.repeat(t.length - 2)}"`);
  const found = [], open = [];
  let from = 0;
  const judge = (part, at) => {
    if (open.some((h) => /@media[^{]*\(prefers-reduced-motion\s*:\s*no-preference\)/.test(h))) return;
    const line = text.slice(0, at + part.length - part.trimStart().length).split('\n').length, d = part.trim();
    if (/^@keyframes\b/.test(d)) found.push({ line, what: 'animation', text: d });
    if (/^animation(-name)?\s*:/.test(d) && !/:\s*none\b/.test(d)) found.push({ line, what: 'animation', text: d });
    if (/^scroll-behavior\s*:\s*smooth/.test(d)) found.push({ line, what: 'smooth scrolling', text: d });
    const t = /^transition(?:-property)?\s*:\s*([\s\S]*)/.exec(d);
    if (t && !/^(none|0s?)$/.test(t[1].trim())) {
      const bad = t[1].replace(/\([^()]*\)/g, '').split(',').map((p) => p.trim().split(/\s+/)[0]).filter((p) => !COLOR_ONLY.has(p));
      if (bad.length) found.push({ line, what: `transition of ${bad.join(', ')}`, text: d });
    }
  };
  for (let i = 0; i < text.length; i++) {
    if (!'{};'.includes(text[i])) continue;
    judge(text.slice(from, i), from);
    if (text[i] === '{') open.push(text.slice(from, i));
    if (text[i] === '}') open.pop();
    from = i + 1;
  }
  return found;
}
// 2026-12-29: @keyframes inside a style rule are dropped by the browser without a word (the sun of /dentists/ stood still). They may
// stand only at the top or inside @layer, @media, @supports and @container.
export function nestedKeyframes(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/"[^"\n]*"/g, (t) => `"${' '.repeat(t.length - 2)}"`);
  const found = [], open = [];
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    if (!'{};'.includes(text[i])) continue;
    const head = text.slice(from, i).trim();
    if (text[i] === '{') {
      const rule = open.find((h) => !/^@(layer|media|supports|container)\b/.test(h));
      if (/^@(-webkit-)?keyframes\b/.test(head) && rule) found.push({ line: text.slice(0, i).split('\n').length, text: head, rule });
      open.push(head);
    }
    if (text[i] === '}') open.pop();
    from = i + 1;
  }
  return found;
}
// The same for a script: one that animates or scrolls smoothly must ask for prefers-reduced-motion.
export const scriptMoves = (js) => /requestAnimationFrame|\.animate\(|behavior\s*:\s*['"]smooth['"]/.test(js) && !/prefers-reduced-motion/.test(js);
