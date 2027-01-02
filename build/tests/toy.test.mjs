// P2-A10: the service pages with a toy model (first: /services/crowns/): shapes that are closed and never go through each other; the clinic's texts unchanged;
// a picture only beside the entry it shows; a model only in a language that has its words; only the page's own files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { build } from '../build.mjs';
import { TOYS, toyLower, toyWords } from '../toy-pages.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), TH = 'services/crowns/index.html', EN = `en/${TH}`, RAW = (p) => readFileSync(join(ROOT, p), 'utf8');
const json = (p) => JSON.parse(RAW(p)), real = json('content/services.json').find((s) => s.id === 'crowns'), ui = json('content/th.json');
const once = (fn) => { let v; return () => (v ??= fn()); };
function site({ service = {}, toy } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'dente-toy-')), outDir = join(dir, 'dist'), contentDir = join(dir, 'content');
  cpSync(join(ROOT, 'content'), contentDir, { recursive: true });
  writeFileSync(join(contentDir, 'services.json'), JSON.stringify(json('content/services.json').map((s) => (s.id === 'crowns' ? { ...s, ...service } : s))));
  if (toy !== undefined) writeFileSync(join(contentDir, 'th.json'), JSON.stringify({ ...ui, service: { ...ui.service, toy } }));
  assert.equal(build({ mode: 'preview', outDir, contentDir, now: new Date('2027-01-02T05:00:00Z') }).exitCode, 0);
  return (p) => readFileSync(join(outDir, p), 'utf8');
}
const now = once(() => site());
const lower = (html) => html.slice(html.indexOf('<svg class="paper-defs"'), html.indexOf('</main>')).replace(/<!--[\s\S]*?-->/g, '');
const make = (s) => toyLower({ ...real, suits: null, steps: null, aftercare: null, feel: null, ...s }, { icons: new Map(['floss', 'sweet', 'loose', 'clean'].map((n) => [`aftercare-${n}`, n])), asset: (p) => p, ui: { service: {} }, cost: [] });
const shapes = once(() => { const box = { window: {}, performance, setTimeout }; box.globalThis = box.window; vm.runInNewContext(RAW('assets/js/toy-shapes.js'), box); return box.window.DenteToy; });
const NAMES = ['tooth', 'stump', 'crown', 'broken'], mesh = ((got) => (n) => (got[n] ??= shapes().mesh(n, 0.3)))({});

test('shapes: closed, no triangle turned inside out, every point on the surface', () => {
  for (const n of NAMES) {
    const { position: p, normal: q, index } = mesh(n), f = shapes().field(n), open = new Set();
    let off = 0, turned = 0;
    for (let i = 0; i < p.length; i += 3) off = Math.max(off, Math.abs(f(p[i], p[i + 1], p[i + 2])));
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => [0, 1, 2].map((j) => p[index[i + k] * 3 + j])), u = b.map((v, j) => v - a[j]), w = c.map((v, j) => v - a[j]), k = index[i] * 3;
      if ((u[1] * w[2] - u[2] * w[1]) * q[k] + (u[2] * w[0] - u[0] * w[2]) * q[k + 1] + (u[0] * w[1] - u[1] * w[0]) * q[k + 2] < 0) turned += 1;
      for (const [x, y] of [[0, 1], [1, 2], [2, 0]]) { const back = `${index[i + y]}_${index[i + x]}`; if (!open.delete(back)) open.add(`${index[i + x]}_${index[i + y]}`); }
    }
    assert.deepEqual([open.size, turned, off < 0.02], [0, 0, true], n);
  }
});

test('the crown fits over the prepared tooth with a fine even gap, and goes through nothing at any height on its way', () => {
  const crown = mesh('crown').position, stump = mesh('stump').position, inCrown = shapes().field('crown'), inStump = shapes().field('stump');
  for (const up of [0, 0.02, 0.1, 0.3, 0.6, 1, 1.5, 2, 3, 4, 5, 6, 7.6]) {
    let close = 99;
    for (let i = 0; i < crown.length; i += 3) close = Math.min(close, inStump(crown[i], crown[i + 1] + up, crown[i + 2]));
    for (let i = 0; i < stump.length; i += 3) close = Math.min(close, inCrown(stump[i], stump[i + 1] - up, stump[i + 2]));
    assert.ok(close > 0.1, `${up}: ${close}`);
    if (!up) assert.ok(close < 0.2, `sits close: ${close}`);
  }
});

test('the broken tooth is the same tooth with a piece missing, and knows the face of its break', () => {
  const { position: p, inner } = mesh('broken'), tooth = shapes().field('tooth');
  let most = -9;
  for (let i = 0; i < p.length; i += 3) most = Math.max(most, tooth(p[i], p[i + 1], p[i + 2]));
  assert.ok(most < 0.05, `nothing stands out of the tooth: ${most}`);
  const face = [...inner].filter((v) => v > 0).length / inner.length;
  assert.ok(face > 0.08 && face < 0.4, `part of the surface that is the break: ${face}`);
});

test('every text of the service stands on the page as the clinic wrote it, in both languages', () => {
  for (const [page, lang] of [[TH, 'th'], [EN, 'en']]) {
    const got = lower(now()(page)).replace(/<\/?span[^>]*>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n));
    for (const t of [...real.suits[lang], ...real.steps[lang], real.feel[lang], ...real.aftercare[lang]]) assert.ok(got.includes(`>${t}<`), `${page}: ${t}`);
  }
  assert.doesNotMatch(lower(now()(EN)), /[\u0e00-\u0e7f]/);
});

test('pictures: only beside the entry whose meaning they show, each once, in both languages', () => {
  for (const lang of ['th', 'en']) {
    const got = make({ suits: real.suits[lang], steps: real.steps[lang], aftercare: real.aftercare[lang], feel: real.feel[lang] });
    assert.deepEqual(got.suits.map((s) => s.picture?.src), ['img/crowns-broken.webp', 'img/crowns-prepared.webp'], lang);
    assert.deepEqual(got.steps.map((s) => s.picture?.src), [1, 2, 3].map((n) => `img/crowns-step-${n}.webp`), lang);
    assert.deepEqual(got.aftercare.map((a) => a.icon_html), ['floss', 'sweet', 'loose'], lang);
    assert.equal(got.feel?.src, 'img/crowns-feel.webp', lang);
  }
  assert.deepEqual(make({ steps: ['x', real.steps.th[0], real.steps.th[0]] }).steps.map((s) => s.picture?.src ?? null), [null, 'img/crowns-step-1.webp', null]);
  assert.equal(make({ feel: 'x' }).feel, null);
});

test('the model stands at the top with its words from the content: what a tap does, how to turn it, and that it is no result', () => {
  const html = now()(TH), w = ui.service.toy, says = html.match(/data-says="([^"]+)"/)[1].split('|');
  assert.deepEqual(says, w.crowns);
  assert.ok(html.includes(`<p class="toy__note">${w.note}</p>`)); assert.ok(html.includes(w.turn));
  assert.match(html, new RegExp(`data-say aria-live="polite">${w.crowns[0]}<`));
  assert.match(html, /<button type="button" class="toy__press" data-press aria-labelledby="toy-say"><\/button>/);
  assert.equal(html.match(/<div class="toy /g).length, 1);
});

test('no words, no model: a language without them, or with one missing, keeps the drawing in its circle and asks for no script', () => {
  assert.equal(json('content/en.json').service.toy, undefined);
  for (const html of [now()(EN), site({ toy: { ...ui.service.toy, note: null } })(TH), site({ toy: { ...ui.service.toy, crowns: ['a', '', 'c'] } })(TH)]) {
    assert.doesNotMatch(html, /data-toy|toy\.js|class="toy /); assert.match(html, /class="service-head__visual"/); assert.match(lower(html), /class="spots/);
  }
  assert.equal(toyWords('braces', ui), null);
});

test('a missing text leaves its part out', () => {
  const html = lower(site({ service: { suits: null, steps: null, feel: null, aftercare: null } })(TH));
  assert.doesNotMatch(html, /suits-title|steps-title|feel-title|aftercare-title/); assert.match(html, /cost-title/);
});

test('decoration is silent, ids are unique, every picture is there and small', () => {
  for (const p of [TH, EN]) {
    const whole = now()(p).replace(/<!--[\s\S]*?-->/g, ''), html = lower(now()(p)), ids = [...whole.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    for (const i of html.match(/<img\b[^>]*>/g)) assert.match(i, / alt="" loading="lazy"/);
    for (const s of html.match(/<svg\b[^>]*>/g)) assert.match(s, /aria-hidden="true" focusable="false"/);
    assert.equal(new Set(ids).size, ids.length, p);
  }
  for (const [id, t] of Object.entries(TOYS)) {
    for (const f of [...t.suits, ...t.steps, t.feel].map((d) => d.file)) assert.ok(statSync(join(ROOT, `assets/img/${f}.webp`)).size < 45000, f);
    for (const n of [780, 1360]) assert.ok(statSync(join(ROOT, `assets/img/${id}-model-${n}.webp`)).size < 45000);
    for (const n of t.later) assert.ok(existsSync(join(ROOT, `assets/js/${n}.js`)), n);
    assert.match(RAW('assets/js/toy.js'), new RegExp(`\\b${id}: '${t.later.at(-1)}\\.js'`), `${id}: named in PAGES of toy.js`);
  }
});

test('only on its own pages; classic scripts, no outside address; movement only when the visitor allows it', () => {
  for (const p of ['index.html', 'services/braces/index.html', 'services/whitening/index.html']) assert.doesNotMatch(now()(p), /data-toy|toy__|toy\.js|crowns-(?:model|step|broken)/, p);
  for (const n of ['toy', ...TOYS.crowns.later]) { const js = RAW(`assets/js/${n}.js`); new vm.Script(js); assert.doesNotMatch(js, /https?:|\bimport\b|\bfetch\b|innerHTML/, n); }
  const css = RAW('assets/css/toy.css');
  assert.doesNotMatch(css.split('@media (prefers-reduced-motion: no-preference)')[0], /\btransition\s*:|\banimation\s*:/); assert.doesNotMatch(css, /transition:\s*all|#[0-9a-f]{3,8}\b/i);
});
