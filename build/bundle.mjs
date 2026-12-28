// Task 10 (P1-A18): the built site has one stylesheet and one script; the sources in assets/ stay as they are. Node built-ins only.
// Both readers know only what the sources use. What they do not know stops the build instead of changing its meaning.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Splits a text into [kind, text] parts: 'string', 'comment' or 'code'. lineComments: // comments too (JS).
function parts(src, lineComments) {
  const out = [];
  let code = '';
  const push = (kind, text) => { if (code) out.push(['code', code]); code = ''; out.push([kind, text]); };
  for (let i = 0; i < src.length;) {
    const c = src[i], two = src.slice(i, i + 2);
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      if (src[j] !== c) throw new Error(`bundle: a string is not closed: ${src.slice(i, i + 40)}`);
      push('string', src.slice(i, j + 1));
      i = j + 1;
    } else if (two === '/*') {
      const end = src.indexOf('*/', i + 2);
      if (end < 0) throw new Error(`bundle: a comment is not closed: ${src.slice(i, i + 40)}`);
      push('comment', src.slice(i, end + 2));
      i = end + 2;
    } else if (lineComments && two === '//') {
      const end = src.indexOf('\n', i);
      push('comment', src.slice(i, end < 0 ? src.length : end));
      i = end < 0 ? src.length : end;
    } else if (lineComments && c === '`') throw new Error('bundle: template literals are not supported in main.js');
    else if (lineComments && c === '/' && /(?:^|[(,=:[!&|?{};+\-*%<>~^]|\breturn)\s*$/.test(code || (out.at(-1)?.[0] === 'string' ? 'x' : ''))) {
      throw new Error(`bundle: regular expressions are not supported in main.js: ${src.slice(i, i + 40)}`);
    } else { code += c; i += 1; }
  }
  if (code) out.push(['code', code]);
  return out;
}

// A space before ":" stays (".a :hover" is not ".a:hover"), and so do the spaces inside calc() and around ">" and "and".
export function minifyCss(src) {
  const held = [];
  const text = parts(src, false).map(([kind, t]) => {
    if (kind === 'comment') return ' ';
    if (kind === 'string') { held.push(t); return `\u0001${held.length - 1}\u0001`; }
    if (/url\(\s*[^\s)]/i.test(t)) throw new Error(`bundle: write url("…") with quotes: ${/url\(.{0,40}/i.exec(t)[0]}`);
    return t;
  }).join('');
  return text
    .replace(/\s+/g, ' ')
    .replace(/ ?([{};,]) ?/g, '$1')
    .replace(/: /g, ':')
    .replace(/;+\}/g, '}')
    .trim()
    .replace(/\u0001(\d+)\u0001/g, (_, i) => held[Number(i)]);
}

// P2-A2b: only the frozen Phase 0 page (index.html in the project root) uses these; it loads the sources, the site leaves them out.
const PHASE0_ONLY = new Set(['phase0.css', 'why-edge-data.css']);

// main.css holds the layer order and the imports, nothing else.
export function bundleCss(dir) {
  const read = (f) => readFileSync(join(dir, f), 'utf8');
  const source = (f) => {
    const css = minifyCss(read(f));
    if (/@import/i.test(css)) throw new Error(`bundle: ${f} has an @import; only main.css may import`);
    return css;
  };
  let rest = minifyCss(read('main.css')), out = '';
  while (rest) {
    const layers = /^@layer [\w, -]+;?/.exec(rest);
    const load = /^@import url\("([\w-]+\.css)"\)(?: layer\(([\w-]+)\))?(?:;|$)/.exec(rest);
    if (!layers && !load) throw new Error(`bundle: main.css may hold only the layer order and imports, found: ${rest.slice(0, 60)}`);
    if (layers) out += layers[0];
    else if (PHASE0_ONLY.has(load[1])) out += '';
    else out += load[2] ? `@layer ${load[2]}{${source(load[1])}}` : source(load[1]);
    rest = rest.slice((layers ?? load)[0].length);
  }
  return `${out}${existsSync(join(dir, 'motion.css')) ? source('motion.css') : ''}\n`;   // after everything (MASTER §7.7)
}

// Comments, indents and empty lines go. A line break goes only after a sign that cannot end a statement or already has.
export function minifyJs(src) {
  const held = [];
  const text = parts(src, true).map(([kind, t]) => {
    if (kind === 'comment') return t.includes('\n') ? '\n' : ' ';
    if (kind === 'string') { held.push(t); return `\u0001${held.length - 1}\u0001`; }
    return t;
  }).join('');
  return `${text
    .replace(/[ \t\r]*\n\s*/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/([{;,(])\n/g, '$1')
    .trim()
    .replace(/\u0001(\d+)\u0001/g, (_, i) => held[Number(i)])}\n`;
}
