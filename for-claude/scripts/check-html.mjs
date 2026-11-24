// check-html: structural, accessibility and copy rules on index.html
// (plan Task 1 Step 3; MASTER §7.2, §7.4, §4.2.4, §8.1). Later tasks append checks below.
import { join } from 'node:path';
import { ROOT, read, reporter } from './lib.mjs';

const r = reporter('check-html');
const html = read(join(ROOT, 'index.html'));
if (html === null) {
  r.fail('index.html does not exist');
  r.done();
}

// ---------- minimal HTML tree builder (no dependencies) ----------
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const RAW_TEXT = new Set(['script', 'style']);

function parseAttrs(src) {
  const attrs = {};
  for (const m of src.matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
    attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  }
  return attrs;
}

function parse(src) {
  const root = { tag: '#root', attrs: {}, children: [], parent: null };
  let cur = root;
  const re = /<!--[\s\S]*?-->|<!doctype[^>]*>|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;
  let last = 0;
  let m;
  while ((m = re.exec(src))) {
    if (m.index > last) cur.children.push({ text: src.slice(last, m.index) });
    last = re.lastIndex;
    if (!m[2]) continue; // comment or doctype
    const tag = m[2].toLowerCase();
    if (m[1]) {
      let n = cur;
      while (n && n.tag !== tag) n = n.parent;
      if (n && n.parent) cur = n.parent;
      continue;
    }
    const el = { tag, attrs: parseAttrs(m[3]), children: [], parent: cur };
    cur.children.push(el);
    if (RAW_TEXT.has(tag)) {
      const end = src.toLowerCase().indexOf(`</${tag}`, last);
      const stop = end === -1 ? src.length : end;
      el.children.push({ text: src.slice(last, stop), raw: true });
      re.lastIndex = last = stop;
    } else if (!VOID.has(tag) && !m[3].trim().endsWith('/')) {
      cur = el;
    }
  }
  if (last < src.length) cur.children.push({ text: src.slice(last) });
  return root;
}

const doc = parse(html);

function* walk(node) {
  for (const c of node.children) {
    if (c.tag) {
      yield c;
      yield* walk(c);
    }
  }
}
const all = (pred) => [...walk(doc)].filter(pred);
const hasClass = (el, cls) => (el.attrs.class ?? '').split(/\s+/).includes(cls);
const text = (el) =>
  el.children.map((c) => (c.tag ? (c.tag === 'img' ? c.attrs.alt ?? '' : text(c)) : c.raw ? '' : c.text)).join('');
const label = (el) => `<${el.tag}${el.attrs.class ? ` class="${el.attrs.class}"` : ''}${el.attrs.id ? ` id="${el.attrs.id}"` : ''}>`;

// ---------- Task 1 checks ----------

// Exactly one <h1>.
const h1s = all((e) => e.tag === 'h1');
if (h1s.length !== 1) r.fail(`expected exactly one <h1>, found ${h1s.length}`);

// <html lang="th">.
const htmlEl = all((e) => e.tag === 'html')[0];
if (!htmlEl || htmlEl.attrs.lang !== 'th') r.fail('<html lang="th"> missing');

// First focusable element is .skip-link.
const isFocusable = (e) =>
  (e.tag === 'a' && 'href' in e.attrs) ||
  (['button', 'select', 'textarea', 'iframe', 'summary'].includes(e.tag) && !('disabled' in e.attrs)) ||
  (e.tag === 'input' && e.attrs.type !== 'hidden' && !('disabled' in e.attrs)) ||
  ('tabindex' in e.attrs && Number(e.attrs.tabindex) >= 0);
const firstFocusable = all(isFocusable)[0];
if (!firstFocusable || !hasClass(firstFocusable, 'skip-link')) {
  r.fail(`first focusable element is not .skip-link (found ${firstFocusable ? label(firstFocusable) : 'none'})`);
}

// Every <img> has alt, width and height.
for (const img of all((e) => e.tag === 'img')) {
  for (const a of ['alt', 'width', 'height']) {
    if (!(a in img.attrs)) r.fail(`<img src="${img.attrs.src ?? ''}"> missing ${a}`);
  }
}

// Every <button>/<a> has an accessible name (text, img alt, aria-label or aria-labelledby).
for (const el of all((e) => e.tag === 'a' || e.tag === 'button')) {
  const name = text(el).trim() || (el.attrs['aria-label'] ?? '').trim() || (el.attrs['aria-labelledby'] ?? '').trim();
  if (!name) r.fail(`${label(el)} has no text and no aria-label`);
}

// Heading levels never skip (first heading is h1; each next heading at most one level deeper).
let prevLevel = 0;
for (const h of all((e) => /^h[1-6]$/.test(e.tag))) {
  const level = Number(h.tag[1]);
  if (level > prevLevel + 1) r.fail(`heading level skips: <h${prevLevel || '-'}> → <${h.tag}> "${text(h).trim().slice(0, 40)}"`);
  prevLevel = level;
}

// Spelling + banned copy (MASTER §4.2.4, §8.1 rule 4). Scans the file without HTML comments.
const visible = html.replace(/<!--[\s\S]*?-->/g, '');
const BANNED = [
  'โปรโมชั่น',
  'ดีที่สุด', 'อันดับ 1', 'อันดับ1', 'ที่เดียวในไทย', 'หายขาด', 'ไม่เจ็บแน่นอน', 'ไม่เจ็บ 100%', 'ไม่เจ็บ100%',
  'ราคาถูกที่สุด', 'ล้ำสมัยที่สุด', 'นวัตกรรมใหม่ล่าสุด', 'สะอาดที่สุด',
  // English equivalents
  'the best', 'best in', 'no. 1', 'no.1', 'number one', 'only in thailand', 'permanent cure', 'completely cured',
  'cured forever', 'painless guaranteed', 'guaranteed painless', '100% painless', 'cheapest', 'most advanced',
  'latest innovation', 'cleanest',
];
const lower = visible.toLowerCase();
for (const phrase of BANNED) {
  if (lower.includes(phrase.toLowerCase())) r.fail(`banned / misspelled copy: "${phrase}"`);
}

// data-ph="sample" elements carry a visible .sample-badge descendant.
for (const el of all((e) => e.attrs['data-ph'] === 'sample')) {
  if (![...walk(el)].some((d) => hasClass(d, 'sample-badge'))) r.fail(`${label(el)} data-ph="sample" has no .sample-badge`);
}

r.note(`${all(() => true).length} elements parsed`);
r.done();
