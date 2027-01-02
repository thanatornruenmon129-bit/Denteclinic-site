// Task 3a (P1-A7): services data, collection pages (/services/ + one page per service), home services section from
// data, nav target, hero button omission, icons, and the release gate on the new pages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { editJson, finishPrivacy, plainPages, plainWords, releaseAssets } from './release-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TEMPLATES = join(ROOT, 'templates');
const NOW = new Date('2026-12-22T05:00:00Z');
const tmp = (label) => mkdtempSync(join(tmpdir(), `dente-3a-${label}-`));
const read = (dir, path) => plainWords(readFileSync(join(dir, path), 'utf8'));
const has = (lines, ...parts) => lines.some((l) => parts.every((p) => l.includes(p)));
const SEED = JSON.parse(readFileSync(join(ROOT, 'content', 'services.json'), 'utf8'));
const IDS = SEED.map((s) => s.id);
const FEATURED = ['general-dentistry', 'pediatric-dentistry', 'braces', 'dental-implants', 'whitening', 'dentures', 'root-canal'];

// A copy of the seed content with services.json (and optionally clinic.json) changed.
function contentWith(editServices, editClinic) {
  const dir = tmp('content');
  cpSync(join(ROOT, 'content'), dir, { recursive: true });
  const services = JSON.parse(read(dir, 'services.json'));
  writeFileSync(join(dir, 'services.json'), JSON.stringify(editServices(services) ?? services, null, 2));
  if (editClinic) {
    const clinic = JSON.parse(read(dir, 'clinic.json'));
    editClinic(clinic);
    writeFileSync(join(dir, 'clinic.json'), JSON.stringify(clinic, null, 2));
  }
  return dir;
}
const approve = (ids) => (list) => list.map((s) => (ids.includes(s.id) ? { ...s, approved: { th: true, en: false } } : s));

let seed;
function seedPreview() {
  if (!seed) {
    const outDir = join(tmp('preview'), 'dist');
    seed = { outDir, result: build({ mode: 'preview', outDir, now: NOW }) };
  }
  return seed;
}

const main = (html) => /<main id="main">([\s\S]*?)<\/main>/.exec(html)[1];
const section = (html) => /<section id="services"[\s\S]*?<\/section>/.exec(html)?.[0];
const links = (html, re) => [...re.exec(html)[1].matchAll(/<a ([^>]*)>([^<]+)<\/a>/g)].map((m) => ({ attrs: m[1], text: m[2] }));
const HEADER_NAV = /<nav id="site-nav"[^>]*>([\s\S]*?)<\/nav>/;
const FOOTER_NAV = /<nav class="site-footer__nav"[^>]*>([\s\S]*?)<\/nav>/;
const hrefOf = (attrs) => /href="([^"]*)"/.exec(attrs)[1];
const items = (html) => [...html.matchAll(/<a class="service-item" href="([^"]+)"[^>]*>[\s\S]*?<span class="service-item__name">([\s\S]*?)<\/span>\s*<\/a>/g)]
  .map((m) => ({ href: m[1], name: m[2] }));

// Minimal clean templates (no placeholder markers) with nav, assets and the switcher, so a release can pass the gate.
function cleanTemplates() {
  const dir = tmp('tpl');
  mkdirSync(join(dir, 'partials'), { recursive: true });
  mkdirSync(join(dir, 'pages'));
  cpSync(join(TEMPLATES, 'partials', 'icons'), join(dir, 'partials', 'icons'), { recursive: true });
  writeFileSync(join(dir, 'layout.html'), '<!doctype html>\n<html lang="{{lang}}">\n<head><title>{{page.title}}</title><link rel="stylesheet" href="{{u.css_main}}"></head>\n<body><a class="skip-link" href="#main">{{ui.skip_link}}</a>\n<a class="site-logo" href="{{u.home}}">logo</a>\n<nav id="site-nav"><ul>{{#each nav}}<li><a href="{{this.href}}"{{#if this.current}} aria-current="page"{{/if}}>{{this.label}}</a></li>{{/each}}</ul></nav>\n{{> body}}\n<nav class="site-footer__nav"><ul>{{#each footer_nav}}<li><a href="{{this.href}}">{{this.label}}</a></li>{{/each}}</ul></nav>\n</body>\n</html>\n');
  writeFileSync(join(dir, 'pages', 'home.html'), '<main id="main"><h1>{{page.title}}</h1>{{#if featured_services}}<section id="services"></section>{{/if}}{{#if section_ids.services}}<a class="btn btn-secondary" href="#services">x</a>{{/if}}</main>\n');
  writeFileSync(join(dir, 'pages', 'services.html'), '<main id="main"><h1>{{page.title}}</h1><ul>{{#each services}}<li><a class="service-item" href="{{this.href}}"><span class="service-item__name">{{this.name}}</span>\n</a></li>{{/each}}</ul></main>\n');
  writeFileSync(join(dir, 'pages', 'service.html'), '<main id="main"><h1>{{service.name}}</h1></main>\n');
  plainPages(dir);
  return dir;
}

// ---------- collection pages ----------

test('preview: /services/ and one page per service at /services/<id>/ (all 11, English slugs from ids)', () => {
  const { outDir, result } = seedPreview();
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  assert.ok(existsSync(join(outDir, 'services', 'index.html')));
  assert.deepEqual(readdirSync(join(outDir, 'services')).filter((f) => f !== 'index.html').sort(), [...IDS].sort());
  for (const id of IDS) {
    assert.ok(result.written.includes(`services/${id}/index.html`), id);
    assert.ok(existsSync(join(outDir, 'services', id, 'index.html')), id);
  }
  assert.ok(has(result.report, 'Thai (th): 24 pages built', 'faq/index.html', 'contact/index.html', 'privacy/index.html', '404.html','articles/index.html', 'articles/how-to-brush/index.html','about/index.html', 'promotions/index.html', 'reviews/index.html','services/index.html', 'services/braces/index.html'), result.report.join('\n'));
});

test('a service page: one h1 = the full Thai name inside its own page header wrapper; title "<name> | Dente Clinic นครศรีธรรมราช"', () => {
  const { outDir } = seedPreview();
  for (const s of SEED) {
    const html = read(outDir, `services/${s.id}/index.html`);
    const esc = s.name.th.replace(/[()]/g, '\\$&');
    assert.equal(html.match(/<h1[\s>]/g).length, 1, s.id);
    // Task 3b: the header has a text column and, beside it, the place for the Phase 2 visual
    // a name of several phrases breaks only between them (each phrase one .nowrap unit); a one-phrase name is plain text
    const parts = s.name.th.split(' ');
    const inner = parts.length === 1 ? s.name.th : parts.map((x) => `<span class="nowrap">${x}</span>`).join(' ');
    const toy = s.id === 'crowns';                    // P2-A10: a toy model beside the title
    const care = s.id === 'pediatric-dentistry';      // P2-A8: this page has a header of its own, with the girl
    const h1 = (care ? /<div class="page-header care-hero">[\s\S]*?<h1[^>]*>([\s\S]*?)<\/h1>/ : /<div class="page-header(?: toy-head)?">\s*(?:<svg[\s\S]*?<\/svg>\s*)*<div class="container service-head">\s*<div class="service-head__text">\s*<h1[^>]*>([\s\S]*?)<\/h1>/).exec(html);
    assert.equal(h1?.[1], inner, s.id);
    // P2-A1: braces has its model there instead of the circle
    assert.equal(/<div class="service-head__visual" aria-hidden="true">/.test(html), s.id !== 'braces' && !care && !toy, s.id);
    assert.equal(/<div class="toy toy--crowns" data-toy="crowns"/.test(html), toy, s.id);
    assert.equal(/<div class="kid" data-kid /.test(html), care, s.id);
    assert.equal(/<div class="braces" data-braces>/.test(html), s.id === 'braces', s.id);
    assert.match(html, new RegExp(`<title>${esc} \\| Dente Clinic นครศรีธรรมราช</title>`), s.id);
    assert.match(html, /<html lang="th">/);
  }
  assert.match(read(outDir, 'services/index.html'), /<title>บริการของเรา \| Dente Clinic นครศรีธรรมราช<\/title>/);
});

// Task 3b replaced the boxed note "ข้อความรอลูกค้า" by the real sections and one badge: service-pages.test.mjs.
test('preview: an approved service page has no sample badge; the others keep theirs', () => {
  const outDir = join(tmp('approved'), 'dist');
  const r = build({ mode: 'preview', outDir, now: NOW, contentDir: contentWith(approve(['braces'])) });
  assert.equal(r.exitCode, 0, r.report.join('\n'));
  // Task 8b: the questions row has its own approval and badge (faq.test.mjs), so the service's own copy is checked without it.
  const braces = main(read(outDir, 'services/braces/index.html')).replace(/<section class="info-row info-row--faq"[\s\S]*?<\/section>/, '');
  assert.doesNotMatch(braces, /sample-badge|data-ph="service-copy"/);
  assert.match(main(read(outDir, 'services/whitening/index.html')), /sample-badge/);
});

test('service page CTA: LINE primary with "สนใจนัดหมาย: <name>" prefilled, no LINE marker (verified), phone link as secondary', () => {
  const html = main(read(seedPreview().outDir, 'services/braces/index.html'));
  const want = `https://line.me/R/oaMessage/%40dente/?${encodeURIComponent('สนใจนัดหมาย: จัดฟัน')}`;
  assert.ok(html.includes(`<a class="btn btn-primary" href="${want}">`), html);
  assert.match(html, /<p class="service-cta__call">หรือโทร <a class="nowrap" href="tel:\+66918242256">091 824 2256<\/a><\/p>/);
  const general = main(read(seedPreview().outDir, 'services/general-dentistry/index.html'));
  assert.ok(general.includes(encodeURIComponent('สนใจนัดหมาย: ทันตกรรมทั่วไป (ขูดหินปูน อุดฟัน ถอนฟัน)')));
});

test('service page: the LINE marker on the CTA follows line_verified', () => {
  for (const verified of [true, false]) {
    const outDir = join(tmp(`line-${verified}`), 'dist');
    const r = build({ mode: 'preview', outDir, now: NOW, contentDir: contentWith(() => {}, (c) => { c.line_verified = verified; }) });
    assert.equal(r.exitCode, 0, r.report.join('\n'));
    assert.equal(/data-ph="line-id"/.test(read(outDir, 'services/braces/index.html')), !verified);
  }
});

test('service page ends its content with the MASTER §8.2 disclaimer (plus the footer one)', () => {
  const html = read(seedPreview().outDir, 'services/braces/index.html');
  const th = JSON.parse(read(ROOT, 'content/th.json')).disclaimer;
  assert.ok(main(html).replace(/<span class="nobreak">([^<]*)<\/span>/g, '$1').includes(`<p class="service-disclaimer">${th}</p>`));   // P2-A9: phrases kept whole
  assert.ok(html.includes(`<p class="site-footer__disclaimer">${th}</p>`));
});

// ---------- nested relative URLs (preview and release) ----------

test('preview: nested pages use relative URLs for assets, home, nav, skip link and the switcher', () => {
  const { outDir } = seedPreview();
  const list = read(outDir, 'services/index.html');
  const page = read(outDir, 'services/braces/index.html');
  // Task 9: the switcher goes to the English twin (before: to the English home)
  for (const [html, up, twin] of [[list, '../', 'en/services/index.html'], [page, '../../', 'en/services/braces/index.html']]) {
    assert.doesNotMatch(html, /(?:href|src|srcset)="\//);
    assert.ok(html.includes(`href="${up}assets/css/main.css"`));
    assert.ok(html.includes(`src="${up}assets/js/main.js"`));
    assert.ok(html.includes(`<img src="${up}assets/img/dente-logo-120.png"`));
    assert.ok(html.includes(`class="site-logo" href="${up}index.html"`));
    assert.ok(html.includes('<a class="skip-link" href="#main">'));
    assert.match(html, new RegExp(`class="lang-switch"[\\s\\S]*?href="${(up + twin).replace(/\./g, '\\.')}"`));
  }
  const nav = links(page, HEADER_NAV);
  assert.equal(hrefOf(nav.find((l) => l.text === 'โปรโมชัน').attrs), '../../promotions/index.html');   // Task 5: its own page
  assert.equal(hrefOf(nav.find((l) => l.text === 'หน้าแรก').attrs), '../../index.html');
  assert.equal(hrefOf(nav.find((l) => l.text === 'บริการของเรา').attrs), '../index.html');
  assert.equal(hrefOf(links(list, HEADER_NAV).find((l) => l.text === 'บริการของเรา').attrs), 'index.html');
});

test('release: nested pages link with "/"-ending relative URLs; only approved services get pages', () => {
  const outDir = join(tmp('relrel'), 'dist');
  const r = build({ mode: 'release', outDir, now: NOW, templatesDir: cleanTemplates(), contentDir: finishPrivacy(contentWith(approve(['braces', 'whitening']))), assetsDir: releaseAssets() });
  assert.equal(r.exitCode, 0, r.report.join('\n'));
  assert.deepEqual(readdirSync(join(outDir, 'services')).sort(), ['braces', 'index.html', 'whitening']);
  const page = read(outDir, 'services/braces/index.html');
  assert.ok(page.includes('href="../../assets/css/main.css"'));
  assert.ok(page.includes('class="site-logo" href="../../"'));
  assert.equal(hrefOf(links(page, HEADER_NAV).find((l) => l.text === 'บริการของเรา').attrs), '../');
  assert.equal(hrefOf(links(page, HEADER_NAV).find((l) => l.text === 'หน้าแรก').attrs), '../../');
  const list = read(outDir, 'services/index.html');
  assert.deepEqual(items(list).map((i) => i.href), ['braces/', 'whitening/']);
  assert.ok(has(r.report, 'services: th 2 of 11', '9 not approved'), r.report.join('\n'));
});

// ---------- nav ----------

test('nav: "บริการของเรา" targets the services page (not #services) in the header and the footer', () => {
  const html = read(seedPreview().outDir, 'index.html');
  for (const re of [HEADER_NAV, FOOTER_NAV]) {
    const item = links(html, re).find((l) => l.text === 'บริการของเรา');
    assert.equal(hrefOf(item.attrs), 'services/index.html');
    assert.doesNotMatch(item.attrs, /aria-current/);
  }
});

test('nav: aria-current="page" on the services item on /services/ and on every service page, and on no other item', () => {
  const { outDir } = seedPreview();
  for (const path of ['services/index.html', 'services/braces/index.html', 'services/flexible-dentures/index.html']) {
    const nav = links(read(outDir, path), HEADER_NAV);
    assert.deepEqual(nav.filter((l) => /aria-current="page"/.test(l.attrs)).map((l) => l.text), ['บริการของเรา'], path);
  }
});

// Task 11 (Pao): a release without one published service stops (before: it was written without its services pages).
test('release with zero approved services stops and says so; its warnings name the menu item and the hero button', () => {
  const outDir = join(tmp('zero'), 'dist'), contentDir = finishPrivacy();
  editJson(contentDir, 'services', (list) => list.map((s) => ({ ...s, approved: { th: false, en: false } })));
  const r = build({ mode: 'release', outDir, now: NOW, templatesDir: cleanTemplates(), contentDir, assetsDir: releaseAssets() });
  assert.equal(r.exitCode, 1);
  assert.ok(!existsSync(outDir));
  assert.ok(has(r.report, 'Services: FAILED'), r.report.join('\n'));
  assert.ok(has(r.report, 'nav (th)', '"services"', 'left out', 'no services page'), r.report.join('\n'));
  assert.ok(has(r.report, 'hero (th)', '#services', 'left out'), r.report.join('\n'));
});

test('release where no published service has a place on the home: no section there and no button to it, the page stays', () => {
  const outDir = join(tmp('nofeatured'), 'dist');
  const r = build({ mode: 'release', outDir, now: NOW, contentDir: finishPrivacy(contentWith(approve(['crowns']))), assetsDir: releaseAssets() });
  assert.equal(r.exitCode, 0, r.report.join('\n'));
  const html = read(outDir, 'index.html');
  assert.doesNotMatch(html, /id="services"|href="#services"/);
  assert.ok(links(html, HEADER_NAV).some((l) => l.text === 'บริการของเรา'));
  assert.ok(existsSync(join(outDir, 'services/crowns/index.html')));
});

test('hero: "ดูบริการของเรา" stays while the home has #services and is left out (warning) when it has none', () => {
  const html = read(seedPreview().outDir, 'index.html');
  assert.match(html, /<a class="btn btn-secondary" href="#services">ดูบริการของเรา<\/a>/);
  assert.ok(!has(seedPreview().result.report, 'hero (th)'));
  const outDir = join(tmp('nofeat'), 'dist');
  const r = build({ mode: 'preview', outDir, now: NOW, contentDir: contentWith((l) => l.map((s) => ({ ...s, featured: null }))) });
  assert.equal(r.exitCode, 0, r.report.join('\n'));
  const home = read(outDir, 'index.html');
  assert.doesNotMatch(home, /id="services"|ดูบริการของเรา<\/a>/);
  assert.ok(has(r.report, 'hero (th)', '"ดูบริการของเรา"', '#services', 'left out'), r.report.join('\n'));
  assert.ok(existsSync(join(outDir, 'services', 'index.html')), 'the list page does not depend on featured');
});

// Task 9: the English services pages exist; their tests are in english.test.mjs (before: "not built until Task 9").

// ---------- home services section from data ----------

test('home: the 7 featured services in featured order, labels short-or-full, links to /services/<id>/, no description', () => {
  const sec = section(read(seedPreview().outDir, 'index.html'));
  assert.deepEqual(items(sec).map((i) => i.href), FEATURED.map((id) => `services/${id}/index.html`));
  assert.deepEqual(items(sec).map((i) => i.name), ['ทันตกรรมทั่วไป', 'ทันตกรรมสำหรับเด็ก', 'จัดฟัน', 'รากฟันเทียม', 'ฟอกสีฟัน', 'ฟันปลอม', 'รักษารากฟัน']);
  assert.doesNotMatch(sec, /service-item__desc|ตั้งแต่ตรวจฟันน้ำนม|section-head__sub|จัดฟันใส|ความงาม|data-ph="page-todo"|data-slug="(?:general|kids|implants|clear-aligners|cosmetic)"/);
  assert.match(sec, /<a class="view-all view-all-pen" href="services\/index\.html">ดูบริการทั้งหมด /);
});

test('home: the section badge and data-ph="list" show while a shown service is unapproved, and go when all shown are approved', () => {
  const sec = section(read(seedPreview().outDir, 'index.html'));
  assert.match(sec, /^<section id="services" class="section services" aria-labelledby="services-title" data-ph="list">/);
  assert.match(sec, /<span class="sample-badge">ตัวอย่าง<\/span>/);
  const outDir = join(tmp('allok'), 'dist');
  const r = build({ mode: 'preview', outDir, now: NOW, contentDir: contentWith(approve(FEATURED)) });
  assert.equal(r.exitCode, 0, r.report.join('\n'));
  const home = read(outDir, 'index.html');
  const ok = section(home);
  assert.doesNotMatch(ok, /data-ph|sample-badge|\[PH/);
  assert.doesNotMatch(home, /\[PH - confirm list\]/);
});

// P2-A2: the service drawings are new (before: five of them were the Phase 0 icons byte for byte).
test('home: each circle holds the drawing of its own service', () => {
  const sec = section(read(seedPreview().outDir, 'index.html'));
  const shown = [...sec.matchAll(/data-slug="([^"]+)"[\s\S]*?(<svg class="service-item__icon"[\s\S]*?<\/svg>)/g)];
  assert.ok(shown.length >= 5);
  for (const [, id, svg] of shown) assert.ok(read(join(TEMPLATES, 'partials', 'icons', `${SEED.find((s) => s.id === id).icon}.svg`), '').includes(svg), id);
});

// ---------- /services/ list ----------

test('/services/: h1 "บริการของเรา", all 11 in services.json order, full names, the wrap-grid list, no description', () => {
  const html = main(read(seedPreview().outDir, 'services/index.html'));
  assert.equal(html.match(/<h1[\s>]/g).length, 1);
  assert.match(html, /<h1[^>]*>บริการของเรา<\/h1>/);
  assert.match(html, /<ul class="service-list service-list-grid" role="list">/);
  assert.deepEqual(items(html).map((i) => i.href), IDS.map((id) => `${id}/index.html`));
  assert.deepEqual(items(html).map((i) => i.name), SEED.map((s) => s.name.th.replace(/[&<>"']/g, '')));
  assert.doesNotMatch(html, /service-item__desc/);
  assert.match(html, /data-ph="list"[\s\S]*?<span class="sample-badge">ตัวอย่าง<\/span>/);
});

// ---------- icons ----------

// P2-A2: one family on a 48 grid; colours, weights and the soft fill come from classes (before: 24 grid, one weight, no fill).
test('icons: every service has a drawing of the same family: 48 grid, only the shared classes, a part that moves, no external reference', () => {
  for (const s of SEED) {
    const file = join(TEMPLATES, 'partials', 'icons', `${s.icon}.svg`);
    assert.ok(existsSync(file), `${s.id}: ${file}`);
    const svg = read(file, '').replace(/<!--[\s\S]*?-->/g, '').trim();
    assert.match(svg, /^<svg class="service-item__icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false">[\s\S]*<\/svg>$/, s.id);
    assert.equal(svg.match(/<svg/g).length, 1, s.id);
    assert.doesNotMatch(svg, /\bfill=|stroke=|href=|src=|url\(|<image|<use|style=|\bid=/, s.id);
    const classes = [...svg.replace(/^<svg[^>]*>/, '').matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(' '));
    assert.deepEqual(classes.filter((k) => !['i-soft', 'i-tint', 'i-fill', 'i-line', 'i-thin', 'i-fine', 'i-dot', 'i-a'].includes(k)), [], s.id);
    assert.ok(classes.includes('i-a') && classes.includes('i-soft'), s.id);
    assert.ok(svg.length < 2600, `${s.id}: ${svg.length}`);
  }
});

test('icons: the built pages carry no comment from the icon files', () => {
  const sec = section(read(seedPreview().outDir, 'index.html'));
  assert.doesNotMatch(sec, /PROVISIONAL|48 grid/);
});

// ---------- the gate still bites ----------

test('release of the seed (nothing approved): still fails on the home markers, builds no services page, reports 11 not approved', () => {
  const outDir = join(tmp('gate'), 'dist');
  const r = build({ mode: 'release', outDir, now: NOW });
  assert.equal(r.exitCode, 1);
  assert.ok(!existsSync(outDir));
  assert.ok(has(r.report, 'Thai (th): 5 pages built: index.html, promotions/index.html, contact/index.html, privacy/index.html, 404.html'), r.report.join('\n'));
  assert.ok(!has(r.report, 'services/index.html'), r.report.join('\n'));
  assert.ok(has(r.report, 'services: th 0 of 11', '11 not approved'), r.report.join('\n'));
  for (const marker of ['"sample-badge"', '"ตัวอย่าง badge"', '"[PH"', '"data-ph"']) {
    assert.ok(has(r.report, 'index.html: placeholder marker', marker), marker);
  }
});

test('release with an approved service: its page carries no sample marker (the gate only finds layout markers there)', () => {
  const outDir = join(tmp('gate2'), 'dist');
  const r = build({ mode: 'release', outDir, now: NOW, contentDir: contentWith(approve(['braces'])) });
  assert.ok(has(r.report, 'services/braces/index.html'), r.report.join('\n'));
  assert.ok(!has(r.report, 'services/braces/index.html: placeholder marker', '"sample-badge"'), r.report.join('\n'));
  assert.ok(!has(r.report, 'services/braces/index.html: placeholder marker', '"ตัวอย่าง badge"'), r.report.join('\n'));
  assert.ok(!has(r.report, 'services/whitening/'), 'unapproved: no page');
});
