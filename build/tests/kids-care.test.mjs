// P2-A8: the page of the children's dentistry: its texts are the clinic's, unchanged; a missing one leaves its part out; two to five entries
// each get a child; the pictures and scripts are there; motion only when the visitor allows it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { untrueClaims } from './site-claims.mjs';
import { childrenFor, kidsCare, POSES, whole, wholeHtml } from '../kids-care.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), TH = 'services/pediatric-dentistry/index.html', EN = `en/${TH}`;
const file = (p) => readFileSync(join(ROOT, p), 'utf8'), json = (p) => JSON.parse(file(p));
const once = (fn) => { let v; return () => (v ??= fn()); };
const site = once(() => { const outDir = join(mkdtempSync(join(tmpdir(), 'dente-care-')), 'dist'); build({ mode: 'preview', outDir, now: new Date('2026-12-31T05:00:00Z') }); return { outDir, read: (p) => readFileSync(join(outDir, p), 'utf8') }; });
const text = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<\/?(?:span|b|wbr)\b[^>]*>/g, '').replace(/<[^>]+>/g, '\n').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)).replace(/&amp;/g, '&').replace(/&#x27;|&quot;/g, "'");
const flat = (s) => s.replace(/[\s\u00a0\u2060\u200b]+/g, ' ');
const service = once(() => { const s = json('content/services.json'), l = Array.isArray(s) ? s : Object.values(s).find(Array.isArray); return l.find((x) => x.id === 'pediatric-dentistry'); });
const ui = (extra = {}) => ({ service: { cost_ask: 'ask', kid_next: 'next', kid_press: 'press', ...extra } });
const make = (s, u = ui()) => kidsCare(s, { icons: new Map(), asset: (p) => p, ui: u, thai: ui({ kid_next: 'thai next' }), cost: [] });

test('every text of the service stands on the page as the clinic wrote it, in both languages', () => {
  const s = service();
  for (const [page, lang] of [[TH, 'th'], [EN, 'en']]) {
    const got = flat(text(site().read(page))), take = (v) => (v == null ? [] : Array.isArray(v) ? v.flatMap(take) : typeof v === 'object' ? take(v[lang]) : [v]);
    const words = ['subtitle', 'suits', 'steps', 'feel', 'hygiene', 'aftercare'].flatMap((f) => take(s[f]));
    assert.ok(words.length >= 5, `${page}: ${words.length} texts found`);
    for (const w of words.filter((x) => lang === 'th' || !/[\u0e00-\u0e7f]/.test(x))) assert.ok(got.includes(flat(w)), `${page}: ${w}`);
  }
});

test('whole: only the line breaks change, never a letter, and a text cannot bring markup', () => {
  const t = 'บอกทันตแพทย์ได้ถ้าลูกเคยกลัวหมอฟันมาก่อน';
  assert.equal(whole(t).replace(/<\/?span[^>]*>/g, ''), t);
  assert.equal(whole('<b>"a" & b</b>'), '&#60;b&#62;&#34;a&#34; &#38; b&#60;/b&#62;');
  assert.equal(whole(null), null);
});

test('whole phrases: the label reads "เด็กที่มาหา / หมอฟันครั้งแรก"; the questions keep "เมื่อไหร่" and "เท่าไหร่"; markup stays as it is', () => {
  const span = (t) => `<span class="nobreak">${t}</span>`, html = site().read(TH);
  assert.equal(whole('เด็กที่มาหาหมอฟันครั้งแรก'), span('เด็กที่มาหา') + span('หมอฟันครั้งแรก'));
  assert.ok(html.includes(span('เมื่ออายุเท่าไหร่?')) && html.includes(span('ได้เมื่อไหร่?')));
  assert.equal(wholeHtml(`<a title="หมอฟัน">x</a>${span('ฟันผุ')} หมอฟัน`), `<a title="หมอฟัน">x</a>${span('ฟันผุ')} ${span('หมอฟัน')}`);
  // on this page only: the same question on /faq/ stands as before
  assert.ok(!site().read('faq/index.html').includes(span('ได้เมื่อไหร่?')));
});

test('English: the label and the name of the button are English, no Thai stands in and no hand sign', () => {
  const html = site().read(EN);
  assert.match(html, /data-say>Tap me!<\/span>/);
  assert.match(html, /class="kid__press" aria-label="Change pose" data-press/);
});

test('children: two to five entries, each its own; the aching one beside the pain, the one who brushes beside the parents', () => {
  for (let n = 2; n <= 5; n += 1) assert.equal(new Set(childrenFor(Array(n).fill('x'))).size, n);
  assert.equal(childrenFor(['x', 'ปวดฟัน'])[1], 'kids-care-dungarees');
  assert.equal(childrenFor(['x', 'y', 'Parents who want to know'])[2], 'kids-care-bow');
  assert.equal(childrenFor(Array(7).fill('x')).filter(Boolean).length, 7);
});

test('a missing text leaves its part out; without a price there is the neutral line, never a number', () => {
  const empty = make({});
  assert.deepEqual([empty.suits_n, empty.steps_n, empty.feel_html, empty.hygiene_html, empty.aftercare, empty.cost], [0, 0, null, null, [], ['ask']]);
  const html = site().read(TH), s = service();
  for (const [f, id] of [['suits', 'suits-title'], ['steps', 'steps-title'], ['feel', 'feel-title'], ['hygiene', 'hygiene-title'], ['aftercare', 'aftercare-title']]) assert.equal(html.includes(`id="${id}"`), Boolean(s[f]?.th ?? s[f]), f);
});

test('the button has a name; while the English one is missing it is the Thai one, marked as Thai', () => {
  assert.deepEqual([make({}).next, make({}).next_lang], ['next', '']);
  const en = make({}, ui({ kid_next: null }));
  assert.deepEqual([en.next, en.next_lang], ['thai next', ' lang="th"']);
  for (const p of [TH, EN]) assert.match(site().read(p), /<button type="button" class="kid__press" aria-label="[^"]+"/);
});

test('pictures: one for every pose and every child, all of them files of the site', () => {
  const html = site().read(TH), list = /data-stills="([^"]+)"/.exec(html)[1].split(' ');
  assert.equal(list.length, POSES.length);
  for (const p of [TH, EN]) for (const [, u] of site().read(p).matchAll(/([^\s",]+\/kids-care-[\w-]+\.webp)/g)) assert.ok(existsSync(join(site().outDir, posix.join(posix.dirname(p), u))), u);
});

test('scripts: motion is asked for first, nothing comes from another place, the engine is not on the page', () => {
  const js = file('assets/js/pediatric-dentistry.js'), css = file('assets/css/pediatric-dentistry.css');
  assert.match(js, /prefers-reduced-motion/);
  assert.match(js, /IntersectionObserver/);
  for (const t of [js, file('assets/js/kids-friend.js'), css]) assert.doesNotMatch(t, /https?:\/\/(?!www\.w3\.org)|\bfetch\(|XMLHttpRequest/);
  assert.doesNotMatch(site().read(TH), /<script[^>]*(?:three\.min|kids-friend)/);
  assert.doesNotMatch(site().read(TH), /three\.min|(?:toon|kids-\w+)\.js/);
});

test('claims: the picture the script puts in may only be one of the site; anything else is reported', () => {
  const js = file('assets/js/pediatric-dentistry.js'), path = 'assets/js/pediatric-dentistry.js';
  assert.deepEqual(untrueClaims([{ path, text: js }]), []);
  assert.notDeepEqual(untrueClaims([{ path, text: js.replace('stills[shown];', 'stills[shown]; button.src = 1;') }]), []);
  assert.notDeepEqual(untrueClaims([{ path: 'x/index.html', text: '<div data-stills="a.webp https://example.org/b.webp">' }]), []);
});
