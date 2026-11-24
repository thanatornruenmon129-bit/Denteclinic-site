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
  // project copy rules (Pao, Task 3): no "covers everything" promises
  'ครอบคลุมทุก',
];
const lower = visible.toLowerCase();
for (const phrase of BANNED) {
  if (lower.includes(phrase.toLowerCase())) r.fail(`banned / misspelled copy: "${phrase}"`);
}

// data-ph="sample" and data-ph="list" elements carry a visible .sample-badge descendant.
for (const el of all((e) => ['sample', 'list'].includes(e.attrs['data-ph']))) {
  if (![...walk(el)].some((d) => hasClass(d, 'sample-badge'))) r.fail(`${label(el)} data-ph="${el.attrs['data-ph']}" has no .sample-badge`);
}

// ---------- Task 2 checks (header, hero, action bar, script loading) ----------
const within = (root, pred) => [...walk(root)].filter(pred);
const byClass = (root, cls) => within(root, (e) => hasClass(e, cls));
const header = all((e) => e.tag === 'header' && hasClass(e, 'site-header'))[0];
const hero = all((e) => hasClass(e, 'hero'))[0];

// Header has a link/button whose text contains จองคิว.
if (!header) r.fail('no <header class="site-header">');
else if (!within(header, (e) => (e.tag === 'a' || e.tag === 'button') && text(e).includes('จองคิว')).length) {
  r.fail('header has no link/button with text "จองคิว"');
}

// Hero H1 contains both lines.
const h1Text = h1s[0] ? text(h1s[0]) : '';
for (const part of ['รอยยิ้มที่ดี', 'เริ่มต้นจากความใส่ใจ']) {
  if (!h1Text.includes(part)) r.fail(`hero <h1> does not contain "${part}"`);
}

// Exactly one .btn-primary inside .hero.
if (!hero) r.fail('no .hero section');
else {
  const n = byClass(hero, 'btn-primary').length;
  if (n !== 1) r.fail(`expected exactly one .btn-primary inside .hero, found ${n}`);
}

// .action-bar exists with 3 items (links).
const bar = all((e) => hasClass(e, 'action-bar'))[0];
if (!bar) r.fail('no .action-bar');
else {
  const n = within(bar, (e) => e.tag === 'a' || e.tag === 'button').length;
  if (n !== 3) r.fail(`.action-bar should have 3 items, found ${n}`);
  if (bar.tag !== 'nav' || !bar.attrs['aria-label']) r.fail('.action-bar should be a <nav> with aria-label');
}

// Header details from plan Task 2 Step 2.
if (header) {
  const nav = within(header, (e) => e.tag === 'nav')[0];
  const navLinks = nav ? within(nav, (e) => e.tag === 'a') : [];
  if (navLinks.length !== 7) r.fail(`header nav should have 7 links, found ${navLinks.length}`);
  const current = navLinks.filter((a) => a.attrs['aria-current'] === 'page');
  if (current.length !== 1) r.fail(`header nav should have exactly one aria-current="page", found ${current.length}`);
  const toggle = within(header, (e) => e.tag === 'button' && 'aria-expanded' in e.attrs)[0];
  if (!toggle) r.fail('header has no menu <button aria-expanded>');
  else if (!toggle.attrs['aria-controls'] || !all((e) => e.attrs.id === toggle.attrs['aria-controls']).length) {
    r.fail('menu button aria-controls does not point to an existing id');
  }
  const line = within(header, (e) => e.attrs['aria-label'] === 'แชท LINE @dente')[0];
  if (!line) r.fail('header has no LINE button with aria-label="แชท LINE @dente"');
  else if (!('data-ph' in line.attrs)) r.fail('header LINE button lacks data-ph');
}

// Logo: pre-resized PNGs with 1x/2x srcset, never the 1932px original.
const logo = all((e) => e.tag === 'img' && e.attrs.alt === 'Dente Clinic')[0];
if (!logo) r.fail('no logo <img alt="Dente Clinic">');
else if (!/dente-logo-120\.png/.test(logo.attrs.src ?? '') || !/dente-logo-240\.png\s+2x/.test(logo.attrs.srcset ?? '')) {
  r.fail('logo must use dente-logo-120.png with srcset "dente-logo-240.png 2x"');
}
if (/dente-logo\.jpg/.test(visible)) r.fail('index.html references the 1932px original dente-logo.jpg');

// Trust chips: max 3, each label ≤ 18 characters, group marked data-ph="sample".
const chips = hero ? byClass(hero, 'chip') : [];
if (chips.length === 0 || chips.length > 3) r.fail(`hero should have 1–3 .chip, found ${chips.length}`);
for (const c of chips) {
  const len = [...text(c).trim()].length;
  if (len > 18) r.fail(`chip "${text(c).trim()}" is ${len} characters (max 18)`);
  let n = c;
  while (n && n.attrs?.['data-ph'] !== 'sample') n = n.parent;
  if (!n) r.fail(`chip "${text(c).trim()}" is not inside a data-ph="sample" element`);
}
if (/ผู้เชี่ยวชาญ|เชี่ยวชาญ/.test(visible)) r.fail('expertise claim "เชี่ยวชาญ" appears (MASTER §6.2.3, §8.1)');

// Classic script: main.js loaded with defer, never as a module; main.js has no import/export.
const scripts = all((e) => e.tag === 'script' && /assets\/js\/main\.js/.test(e.attrs.src ?? ''));
if (scripts.length !== 1) r.fail(`expected one <script src="assets/js/main.js">, found ${scripts.length}`);
else {
  if (!('defer' in scripts[0].attrs)) r.fail('main.js <script> is missing defer');
  if (scripts[0].attrs.type === 'module') r.fail('main.js is loaded as type="module"');
}
const js = read(join(ROOT, 'assets', 'js', 'main.js'));
if (js === null) r.fail('assets/js/main.js missing');
else {
  const code = js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  if (/^\s*(import|export)\b/m.test(code) || /\bimport\s*\(/.test(code)) r.fail('main.js contains import/export');
}

// ---------- Task 3 checks (services, why Dente, first-visit) ----------
const chars = (s) => [...s.replace(/\s+/g, ' ').trim()].length;

// Services: section#services, a <ul class="service-list"> with exactly 7 .service-item links.
const services = all((e) => e.attrs.id === 'services')[0];
if (!services) r.fail('no element with id="services" (hero secondary CTA target)');
else if (services.attrs['data-ph'] !== 'list') r.fail('#services should carry data-ph="list"');
const serviceLists = all((e) => hasClass(e, 'service-list'));
if (serviceLists.length !== 1 || serviceLists[0].tag !== 'ul') r.fail('expected one <ul class="service-list">');
else {
  const items = byClass(serviceLists[0], 'service-item');
  if (items.length !== 7) r.fail(`.service-list should have 7 .service-item, found ${items.length}`);
  for (const it of items) {
    if (it.tag !== 'a') r.fail(`.service-item should be the link itself, found <${it.tag}>`);
    if (within(it, (e) => e.tag === 'a' || e.tag === 'button').length) r.fail('.service-item contains a nested link/button');
    const desc = byClass(it, 'service-item__desc')[0];
    if (!desc) r.fail(`service "${text(it).trim().slice(0, 20)}" has no .service-item__desc`);
    else if (chars(text(desc)) > 40) r.fail(`service description "${text(desc).trim()}" is ${chars(text(desc))} chars (max 40)`);
  }
  const lis = serviceLists[0].children.filter((c) => c.tag);
  if (lis.some((li) => li.tag !== 'li')) r.fail('.service-list children must be <li>');
}
if (services && !within(services, (e) => e.tag === 'a' && text(e).includes('ดูบริการทั้งหมด')).length) {
  r.fail('#services has no "ดูบริการทั้งหมด" link');
}

// Why Dente: 6 .feature-tile in a <ul>, none clickable, each ≤ 30 chars.
const tiles = all((e) => hasClass(e, 'feature-tile'));
if (tiles.length !== 6) r.fail(`expected 6 .feature-tile, found ${tiles.length}`);
for (const t of tiles) {
  if (t.tag === 'a' || t.tag === 'button' || within(t, (e) => e.tag === 'a' || e.tag === 'button').length) {
    r.fail(`.feature-tile "${text(t).trim()}" is or contains a link/button`);
  }
  if (t.parent?.tag !== 'ul') r.fail('.feature-tile must be a direct child of a <ul>');
  if (chars(text(t)) > 30) r.fail(`.feature-tile "${text(t).trim()}" is ${chars(text(t))} chars (max ~30)`);
}

// First visit: an <ol class="steps"> with 3 items.
const steps = all((e) => hasClass(e, 'steps'));
if (steps.length !== 1 || steps[0].tag !== 'ol') r.fail('expected one <ol class="steps">');
else {
  const n = steps[0].children.filter((c) => c.tag === 'li').length;
  if (n !== 3) r.fail(`.steps should have 3 <li>, found ${n}`);
}

// Every in-page anchor (#id) points to an existing id.
for (const a of all((e) => e.tag === 'a' && /^#.+/.test(e.attrs.href ?? ''))) {
  const id = a.attrs.href.slice(1);
  if (!all((e) => e.attrs.id === id).length) r.fail(`link "${text(a).trim()}" → #${id} has no target`);
}

// ---------- Task 4 checks (promotions + reviews carousels) ----------
const carousels = all((e) => 'data-carousel' in e.attrs);
if (carousels.length !== 2) r.fail(`expected 2 [data-carousel] (promotions, reviews), found ${carousels.length}`);
for (const c of carousels) {
  const name = c.attrs['aria-label'] ?? '(no label)';
  if (c.attrs['aria-roledescription'] !== 'carousel') r.fail(`[data-carousel] "${name}" lacks aria-roledescription="carousel"`);
  if (!c.attrs['aria-label']) r.fail('[data-carousel] lacks aria-label');
  if (c.attrs.role !== 'region') r.fail(`[data-carousel] "${name}" needs role="region" (aria-roledescription needs a role)`);
  const track = byClass(c, 'carousel__track')[0];
  if (!track || track.tag !== 'ul') r.fail(`[data-carousel] "${name}" has no <ul class="carousel__track">`);
  for (const [cls, label] of [['carousel__prev', 'เลื่อนไปก่อนหน้า'], ['carousel__next', 'เลื่อนไปถัดไป']]) {
    const b = byClass(c, cls)[0];
    if (!b || b.tag !== 'button') { r.fail(`[data-carousel] "${name}" has no <button class="${cls}">`); continue; }
    if (b.attrs['aria-label'] !== label) r.fail(`${cls} in "${name}" needs aria-label="${label}"`);
    if (!('hidden' in b.attrs)) r.fail(`${cls} in "${name}" must be hidden in the markup (arrows appear only with JS)`);
    if (b.attrs.type !== 'button') r.fail(`${cls} in "${name}" needs type="button"`);
  }
}

const promos = all((e) => hasClass(e, 'promo-card'));
const reviews = all((e) => hasClass(e, 'review-card'));
if (promos.length !== 4) r.fail(`expected 4 .promo-card, found ${promos.length}`);
if (reviews.length !== 3) r.fail(`expected 3 .review-card, found ${reviews.length}`);
for (const card of [...promos, ...reviews]) {
  const kind = hasClass(card, 'promo-card') ? 'promo' : 'review';
  if (card.tag !== 'article') r.fail(`.${kind}-card must be an <article>`);
  if (card.attrs['data-ph'] !== 'sample') r.fail(`.${kind}-card must carry data-ph="sample"`);
  if (card.parent?.tag !== 'li' || !hasClass(card.parent.parent ?? { attrs: {} }, 'carousel__track')) r.fail(`.${kind}-card must sit in an <li> of a .carousel__track`);
}

// Promo card anatomy (MASTER §6.2.6, §14.3.2 B/C) — identical structure on every card.
for (const card of promos) {
  const title = byClass(card, 'promo-card__title')[0];
  const t = title ? text(title).trim() : '(no title)';
  if (!title || title.tag !== 'h3') r.fail(`promo "${t}": title must be an <h3 class="promo-card__title">`);
  const block = byClass(card, 'promo-card__price-block')[0];
  const kids = block ? block.children.filter((k) => k.tag) : [];
  const pi = kids.findIndex((k) => hasClass(k, 'promo-card__price'));
  if (pi === -1) r.fail(`promo "${t}": no .promo-card__price inside .promo-card__price-block`);
  else if (!kids[pi + 1] || !hasClass(kids[pi + 1], 'promo-card__condition')) r.fail(`promo "${t}": .promo-card__condition must directly follow the price`);
  const validity = byClass(card, 'promo-card__validity')[0];
  if (!validity || !text(validity).includes('ถึง')) r.fail(`promo "${t}": no validity line "ถึง …"`);
  if (!within(card, (e) => e.tag === 'a' && text(e).includes('ดูเงื่อนไข')).length) r.fail(`promo "${t}": no "ดูเงื่อนไข" link`);
  const badge = byClass(card, 'promo-badge')[0];
  if (!badge || !text(badge).trim() || !within(badge, (e) => e.tag === 'svg').length) r.fail(`promo "${t}": badge needs a gift icon + text`);
  const btn = byClass(card, 'promo-card__cta')[0];
  const accName = btn ? (btn.attrs['aria-label'] ?? text(btn)) : '';
  if (!btn) r.fail(`promo "${t}": no .promo-card__cta button/link`);
  else if (!accName.includes(t)) r.fail(`promo "${t}": CTA accessible name "${accName.trim()}" must include the title`);
  if (!byClass(card, 'sample-badge').length) r.fail(`promo "${t}": no visible ตัวอย่าง badge`);
}

// Review card anatomy (MASTER §6.2.7, §14.2.2 D).
for (const card of reviews) {
  const stars = byClass(card, 'stars')[0];
  if (!stars) r.fail('review card has no .stars');
  else {
    if (stars.attrs.role !== 'img') r.fail('.stars needs role="img"');
    if (!/^คะแนน \d จาก 5$/.test(stars.attrs['aria-label'] ?? '')) r.fail(`.stars aria-label "${stars.attrs['aria-label']}" must match "คะแนน N จาก 5"`);
  }
  for (const cls of ['review-card__quote', 'review-card__avatar', 'review-card__name', 'review-card__meta']) {
    if (!byClass(card, cls).length) r.fail(`review card has no .${cls}`);
  }
}
const allStars = all((e) => hasClass(e, 'stars'));
for (const s of allStars) {
  if (s.attrs.role !== 'img' || !/^คะแนน \d จาก 5$/.test(s.attrs['aria-label'] ?? '')) r.fail('every .stars needs role="img" + aria-label "คะแนน N จาก 5"');
}
if (!visible.includes('รีวิวเป็นประสบการณ์เฉพาะบุคคล')) r.fail('reviews section note "รีวิวเป็นประสบการณ์เฉพาะบุคคล" missing');
for (const [id, label] of [['promotions', 'ดูโปรโมชันทั้งหมด'], ['reviews', 'ดูรีวิวทั้งหมด']]) {
  const sec = all((e) => e.attrs.id === id)[0];
  if (!sec) r.fail(`no section#${id}`);
  else if (!within(sec, (e) => e.tag === 'a' && text(e).includes(label)).length) r.fail(`#${id} has no "${label}" link`);
}

// Section-title icons (Task 4 A2): every section H2 starts with one aria-hidden .section-icon.
for (const h2 of all((e) => e.tag === 'h2')) {
  const first = h2.children.find((k) => k.tag);
  if (!first || !hasClass(first, 'section-icon') || first.attrs['aria-hidden'] !== 'true') r.fail(`<h2> "${text(h2).trim()}" must start with an aria-hidden .section-icon`);
}

// Zero motion in JS too: no smooth scrolling (MASTER §7.7 defers it to Phase 2).
if (js !== null && /behavior\s*:\s*['"]smooth['"]/.test(js)) r.fail('main.js uses smooth scrolling (motion is Phase 2)');

r.note(`${all(() => true).length} elements parsed`);
r.done();
