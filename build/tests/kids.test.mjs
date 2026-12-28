// P2-A3: the kids corner on /about/ (assets/js/toon.js, kids-*.js, about.js), without a browser: ways, shapes, page.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const js = resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/js'), read = (f) => readFileSync(join(js, f), 'utf8');
const box = vm.createContext({ console, setTimeout });
box.window = box; box.self = box;
for (const f of ['../vendor/three.min.js', 'toon.js', 'kids-model.js', 'kids-room.js', 'kids-play.js']) vm.runInContext(read(f), box, { filename: f });
const P = box.DenteKidsPlay, T = box.DenteToon, THREE = box.THREE;

test('ways: from anywhere to every place the children go, never through the slide or the caterpillar', () => {
  const goals = [P.FOOT, P.END, ...Object.values(P.SPOT)];
  // the zone kept free is 0.2 wider than the slide itself: a way may graze its edge by 0.02
  const free = (x, z) => [[0, 0], [0.02, 0], [-0.02, 0], [0, 0.02], [0, -0.02]].some(([a, b]) => P.free(x + a, z + b));
  let ways = 0;
  for (let x = -1.5; x <= 1.5; x += 0.3) for (let z = -1.5; z <= 1.5; z += 0.3) for (const g of goals) {
    const w = P.way([x, z], g), end = P.nearest(...g);
    assert.ok(w.length >= 2 && w.flat().every(Number.isFinite));
    assert.ok(Math.hypot(w.at(-1)[0] - end[0], w.at(-1)[1] - end[1]) < 1e-9, `${[x, z]} to ${g}`);
    for (let i = 1; i < w.length; i += 1) for (let t = 0; t <= 1; t += 0.05) assert.ok(free(w[i - 1][0] + (w[i][0] - w[i - 1][0]) * t, w[i - 1][1] + (w[i][1] - w[i - 1][1]) * t), `${[x, z]} to ${g} at ${w[i]}`);
    ways += 1;
  }
  assert.ok(ways >= 400, `${ways}`);
});

test('a place inside the slide, outside the room or closed in behind the caterpillar is moved to the nearest one to walk to', () => {
  assert.ok(P.free(-1.5, 1.45) && Math.hypot(P.nearest(-1.5, 1.45)[0] + 1.5, P.nearest(-1.5, 1.45)[1] - 1.45) > 0.3);
  for (const [x, z] of [[-0.32, 0], [-1.08, 1.02], [9, 9], [-9, 0]]) { const p = P.nearest(x, z); assert.ok(!P.free(x, z) && P.free(...p), `${[x, z]}`); }
});

test('shapes: whole numbers only, every triangle has its points, normals of length one', () => {
  const s = T.Soup(THREE, 1);
  s.ball([0.2, 0.3, 0.2], '#FFFFFF'); s.box([1, 1, 1], 0.1, '#FFFFFF', { n: 2 });
  s.plate([[0, 0], [2, 0], [2, 2], [1, 0.6], [0, 2]], 0.2, 0.03, '#FFFFFF');   // a bay, like between the roots of a tooth
  const g = s.done(), pos = g.getAttribute('position'), nor = g.getAttribute('normal').array;
  assert.ok(pos.array.every(Number.isFinite) && nor.every(Number.isFinite));
  assert.ok(g.index.array.every((i) => i >= 0 && i < pos.count) && g.index.count % 3 === 0);
  for (let i = 0; i < nor.length; i += 3) assert.ok(Math.abs(Math.hypot(nor[i], nor[i + 1], nor[i + 2]) - 1) < 0.01, `${i / 3}`);
});

test('the page: the picture is there without a script and described (not lazy: on phones it is in the first view); one hint and one button; no score, no number', () => {
  const html = readFileSync(resolve(js, '../../templates/partials/kids-stage.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, ''), text = html.replace(/<[^>]+>/g, ' ').replace(/\{\{[^}]*\}\}/g, '');
  assert.match(html, /<img class="kids__still" src[^>]* width="1360" height="1156" alt="[^"]+"/);
  assert.match(html, /<button type="button"[^>]*data-go>ให้เด็กเล่นสไลเดอร์<\/button>/);
  assert.deepEqual(text.split(/\s{2,}/).map((x) => x.trim()).filter(Boolean), ['ลากเพื่อหมุน อุ้มเด็กๆ ได้ด้วย', 'ให้เด็กเล่นสไลเดอร์']);
  assert.doesNotMatch(text, /[0-9๐-๙]/);
});

test('nothing is fetched, no sound: the corner is made by code; the page script asks for reduced motion first', () => {
  for (const f of ['toon.js', 'kids-model.js', 'kids-room.js', 'kids-play.js', 'about.js']) assert.doesNotMatch(read(f), /Loader|\bfetch\b|XMLHttpRequest|\bAudio/, f);
  assert.match(read('about.js'), /prefers-reduced-motion: reduce/);
});
