// check-html: structural, accessibility and copy rules on index.html
// (plan Task 1 Step 3; MASTER §7.2, §7.4, §4.2.4, §8.1). Later tasks append checks below.
// P1-A5 (Phase 1 Task 2a): the page under test is the BUILT Thai home: a fresh `--preview` build into a temp folder
// for-claude/scratch/check-html-<pid>/ (index.html + assets/), removed when the check ends. The root index.html stays
// the frozen Phase 0 reference and is no longer checked here. With CHECK_ROOT set (self-tests on a mutated copy) the
// copy's own index.html + assets/ are checked as before.
import { join } from 'node:path';
import { readFileSync, readdirSync, statSync, existsSync, rmSync } from 'node:fs';
import { ROOT, read, reporter, scriptMoves } from './lib.mjs';
import { build } from '../../build/build.mjs';

const r = reporter('check-html');
let SITE = ROOT;
if (!process.env.CHECK_ROOT) {
  SITE = join(ROOT, 'for-claude', 'scratch', `check-html-${process.pid}`);
  process.on('exit', () => rmSync(SITE, { recursive: true, force: true }));
  const res = build({ mode: 'preview', outDir: SITE, privateDir: join(ROOT, 'content-private') });
  if (res.exitCode !== 0) {
    r.fail(`the preview build failed:\n${res.report.join('\n')}`);
    r.done();
  }
  r.note(`checking a fresh preview build (${res.report.at(-1)})`);
}
// Task 4a: the dentists page exists only on a computer that has the private data (content-private/, never in git).
const HAS_DENTISTS = !process.env.CHECK_ROOT && existsSync(join(ROOT, 'content-private', 'dentists.json'));
const html = read(join(SITE, 'index.html'));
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
// Task 8A-3 (Pao 2026-11-30, Phase 0 draft copy): the two lines were "มาหาหมอฟัน" / "แบบค่อยเป็นค่อยไป".
// Task 8A-4 (Pao 2026-11-30, social security leads the hero): "ทำฟันกับเดนเต้" / "ใช้ประกันสังคมได้" (Pao shortened line 2
// from "ใช้สิทธิประกันสังคมได้", which wrapped at 320–335px).
for (const part of ['ทำฟันกับเดนเต้', 'ใช้ประกันสังคมได้']) {
  if (!h1Text.includes(part)) r.fail(`hero <h1> does not contain "${part}"`);
}
{
  // Task 8A-3: the draft copy strings, exact (whitespace collapsed; nowrap spans do not change the text;
  // 8A-5: invisible U+2060 word joiners are not part of the copy).
  const norm = (s) => s.replace(/⁠/g, '').replace(/\s+/g, ' ').trim();
  const secById = (id) => all((e) => e.tag === 'section' && e.attrs.id === id)[0];
  const subOf = (id) => { const s = secById(id); return s ? byClass(s, 'section-head__sub')[0] : undefined; };
  const want = [
    // Task 8A-4: social-security services from the clinic's page (confirmed-facts.md 2026-11-30)
    ['hero lead', all((e) => hasClass(e, 'hero__lead'))[0], 'ขูดหินปูน อุดฟัน ถอนฟัน ผ่าฟันคุด ฟันปลอม ใช้สิทธิได้ แค่พกบัตรประชาชนมาด้วยนะคะ'],
    ['Why script phrase', all((e) => hasClass(e, 'why__quote'))[0], 'ไม่ต้องกล้า แค่มาก่อนก็พอ'],
    ['First visit subtitle', subOf('first-visit'), 'เล่าให้ลูกฟังก่อนมาได้เลย ว่าวันนั้นจะเจออะไรบ้าง'],
    ['Articles subtitle', subOf('articles'), 'เรื่องฟันที่พ่อแม่ถามบ่อย อ่านจบในไม่กี่นาที'],
  ];
  for (const [what, el, s] of want) if (!el || norm(text(el)) !== s) r.fail(`${what} must be "${s}" (Task 8A-3), found "${el ? norm(text(el)) : 'nothing'}"`);
  // P1-A7 (Task 3a, Pao 2026-12-22): the Services sub-line "ตั้งแต่ตรวจฟันน้ำนม จนถึงจัดฟันและรากฟันเทียม" is removed
  // (it named services the home no longer shows the same way); the section has no sub-line.
  if (subOf('services')) r.fail(`Services has no sub-line since P1-A7 (Pao 2026-12-22), found "${norm(text(subOf('services')))}"`);
  // Task 8A-3: 7 dentists (confirmed-facts.md 2026-11-30) in the hero trust row
  if (!hero || !within(hero, (e) => e.tag === 'span' && norm(text(e)) === 'ทันตแพทย์ 7 ท่าน').length) r.fail('hero trust row must say "ทันตแพทย์ 7 ท่าน" (Task 8A-3)');
  // Task 8A-5 (Pao 2026-11-30): "ใช้สิทธิได้" stays whole in the hero lead with invisible WORD JOINERs (U+2060) between
  // its syllables, not a .nowrap span: the span split the lead into 3 text nodes and the font swap moved the last one
  // a whole line at 1024px (hero CLS 0.067 > 0.05). Contact heading in Thai.
  const lead = all((e) => hasClass(e, 'hero__lead'))[0];
  if (!lead || !text(lead).includes('ใช้⁠สิทธิ⁠ได้') || byClass(lead, 'nowrap').length) r.fail('hero lead must keep "ใช้สิทธิได้" whole with U+2060 word joiners (ใช้⁠|สิทธิ⁠|ได้) and no .nowrap span (Task 8A-5, Pao)');
  const ct = all((e) => e.attrs.id === 'contact-title')[0];
  const ctText = ct ? norm(ct.children.filter((c) => c.tag !== 'svg').map((c) => text(c)).join('')) : '';
  if (ctText !== 'ติดต่อเดนเต้') r.fail(`contact heading must be "ติดต่อเดนเต้" (Task 8A-5), found "${ctText}"`);
  // Task 8A-5: the social-security frame (decorative, alt="") around the unchanged logo, 1x/2x like the logo
  const badge = hero ? byClass(hero, 'sso-badge')[0] : undefined;
  const frame = badge ? within(badge, (e) => e.tag === 'img' && hasClass(e, 'sso-badge__frame'))[0] : undefined;
  if (!frame) r.fail('.sso-badge needs an <img class="sso-badge__frame"> (Task 8A-5)');
  else {
    if (frame.attrs.alt !== '') r.fail('sso frame image must have alt="" (decorative)');
    if (frame.attrs.src !== 'assets/img/sso-frame.webp' || !/assets\/img\/sso-frame\.webp 1x,\s*assets\/img\/sso-frame-2x\.webp 2x/.test(frame.attrs.srcset || '')) r.fail('sso frame must use assets/img/sso-frame.webp 1x / sso-frame-2x.webp 2x');
    for (const f of ['sso-frame.webp', 'sso-frame-2x.webp']) if (!existsSync(join(SITE, 'assets', 'img', f))) r.fail(`assets/img/${f} missing`);
  }
  const logoImg = badge ? within(badge, (e) => e.tag === 'img' && hasClass(e, 'sso-badge__logo'))[0] : undefined;
  if (!logoImg || logoImg.attrs.alt !== '') r.fail('sso logo <img class="sso-badge__logo" alt=""> must stay in the badge');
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

// P1-A13 (Phase 1 Task 7): the articles and questions come from content/, read here without the build's own code. No start
// or end date is used in them. A mutated copy without content/ (CHECK_ROOT) keeps three articles and no questions.
const listData = (name) => { const src = read(join(ROOT, 'content', `${name}.json`)); return src === null ? null : JSON.parse(src); };
const articleData = listData('articles');
// P1-A16 (Task 8b): faq.json is an object; the home shows the questions with a "home" place, in that order (before: all of a list)
const faqAll = listData('faq')?.questions ?? null;
const faqData = faqAll && faqAll.filter((q) => q.home !== null).sort((a, b) => a.home - b.home);
const wantArticles = articleData === null ? 3 : articleData.length < 3 ? 0 : 3;   // fewer than three: no home section
const wantFaq = faqData === null ? 0 : faqData.length;

// Header details from plan Task 2 Step 2.
if (header) {
  const nav = within(header, (e) => e.tag === 'nav')[0];
  // P1-A18 (Task 10): the language link is no menu item: one stands first in the panel, one in the header row. (Before: none.)
  const isLang = (e) => hasClass(e, 'lang-link');
  const navLinks = nav ? within(nav, (e) => e.tag === 'a' && !isLang(e)) : [];
  const langInNav = nav ? within(nav, isLang).length : 0, langInHeader = within(header, isLang).length;
  if (langInNav !== 1 || langInHeader !== 2) r.fail(`header needs the language link once in the row and once in the menu panel, found ${langInHeader - langInNav} and ${langInNav}`);
  // P1-A13 (Task 7): "คำถามที่พบบ่อย" is the eighth, marked .site-nav__menu-only (menu panel only: no room in the one-line
  // menu), while the home has questions. (Before: always 7 links.)
  const only = nav ? within(nav, (e) => hasClass(e, 'site-nav__menu-only')).map((e) => text(e).trim()) : [];
  const wantNav = 7 + (wantFaq ? 1 : 0);
  if (navLinks.length !== wantNav) r.fail(`header nav should have ${wantNav} links, found ${navLinks.length}`);
  if (only.join('|') !== (wantFaq ? 'คำถามที่พบบ่อย' : '')) r.fail(`only "คำถามที่พบบ่อย" is .site-nav__menu-only, found "${only.join('|')}"`);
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

// Logo: pre-resized PNGs, chosen by the width it is shown at (Task 10; before: 1x/2x), never the 1932px original.
const logo = all((e) => e.tag === 'img' && e.attrs.alt === 'Dente Clinic')[0];
if (!logo) r.fail('no logo <img alt="Dente Clinic">');
else if (!/dente-logo-120\.png/.test(logo.attrs.src ?? '') || !/dente-logo-120\.png 120w, \S*dente-logo-240\.png 240w/.test(logo.attrs.srcset ?? '') || !logo.attrs.sizes) {
  r.fail('logo must use dente-logo-120.png with srcset "dente-logo-120.png 120w, dente-logo-240.png 240w" and sizes');
}
if (/dente-logo\.jpg/.test(visible)) r.fail('index.html references the 1932px original dente-logo.jpg');

// Trust chips: max 3, each label ≤ 18 characters (the label = the chip's text without its "ตัวอย่าง" badge).
// Task 8Z (Pao 2026-12-11): the licence chip ("ใบอนุญาตสถานพยาบาล", real licence, confirmed-facts.md) and
// "ทันตแพทย์ 7 ท่าน" (confirmed 2026-11-30) are real facts: no badge, not inside data-ph="sample". Every other chip is
// still sample: inside data-ph="sample" with its own visible badge. No placeholder (XXX, {…}) is left in a chip.
const REAL_CHIPS = ['ใบอนุญาตสถานพยาบาล', 'ทันตแพทย์ 7 ท่าน'];
const textNoBadge = (el) => el.children.map((c) => (c.tag ? (hasClass(c, 'sample-badge') ? '' : textNoBadge(c)) : c.raw ? '' : c.text)).join('');
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const chips = hero ? byClass(hero, 'chip') : [];
if (chips.length === 0 || chips.length > 3) r.fail(`hero should have 1–3 .chip, found ${chips.length}`);
for (const c of chips) {
  const lab = norm(textNoBadge(c));
  const len = [...lab].length;
  if (len > 18) r.fail(`chip "${lab}" is ${len} characters (max 18)`);
  if (/XXX|[{}]/.test(text(c))) r.fail(`chip "${lab}" still holds a placeholder (XXX / {…})`);
  let n = c;
  while (n && n.attrs?.['data-ph'] !== 'sample') n = n.parent;
  if (REAL_CHIPS.includes(lab)) {
    if (n || byClass(c, 'sample-badge').length) r.fail(`chip "${lab}" is a real fact: no ตัวอย่าง badge, not inside data-ph="sample" (Task 8Z)`);
  } else if (!n || !byClass(n, 'sample-badge').length) r.fail(`chip "${lab}" is sample: it needs data-ph="sample" and its own ตัวอย่าง badge`);
}
if (!chips.some((c) => norm(textNoBadge(c)) === 'ใบอนุญาตสถานพยาบาล')) r.fail('hero trust row must have the chip "ใบอนุญาตสถานพยาบาล" (Task 8Z, Pao 2026-12-11)');
if (/ผู้เชี่ยวชาญ|เชี่ยวชาญ/.test(visible)) r.fail('expertise claim "เชี่ยวชาญ" appears (MASTER §6.2.3, §8.1)');

// Classic script: main.js loaded with defer, never as a module; main.js has no import/export.
const scripts = all((e) => e.tag === 'script' && /assets\/js\/main\.js/.test(e.attrs.src ?? ''));
if (scripts.length !== 1) r.fail(`expected one <script src="assets/js/main.js">, found ${scripts.length}`);
else {
  if (!('defer' in scripts[0].attrs)) r.fail('main.js <script> is missing defer');
  if (scripts[0].attrs.type === 'module') r.fail('main.js is loaded as type="module"');
}
const js = read(join(SITE, 'assets', 'js', 'main.js'));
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
    // P1-A7 (Task 3a): the description comes from services.json "summary" and is shown only when it is set (all are
    // null until the client approves text: Pao 2026-12-15); when shown it stays ≤ 40 characters.
    const desc = byClass(it, 'service-item__desc')[0];
    if (desc && chars(text(desc)) > 40) r.fail(`service description "${text(desc).trim()}" is ${chars(text(desc))} chars (max 40)`);
    if (!byClass(it, 'service-item__name').length || !text(byClass(it, 'service-item__name')[0]).trim()) r.fail(`service link "${it.attrs.href ?? ''}" has no .service-item__name`);
  }
  // P1-A7: the 7 featured services in services.json order (Pao 2026-12-15), labels short-or-full, links to their pages
  const FEATURED = [['ทันตกรรมทั่วไป', 'general-dentistry'], ['ทันตกรรมสำหรับเด็ก', 'pediatric-dentistry'], ['จัดฟัน', 'braces'], ['รากฟันเทียม', 'dental-implants'], ['ฟอกสีฟัน', 'whitening'], ['ฟันปลอม', 'dentures'], ['รักษารากฟัน', 'root-canal']];
  const got = items.map((it) => [norm(text(byClass(it, 'service-item__name')[0] ?? it)), it.attrs.href]);
  const wantF = FEATURED.map(([n, id]) => [n, `services/${id}/index.html`]);
  if (JSON.stringify(got) !== JSON.stringify(wantF)) r.fail(`home services must be the featured 7 in order with links to their pages, found ${got.map(([n, h]) => `${n} → ${h}`).join(', ')}`);
  const lis = serviceLists[0].children.filter((c) => c.tag);
  if (lis.some((li) => li.tag !== 'li')) r.fail('.service-list children must be <li>');
}
if (services && !within(services, (e) => e.tag === 'a' && text(e).includes('ดูบริการทั้งหมด')).length) {
  r.fail('#services has no "ดูบริการทั้งหมด" link');
}
// P1-A7: "ดูบริการทั้งหมด" opens the services page (all 11)
if (services && !within(services, (e) => e.tag === 'a' && text(e).includes('ดูบริการทั้งหมด') && e.attrs.href === 'services/index.html').length) {
  r.fail('"ดูบริการทั้งหมด" must link to services/index.html (P1-A7)');
}

// #why (P1-A14, Task 7b, Pao 2026-12-24): 3 facts in a <ul>, each with an <h3>, no icons; the one link goes to the dentists page
// and shows only while that page is built. (Before: 6 .feature-tile, none clickable, each ≤ 30 chars.)
const facts = all((e) => hasClass(e, 'fact'));
if (facts.length !== 3) r.fail(`expected 3 .fact, found ${facts.length}`);
if (all((e) => hasClass(e, 'feature-tile')).length) r.fail('the icon tiles (.feature-tile) are gone since Task 7b');
for (const [i, f] of facts.entries()) {
  const name = text(f).trim().replace(/\s+/g, ' ');
  if (f.tag !== 'li' || f.parent?.tag !== 'ul') r.fail(`.fact "${name}" must be an <li> of a <ul>`);
  if (within(f, (e) => e.tag === 'h3').length !== 1) r.fail(`.fact "${name}" needs one <h3>`);
  if (within(f, (e) => e.tag === 'svg').length) r.fail(`.fact "${name}" must not have an icon`);
  const hrefs = within(f, (e) => e.tag === 'a' || e.tag === 'button').map((a) => a.attrs.href ?? a.tag);
  const wantHrefs = i === 1 && HAS_DENTISTS ? 'dentists/index.html' : '';
  if (hrefs.join() !== wantHrefs) r.fail(`.fact "${name}": links "${hrefs.join()}", want "${wantHrefs}"`);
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
// P1-A11 (Phase 1 Task 5): the home shows the promotions of content/promotions.json that run today in Bangkok (start and end
// included), so the expected cards come from the data, read here without the build's own code. None = no section, one = one
// .promo-solo card without a carousel, more = the carousel. (Before: always 4 cards in a carousel, each with a condition and
// an end date.) A mutated copy without content/ (CHECK_ROOT) keeps the old 4.
const promoData = (() => {
  const src = read(join(ROOT, 'content', 'promotions.json'));
  if (src === null) return null;
  const today = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  const on = JSON.parse(src).filter((p) => (!p.start || p.start <= today) && (!p.end || p.end >= today));
  return [...on.filter((p) => p.featured), ...on.filter((p) => !p.featured)];
})();
const wantPromos = promoData ? promoData.length : 4;
const wantPromoPhotos = promoData ? promoData.filter((p) => p.image).length : 4;
// P1-A12 (Phase 1 Task 6): the home shows the reviews of content/reviews.json with a home slot, in slot order. None = no
// section, 1–2 = the plain .review-row, 3 = the carousel. (Before: always 3 invented cards in a carousel, all with stars.)
const reviewData = (() => {
  const src = read(join(ROOT, 'content', 'reviews.json'));
  return src === null ? null : JSON.parse(src);
})();
const homeReviews = reviewData && reviewData.filter((v) => v.home).sort((a, b) => a.home - b.home);
const wantReviews = homeReviews ? homeReviews.length : 3;
const carousels = all((e) => 'data-carousel' in e.attrs);
const wantCarousels = (wantReviews > 2 ? 1 : 0) + (wantPromos > 1 ? 1 : 0);
if (carousels.length !== wantCarousels) r.fail(`expected ${wantCarousels} [data-carousel] (${[wantReviews > 2 && 'reviews', wantPromos > 1 && 'promotions'].filter(Boolean).join(', ') || 'none'}), found ${carousels.length}`);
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
if (promos.length !== wantPromos) r.fail(`expected ${wantPromos} .promo-card (promotions running today), found ${promos.length}`);
if (promos.length && (!hasClass(promos[0], 'promo-card--featured') || promos.filter((c) => hasClass(c, 'promo-card--featured')).length !== 1)) r.fail('the first promo card, and only it, must be .promo-card--featured');
if (reviews.length !== wantReviews) r.fail(`expected ${wantReviews} .review-card (reviews with a home slot), found ${reviews.length}`);
for (const card of [...promos, ...reviews]) {
  const kind = hasClass(card, 'promo-card') ? 'promo' : 'review';
  if (card.tag !== 'article') r.fail(`.${kind}-card must be an <article>`);
  if (card.attrs['data-ph'] !== 'sample') r.fail(`.${kind}-card must carry data-ph="sample"`);
  if (kind === 'promo' && wantPromos === 1) {
    if (!hasClass(card.parent ?? { attrs: {} }, 'promo-solo')) r.fail('a single .promo-card must sit in .promo-solo, not in a carousel');
  } else if (kind === 'review' && wantReviews < 3) {
    if (card.parent?.tag !== 'li' || !hasClass(card.parent.parent ?? { attrs: {} }, 'review-row')) r.fail('one or two .review-card must sit in the <li> of a .review-row');
  } else if (card.parent?.tag !== 'li' || !hasClass(card.parent.parent ?? { attrs: {} }, 'carousel__track')) r.fail(`.${kind}-card must sit in an <li> of a .carousel__track`);
}

// Promo card anatomy (MASTER §6.2.6, §14.3.2 B/C) — identical structure on every card.
// P1-A14 (Task 7b, Pao): badge, title, price, end date (one line under the price, only when the data has one), button. No price
// in the data = "X,XXX บาท" with a badge. No "รอข้อมูลจากคลินิก" line (P1-A11 had one).
for (const [i, card] of promos.entries()) {
  const title = byClass(card, 'promo-card__title')[0];
  const t = title ? text(title).trim() : '(no title)';
  const d = promoData ? promoData[i] : { title: { th: t }, price: true, condition: true, end: true };
  if (d && t !== d.title.th) r.fail(`promo ${i + 1}: title "${t}" is not the data's "${d.title.th}"`);
  if (text(card).includes('รอข้อมูลจากคลินิก')) r.fail(`promo "${t}": no "รอข้อมูลจากคลินิก" line on a card (Task 7b)`);
  if (!title || title.tag !== 'h3') r.fail(`promo "${t}": title must be an <h3 class="promo-card__title">`);
  const block = byClass(card, 'promo-card__price-block')[0];
  const kids = block ? block.children.filter((k) => k.tag) : [];
  const pi = kids.findIndex((k) => hasClass(k, 'promo-card__price'));
  if (pi !== 0) r.fail(`promo "${t}": .promo-card__price must come first inside .promo-card__price-block`);
  else if (!d?.price && (!text(kids[0]).includes('X,XXX บาท') || !byClass(kids[0], 'sample-badge').length)) r.fail(`promo "${t}": without a price in the data the card shows "X,XXX บาท" with the ตัวอย่าง badge`);
  else if (d?.price && text(kids[0]).includes('X,XXX')) r.fail(`promo "${t}": shows the placeholder although the data has a price`);
  // P1-A15 (Task 8, Pao): the condition of the data in one line under the price, exactly when there is one (P1-A14: never on the card)
  const conditions = byClass(card, 'promo-card__condition');
  const wantCond = d?.condition ? 1 : 0;
  if (conditions.length !== wantCond || (wantCond && (kids.indexOf(conditions[0]) !== 1 || (d.condition.th && text(conditions[0]).trim() !== d.condition.th)))) r.fail(`promo "${t}": the condition must stand under the price exactly when the data has one`);
  const validity = byClass(card, 'promo-card__validity')[0];
  if (d?.end ? !validity || !text(validity).includes('ถึง') || kids.indexOf(validity) !== 1 + wantCond : !!validity) r.fail(`promo "${t}": the validity line "ถึง …" must show exactly when the data has an end date`);
  // P1-A12 (Task 6): exactly one link, the button "ดูเงื่อนไข"; "โปรเด่น" on the first card only, and only with 2 or more
  const cardLinks = within(card, (e) => e.tag === 'a');
  if (cardLinks.length !== 1 || text(cardLinks[0]).trim() !== 'ดูเงื่อนไข') r.fail(`promo "${t}": wants one link "ดูเงื่อนไข", found ${cardLinks.map((a) => text(a).trim()).join(', ') || 'none'}`);
  if (byClass(card, 'promo-ribbon').length !== (i === 0 && wantPromos > 1 ? 1 : 0)) r.fail(`promo "${t}": the "โปรเด่น" ribbon belongs on the first of 2 or more promotions only`);
  const badge = byClass(card, 'promo-badge')[0];
  if (!badge || !text(badge).trim() || !within(badge, (e) => e.tag === 'svg').length) r.fail(`promo "${t}": badge needs a gift icon + text`);
  const btn = byClass(card, 'promo-card__cta')[0];
  const accName = btn ? (btn.attrs['aria-label'] ?? text(btn)) : '';
  if (!btn) r.fail(`promo "${t}": no .promo-card__cta button/link`);
  else if (!accName.includes(t)) r.fail(`promo "${t}": CTA accessible name "${accName.trim()}" must include the title`);
  if (!byClass(card, 'sample-badge').length) r.fail(`promo "${t}": no visible ตัวอย่าง badge`);
}

// Review card anatomy (MASTER §6.2.7, §14.2.2 D).
// P1-A12: a Facebook recommendation (rating null) says "แนะนำบน Facebook" and has no stars; the text is the data's, unchanged.
for (const [i, card] of reviews.entries()) {
  const stars = byClass(card, 'stars')[0];
  const d = homeReviews?.[i];
  if (d) {
    const shown = text(byClass(card, 'review-card__quote')[0] ?? { children: [] });
    if (shown !== d.text) r.fail(`review "${d.id}": the text on the card is not the text of content/reviews.json`);
    if (d.rating !== null && stars && !stars.attrs['aria-label']?.startsWith(`คะแนน ${d.rating} `)) r.fail(`review "${d.id}": the stars do not say ${d.rating}`);
  }
  if (d && d.rating === null) {
    if (stars) r.fail(`review "${d.id}": a recommendation has no score, so no .stars`);
    if (!text(card).includes('แนะนำบน Facebook')) r.fail(`review "${d.id}": no "แนะนำบน Facebook"`);
  } else if (!stars) r.fail('review card has no .stars');
  else {
    if (stars.attrs.role !== 'img') r.fail('.stars needs role="img"');
    if (!/^คะแนน \d จาก 5$/.test(stars.attrs['aria-label'] ?? '')) r.fail(`.stars aria-label "${stars.attrs['aria-label']}" must match "คะแนน N จาก 5"`);
  }
  // P1-A13 (Pao): every home card links to its review on /reviews/, named after its reviewer's initial
  const more = byClass(card, 'review-card__more')[0];
  if (!more || text(more).trim() !== 'ดูในหน้ารีวิว' || (d && (more.attrs.href !== `reviews/index.html#${d.id}` || more.attrs['aria-label'] !== `ดูในหน้ารีวิว รีวิวจาก คุณ ${d.initial}.`))) r.fail(`review ${d?.id ?? i + 1}: needs the link "ดูในหน้ารีวิว" to its review, with the initial in its name`);
  for (const cls of ['review-card__quote', 'review-card__avatar', 'review-card__name', 'review-card__meta']) {
    if (!byClass(card, cls).length) r.fail(`review card has no .${cls}`);
  }
}
const allStars = all((e) => hasClass(e, 'stars'));
for (const s of allStars) {
  if (s.attrs.role !== 'img' || !/^คะแนน \d จาก 5$/.test(s.attrs['aria-label'] ?? '')) r.fail('every .stars needs role="img" + aria-label "คะแนน N จาก 5"');
}
if (wantReviews && !visible.includes('รีวิวเป็นประสบการณ์เฉพาะบุคคล')) r.fail('reviews section note "รีวิวเป็นประสบการณ์เฉพาะบุคคล" missing');
for (const [id, label] of [['promotions', 'ดูโปรโมชันทั้งหมด'], ['reviews', 'ดูรีวิวทั้งหมด']]) {
  const sec = all((e) => e.attrs.id === id)[0];
  if (id === 'promotions' && wantPromos === 0) { if (sec) r.fail('no promotion runs today: section#promotions must be left out'); continue; }
  if (id === 'reviews' && wantReviews === 0) { if (sec) r.fail('no review has a home slot: section#reviews must be left out'); continue; }
  if (!sec) r.fail(`no section#${id}`);
  else if (!within(sec, (e) => e.tag === 'a' && text(e).includes(label)).length) r.fail(`#${id} has no "${label}" link`);
}

// Section headings (P1-A14, Task 7b, Pao 2026-12-24, MASTER v1.28): at most one decoration each, no line icon. Before (Task 4 A2):
// every section H2 started with an aria-hidden .section-icon.
{
  const want = { 'promotions-title': 'marker', 'services-title': 'marker', 'reviews-title': 'marker', 'first-visit-title': 'bubble', 'contact-title': 'pin' };
  for (const h2 of all((e) => e.tag === 'h2')) {
    const parts = [
      ...within(h2, (e) => hasClass(e, 'heading-mark')).map(() => 'marker'),
      ...within(h2, (e) => e.tag === 'svg' || e.tag === 'img').map((e) => e.attrs['data-decor'] ?? e.attrs.class ?? e.tag),
    ].join('+');
    if (parts !== (want[h2.attrs.id] ?? '')) r.fail(`<h2> "${text(h2).trim()}" has decoration "${parts}", want "${want[h2.attrs.id] ?? ''}"`);
  }
}

// Phase 2 (P2-A2, MASTER v1.34 §7.7): a script that moves something asks for prefers-reduced-motion (before: no smooth scrolling).
for (const f of readdirSync(join(SITE, 'assets', 'js'))) if (scriptMoves(read(join(SITE, 'assets', 'js', f)))) r.fail(`${f} moves something and never asks for prefers-reduced-motion`);

// ---------- Task 5 checks (articles, contact, footer) ----------
const DISCLAIMER_TH = 'ข้อมูลในเว็บไซต์นี้เป็นความรู้ทั่วไป ไม่ใช่การวินิจฉัยหรือการรักษา ผลการรักษาขึ้นอยู่กับแต่ละบุคคล กรุณาปรึกษาทันตแพทย์เพื่อรับการตรวจและคำแนะนำที่เหมาะสม';

// Articles: 3 .article-card, each <article> with exactly ONE link wrapping image + H3 title.
const articles = all((e) => hasClass(e, 'article-card'));
if (articles.length !== wantArticles) r.fail(`expected ${wantArticles} .article-card, found ${articles.length}`);
// P1-A13: the cards are the first three of articles.json and lead to their own pages; "ดูบทความทั้งหมด" to the list
if (articleData && wantArticles) {
  articles.forEach((a, i) => {
    const link = within(a, (e) => e.tag === 'a')[0], want = articleData[i];
    if (link?.attrs.href !== `articles/${want.id}/index.html`) r.fail(`.article-card ${i + 1} must lead to articles/${want.id}/index.html, found ${link?.attrs.href}`);
    if (text(within(a, (e) => e.tag === 'h3')[0] ?? a).trim() !== want.title.th) r.fail(`.article-card ${i + 1} must show the title of articles.json`);
  });
  const sec = all((e) => e.attrs.id === 'articles')[0];
  if (!within(sec, (e) => e.tag === 'a' && hasClass(e, 'view-all') && e.attrs.href === 'articles/index.html').length) r.fail('"ดูบทความทั้งหมด" must lead to articles/index.html');
}
// P1-A13: the questions of faq.json, word for word, native <details> that start closed, right after the reviews
{
  const sec = all((e) => e.attrs.id === 'faq')[0];
  if (!!sec !== wantFaq > 0) r.fail(`#faq must ${wantFaq ? 'exist' : 'be left out (no questions)'}`);
  if (sec && faqData) {
    const items = within(sec, (e) => e.tag === 'details');
    if (items.length !== wantFaq) r.fail(`#faq needs ${wantFaq} <details>, found ${items.length}`);
    items.forEach((d, i) => {
      if ('open' in d.attrs) r.fail(`#faq question ${i + 1} must start closed`);
      if (d.children.filter((c) => c.tag)[0]?.tag !== 'summary') r.fail(`#faq question ${i + 1}: <summary> must come first`);
      const q = within(d, (e) => e.tag === 'summary')[0], a = byClass(d, 'faq-item__answer')[0];
      if (!q || text(q).trim() !== faqData[i].question.th || !a || text(a).trim() !== faqData[i].answer.th) r.fail(`#faq question ${i + 1} differs from faq.json`);
    });
    if (!within(sec, (e) => e.tag === 'a' && e.attrs.href === 'faq/index.html' && text(e).trim() === 'ดูคำถามทั้งหมด').length) r.fail('#faq needs "ดูคำถามทั้งหมด" to faq/index.html');
    const bands = all((e) => e.tag === 'main')[0].children.filter((c) => c.tag).map((c) => c.attrs.id ?? c.attrs.class);
    const at = bands.indexOf('faq');
    if (!/info/.test(bands[at + 1] ?? '') || (all((e) => e.attrs.id === 'reviews').length && bands[at - 1] !== 'reviews')) r.fail(`#faq must stand between the reviews and the articles + contact band (${bands.join(', ')})`);
  }
}
for (const a of articles) {
  const links = within(a, (e) => e.tag === 'a');
  const title = within(a, (e) => e.tag === 'h3')[0];
  const t = title ? text(title).trim() : '(no h3)';
  if (a.tag !== 'article') r.fail(`.article-card "${t}" must be an <article>`);
  if (links.length !== 1) r.fail(`.article-card "${t}" must contain exactly one link, found ${links.length}`);
  else if (!within(links[0], (e) => e.tag === 'h3').length || !within(links[0], (e) => hasClass(e, 'ph-img') || hasClass(e, 'photo')).length) {
    r.fail(`.article-card "${t}": the single link must wrap the image and the H3 title`);
  }
}

// Contact block: <address> with the real address, tel link with the visible number, hours as text.
const contact = all((e) => hasClass(e, 'contact-block'))[0];
if (!contact) r.fail('no .contact-block');
else {
  const addr = within(contact, (e) => e.tag === 'address')[0];
  if (!addr || !text(addr).includes('175/165-166')) r.fail('.contact-block needs <address> with the confirmed address');
  const tel = within(contact, (e) => e.tag === 'a' && e.attrs.href === 'tel:+66918242256')[0];
  if (!tel || !text(tel).includes('091 824 2256')) r.fail('.contact-block needs <a href="tel:+66918242256"> showing "091 824 2256"');
  const hours = within(contact, (e) => hasClass(e, 'hours'))[0];
  if (!hours) r.fail('.contact-block has no .hours');
  else {
    if (within(hours, (e) => e.tag === 'img').length || !text(hours).trim()) r.fail('.hours must be text, not an image');
    // Task 8A-4: the hours are a fact now (confirmed-facts.md, clinic's page 2026-11-30): exact rows, no data-ph="sample"
    // around them, no ตัวอย่าง badge in their row, no "{…}" placeholder, no holiday note (Pao: removed, the row covers it).
    const norm = (s) => s.replace(/\s+/g, ' ').trim();
    const rows = within(hours, (e) => e.tag === 'tr').map((tr) => within(tr, (e) => e.tag === 'th' || e.tag === 'td').map((c) => norm(text(c))).join(' | '));
    const wantRows = ['จันทร์–ศุกร์ | 17.00–20.00 น.', 'เสาร์–อาทิตย์ และวันหยุดนักขัตฤกษ์ | 09.00–17.00 น.'];
    if (rows.join(' / ') !== wantRows.join(' / ')) r.fail(`.hours rows must be "${wantRows.join(' / ')}" (Task 8A-4), found "${rows.join(' / ')}"`);
    let n = hours; let sampled = false; while (n) { if (n.attrs?.['data-ph'] === 'sample') sampled = true; n = n.parent; }
    if (sampled) r.fail('.hours are confirmed (Task 8A-4): they must not sit inside data-ph="sample"');
    let row = hours; while (row && !hasClass(row, 'contact-row')) row = row.parent;
    if (row && byClass(row, 'sample-badge').length) r.fail('.hours row must not carry a ตัวอย่าง badge (Task 8A-4)');
    if (byClass(contact, 'hours__note').length) r.fail('.hours__note must be gone (Task 8A-4, Pao)');
  }
  if (/\{[^}]*\}/.test(text(contact)) || (hero && /\{[^}]*\}/.test(text(hero)))) r.fail('a "{…}" placeholder is left in the hero or contact block (Task 8A-4)');
  const map = within(contact, (e) => e.tag === 'a' && text(e).includes('ดูเส้นทางใน Google Maps'))[0];
  // P1-A13 (Pao opened the link 2026-12-22): a verified fact, so no data-ph any more (before: data-ph="map-link" required)
  if (!map || 'data-ph' in map.attrs) r.fail('.contact-block needs a "ดูเส้นทางใน Google Maps" link without data-ph (maps_verified)');
  // Task 8A-4: the real Maps link from the clinic's page, in a new tab
  else if (map.attrs.href !== 'https://maps.app.goo.gl/BXjr3trpoaer4Pxg9' || map.attrs.target !== '_blank' || !(map.attrs.rel || '').split(/\s+/).includes('noopener')) r.fail('Google Maps link must be https://maps.app.goo.gl/BXjr3trpoaer4Pxg9 with target="_blank" rel="noopener" (Task 8A-4)');
}

// DOM order: contact before articles (MASTER §2.2.4 mobile order).
{
  const order = all((e) => hasClass(e, 'contact-block') || e.attrs.id === 'articles').map((e) => (hasClass(e, 'contact-block') ? 'contact' : 'articles'));
  if (order.indexOf('contact') === -1 || (order.indexOf('articles') === -1) === (wantArticles > 0) || wantArticles > 0 && order.indexOf('contact') > order.indexOf('articles')) r.fail('contact block must come before #articles in the DOM');
}

// Footer: full §8.2 disclaimer (verbatim), privacy link, licence placeholder (operator line removed, 7K), nav repeat, contact.
const footer = all((e) => e.tag === 'footer' && hasClass(e, 'site-footer'))[0];
if (!footer) r.fail('no <footer class="site-footer">');
else {
  const ft = text(footer).replace(/\s+/g, ' ');
  if (!ft.includes(DISCLAIMER_TH)) r.fail('footer lacks the verbatim MASTER §8.2 Thai disclaimer');
  const privacy = within(footer, (e) => e.tag === 'a' && text(e).includes('นโยบายความเป็นส่วนตัว'))[0];
  // P1-A15 (Task 8): the page exists (before: href="#" with data-ph="page-todo")
  if (!privacy || privacy.attrs.href !== 'privacy/index.html' || 'data-ph' in privacy.attrs) r.fail('footer needs a "นโยบายความเป็นส่วนตัว" link to privacy/index.html without data-ph');
  const fnav = within(footer, (e) => e.tag === 'nav')[0];
  // Task 4a: plus "ทันตแพทย์" as the last one, exactly when the dentists page is built (never in the header).
  // P1-A13: plus "คำถามที่พบบ่อย" while the home has questions.
  const wantFoot = 7 + (wantFaq ? 1 : 0) + (HAS_DENTISTS ? 1 : 0);
  const footLinks = fnav ? within(fnav, (e) => e.tag === 'a') : [];
  if (footLinks.length !== wantFoot) r.fail(`footer needs a <nav> repeating the ${7 + (wantFaq ? 1 : 0)} menu links${HAS_DENTISTS ? ' plus "ทันตแพทย์"' : ''}, found ${footLinks.length}`);
  if (HAS_DENTISTS && (text(footLinks.at(-1)).trim() !== 'ทันตแพทย์' || footLinks.at(-1).attrs.href !== 'dentists/index.html')) r.fail('the last footer menu link must be "ทันตแพทย์" → dentists/index.html');
  if (!within(footer, (e) => e.tag === 'a' && e.attrs.href === 'tel:+66918242256' && text(e).includes('091 824 2256')).length) r.fail('footer needs the visible tel link');
  if (!within(footer, (e) => e.tag === 'address').length) r.fail('footer needs an <address>');
  // Task 7K: the operator line ("ดำเนินการโดย …", .site-footer__legal-name) was removed at the owner's request; it must
  // not come back (kept by Pao 2026-12-11, Task 8Z). Task 8Z: the licence line shows the real number (confirmed-facts.md,
  // Pao 2026-12-11), exactly, with no placeholder, no data-ph and no ตัวอย่าง badge.
  const lic = byClass(footer, 'site-footer__licence')[0];
  if (!lic) r.fail('footer has no .site-footer__licence');
  else {
    const lt = text(lic).replace(/\s+/g, ' ').trim();
    if (lt !== 'ใบอนุญาตประกอบกิจการสถานพยาบาล เลขที่ 80103008462') r.fail(`footer licence line must read exactly "ใบอนุญาตประกอบกิจการสถานพยาบาล เลขที่ 80103008462" (found "${lt}")`);
    if (/XXX|[{}]/.test(lt)) r.fail('footer licence line still holds a placeholder (XXX / {…})');
    if (lic.attrs['data-ph'] || byClass(lic, 'sample-badge').length) r.fail('footer licence line is real: no data-ph, no ตัวอย่าง badge (Task 8Z)');
  }
  if (byClass(footer, 'site-footer__legal-name').length || ft.includes('ดำเนินการโดย')) r.fail('footer must not show the operator line (removed at the owner request, Task 7K)');
}

// Every <nav> has a distinct aria-label (MASTER §7.2 rule 2).
{
  const labels = all((e) => e.tag === 'nav').map((n) => n.attrs['aria-label'] ?? '');
  if (labels.some((l) => !l)) r.fail('every <nav> needs an aria-label');
  if (new Set(labels).size !== labels.length) r.fail(`<nav> aria-labels must be distinct (${labels.join(' | ')})`);
}

// No iframes, no external scripts (static map only; MASTER §6.2.10, §7.5).
if (all((e) => e.tag === 'iframe').length) r.fail('no <iframe> allowed (static map only)');
for (const s of all((e) => e.tag === 'script' && e.attrs.src)) {
  if (/^(https?:)?\/\//i.test(s.attrs.src)) r.fail(`external script not allowed: ${s.attrs.src}`);
}

// Fictional ad characters must never appear (confirmed-facts.md).
for (const name of ['หมอแพรว', 'แม่เมย์', 'พริม']) {
  if (visible.includes(name)) r.fail(`fictional character name "${name}" must not appear`);
}

// Image placeholders inside a link are decorative (like alt=""): their label must not join the link name.
for (const ph of all((e) => hasClass(e, 'ph-img'))) {
  let n = ph.parent; while (n && n.tag !== 'a') n = n.parent;
  if (n && ph.attrs['aria-hidden'] !== 'true') r.fail(`.ph-img inside link "${text(n).trim().slice(0, 30)}" must be aria-hidden="true"`);
}

// ---------- Task 6 checks ----------
// Favicon linked in <head> (MASTER §10.4) and the file exists.
{
  const icon = all((e) => e.tag === 'link' && /(^|s)icon(s|$)/.test(e.attrs.rel ?? ''))[0];
  if (!icon) r.fail('no <link rel="icon"> in <head> (MASTER §10.4)');
  else if (!read(join(SITE, icon.attrs.href ?? ''))) r.fail(`favicon file not found: ${icon.attrs.href}`);
}

// ---------- Task 7A checks (decoration layer, MASTER §5.2.2, §2.2.3) ----------
// Every decorative element carries data-decor ("heart" | "sparkle"); blobs and the wave are CSS pseudo-elements.
{
  const decor = all((e) => 'data-decor' in e.attrs);
  const sectionOf = (e) => { let n = e.parent; while (n && n.tag !== 'section') n = n.parent; return n; };
  for (const d of decor) {
    const what = `[data-decor="${d.attrs['data-decor']}"]`;
    if (d.attrs['aria-hidden'] !== 'true') r.fail(`${what} must be aria-hidden="true"`);
    if ('tabindex' in d.attrs || d.tag === 'a' || d.tag === 'button') r.fail(`${what} must not be focusable`);
    // Task 7C: paper-cut accents (heart, sparkle) are decorative <img>s (alt="", aria-hidden, intrinsic size), never SVG outlines.
    // Task 8A-2 (MASTER v1.9 R1): heading stickers (star, bubble, pin) are inline <svg class="decor-sticker">, the last child of an h2.
    // Task 8H (MASTER v1.19): the Contact tape sticker became a map pin ("tape" is no longer a heading sticker).
    const sticker = ['star', 'bubble', 'pin'].includes(d.attrs['data-decor']);
    if (sticker) {
      if (d.tag !== 'svg' || !hasClass(d, 'decor-sticker') || d.attrs.focusable !== 'false') r.fail(`${what} must be an inline <svg class="decor-sticker" focusable="false"> (Task 8A-2), found <${d.tag}>`);
      if (!d.parent || d.parent.tag !== 'h2') r.fail(`${what} must sit inside its section's <h2> (next to the heading)`);
    } else if (d.tag !== 'img') r.fail(`${what} must be a paper-cut <img> (Task 7C), found <${d.tag}>`);
    else {
      if (d.attrs.alt !== '') r.fail(`${what} <img> needs alt=""`);
      for (const a of ['width', 'height']) if (!(a in d.attrs)) r.fail(`${what} <img> missing ${a}`);
      if (!/^assets\/img\/decor-(heart|sparkle)-[ab]\.webp$/.test(d.attrs.src ?? '')) r.fail(`${what} <img> src must be assets/img/decor-*.webp (got ${d.attrs.src})`);
      if (!hasClass(d, 'decor-accent')) r.fail(`${what} <img> needs class decor-accent`);
    }
    const s = sectionOf(d);
    // Task 7F (MASTER §5.2.2 v1.4) + Task 8A-2 (v1.9 R1): below the hero only in Why, Services, Reviews, First visit, Contact
    if (!s || !['hero', 'why', 'services', 'reviews', 'first-visit', 'contact-block'].some((c) => hasClass(s, c))) r.fail(`${what} found outside the hero, Why, Services, Reviews, First visit and Contact sections`);
    // hero accents are positioned in % of the photo box: they must live inside .hero .photo
    if (s && hasClass(s, 'hero')) { let n = d.parent; while (n && !hasClass(n, 'photo')) n = n.parent; if (!n) r.fail(`${what} in the hero must sit inside .photo (its positioning box)`); }
  }
  // at most 3 accents per section; the exact Task 7A set
  for (const s of all((e) => e.tag === 'section')) {
    const n = within(s, (e) => 'data-decor' in e.attrs).length;
    if (n > 3) r.fail(`section "${s.attrs.id ?? s.attrs.class}" has ${n} decorative accents (max 3, MASTER §5.2.2)`);
  }
  const count = (sel, kind) => { const s = all(sel)[0]; return s ? within(s, (e) => e.attrs['data-decor'] === kind).length : 0; };
  const isHero = (e) => e.tag === 'section' && hasClass(e, 'hero');
  const isWhy = (e) => e.tag === 'section' && hasClass(e, 'why');
  // P1-A14 (Task 7b): one heart in the hero (was 2 hearts + 1 sparkle)
  if (count(isHero, 'heart') !== 1 || count(isHero, 'sparkle') !== 0) r.fail(`hero needs exactly 1 heart and no sparkle (found ${count(isHero, 'heart')} + ${count(isHero, 'sparkle')})`);
  // P1-A14 (Task 7b, Pao 2026-12-24): the facts section has no decoration (Task 8A-2 had a star next to its heading)
  if (count(isWhy, 'star') + count(isWhy, 'sparkle') + count(isWhy, 'heart') !== 0) r.fail(`the facts section (#why) has no star, sparkle or heart (found ${count(isWhy, 'star')} star, ${count(isWhy, 'sparkle')} sparkle, ${count(isWhy, 'heart')} heart)`);
  // Task 8A-2: First visit = speech bubble; Task 8H (Pao 2026-12-01): Contact = a map pin (was washi tape; the map card has the tape)
  if (count((e) => e.tag === 'section' && e.attrs.id === 'first-visit', 'bubble') !== 1) r.fail('First visit needs exactly 1 speech-bubble sticker next to its heading');
  if (count((e) => e.tag === 'section' && e.attrs.id === 'contact', 'pin') !== 1 || count((e) => e.tag === 'section' && e.attrs.id === 'contact', 'tape') !== 0) r.fail('Contact needs exactly 1 map-pin sticker next to its heading and no tape sticker');
  // P1-A14 (Task 7b): Services and Reviews keep their yellow marker only (Task 7F/7H had a sparkle and a heart in their headers)
  const isSec = (c) => (e) => e.tag === 'section' && hasClass(e, c);
  if (count(isSec('services'), 'sparkle') + count(isSec('services'), 'heart') !== 0) r.fail(`Services has no paper accent (found ${count(isSec('services'), 'sparkle')} sparkles + ${count(isSec('services'), 'heart')} hearts)`);
  if (count(isSec('promotions'), 'sparkle') + count(isSec('promotions'), 'heart') !== 0) r.fail('Promotions has no decoration (Task 7H: it sits right under the hero accents)');
  if (count(isSec('reviews'), 'heart') + count(isSec('reviews'), 'sparkle') !== 0) r.fail(`Reviews has no paper accent (found ${count(isSec('reviews'), 'heart')} + ${count(isSec('reviews'), 'sparkle')} sparkles)`);
  const belowHero = decor.filter((d) => { const s = sectionOf(d); return !(s && hasClass(s, 'hero')); }).length;
  if (belowHero > 2) r.fail(`${belowHero} decorations below the hero (max 2, MASTER §5.2.2 v1.28; was 6)`);
  // R1: max 1 spot per section below the hero
  for (const s of all((e) => e.tag === 'section' && !hasClass(e, 'hero'))) {
    const n = within(s, (e) => 'data-decor' in e.attrs).length;
    if (n > 1) r.fail(`section "${s.attrs.id ?? s.attrs.class}" has ${n} decoration spots (max 1 per section, MASTER §5.2.2 v1.9 R1)`);
  }
  for (const d of decor) { const s = sectionOf(d); if (s && (hasClass(s, 'services') || hasClass(s, 'reviews'))) { let n = d.parent; while (n && !hasClass(n, 'section-head')) n = n.parent; if (!n) r.fail(`[data-decor] in ${s.attrs.class} must sit in its .section-head`); } }
}

// ---------- Task 7A-fix: LINE ID @dente is CONFIRMED (confirmed-facts.md, Pao 2026-11-25) ----------
// The displayed ID in the contact block and footer is a fact: no ตัวอย่าง badge, no data-ph="sample" around it.
// Links that use oaMessage stay placeholders (behaviour unverified): they keep data-ph="line-id".
{
  const idLinks = all((e) => e.tag === 'a' && text(e).trim() === '@dente');
  if (idLinks.length < 2) r.fail(`expected the confirmed "@dente" shown in the contact block and footer, found ${idLinks.length}`);
  for (const a of idLinks) {
    let row = a.parent; while (row && !(row.tag === 'p' || hasClass(row, 'contact-row'))) row = row.parent;
    let n = a; let sampled = false; while (n) { if (n.attrs?.['data-ph'] === 'sample') sampled = true; n = n.parent; }
    if (sampled) r.fail('confirmed LINE ID "@dente" must not sit inside data-ph="sample"');
    if (row && byClass(row, 'sample-badge').length) r.fail('confirmed LINE ID "@dente" must not carry a ตัวอย่าง badge');
  }
  for (const a of all((e) => e.tag === 'a' && /oaMessage/.test(e.attrs.href ?? ''))) {
    if (a.attrs['data-ph'] !== 'line-id') r.fail(`oaMessage link "${text(a).trim().slice(0, 20)}" must keep data-ph="line-id" (behaviour unverified)`);
  }
}

// ---------- Task 7B checks (AI placeholder photos; MASTER §5.2, §7.5) ----------
{
  const IMG_DIR = join(SITE, 'assets', 'img');
  // Minimal WebP header reader (lossy VP8, lossless VP8L, extended VP8X) — no dependencies.
  const webpSize = (file) => {
    if (!existsSync(file)) return null;
    const b = readFileSync(file);
    if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
    const chunk = b.toString('ascii', 12, 16);
    if (chunk === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    if (chunk === 'VP8L') { const bits = b.readUInt32LE(21); return { w: (bits & 0x3fff) + 1, h: ((bits >>> 14) & 0x3fff) + 1 }; }
    if (chunk === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    return null;
  };
  const kindOf = (e) => {
    for (let n = e; n; n = n.parent) {
      if (hasClass(n, 'promo-card')) return 'promo';
      if (hasClass(n, 'article-card')) return 'article';
      if (hasClass(n, 'hero')) return 'hero';
      if (hasClass(n, 'why')) return 'why';
    }
    return 'other';
  };
  const photos = all((e) => hasClass(e, 'photo'));
  const counts = { hero: 0, why: 0, promo: 0, article: 0, other: 0, real: 0, ph: 0 };
  for (const ph of photos) {
    const kind = kindOf(ph);
    counts[kind]++;
    const where = `${kind} photo`;
    // Task 7D: every photo block is exactly one kind: AI placeholder (data-ph="image") or real photo (data-real="photo").
    const isPh = ph.attrs['data-ph'] === 'image', isReal = ph.attrs['data-real'] === 'photo';
    // P2-A4 (Pao): the picture of an article is our own drawing of its game: neither mark, no badge, and never an AI picture again
    const isOwn = kind === 'article';
    if (isOwn) {
      if (isPh || isReal || byClass(ph, 'sample-badge').length) r.fail(`${where} is our own drawing: no data-ph, no data-real, no ตัวอย่าง badge`);
      if (!/\/card-[a-z]+-\d+\.webp$/.test(within(ph, (e) => e.tag === 'img')[0]?.attrs.src ?? '')) r.fail(`${where} must be a drawn picture, assets/img/card-<game>-<width>.webp`);
    } else if (isPh === isReal) r.fail(`${where} must be exactly one of data-ph="image" (AI placeholder) or data-real="photo"`);
    if (isReal) counts.real++; else if (isPh) counts.ph++;
    if (hasClass(ph, 'ph-img')) r.fail(`${where} still carries the dashed .ph-img panel`);
    if (text(ph).includes('ภาพตัวอย่าง')) r.fail(`${where} still shows the "ภาพตัวอย่าง" label`);
    const img = within(ph, (e) => e.tag === 'img' && !('data-decor' in e.attrs))[0];
    // P1-A14: the kids corner photo is real, but not signed off by the owner: badge and marker until it is.
    // P1-A15 (Task 8, Pao): its own flag kids_photo_approved (before: "approved" of the about text)
    // P1-A19 (Task 11, Pao): the same for the reception photo, clinic.json interior_photo_approved (before: never a badge)
    if (isReal) {
      const [flag, file] = hasClass(ph, 'fact__photo') ? ['kids_photo_approved', 'about.json'] : ['interior_photo_approved', 'clinic.json'];
      const signed = JSON.parse(read(join(ROOT, 'content', file)) ?? '{}')[flag] === true;
      if (signed ? 'data-ph' in ph.attrs || byClass(ph, 'sample-badge').length : ph.attrs['data-ph'] !== 'photo-signoff' || !byClass(ph, 'sample-badge').length) r.fail(`${where} (real) must carry data-ph="photo-signoff" and the ตัวอย่าง badge exactly while it is not signed off (${flag}: ${signed})`);
      const alt = (img?.attrs.alt ?? '').trim();
      if (!alt) r.fail(`${where} (real) needs a non-empty alt`);
      else if (/ตัวอย่าง|\[PH|placeholder|ภาพประกอบ|^(image|photo|รูป|ภาพ)$/i.test(alt)) r.fail(`${where} (real) alt is a placeholder: "${alt}"`);
    } else if (!isOwn) {
      const badge = byClass(ph, 'sample-badge')[0];
      if (!badge || !text(badge).includes('ตัวอย่าง')) r.fail(`${where} needs a visible ตัวอย่าง badge`);
      let link = ph.parent; while (link && link.tag !== 'a') link = link.parent;
      if (link && badge && badge.attrs['aria-hidden'] !== 'true') r.fail(`${where}: badge inside a link must be aria-hidden (link name = title)`);
    }
    if (!img) { r.fail(`${where} has no <img>`); continue; }
    for (const a of ['alt', 'width', 'height', 'srcset', 'sizes']) if (!(a in img.attrs)) r.fail(`${where} <img> missing ${a}`);
    if (img.attrs.decoding !== 'async') r.fail(`${where} <img> needs decoding="async"`);
    if (kind === 'hero') {
      if (img.attrs.loading === 'lazy') r.fail('hero <img> must not be lazy (LCP, MASTER §7.5)');
      if (img.attrs.fetchpriority !== 'high') r.fail('hero <img> needs fetchpriority="high"');
    } else if (img.attrs.loading !== 'lazy') r.fail(`${where} <img> needs loading="lazy"`);
    if ((kind === 'hero' || kind === 'why') && !(img.attrs.alt ?? '').trim()) r.fail(`${where} needs a short Thai alt`);
    if ((kind === 'promo' || kind === 'article') && img.attrs.alt !== '') r.fail(`${where} <img> must have alt="" (the title names the card)`);
    // srcset files exist; width/height = intrinsic size of the largest file
    const entries = (img.attrs.srcset ?? '').split(',').map((s) => s.trim().split(/\s+/)).filter((x) => x[0]);
    let largest = null;
    for (const [src, desc] of entries) {
      const dim = webpSize(join(SITE, src));
      if (!dim) { r.fail(`${where}: srcset file missing or not WebP: ${src}`); continue; }
      if (desc !== `${dim.w}w`) r.fail(`${where}: srcset descriptor ${desc} ≠ file width ${dim.w}w (${src})`);
      if (!largest || dim.w > largest.w) largest = dim;
    }
    if (largest && (Number(img.attrs.width) !== largest.w || Number(img.attrs.height) !== largest.h)) {
      r.fail(`${where}: width/height ${img.attrs.width}×${img.attrs.height} ≠ largest file ${largest.w}×${largest.h}`);
    }
  }
  for (const [k, n] of Object.entries({ hero: 1, why: 2 /* P1-A14: + the kids corner (was 1) */, promo: wantPromoPhotos, article: wantArticles })) {
    if (counts[k] !== n) r.fail(`expected ${n} ${k} photo(s), found ${counts[k]}`);
  }
  // Task 7D: the Why slot holds the owner's real reception photo; the others (hero, the promotions) stay AI placeholders (P2-A4: no longer the articles).
  const wantPh = 1 + wantPromoPhotos;                                 // P1-A11: was 8 (4 + the fixed 4 promotions)
  if (counts.real !== 2 || counts.ph !== wantPh) r.fail(`expected 2 real photos (reception, kids corner) + ${wantPh} AI placeholders, found ${counts.real} real + ${counts.ph} placeholder`);
  const whyPhoto = photos.find((p) => kindOf(p) === 'why');
  if (whyPhoto && whyPhoto.attrs['data-real'] !== 'photo') r.fail('Why photo must be data-real="photo" (owner\'s reception photo, Task 7D)');
  if (!/<!--\s*\[REAL\][^>]*-->/.test(html)) r.fail('real photo needs a "<!-- [REAL] owner\'s phone photo; pending client sign-off ... -->" comment');
  if ((visible.match(/\[PH alt\]/g) ?? []).length + (html.match(/<!--[^>]*\[PH alt\][^>]*-->/g) ?? []).length < 1) {
    r.fail('hero image needs an HTML comment "[PH alt] rewrite for the final photo"');
  }
  // P1-A15 (Task 8, Pao): no dashed placeholder panel at all (before: the QR and map slots in the contact block were allowed).
  const panels = all((e) => hasClass(e, 'ph-img'));
  if (panels.length) r.fail(`${panels.length} .ph-img panel(s) left; the page has no empty boxes`);
  // Weight budget on disk (largest widths): ≤ 120 KB, hero ≤ 150 KB.
  if (existsSync(IMG_DIR)) {
    for (const f of readdirSync(IMG_DIR).filter((x) => x.endsWith('.webp'))) {
      const kb = statSync(join(IMG_DIR, f)).size / 1024;
      const max = f.startsWith('hero-') ? 150 : 120;
      if (kb > max) r.fail(`assets/img/${f} is ${kb.toFixed(1)} KB (max ${max} KB)`);
    }
  }
}

// ---------- P1-A7 (Task 3a): every built page ----------
// Every index.html of the build (home, en home, /services/, the 11 service pages): lang (th, or en under en/), the skip
// link is the first focusable element and points at the main landmark, exactly one h1 and it is the first heading,
// heading levels never skip, one <header>, <main id="main">, <footer>, a non-empty <title> unique across the build.
if (!process.env.CHECK_ROOT) {
  const pagesFound = [];
  const scan = (dir, rel) => { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) { if (f !== 'assets') scan(p, `${rel}${f}/`); } else if (f === '404.html') pagesFound.push(`${rel}404.html`); /* P1-A15 */ else if (f === 'index.html') pagesFound.push(`${rel}index.html`); } };
  scan(SITE, '');
  const titles = new Map();
  for (const rel of pagesFound) {
    const d = parse(read(join(SITE, rel)));
    const ell = (pred) => { const out = []; const w = (n) => { for (const c of n.children) if (c.tag) { if (pred(c)) out.push(c); w(c); } }; w(d); return out; };
    const at = `${rel}:`;
    const wantLang = rel.startsWith('en/') ? 'en' : 'th';
    const h = ell((e) => e.tag === 'html')[0];
    if (!h || h.attrs.lang !== wantLang) r.fail(`${at} <html lang="${wantLang}"> missing`);
    const first = ell(isFocusable)[0];
    if (!first || !hasClass(first, 'skip-link') || first.attrs.href !== '#main') r.fail(`${at} first focusable element is not the skip link to #main (found ${first ? label(first) : 'none'})`);
    const heads = ell((e) => /^h[1-6]$/.test(e.tag)).map((e) => Number(e.tag[1]));
    if (heads.filter((l) => l === 1).length !== 1 || heads[0] !== 1) r.fail(`${at} needs exactly one h1 as the first heading (levels ${heads.join(',')})`);
    if (heads.some((l, i) => i > 0 && l > heads[i - 1] + 1)) r.fail(`${at} heading level skips (${heads.join(',')})`);
    const mains = ell((e) => e.tag === 'main');
    if (mains.length !== 1 || mains[0].attrs.id !== 'main') r.fail(`${at} needs one <main id="main">, found ${mains.length}`);
    if (ell((e) => e.tag === 'header').length < 1 || ell((e) => e.tag === 'footer').length < 1) r.fail(`${at} needs <header> and <footer> landmarks`);
    const t = ell((e) => e.tag === 'title')[0];
    const tt = t ? text(t).replace(/\s+/g, ' ').trim() : '';
    if (!tt) r.fail(`${at} <title> is empty`);
    else if (titles.has(tt)) r.fail(`${at} <title> "${tt}" is the same as ${titles.get(tt)}`);
    else titles.set(tt, rel);
  }
  const hasReviews = !!reviewData?.length;                               // P1-A12: /reviews/ is built with at least one review
  const nArt = articleData?.length ?? 0;                                 // P1-A13: the list and one page per article
  // P1-A17 (was 19 +): the English /en/services/, its 11 pages and /en/contact/
  const wantPages = 32 + (hasReviews ? 1 : 0) + (HAS_DENTISTS ? 1 : 0) + (nArt ? nArt + 1 : 0) + (faqAll?.length ? 1 : 0);  // P1-A16: + /faq/  // P1-A15: was 16 +, now with /contact/, /privacy/ and 404.html
  for (const p of ['contact/index.html', 'privacy/index.html', '404.html', 'en/index.html', 'en/services/index.html', 'en/contact/index.html']) if (!pagesFound.includes(p)) r.fail(`no ${p}`);
  if (faqAll?.length && !pagesFound.includes('faq/index.html')) r.fail('no faq/index.html');
  for (const a of articleData ?? []) if (!pagesFound.includes(`articles/${a.id}/index.html`)) r.fail(`no page for the article ${a.id}`);
  if (pagesFound.length < wantPages) r.fail(`expected at least ${wantPages} built pages (home, services, 11 service pages and contact in both languages, about, promotions, privacy, 404${hasReviews ? ', reviews' : ''}${HAS_DENTISTS ? ', dentists' : ''}${nArt ? `, articles and ${nArt} article pages` : ''}${faqAll?.length ? ', faq' : ''}), found ${pagesFound.length}`);
  r.note(`${pagesFound.length} built pages checked (lang, skip link, one h1, heading order, landmarks, unique titles)`);
}

r.note(`${all(() => true).length} elements parsed`);
r.done();
