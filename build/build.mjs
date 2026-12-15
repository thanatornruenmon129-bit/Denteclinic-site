// The build (Phase 1 build engine). Node built-ins only.
// build({ mode, outDir?, contentDir?, templatesDir?, assetsDir?, pages?, now? })
//   → { exitCode: 0|1, report: string[], written: string[] }
// Reads content/ + templates/, renders every registered page per language, runs the
// release gate, and writes a temp folder that replaces outDir only when everything passed.
// A failed build leaves the old outDir untouched and creates nothing new.

import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync, cpSync, rmSync, renameSync } from 'node:fs';
import { dirname, join, resolve, relative, isAbsolute, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent, validateContent } from './content.mjs';
import { pickLang } from './lang.mjs';
import { filterForMode } from './filter.mjs';
import { todayBangkok } from './promos.mjs';
import { relUrl } from './urls.mjs';
import { render } from './render.mjs';
import { releaseGate } from './gate.mjs';
import { phoneHtml, timeRangeHtml, timeRangeText, daysHtml, daysShortHtml } from './units.mjs';
import { pages as registeredPages, templateFor } from './pages.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LANGS = ['th', 'en'];
const LANG_NAME = { th: 'Thai', en: 'English' };
const OTHER = { th: 'en', en: 'th' };
const LISTS = ['services', 'dentists', 'promotions', 'reviews', 'articles', 'faq'];
const REASON = {
  unapproved: 'not approved',
  placeholder: 'placeholder',
  expired: 'expired',
  'not-started': 'not started yet',
  'missing-english': 'English text missing',
};

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (v) => String(v).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);

// True when `inner` is `outer` or inside it.
function within(inner, outer) {
  const rel = relative(outer, inner);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

// build.mjs may only (re)create its own output folder: never the project or a source folder,
// a parent of them, or a folder inside a source (content/, templates/, assets/).
function checkOutDir(outDir, sources) {
  for (const src of [ROOT, ...sources]) {
    if (within(src, outDir) || (src !== ROOT && within(outDir, src))) {
      throw new Error(`build: the output folder ${outDir} overlaps the source folder ${src}; choose a folder such as dist/`);
    }
  }
}

// Reads the layout, partials and the page templates of the languages being built (a release that skips
// English does not need the English templates).
function readTemplates(dir, pageList, langs) {
  const read = (p) => readFileSync(join(dir, p), 'utf8').replace(/^﻿/, '');
  const partials = {};
  const partialDir = join(dir, 'partials');
  if (existsSync(partialDir)) {
    for (const f of readdirSync(partialDir)) if (f.endsWith('.html')) partials[f.slice(0, -5)] = read(join('partials', f));
  }
  const pageTemplates = {};
  const names = new Set(pageList.flatMap((p) => langs.map((lang) => templateFor(p, lang))));
  for (const t of names) {
    pageTemplates[t] = read(join('pages', `${t}.html`));
    // Section partials of a page (Task 2a): templates/pages/<t>/<name>.html → {{> <t>/<name>}}.
    const sectionDir = join(dir, 'pages', t);
    if (existsSync(sectionDir)) {
      for (const f of readdirSync(sectionDir)) if (f.endsWith('.html')) partials[`${t}/${f.slice(0, -5)}`] = read(join('pages', t, f));
    }
  }
  return { layout: read('layout.html'), partials, pageTemplates };
}

// Every id="…" in a rendered page body: the anchors a nav item may point to.
const idsIn = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

// Site path of a page in a language: Thai at the root, English under /en/.
const sitePath = (page, lang) => (lang === 'th' ? page.path : `/en${page.path}`);
// File written for a site path: "/" → index.html, "/en/about/" → en/about/index.html.
const fileFor = (path) => `${path.slice(1)}index.html`;

// LINE URLs from the one stored fact, clinic.line_id (Task 2b): the profile / add-friend link and the booking link
// with the prefilled text (oaMessage; falls back to the profile link when a language has no prefill).
const lineProfileUrl = (clinic) => `https://line.me/R/ti/p/${encodeURIComponent(clinic.line_id)}`;

function lineBookUrl(clinic, ui) {
  if (!ui.line_prefill) return lineProfileUrl(clinic);
  return `https://line.me/R/oaMessage/${encodeURIComponent(clinic.line_id)}/?${encodeURIComponent(ui.line_prefill)}`;
}

// Nav omission rule (Task 2a): an item whose anchor is not an id on its target page is left out (it would be a
// dead link, e.g. #faq before the FAQ section exists); it comes back by itself once the id exists. Home (no
// anchor) always shows. idsByPage: page id → Set of ids in that page's body in this language.
function navFor(content, ui, page, lang, langPages, here, mode, idsByPage) {
  const visible = content.nav.filter((item) => langPages.some((p) => p.id === item.page)
    && (!item.anchor || idsByPage[item.page]?.has(item.anchor)));
  const link = (item) => {
    const target = langPages.find((p) => p.id === item.page);
    const samePage = target.id === page.id;
    const href = item.anchor
      ? samePage ? `#${item.anchor}` : relUrl(here, `${sitePath(target, lang)}#${item.anchor}`, mode)
      : relUrl(here, sitePath(target, lang), mode);
    return { label: ui.nav[item.key], href, current: samePage && !item.anchor };
  };
  const footer = visible
    .filter((item) => typeof item.footer_order === 'number')
    .sort((a, b) => a.footer_order - b.footer_order);
  return { nav: visible.map(link), footer_nav: footer.map(link) };
}

function pageContext({ content, page, lang, langPages, builtLangs, enPages, mode, idsByPage = {} }) {
  const here = sitePath(page, lang);
  const ui = content[lang];
  const clinic = { ...pickLang(content.clinic, lang, () => {}), line_url: lineProfileUrl(content.clinic) };
  const asset = (p) => relUrl(here, `/assets/${p}`, mode);

  let lang_switch = null;
  const other = OTHER[lang];
  if (builtLangs.includes(other)) {
    const hasTwin = other === 'th' || enPages.includes(page.id);
    const target = hasTwin ? sitePath(page, other) : sitePath({ path: '/' }, other);
    lang_switch = { href: relUrl(here, target, mode), lang: other, label: ui.lang_switch[other] };
  }

  return {
    lang,
    ui,
    clinic,
    brand: content.clinic.name.en,
    page: { id: page.id, title: ui.nav[page.title_key] },
    u: {
      home: relUrl(here, sitePath({ path: '/' }, lang), mode),
      css_main: asset('css/main.css'),
      css_motion: asset('css/motion.css'),
      js_main: asset('js/main.js'),
      logo_120: asset('img/dente-logo-120.png'),
      logo_240: asset('img/dente-logo-240.png'),
    },
    ...navFor(content, ui, page, lang, langPages, here, mode, idsByPage),
    lang_switch,
    // Task 2b: a fact's placeholder marker (data-ph and its [PH] comment) shows only while its flag is not true.
    unverified: { line: content.clinic.line_verified !== true, maps: content.clinic.maps_verified !== true },
    line_book_url: lineBookUrl(clinic, ui),
    phone_html: phoneHtml(clinic.phone),
    // Opening hours (home body, Task 2a): days_html for the contact table, short_html for the hero, both from the
    // hand-written Thai units; time_html (no-break unit, hero) and time_text (plain, contact table) as in Phase 0.
    // English has no units: its labels are plain escaped text, and a missing label stays null, so a template
    // that uses it fails loudly instead of printing an empty cell.
    hours: clinic.hours.map((h) => ({
      days: h.days,
      days_html: lang === 'th' ? daysHtml(h.units_th.days) : h.days ? esc(h.days) : null,
      short_html: lang === 'th' ? daysShortHtml(h.units_th.short) : h.short ? esc(h.short) : null,
      time_html: timeRangeHtml(h.open, h.close, lang),
      time_text: timeRangeText(h.open, h.close, lang),
    })),
  };
}

// Which list items a release (or preview) would publish per language, and why the rest are left out.
function contentSummary(content, mode, langs, today) {
  const lines = [];
  const skippedByLang = {};
  for (const name of LISTS) {
    const parts = [];
    for (const lang of langs) {
      const { published, skipped } = filterForMode(content[name], { mode, lang, today });
      const reasons = skipped.map((s) => s.reason);
      let shown = 0;
      for (const item of published) {
        let missing = false;
        pickLang(item, lang, () => (missing = true));
        if (missing && mode === 'release') reasons.push('missing-english');
        else shown++;
      }
      const counts = {};
      for (const r of reasons) counts[r] = (counts[r] || 0) + 1;
      const why = Object.entries(counts).map(([r, n]) => `${n} ${REASON[r]}`).join(', ');
      parts.push(`${lang} ${shown} of ${content[name].length}${why ? ` (left out: ${why})` : ''}`);
      const toConfirm = Object.entries(counts).filter(([r]) => r !== 'expired' && r !== 'not-started');
      if (toConfirm.length) {
        (skippedByLang[lang] ??= []).push(`${name}: ${toConfirm.map(([r, n]) => `${n} ${REASON[r]}`).join(', ')}`);
      }
    }
    lines.push(`  ${name}: ${parts.join('; ')}`);
  }
  return { lines, skippedByLang };
}

// Task 2b: every verified flag in clinic.json that is not true (false or missing) is named, with the fact, what a
// person must check to set it to true, and the pages that show it.
function unverifiedFacts(clinic, files) {
  const facts = [];
  if (clinic.licence && clinic.licence.verified !== true) {
    facts.push({ flag: 'licence.verified', what: 'Licence number', value: clinic.licence.number, check: 'compare with the licence certificate' });
  }
  if (clinic.maps_verified !== true) {
    facts.push({ flag: 'maps_verified', what: 'Google Maps link', value: clinic.maps_url, check: 'open it on a phone: the pin is the clinic' });
  }
  if (clinic.line_verified !== true) {
    facts.push({ flag: 'line_verified', what: 'LINE ID', value: clinic.line_id, check: 'open the booking link on a phone: it opens the clinic chat with the prefilled text, and staff see it' });
  }
  if (clinic.address_verified !== true) {
    for (const lang of LANGS) {
      if (clinic.address?.[lang]) facts.push({ flag: 'address_verified', what: `Address (${LANG_NAME[lang]})`, value: clinic.address[lang], check: 'the clinic confirms it in writing' });
    }
  }
  return facts.map(({ flag, what, value, check }) => {
    const on = files.filter((f) => f.html.includes(esc(value))).map((f) => f.path);
    return `  - ${what} "${value}" is not verified yet (clinic.json ${flag} is not true; to verify: ${check}); ${on.length ? `shown on ${on.join(', ')}` : 'not shown on any page'}`;
  });
}

// Writes into a temp folder next to outDir, then swaps it in.
function writeOutput(outDir, files, assetsDir) {
  const tmp = `${outDir}.tmp-${process.pid}-${Date.now()}`;
  try {
    for (const f of files) {
      const target = join(tmp, f.path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, f.html);
    }
    cpSync(assetsDir, join(tmp, 'assets'), { recursive: true });
    if (existsSync(outDir)) rmSync(outDir, { recursive: true, force: true });
    renameSync(tmp, outDir);
  } catch (e) {
    rmSync(tmp, { recursive: true, force: true });
    throw e;
  }
}

export function build(opts) {
  const mode = opts.mode;
  if (mode !== 'preview' && mode !== 'release') throw new Error(`build: mode must be "preview" or "release", not ${mode}`);
  const contentDir = resolve(opts.contentDir ?? join(ROOT, 'content'));
  const templatesDir = resolve(opts.templatesDir ?? join(ROOT, 'templates'));
  const assetsDir = resolve(opts.assetsDir ?? join(ROOT, 'assets'));
  const outDir = resolve(opts.outDir ?? join(ROOT, 'dist'));
  const pageList = opts.pages ?? registeredPages;
  checkOutDir(outDir, [contentDir, templatesDir, assetsDir]);

  const today = todayBangkok(opts.now ?? new Date());
  const report = [`Dente Clinic build: ${mode} mode, today ${today} (Bangkok)`];
  const outName = basename(outDir);
  const fail = (title, lines) => {
    report.push(title, ...lines.map((l) => `  - ${l}`), `Result: FAILED (exit 1). Nothing was written; ${outName}/ was not changed.`);
    return { exitCode: 1, report, written: [] };
  };

  const loaded = loadContent(contentDir);
  if (loaded.errors.length) return fail('Content files could not be read:', loaded.errors);
  const content = loaded.content;
  const { errors, warnings } = validateContent(content);
  if (errors.length) return fail(`Content errors (${errors.length}), fix these first:`, errors);

  // Languages and pages.
  const enPages = content.clinic.en_pages;
  const builtLangs = [];
  report.push('Pages:');
  const skippedLangs = [];
  for (const lang of LANGS) {
    if (mode === 'release' && content[lang]._approved !== true) {
      const line = `${LANG_NAME[lang]} (${lang}): skipped: ${LANG_NAME[lang]} not approved (${lang}.json "_approved" is false)`;
      skippedLangs.push(line);
      continue;
    }
    builtLangs.push(lang);
  }

  let templates;
  try {
    templates = readTemplates(templatesDir, pageList, builtLangs);
  } catch (e) {
    return fail('Templates could not be read:', [e.message]);
  }

  const files = [];
  const navWarnings = [];
  try {
    for (const lang of builtLangs) {
      const langPages = lang === 'th' ? pageList : pageList.filter((p) => enPages.includes(p.id));
      const opts = (page) => ({ content, page, lang, langPages, builtLangs, enPages, mode });
      const partialsFor = (page) => ({ ...templates.partials, body: templates.pageTemplates[templateFor(page, lang)] });
      // Pass 1: each page body alone, to learn which ids (nav anchors) exist in this language.
      const idsByPage = {};
      for (const page of langPages) idsByPage[page.id] = idsIn(render('{{> body}}', pageContext(opts(page)), partialsFor(page)));
      for (const item of content.nav) {
        const target = langPages.find((p) => p.id === item.page);
        if (target && item.anchor && !idsByPage[target.id].has(item.anchor)) {
          navWarnings.push(`nav (${lang}): "${item.key}" (#${item.anchor}) left out of the header and footer menus: no id="${item.anchor}" on the ${target.id} page yet`);
        }
      }
      // Pass 2: the whole page, with the nav limited to anchors that exist.
      for (const page of langPages) {
        const ctx = pageContext({ ...opts(page), idsByPage });
        files.push({ path: fileFor(sitePath(page, lang)), html: render(templates.layout, ctx, partialsFor(page)) });
      }
      const built = files.filter((f) => (lang === 'th' ? !f.path.startsWith('en/') : f.path.startsWith('en/'))).map((f) => f.path);
      const thaiOnly = lang === 'en' ? pageList.filter((p) => !enPages.includes(p.id)).map((p) => p.id) : [];
      report.push(`  ${LANG_NAME[lang]} (${lang}): ${built.length} ${built.length === 1 ? 'page' : 'pages'} built: ${built.join(', ')}${thaiOnly.length ? `; Thai only (no English page): ${thaiOnly.join(', ')}` : ''}`);
    }
  } catch (e) {
    return fail('A template could not be filled in:', [e.message]);
  }
  for (const line of skippedLangs) report.push(`  ${line}`);

  const summary = contentSummary(content, mode, builtLangs, today);
  const listNote = mode === 'release' ? 'approved items only' : 'unapproved items count, shown with the ตัวอย่าง badge';
  report.push(`Content items per language (${listNote}; the pages in this task show none of them yet):`, ...summary.lines);
  warnings.push(...navWarnings);
  report.push(`Warnings (${warnings.length}):`, ...warnings.map((w) => `  - ${w}`));

  let gateOk = true;
  if (mode === 'release') {
    const gate = releaseGate(files);
    gateOk = gate.ok;
    if (gate.ok) report.push('Release gate: PASSED (no placeholder on any page to be published)');
    else report.push('Release gate: FAILED: these placeholders are still on pages to be published:', ...gate.problems.map((p) => `  - ${p}`));
  } else {
    report.push('Release gate: not run (a preview shows placeholders on purpose)');
  }

  report.push('To confirm before launch (informs only; does not fail the build):');
  const confirm = [...unverifiedFacts(content.clinic, files)];
  for (const line of skippedLangs) confirm.push(`  - ${line}`);
  for (const lang of builtLangs) {
    for (const s of summary.skippedByLang[lang] ?? []) confirm.push(`  - ${LANG_NAME[lang]}: ${s}`);
  }
  report.push(...(confirm.length ? confirm : ['  - nothing']));

  if (!gateOk) {
    report.push(`Result: FAILED (exit 1). Nothing was written; ${outName}/ was not changed.`);
    return { exitCode: 1, report, written: [] };
  }
  writeOutput(outDir, files, assetsDir);
  report.push(`Result: OK (exit 0). Wrote ${files.length} ${files.length === 1 ? 'page' : 'pages'} and assets/ to ${outName}/.`);
  return { exitCode: 0, report, written: files.map((f) => f.path) };
}
