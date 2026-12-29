// P2-A3b: the toy blocks round the kids corner on /about/: pictures and places in the markup, written by for-claude/scripts/make-kids-blocks.py.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), read = (f) => readFileSync(resolve(root, f), 'utf8');
const html = read('templates/partials/kids-blocks.html').replace(/<!--[\s\S]*?-->/g, ''), js = read('assets/js/about.js'), css = read('assets/css/about.css');
const groups = Object.fromEntries([...html.matchAll(/<div class="toys toys--(\w+)" data-toys="\1" aria-hidden="true">([\s\S]*?)<\/div>/g)].map((m) => [m[1], m[2]]));
const toys = (g) => [...groups[g].matchAll(/data-toy="(\w+)"(?: data-on="([\w ]+)")? style="--x:([-\d.]+);--y:([-\d.]+)"/g)].map(([, id, on, x, y]) => ({ id, on: (on ?? '').split(' ').filter(Boolean), x: +x, y: +y }));

test('blocks: D-E-N-T-E from top to bottom on an arch; castle and loose toys; each stands on one that comes before it and lies lower', () => {
  assert.deepEqual(Object.keys(groups), ['tower', 'loose', 'castle']);
  assert.deepEqual(toys('tower').sort((a, b) => b.y - a.y).map((t) => t.id), ['D', 'E1', 'N', 'T', 'E2', 'arch']);
  assert.deepEqual(toys('castle').map((t) => t.id).sort(), ['bridge', 'heart', 'mint', 'plank', 'roof', 'tooth', 'towerL', 'towerR']);
  for (const g of Object.keys(groups)) {
    const list = toys(g);
    list.forEach((t, i) => t.on.forEach((id) => { const k = list.findIndex((o) => o.id === id); assert.ok(k >= 0 && k < i && list[k].y < t.y, `${t.id} on ${id}`); }));
  }
});

test('blocks: decoration only: nothing to read, no text, not in the tab order, loaded late; both pictures are there and small enough', () => {
  assert.equal(html.replace(/<[^>]+>/g, '').trim(), '');
  assert.doesNotMatch(html, /<a\b|<button|tabindex|role=/);
  const pictures = [...html.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
  assert.ok(pictures.length > 30 && pictures.every((i) => / alt="" loading="lazy"/.test(i)));
  assert.equal(new Set(html.match(/kids-blocks-\d+\.webp/g)).size, 2);
  for (const [w, most] of [[1728, 180], [864, 75]]) { const f = resolve(root, `assets/img/kids-blocks-${w}.webp`); assert.ok(existsSync(f) && statSync(f).size < most * 1024, `${w}: ${Math.round(statSync(f).size / 1024)} KB`); }
});

test('blocks: every block above the lowest has a place in the heap of its tower', () => {
  for (const g of ['tower', 'castle']) {
    const heap = new RegExp(`${g}: \\{ lean: (-?1), (.*) \\},`).exec(js);
    assert.deepEqual([...heap[2].matchAll(/(\w+): \[/g)].map((m) => m[1]).sort(), toys(g).slice(1).map((t) => t.id).sort());
    assert.equal(heap[1], g === 'tower' ? '-1' : '1', 'it falls away from the words and the room');
  }
});

test('blocks: the whole lowest row of the castle topples it when pressed, for the plank alone is too thin for a finger; of the tower only the arch does', () => {
  const list = Object.fromEntries([...(/const TOPPLES = \{(.*)\};/.exec(js)?.[1] ?? '').matchAll(/(\w+): \[([^\]]*)\]/g)].map(([, g, ids]) => [g, ids.match(/\w+/g).sort()]));
  const row = (g) => { const [low, ...above] = toys(g); return [low.id, ...above.filter((t) => t.on.join() === low.id).map((t) => t.id)].sort(); };
  assert.deepEqual(list, { tower: ['arch'], castle: row('castle') });
  assert.deepEqual(list.castle, ['heart', 'plank', 'tooth']);
});

test('the section has no sun and no dots any more (Pao: used too often)', () => {
  assert.doesNotMatch(read('templates/partials/kids-stage.html') + read('templates/pages/about.html') + css, /stage-sun|radial-gradient\(circle/);
});
