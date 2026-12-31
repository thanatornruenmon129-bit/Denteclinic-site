import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent, validateContent } from '../content.mjs';
import { filterForMode } from '../filter.mjs';

const SEED_DIR = fileURLToPath(new URL('../../content/', import.meta.url));

// A copy of the seed in a temp folder, so a test can break one file safely.
function seedCopy() {
  const dir = mkdtempSync(join(tmpdir(), 'dente-content-'));
  for (const name of readdirSync(SEED_DIR)) copyFileSync(join(SEED_DIR, name), join(dir, name));
  return dir;
}

// The about page (Task 4b): every text of content/about.json, filled in for both languages.
function aboutBase() {
  const t = { th: 'ก', en: 'A' };
  return {
    approved: { th: false, en: false }, kids_photo_approved: false, title: t, intro: t, kids_title: t, kids_alt: t, kids_text: t, steps_title: t,
    steps: [{ title: t, text: t }], steps_note: t, dentists_title: { th: '{count}', en: '{count}' }, dentists_link: t, place_title: t, home_link: t,
  };
}

// The smallest valid content; each validate test breaks exactly one thing.
function base() {
  return {
    clinic: {
      name: { th: 'ก', en: 'A' }, en_pages: ['home'], show_operator: false,
      confirmed: { hero_note: false, chip_sterilise: false, sso_no_upfront: false, first_visit: false }, interior_photo_approved: false,   // Task 11
      line_icon_official: false, hero_photo: { image: 'x', shape: 'cutout', alt: { th: 'ก', en: 'A' }, approved: false },
    },
    nav: [{ key: 'home', page: 'home', anchor: null }],
    services: [{ id: 's1', name: { th: 'ก', en: 'A' }, approved: { th: false, en: false } }],
    dentists: [{ id: 'd1', name: { th: 'ก', en: 'A' }, licence_no: null, approved: { th: false, en: false } }],
    promotions: [{ id: 'p1', title: { th: 'ก', en: 'A' }, start: '2026-11-01', end: '2026-11-30', approved: { th: false, en: false } }],
    reviews: [],
    articles: [],
    faq: {
      categories: [{ id: 'c1', title: { th: 'ก', en: 'A' } }], reviewer: null, reviewed: null,
      questions: [{ id: 'q1', category: 'c1', service: null, home: null, source: 'client', question: { th: 'ก', en: 'A' }, answer: { th: 'ข', en: 'B' }, approved: { th: false, en: false } }],
    },
    about: aboutBase(),
    seo: {                                       // Task 10
      titles: { home: { th: 'ก', en: 'A' } }, share_alt: { th: 'ก', en: 'A' },
      descriptions: { th: Object.fromEntries(['home', 'about', 'services', 'dentists', 'promotions', 'reviews', 'articles', 'faq', 'contact', 'privacy'].map((k) => [k, `ก ${k} {count}`])), services_th: { s1: 'ก s1' }, en: { services: '{count} A', contact: 'B' } },
    },
    privacy: {
      approved: { th: false, en: false }, title: { th: 'ก', en: 'A' }, lead: { th: 'ก', en: 'A' },
      sections: [{ heading: { th: 'ก', en: 'A' }, paragraphs: { th: ['ข'], en: ['B'] }, list: null }],
      controller: null, retention: null, recipients: null, effective: null,
    },
    th: { _approved: true, nav: { home: 'หน้าแรก' } },
    en: { _approved: false, nav: { home: 'Home' } },
  };
}

const has = (list, ...parts) => list.some((m) => parts.every((p) => m.includes(p)));

// ---------- loader ----------

test('loadContent strips a UTF-8 BOM and accepts CRLF line endings', () => {
  const dir = seedCopy();
  try {
    const clinic = JSON.parse(readFileSync(join(SEED_DIR, 'clinic.json'), 'utf8').replace(/^﻿/, ''));
    writeFileSync(join(dir, 'clinic.json'), '﻿' + JSON.stringify(clinic, null, 2).replace(/\n/g, '\r\n'), 'utf8');
    const { content, errors } = loadContent(dir);
    assert.deepEqual(errors, []);
    assert.equal(content.clinic.phone.display, '091 824 2256');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('loadContent reports a syntax error (trailing comma) with file, line and column', () => {
  const dir = seedCopy();
  try {
    writeFileSync(join(dir, 'faq.json'), '﻿[\r\n  {"id": "a"},\r\n]\r\n', 'utf8');
    const { content, errors } = loadContent(dir);
    assert.equal(errors.length, 1);
    assert.match(errors[0], /^content\/faq\.json: line 3, column 1: \S/);
    assert.equal(content.faq, undefined);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('loadContent reports a missing file by name', () => {
  const dir = seedCopy();
  try {
    rmSync(join(dir, 'reviews.json'));
    const { errors } = loadContent(dir);
    assert.ok(has(errors, 'content/reviews.json', 'not found'), errors.join('\n'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// ---------- validate ----------

test('validateContent accepts the minimal fixture', () => {
  assert.deepEqual(validateContent(base()).errors, []);
});

test('validateContent: duplicate id is an error', () => {
  const c = base();
  c.services.push({ id: 's1', name: { th: 'ข', en: 'B' }, approved: { th: false, en: false } });
  const { errors } = validateContent(c);
  assert.ok(has(errors, 'services', 'duplicate id', 's1'), errors.join('\n'));
});

test('validateContent: an item without an id is an error', () => {
  const c = base();
  delete c.services[0].id;
  assert.ok(has(validateContent(c).errors, 'services[0]', 'id'));
});

test('validateContent: end before start is an error', () => {
  const c = base();
  c.promotions[0].start = '2026-11-30';
  c.promotions[0].end = '2026-11-01';
  const { errors } = validateContent(c);
  assert.ok(has(errors, 'promotions[0]', 'p1', 'before start'), errors.join('\n'));
});

test('validateContent: a non-ISO or impossible date is an error', () => {
  for (const bad of ['30/11/2026', '2026-11-30T00:00', '2026-02-30']) {
    const c = base();
    c.promotions[0].end = bad;
    const { errors } = validateContent(c);
    assert.ok(has(errors, 'promotions[0]', 'end', 'YYYY-MM-DD'), `${bad}: ${errors.join('\n')}`);
  }
});

test('validateContent: approved missing or not {th,en} booleans is an error', () => {
  const variants = [undefined, true, { th: true }, { th: 'yes', en: false }, { th: true, en: false, de: true }];
  for (const approved of variants) {
    const c = base();
    if (approved === undefined) delete c.services[0].approved;
    else c.services[0].approved = approved;
    const { errors } = validateContent(c);
    assert.ok(has(errors, 'services[0]', 'approved'), `${JSON.stringify(approved)}: ${errors.join('\n')}`);
  }
});

test('validateContent: dentist licence_no must look like ท.12345, but null is allowed', () => {
  const ok = base();
  ok.dentists[0].licence_no = 'ท.10553';
  assert.deepEqual(validateContent(ok).errors, []);
  const nul = base();
  nul.dentists[0].licence_no = null;
  assert.deepEqual(validateContent(nul).errors, []);
  for (const bad of ['10553', 'ท10553', 'ท.', 'ท.10553a']) {
    const c = base();
    c.dentists[0].licence_no = bad;
    assert.ok(has(validateContent(c).errors, 'dentists[0]', 'licence_no'), bad);
  }
});

test('validateContent: faq item missing question, answer or approved is an error', () => {
  for (const field of ['question', 'answer', 'approved']) {
    const c = base();
    delete c.faq.questions[0][field];
    const { errors } = validateContent(c);
    assert.ok(has(errors, 'faq[0]', field), `${field}: ${errors.join('\n')}`);
  }
});

test('validateContent: faq approved not {th,en} booleans is an error', () => {
  const c = base();
  c.faq.questions[0].approved = { th: 1, en: 0 };
  assert.ok(has(validateContent(c).errors, 'faq[0]', 'approved'));
});

test('validateContent: _approved of th.json / en.json must be a boolean', () => {
  const c = base();
  c.en._approved = 'no';
  assert.ok(has(validateContent(c).errors, 'en.json', '_approved'));
});

test('validateContent: a nav key without a Thai label is an error; without an English label a warning', () => {
  const c = base();
  c.nav.push({ key: 'faq', page: 'home', anchor: 'faq' });
  c.en.nav.faq = 'FAQ';
  assert.ok(has(validateContent(c).errors, 'nav', 'faq', 'th.json'));
  const d = base();
  d.nav.push({ key: 'faq', page: 'home', anchor: 'faq' });
  d.th.nav.faq = 'คำถามที่พบบ่อย';
  const r = validateContent(d);
  assert.deepEqual(r.errors, []);
  assert.ok(has(r.warnings, 'en.json', 'nav.faq'));
});

test('validateContent: missing names in a list become ONE summary warning per field', () => {
  const c = base();
  c.dentists = [1, 2, 3].map((n) => ({ id: `d${n}`, name: { th: null, en: null }, licence_no: null, approved: { th: false, en: false } }));
  const { errors, warnings } = validateContent(c);
  assert.deepEqual(errors, []);
  const lines = warnings.filter((w) => w.startsWith('dentists'));
  assert.equal(lines.length, 1, lines.join('\n'));
  assert.ok(has(lines, '3 entries', 'name', 'Thai', 'English'), lines[0]);
});

// ---------- the seed content ----------

const seed = loadContent(SEED_DIR);
const seedCheck = seed.errors.length === 0 ? validateContent(seed.content) : { errors: ['(load failed)'], warnings: [] };

test('seed: loads and validates with zero errors', () => {
  assert.deepEqual(seed.errors, []);
  assert.deepEqual(seedCheck.errors, []);
});

// Task 9: the address has its English now (before: address.en); the short weekday names have none.
test('seed: warnings mention a missing English text and the missing dentist names in ONE line; none for facebook_url', () => {
  const w = seedCheck.warnings;
  assert.ok(has(w, 'clinic.hours[0].short.en', 'missing English'), w.join('\n'));
  assert.ok(!has(w, 'address.en'), w.join('\n'));
  const dentistLines = w.filter((m) => m.startsWith('dentists'));
  assert.equal(dentistLines.length, 1, dentistLines.join('\n'));
  assert.ok(has(dentistLines, '7 entries', 'name', 'Thai', 'English'), dentistLines[0]);
  assert.ok(!has(w, 'facebook_url'), w.join('\n'));
});

test('seed: 7 skeleton dentists, placeholders with no name, licence, qualification or photo', () => {
  const d = seed.content.dentists;
  assert.deepEqual(d.map((x) => x.id), ['dentist-1', 'dentist-2', 'dentist-3', 'dentist-4', 'dentist-5', 'dentist-6', 'dentist-7']);
  for (const x of d) {
    assert.equal(x.placeholder, true);
    assert.deepEqual(x.name, { th: null, en: null });
    assert.equal(x.licence_no, null);
    assert.equal(x.qualification, null);
    assert.equal(x.photo, null);
    assert.deepEqual(x.approved, { th: false, en: false });
  }
});

test('seed: no content file holds a dentist licence number', () => {
  for (const name of readdirSync(SEED_DIR)) {
    assert.doesNotMatch(readFileSync(join(SEED_DIR, name), 'utf8'), /ท\.\s?\d/, name);
  }
});

test('seed: nav mirrors the Phase 0 header, home first, faq between reviews and articles', () => {
  const nav = seed.content.nav;
  assert.deepEqual(nav.map((x) => x.key), ['home', 'promotions', 'about', 'services', 'reviews', 'faq', 'articles', 'contact', 'dentists']);
  // Task 3a (Pao): "services" targets the services page (no anchor); Task 4b: "about" its own page, with the home #why
  // as the fallback while that page is not built; Task 6: "reviews" the same with #reviews; the others are home anchors.
  assert.deepEqual(nav.map((x) => x.anchor), Array(9).fill(null));   // Task 5: "promotions" its own page; Task 7: "articles" too; Task 8: "contact" too; Task 8b: "faq" too, so none is a home anchor
  assert.deepEqual(nav.map((x) => x.page), ['home', 'promotions', 'about', 'services', 'reviews', 'faq', 'articles', 'contact', 'dentists']);
  assert.deepEqual(nav.filter((x) => x.fallback).map((x) => [x.key, x.fallback]), [['about', { page: 'home', anchor: 'why' }], ['reviews', { page: 'home', anchor: 'reviews' }], ['articles', { page: 'home', anchor: 'articles' }], ['contact', { page: 'home', anchor: 'contact' }]]);
  assert.deepEqual(nav.map((x) => seed.content.th.nav[x.key]), [
    'หน้าแรก', 'โปรโมชัน', 'เกี่ยวกับเรา', 'บริการของเรา', 'รีวิวจากผู้ใช้บริการ', 'คำถามที่พบบ่อย', 'บทความ', 'ติดต่อเรา', 'ทันตแพทย์',
  ]);
  // Task 4a (Pao): the dentists page is in the footer menu only, never in the header.
  assert.deepEqual(nav.filter((x) => x.footer_only).map((x) => x.key), ['dentists']);
  // Task 7: eight items do not fit on the one-line header, so the FAQ is in the menu panel and the footer only.
  assert.deepEqual(nav.filter((x) => x.menu_only).map((x) => x.key), ['faq']);
});

test('seed: clinic facts from confirmed-facts.md and the amendments', () => {
  const c = seed.content.clinic;
  assert.equal(c.maps_url, 'https://maps.app.goo.gl/BXjr3trpoaer4Pxg9');
  assert.equal(c.maps_verified, true);   // Pao opened it 2026-12-22 (Task 7)
  assert.equal(c.show_operator, false);
  assert.deepEqual(c.en_pages, ['home', 'services', 'contact']);
  assert.equal(c.address.th, '175/165-166 ถ.ราชนิคม ต.ท่าวัง อ.เมือง นครศรีธรรมราช');
  assert.equal(c.address.en, '175/165-166 Ratchanikhom Road, Tha Wang, Mueang, Nakhon Si Thammarat');   // Task 9 (before: null)
  assert.deepEqual(c.licence, { number: '80103008462', verified: false });
  assert.equal(c.licensee, 'ทพญ.จิราภรณ์ พัฒนธรรมรัตน์');
  assert.equal(c.operator, null);
  assert.equal(c.landmark, null);
  assert.equal(c.phone.tel, 'tel:+66918242256');
  assert.equal(c.facebook_url, 'https://www.facebook.com/denteclinic.khon');
  assert.equal(seed.content.th._approved, true);
  assert.equal(seed.content.en._approved, false);
});

// ---------- verified flags (Task 2b, P1-A6) ----------

test('validateContent: verified flags may be true, false or missing; anything else is an error', () => {
  const ok = base();
  Object.assign(ok.clinic, { maps_verified: true, line_verified: false, address_verified: false, licence: { number: '1', verified: true } });
  assert.deepEqual(validateContent(ok).errors, []);
  assert.deepEqual(validateContent(base()).errors, [], 'missing flags are allowed (they count as not verified)');
  for (const [field, set] of [
    ['maps_verified', (c) => { c.maps_verified = 'yes'; }],
    ['line_verified', (c) => { c.line_verified = 1; }],
    ['address_verified', (c) => { c.address_verified = null; }],
    ['licence.verified', (c) => { c.licence = { number: '1', verified: 'false' }; }],
  ]) {
    const c = base();
    set(c.clinic);
    const { errors } = validateContent(c);
    assert.ok(has(errors, `clinic.${field}`, 'true or false'), `${field}: ${errors.join('\n')}`);
  }
});

test('seed: line_verified is true (Pao, 31 Dec); the LINE profile URL is not stored (built from line_id)', () => {
  const c = seed.content.clinic;
  assert.equal(c.line_id, '@dente');
  assert.equal(c.line_verified, true);
  assert.equal(c.address_verified, true);   // the client gave it herself 2026-11-28 (Task 7)
  assert.equal('line_url' in c, false);
  assert.ok(!has(seedCheck.warnings, 'clinic.line_id', 'not verified'), seedCheck.warnings.join('\n'));
});

test('seed: th.json and en.json carry ui.hero.call_or', () => {
  assert.equal(seed.content.th.hero.call_or, 'หรือโทร');
  assert.equal(seed.content.en.hero.call_or, 'or call');
});

// ---------- hours units (Task 2a): hand-written no-break units, checked against the label ----------

function withHours() {
  const c = base();
  c.clinic.hours = [{
    days: { th: 'เสาร์–อาทิตย์ และวันหยุดนักขัตฤกษ์', en: 'Saturday–Sunday and public holidays' },
    short: { th: 'ส.–อา. และวันหยุดนักขัตฤกษ์', en: null },
    units_th: { days: [['เสาร์–อาทิตย์'], ['และ', 'วันหยุด', 'นักขัตฤกษ์']], short: [['ส.–อา.'], ['และ', 'วันหยุด', 'นักขัตฤกษ์']] },
    open: '09:00',
    close: '17:00',
  }];
  return c;
}

test('validateContent: hours units that spell the Thai labels are accepted', () => {
  assert.deepEqual(validateContent(withHours()).errors, []);
});

test('validateContent: hours units that do not spell the Thai label are an error (full and short)', () => {
  const c = withHours();
  c.clinic.hours[0].units_th.days = [['เสาร์–อาทิตย์'], ['และ', 'วันหยุด']];
  assert.ok(has(validateContent(c).errors, 'clinic.hours[0]', 'units_th.days', 'เสาร์–อาทิตย์ และวันหยุด'), validateContent(c).errors.join('\n'));
  const d = withHours();
  d.clinic.hours[0].units_th.short = [['ส.–อา.', 'และ', 'วันหยุด', 'นักขัตฤกษ์']];
  assert.ok(has(validateContent(d).errors, 'clinic.hours[0]', 'units_th.short'), validateContent(d).errors.join('\n'));
});

test('validateContent: hours units missing, empty or not lists of words are an error', () => {
  for (const bad of [undefined, null, { days: [['เสาร์–อาทิตย์']] }, { days: [], short: [] }, { days: [['เสาร์–อาทิตย์', '']], short: [['ส.–อา.']] }, { days: 'เสาร์', short: 'ส.' }]) {
    const c = withHours();
    if (bad === undefined) delete c.clinic.hours[0].units_th;
    else c.clinic.hours[0].units_th = bad;
    assert.ok(has(validateContent(c).errors, 'clinic.hours[0]', 'units_th'), `${JSON.stringify(bad)}: ${validateContent(c).errors.join('\n')}`);
  }
});

test('seed: the hours rows carry the Phase 0 short labels and no-break units', () => {
  const [weekday, weekend] = seed.content.clinic.hours;
  assert.equal(weekday.short.th, 'จ.–ศ.');
  assert.deepEqual(weekday.units_th, { days: [['จันทร์–ศุกร์']], short: [['จ.–ศ.']] });
  assert.equal(weekend.short.th, 'ส.–อา. และวันหยุดนักขัตฤกษ์');
  assert.deepEqual(weekend.units_th, { days: [['เสาร์–อาทิตย์'], ['และ', 'วันหยุด', 'นักขัตฤกษ์']], short: [['ส.–อา.'], ['และ', 'วันหยุด', 'นักขัตฤกษ์']] });
});

test('seed: 11 services in the client order, unapproved, English drafts', () => {
  const s = seed.content.services;
  assert.deepEqual(s.map((x) => x.id), [
    'braces', 'general-dentistry', 'pediatric-dentistry', 'root-canal', 'crowns', 'dentures',
    'dental-implants', 'flexible-dentures', 'night-guard', 'gap-bonding', 'whitening',
  ]);
  assert.deepEqual(s.map((x) => x.name.th), [
    'จัดฟัน', 'ทันตกรรมทั่วไป (ขูดหินปูน อุดฟัน ถอนฟัน)', 'ทันตกรรมสำหรับเด็ก', 'รักษารากฟัน', 'ครอบฟัน', 'ฟันปลอม',
    'รากฟันเทียม', 'ฟันยาง', 'เฝือกนอนกัดฟัน', 'อุดปิดช่องว่าง', 'ฟอกสีฟัน',
  ]);
  for (const x of s) {
    assert.deepEqual(x.approved, { th: false, en: false });
    assert.equal(x.en_draft, true);
    assert.equal(x.summary, null);
  }
});

test('seed: the braces promotion is kept as data and skipped as expired after 2026-11-30', () => {
  const p = seed.content.promotions;
  assert.equal(p.length, 2);   // Task 5: the new year whitening promotion follows it (promotions.test.mjs)
  assert.equal(p[0].id, 'braces-2569-11');
  assert.equal(p[0].end, '2026-11-30');
  assert.deepEqual(p[0].title, { th: 'โปรโมชันจัดฟัน', en: null });
  const { skipped } = filterForMode(p, { mode: 'preview', lang: 'th', today: '2026-12-14' });
  assert.deepEqual(skipped, [{ id: 'braces-2569-11', reason: 'expired' }]);
});

test('seed: no review, article or question is approved yet', () => {   // their texts: reviews, articles and faq.test.mjs
  for (const [name, list, n] of [['reviews', seed.content.reviews, 6], ['articles', seed.content.articles, 3], ['faq', seed.content.faq.questions, 52]]) {
    assert.deepEqual(list.map((x) => x.approved), Array(n).fill({ th: false, en: false }), name);
  }
});

// ---------- Task 3a (P1-A7): services data model (featured, short, icon) ----------

const ICONS = new Set(['general', 'pediatric', 'braces', 'implants', 'whitening', 'root-canal', 'crowns', 'dentures', 'flexible-dentures', 'night-guard', 'gap-bonding']);
const svc = (over) => ({ id: 's1', name: { th: 'ก', en: 'A' }, featured: null, icon: 'braces', approved: { th: false, en: false }, ...over });

test('seed: the 7 featured services in Pao\'s order, a short name only for general dentistry, an icon for every service', () => {
  const s = seed.content.services;
  const featured = s.filter((x) => x.featured !== null).sort((a, b) => a.featured - b.featured).map((x) => x.id);
  assert.deepEqual(featured, ['general-dentistry', 'pediatric-dentistry', 'braces', 'dental-implants', 'whitening', 'dentures', 'root-canal']);
  assert.deepEqual(s.filter((x) => x.short).map((x) => [x.id, x.short.th]), [['general-dentistry', 'ทันตกรรมทั่วไป']]);
  assert.deepEqual(Object.fromEntries(s.map((x) => [x.id, x.icon])), {
    braces: 'braces', 'general-dentistry': 'general', 'pediatric-dentistry': 'pediatric', 'root-canal': 'root-canal',
    crowns: 'crowns', dentures: 'dentures', 'dental-implants': 'implants', 'flexible-dentures': 'flexible-dentures',
    'night-guard': 'night-guard', 'gap-bonding': 'gap-bonding', whitening: 'whitening',
  });
  const r = validateContent(seed.content, { icons: ICONS });
  assert.deepEqual(r.errors, []);
  assert.ok(!has(r.warnings, 'short name'), r.warnings.join('\n'));
});

test('validateContent: featured must be a whole number 1–7 or null', () => {
  for (const bad of [0, 8, 1.5, '1', true]) {
    const c = base();
    c.services = [svc({ featured: bad })];
    assert.ok(has(validateContent(c).errors, 'services[0]', 'featured'), String(bad));
  }
  for (const ok of [1, 7, null]) {
    const c = base();
    c.services = [svc({ featured: ok })];
    assert.deepEqual(validateContent(c).errors, [], String(ok));
  }
});

test('validateContent: two services with the same featured number are an error', () => {
  const c = base();
  c.services = [svc({ id: 'a', featured: 2 }), svc({ id: 'b', featured: 2 })];
  assert.ok(has(validateContent(c).errors, 'featured 2', '"a"', '"b"'), validateContent(c).errors.join('\n'));
});

test('validateContent: an unknown or missing icon key is an error when the icon files are known', () => {
  const c = base();
  c.services = [svc({ icon: 'clear-aligners' }), svc({ id: 's2', icon: undefined })];
  const { errors } = validateContent(c, { icons: ICONS });
  assert.ok(has(errors, 'services[0]', 'icon "clear-aligners"', 'templates/partials/icons/clear-aligners.svg'), errors.join('\n'));
  assert.ok(has(errors, 'services[1]', 'icon is missing'), errors.join('\n'));
});

test('validateContent: short must be {th, en} text when present', () => {
  const c = base();
  c.services = [svc({ short: 'สั้น' })];
  assert.ok(has(validateContent(c).errors, 'services[0]', 'short'));
  c.services = [svc({ short: { th: 'สั้น', en: 'Short' } })];
  assert.deepEqual(validateContent(c).errors, []);
});

test('validateContent: a Thai name longer than 20 characters with no short name gets a warning', () => {
  const c = base();
  const long = 'ทันตกรรมทั่วไป (ขูดหินปูน อุดฟัน ถอนฟัน)';
  c.services = [svc({ name: { th: long, en: 'A' } })];
  assert.ok(has(validateContent(c).warnings, 'services[0]', 'short name', long));
  c.services = [svc({ name: { th: long, en: 'A' }, short: { th: 'ทันตกรรมทั่วไป', en: 'General dentistry' } })];
  assert.ok(!has(validateContent(c).warnings, 'short name'));
  c.services = [svc({ name: { th: 'ทันตกรรมสำหรับเด็ก', en: 'A' } })];   // 18 characters: no warning
  assert.ok(!has(validateContent(c).warnings, 'short name'));
});

test('seed: the MASTER §8.2 disclaimer, Thai verbatim and English draft', () => {
  assert.equal(seed.content.th.disclaimer,
    'ข้อมูลในเว็บไซต์นี้เป็นความรู้ทั่วไป ไม่ใช่การวินิจฉัยหรือการรักษา ผลการรักษาขึ้นอยู่กับแต่ละบุคคล กรุณาปรึกษาทันตแพทย์เพื่อรับการตรวจและคำแนะนำที่เหมาะสม');
  assert.equal(seed.content.en.disclaimer,
    'Information on this website is general and is not a diagnosis or treatment. Results vary by individual. Please consult a dentist for examination and advice.');
});
