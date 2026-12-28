// P2-A1: the teeth of assets/js/teeth.js (braces model, later the brushing game). Measured in millimetres, without a browser.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const js = resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/js');
const box = vm.createContext({});
box.window = box;
for (const f of ['teeth.js', 'teeth-fit.js']) vm.runInContext(readFileSync(join(js, f), 'utf8'), box, { filename: f });
const T = box.DenteTeeth, FIT = box.DenteTeethFit, JAWS = ['upper', 'lower'];
const crown = (jaw, k) => T.CROWNS[T.JAWS[jaw].teeth[k % 7]];
const mesh = Object.fromEntries(Object.entries(T.CROWNS).map(([k, c]) => [k, T.crownMesh(c, 32, 9, 4)]));
const near = (jaw, a, b) => { const at = (k) => (k > 6 ? 6 - k : k + 1), x = at(a), y = at(b); return Math.abs(x - y) <= (Math.sign(x) === Math.sign(y) ? 2 : 3); };
const deepest = (c, m, points) => points.reduce((w, p) => { const l = T.back(m, ...p); return Math.max(w, T.depth(c, ...l)); }, -9);
const cloud = (pos, m, step = 1) => { const out = []; for (let i = 0; i < pos.length; i += 3 * step) out.push(T.move(m, pos[i], pos[i + 1], pos[i + 2])); return out; };
const seats = Object.fromEntries(JAWS.map((j) => [j, T.bracketSeats(j, FIT[j])]));

test('four kinds of teeth in both jaws, no two of the same size', () => {
  assert.equal(new Set(Object.values(T.CROWNS).map((c) => [c.W, c.D, c.H].join())).size, 14);
  for (const m of Object.values(mesh)) assert.ok(m.pos.every(Number.isFinite) && m.nor.every(Number.isFinite));
});

// The slider has 101 places; 0.04 lies between the solved ones (0.1) as well as on them.
for (const jaw of JAWS) {
  test(`${jaw}: no tooth, bracket or wire is inside a tooth, at any place of the slider`, () => {
    const worst = { tooth: [-9], bracket: [-9], wire: [-9] }, plain = T.bracketMesh().pos, wide = T.tubeMesh().pos;
    for (let n = 0; n <= 25; n += 1) {
      const t = n / 25, now = T.poses(jaw, FIT[jaw], t), wire = T.wirePoints(jaw, now, seats[jaw], 9);
      const body = now.map((m, k) => cloud(mesh[crown(jaw, k).name].pos, m)), metal = now.map((m, k) => cloud(k % 7 > 4 ? wide : plain, T.times(m, seats[jaw][k].m), 2));
      now.forEach((m, a) => {
        const c = crown(jaw, a), note = (kind, d, b) => { if (d > worst[kind][0]) worst[kind] = [d, t, c.name, b]; };
        now.forEach((_, b) => { if (a !== b && near(jaw, a, b)) { note('tooth', deepest(c, m, body[b]), b); note('bracket', deepest(c, m, metal[b]), b); } });
        note('wire', deepest(c, m, wire) + T.WIRE, 'wire');
      });
    }
    assert.ok(worst.tooth[0] <= 0.08, `tooth ${worst.tooth}`);
    assert.ok(worst.bracket[0] <= 0.1, `bracket ${worst.bracket}`);
    assert.ok(worst.wire[0] <= 0.1, `wire ${worst.wire}`);
  });
}

test('the wire bends while the teeth are crooked and calms down', () => {
  for (const jaw of JAWS) {
    const bend = [0, 0.5, 1].map((t) => { const p = T.wirePoints(jaw, T.poses(jaw, FIT[jaw], t), seats[jaw], 9); let sum = 0; for (let i = 1; i < p.length - 1; i += 1) { const a = p[i].map((v, k) => v - p[i - 1][k]), b = p[i + 1].map((v, k) => v - p[i][k]); sum += Math.acos(Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / Math.hypot(...a) / Math.hypot(...b))); } return sum * 180 / Math.PI; });
    assert.ok(bend[0] > bend[1] && bend[1] > bend[2] && bend[2] < 260, `${jaw}: ${bend.map((x) => x.toFixed(0))} degrees in all`);
    assert.ok(bend[0] > 1.7 * bend[2], `${jaw}: ${bend.map((x) => x.toFixed(0))}`);
  }
});

test('the gum follows the teeth, its base stays where it is', () => {
  for (const jaw of JAWS) {
    const g = T.gumMesh(jaw, FIT[jaw]), rest = g.pos.slice(), out = T.gumFollow({ ...g, pos: rest }, T.poses(jaw, FIT[jaw], 1), T.poses(jaw, FIT[jaw], 0), g.pos.slice());
    let most = 0, foot = 0;
    for (let i = 0; i < rest.length; i += 3) { const d = Math.hypot(out[i] - rest[i], out[i + 1] - rest[i + 1], out[i + 2] - rest[i + 2]); most = Math.max(most, d); if (rest[i + 1] < T.JAWS[jaw].floor + 0.1) foot = Math.max(foot, d); }
    assert.ok(out.every(Number.isFinite) && most > 1 && most < 8 && foot < 0.2,   // the foot stands 0.9 deep in the plaster
      `${jaw}: moves up to ${most.toFixed(2)}, at the base ${foot.toFixed(2)}`);
  }
});

test('the page: the label and the note stand beside the slider, no number of months, no promise; the picture is there without a script', () => {
  const html = readFileSync(resolve(js, '../../templates/partials/braces-stage.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, ''), text = html.replace(/<[^>]+>/g, ' ');
  assert.match(html, /<label for="braces-range">เลื่อนดูฟันค่อยๆ เรียงตัว<\/label>/);
  assert.match(html, /<p class="braces__note">ภาพจำลอง ไม่ใช่ผลการรักษาจริง<\/p>/);
  assert.doesNotMatch(text, /[0-9๐-๙]|เดือน|ปี|สัปดาห์|รับประกัน/);
  assert.match(html, /<img class="braces__still" loading="lazy"[^>]* alt="[^"]+"/);   // lazy: it must not hold up the stylesheet
});

test('no file loader of the library is used: the model is made by code and fetches nothing', () => {
  for (const f of ['teeth.js', 'teeth-fit.js', 'teeth-scene.js', 'braces.js']) assert.doesNotMatch(readFileSync(join(js, f), 'utf8'), /Loader|\bfetch\b|XMLHttpRequest/, f);
});
