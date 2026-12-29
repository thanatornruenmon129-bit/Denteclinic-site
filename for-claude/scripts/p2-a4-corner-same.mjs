// P2-A4: one number for every shape of the four children of the kids corner on /about/, so that a change in the shared files can be shown to
// leave them exactly as they were. Usage: node for-claude/scripts/p2-a4-corner-same.mjs [--save]; --save writes the numbers to compare with.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), saved = join(root, 'for-claude/scratch/p2a4/corner.json');
const drawn = [];
// a canvas that writes down what is drawn on it: the faces
const pen = new Proxy({}, { get: (t, k) => (k in t ? t[k] : (...a) => { drawn.push([k, ...a.filter((x) => typeof x !== 'object')]); return { addColorStop: (...b) => drawn.push(b) }; }), set: (t, k, v) => { if (typeof v !== 'object') drawn.push([k, v]); return true; } });
const box = vm.createContext({ console, setTimeout, document: { createElement: () => ({ getContext: () => pen }) } });
box.window = box; box.self = box;
for (const f of ['vendor/three.min.js', 'js/toon.js', 'js/kids-model.js']) vm.runInContext(readFileSync(join(root, 'assets', f), 'utf8'), box, { filename: f });
const { THREE, DenteToon: T, DenteKids: K } = box, out = {};
for (const detail of [1, 0.62]) for (const name of K.NAMES) {
  const h = createHash('sha256'), k = K.child(THREE, T.pen(THREE, {}), name, detail);
  drawn.length = 0;
  k.pose({ armL: [20, 100, 30], head: [5, 5, 5], lean: [3, 2, 1] });
  for (const f of [{ eyes: 1, mouth: 'open' }, { eyes: 'happy', mouth: 'smile' }, { eyes: 0.2, mouth: 'o', x: 0.4 }]) k.express(f);
  k.root.updateMatrixWorld(true);
  k.root.traverse((o) => { h.update(JSON.stringify(o.matrixWorld.elements)); if (o.geometry) for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) h.update(Buffer.from(a.array.buffer, a.array.byteOffset, a.array.byteLength)); });
  h.update(JSON.stringify(drawn));
  out[`${name} ${detail}`] = h.digest('hex');
}
if (process.argv.includes('--save')) { mkdirSync(dirname(saved), { recursive: true }); writeFileSync(saved, JSON.stringify(out)); console.log('saved', Object.keys(out).length); } else {
  const before = existsSync(saved) ? JSON.parse(readFileSync(saved, 'utf8')) : {}, other = Object.keys(out).filter((k) => out[k] !== before[k]);
  console.log(other.length ? `FAIL different: ${other.join(', ')}` : `PASS ${Object.keys(out).length} children of the kids corner: every point, colour and stroke as before`);
  process.exitCode = other.length ? 1 : 0;
}
