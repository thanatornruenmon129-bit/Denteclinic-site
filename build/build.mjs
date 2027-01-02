// The build (Phase 1 build engine). Node built-ins only.
// build({ mode, outDir?, contentDir?, privateDir?, templatesDir?, assetsDir?, pages?, now? })
//   → { exitCode: 0|1, report: string[], written: string[] }
// privateDir (Task 4a): the folder with the real dentists.json and dentists/<photo>-<width>.webp (content-private/,
// never in git). There is no default: only build.mjs and check-html pass it, so tests never read real people's data.
// Reads content/ + templates/, renders every registered page per language, runs the
// release gate, and writes a temp folder that replaces outDir only when everything passed.
// A failed build leaves the old outDir untouched and creates nothing new.

import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync, cpSync, rmSync, renameSync } from 'node:fs';
import { dirname, join, resolve, relative, isAbsolute, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent, loadPrivateDentists, validateContent, CONFIRMED, SERVICE_TEXTS, SERVICE_LISTS, PROMO_TEXTS, PROMO_LISTS, PRIVACY_FIELDS } from './content.mjs';
import { pickLang, isBlank } from './lang.mjs';
import { filterForMode } from './filter.mjs';
import { todayBangkok, isPromoActive, formatDate, formatMonth } from './promos.mjs';
import { relUrl, rootUrl } from './urls.mjs';
import { render } from './render.mjs';
import { releaseGate } from './gate.mjs';
import { phoneHtml, phrasesHtml, keepTogether, keepWords, timeRangeHtml, timeRangeText, daysHtml, daysShortHtml } from './units.mjs';
import { pages as registeredPages, pageInstances, NOT_FOUND_PATH } from './pages.mjs';
import { bundleCss, minifyCss, minifyJs } from './bundle.mjs';
import { sitemapXml, robotsTxt, dentistData, breadcrumbData, faqData, jsonLdHtml } from './search.mjs';
import { kidsCare, wholeHtml } from './kids-care.mjs';
import { bracesLower, wholeHtml as wholeBraces } from './braces-lower.mjs';
import { TOYS, toyLower, toyWords, wholeToyHtml } from './toy-pages.mjs';
import { AI_HERO_IMAGES, AI_PROMO_IMAGES, heroPhotoReady, leftOut, statusReport } from './open-items.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LANGS = ['th', 'en'];
const LANG_NAME = { th: 'Thai', en: 'English' };
// Task 10: what the first screen of a page is written in. A Thai page needs the Latin files too: spaces and digits are in them.
const PRELOAD_FONTS = {
  th: ['kanit-thai-600', 'kanit-thai-500', 'noto-sans-thai-looped-thai-400', 'noto-sans-thai-looped-latin-400', 'kanit-latin-600', 'kanit-latin-500'],
  en: ['kanit-latin-600', 'kanit-latin-500', 'noto-sans-thai-looped-latin-400'],
};
// P2-A8: the title of the children's dentistry is written in Mali; its other two weights belong to that page alone (its own stylesheet).
const CARE_FONTS = {
  th: ['mali-thai-700', ...PRELOAD_FONTS.th.filter((f) => !f.endsWith('-600'))],
  en: ['mali-latin-700', ...PRELOAD_FONTS.en.filter((f) => !f.endsWith('-600'))],
};
const OTHER = { th: 'en', en: 'th' };
const LISTS = ['services', 'dentists', 'promotions', 'reviews', 'articles', 'faq', 'about'];   // about (Task 4b): one object, counted as a list of one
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

// Reads the layout, partials and the page templates of the pages being built (a release that skips English, or
// builds no services page, does not need those templates).
function readTemplates(dir, names) {
  const read = (p) => readFileSync(join(dir, p), 'utf8').replace(/^﻿/, '');
  const partials = {};
  const partialDir = join(dir, 'partials');
  if (existsSync(partialDir)) {
    for (const f of readdirSync(partialDir)) if (f.endsWith('.html')) partials[f.slice(0, -5)] = read(join('partials', f));
  }
  const pageTemplates = {};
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

// Task 3a: service icons, templates/partials/icons/<key>.svg → key → inline SVG (file comments removed, so a
// "PROVISIONAL" note stays in the source only). null when the folder does not exist (then icons are not checked, and a
// template that prints one fails loudly with "Missing value").
function readIcons(dir) {
  const iconDir = join(dir, 'partials', 'icons');
  if (!existsSync(iconDir)) return null;
  const icons = new Map();
  for (const f of readdirSync(iconDir)) {
    if (f.endsWith('.svg')) icons.set(f.slice(0, -4), readFileSync(join(iconDir, f), 'utf8').replace(/^﻿/, '').replace(/<!--[\s\S]*?-->/g, '').trim());
  }
  return icons;
}

// Task 3b: a text of a service (Task 5: or a promotion) that is not set, or has no Thai yet, becomes null: its section or
// line is left out and it does not count as a missing translation (which would drop the whole item from a release).
function blankTextsToNull(item, fields) {
  const out = { ...item };
  for (const f of fields) if (isBlank(out[f]) || isBlank(out[f].th)) out[f] = null;
  return out;
}

// Task 5: promotion images are assets/img/<image>-<width>.webp, 16:9. The four AI pictures of Phase 0 always carry the
// ตัวอย่าง badge, so a release stops on them; a real picture gets a new name.
const PROMO_WIDTHS = [320, 640, 960];
const PROMO_SIZES = {
  page: '(min-width: 1248px) 672px, (min-width: 1024px) 54vw, 92vw',
  solo: '(min-width: 1248px) 660px, (min-width: 768px) 52vw, 92vw',
  featured: '(min-width: 768px) 960px, calc((100vw - 56px) / 1.15)',   // cropped tall from 768px, so it asks for the 960w file
  card: '(min-width: 1296px) 286px, (min-width: 1024px) calc(25vw - 38px), (min-width: 768px) calc(50vw - 44px), calc((100vw - 56px) / 1.15)',
};

// Task 11: the hero photo is assets/img/<image>-<width>.webp, 4:3, chosen in clinic.json "hero_photo".
const HERO_WIDTHS = [480, 768, 1024, 1440];

const REVIEW_SOURCE = { google: 'Google', facebook: 'Facebook' };

// Task 7: article images are assets/img/<image>-<width>.webp, 4:3. P2-A4: drawn from the game of the article by
// for-claude/scripts/p2-a4-stills.playwright.js, for its cards; an article without a game shows its picture on its page too.
const ARTICLE_WIDTHS = [320, 640, 960];
const ARTICLE_SIZES = {
  home: '(min-width: 1296px) 182px, (min-width: 1024px) calc((100vw - 208px) / 6), (min-width: 768px) calc((100vw - 96px) / 3), 120px',
  list: '(min-width: 1296px) 330px, (min-width: 768px) calc((100vw - 200px) / 3), 120px',
  page: '(min-width: 704px) 640px, 92vw',
};
const HOME_ARTICLES = 3;                         // fewer published articles = no section on the home (MASTER §15.2.2)
const ARTICLE_WORDS = ['ฟันน้ำนม', 'ควรรู้'];    // Thai words that must not split over two lines
const FAQ_WORDS = ['ประกันสังคม', 'เดนเต้', 'เตรียม'];   // the same in the questions and answers
const SERVICE_QUESTIONS = 3;                     // the most on a service page
// The reviewer to print: only a dentist the site may show in this mode, and only with a review date. Otherwise the page says
// it waits for a dentist, with the badge, so a release stops on it.
const reviewerOf = (article, dentists) => (article.reviewer && article.reviewed ? dentists.find((d) => d.id === article.reviewer) ?? null : null);

// Task 8b: the reviewer of the questions, by the same rule, but named also while the review date is not known yet (the page then
// says it waits for the date).
const faqReviewer = (faq, dentists) => {
  const d = faq.reviewer ? dentists.find((x) => x.id === faq.reviewer) : null;
  return d ? { name_html: phrasesHtml(d.name), licence_no: d.licence_no } : null;
};

// P2-A3b: the title of the play corner in three lines, the first small, the others large: ระหว่างรอ / มีมุมให้ / เด็กเล่น. The words stay as in
// the file; another wording stands in two lines, broken at its first space.
const kidsTitleHtml = (title) => {
  const [lead, ...rest] = title.split(' '), big = rest.join(' ');
  if (!big) return esc(title);
  const [, first, last] = /^(.+)(เด็กเล่น)$/.exec(big) ?? [null, big, ''];
  return `<span class="kids-title__lead">${esc(lead)}</span> <span class="kids-title__big">${[first, last].filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join('')}</span>`;
};

// The items of one content file: a list, one object (about) or, in faq.json (Task 8b), its "questions".
const itemsOf = (content, name) => (name === 'faq' ? content.faq.questions : [].concat(content[name]));

// Task 9: the items of a content file that pages of this language may show at all. The English pages show the services, the
// questions of the home and the reviews written in English; everything else stands on Thai pages only.
function itemsFor(content, name, lang) {
  const items = itemsOf(content, name);
  if (lang === 'th' || name === 'services') return items;
  if (name === 'faq') return items.filter((q) => Number.isInteger(q.home));
  if (name === 'reviews') return items.filter((r) => r.lang === lang);
  return [];
}

// The items of a content file this language shows, filtered for the mode and flattened to the language, and why the others are
// left out. An item with missing text in this language is left out of a release, and in English of a preview too (Task 9:
// no half empty page).
function publishItems(content, name, lang, mode, today) {
  const { published, skipped } = filterForMode(itemsFor(content, name, lang), { mode, lang, today });
  const left = [...skipped];
  const shown = [];
  for (const item of published) {
    let missing = false;
    const flat = pickLang(item, lang, () => (missing = true));
    if (missing && (mode === 'release' || lang !== 'th')) left.push({ id: item.id, reason: 'missing-english' });
    else shown.push(flat);
  }
  return { shown, left };
}

// Task 4a: a dentist without a name or a licence number gets no card (MASTER §15.2.2), so the empty skeleton
// entries of content/dentists.json give no page. Returns the dentists to show and how many were left out.
const PHOTO_WIDTHS = [320, 640];
const photoFile = (photo, width) => `${photo}-${width}.webp`;
// P2-A2: what the stage of the dentists page needs beside them (for-claude/scripts/dentist-outlines.py makes the last two). All or
// none: without them the stage shows the photo, without a photo a drawn silhouette.
const STAGE_FILES = { cutout: '-cutout.webp', face: '-face.webp', outline: '-outline.json' };
// P2-A2: the small drawings of the first visit, in the order of the steps (templates/partials/icons/<name>.svg).
const STEP_DRAWINGS = { home: ['step-calendar', 'step-exam', 'step-bill'], about: ['step-calendar', 'step-card', 'step-exam', 'step-decide'] };
// The drawing beside each category of /faq/ (Pao, 31 Dec): the one of its service, or one of its own.
const FAQ_DRAWINGS = { visit: 'step-card', general: 'general', kids: 'pediatric', braces: 'braces', extraction: 'faq-extraction', 'root-canal': 'root-canal', 'crowns-dentures': 'crowns', implants: 'implants', cosmetic: 'whitening', emergency: 'faq-emergency' };
// "ทพญ.ก ข" → title, first name, family name; a name written in another way stands whole on the first strip.
function nameParts(name) {
  const m = /^((?:ทพญ|ทพ)\.)?\s*(\S+)(?:\s+(.+))?$/.exec(String(name).trim());
  return m ? { title: m[1] ?? '', first: m[2], last: m[3] ?? '' } : { title: '', first: name, last: '' };
}
// {"white": [3 paths], "orange": [3 paths]} → "path|path|path;path|path|path" for a data attribute.
const outlineText = (json) => ['white', 'orange'].map((k) => json[k].join('|')).join(';');
function showableDentists(list) {
  const shown = list.filter((d) => !isBlank(d.name) && !isBlank(d.licence_no));
  return { shown, leftOut: list.length - shown.length };
}

// Every id="…" in a rendered page body: the anchors a nav item may point to.
const idsIn = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));

// Site path of a page in a language: Thai at the root, English under /en/.
const sitePath = (page, lang) => (lang === 'th' ? page.path : `/en${page.path}`);
// File written for a site path: "/" → index.html, "/en/about/" → en/about/index.html, "/404.html" → 404.html.
const fileFor = (path) => (path.endsWith('/') ? `${path.slice(1)}index.html` : path.slice(1));
// URL of a site path on the page `here`: relative, except on 404.html, which a host serves at any path (Task 8).
const urlOn = (here, to, mode) => (here === NOT_FOUND_PATH ? rootUrl(to, mode) : relUrl(here, to, mode));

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
// Task 4b: an item whose own page is not built goes to its fallback (about → the home #why). Task 9: in Thai only; an English
// menu holds the English pages, and of the Thai ones only an item with "thai_link" (dentists), marked "(Thai)".
function navItem(item, langPages, lang) {
  return lang === 'th' && item.fallback && !langPages.some((p) => p.id === item.page) ? { ...item, ...item.fallback } : item;
}

function navFor(content, ui, page, lang, langPages, here, mode, idsByPage, thaiUrl) {
  const thaiTarget = (item) => (lang !== 'th' && item.thai_link === true ? thaiUrl(`/${item.page}/`) : null);
  const visible = content.nav.map((item) => navItem(item, langPages, lang)).filter((item) => (langPages.some((p) => p.id === item.page)
    && (!item.anchor || idsByPage[item.page]?.has(item.anchor))) || thaiTarget(item));
  const link = (item) => {
    const target = langPages.find((p) => p.id === item.page);
    if (!target) return { label: `${ui.nav[item.key]} (Thai)`, href: thaiTarget(item), current: false, menu_only: false, thai: true };
    const samePage = target.id === page.id;
    const href = item.anchor
      ? samePage ? `#${item.anchor}` : urlOn(here, `${sitePath(target, lang)}#${item.anchor}`, mode)
      : urlOn(here, sitePath(target, lang), mode);
    // Task 3a: a page with nav_parent (a service page) marks its parent's item (services) as current too.
    // Task 7: menu_only = in the menu panel (and the footer), hidden in the one-line header menu, which has no room for it.
    return { label: ui.nav[item.key], href, current: (samePage || page.nav_parent === item.page) && !item.anchor, menu_only: item.menu_only === true, thai: false };
  };
  const footer = visible
    .filter((item) => typeof item.footer_order === 'number')
    .sort((a, b) => a.footer_order - b.footer_order);
  return { nav: visible.filter((item) => item.footer_only !== true).map(link), footer_nav: footer.map(link) };
}

function pageContext({ content, page, lang, langPages, builtLangs, builtPaths, mode, published, icons, pageList, stage = new Map(), pageFiles = {}, lowerCss = {}, idsByPage = {} }) {
  const here = sitePath(page, lang);
  const ui = content[lang];
  // Task 9: an English name or title breaks at any space; only the Thai ones need the phrase units.
  const nameHtml = lang === 'th' ? phrasesHtml : esc;
  // Task 9: a Thai page linked from an English one: its address, or null while it is not built.
  const thaiUrl = (path) => (builtPaths.th?.has(path) ? urlOn(here, path, mode) : null);
  const clinic = { ...pickLang(content.clinic, lang, () => {}), line_url: lineProfileUrl(content.clinic) };
  // Task 8b: the Facebook link text. Too long for a phone at 200 % text, so it may break, only before "เดนเต้".
  // One element around it: the links are inline-flex, where a break between loose pieces does nothing.
  clinic.name_html = `<span>${keepTogether(clinic.name, ['เดนเต้']).replace('<span', '<wbr><span')}</span>`;
  const asset = (p) => urlOn(here, `/assets/${p}`, mode);

  // Task 9: a page that is built in both languages names both addresses (hreflang); they are absolute, so they need the address
  // of the site (clinic.json site_url), without which a release stops (siteUrlProblem). Task 10: canonical = the page's own.
  const absolute = (path) => (content.clinic.site_url ? new URL(path, content.clinic.site_url).href : null);
  const twins = LANGS.map((l) => ({ lang: l, path: sitePath(page, l) }));
  const alternates = content.clinic.site_url && twins.every((t) => builtPaths[t.lang]?.has(t.path))
    ? twins.map((t) => ({ lang: t.lang, href: absolute(t.path) }))
    : [];
  const canonical = page.path === NOT_FOUND_PATH ? null : absolute(here);

  // The switcher goes to this page in the other language when that page is built, else to the other home.
  let lang_switch = null;
  const other = OTHER[lang];
  if (builtLangs.includes(other)) {
    const twin = sitePath(page, other);
    const target = builtPaths[other].has(twin) ? twin : sitePath({ path: '/' }, other);
    // Task 10: the header and the menu panel show a short label, "EN" or "ไทย"; full: the rest of the link's name, if there is more.
    const label = ui.lang_switch[other];
    lang_switch = { href: urlOn(here, target, mode), lang: other, label, short: other === 'en' ? 'EN' : label, full: other === 'en' ? label : null };
  }

  // Task 3a: services from services.json (published for this mode and language, in file order). label = the short
  // name for the circle when there is one; preview = unapproved (shown with the ตัวอย่าง badge in preview).
  const servicesPath = pageList.find((p) => p.collection === 'services')?.path ?? '/services/';
  // label: the circle text: the short name on the home (featured), the full name on the services list.
  const view = (s, short = false) => ({
    id: s.id,
    name: s.name,
    label: short ? s.short ?? s.name : s.name,
    summary: s.summary ?? null,
    preview: s._preview === true,
    href: urlOn(here, sitePath({ path: `${servicesPath}${s.id}/` }, lang), mode),
    icon_html: icons?.get(s.icon),
  });
  const services = published.services.map((s) => view(s));
  // a service whose page is built in this language, else null (its link is left out)
  const builtService = (id) => services.find((s) => s.id === id && builtPaths[lang].has(sitePath({ path: `${servicesPath}${s.id}/` }, lang))) ?? null;
  const featured = published.services
    .filter((s) => Number.isInteger(s.featured))
    .sort((a, b) => a.featured - b.featured)
    .map((s) => view(s, true));
  // Task 3b: the texts of a service page; a null one leaves its section out. cost_lines: the known facts about price and
  // time, each the clinic's own full sentence; none known = the neutral line in the template.
  const costLines = (s) => [s.price, ...(s.packages ?? []), s.duration, s.visits].filter((line) => !isBlank(line));
  const servicePage = (s) => ({
    ...view(s),
    name_html: nameHtml(s.name),
    model: s.id !== CARE && (hasPiece(s, lang) || hasToy(s, ui)),
    line_book_url: lineBookUrl(clinic, { line_prefill: ui.service ? `${ui.service.line_prefill_prefix}${s.name}` : null }),
    ...Object.fromEntries(['subtitle', 'suits', 'feel', 'hygiene', 'aftercare'].map((f) => [f, s[f] ?? null])),
    steps: s.steps?.map((text, i) => ({ n: i + 1, text })) ?? null,
    cost_lines: costLines(s),
    care: s.id === CARE ? kidsCare(s, { icons, asset, ui, thai: content.th, cost: costLines(s) }) : null,   // P2-A8: this page has a body of its own
    toy: hasToy(s, ui) ? toyWords(s.id, ui) : null,   // P2-A10: a toy model at the top
    toy_page: Object.hasOwn(TOYS, s.id),              // P2-A10: and pictures of it below, in both languages
    lower: s.id === LOWER ? bracesLower(s, { icons, asset, ui, cost: costLines(s), css: lowerCss[s.id] })   // P2-A9: this page has its own lower part, in both languages
      : Object.hasOwn(TOYS, s.id) ? toyLower(s, { icons, asset, ui, cost: costLines(s), css: lowerCss[s.id] }) : null,
    meaning_unverified: s.meaning_verified === false,
  });
  const service = page.item && page.collection === 'services' ? servicePage(page.item) : null;
  // Task 4a: the dentists page, in file order; the first row of portraits (4 from 768px) loads at once, the rest lazily.
  const dentists = published.dentists.map((d, i) => {
    const url = (width) => asset(`img/dentists/${photoFile(d.photo, width)}`);
    return {
      name: d.name,
      name_html: phrasesHtml(d.name),
      qualification_html: isBlank(d.qualification) ? null : phrasesHtml(d.qualification),
      licence_no: d.licence_no,
      photo: d.photo ? { src: url(PHOTO_WIDTHS[0]), srcset: PHOTO_WIDTHS.map((width) => `${url(width)} ${width}w`).join(', '), large: url(PHOTO_WIDTHS[1]) } : null,
      // P2-A2: what dentists.js reads from the list; the first one is in the page itself, so it shows at once
      ...nameParts(d.name),
      parts: (d.qualification_parts ?? (isBlank(d.qualification) ? [] : [d.qualification])).join(';;'),
      stage: stage.has(d.photo) ? { cutout: asset(`img/dentists/${d.photo}${STAGE_FILES.cutout}`), face: asset(`img/dentists/${d.photo}${STAGE_FILES.face}`), outline: outlineText(stage.get(d.photo)) } : null,
      preview: d._preview === true,
    };
  });
  // Task 4b: links to other pages of this language; null while the page is not built.
  const pageUrl = (path) => (builtPaths[lang].has(sitePath({ path }, lang)) ? urlOn(here, sitePath({ path }, lang), mode) : null);
  const dentistsUrl = pageUrl('/dentists/') ?? thaiUrl('/dentists/');   // one page, in Thai, for both languages (Task 9)
  const aboutText = published.about[0];
  const aboutHtml = (text) => keepTogether(text, aboutText.keep_together ?? []);
  // Task 11: a part the clinic has not confirmed shows in a preview, with the badge, and is left out of a release; the same for a
  // photo that is not signed off.
  const part = (confirmed) => ({ show: confirmed || mode === 'preview', sample: !confirmed });
  const confirmed = Object.fromEntries(CONFIRMED.map((flag) => [flag, part(content.clinic.confirmed[flag] === true)]));
  const heroUrl = (width) => asset(`img/${clinic.hero_photo.image}-${width}.webp`);
  const hero_photo = {
    src: heroUrl(1024),
    srcset: HERO_WIDTHS.map((width) => `${heroUrl(width)} ${width}w`).join(', '),
    alt: clinic.hero_photo.alt,
    cutout: clinic.hero_photo.shape === 'cutout',
    sample: !heroPhotoReady(content.clinic.hero_photo),
  };
  // Task 7b: the same photo stands on the home, also while the about page is not published (Task 8: its own flag, apart from the
  // about text).
  const kids_photo = {
    show: part(content.about.kids_photo_approved === true).show,
    src: asset('img/about-kids-480.webp'),
    srcset: [480, 669].map((width) => `${asset(`img/about-kids-${width}.webp`)} ${width}w`).join(', '),
    alt: content.about.kids_alt[lang],
    unsigned: content.about.kids_photo_approved !== true,
  };
  // Task 8: the privacy page (Thai only): the stored text as it is; an open field stays null and the template shows it as waiting.
  const privacyText = page.id === 'privacy' ? pickLang(content.privacy, lang, () => {}) : null;
  const privacy = privacyText ? {
    title: privacyText.title,
    lead: privacyText.lead,
    sections: privacyText.sections,
    facts: PRIVACY_FIELDS.map((f) => ({ label: ui.privacy[f], text: f === 'effective' && privacyText[f] ? formatDate(privacyText[f], lang) : privacyText[f] })),
    preview: content.privacy.approved[lang] !== true,
  } : null;
  // Task 8: the reception photo of the home, once on the contact page; the ways to book, in the clinic's own order.
  const interior_photo = {
    ...part(content.clinic.interior_photo_approved === true),
    src: asset('img/why-interior-768.webp'),
    srcset: [480, 768, 1024].map((width) => `${asset(`img/why-interior-${width}.webp`)} ${width}w`).join(', '),
  };
  const channels = clinic.booking_order.map((way) => ({ phone: way === 'phone', line: way === 'line', facebook: way === 'facebook' }));
  const about = aboutText ? {
    ...aboutText,
    kids_photo,
    intro_html: aboutHtml(aboutText.intro),
    kids_title_html: kidsTitleHtml(aboutText.kids_title),
    kids_text_html: aboutHtml(aboutText.kids_text),
    steps_note_html: aboutHtml(aboutText.steps_note),
    steps: aboutText.steps.map((step, i) => ({ n: i + 1, art_html: icons?.get(STEP_DRAWINGS.about[i]) ?? '', title: step.title, text_html: aboutHtml(step.text) })),
    dentists_title: dentistsUrl ? aboutText.dentists_title.replace('{count}', dentists.length) : null,
    preview: aboutText._preview === true,
    photo_badge: kids_photo.unsigned && aboutText._preview !== true,   // one badge on the page: the title's stands for both
  } : null;
  const ids = idsByPage[page.id];
  // Task 5: the active promotions: on the page in file order, on the home with the featured one first. A null price is
  // "สอบถามราคา" once the promotion is approved; before that (preview) the templates show "X,XXX บาท" with the badge.
  const promoView = (p) => {
    const preview = p._preview === true;
    const date = (iso) => `<span class="nowrap">${formatDate(iso, lang)}</span>`;
    const url = (width) => asset(`img/${p.image}-${width}.webp`);
    const text = ui.promotions ?? {};
    return {
      id: p.id,
      title: p.title,
      preview,
      price: p.price ?? (preview ? null : text.ask_price),
      condition: p.condition ?? null,
      end: p.end ?? null,
      until: p.end ? formatDate(p.end, lang) : null,
      dates_html: p.end ? (p.start ? `${date(p.start)} – ${date(p.end)}` : `${esc(text.until)} ${date(p.end)}`) : null,
      facts: ['condition', 'not_with', 'includes', 'excludes'].filter((f) => p[f]).map((f) => ({ label: text[f], text: p[f] })),
      terms: p.terms ?? null,
      approval_ref: p.approval_ref ?? null,
      image: p.image ? { src: url(640), srcset: PROMO_WIDTHS.map((width) => `${url(width)} ${width}w`).join(', '), sample: AI_PROMO_IMAGES.has(p.image) } : null,
      href: `${urlOn(here, sitePath({ path: '/promotions/' }, lang), mode)}#${p.id}`,
      line_url: lineBookUrl(clinic, { line_prefill: text.line_prefill_prefix ? `${text.line_prefill_prefix}${p.title}` : null }),
    };
  };
  const activePromos = published.promotions ?? [];
  const homePromos = [...activePromos].sort((a, b) => (b.featured === true) - (a.featured === true));
  const promotions = (page.id === 'home' ? homePromos : activePromos).map((p, i, list) => ({
    ...promoView(p),
    featured: i === 0,
    ribbon: i === 0 && list.length > 1,   // Task 6 (Pao): "โปรเด่น" only when there is another one beside it
    sizes: PROMO_SIZES[page.id !== 'home' ? 'page' : list.length === 1 ? 'solo' : i === 0 ? 'featured' : 'card'],
  }));

  // Task 6: reviews, the text exactly as stored: on the page in file order, on the home the slots 1–3. No average, count or
  // summary is ever made here: the reviews are a selection. Three on the home = the carousel / asymmetric layout with its
  // tapes and big quote mark; fewer = a plain row.
  // Task 9: the English home shows the first review written in English, never a translated one. Task 10: its whole text, and no
  // link, because the page with all reviews is Thai.
  const allReviews = published.reviews ?? [];
  const onHome = lang === 'th' ? allReviews.filter((r) => Number.isInteger(r.home)).sort((a, b) => a.home - b.home) : allReviews.slice(0, 1);
  const reviewHref = (id) => (lang === 'th' ? `${urlOn(here, '/reviews/', mode)}#${id}` : null);
  // The words around the initial and the score come from th.json / en.json ("reviews").
  const reviewWords = (key, r) => ui.reviews?.[key]?.replace('{initial}', r.initial).replace('{rating}', r.rating) ?? null;
  const reviews = (page.id === 'home' ? onHome : allReviews).map((r, i, list) => ({
    id: r.id,
    text: r.text,
    text_lang: r.lang === lang ? null : r.lang,
    initial: r.initial,
    by: reviewWords('by', r),
    name: reviewWords('name', r) ?? `${r.initial}.`,
    rating_label: reviewWords('rating_label', r),
    rating_text: reviewWords('rating_text', r),
    stars: r.rating === null ? null : [1, 2, 3, 4, 5].map((n) => ({ empty: n > r.rating })),
    source: REVIEW_SOURCE[r.source],
    date: r.date ? formatMonth(r.date, lang) : null,
    service: builtService(r.service),
    preview: r._preview === true,
    href: reviewHref(r.id),   // Task 7 (Pao): "ดูในหน้ารีวิว" on every home card, cut or not
    large: list.length === 3 && i === 0,
    tape: list.length === 3 ? ['end', null, 'start'][i] : null,
  }));

  // Task 7: articles: all of them on the list in file order, the first three on the home, and the article of an article page.
  const allArticles = published.articles ?? [];
  const shortName = (id) => published.services.find((s) => s.id === id)?.short ?? services.find((s) => s.id === id)?.name;
  const serviceLink = (id) => { const s = builtService(id); return s && { href: s.href, name: shortName(id) }; };
  const articleView = (a, where, i = 0) => {   // Task 10: the first row of the list is on the first screen: not lazy
    const url = (width) => asset(`img/${a.image}-${width}.webp`);
    return {
      id: a.id,
      title: a.title,
      title_html: keepTogether(a.title, ARTICLE_WORDS),
      href: urlOn(here, sitePath({ path: `/articles/${a.id}/` }, lang), mode),
      level: where === 'list' ? 2 : 3,
      image: { src: url(where === 'page' ? 640 : 320), srcset: ARTICLE_WIDTHS.map((width) => `${url(width)} ${width}w`).join(', '), sizes: ARTICLE_SIZES[where], lazy: !(where === 'list' && i < 3) },
      preview: a._preview === true,
    };
  };
  // P2-A4: the game of an article. Its script gets its words, and those all games share, from the page (data-words).
  const hintOf = (texts) => (texts ? { name: texts[0], how: texts[1].split(' ') } : null);   // the two signs of the whitening game
  const gameView = (g) => ({
    ...g,
    is: Object.fromEntries(Object.keys(GAME_PIECES).map((kind) => [kind, kind === g.kind])),
    steps: g.steps.map((name, i) => ({ n: i + 1, name })),
    ask: g.ask ?? null,
    hint_crown: hintOf(g.words.hint_crown), hint_denture: hintOf(g.words.hint_denture),
    // for an attribute in single quotes: the many double ones of the data stay one character each
    words_json: JSON.stringify({ ...ui.game, ...g.words }).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll("'", '&#39;'),
    still_wide: asset(`img/game-${g.kind}-wide.webp`),
    still_tall: asset(`img/game-${g.kind}-tall.webp`),
  });
  const articlePage = (a) => {
    const reviewer = reviewerOf(a, published.dentists);
    return {
      ...articleView(a, 'page'),
      lead: a.lead,
      sections: a.sections,
      sources: a.sources.map((s) => ({ ...s, latin: !/[฀-๿]/.test(s.name) })),
      reviewer: reviewer ? { name_html: phrasesHtml(reviewer.name), licence_no: reviewer.licence_no, date: formatDate(a.reviewed, lang) } : null,
      service: a.service ? serviceLink(a.service) : null,
      game: a.game ? gameView(a.game) : null,
    };
  };
  const listed = page.id !== 'home' ? allArticles : allArticles.length < HOME_ARTICLES ? [] : allArticles.slice(0, HOME_ARTICLES);
  const articles = listed.map((a, i) => articleView(a, page.id === 'home' ? 'home' : 'list', i));
  const article = page.item && page.collection === 'articles' ? articlePage(page.item) : null;

  // Task 7: the questions, answers word for word; the phone number, LINE id and times in them stay on one line. The link is
  // left out while its page is not built.
  // Task 8b: the home shows the questions with a "home" place, in that order; /faq/ all of them by category, each with its own
  // address; a service page the first three about it. Task 9: in English the home only.
  const facts = [clinic.phone.display, clinic.line_id, ...clinic.hours.map((h) => timeRangeText(h.open, h.close, lang))];
  const questions = published.faq ?? [];
  const questionView = (q) => ({
    anchor: page.id === 'faq' ? q.id : null,
    question_html: keepTogether(q.question, FAQ_WORDS),
    answer_html: keepTogether(q.answer, [...facts, ...FAQ_WORDS]),
    service: q.service && q.service !== service?.id ? serviceLink(q.service) : null,
    preview: q._preview === true,
  });
  const faq = page.id === 'home' ? questions.filter((q) => Number.isInteger(q.home)).sort((a, b) => a.home - b.home).map(questionView) : [];
  const faqPage = page.id === 'faq' ? {
    // a category without a published question is left out, with its link
    groups: pickLang(content.faq.categories, lang, () => {}).map((c) => ({
      id: c.id,
      title: c.title,
      art_html: icons?.get(FAQ_DRAWINGS[c.id]) ?? null,
      phone: c.id === 'emergency',               // the phone above its questions
      questions: questions.filter((q) => q.category === c.id).map(questionView),
    })).filter((c) => c.questions.length > 0),
    preview: questions.some((q) => q._preview === true),
    reviewer: faqReviewer(content.faq, published.dentists),
    reviewed: content.faq.reviewed ? formatDate(content.faq.reviewed, lang) : null,
    more_html: keepTogether(ui.faq.more, ['เกี่ยวกับ']),
  } : null;
  const aboutService = service && lang === 'th' ? questions.filter((q) => q.service === service.id).slice(0, SERVICE_QUESTIONS) : [];
  const serviceFaq = aboutService.length > 0 ? {
    questions: aboutService.map(questionView).map((q) => { const keep = Object.hasOwn(TOYS, service.id) ? wholeToyHtml(service.id) : { [CARE]: wholeHtml, [LOWER]: wholeBraces }[service.id]; return keep ? { ...q, question_html: keep(q.question_html), answer_html: keep(q.answer_html) } : q; }),   // P2-A8, P2-A9: whole phrases
    badge: !service.preview && aboutService.some((q) => q._preview === true),   // one badge on the page (Task 3b)
    // the category of the first one: a service's questions may stand in two (general dentistry: also extraction)
    href: `${urlOn(here, sitePath({ path: '/faq/' }, lang), mode)}#${aboutService[0].category}`,
    category: content.faq.categories.find((c) => c.id === aboutService[0].category).title[lang],
  } : null;

  // Opening hours (home body, Task 2a): days_html for the contact table, short_html for the hero, both from the
  // hand-written Thai units; time_html (no-break unit, hero) and cell_html (contact table: plain text) as in Phase 0.
  // English has no units: its labels are plain escaped text (the full days in the hero too, while there is no short label), its
  // times stay on one line in the table as well, and a missing label stays null, so a template that uses it fails loudly instead
  // of printing an empty cell.
  const hours = clinic.hours.map((h) => ({
    days: h.days,
    days_html: lang === 'th' ? daysHtml(h.units_th.days) : h.days ? esc(h.days) : null,
    short_html: lang === 'th' ? daysShortHtml(h.units_th.short) : h.short || h.days ? esc(h.short || h.days) : null,
    time_html: timeRangeHtml(h.open, h.close, lang),
    cell_html: lang === 'th' ? esc(timeRangeText(h.open, h.close, lang)) : timeRangeHtml(h.open, h.close, lang),
  }));

  // Title and description. A service page in English has its own title (Task 9: en.json "meta.service_title"). Task 10: the home
  // titles and the descriptions are in content/seo.json; without one there: a service its subtitle, an article its lead, the
  // error page its own line, the English home the general text of en.json.
  const { titles, descriptions } = content.seo;
  const description = service ? (lang === 'th' ? descriptions.services_th[service.id] : null) ?? service.subtitle
    : article ? article.lead
    : descriptions[lang][page.id] ?? (page.id === 'home' ? ui.meta?.description : page.id === 'not_found' ? ui.not_found.line : null);
  const pageTitle = page.title ?? privacy?.title ?? (page.id === 'about' ? about.title : null) ?? ui[page.id]?.title ?? ui.nav[page.title_key];
  const servicePattern = service && ui.meta?.service_title;
  const head = {
    title: titles[page.id]?.[lang] ?? (servicePattern ? servicePattern.replace('{service}', service.name) : `${pageTitle} | ${ui.meta?.site_title}`),
    description: description?.replace('{count}', services.length) ?? null,   // Task 11: "{count}" in seo.json = the published services
    noindex: mode === 'preview' || here === NOT_FOUND_PATH,  // a preview put online by accident is not indexed; in a release 404 only
    canonical,
    alternates,
    // sharing (Open Graph): the picture needs a full address, so it waits for the address of the site
    type: article ? 'article' : 'website',
    locale: lang === 'en' ? 'en_US' : 'th_TH',
    share_image: absolute(`/assets/img/share-${lang}.jpg`),
    share_alt: content.seo.share_alt[lang],
    json_ld: [],
  };

  // Task 10: JSON-LD. The clinic on the home and contact pages, the path to a service or an article, the questions of /faq/.
  if (page.id === 'home' || page.id === 'contact') head.json_ld.push(dentistData(content.clinic, lang));
  if (page.nav_parent && content.clinic.site_url) {
    const list = pageList.find((p) => p.id === page.nav_parent);
    head.json_ld.push(breadcrumbData([
      { name: ui.nav.home, url: absolute(sitePath({ path: '/' }, lang)) },
      { name: ui.nav[list.title_key], url: absolute(sitePath(list, lang)) },
      { name: page.title, url: canonical },
    ]));
  }
  if (faqPage) head.json_ld.push(faqData(faqPage.groups.flatMap((g) => questions.filter((q) => q.category === g.id))));
  head.json_ld = head.json_ld.map(jsonLdHtml);

  const ownName = service && hasToy(service, ui) ? 'toy' : service && hasPiece(service, lang) ? service.id : article?.game ? 'game' : page.template;   // P2-A1, P2-A4
  return {
    lang,
    head,
    // Task 9: attributes on an English page: lang="th" on the "ตัวอย่าง" badge, its one Thai word, and hreflang="th" on a link to
    // a page that exists in Thai only.
    thai_lang: lang === 'th' ? '' : ' lang="th"',
    thai_hreflang: lang === 'th' ? '' : ' hreflang="th"',
    ui,
    clinic,
    brand: content.clinic.name.en,
    page: { id: page.id, title: pageTitle },
    services,
    services_preview: services.some((s) => s.preview),
    featured_services: featured,
    featured_preview: featured.some((s) => s.preview),
    service,
    dentists,
    dentists_preview: dentists.some((d) => d.preview),
    about,
    promotions,
    promotions_many: promotions.length > 1,
    reviews,
    reviews_many: reviews.length > 2,
    reviews_whole: lang !== 'th',
    first_visit_steps: ui.home?.first_visit.steps.map((step, i) => ({ n: i + 1, art_html: icons?.get(STEP_DRAWINGS.home[i]) ?? '', ...step })) ?? [],
    articles,
    articles_preview: articles.some((a) => a.preview),
    article,
    faq,
    faq_preview: faq.some((q) => q.preview),
    faq_page: faqPage,
    service_faq: serviceFaq,
    // the LINE button of partials/line-cta.html: a service page prefills its service, other pages the general text.
    cta_line_url: service ? service.line_book_url : lineBookUrl(clinic, ui),
    // ids in this page's body (pass 2); in pass 1 nothing is known yet, so everything counts as present.
    section_ids: { services: ids ? ids.has('services') : true },
    // Task 10: the fonts of the first screen of every page (menu and buttons, page title, text), asked for before the CSS is read.
    // P2-A2: a page's own stylesheet and script (assets/css/<template>.css, assets/js/<template>.js), after the shared ones.
    // P2-A2b: the home's own stylesheet belongs to a section below the first view. It stands in that section, not in the head, so
    // the browser shows the first view without waiting for it.
    page_css: pageFiles[ownName]?.css && page.template !== 'home' ? asset(`css/${ownName}.css`) : null,
    section_css: pageFiles[page.template]?.css && page.template === 'home' ? asset('css/home.css') : null,
    page_js: pageFiles[ownName]?.js ? asset(`js/${ownName}.js`) : null,
    preload_image: page.id === 'dentists' ? dentists[0]?.stage?.cutout ?? null : null,
    preload_fonts: (service?.care ? CARE_FONTS : PRELOAD_FONTS)[lang].map((f) => asset(`fonts/${f}.woff2`)),
    u: {
      home: urlOn(here, sitePath({ path: '/' }, lang), mode),
      services: urlOn(here, sitePath({ path: servicesPath }, lang), mode),
      services_page: pageUrl(servicesPath),   // null while the page is not built
      promotions: pageUrl('/promotions/'),
      reviews: pageUrl('/reviews/'),
      articles: pageUrl('/articles/'),
      faq: pageUrl('/faq/'),
      about: pageUrl('/about/'),
      dentists: dentistsUrl,
      contact: pageUrl('/contact/'),
      privacy: urlOn(here, '/privacy/', mode),   // Task 8: one page, in Thai, for every language
      privacy_is_thai: lang !== 'th',
      css_main: asset('css/main.css'),
      js_main: asset('js/main.js'),
      logo_120: asset('img/dente-logo-120.png'),
      logo_240: asset('img/dente-logo-240.png'),
      img: asset('img/x').slice(0, -2),   // the picture folder, for the pictures named in a template
    },
    ...navFor(content, ui, page, lang, langPages, here, mode, idsByPage, thaiUrl),
    lang_switch,
    // Task 2b: a fact's placeholder marker (data-ph and its [PH] comment) shows only while its flag is not true.
    unverified: { line: content.clinic.line_verified !== true, maps: content.clinic.maps_verified !== true },
    line_book_url: lineBookUrl(clinic, ui),
    phone_html: phoneHtml(clinic.phone),
    hours,
    weekdays: hours[0],   // Task 7b: the home fact about the hours names two groups of days
    weekend: hours[1],
    confirmed,
    hero_photo,
    kids_photo,
    interior_photo,
    channels,
    privacy,
  };
}

// Which list items a release (or preview) would publish per language, and why the rest are left out.
function contentSummary(content, mode, langs, today) {
  const lines = [];
  const skippedByLang = {};
  for (const name of LISTS) {
    const parts = [];
    for (const lang of langs) {
      const items = itemsFor(content, name, lang);
      if (lang !== 'th' && items.length === 0) continue;   // Task 9: a list English pages never show
      const { shown, left } = publishItems(content, name, lang, mode, today);
      const counts = {};
      for (const { reason } of left) counts[reason] = (counts[reason] || 0) + 1;
      const why = Object.entries(counts).map(([r, n]) => `${n} ${REASON[r]}`).join(', ');
      parts.push(`${lang} ${shown.length} of ${items.length}${why ? ` (left out: ${why})` : ''}`);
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

// Task 8: what still keeps the privacy page from being published: a site must have it, approved and with all its fields.
function privacyProblems(privacy, files) {
  const problems = [];
  if (!files.some((f) => f.path === 'privacy/index.html')) problems.push('privacy/index.html: no such page; a site must have a privacy page');
  if (privacy.approved.th !== true) problems.push('privacy page: the text is not approved (content/privacy.json "approved.th" is false)');
  for (const f of PRIVACY_FIELDS) if (privacy[f] === null) problems.push(`content/privacy.json "${f}" is missing: the clinic must give it`);
  return problems;
}

// Task 9: with pages in both languages each must name its twin (hreflang), which needs the address of the site. Task 10: every
// release needs it, for canonical, sitemap.xml and the share pictures (before: only a release with English).
const siteUrlProblem = (clinic) => (!clinic.site_url
  ? ['content/clinic.json "site_url" is not set: canonical, hreflang, sitemap.xml and the share pictures need the full address of the site']
  : []);

// Task 11: before, only the placeholder gate kept these from going online; now each says in words what is missing.
const heroPhotoProblem = ({ hero_photo: p }) => (heroPhotoReady(p) ? [] : [AI_HERO_IMAGES.has(p.image)
  ? `the hero photo is still the AI picture (content/clinic.json "hero_photo.image" is "${p.image}"): it needs a real photo`
  : `the hero photo "${p.image}" is not signed off (content/clinic.json "hero_photo.approved" is false)`]);
const lineProblem = (clinic) => (clinic.line_verified === true ? [] : [`LINE ${clinic.line_id} is not checked (content/clinic.json "line_verified" is false): every booking button opens it`]);
const servicesProblem = (services) => (services.some((s) => s.approved.th === true) ? [] : ['no service is approved (content/services.json "approved.th"): the site would have nothing to offer']);

// P2-A1: a service page with a 3D piece of its own: templates/partials/<id>-stage.html instead of the circle, css/<id>.css and js/<id>.js for
// that page alone, and the scripts <id>.js asks for later (with the library in assets/vendor/).
// Its labels and its note are Thai: an English page keeps the circle until the clinic gives the English words (MASTER §1.2.1 rule 6).
// P2-A8: the page of the children's dentistry has a whole body of its own (templates/pages/service/<id>.html, kids-care.mjs), in both languages.
const CARE = 'pediatric-dentistry';
// P2-A9: the braces page keeps its header; what lies below it is templates/pages/service/braces.html (braces-lower.mjs), in both languages. It asks for
// no file of its own: its styles stand in the page and its script is joined to braces.js. As files of their own they stood in line with the
// letters, and the model of the header came 1.0 s later on a slow phone (measured, p2-a9-speed.playwright.js).
const LOWER = 'braces';
const SERVICE_PIECES = { braces: ['teeth', 'teeth-fit', 'teeth-scene'], [CARE]: ['toon', 'kids-model', 'kids-friend'] };
// P2-A3: the same for a page of its own (its css and js go by the name of its template).
const PAGE_PIECES = { about: ['toon', 'kids-model', 'kids-room', 'kids-play'] };
// P2-A4: the articles with a game (articles.json "game"): css/game.css and js/game.js for those pages, and what game.js asks for when the
// start button is pressed (these scripts and css/game-play.css). Only the files of the games that are on a built page are written.
const GAME_PIECES = {
  brushing: ['toon', 'teeth', 'teeth-fit', 'game-kit', 'game-world', 'game-brush', 'game-mouth', 'game-brushing'],
  whitening: ['toon', 'teeth', 'teeth-fit', 'game-kit', 'game-world', 'game-mouth', 'game-whitening'],
  toothpaste: ['toon', 'kids-model', 'game-kit', 'game-world', 'game-brush', 'game-children', 'game-toothpaste'],
};
// P2-A10: the service pages with a toy model (toy-pages.mjs): js/toy.js, and what it asks for later; their styles stand in the page. Only where the words of
// the model exist in the page's language.
const hasToy = (service, ui) => Object.hasOwn(TOYS, service.id) && toyWords(service.id, ui) !== null;
const hasPiece = (service, lang) => (lang === 'th' || service.id === CARE) && Object.hasOwn(SERVICE_PIECES, service.id);

// Windows (a virus scanner, the search index) may hold a folder that was just written for a moment and refuse the move: P2-A4, seen three
// times. Tried again for up to three seconds; any other error, and a hold that stays, stops the build as before.
export function moveInto(from, to, move = renameSync) {
  for (let left = 30; ; left -= 1) {
    try { move(from, to); return; } catch (e) {
      if (!left || !['EPERM', 'EBUSY', 'EACCES'].includes(e.code)) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
    }
  }
}

// Writes into a temp folder next to outDir, then swaps it in. files: the pages and, in a release, sitemap.xml and robots.txt.
// onlyUsed (Task 11): a release holds only the pictures its files name, so a photo that is left out is not online either.
function writeOutput(outDir, files, assetsDir, photos, onlyUsed, pageFiles = {}) {
  const tmp = `${outDir}.tmp-${process.pid}-${Date.now()}`;
  const imgDir = join(assetsDir, 'img'), named = files.map((f) => f.html).join('\n');
  const unused = (f) => onlyUsed && dirname(f) === imgDir && !named.includes(`/img/${basename(f)}`);
  try {
    for (const f of files) {
      const target = join(tmp, f.path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, f.html);
    }
    // Task 10: the sources of the styles and the script are joined into one small file each
    const cssDir = join(assetsDir, 'css'), jsFile = join(assetsDir, 'js', 'main.js');
    const vendor = join(assetsDir, 'vendor'), needsVendor = Object.values(pageFiles).some((own) => own.later);
    cpSync(assetsDir, join(tmp, 'assets'), { recursive: true, filter: (f) => f !== cssDir && f !== dirname(jsFile) && (f !== vendor || needsVendor) && !unused(f) });
    for (const [source, name, make] of [[join(cssDir, 'main.css'), 'css/main.css', () => bundleCss(cssDir)], [jsFile, 'js/main.js', () => minifyJs(readFileSync(jsFile, 'utf8'))],
      ...Object.entries(pageFiles).flatMap(([page, own]) => [   // P2-A2: a page's own files
        ...(own.css ? [[join(cssDir, `${page}.css`), `css/${page}.css`, () => `${minifyCss(readFileSync(join(cssDir, `${page}.css`), 'utf8'))}\n`]] : []),
        ...(own.laterCss ?? []).map((n) => [join(cssDir, `${n}.css`), `css/${n}.css`, () => `${minifyCss(readFileSync(join(cssDir, `${n}.css`), 'utf8'))}\n`]),
        ...(own.js ? [page, ...(own.later ?? [])] : []).map((n) => [join(assetsDir, 'js', `${n}.js`), `js/${n}.js`, () => [n, ...(n === page ? own.joined ?? [] : [])].map((x) => minifyJs(readFileSync(join(assetsDir, 'js', `${x}.js`), 'utf8'))).join('\n')]),
      ])]) {
      if (!existsSync(source)) continue;
      mkdirSync(dirname(join(tmp, 'assets', name)), { recursive: true });
      writeFileSync(join(tmp, 'assets', name), make());
    }
    for (const photo of photos) cpSync(photo, join(tmp, 'assets', 'img', 'dentists', basename(photo)));
    if (existsSync(outDir)) rmSync(outDir, { recursive: true, force: true });
    moveInto(tmp, outDir);
  } catch (e) {
    rmSync(tmp, { recursive: true, force: true });
    throw e;
  }
}

// The data of the site, with the real dentists where there are any, checked → { content, warnings } or { failed: [title, lines] }.
function readContent(contentDir, privateDir, icons) {
  const { content, errors: unreadable } = loadContent(contentDir);
  if (unreadable.length) return { failed: ['Content files could not be read:', unreadable] };
  const realDentists = loadPrivateDentists(privateDir);
  if (realDentists.error) return { failed: ['The private dentists file could not be read:', [realDentists.error]] };
  if (realDentists.value !== undefined) content.dentists = realDentists.value;
  const { errors, warnings } = validateContent(content, { icons: icons ? new Set(icons.keys()) : undefined });
  if (errors.length) return { failed: [`Content errors (${errors.length}), fix these first:`, errors] };
  content.services = content.services.map((s) => blankTextsToNull(s, [...SERVICE_TEXTS, ...SERVICE_LISTS]));
  content.promotions = content.promotions.map((p) => blankTextsToNull(p, [...PROMO_TEXTS, ...PROMO_LISTS]));
  if (realDentists.value === undefined) warnings.push('content-private/dentists.json not found: the empty skeleton entries of content/dentists.json are used');
  return { content, warnings };
}

// Task 11: node build.mjs --status: what is still open, in Thai (open-items.mjs). Reads the data only and builds nothing.
export function status({ contentDir = join(ROOT, 'content'), privateDir = null, now = new Date() } = {}) {
  const { content, failed } = readContent(contentDir, privateDir, readIcons(join(ROOT, 'templates')));
  if (failed) return { exitCode: 1, report: [failed[0], ...failed[1].map((l) => `  - ${l}`)] };
  return { exitCode: 0, report: statusReport(content, todayBangkok(now)) };
}

export function build(opts) {
  const mode = opts.mode;
  if (mode !== 'preview' && mode !== 'release') throw new Error(`build: mode must be "preview" or "release", not ${mode}`);
  const contentDir = resolve(opts.contentDir ?? join(ROOT, 'content'));
  const templatesDir = resolve(opts.templatesDir ?? join(ROOT, 'templates'));
  const assetsDir = resolve(opts.assetsDir ?? join(ROOT, 'assets'));
  const outDir = resolve(opts.outDir ?? join(ROOT, 'dist'));
  const privateDir = opts.privateDir ? resolve(opts.privateDir) : null;
  const pageList = opts.pages ?? registeredPages;
  checkOutDir(outDir, [contentDir, templatesDir, assetsDir, ...(privateDir ? [privateDir] : [])]);

  const today = todayBangkok(opts.now ?? new Date());
  const report = [`Dente Clinic build: ${mode} mode, today ${today} (Bangkok)`];
  const outName = basename(outDir);
  const fail = (title, lines) => {
    report.push(title, ...lines.map((l) => `  - ${l}`), `Result: FAILED (exit 1). Nothing was written; ${outName}/ was not changed.`);
    return { exitCode: 1, report, written: [] };
  };

  const icons = readIcons(templatesDir);
  const { content, warnings, failed } = readContent(contentDir, privateDir, icons);
  if (failed) return fail(...failed);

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

  // Task 3a: the pages of each language, expanded over the published items (one page per service); a page whose
  // list has nothing published, or that waits for a later task in this language, is left out with a warning.
  const navWarnings = [];
  const plans = {};
  const builtPaths = {};
  for (const lang of builtLangs) {
    const defs = lang === 'th' ? pageList : pageList.filter((p) => enPages.includes(p.id) || (p.collection && enPages.includes(p.nav_parent)));
    const published = {};
    for (const name of LISTS) {
      const { shown, left } = publishItems(content, name, lang, mode, today);
      published[name] = shown;
      if (lang !== 'th') for (const l of left) navWarnings.push(`${name} (${lang}): "${l.id}" is not on the ${LANG_NAME[lang]} pages: ${REASON[l.reason]}`);
    }
    const dentists = showableDentists(published.dentists);
    published.dentists = dentists.shown;
    for (const a of published.articles) {
      if (lang === 'th' && a.reviewer && !reviewerOf(a, published.dentists)) navWarnings.push(`articles (${lang}): "${a.id}" waits for its reviewer: ${a.reviewer} ${a.reviewed ? 'is not on the site yet (no private data, or not approved)' : 'is set, but the review date is not'}`);
    }
    if (lang === 'th' && published.faq.length) {
      if (!faqReviewer(content.faq, published.dentists)) navWarnings.push(`faq (${lang}): waits for its reviewer: ${content.faq.reviewer ? `${content.faq.reviewer} is not on the site yet (no private data, or not approved)` : 'none is set'}`);
      if (!content.faq.reviewed) navWarnings.push(`faq (${lang}): waits for the review date (content/faq.json "reviewed")`);
    }
    if (lang === 'th' && published.articles.length < HOME_ARTICLES) navWarnings.push(`home (${lang}): articles section left out: ${published.articles.length} of ${HOME_ARTICLES} published articles`);
    const { instances, leftOut } = pageInstances(defs, lang, published);
    if (dentists.leftOut && lang === 'th') navWarnings.push(`dentists (${lang}): ${dentists.leftOut} left out of the dentists page: no name or no licence number yet`);
    for (const l of leftOut) navWarnings.push(`${l.id} (${lang}): page not built: ${l.why}`);
    plans[lang] = { instances, leftOut, published };
    builtPaths[lang] = new Set(instances.map((p) => sitePath(p, lang)));
  }

  // Task 4a: the photos of the dentists on a built page, and only those; a missing file stops the build.
  const photoNames = new Set(builtLangs
    .filter((lang) => plans[lang].instances.some((p) => p.id === 'dentists'))
    .flatMap((lang) => plans[lang].published.dentists.map((d) => d.photo).filter(Boolean)));
  const photoNamesWithSize = [...photoNames].flatMap((photo) => PHOTO_WIDTHS.map((width) => photoFile(photo, width)));
  const photoPath = (file) => join(privateDir ?? '', 'dentists', file);
  // P2-A2: the cut-out, small portrait and outline of the stage, where a dentist has them: all three or none.
  const stage = new Map(), stageFiles = [];
  for (const photo of photoNames) {
    const names = Object.values(STAGE_FILES).map((end) => `${photo}${end}`);
    if (!privateDir || !names.some((file) => existsSync(photoPath(file)))) continue;
    photoNamesWithSize.push(...names.filter((file) => !existsSync(photoPath(file))));   // named below as missing
    stageFiles.push(...names.filter((file) => file.endsWith('.webp')));
    const outline = photoPath(`${photo}${STAGE_FILES.outline}`);
    if (!existsSync(outline)) continue;
    try { stage.set(photo, JSON.parse(readFileSync(outline, 'utf8'))); outlineText(stage.get(photo)); } catch { return fail('An outline could not be read:', [`content-private/dentists/${photo}${STAGE_FILES.outline}: make it again with for-claude/scripts/dentist-outlines.py`]); }
  }
  const missingPhotos = photoNamesWithSize.filter((file) => !privateDir || !existsSync(photoPath(file)));
  if (missingPhotos.length) return fail('Dentist photos are missing:', missingPhotos.map((file) => `content-private/dentists/${file}: file not found`));

  // Task 5: the images of the promotions that are shown.
  const promoImages = new Set(builtLangs.flatMap((lang) => plans[lang].published.promotions.map((p) => p.image).filter(Boolean)));
  const missingImages = [...promoImages].flatMap((image) => PROMO_WIDTHS.map((width) => `${image}-${width}.webp`)).filter((file) => !existsSync(join(assetsDir, 'img', file)));
  if (missingImages.length) return fail('Promotion images are missing:', missingImages.map((file) => `assets/img/${file}: file not found`));
  // Task 7: the images of the articles that are shown.
  const articleImages = new Set(builtLangs.flatMap((lang) => plans[lang].published.articles.map((a) => a.image)));
  const missingArticleImages = [...articleImages].flatMap((image) => ARTICLE_WIDTHS.map((width) => `${image}-${width}.webp`)).filter((file) => !existsSync(join(assetsDir, 'img', file)));
  if (missingArticleImages.length) return fail('Article images are missing:', missingArticleImages.map((file) => `assets/img/${file}: file not found`));
  // Task 11: the photo of the hero.
  const missingHero = HERO_WIDTHS.map((width) => `${content.clinic.hero_photo.image}-${width}.webp`).filter((file) => !existsSync(join(assetsDir, 'img', file)));
  if (missingHero.length) return fail('Files of the hero photo are missing:', missingHero.map((file) => `assets/img/${file}: file not found`));

  let templates;
  try {
    templates = readTemplates(templatesDir, new Set(builtLangs.flatMap((lang) => plans[lang].instances.map((p) => p.template))));
  } catch (e) {
    return fail('Templates could not be read:', [e.message]);
  }

  // P2-A2: pages with their own stylesheet or script; only those of built pages are written.
  const pageFiles = {};
  for (const name of Object.keys(templates.pageTemplates)) {
    const own = { css: existsSync(join(assetsDir, 'css', `${name}.css`)), js: existsSync(join(assetsDir, 'js', `${name}.js`)) };
    if (own.js && PAGE_PIECES[name]) own.later = PAGE_PIECES[name];
    if (own.css || own.js) pageFiles[name] = own;
  }
  for (const [id, later] of Object.entries(SERVICE_PIECES)) {
    const built = Object.values(builtPaths).some((paths) => [...paths].some((path) => path.endsWith(`/services/${id}/`)));
    if (built && existsSync(join(assetsDir, 'js', `${id}.js`))) pageFiles[id] = { css: true, js: true, later };
  }
  if (pageFiles[LOWER] && existsSync(join(assetsDir, 'js', 'braces-lower.js'))) pageFiles[LOWER].joined = ['service-waits', 'braces-lower'];
  const toys = Object.keys(TOYS).filter((id) => Object.values(builtPaths).some((paths) => [...paths].some((path) => path.endsWith(`/services/${id}/`))));
  if (toys.length && existsSync(join(assetsDir, 'js', 'toy.js'))) pageFiles.toy = { css: false, js: true, later: [...new Set(toys.flatMap((id) => TOYS[id].later))], joined: ['service-waits'] };
  const stylesOf = (names) => names.map((n) => join(assetsDir, 'css', `${n}.css`)).filter((f) => existsSync(f)).map((f) => minifyCss(readFileSync(f, 'utf8'))).join('');
  const lowerCss = { [LOWER]: stylesOf(['service-paper', 'braces-lower']), ...Object.fromEntries(toys.map((id) => [id, stylesOf(TOYS[id].css)])) };
  const games = builtLangs.flatMap((lang) => plans[lang].instances.filter((p) => p.collection === 'articles' && p.item?.game).map((p) => p.item.game.kind));
  if (games.length && existsSync(join(assetsDir, 'js', 'game.js'))) pageFiles.game = { css: true, js: true, laterCss: ['game-play'], later: [...new Set(games.flatMap((kind) => GAME_PIECES[kind]))] };

  const files = [];
  try {
    for (const lang of builtLangs) {
      const { instances: langPages, leftOut, published } = plans[lang];
      const opts = (page) => ({ content, page, lang, langPages, builtLangs, builtPaths, mode, published, icons, pageList, stage, pageFiles, lowerCss });
      const partialsFor = (page) => ({ ...templates.partials, body: templates.pageTemplates[page.template] });
      // Pass 1: each page body alone, to learn which ids (nav anchors) exist in this language.
      const idsByPage = {};
      for (const page of langPages) {
        const body = render('{{> body}}', pageContext(opts(page)), partialsFor(page));
        idsByPage[page.id] = idsIn(body);
        // Task 3a: the hero's "ดูบริการของเรา" button points at #services; without that section it is left out.
        if (body.includes('href="#services"') && !idsByPage[page.id].has('services')) {
          navWarnings.push(`hero (${lang}): the "ดูบริการของเรา" button (#services) left out: no id="services" on the ${page.id} page (no featured service published)`);
        }
      }
      for (const navEntry of content.nav) {
        const item = navItem(navEntry, langPages, lang);
        const target = langPages.find((p) => p.id === item.page);
        if (item !== navEntry && target && idsByPage[target.id].has(item.anchor)) {
          navWarnings.push(`nav (${lang}): "${item.key}" goes to #${item.anchor} on the ${item.page} page instead: no ${navEntry.page} page is built (${leftOut.find((l) => l.id === navEntry.page)?.why ?? `not built in ${lang}`})`);
        }
        if (target && item.anchor && !idsByPage[target.id].has(item.anchor)) {
          navWarnings.push(`nav (${lang}): "${item.key}" (#${item.anchor}) left out of the header and footer menus: no id="${item.anchor}" on the ${target.id} page yet`);
        }
        const gone = leftOut.find((l) => l.id === item.page);
        if (!target && gone) {
          navWarnings.push(`nav (${lang}): "${item.key}" left out of the ${item.footer_only ? 'footer menu' : 'header and footer menus'}: no ${item.page} page is built (${gone.why})`);
        }
      }
      // Pass 2: the whole page, with the nav limited to anchors that exist.
      for (const page of langPages) {
        const ctx = pageContext({ ...opts(page), idsByPage });
        files.push({ path: fileFor(sitePath(page, lang)), html: keepWords(render(templates.layout, ctx, partialsFor(page))) });
      }
      const built = files.filter((f) => (lang === 'th' ? !f.path.startsWith('en/') : f.path.startsWith('en/'))).map((f) => f.path);
      const thaiOnly = lang === 'en'
        ? pageList.filter((p) => !langPages.some((i) => i.id === p.id || i.id.startsWith(`${p.id}:`))).map((p) => p.id)
        : [];
      report.push(`  ${LANG_NAME[lang]} (${lang}): ${built.length} ${built.length === 1 ? 'page' : 'pages'} built: ${built.join(', ')}${thaiOnly.length ? `; Thai only (no English page): ${thaiOnly.join(', ')}` : ''}`);
    }
  } catch (e) {
    return fail('A template could not be filled in:', [e.message]);
  }
  for (const line of skippedLangs) report.push(`  ${line}`);

  const summary = contentSummary(content, mode, builtLangs, today);
  const listNote = mode === 'release' ? 'approved items only' : 'unapproved items count, shown with the ตัวอย่าง badge';
  report.push(`Content items per language (${listNote}; services are shown on the home and the services pages, dentists on the dentists page, about is the text of the about page, promotions on the home and the promotions page, reviews on the home and the reviews page, articles on the home and the articles pages, faq on the home, the service pages and the faq page):`, ...summary.lines);
  warnings.push(...navWarnings);
  report.push(`Warnings (${warnings.length}):`, ...warnings.map((w) => `  - ${w}`));

  let gateOk = true;
  if (mode === 'release') {
    const gate = releaseGate(files);
    gateOk = gate.ok;
    if (gate.ok) report.push('Release gate: PASSED (no placeholder on any page to be published)');
    else report.push('Release gate: FAILED: these placeholders are still on pages to be published:', ...gate.problems.map((p) => `  - ${p}`));
    for (const [name, problems, passed] of [
      ['Hero photo', heroPhotoProblem(content.clinic), 'a real photo, signed off'],
      ['LINE address', lineProblem(content.clinic), 'checked'],
      ['Services', servicesProblem(content.services), 'at least one is approved'],
      ['Privacy page', privacyProblems(content.privacy, files), 'approved and complete'],
      ['Site address', siteUrlProblem(content.clinic), content.clinic.site_url],
    ]) {
      if (problems.length) gateOk = false;
      report.push(...(problems.length ? [`${name}: FAILED: a release stops on it:`, ...problems.map((p) => `  - ${p}`)] : [`${name}: PASSED (${passed})`]));
    }
  } else {
    report.push('Release gate: not run (a preview shows placeholders on purpose)');
  }
  // Task 11 (Pao): never release a page half empty: what is not confirmed goes as a whole, and is named here.
  const gone = leftOut(content, today);
  report.push(mode === 'release' ? 'Left out of this release, because it is not approved or confirmed:' : 'A release made now would leave out:', ...(gone.length ? gone : ['nothing']).map((l) => `  - ${l}`));

  report.push('To confirm before launch (informs only; does not fail the build):');
  const confirm = [...unverifiedFacts(content.clinic, files)];
  if (mode === 'preview') {
    const stops = [...heroPhotoProblem(content.clinic), ...lineProblem(content.clinic), ...servicesProblem(content.services), ...privacyProblems(content.privacy, files), ...siteUrlProblem(content.clinic)];
    confirm.push(...stops.map((p) => `  - ${p} (a release stops on it)`));
  }
  // Task 5 (Pao): a promotion may go live without its advertising approval number, but it is named here every time.
  for (const p of content.promotions) {
    if (Object.values(p.approved).includes(true) && isPromoActive(p, today) && isBlank(p.approval_ref)) {
      confirm.push(`  - Promotion "${p.title.th}" (${p.id}) has no advertising approval number yet (promotions.json approval_ref is null)`);
    }
  }
  for (const line of skippedLangs) confirm.push(`  - ${line}`);
  for (const lang of builtLangs) {
    for (const s of summary.skippedByLang[lang] ?? []) confirm.push(`  - ${LANG_NAME[lang]}: ${s}`);
  }
  report.push(...(confirm.length ? confirm : ['  - nothing']));

  if (!gateOk) {
    report.push(`Result: FAILED (exit 1). Nothing was written; ${outName}/ was not changed.`);
    return { exitCode: 1, report, written: [] };
  }
  // Task 11: our notes in the templates are not for visitors. The gate has read the pages with them, so a "[PH" in a note still stops.
  if (mode === 'release') for (const f of files) f.html = f.html.replace(/^[ \t]*<!--[\s\S]*?-->[ \t]*\r?\n/gm, '').replace(/<!--[\s\S]*?-->/g, '');
  // Task 10: a release tells search engines its pages; a preview is not indexed, so it has neither file.
  const forSearch = mode === 'preview' ? [] : [
    { path: 'sitemap.xml', html: sitemapXml(builtLangs.flatMap((lang) => [...builtPaths[lang]]).filter((p) => p !== NOT_FOUND_PATH).map((p) => new URL(p, content.clinic.site_url).href)) },
    { path: 'robots.txt', html: robotsTxt(content.clinic.site_url) },
  ];
  writeOutput(outDir, [...files, ...forSearch], assetsDir, [...photoNamesWithSize, ...stageFiles].map(photoPath), mode === 'release', pageFiles);
  if (forSearch.length) report.push(`Also wrote ${forSearch.map((f) => f.path).join(' and ')}.`);
  report.push(`Result: OK (exit 0). Wrote ${files.length} ${files.length === 1 ? 'page' : 'pages'} and assets/ to ${outName}/.`);
  return { exitCode: 0, report, written: files.map((f) => f.path) };
}
