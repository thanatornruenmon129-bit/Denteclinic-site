// Content loader and validation (Phase 1 build engine). Node built-ins only.
// loadContent(dir)      → { content, errors }   reads content/*.json (BOM and CRLF safe)
// validateContent(c)    → { errors, warnings }  errors stop a build; warnings are reported

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pickLang } from './lang.mjs';

export const FILES = ['clinic', 'nav', 'services', 'dentists', 'promotions', 'reviews', 'articles', 'faq', 'about', 'privacy', 'seo', 'th', 'en'];
const LISTS = ['services', 'dentists', 'promotions', 'reviews', 'articles'];   // the questions of faq.json: checkFaq
const LANG_NAME = { th: 'Thai', en: 'English' };
export const CONFIRMED = ['hero_note', 'chip_sterilise', 'sso_no_upfront', 'first_visit'];   // clinic.json "confirmed" (Task 11)

// ---------- loading ----------

// Finds where a JSON text first goes wrong, in plain words. Used only after JSON.parse
// has failed, because V8's own message differs between Node versions and sometimes
// has no position at all (e.g. a trailing comma before "]").
function locateJsonError(text) {
  let i = 0;
  const fail = (what) => {
    throw { pos: i, what };
  };
  const show = (ch) => JSON.stringify(ch);
  const ws = () => {
    while (i < text.length && ' \t\r\n'.includes(text[i])) i++;
  };
  const string = () => {
    i++;
    for (;;) {
      if (i >= text.length) fail('a "quoted" text is not closed');
      const ch = text[i];
      if (ch === '"') return void i++;
      if (ch === '\\') i += 2;
      else if (ch < ' ') fail('line break inside a "quoted" text (missing closing ")');
      else i++;
    }
  };
  const number = () => {
    const re = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
    re.lastIndex = i;
    if (!re.exec(text)) fail('this is not a valid number');
    i = re.lastIndex;
  };
  const list = (close, item) => {
    i++;
    ws();
    if (text[i] === close) return void i++;
    for (;;) {
      item();
      ws();
      if (text[i] === ',') {
        i++;
        ws();
        if (text[i] === close) fail(`extra comma before ${show(close)}`);
        continue;
      }
      if (text[i] === close) return void i++;
      if (i >= text.length) fail(`the file ends before the closing ${show(close)}`);
      fail(`expected "," or ${show(close)} but found ${show(text[i])}`);
    }
  };
  const member = () => {
    ws();
    if (text[i] !== '"') fail(i >= text.length ? 'the file ends too early' : `expected a "quoted" name but found ${show(text[i])}`);
    string();
    ws();
    if (text[i] !== ':') fail(`expected ":" after the name but found ${i >= text.length ? 'the end of the file' : show(text[i])}`);
    i++;
    value();
  };
  function value() {
    ws();
    const ch = text[i];
    if (ch === '{') return list('}', member);
    if (ch === '[') return list(']', value);
    if (ch === '"') return string();
    if (ch === '-' || (ch >= '0' && ch <= '9')) return number();
    for (const word of ['true', 'false', 'null']) {
      if (text.startsWith(word, i)) return void (i += word.length);
    }
    if (i >= text.length) fail('the file ends too early');
    fail(`unexpected ${show(ch)}`);
  }
  try {
    value();
    ws();
    if (i < text.length) fail(`extra text after the end: ${show(text[i])}`);
  } catch (e) {
    if (e && typeof e.pos === 'number') return e;
    throw e;
  }
  return null;
}

function lineAndColumn(text, pos) {
  let line = 1;
  let lineStart = 0;
  for (let k = 0; k < pos && k < text.length; k++) {
    if (text[k] === '\n') {
      line++;
      lineStart = k + 1;
    }
  }
  return { line, column: pos - lineStart + 1 };
}

// One JSON file → { value } or { error, notFound }.
function readJsonFile(path, label) {
  let text;
  try {
    text = readFileSync(path, 'utf8');
  } catch (e) {
    const notFound = e.code === 'ENOENT';
    return { notFound, error: notFound ? `${label}: file not found` : `${label}: cannot be read (${e.code || e.message})` };
  }
  text = text.replace(/^\uFEFF/, ''); // Windows editors may save a BOM; CRLF is plain JSON whitespace
  try {
    return { value: JSON.parse(text) };
  } catch (e) {
    const found = locateJsonError(text) || { pos: 0, what: e.message };
    const { line, column } = lineAndColumn(text, found.pos);
    return { error: `${label}: line ${line}, column ${column}: ${found.what}` };
  }
}

export function loadContent(dir) {
  const content = {};
  const errors = [];
  for (const name of FILES) {
    const { value, error } = readJsonFile(join(dir, `${name}.json`), `content/${name}.json`);
    if (error) errors.push(error);
    else content[name] = value;
  }
  return { content, errors };
}

// Task 4a: the real dentists live outside git, in content-private/dentists.json. Returns { value } (the list),
// { error } (the file is broken) or {} (no folder given, or no such file: the skeleton in content/ is used).
export function loadPrivateDentists(dir) {
  if (!dir) return {};
  const { value, error, notFound } = readJsonFile(join(dir, 'dentists.json'), 'content-private/dentists.json');
  return notFound ? {} : { value, error };
}

// ---------- validation ----------

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function isApproval(v) {
  return isPlainObject(v) && Object.keys(v).length === 2 && typeof v.th === 'boolean' && typeof v.en === 'boolean';
}

function isIsoDate(v) {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

// Every text path in a UI-strings object, e.g. "nav.faq".
function textPaths(obj, prefix = '') {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    const p = prefix ? `${prefix}.${k}` : k;
    if (isPlainObject(v)) out.push(...textPaths(v, p));
    else if (typeof v === 'string') out.push(p);
  }
  return out;
}

function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (isPlainObject(o) ? o[k] : undefined), obj);
}

function checkClinic(clinic, errors, warnings) {
  if (!isPlainObject(clinic)) return void errors.push('clinic.json must be an object ({ ... })');
  for (const lang of ['th', 'en']) {
    pickLang(clinic, lang, (_m, path) => warnings.push(`clinic.${path}.${lang}: missing ${LANG_NAME[lang]} text`));
  }
  for (const [k, v] of Object.entries(clinic)) {
    if (v === null) warnings.push(`clinic.${k}: not set yet`);
  }
  // Task 2b: a verified flag that is set must be true or false; missing counts as not verified (markers stay).
  for (const flag of ['maps_verified', 'line_verified', 'address_verified']) {
    if (flag in clinic && typeof clinic[flag] !== 'boolean') errors.push(`clinic.${flag} must be true or false`);
  }
  if (isPlainObject(clinic.licence) && 'verified' in clinic.licence && typeof clinic.licence.verified !== 'boolean') {
    errors.push('clinic.licence.verified must be true or false');
  }
  if (clinic.maps_verified === false) warnings.push('clinic.maps_url: not verified yet');
  if (clinic.line_verified !== true) warnings.push('clinic.line_id: not verified yet (booking link and prefilled text)');
  if (isPlainObject(clinic.licence) && clinic.licence.verified === false) warnings.push('clinic.licence.number: not verified yet');
  if (!Array.isArray(clinic.en_pages) || !clinic.en_pages.every((p) => typeof p === 'string')) {
    errors.push('clinic.en_pages must be a list of page names, e.g. ["home"]');
  }
  // Task 9: the address of the site, for the links between the two languages; the site stands at the root of its own domain.
  const site = clinic.site_url ?? null;
  if (site !== null && !(typeof site === 'string' && /^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)+\/?$/.test(site))) {
    errors.push('clinic.site_url must be null or the https address of the domain without a folder, e.g. "https://example.com"');
  }
  if (typeof clinic.show_operator !== 'boolean') errors.push('clinic.show_operator must be true or false');
  // Task 11: what the clinic has confirmed (off = left out of a release), and the photo of the hero.
  if (!isPlainObject(clinic.confirmed)) errors.push(`clinic.confirmed must be an object with ${CONFIRMED.join(', ')}`);
  else {
    for (const flag of CONFIRMED) if (typeof clinic.confirmed[flag] !== 'boolean') errors.push(`clinic.confirmed.${flag} must be true or false`);
    for (const flag of Object.keys(clinic.confirmed)) if (!CONFIRMED.includes(flag)) errors.push(`clinic.confirmed.${flag} is not known (known: ${CONFIRMED.join(', ')})`);
  }
  for (const flag of ['interior_photo_approved', 'line_icon_official']) if (typeof clinic[flag] !== 'boolean') errors.push(`clinic.${flag} must be true or false`);
  const photo = clinic.hero_photo;
  if (!isPlainObject(photo)) errors.push('clinic.hero_photo must be an object with image, shape, alt and approved');
  else {
    if (!(typeof photo.image === 'string' && /^[\w-]+$/.test(photo.image))) errors.push('clinic.hero_photo.image must be a base name in assets/img (no folder, no size, no .webp)');
    if (!['cutout', 'photo'].includes(photo.shape)) errors.push('clinic.hero_photo.shape must be "cutout" or "photo"');
    if (!(typeof photo.alt?.th === 'string' && photo.alt.th.trim() !== '')) errors.push('clinic.hero_photo.alt.th must say in Thai what the photo shows');
    if (typeof photo.approved !== 'boolean') errors.push('clinic.hero_photo.approved must be true or false');
  }
  if (Array.isArray(clinic.hours)) clinic.hours.forEach((row, i) => checkHoursUnits(row, i, errors));
}

// Task 2a: each opening-hours row carries hand-written no-break units for its Thai labels
// (units_th.days for "days", units_th.short for "short"): groups of words that, joined (groups with a space,
// words with nothing), must spell the label exactly, so a label edit cannot leave stale units behind.
function checkHoursUnits(row, i, errors) {
  const where = `clinic.hours[${i}]`;
  if (!isPlainObject(row)) return void errors.push(`${where} must be an object ({ ... })`);
  const units = row.units_th;
  if (!isPlainObject(units)) {
    return void errors.push(`${where}: units_th is missing (needs {"days": [["word", ...], ...], "short": [[...]]}, the Thai no-break units)`);
  }
  for (const field of ['days', 'short']) {
    const groups = units[field];
    const ok = Array.isArray(groups) && groups.length > 0
      && groups.every((g) => Array.isArray(g) && g.length > 0 && g.every((w) => typeof w === 'string' && w !== ''));
    if (!ok) {
      errors.push(`${where}: units_th.${field} must be a list of groups of words, e.g. [["เสาร์–อาทิตย์"], ["และ", "วันหยุด"]]`);
      continue;
    }
    const label = isPlainObject(row[field]) ? row[field].th : undefined;
    const spelled = groups.map((g) => g.join('')).join(' ');
    if (spelled !== label) {
      errors.push(`${where}: units_th.${field} spells "${spelled}" but ${field}.th is ${JSON.stringify(label ?? null)}; they must match exactly`);
    }
  }
}

function checkStrings(content, errors, warnings) {
  for (const lang of ['th', 'en']) {
    const s = content[lang];
    if (!isPlainObject(s)) {
      errors.push(`${lang}.json must be an object ({ ... })`);
      continue;
    }
    if (typeof s._approved !== 'boolean') errors.push(`${lang}.json: _approved must be true or false`);
  }
  if (!isPlainObject(content.th) || !isPlainObject(content.en)) return;
  for (const path of textPaths(content.th)) {
    if (path === 'lang') continue;
    const v = getPath(content.en, path);
    if (typeof v !== 'string' || v === '') warnings.push(`en.json: missing "${path}" (Thai has it)`);
  }
}

function checkNav(content, errors) {
  const nav = content.nav;
  if (!Array.isArray(nav)) return void errors.push('nav.json must be a list ([ ... ])');
  const seen = new Set();
  nav.forEach((item, i) => {
    if (!isPlainObject(item) || typeof item.key !== 'string' || item.key === '') {
      return void errors.push(`nav[${i}]: key is missing`);
    }
    if (seen.has(item.key)) errors.push(`nav: duplicate key "${item.key}"`);
    seen.add(item.key);
    if (typeof item.page !== 'string' || item.page === '') errors.push(`nav[${i}] (key "${item.key}"): page is missing`);
    if (item.anchor !== null && item.anchor !== undefined && typeof item.anchor !== 'string') {
      errors.push(`nav[${i}] (key "${item.key}"): anchor must be text or null`);
    }
    // Task 4b: where the item goes while its own page is not built.
    const fb = item.fallback;
    if (fb !== undefined && !(isPlainObject(fb) && [fb.page, fb.anchor].every((v) => typeof v === 'string' && v !== ''))) {
      errors.push(`nav[${i}] (key "${item.key}"): fallback must be {"page": "home", "anchor": "why"} or left out`);
    }
    // Task 7: menu_only = in the menu panel and the footer, not in the one-line header menu.
    if ('menu_only' in item && typeof item.menu_only !== 'boolean') errors.push(`nav[${i}] (key "${item.key}"): menu_only must be true or false`);
    // Task 9: thai_link = a Thai page the English footer links to, marked "(Thai)".
    if ('thai_link' in item && typeof item.thai_link !== 'boolean') errors.push(`nav[${i}] (key "${item.key}"): thai_link must be true or false`);
    const label = isPlainObject(content.th) && isPlainObject(content.th.nav) ? content.th.nav[item.key] : undefined;
    if (typeof label !== 'string' || label === '') errors.push(`nav: key "${item.key}" has no label in th.json (nav.${item.key})`);
  });
}

function checkList(name, list, errors, warnings) {
  if (!Array.isArray(list)) return void errors.push(`${name}.json must be a list ([ ... ])`);
  if (list.length === 0) return void warnings.push(`${name}: no entries yet`);
  const ids = new Set();
  const missing = new Map(); // field → { entries: Set, th: n, en: n }
  let drafts = 0;
  list.forEach((item, i) => {
    if (!isPlainObject(item)) return void errors.push(`${name}[${i}]: must be an object ({ ... })`);
    const hasId = typeof item.id === 'string' && item.id !== '';
    const where = hasId ? `${name}[${i}] (id "${item.id}")` : `${name}[${i}]`;
    if (!hasId) errors.push(`${where}: id is missing (every entry needs a unique id)`);
    else if (ids.has(item.id)) errors.push(`${name}: duplicate id "${item.id}"`);
    else ids.add(item.id);

    if (!isApproval(item.approved)) errors.push(`${where}: approved must be {"th": true or false, "en": true or false}`);
    if ('placeholder' in item && typeof item.placeholder !== 'boolean') errors.push(`${where}: placeholder must be true or false`);

    const dates = {};
    for (const field of ['start', 'end', 'date']) {
      const v = item[field];
      if (v === null || v === undefined || (name === 'reviews' && field === 'date')) continue;   // a review has a month (checkReviews)
      if (isIsoDate(v)) dates[field] = v;
      else errors.push(`${where}: ${field} ${JSON.stringify(v)} must be a date in YYYY-MM-DD form`);
    }
    if (dates.start && dates.end && dates.end < dates.start) errors.push(`${where}: end ${dates.end} is before start ${dates.start}`);

    if (name === 'dentists' && item.licence_no !== null && item.licence_no !== undefined) {
      if (typeof item.licence_no !== 'string' || !/^ท\.\d+$/.test(item.licence_no)) {
        errors.push(`${where}: licence_no ${JSON.stringify(item.licence_no)} must look like ท.12345 (or null)`);
      }
    }
    if (name === 'faq') {
      for (const field of ['question', 'answer']) {
        if (!isPlainObject(item[field])) errors.push(`${where}: ${field} is missing (needs {"th": ..., "en": ...})`);
      }
    }
    if (item.en_draft === true) drafts++;

    for (const lang of ['th', 'en']) {
      pickLang(item, lang, (_m, path) => {
        const field = path.replace(/\[\d+\]/g, '[]');
        if (!missing.has(field)) missing.set(field, { entries: new Set(), th: 0, en: 0 });
        const m = missing.get(field);
        m.entries.add(i);
        m[lang]++;
      });
    }
  });
  for (const [field, m] of missing) {
    const n = m.entries.size;
    let langs;
    if (m.th === n && m.en === n) langs = 'Thai and English';
    else if (m.th === 0) langs = 'English';
    else if (m.en === 0) langs = 'Thai';
    else langs = `Thai: ${m.th}, English: ${m.en}`;
    warnings.push(`${name}: ${n} ${n === 1 ? 'entry has' : 'entries have'} no ${field} yet (${langs})`);
  }
  if (drafts > 0) warnings.push(`${name}: ${drafts} English ${drafts === 1 ? 'text is a draft' : 'texts are drafts'} (en_draft: true)`);
}

// Thai characters as they take room on a line: combining vowels and tone marks above/below a consonant
// (U+0E31, U+0E34–U+0E3A, U+0E47–U+0E4E) do not count.
const THAI_MARKS = /[ัิ-ฺ็-๎]/gu;
export const visibleLength = (s) => [...s.replace(THAI_MARKS, '')].length;
const SHORT_LIMIT = 20;

// Task 3b: the texts of a service page. Each is null (its section is left out) or {"th": ..., "en": ...}; a language
// side is null, a text, or (SERVICE_LISTS) a list of non-empty texts.
export const SERVICE_TEXTS = ['subtitle', 'feel', 'hygiene', 'price', 'duration', 'visits'];
export const SERVICE_LISTS = ['suits', 'steps', 'aftercare', 'packages'];

function checkServiceTexts(item, where, errors) {
  const filled = (v) => typeof v === 'string' && v.trim() !== '';
  const check = (field, sideOk, want) => {
    const v = item[field];
    if (v === null || v === undefined) return;
    const ok = isPlainObject(v) && Object.entries(v).every(([lang, side]) => (lang === 'th' || lang === 'en') && (side === null || side === '' || sideOk(side)));
    if (!ok) errors.push(`${where}: ${field} must be null or ${want}`);
  };
  for (const f of SERVICE_TEXTS) check(f, filled, '{"th": "text", "en": "text" or null}');
  for (const f of SERVICE_LISTS) check(f, (side) => Array.isArray(side) && side.every(filled), '{"th": ["text", ...], "en": ["text", ...] or null}, a list of non-empty texts');
  if ('elastics' in item && typeof item.elastics !== 'boolean') errors.push(`${where}: elastics must be true or false`);   // P2-A10: the buttons for the colour of the elastics on the braces page
  if ('meaning_verified' in item && typeof item.meaning_verified !== 'boolean') errors.push(`${where}: meaning_verified must be true or false`);
}

// Task 3a: services carry featured (home order 1–7 or null, unique), short ({th, en}, the circle label; optional)
// and icon (a file templates/partials/icons/<icon>.svg). opts.icons (a Set of keys) is passed by the build; without it
// the icon files are not checked.
function checkServices(list, errors, warnings, icons) {
  if (!Array.isArray(list)) return;
  const byFeatured = new Map();
  list.forEach((item, i) => {
    if (!isPlainObject(item)) return;
    const where = typeof item.id === 'string' && item.id ? `services[${i}] (id "${item.id}")` : `services[${i}]`;
    const f = item.featured;
    if (f !== null && f !== undefined) {
      if (!Number.isInteger(f) || f < 1 || f > 7) errors.push(`${where}: featured ${JSON.stringify(f)} must be a whole number from 1 to 7 (its place on the home page), or null`);
      else (byFeatured.get(f) ?? byFeatured.set(f, []).get(f)).push(item.id);
    }
    if ('short' in item && item.short !== null && !(isPlainObject(item.short) && Object.keys(item.short).every((k) => k === 'th' || k === 'en'))) {
      errors.push(`${where}: short must be {"th": ..., "en": ...} (the circle label) or left out`);
    }
    if (icons) {
      if (typeof item.icon !== 'string' || item.icon === '') errors.push(`${where}: icon is missing (a file name in templates/partials/icons/, without .svg)`);
      else if (!icons.has(item.icon)) errors.push(`${where}: icon "${item.icon}" has no file templates/partials/icons/${item.icon}.svg`);
    }
    checkServiceTexts(item, where, errors);
    const th = isPlainObject(item.name) ? item.name.th : null;
    const hasShort = isPlainObject(item.short) && typeof item.short.th === 'string' && item.short.th !== '';
    if (typeof th === 'string' && visibleLength(th) > SHORT_LIMIT && !hasShort) {
      warnings.push(`${where}: the Thai name "${th}" is longer than ${SHORT_LIMIT} characters and has no short name for its circle label (add "short")`);
    }
  });
  for (const [f, ids] of byFeatured) {
    if (ids.length > 1) errors.push(`services: featured ${f} is used by ${ids.map((id) => `"${id}"`).join(' and ')}; each featured number may be used once`);
  }
}

// Task 4a: name {th, en}; qualification null or {th, en}; photo null or the base name of its files
// (content-private/dentists/<photo>-320.webp and -640.webp), so never a path.
function checkDentists(list, errors) {
  if (!Array.isArray(list)) return;
  const isText = (v) => isPlainObject(v) && Object.entries(v).every(([k, side]) => (k === 'th' || k === 'en') && (side === null || typeof side === 'string'));
  list.forEach((item, i) => {
    if (!isPlainObject(item)) return;
    const where = `dentists[${i}]`;
    if (!isText(item.name)) errors.push(`${where}: name must be {"th": "text" or null, "en": "text" or null}`);
    if (item.qualification !== null && item.qualification !== undefined && !isText(item.qualification)) errors.push(`${where}: qualification must be null or {"th": "text", "en": "text" or null}`);
    if (item.photo !== null && item.photo !== undefined && !(typeof item.photo === 'string' && /^[\w-]+$/.test(item.photo))) {
      errors.push(`${where}: photo must be null or a base name of letters, digits, "-" and "_" (no folder, no size, no .webp)`);
    }
    // P2-A2: the qualification as it stands on the paper strips of the stage: a list of 1 to 3, together the same words in the same
    // order ("|" = a place where a line may break; brackets and "+" between two strips may go).
    if (item.qualification_parts !== null && item.qualification_parts !== undefined) {
      const words = (t) => t.replace(/[\s|()+]+/g, '');
      if (!Array.isArray(item.qualification_parts) || item.qualification_parts.length < 1 || item.qualification_parts.length > 3 || item.qualification_parts.some((t) => typeof t !== 'string' || t.trim() === '')) errors.push(`${where}: qualification_parts must be null or a list of 1 to 3 texts`);
      else if (words(item.qualification_parts.join('')) !== words(item.qualification?.th ?? '')) errors.push(`${where}: qualification_parts must hold every word of qualification.th, in the same order`);
    }
  });
}

// Task 5: the texts of a promotion. Each is null (its line is left out) or {"th": ..., "en": ...}; terms: lists of texts.
export const PROMO_TEXTS = ['price', 'condition', 'includes', 'excludes', 'not_with'];
export const PROMO_LISTS = ['terms'];

// An approved promotion needs an end date and a condition (MASTER §14.3.2 C, §15.2.2). Its price is a text, or null, which
// shows "สอบถามราคา"; a price object without text is a slip, so it is an error. approval_ref may stay null (Pao, Task 5):
// the build report lists it.
function checkPromotions(list, services, errors, warnings) {
  if (!Array.isArray(list)) return;
  const filled = (v) => typeof v === 'string' && v.trim() !== '';
  const isText = (v, sideOk) => isPlainObject(v) && Object.entries(v).every(([lang, side]) => (lang === 'th' || lang === 'en') && (side === null || side === '' || sideOk(side)));
  const serviceIds = new Set(Array.isArray(services) ? services.map((s) => s?.id) : []);
  list.forEach((item, i) => {
    if (!isPlainObject(item)) return;
    const where = typeof item.id === 'string' && item.id ? `promotions[${i}] (id "${item.id}")` : `promotions[${i}]`;
    const set = (f) => item[f] !== null && item[f] !== undefined;
    if (typeof item.id === 'string' && !/^[\w-]*$/.test(item.id)) errors.push(`${where}: id may hold only letters, digits, "-" and "_" (it is the link to the promotion)`);
    if (!isText(item.title, filled) || !filled(item.title.th)) errors.push(`${where}: title must be {"th": "text", "en": "text" or null}`);
    for (const f of PROMO_TEXTS) if (set(f) && !isText(item[f], filled)) errors.push(`${where}: ${f} must be null or {"th": "text", "en": "text" or null}`);
    for (const f of PROMO_LISTS) {
      if (set(f) && !isText(item[f], (side) => Array.isArray(side) && side.every(filled))) errors.push(`${where}: ${f} must be null or {"th": ["text", ...], "en": ["text", ...] or null}`);
    }
    if (set('service') && !serviceIds.has(item.service)) errors.push(`${where}: service ${JSON.stringify(item.service)} is not an id in services.json (or null)`);
    if (set('image') && !(typeof item.image === 'string' && /^[\w-]+$/.test(item.image))) {
      errors.push(`${where}: image must be null or a base name in assets/img (no folder, no size, no .webp)`);
    }
    if (set('featured') && typeof item.featured !== 'boolean') errors.push(`${where}: featured must be true or false`);
    if (set('approval_ref') && !filled(item.approval_ref)) errors.push(`${where}: approval_ref must be null or a text`);
    for (const lang of ['th', 'en']) {
      if (item.approved?.[lang] !== true) continue;
      const missing = (what) => errors.push(`${where}: approved (${lang}) but ${what}`);
      if (!set('end')) missing('end is missing: every promotion needs an end date');
      if (!filled(item.condition?.[lang])) missing('condition is missing');
      if (!set('price')) warnings.push(`${where}: price is null, so the page says "สอบถามราคา"`);
      else if (!filled(item.price?.[lang])) missing('price has no text: write it, or set price to null to show "สอบถามราคา"');
    }
  });
}

// Task 6: real reviews, stored word for word. The clinic wants no reviewer names, so "initial" is one letter and nothing
// else fits. rating null = a Facebook recommendation (no score exists, so none may be shown). date is a month or null.
const REVIEW_SOURCES = ['google', 'facebook'];
function checkReviews(list, services, errors) {
  if (!Array.isArray(list)) return;
  const serviceIds = new Set(Array.isArray(services) ? services.map((s) => s?.id) : []);
  const bySlot = new Map();
  list.forEach((item, i) => {
    if (!isPlainObject(item)) return;
    const where = typeof item.id === 'string' && item.id ? `reviews[${i}] (id "${item.id}")` : `reviews[${i}]`;
    const fail = (what) => errors.push(`${where}: ${what}`);
    const show = (f) => `${f} ${JSON.stringify(item[f])}`;
    const set = (f) => item[f] !== null && item[f] !== undefined;
    if (typeof item.id === 'string' && !/^[\w-]*$/.test(item.id)) fail('id may hold only letters, digits, "-" and "_" (it is the link to the review)');
    if (typeof item.text !== 'string' || item.text.trim() === '') fail('text is missing (the review, word for word)');
    if (!REVIEW_SOURCES.includes(item.source)) fail(`source must be ${REVIEW_SOURCES.map((s) => `"${s}"`).join(' or ')}`);
    if (typeof item.initial !== 'string' || !/^\p{L}$/u.test(item.initial)) fail('initial must be one letter (never a name)');
    if (item.rating === null) {
      if (item.source !== 'facebook' || item.recommends !== true) fail('rating null is only for a Facebook recommendation ("source": "facebook", "recommends": true)');
    } else if (!Number.isInteger(item.rating) || item.rating < 1 || item.rating > 5) fail('rating must be a whole number from 1 to 5, or null');
    if (set('date') && !(typeof item.date === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(item.date))) fail(`${show('date')} must be a month in YYYY-MM form, or null`);
    if (set('service') && !serviceIds.has(item.service)) fail(`${show('service')} is not an id in services.json (or null)`);
    if (item.lang !== 'th' && item.lang !== 'en') fail('lang must be "th" or "en" (the language of the text)');
    if (set('home')) {
      if (![1, 2, 3].includes(item.home)) fail(`${show('home')} must be 1, 2 or 3 (its place on the home page), or null`);
      else (bySlot.get(item.home) ?? bySlot.set(item.home, []).get(item.home)).push(item.id);
    }
  });
  for (const [slot, ids] of bySlot) {
    if (ids.length > 1) errors.push(`reviews: home ${slot} is used by ${ids.map((id) => `"${id}"`).join(' and ')}; each place may be used once`);
  }
}

// Task 7: articles and questions. th is required (the site's articles and FAQ are Thai), en may be null.
const filledText = (v) => typeof v === 'string' && v.trim() !== '';
const isThaiFirst = (v, sideOk) => isPlainObject(v) && Object.keys(v).every((k) => k === 'th' || k === 'en') && sideOk(v.th) && (v.en === null || v.en === undefined || sideOk(v.en));
const isTexts = (v) => Array.isArray(v) && v.length > 0 && v.every(filledText);
const WANT_TEXT = '{"th": "text", "en": "text" or null}';
const WANT_TEXTS = '{"th": ["text", ...], "en": ["text", ...] or null}';
const TITLE_LIMIT = 70;                          // MASTER §15.3: characters, Thai marks included
const idSet = (list) => new Set(Array.isArray(list) ? list.map((x) => x?.id) : []);

// P2-A4: the game of an article ("game", or null). Every text of it is Thai-first like the article's own; the words listed here are the
// ones its script asks for, so that a missing one stops the build and not the game.
const GAME_WORDS = {
  brushing: { text: ['canvas', 'tube', 'paste_label', 'paste_goal', 'paste_live', 'ready', 'clean_label', 'side_live', 'clean', 'in_row', 'other_side', 'pop', 'gentle', 'force', 'best'],
    list: { side_names: 4, side_tips: 4, side_goals: 4, pose_slant: 2, pose_upright: 2, pose_flat: 2 }, steps: 4, ask: true },
  whitening: { text: ['canvas', 'chosen_label', 'unit', 'goal', 'goal_short', 'round_live', 'keys_live', 'whiten', 'whitening', 'right', 'wrong', 'right_goal', 'wrong_goal', 'next', 'result', 'mark', 'same', 'whiter', 'tooth_live', 'natural', 'crown', 'denture', 'marked'],
    list: { round_names: 3, round_tips: 3, hint_crown: 2, hint_denture: 2 }, steps: 3, ask: false },
  toothpaste: { text: ['canvas', 'tube', 'done_label', 'age', 'card_tip', 'goal', 'child_live', 'little', 'little_live', 'right', 'much', 'compare', 'rice', 'pea', 'rice_short', 'rice_rule', 'pea_rule'], list: {}, steps: 4, ask: true },
};
function checkGame(game, fail) {
  const want = GAME_WORDS[game?.kind];
  if (!isPlainObject(game) || !want) return void fail(`game must be null or an object with "kind": ${Object.keys(GAME_WORDS).map((k) => `"${k}"`).join(', ')}`);
  const text = (name, v) => { if (!isThaiFirst(v, filledText)) fail(`game.${name} must be ${WANT_TEXT}`); };
  const list = (name, v, n) => { if (!isThaiFirst(v, isTexts) || (n && v.th.length !== n)) fail(`game.${name} must be ${WANT_TEXTS}${n ? ` with ${n} texts` : ''}`); };
  for (const f of ['title', 'intro', 'tag', 'start', 'shows', 'note']) text(f, game[f]);
  for (const f of ['yes', 'no']) text(`why.${f}`, game.why?.[f]);
  if (want.ask) for (const f of ['question', 'no', 'yes']) text(`ask.${f}`, game.ask?.[f]);
  list('goals', game.goals); list('stars', game.stars, 3); list('steps', game.steps, want.steps);
  for (const w of want.text) text(`words.${w}`, game.words?.[w]);
  for (const [w, n] of Object.entries(want.list)) list(`words.${w}`, game.words?.[w], n);
}

// reviewer is a dentist id, never a name: the build reads the name from the dentists list. An approved article needs its
// reviewer, its review date and at least one source.
function checkArticles(list, services, dentists, errors) {
  if (!Array.isArray(list)) return;
  const serviceIds = idSet(services);
  const dentistIds = idSet(dentists);
  list.forEach((item, i) => {
    if (!isPlainObject(item)) return;
    const where = typeof item.id === 'string' && item.id ? `articles[${i}] (id "${item.id}")` : `articles[${i}]`;
    const fail = (what) => errors.push(`${where}: ${what}`);
    const set = (f) => item[f] !== null && item[f] !== undefined;
    if (typeof item.id === 'string' && !/^[\w-]*$/.test(item.id)) fail('id may hold only letters, digits, "-" and "_" (it is the address of the article)');
    if (!(typeof item.image === 'string' && /^[\w-]+$/.test(item.image))) fail('image must be a base name in assets/img (no folder, no size, no .webp)');
    for (const f of ['title', 'lead']) if (!isThaiFirst(item[f], filledText)) fail(`${f} must be ${WANT_TEXT}`);
    for (const lang of ['th', 'en']) {
      const n = typeof item.title?.[lang] === 'string' ? [...item.title[lang]].length : 0;
      if (n > TITLE_LIMIT) fail(`title (${lang}) has ${n} characters, the most is ${TITLE_LIMIT}`);
    }
    if (!Array.isArray(item.sections) || item.sections.length === 0) fail('sections must be a list of {"heading": ..., "paragraphs": ..., "list": ...}');
    else {
      item.sections.forEach((s, n) => {
        if (!isThaiFirst(s?.heading, filledText)) fail(`sections[${n}].heading must be ${WANT_TEXT}`);
        if (!isThaiFirst(s?.paragraphs, isTexts)) fail(`sections[${n}].paragraphs must be ${WANT_TEXTS}`);
        if (s?.list !== null && s?.list !== undefined && !isThaiFirst(s.list, isTexts)) fail(`sections[${n}].list must be null or ${WANT_TEXTS}`);
      });
    }
    if (set('service') && !serviceIds.has(item.service)) fail(`service ${JSON.stringify(item.service)} is not an id in services.json (or null)`);
    if (set('game')) checkGame(item.game, fail);
    if (!Array.isArray(item.sources) || !item.sources.every((s) => filledText(s?.name) && /^https:\/\/\S+$/.test(s?.url ?? ''))) fail('sources must be a list of {"name": "text", "url": "https://..."}');
    if (set('reviewer') && !dentistIds.has(item.reviewer)) fail('reviewer must be the id of a dentist, e.g. "dentist-3" (never a name), or null');
    if (set('reviewed') && !isIsoDate(item.reviewed)) fail(`reviewed ${JSON.stringify(item.reviewed)} must be a date in YYYY-MM-DD form, or null`);
    for (const lang of ['th', 'en']) {
      if (item.approved?.[lang] !== true) continue;
      for (const f of ['reviewer', 'reviewed']) if (!set(f)) fail(`approved (${lang}) but ${f} is missing`);
      if (!item.sources?.length) fail(`approved (${lang}) but sources is empty: at least one is needed`);
    }
  });
}

// Task 8b: faq.json is one object: the categories, who reviewed the answers and when, and the questions. The ids of questions
// and categories are addresses on one page (/faq/#<id>), so they share one set, without the ids the page layout uses.
const HOME_QUESTIONS = 8;
const LAYOUT_IDS = ['main', 'site-nav'];

function checkFaq(faq, services, dentists, errors, warnings) {
  if (faq === undefined) return;                 // reported as a missing file
  if (!isPlainObject(faq)) return void errors.push('faq.json must be an object with "categories", "reviewer", "reviewed" and "questions"');
  const fail = (what) => errors.push(`faq.json: ${what}`);
  const isAddress = (id) => typeof id === 'string' && /^[\w-]+$/.test(id) && !LAYOUT_IDS.includes(id);
  const wantId = `id must be letters, digits, "-" and "_" (it is an address on /faq/) and not ${LAYOUT_IDS.map((id) => `"${id}"`).join(' or ')}`;

  const categoryIds = new Set();
  if (!Array.isArray(faq.categories)) fail('categories must be a list of {"id": ..., "title": ...}');
  else {
    faq.categories.forEach((c, i) => {
      if (!isAddress(c?.id)) fail(`categories[${i}]: ${wantId}`);
      else if (categoryIds.has(c.id)) fail(`categories[${i}]: duplicate id "${c.id}"`);
      else categoryIds.add(c.id);
      if (!isThaiFirst(c?.title, filledText)) fail(`categories[${i}].title must be ${WANT_TEXT}`);
    });
  }
  const set = (f) => faq[f] !== null && faq[f] !== undefined;
  if (set('reviewer') && !idSet(dentists).has(faq.reviewer)) fail('reviewer must be the id of a dentist, e.g. "dentist-3" (never a name), or null');
  if (set('reviewed') && !isIsoDate(faq.reviewed)) fail(`reviewed ${JSON.stringify(faq.reviewed)} must be a date in YYYY-MM-DD form, or null`);

  checkList('faq', faq.questions, errors, warnings);
  if (!Array.isArray(faq.questions)) return;
  const serviceIds = idSet(services);
  const bySlot = new Map();
  faq.questions.forEach((item, i) => {
    if (!isPlainObject(item)) return;
    const hasId = typeof item.id === 'string' && item.id !== '';
    const failItem = (what) => errors.push(`${hasId ? `faq[${i}] (id "${item.id}")` : `faq[${i}]`}: ${what}`);
    if (hasId && !isAddress(item.id)) failItem(wantId);
    if (categoryIds.has(item.id)) failItem('a category has the same id');
    for (const f of ['question', 'answer']) if (isPlainObject(item[f]) && !isThaiFirst(item[f], filledText)) failItem(`${f} must be ${WANT_TEXT}`);
    if (!categoryIds.has(item.category)) failItem(`category ${JSON.stringify(item.category)} is not an id in "categories"`);
    if (item.service !== null && item.service !== undefined && !serviceIds.has(item.service)) failItem(`service ${JSON.stringify(item.service)} is not an id in services.json (or null)`);
    if (item.home !== null && item.home !== undefined) {
      if (!Number.isInteger(item.home) || item.home < 1 || item.home > HOME_QUESTIONS) failItem(`home ${JSON.stringify(item.home)} must be a whole number from 1 to ${HOME_QUESTIONS} (its place on the home page), or null`);
      else (bySlot.get(item.home) ?? bySlot.set(item.home, []).get(item.home)).push(item.id);
    }
    for (const lang of ['th', 'en']) {
      if (item.approved?.[lang] === true) for (const f of ['reviewer', 'reviewed']) if (!set(f)) failItem(`approved (${lang}) but "${f}" of faq.json is missing`);
    }
  });
  for (const [slot, ids] of bySlot) {
    if (ids.length > 1) errors.push(`faq: home ${slot} is used by ${ids.map((id) => `"${id}"`).join(' and ')}; each place may be used once`);
  }
}

// Task 4b: the about page is one object: all its texts and one approval for them. Task 8: the kids corner photo (also on the
// home) has its own approval, kids_photo_approved.
const ABOUT_TEXTS = ['title', 'intro', 'kids_title', 'kids_alt', 'kids_text', 'steps_title', 'steps_note', 'dentists_title', 'dentists_link', 'place_title', 'home_link'];

function checkAbout(about, errors, warnings) {
  if (about === undefined) return;               // reported as a missing file
  if (!isPlainObject(about)) return void errors.push('about.json must be an object ({ ... })');
  if (!isApproval(about.approved)) errors.push('about.json: approved must be {"th": true or false, "en": true or false}');
  if (typeof about.kids_photo_approved !== 'boolean') errors.push('about.json: kids_photo_approved must be true or false (the owner has signed off the kids corner photo)');
  const isText = (v) => isPlainObject(v) && typeof v.th === 'string' && v.th.trim() !== '' && Object.entries(v).every(([k, side]) => k === 'th' || (k === 'en' && (side === null || typeof side === 'string')));
  const want = 'must be {"th": "text", "en": "text" or null}';
  for (const f of ABOUT_TEXTS) if (!isText(about[f])) errors.push(`about.json: ${f} ${want}`);
  if (isText(about.dentists_title) && !about.dentists_title.th.includes('{count}')) {
    errors.push('about.json: dentists_title needs {count} where the number of dentists goes');
  }
  const words = about.keep_together;             // optional: Thai words that must not split over two lines
  if (words !== undefined && !(Array.isArray(words) && words.every((w) => typeof w === 'string' && w !== ''))) {
    errors.push('about.json: keep_together must be a list of words');
  }
  if (!Array.isArray(about.steps) || about.steps.length === 0) return void errors.push('about.json: steps must be a list of {"title": ..., "text": ...}');
  about.steps.forEach((step, i) => {
    for (const f of ['title', 'text']) if (!isPlainObject(step) || !isText(step[f])) errors.push(`about.json: steps[${i}].${f} ${want}`);
  });
  let missing = 0;
  pickLang(about, 'en', () => missing++);
  if (missing) warnings.push(`about: ${missing} texts have no English yet (the page is Thai only)`);
}

// Task 10: the titles of the two homes, a description per page and service for search results, and the alt text of the share
// picture. Pages without one here: an article (its lead), an English service page (its subtitle), 404, the English home (en.json).
const SEO_PAGES = ['home', 'about', 'services', 'dentists', 'promotions', 'reviews', 'articles', 'faq', 'contact', 'privacy'];

function checkSeo(seo, services, errors, warnings) {
  if (seo === undefined) return;                 // reported as a missing file
  const d = seo?.descriptions;
  if (![seo?.titles?.home, d?.th, d?.services_th, d?.en, seo?.share_alt].every(isPlainObject)) {
    return void errors.push('seo.json must hold titles.home, descriptions.th, descriptions.services_th, descriptions.en and share_alt');
  }
  const isText = (v) => typeof v === 'string' && v.trim() !== '';
  for (const lang of ['th', 'en']) {
    if (!isText(seo.titles.home[lang])) errors.push(`seo.json: titles.home.${lang} must be text`);
    if (!isText(seo.share_alt[lang])) errors.push(`seo.json: share_alt.${lang} must be text`);
  }
  for (const id of SEO_PAGES) if (!isText(d.th[id])) errors.push(`seo.json: descriptions.th.${id} must be text`);
  for (const id of ['services', 'contact']) if (!isText(d.en[id])) errors.push(`seo.json: descriptions.en.${id} must be text`);
  // Task 11: the number of services is counted by the build, so that it is never wrong
  for (const lang of ['th', 'en']) if (isText(d[lang].services) && !d[lang].services.includes('{count}')) errors.push(`seo.json: descriptions.${lang}.services needs {count} where the number of services goes`);
  const ids = Array.isArray(services) ? services.map((s) => s?.id) : [];
  for (const [id, text] of Object.entries(d.services_th)) {
    if (!isText(text)) errors.push(`seo.json: descriptions.services_th.${id} must be text`);
    if (!ids.includes(id)) errors.push(`seo.json: descriptions.services_th.${id}: no such service in services.json`);
  }
  for (const id of ids) if (!(id in d.services_th)) warnings.push(`seo.json: no description for the service "${id}" (its page uses its subtitle)`);
  const seen = new Map();
  for (const [group, texts] of Object.entries(d)) for (const [id, text] of Object.entries(texts)) {
    if (seen.has(text)) errors.push(`seo.json: ${seen.get(text)} and ${group}.${id} have the same description`);
    seen.set(text, `${group}.${id}`);
  }
}

// Task 8: the privacy page. The four open fields are null until the clinic gives them; a release needs them all (build.mjs).
export const PRIVACY_FIELDS = ['controller', 'retention', 'recipients', 'effective'];

function checkPrivacy(privacy, errors) {
  if (privacy === undefined) return;             // reported as a missing file
  if (!isPlainObject(privacy)) return void errors.push('privacy.json must be an object ({ ... })');
  const fail = (what) => errors.push(`privacy.json: ${what}`);
  if (!isApproval(privacy.approved)) fail('approved must be {"th": true or false, "en": true or false}');
  for (const f of ['title', 'lead']) if (!isThaiFirst(privacy[f], filledText)) fail(`${f} must be ${WANT_TEXT}`);
  if (!Array.isArray(privacy.sections) || privacy.sections.length === 0) fail('sections must be a list of {"heading": ..., "paragraphs": ..., "list": ...}');
  else {
    privacy.sections.forEach((s, n) => {
      if (!isThaiFirst(s?.heading, filledText)) fail(`sections[${n}].heading must be ${WANT_TEXT}`);
      if (!isThaiFirst(s?.paragraphs, isTexts)) fail(`sections[${n}].paragraphs must be ${WANT_TEXTS}`);
      if (s?.list !== null && s?.list !== undefined && !isThaiFirst(s.list, isTexts)) fail(`sections[${n}].list must be null or ${WANT_TEXTS}`);
    });
  }
  for (const f of PRIVACY_FIELDS) {
    if (privacy[f] === undefined) fail(`${f} is not in the file (write null while the clinic has not given it)`);
    else if (privacy[f] === null) continue;
    else if (f === 'effective' ? !isIsoDate(privacy[f]) : !isThaiFirst(privacy[f], filledText)) fail(`${f} must be ${f === 'effective' ? 'a date in YYYY-MM-DD form' : WANT_TEXT}, or null`);
  }
}

export function validateContent(content, opts = {}) {
  const errors = [];
  const warnings = [];
  for (const name of FILES) {
    if (content[name] === undefined) errors.push(`${name}.json is missing`);
  }
  checkClinic(content.clinic, errors, warnings);
  checkStrings(content, errors, warnings);
  checkNav(content, errors);
  for (const name of LISTS) {
    if (content[name] !== undefined) checkList(name, content[name], errors, warnings);
  }
  checkServices(content.services, errors, warnings, opts.icons);
  checkDentists(content.dentists, errors);
  checkPromotions(content.promotions, content.services, errors, warnings);
  checkReviews(content.reviews, content.services, errors);
  checkArticles(content.articles, content.services, content.dentists, errors);
  checkFaq(content.faq, content.services, content.dentists, errors, warnings);
  checkAbout(content.about, errors, warnings);
  checkPrivacy(content.privacy, errors);
  checkSeo(content.seo, content.services, errors, warnings);
  return { errors, warnings };
}
