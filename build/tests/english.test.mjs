// Task 9 (P1-A17): the English pages: texts word for word from the source file, pages, menus, language switcher, hreflang, and
// what a release does with and without approved English.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { loadContent, validateContent } from '../content.mjs';
import { timeRangeText, timeRangeHtml } from '../units.mjs';
import { privateWithReviewer } from './article-fixtures.mjs';
import { editJson, releaseAssets } from './release-fixtures.mjs';
import { approvedContent, deadLinks, unmarkedThai, SITE_URL } from './english-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-27T05:00:00Z');
const json = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const SOURCE = json('for-claude/specs/2026-12-25-phase1-task9-english.json');
const SEO = json('for-claude/specs/2026-12-27-phase1-task10-seo.json');
const C = loadContent(join(ROOT, 'content')).content;
const IDS = C.services.map((s) => s.id);
const FEATURED = C.services.filter((s) => s.featured).sort((a, b) => a.featured - b.featured);
const HOME_FAQ = C.faq.questions.filter((q) => q.home).sort((a, b) => a.home - b.home);
const EN_REVIEW = C.reviews.find((r) => r.lang === 'en');
const EN_PAGES = ['en/index.html', 'en/services/index.html', ...IDS.map((id) => `en/services/${id}/index.html`), 'en/contact/index.html'];

const tmp = (label) => mkdtempSync(join(tmpdir(), `dente-en-${label}-`));
const has = (lines, ...parts) => lines.some((l) => parts.every((p) => l.includes(p)));
const ESC = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
const unesc = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, k) => ESC[k]);
const strip = (html) => unesc(html.replace(/<!--[\s\S]*?-->/g, '').replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const tagless = (s) => s.replace(/<[^>]+>/g, '');
const main = (html) => /<main id="main"(?: class="care")?>([\s\S]*?)<\/main>/.exec(html)[1];
const section = (html, id) => new RegExp(`<section id="${id}"[\\s\\S]*?</section>`).exec(html)?.[0] ?? null;
const HEADER = /<nav id="site-nav"[^>]*>([\s\S]*?)<\/nav>/;
const FOOTER = /<nav class="site-footer__nav"[^>]*>([\s\S]*?)<\/nav>/;
const menu = (html, re) => [...re.exec(html)[1].matchAll(/<a ([^>]*)>([^<]+)<\/a>/g)].map((m) => ({ text: unesc(m[2]), href: /href="([^"]*)"/.exec(m[1])[1], thai: /hreflang="th"/.test(m[1]), current: /aria-current="page"/.test(m[1]) }));
const switcher = (html) => { const m = /<p class="lang-switch">[\s\S]*?<a href="([^"]*)" lang="(\w+)" hreflang="(\w+)">/.exec(html); return m && { href: m[1], lang: m[2], hreflang: m[3] }; };
const title = (html) => unesc(/<title>([^<]*)<\/title>/.exec(html)[1]);
const description = (html) => { const m = /<meta name="description" content="([^"]*)">/.exec(html); return m && unesc(m[1]); };

function run(opts = {}) {
  const outDir = join(tmp('out'), 'dist');
  const result = build({ mode: 'preview', outDir, now: NOW, privateDir: privateWithReviewer(), ...opts });
  return { result, outDir, read: (p) => readFileSync(join(outDir, p), 'utf8') };
}
const once = (make) => { let v; return () => (v ??= make()); };
const seed = once(() => run());
// Task 11: the real templates (before: a copy without its placeholder markers)
const release = (contentOpts, opts = {}) => run({ mode: 'release', contentDir: approvedContent(contentOpts), assetsDir: releaseAssets(), privateDir: privateWithReviewer({ approved: true }), ...opts });
const both = once(() => release());
const thaiOnly = once(() => release({ english: false }));   // Task 10: it needs the address too (before: null)

// ---------- texts ----------

// Where each part of the source file is stored. A key may carry "_html": the same words with line-break spans.
test('texts: every text of the source file is stored word for word where its Thai twin lives', () => {
  let n = 0;
  const same = (want, got, where) => {
    if (Array.isArray(want)) { assert.equal(got?.length, want.length, where); return want.forEach((w, i) => same(w, got[i], `${where}[${i}]`)); }
    if (typeof want === 'object') { for (const [k, w] of Object.entries(want)) same(w, got?.[k] ?? got?.[`${k}_html`], `${where}.${k}`); return; }
    n++;
    assert.equal(typeof got === 'string' ? tagless(got) : got, want, where);
  };
  n++;                                           // Task 11 (Pao): reviews.more was removed, no page used it any more
  same({ ...SOURCE.ui, reviews: Object.fromEntries(Object.entries(SOURCE.ui.reviews).filter(([k]) => k !== 'more')) }, C.en, 'ui');
  const { facts: { kids_alt, ...facts }, ...home } = SOURCE.home;
  same({ ...home, facts }, C.en.home, 'home');
  same(kids_alt, C.about.kids_alt.en, 'about.kids_alt');
  for (const [id, texts] of Object.entries(SOURCE.faq)) { const q = C.faq.questions.find((x) => x.id === id); same(texts, { question: q.question.en, answer: q.answer.en }, `faq.${id}`); }
  for (const [id, texts] of Object.entries(SOURCE.services)) { const s = C.services.find((x) => x.id === id); same(texts, Object.fromEntries(Object.keys(texts).map((f) => [f, s[f].en])), `services.${id}`); }
  same(SOURCE.clinic.address, C.clinic.address.en, 'clinic.address');
  const leaves = (v) => (typeof v === 'string' ? 1 : Object.values(v).reduce((sum, x) => sum + leaves(x), 0));
  assert.equal(n, leaves(SOURCE) - 1, 'every text but hours_format, which is a form and not a text');
});

test('texts: nothing English is approved, and the drafts stay marked as drafts', () => {
  assert.equal(C.en._approved, false);
  for (const list of [C.services, C.reviews, C.faq.questions, [C.about]]) for (const x of list) assert.equal(x.approved.en, false, x.id);
  for (const s of C.services) assert.equal(s.en_draft, true, s.id);
});

test('texts: a Thai text of these pages without English is null, so it can be found', () => {
  const nulls = (v, path = '') => (v === null ? [path] : typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => nulls(x, path ? `${path}.${k}` : k)) : []);
  assert.deepEqual(nulls(C.en).sort(), ['reviews.name']);   // Task 10 gave the subtitle and the reviewer line
  assert.equal(C.clinic.hero_photo.alt.en, null);           // Task 11: the alt of the hero photo stands with the photo
});

test('times: 12-hour in English, in the form of the source file; Thai as before', () => {
  assert.equal(timeRangeText('17:00', '20:00', 'en'), SOURCE.clinic.hours_format);
  assert.equal(timeRangeText('09:00', '17:00', 'en'), '9:00 am–5:00 pm');
  assert.equal(timeRangeText('12:00', '00:30', 'en'), '12:00 pm–12:30 am');
  assert.equal(timeRangeHtml('17:00', '20:00', 'en'), '<span class="nobreak">5:00 pm–8:00 pm</span>');
  assert.equal(timeRangeText('17:00', '20:00', 'th'), '17.00–20.00 น.');
});

// ---------- pages ----------

test('pages: home, services, one page per service and contact, and nothing else, in English', () => {
  assert.equal(seed().result.exitCode, 0, seed().result.report.join('\n'));
  assert.deepEqual(seed().result.written.filter((p) => p.startsWith('en/')).sort(), [...EN_PAGES].sort());
  for (const p of EN_PAGES) assert.match(seed().read(p), /<html lang="en">/, p);
});

test('language: any Thai left on an English page is marked lang="th"', () => {
  for (const p of EN_PAGES) assert.deepEqual(unmarkedThai(seed().read(p)), [], p);
});

test('links: no dead link and no missing file or anchor on any page, in both languages', () => {
  assert.deepEqual(deadLinks(seed().outDir, seed().result.written), []);
});

test('English home: the sections of the brief in the order of the Thai home; no promotions, no articles', () => {
  const html = main(seed().read('en/index.html'));
  const ids = (h) => [...h.matchAll(/<section (?:id="([\w-]+)"|class="(hero)")/g)].map((m) => m[1] ?? m[2]);
  assert.deepEqual(ids(html), ['hero', 'why', 'first-visit', 'services', 'reviews', 'faq', 'contact']);
  const thai = ids(main(seed().read('index.html')));
  assert.deepEqual(thai.filter((id) => ids(html).includes(id)), ids(html));
  assert.doesNotMatch(html, /promo-card|article-card/);
});

test('English home: every text of the source file is on the page', () => {
  const text = strip(seed().read('en/index.html')), html = unesc(seed().read('en/index.html'));
  const all = (v) => (typeof v === 'string' ? [v] : Object.values(v).flatMap(all));
  for (const t of all(SOURCE.home)) assert.ok(text.includes(t) || html.includes(`alt="${t}"`), t);
  for (const q of Object.values(SOURCE.faq)) for (const t of [q.question, q.answer]) assert.ok(text.includes(t), t);
  for (const t of [SOURCE.ui.reviews.note, SOURCE.ui.contact.maps, SOURCE.ui.contact.address, SOURCE.ui.contact.hours, SOURCE.ui.contact.phone, SOURCE.clinic.address]) assert.ok(text.includes(t), t);
});

test('English home: h1, hours from clinic.json, and the seven services in the same order', () => {
  const html = seed().read('en/index.html');
  assert.equal(strip(/<h1[\s\S]*?<\/h1>/.exec(html)[0]), 'Dental care at Dente Social security accepted');
  for (const re of [/<p class="hero__hours">[\s\S]*?<\/p>/, /<table class="hours">[\s\S]*?<\/table>/]) {
    const t = strip(re.exec(html)[0]);
    for (const h of C.clinic.hours) { assert.ok(t.includes(h.days.en), t); assert.ok(t.includes(timeRangeText(h.open, h.close, 'en')), t); }
  }
  const items = [...section(html, 'services').matchAll(/<a class="service-item" href="([^"]*)"[\s\S]*?service-item__name">([^<]*)</g)].map((m) => [m[1], unesc(m[2])]);
  assert.deepEqual(items, FEATURED.map((s) => [`services/${s.id}/index.html`, s.short?.en ?? s.name.en]));
  assert.match(section(html, 'services'), /<a class="view-all[^"]*" href="services\/index\.html">See all services /);
});

// Task 10: the whole text and no link to the Thai page (before: three lines and the link)
test('English home: one static review card, the one written in English, word for word, whole, with no link to a Thai page', () => {
  const sec = section(seed().read('en/index.html'), 'reviews');
  assert.equal(sec.match(/<article class="review-card"/g).length, 1);
  assert.doesNotMatch(sec, /carousel|card-tape|bigmark|view-all|review-card__more|<a /);
  assert.equal(unesc(/<blockquote[^>]*><p>([\s\S]*?)<\/p>/.exec(sec)[1]), EN_REVIEW.text);
  assert.match(sec, /<ul class="review-row review-row--whole" role="list">/);
  assert.match(readFileSync(join(ROOT, 'assets/css/components.css'), 'utf8'), /\.review-row--whole \.review-card__quote p \{[^}]*line-clamp: none/);
  assert.match(sec, /<span class="review-card__name">G\.<\/span>/);
});

test('English home: the texts of Task 10 for the review section: its subtitle, the score and the reviewer', () => {
  const sec = section(seed().read('en/index.html'), 'reviews'), t = SEO.missing_english;
  assert.match(sec, new RegExp(`<p class="section-head__sub">${t.reviews_subtitle}</p>`));
  assert.match(sec, new RegExp(`<div class="stars" role="img" aria-label="${t.rating.replace('{n}', '5')}">[\\s\\S]*<span class="stars__text">5 out of 5</span>`));
  assert.match(sec, new RegExp(`<article class="review-card"[^>]* aria-label="${t.reviewer.replace('{initial}', 'G')}">`));
});

test('Thai home: its review cards keep their three lines and their link', () => {
  const sec = section(seed().read('index.html'), 'reviews');
  assert.doesNotMatch(sec, /review-row--whole/);
  assert.equal(sec.match(/<a class="review-card__more"/g).length, 3);
});

test('English home: the eight questions in their order, no link to all questions; service links stay in English', () => {
  const sec = section(seed().read('en/index.html'), 'faq');
  assert.deepEqual([...sec.matchAll(/<summary[^>]*><span>([\s\S]*?)<\/span><svg/g)].map((m) => strip(m[1])), HOME_FAQ.map((q) => q.question.en));
  assert.doesNotMatch(sec, /view-all|faq\/index/);
  assert.deepEqual([...sec.matchAll(/<a class="faq-item__link" href="([^"]*)">([^<]*)</g)].map((m) => [m[1], unesc(m[2])]),
    HOME_FAQ.filter((q) => q.service).map((q) => { const s = C.services.find((x) => x.id === q.service); return [`services/${s.id}/index.html`, `See service: ${s.short?.en ?? s.name.en}`]; }));
});

test('English service pages: each shows its own texts under the English headings, and no questions', () => {
  for (const s of C.services) {
    const html = main(seed().read(`en/services/${s.id}/index.html`)), text = strip(html), src = SOURCE.services[s.id];
    assert.equal(strip(/<h1[\s\S]*?<\/h1>/.exec(html)[0]), s.name.en);
    for (const t of [src.subtitle, src.feel, ...src.suits, ...src.steps, ...src.aftercare, SOURCE.ui.service.cost_ask, C.en.disclaimer]) assert.ok(text.includes(t), `${s.id}: ${t}`);
    const { suits, steps, feel, aftercare, cost } = SOURCE.ui.service;
    assert.deepEqual([...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => strip(m[1])), [suits, steps, feel, aftercare, cost], s.id);
    assert.doesNotMatch(html, /<details/);
  }
});

test('English contact: title, hours, ways to book, address, Maps, licence', () => {
  const html = main(seed().read('en/contact/index.html')), text = strip(html);
  assert.equal(strip(/<h1[\s\S]*?<\/h1>/.exec(html)[0]), SOURCE.ui.contact.title);
  for (const t of [SOURCE.ui.contact.note, SOURCE.ui.contact.maps, SOURCE.clinic.address, '9:00 am–5:00 pm', '5:00 pm–8:00 pm', 'Book via LINE @dente', 'Tel. 091 824 2256', 'Facebook Dente Clinic', C.clinic.licence.number]) assert.ok(text.includes(t), t);
  assert.ok(html.includes(`alt="${SOURCE.ui.contact.photo_alt}"`));
});

test('LINE: the prefilled text is English, with the service name on a service page', () => {
  const prefills = (html) => [...new Set([...html.matchAll(/oaMessage\/%40dente\/\?([^"]*)"/g)].map((m) => decodeURIComponent(unesc(m[1]))))];
  for (const p of ['en/index.html', 'en/services/index.html', 'en/contact/index.html']) assert.deepEqual(prefills(seed().read(p)), [SOURCE.ui.line_prefill], p);
  for (const s of C.services) assert.deepEqual(prefills(main(seed().read(`en/services/${s.id}/index.html`))), [`Interested in booking: ${s.name.en}`], s.id);
});

test('titles and descriptions: English, one title per page; a service page has its name and its subtitle', () => {
  const { site_title, description: general } = SOURCE.ui.meta;
  // Task 10: the home title and the descriptions of the services list and the contact page are new (before: "Home | …", one text)
  const want = {
    'en/index.html': [SEO.titles.home.en, general], 'en/services/index.html': [`Our services | ${site_title}`, SEO.descriptions.en.services],
    'en/contact/index.html': [`Contact and directions | ${site_title}`, SEO.descriptions.en.contact],
  };
  for (const [p, [t, d]] of Object.entries(want)) { assert.equal(title(seed().read(p)), t); assert.equal(description(seed().read(p)), d, p); }
  for (const s of C.services) {
    const html = seed().read(`en/services/${s.id}/index.html`);
    assert.equal(title(html), `${s.name.en}, Dente Clinic Nakhon Si Thammarat`);
    assert.equal(description(html), SOURCE.services[s.id].subtitle);
  }
});

// ---------- menus and switcher ----------

test('menus: English pages only; the footer adds the dentists page, marked as Thai', () => {
  for (const p of EN_PAGES) {
    const html = seed().read(p);
    assert.deepEqual(menu(html, HEADER).map((l) => l.text), ['Home', 'Our services', 'Contact us'], p);
    assert.deepEqual(menu(html, FOOTER).map((l) => [l.text, l.thai]), [['Home', false], ['Our services', false], ['Contact us', false], ['Dentists (Thai)', true]], p);
  }
  assert.equal(menu(seed().read('en/services/braces/index.html'), HEADER).find((l) => l.current).text, 'Our services');
  assert.match(seed().read('en/index.html'), /<a class="btn btn-pill-link btn-run" href="\.\.\/dentists\/index\.html" hreflang="th">[\s\S]{0,120}<span>See our dentists \(Thai\)<\/span><svg[^>]*><path[^>]*><\/svg><\/a>/);
});

test('menus: without a dentists page its two links are left out', () => {
  const { read, result } = run({ privateDir: undefined });
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  assert.doesNotMatch(read('en/index.html'), /dentists\//);
});

test('Thai-only pages: linked from an English page only where the label says "(Thai)"', () => {
  const en = new Set(EN_PAGES);
  for (const p of EN_PAGES) {
    const html = seed().read(p).replace(/<p class="lang-switch">[\s\S]*?<\/p>/, '').replace(/<a class="lang-link"[\s\S]*?<\/a>/g, '');
    for (const [, href, attrs, label] of html.matchAll(/<a [^>]*?href="([^"#:]+\/?index\.html)(?:#[^"]*)?"([^>]*)>([\s\S]*?)<\/a>/g)) {
      const target = join(p, '..', href).replace(/\\/g, '/');
      if (!en.has(target)) { assert.match(strip(label), /\(Thai\)$/, `${p}: ${target}`); assert.match(attrs, /hreflang="th"/, `${p}: ${target}`); }
    }
  }
});

test('switcher: the same page in the other language when it exists, else that language\'s home', () => {
  const { result, read } = seed();
  const at = (p, href) => join(p, '..', href).replace(/\\/g, '/');
  for (const p of result.written.filter((x) => x !== '404.html')) {
    const s = switcher(read(p)), english = p.startsWith('en/'), twin = english ? p.slice(3) : `en/${p}`;
    assert.equal(s.lang, english ? 'th' : 'en', p);
    assert.equal(at(p, s.href), result.written.includes(twin) ? twin : english ? 'index.html' : 'en/index.html', p);
  }
});

// ---------- hreflang ----------

const alternates = (html) => [...html.matchAll(/<link rel="alternate" hreflang="(\w+)" href="([^"]*)">/g)].map((m) => [m[1], m[2]]);

test('hreflang: left out while site_url is null; the preview report names it as a release blocker', () => {
  for (const p of seed().result.written) assert.deepEqual(alternates(seed().read(p)), [], p);
  assert.ok(has(seed().result.report, 'site_url', 'hreflang', 'stops'), seed().result.report.join('\n'));
});

test('hreflang: with site_url both twins name both addresses; a page without a twin has none', () => {
  const { read, result } = both();
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  for (const [th, path] of [['index.html', '/'], ['services/index.html', '/services/'], ['services/crowns/index.html', '/services/crowns/'], ['contact/index.html', '/contact/']]) {
    const want = [['th', `${SITE_URL}${path}`], ['en', `${SITE_URL}/en${path}`]];
    assert.deepEqual(alternates(read(th)), want, th);
    assert.deepEqual(alternates(read(`en/${th}`)), want, `en/${th}`);
  }
  for (const p of ['faq/index.html', 'privacy/index.html', '404.html']) assert.deepEqual(alternates(read(p)), [], p);
});

test('validator: site_url is null or the https address of a domain, without a folder', () => {
  const errors = (site_url) => validateContent({ ...C, clinic: { ...C.clinic, site_url } }).errors.filter((e) => e.includes('site_url'));
  for (const ok of [null, 'https://dente.example', 'https://dente.example/']) assert.deepEqual(errors(ok), [], String(ok));
  for (const bad of ['', 'dente.example', 'http://dente.example', 'https://dente.example/clinic/', 'https://dente.example/?x', 5]) assert.equal(errors(bad).length, 1, String(bad));
});

// ---------- release ----------

test('release, English not approved: the Thai site is released, without /en/, switcher, hreflang or dead links', () => {
  const { result, outDir, read } = thaiOnly();
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  assert.ok(!existsSync(join(outDir, 'en')));
  assert.ok(result.written.length > 15);
  for (const p of result.written) assert.doesNotMatch(read(p), /lang-switch|lang-link|site-nav__lang|\/en\/|"en\/|hreflang/, p);
  assert.deepEqual(deadLinks(outDir, result.written), []);
});

test('release, English approved: all English pages, no placeholder, no dead link', () => {
  const { result, outDir, read } = both();
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  assert.deepEqual(result.written.filter((p) => p.startsWith('en/')).sort(), [...EN_PAGES].sort());
  assert.deepEqual(deadLinks(outDir, result.written), []);
  for (const p of EN_PAGES) assert.deepEqual(unmarkedThai(read(p)), [], p);
  assert.equal(switcher(read('services/braces/index.html')).href, '../../en/services/braces/');
});

test('release without site_url: it stops and says why, with English and without', () => {
  for (const english of [true, false]) {
    const { result, outDir } = release({ english, siteUrl: null });
    assert.equal(result.exitCode, 1);
    assert.ok(has(result.report, 'site_url', 'hreflang'), result.report.join('\n'));
    assert.ok(!existsSync(outDir));
  }
});

// One service the clinic has not approved in English, or whose English is not complete.
const GAPS = {
  'not approved': (s) => ({ ...s, approved: { th: true, en: false } }),
  'one text missing': (s) => ({ ...s, feel: { ...s.feel, en: null } }),
  'no English at all': (s) => ({ ...s, name: { ...s.name, en: null }, subtitle: { ...s.subtitle, en: null }, suits: { ...s.suits, en: null }, steps: { ...s.steps, en: null }, feel: { ...s.feel, en: null }, aftercare: { ...s.aftercare, en: null } }),
};
for (const [what, change] of Object.entries(GAPS)) {
  test(`release, braces ${what}: it is on no English page, its Thai page leads to the English home, nothing else is missing`, () => {
    const { result, outDir, read } = release({ more: (edit) => edit('services', (list) => list.map((s) => (s.id === 'braces' ? change(s) : s))) });
    assert.equal(result.exitCode, 0, result.report.join('\n'));
    assert.deepEqual(result.written.filter((p) => p.startsWith('en/')).sort(), EN_PAGES.filter((p) => !p.includes('braces')).sort());
    assert.ok(result.written.includes('services/braces/index.html'));
    for (const p of result.written.filter((x) => x.startsWith('en/'))) assert.doesNotMatch(read(p), /services\/braces|"braces\/|>Braces</, p);
    assert.equal(switcher(read('services/braces/index.html')).href, '../../en/');
    assert.deepEqual(alternates(read('services/braces/index.html')), []);
    assert.deepEqual(deadLinks(outDir, result.written), []);
    assert.ok(has(result.report, 'services (en)', '"braces"'), result.report.join('\n'));
  });
}

test('preview: a service without its English is left out in English too, instead of a half empty page', () => {
  const contentDir = join(tmp('gap'), 'content');
  cpSync(join(ROOT, 'content'), contentDir, { recursive: true });
  editJson(contentDir, 'services', (list) => list.map((s) => (s.id === 'braces' ? GAPS['no English at all'](s) : s)));
  const { result, outDir } = run({ contentDir });
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  assert.ok(!existsSync(join(outDir, 'en/services/braces')) && existsSync(join(outDir, 'services/braces')));
  assert.deepEqual(deadLinks(outDir, result.written), []);
});

test('release, English approved but no service, question or review in English: those parts are gone, nothing is dead', () => {
  const no = (list) => list.map((x) => ({ ...x, approved: { th: true, en: false } }));
  const { result, outDir, read } = release({ more: (edit) => { edit('services', no); edit('reviews', no); edit('faq', (f) => ({ ...f, questions: no(f.questions) })); } });
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  assert.deepEqual(result.written.filter((p) => p.startsWith('en/')).sort(), ['en/contact/index.html', 'en/index.html']);
  const html = read('en/index.html');
  for (const id of ['services', 'reviews', 'faq']) assert.equal(section(html, id), null, id);
  assert.deepEqual(menu(html, HEADER).map((l) => l.text), ['Home', 'Contact us']);
  assert.deepEqual(deadLinks(outDir, result.written), []);
});

// ---------- Task 10: the language link in the header and in the menu panel ----------

// The two links above the footer: [the header row, the top of the menu panel].
const langLinks = (html) => [...html.matchAll(/<a class="lang-link" href="([^"]*)" hreflang="(\w+)">([\s\S]*?)<\/a>/g)].map((m) => ({ href: m[1], lang: m[2], name: strip(m[3]), shown: strip(m[3].replace(/<span class="visually-hidden"[^>]*>[^<]*<\/span>/g, '')) }));

test('language link: in the header row and first in the menu panel of every page, to the same page as the footer link', () => {
  for (const p of seed().result.written) {
    const html = seed().read(p), links = langLinks(html), foot = switcher(html);
    assert.equal(links.length, 2, p);
    for (const l of links) { assert.equal(l.href, foot.href, p); assert.equal(l.lang, foot.lang, p); }
    assert.match(html, /<nav id="site-nav"[^>]*>\s*<p class="site-nav__lang"><a class="lang-link"/, p);
    assert.match(html, /<\/nav>\s*<a class="lang-link"[\s\S]*?<\/a>\s*<div class="site-header__actions">/, p);
  }
});

test('language link: shows "EN" or "ไทย"; its name says what it does and in which language, each word in its own lang', () => {
  assert.deepEqual(langLinks(seed().read('index.html')).map((l) => [l.shown, l.name]), Array(2).fill(['EN', 'เปลี่ยนภาษา: EN English']));
  assert.deepEqual(langLinks(seed().read('en/index.html')).map((l) => [l.shown, l.name]), Array(2).fill(['ไทย', 'Change language: ไทย']));
  assert.match(seed().read('index.html'), /<span lang="en">EN<\/span>/);
  assert.match(seed().read('en/index.html'), /<span lang="th">ไทย<\/span>/);
});
