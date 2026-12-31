// Task 11 (P1-A19), section B: launch with what is confirmed. Releases of the REAL templates (release-fixtures.mjs): each thing the
// clinic has not confirmed is left out whole, never half; and what still stops a release.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { loadContent, validateContent } from '../content.mjs';
import { deadLinks } from './english-fixtures.mjs';
import { HERO_PHOTO } from './release-fixtures.mjs';
import { wholeSite as fullRelease } from './search-fixtures.mjs';
import { leastRelease } from './launch-fixtures.mjs';
import { privateWithReviewer } from './article-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-28T05:00:00Z');
const json = (p) => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
const TH = json('content/th.json');
const once = (fn) => { let v; return () => (v ??= fn()); };
const out = () => join(mkdtempSync(join(tmpdir(), 'dente-launch-')), 'dist');
const site = (make, more) => {
  const outDir = out();
  const result = make({ outDir, now: NOW, more });
  return { result, outDir, report: result.report.join('\n'), read: (p) => readFileSync(join(outDir, p), 'utf8') };
};
const full = once(() => site(fullRelease));
const least = once(() => site(leastRelease));
const preview = once(() => site((o) => build({ mode: 'preview', outDir: o.outDir, now: NOW, privateDir: privateWithReviewer() })));
const HOMES = ['index.html', 'en/index.html'];
const FLAGS = ['hero_note', 'chip_sterilise', 'sso_no_upfront', 'first_visit'];
const TEXT = { hero_note: TH.home.hero.note, chip_sterilise: TH.home.hero.chip_sterilise, sso_no_upfront: TH.home.hero.sso_text, first_visit: TH.home.first_visit.title };
const MARKERS = /data-ph|sample-badge|\[PH|ตัวอย่าง<\/span>/;

// ---------- the data ----------

test('data: everything new is off, and the hero photo is still the AI picture', () => {
  const c = json('content/clinic.json');
  assert.deepEqual(c.confirmed, Object.fromEntries(FLAGS.map((f) => [f, false])));
  assert.equal(c.interior_photo_approved, false);
  assert.equal(c.line_icon_official, false);
  assert.equal(c.site_url, null);
  assert.equal(c.line_verified, true);   // Pao pressed the booking button on a phone (31 Dec)
  assert.deepEqual([c.hero_photo.image, c.hero_photo.shape, c.hero_photo.approved], ['hero', 'cutout', false]);
  assert.equal(c.hero_photo.alt.th, 'เด็กผู้หญิงยิ้มกว้าง เท้าคางด้วยสองมือ');
  assert.equal('photo_alt' in TH.home.hero, false, 'the alt belongs to the photo, so it changes with it');
});

test('validator: the new fields', () => {
  const errors = (edit) => { const c = loadContent(join(ROOT, 'content')).content; edit(c.clinic); return validateContent(c).errors.join('\n'); };
  assert.equal(errors(() => {}), '');
  assert.match(errors((c) => { c.confirmed.hero_note = 'yes'; }), /clinic\.confirmed\.hero_note must be true or false/);
  assert.match(errors((c) => { delete c.confirmed.first_visit; }), /clinic\.confirmed\.first_visit must be true or false/);
  assert.match(errors((c) => { c.confirmed.hero_notes = true; }), /clinic\.confirmed\.hero_notes/);
  assert.match(errors((c) => { delete c.confirmed; }), /clinic\.confirmed/);
  assert.match(errors((c) => { c.interior_photo_approved = 1; }), /clinic\.interior_photo_approved must be true or false/);
  assert.match(errors((c) => { delete c.line_icon_official; }), /clinic\.line_icon_official must be true or false/);
  assert.match(errors((c) => { c.hero_photo.shape = 'round'; }), /clinic\.hero_photo\.shape must be "cutout" or "photo"/);
  assert.match(errors((c) => { c.hero_photo.image = '../x'; }), /clinic\.hero_photo\.image/);
  assert.match(errors((c) => { c.hero_photo.approved = null; }), /clinic\.hero_photo\.approved must be true or false/);
  assert.match(errors((c) => { c.hero_photo.alt = { th: ' ', en: null }; }), /clinic\.hero_photo\.alt\.th/);
});

// ---------- on / off, in a preview and in a release ----------

test('preview: each unconfirmed part shows, each with its own badge', () => {
  for (const p of HOMES) {
    const html = preview().read(p);
    assert.match(html, /<p class="cta-note" data-ph="sample">[^<]+ <span class="sample-badge"/, p);
    assert.match(html, /<li class="chip" data-ph="sample">[\s\S]*?<span class="sample-badge"/, p);
    assert.match(html, /<span class="sso-card__free" data-ph="sample">[^<]+ <span class="sample-badge"/, p);
    assert.match(html, /<div class="first-visit__body" data-ph="sample">\s*<span class="sample-badge"/, p);
    assert.match(html, /<div class="photo inside__photo" style="--ph-ratio: 4 \/ 3" data-real="photo" data-ph="photo-signoff">\s*<img src="[^"]*why-interior[\s\S]*?<span class="sample-badge photo__badge"/, p);
  }
  assert.match(preview().read('contact/index.html'), /contact-page__photo"[^>]* data-ph="photo-signoff">[\s\S]*?<span class="sample-badge photo__badge"/);
});

test('release, everything confirmed: all of it shows, without a badge or a marker on any page of the real templates', () => {
  const { result, report, read } = full();
  assert.equal(result.exitCode, 0, report);
  for (const p of result.written) assert.doesNotMatch(read(p), MARKERS, p);
  const home = read('index.html');
  for (const f of FLAGS) assert.ok(home.includes(TEXT[f]), f);
  assert.match(home, /why-interior-1024\.webp/);
  assert.match(home, /about-kids-480\.webp/);
  assert.match(read('contact/index.html'), /why-interior-768\.webp/);
  assert.match(home, /hero-fixture-1440\.webp 1440w/);
});

test('release, one part not confirmed: that part is gone, the others stay', () => {
  for (const f of FLAGS) {
    const { result, report, read } = site(fullRelease, (edit) => edit('clinic', (c) => { c.confirmed[f] = false; }));
    assert.equal(result.exitCode, 0, report);
    for (const g of FLAGS) assert.equal(read('index.html').includes(TEXT[g]), g !== f, `${f} off: ${g}`);
    for (const p of HOMES) assert.doesNotMatch(read(p), MARKERS, p);
  }
});

test('release: without its second line the social security badge keeps its title', () => {
  const badge = /<div class="sso-card">[\s\S]*?<\/ul>/.exec(least().read('index.html'))[0];
  assert.ok(badge.includes(TH.home.hero.sso_title));
  assert.doesNotMatch(badge, /sso-card__free/);
});

test('release: a photo that is not signed off is left out with its box, its text stays, and its file is not uploaded', () => {
  const { result, report, read, outDir } = least();
  assert.equal(result.exitCode, 0, report);
  const home = read('index.html');
  assert.doesNotMatch(home, /inside__pic|inside__photo|why-interior|about-kids|class="print"|fact__photo/);
  assert.ok(home.includes(TH.home.facts.kids_title), 'the play corner is a fact; only its photo waits');
  assert.doesNotMatch(read('contact/index.html'), /<div class="photo|why-interior/);
  assert.deepEqual(readdirSync(join(outDir, 'assets/img')).filter((f) => /^(?:why-interior|about-kids|hero-\d|promo-|article-)/.test(f)), []);
});

test('release: only the pictures the site uses are uploaded, and none of them is missing', () => {
  for (const { result, outDir, read } of [full(), least()]) {
    const used = result.written.map(read).join('\n');
    for (const f of readdirSync(join(outDir, 'assets/img'), { withFileTypes: true })) if (f.isFile()) assert.ok(used.includes(f.name), f.name);
    assert.deepEqual(deadLinks(outDir, result.written), []);
  }
  assert.ok(existsSync(join(preview().outDir, 'assets/img/dente-logo-120.png')));
});

// ---------- the hero photo ----------

const heroOf = (html) => /<div class="hero__media">[\s\S]*?<\/section>/.exec(html)[0];

test('hero photo: chosen in the data; a cut-out keeps its paper heart, a rectangular photo has its own class and no heart on it', () => {
  const cut = heroOf(full().read('index.html'));
  assert.match(cut, /<div class="photo" style="--ph-ratio: 4 \/ 3" data-real="photo">/);
  assert.match(cut, /decor-accent--heart-a/);
  assert.ok(cut.includes(`alt="${HERO_PHOTO.alt.th}"`));
  const rect = heroOf(site(fullRelease, (edit) => edit('clinic', (c) => { c.hero_photo.shape = 'photo'; })).read('index.html'));
  assert.match(rect, /<div class="photo photo--rect" style="--ph-ratio: 4 \/ 3" data-real="photo">/);
  assert.doesNotMatch(rect, /decor-accent/);
  assert.match(rect, /fetchpriority="high"/);
});

test('hero photo: a missing file stops the build and is named', () => {
  const { result, report } = site(fullRelease, (edit) => edit('clinic', (c) => { c.hero_photo.image = 'hero-nowhere'; }));
  assert.equal(result.exitCode, 1);
  for (const w of [480, 768, 1024, 1440]) assert.ok(report.includes(`assets/img/hero-nowhere-${w}.webp: file not found`), report);
});

// ---------- what stops a release ----------

test('release stops: the AI hero picture, whatever its flag; a photo that is not signed off; LINE; no service; address; privacy', () => {
  const stops = (more) => {
    const { result, report, outDir } = site(fullRelease, more);
    assert.equal(result.exitCode, 1, report);
    assert.ok(!existsSync(outDir));
    return report;
  };
  const clinic = (change) => (edit) => edit('clinic', change);
  const ai = stops(clinic((c) => { Object.assign(c.hero_photo, { image: 'hero', approved: true }); }));
  assert.match(ai, /Hero photo: FAILED/);
  assert.match(ai, /index\.html: placeholder marker "sample-badge"/, 'the gate sees it on the page too');
  assert.match(stops(clinic((c) => { c.hero_photo.approved = false; })), /Hero photo: FAILED[\s\S]*hero_photo\.approved/);
  assert.match(stops(clinic((c) => { c.line_verified = false; })), /LINE address: FAILED[\s\S]*line_verified/);
  assert.match(stops((edit) => edit('services', (l) => l.map((s) => ({ ...s, approved: { th: false, en: false } })))), /Services: FAILED[\s\S]*services\.json/);
  assert.match(stops(clinic((c) => { c.site_url = null; })), /Site address: FAILED/);
  assert.match(stops((edit) => edit('privacy', (p) => ({ ...p, retention: null }))), /Privacy page: FAILED[\s\S]*retention/);
  for (const name of ['Hero photo', 'LINE address', 'Services', 'Privacy page', 'Site address']) assert.ok(full().report.includes(`${name}: PASSED`), name);
});

// ---------- what a release leaves out, in plain words ----------

test('report: a release lists what it leaves out; everything approved = nothing', () => {
  const list = (report) => /Left out of this release[^\n]*\n((?: {2}- [^\n]*\n)*)/.exec(report)?.[1] ?? assert.fail(report);
  const text = list(least().report);
  for (const part of [/note under the booking button/i, /sterilis/i, /no advance payment/i, /"First visit" section/i, /reception photo/i, /play corner photo/i, /10 of 11 services/i,
    /about page/i, /dentists page/i, /6 of 6 reviews/i, /3 of 3 articles/i, /52 of 52 questions/i, /English pages/i]) assert.match(text, part);
  assert.equal(list(full().report), '  - nothing\n');
  assert.match(preview().report, /A release made now would leave out/);
});

test('the least release: every page that is built, and no link to one that is not', () => {
  const { result, outDir } = least();
  assert.deepEqual([...result.written].sort(), ['404.html', 'contact/index.html', 'index.html', 'privacy/index.html', 'promotions/index.html', 'services/general-dentistry/index.html', 'services/index.html']);
  assert.deepEqual(deadLinks(outDir, result.written), []);
});
