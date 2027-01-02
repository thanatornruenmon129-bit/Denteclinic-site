// P2-A9, P2-A10: the lower part of /services/braces/: the clinic's texts, unchanged; a drawing only beside the entry it shows; one switch for the colours of
// the elastics; a missing text leaves its part out; nothing of it reaches another page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { build } from '../build.mjs';
import { bracesLower, whole } from '../braces-lower.mjs';
import { validateContent, loadContent } from '../content.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), TH = 'services/braces/index.html', EN = `en/${TH}`;
const file = (p) => readFileSync(join(ROOT, p), 'utf8'), json = (p) => JSON.parse(file(p)), real = json('content/services.json').find((s) => s.id === 'braces');
const once = (fn) => { let v; return () => (v ??= fn()); };
function site(over = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'dente-braces-')), outDir = join(dir, 'dist'), contentDir = join(dir, 'content');
  cpSync(join(ROOT, 'content'), contentDir, { recursive: true });
  writeFileSync(join(contentDir, 'services.json'), JSON.stringify(json('content/services.json').map((s) => (s.id === 'braces' ? { ...s, ...over } : s))));
  assert.equal(build({ mode: 'preview', outDir, contentDir, now: new Date('2026-12-31T05:00:00Z') }).exitCode, 0);
  return (p) => readFileSync(join(outDir, p), 'utf8');
}
const now = once(() => site()), off = once(() => site({ elastics: false }));
const lower = (html) => html.slice(html.indexOf('<svg class="paper-defs"'), html.indexOf('</main>')).replace(/<!--[\s\S]*?-->/g, '');
const make = (s, service = {}) => bracesLower({ ...real, suits: null, steps: null, aftercare: null, ...s }, { icons: new Map(['brush', 'sweet', 'wire', 'clean'].map((n) => [`aftercare-${n}`, n])), asset: (p) => p, ui: { service }, cost: [] });

test('every text of the service stands on the page as the clinic wrote it, in both languages', () => {
  for (const [page, lang] of [[TH, 'th'], [EN, 'en']]) {
    const got = lower(now()(page)).replace(/<\/?span[^>]*>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n));
    for (const t of [...real.suits[lang], ...real.steps[lang], real.feel[lang], ...real.aftercare[lang]]) assert.ok(got.includes(`>${t}<`), `${page}: ${t}`);
  }
});

test('whole: only the line breaks change, never a letter, and a text cannot bring markup', () => {
  for (const t of [...real.steps.th, real.feel.th, 'ให้ติดต่อคลินิก']) assert.equal(whole(t).replace(/<\/?span[^>]*>/g, ''), t);
  assert.equal(whole('<b>"a" & b</b>'), '&#60;b&#62;&#34;a&#34; &#38; b&#60;/b&#62;');
  assert.equal(whole(null), null);
});

test('drawings: only beside the entry whose meaning they show, each once, in both languages', () => {
  for (const lang of ['th', 'en']) {
    assert.deepEqual(make({ suits: real.suits[lang] }).suits.map((s) => s.picture.src), ['img/braces-crowded.webp', 'img/braces-bite.webp'], lang);
    assert.deepEqual(make({ aftercare: real.aftercare[lang] }).aftercare.map((a) => a.icon_html), ['brush', 'sweet', 'wire'], lang);
  }
  assert.deepEqual(make({ suits: ['x', real.suits.th[1], real.suits.th[1]] }).suits.map((s) => s.picture?.src ?? null), [null, 'img/braces-bite.webp', null]);
  assert.deepEqual(make({ aftercare: [real.aftercare.th[2], 'x'] }).aftercare.map((a) => a.icon_html), ['wire', '']);
  assert.equal(make({ aftercare: ['x', 'y'] }).aftercare_icons, false);
});

test('the switch: on = five named buttons under the model, the first one pressed, and teeth that can follow; off = the same teeth as pictures, no button, no script', () => {
  const words = json('content/th.json').service.elastics, on = now()(TH), still = off()(TH);
  const buttons = (h) => [...h.matchAll(/<button[^>]*data-colour="(\d)"[^>]*>/g)].map((m) => [m[1], m[0].match(/aria-label="([^"]+)"/)[1], m[0].match(/aria-pressed="(\w+)"/)[1]]);
  assert.deepEqual(buttons(on), ['mix', 'orange', 'yellow', 'green', 'pink'].map((c, n) => [String(n), words[c], String(n === 0)]));
  assert.ok(on.indexOf('data-colour') < on.indexOf('class="paper-defs"'), 'the buttons stand in the header, not below it');
  assert.match(on, new RegExp(`id="elastics-title"[^>]*>${words.title}<`)); assert.match(lower(on), /data-elastics/);
  assert.doesNotMatch(still, /data-colour|data-elastics|elastics-title|สียาง/); assert.doesNotMatch(lower(still), /<button|<script| hidden/);
  const teeth = (h) => [...lower(h).matchAll(/data-elastic="(\d)" data-own src="[^"]*braces-tooth-(\d)\.webp"/g)].map((m) => m[1] + m[2]);
  assert.deepEqual(teeth(still), ['11', '22', '11', '22']); assert.deepEqual(teeth(on), teeth(still));
  for (const li of lower(on).match(/<div class="tooth">[\s\S]*?<\/div>/g)) assert.deepEqual([...li.matchAll(/data-elastic="(\d)"/g)].map((m) => m[1]).sort(), ['1', '2', '3', '4']);
});

test('the press on the teeth of the steps and its label are gone', () => {
  assert.equal(json('content/th.json').service.elastics_press, undefined);
  for (const p of [TH, EN]) assert.doesNotMatch(now()(p), /tooth__press|wire-band__hint|ลองกดเปลี่ยนสียาง/);
});

test('English: the same parts in English, no Thai word and no buttons while their labels have no English text', () => {
  const html = lower(now()(EN));
  assert.equal(json('content/en.json').service.elastics, undefined);
  assert.doesNotMatch(html, /<button|data-elastics|<script|[\u0e00-\u0e7f]/); assert.doesNotMatch(now()(EN), /data-colour/);
  assert.equal(html.match(/class="tooth"/g).length, real.steps.en.length);
});

test('the switch must be true or false', () => {
  const c = loadContent(join(ROOT, 'content')).content, errors = (v) => validateContent({ ...c, services: c.services.map((s) => (s.id === 'braces' ? { ...s, elastics: v } : s)) }).errors.filter((e) => e.includes('elastics'));
  assert.deepEqual([errors(true).length, errors(false).length, errors('yes').length], [0, 0, 1]);
});

test('a missing text leaves its part out; the hygiene box comes with its text', () => {
  const html = lower(site({ suits: null, steps: null, feel: null, aftercare: null, hygiene: { th: 'ข้อความทดสอบ', en: null } })(TH));
  assert.doesNotMatch(html, /suits-title|steps-title|feel-title|aftercare-title|<script/);
  assert.match(html, /hygiene-title/); assert.match(html, /<p>ข้อความทดสอบ<\/p>/); assert.match(html, /cost-title/);
  assert.doesNotMatch(lower(now()(TH)), /hygiene-title/);
});

test('decoration is silent, ids are unique, no realistic model below the header', () => {
  for (const p of [TH, EN]) {
    const html = lower(now()(p)), whole1 = now()(p).replace(/<!--[\s\S]*?-->/g, '');
    for (const i of html.match(/<img\b[^>]*>/g)) assert.match(i, / alt="" loading="lazy"/);
    for (const s of html.match(/<svg\b[^>]*>/g)) assert.match(s, /aria-hidden="true" focusable="false"/);
    const ids = [...whole1.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]); assert.equal(new Set(ids).size, ids.length, p);
    for (const [, u] of html.matchAll(/(?:href|mask|clip-path)="(?:url\()?#([\w-]+)/g)) assert.ok(ids.includes(u), `${p}: #${u}`);
    assert.doesNotMatch(html, /<canvas|braces-still/);
  }
});

test('the styles stand in the page, on this page only', () => {
  for (const p of [TH, EN]) assert.match(now()(p), /<style>(?:(?!<\/style>)[\s\S])*\.paper-sheet(?:(?!<\/style>)[\s\S])*\.wire-teeth(?:(?!<\/style>)[\s\S])*<\/style>/);
  assert.doesNotMatch(now()('services/general-dentistry/index.html'), /<style>|paper-sheet|braces-tooth/);
});

test('the pictures are small; the script is a classic one; movement only when the visitor allows it', () => {
  const size = (f) => statSync(join(ROOT, `assets/img/${f}.webp`)).size;
  for (const f of ['braces-crowded', 'braces-bite', 'braces-pulled', 'braces-tooth-1', 'braces-tooth-2', 'braces-tooth-3', 'braces-tooth-4']) assert.ok(size(f) < 70000, f);
  for (const f of ['braces-wire', 'braces-pulled-wire']) assert.ok(size(f) < 1500, f);
  const js = file('assets/js/braces-lower.js'); new vm.Script(js);
  assert.doesNotMatch(js, /https?:|\bimport\b|\bfetch\b|innerHTML/);
  const css = file('assets/css/braces-lower.css') + file('assets/css/service-paper.css'), outside = css.split('@media (prefers-reduced-motion: no-preference)')[0];
  assert.doesNotMatch(outside, /\btransition\s*:|\banimation\s*:/); assert.doesNotMatch(css, /transition:\s*all|#[0-9a-f]{3,8}\b/i);
});
