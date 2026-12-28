// P2-A1: solves where every tooth stands on its arch and how far the jaws close, at 11 places of the slider, so that no tooth is inside
// another one, and writes assets/js/teeth-fit.js. Run it after any change of a crown, an arch or the crooked positions in teeth.js.
// Usage: node for-claude/scripts/make-teeth-fit.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const js = resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/js');
vm.runInThisContext(readFileSync(join(js, 'teeth.js'), 'utf8'), { filename: 'teeth.js' });
const T = globalThis.DenteTeeth, STEPS = 11, TOUCH = 0.015, t0 = Date.now();
const mesh = Object.fromEntries(Object.entries(T.CROWNS).map(([k, c]) => [k, T.crownMesh(c, 36, 9, 4).pos]));

const inside = (ca, ma, cb, mb) => {   // deepest point of crown b in crown a, mm
  const p = mesh[cb.name];
  let worst = -9;
  for (let i = 0; i < p.length; i += 3) {
    const w = T.move(mb, p[i], p[i + 1], p[i + 2]), l = T.back(ma, w[0], w[1], w[2]), d = T.depth(ca, l[0], l[1], l[2]);
    if (d > worst) { worst = d; if (worst > 1) return worst; }
  }
  return worst;
};
const clash = (a, ma, b, mb) => Math.max(inside(a, ma, b, mb), inside(b, mb, a, ma));

// the metal: a bracket keeps out of the neighbouring tooth and of its bracket
const plain = T.bracketMesh().pos, wide = T.tubeMesh().pos;
const metalClash = (ka, ca, ma, sa, kb, cb, mb, sb) => {
  const cloud = (k, m, s) => { const p = k % 7 > 4 ? wide : plain, b = T.times(m, s.m), out = []; for (let i = 0; i < p.length; i += 9) out.push(T.move(b, p[i], p[i + 1], p[i + 2]));
    if (k % 7 < 5) for (const x of [-1, 1]) for (const [w, y, z] of [[1.55, 0, 0.95], [1.55, 0.27, 1.28], [1.55, -0.27, 1.28], [1.92, 0, 1.3], [1.92, 0, 1.7], [1.7, 0.7, 1.2], [1.7, -0.7, 1.2]]) out.push(T.move(b, x * w, y, z));   // wire and elastic
    return out; };
  const into = (pts, c, m, k, s) => { const b = T.times(m, s.m), half = k % 7 > 4 ? 2.4 : 1.85; return Math.max(...pts.map((q) => { const l = T.back(m, ...q), r = T.back(b, ...q); return Math.max(T.depth(c, ...l), Math.min(half - Math.abs(r[0]), 1.65 - Math.abs(r[1]), r[2], 1.9 - r[2])); })); };
  return Math.max(into(cloud(ka, ma, sa), cb, mb, kb, sb), into(cloud(kb, mb, sb), ca, ma, ka, sa));
};

const fit = {}, seats = {};
for (const jaw of ['upper', 'lower']) {
  const C = T.JAWS[jaw].teeth.map((n) => T.CROWNS[n]);
  const solve = (t, seat) => {
    const s = new Array(14).fill(0);
    // the two middle teeth: the same distance to both sides
    let lo = C[0].W * 0.3, hi = C[0].W * 0.8;
    for (let i = 0; i < 14; i += 1) { const m = (lo + hi) / 2; if (clash(C[0], T.pose(jaw, 0, t, m), C[0], T.pose(jaw, 7, t, m)) > TOUCH) lo = m; else hi = m; }
    s[0] = hi; s[7] = hi;
    for (const side of [0, 7]) for (let k = 1; k < 7; k += 1) {
      const before = [];   // the one before, the one before that, and across the middle
      before.push(side + k - 1);
      if (k > 1) before.push(side + k - 2); else before.push(7 - side);
      const placed = before.map((b) => [C[b % 7], T.pose(jaw, b, t, s[b]), b]);
      const free = (v) => { const m = T.pose(jaw, side + k, t, v); return placed.every(([c, p, b]) => clash(c, p, C[k], m) <= TOUCH && (!seat || metalClash(b, c, p, seat[b], k, C[k], m, seat[side + k]) <= 0.05)); };
      let a = s[side + k - 1] + 0.2 * (C[k - 1].W + C[k].W), b = s[side + k - 1] + 0.75 * (C[k - 1].W + C[k].W);
      for (let v = b; v > a; v -= 0.35) if (!free(v)) { a = v; b = v + 0.35; break; }
      for (let i = 0; i < 9; i += 1) { const m = (a + b) / 2; if (free(m)) b = m; else a = m; }
      s[side + k] = b;
    }
    return s.map((v) => Math.round(v * 1000) / 1000);
  };
  seats[jaw] = T.bracketSeats(jaw, [solve(1, null)]);   // first the straight teeth: they give the brackets their places
  fit[jaw] = Array.from({ length: STEPS }, (_, n) => solve(n / (STEPS - 1), n === STEPS - 1 ? null : seats[jaw]));
}

// Closing height: how far apart the two biting planes stand when the jaws touch (negative: the front teeth overlap).
const over = (m) => [-m[0], -m[1], m[2], -m[3], -m[4], m[5], -m[6], -m[7], m[8], -m[9], -m[10], m[11]];
fit.close = Array.from({ length: STEPS }, (_, n) => {
  const t = n / (STEPS - 1), up = T.poses('upper', fit.upper, t).map(over), low = T.poses('lower', fit.lower, t);
  const CU = T.JAWS.upper.teeth.map((x) => T.CROWNS[x]), CL = T.JAWS.lower.teeth.map((x) => T.CROWNS[x]);
  const metal = low.map((m, k) => { const p = k % 7 > 4 ? wide : plain, b = T.times(m, seats.lower[k].m), out = []; for (let i = 0; i < p.length; i += 9) out.push(T.move(b, p[i], p[i + 1], p[i + 2])); return out; });
  const touch = (y) => low.some((ml, l) => up.some((mu, u) => {
    if (Math.hypot(ml[9] - mu[9], ml[11] - mu[11]) > 13) return false;
    const m = mu.slice(); m[10] += y;
    if (clash(CU[u % 7], m, CL[l % 7], ml) > 0.03) return true;
    return metal[l].some((q) => { const p = T.back(m, q[0], q[1], q[2]); return T.depth(CU[u % 7], p[0], p[1], p[2]) > 0.02; });
  }));
  let lo = -5, hi = 5;
  for (let y = 5; y > -5; y -= 0.5) if (touch(y)) { lo = y; hi = y + 0.5; break; }
  for (let i = 0; i < 6; i += 1) { const m = (lo + hi) / 2; if (touch(m)) lo = m; else hi = m; }
  return Math.round(hi * 100) / 100;
});

const rows = (list) => `[\n${list.map((r) => `      [${r.join(', ')}],`).join('\n')}\n    ]`;
writeFileSync(join(js, 'teeth-fit.js'), `// Written by for-claude/scripts/make-teeth-fit.mjs, never by hand. Places of the teeth on the arch (mm from the middle, 7 of one side,\n// 7 of the other) and the closing height of the jaws, at 11 places of the slider, crooked to straight.\n`
  + `(function (root) {\n  'use strict';\n  root.DenteTeethFit = {\n    upper: ${rows(fit.upper)},\n    lower: ${rows(fit.lower)},\n    close: [${fit.close.join(', ')}],\n  };\n})(typeof window === 'undefined' ? globalThis : window);\n`);
for (const jaw of ['upper', 'lower']) console.log(jaw, 'crooked', fit[jaw][0].join(' '), '\n      straight', fit[jaw][STEPS - 1].join(' '), '\n  bracket lift', seats[jaw].map((x) => x.lift.toFixed(2)).join(' '));
console.log('close', fit.close.join(' '), `(${((Date.now() - t0) / 1000).toFixed(1)} s)`);
