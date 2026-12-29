// The mouth of the article games (Phase 2, P2-A4): both jaws of teeth.js in the drawn look, the plaque on them, where a brush can go and how it
// is held there, what it cleans, and where the camera stands for each side. Needs game-world.js, teeth.js, teeth-fit.js. Classic script
// (window.DenteGameMouth).
// A tooth: { o mesh, c crown of teeth.js, k number (0-6 one side, 7-13 the other), left plaque still on it, n plaque at the start, ok cleaned }.
// A knot: a place on the way of the brush, with a point near the gum (A) and one near the edge (B), three on every tooth.
//
// How the brush is held (for-claude/specs/2026-12-29-phase2-a4-article-games.md §3, not to be changed without a dentist):
//   'up', 'down'  bristles 45° towards the gum (outer sides, gum line, inner sides of the side teeth), upper and lower jaw
//   'upright'     brush upright (inner side of the front teeth)
//   'flat'        brush flat (chewing surfaces)
// The handle always leaves through the front of the mouth.
(function () {
  'use strict';
  const PI = Math.PI;

  function create(world) {
    const THREE = world.THREE, T = window.DenteTeeth, FIT = window.DenteTeethFit, V = world.V, pen = world.pen, scene = world.scene;
    const TN = window.DenteToon, clamp = TN.clamp, ease = TN.ease;
    const enamel = () => world.rim(pen.paint({ shade: '#b9b4dc', edge: -0.04 }), { rim: 0.5, dirt: 1 });
    const flesh = world.rim(pen.paint({ shade: '#e58ea4', edge: 0.03 }), { rim: 0.55 }), plaster = world.rim(pen.paint({ shade: '#b7c3dd', edge: 0 }), { rim: 0.4 });
    const teethPaint = enamel(), toothLine = pen.line({ ink: '#6d4a6b', mix: 0.1 }), gumLine = pen.line({ ink: '#8c2440', mix: 0.2 });
    const hex = (h) => new THREE.Color(h), step = (n) => Math.max(8, Math.round(n * world.detail));

    // ---------- the jaws ----------
    function shape(m, colours, gloss) {
      const g = new THREE.BufferGeometry(), n = m.pos.length / 3, put = (name, array, size) => g.setAttribute(name, new THREE.BufferAttribute(array, size));
      put('position', m.pos, 3); put('normal', m.nor, 3); put('color', colours, 3);
      put('gloss', new Float32Array(n).fill(gloss), 1); put('dirt', new Float32Array(n), 1); put('flash', new Float32Array(n), 1);
      g.setIndex(m.idx);
      return g;
    }
    const setMatrix = (o, m) => { o.matrixAutoUpdate = false; o.matrix.set(m[0], m[3], m[6], m[9], m[1], m[4], m[7], m[10], m[2], m[5], m[8], m[11], 0, 0, 0, 1); };
    const paintAll = (n, colour) => { const c = new Float32Array(n), v = new THREE.Color(); for (let i = 0; i < n; i += 3) { colour(v, i); c[i] = v.r; c[i + 1] = v.g; c[i + 2] = v.b; } return c; };
    const crowns = {}, neck = hex('#ffe9c9'), white = hex('#ffffff'), groove = hex('#e9b98f');
    function crownOf(name) {
      if (crowns[name]) return crowns[name];
      const c = T.CROWNS[name], m = T.crownMesh(c, step(52), step(24), step(c.back ? 16 : 8));
      const colours = paintAll(m.pos.length, (v, i) => v.copy(neck).lerp(white, ease(0.1, 0.45, m.info[i])).lerp(groove, c.back && m.nor[i + 1] > 0.2 ? 0.8 * ease(0.35, 0.8, m.info[i + 2]) : 0));
      crowns[name] = { c: c, m: m, colours: colours };
      return crowns[name];
    }
    function jaw(name) {
      const g = new THREE.Group(), fit = FIT[name], J = T.JAWS[name];
      const teeth = T.poses(name, fit, 1).map((m, k) => {
        const q = crownOf(J.teeth[k % 7]), geo = shape(q.m, q.colours.slice(), 1), o = world.put(geo, teethPaint, toothLine, g);
        setMatrix(o, m);
        return { o: o, c: q.c, mesh: q.m, geo: geo, k: k, dirt: geo.attributes.dirt, flash: geo.attributes.flash, n: 0, left: 0, ids: [], fl: 0, ok: 0, upper: name === 'upper' };
      });
      const gm = T.gumMesh(name, fit), a = hex('#ff8f95'), b = hex('#ffa9a8'), d = hex('#f0707f');
      const gum = world.put(shape(gm, paintAll(gm.pos.length, (v, i) => v.copy(a).lerp(b, 0.7 * ease(2.4, 0.4, gm.info[i])).lerp(d, 0.45 * ease(3.5, 9, gm.info[i]))), 1), flesh, gumLine, g);
      const f = T.baseMesh(name, 6), base = world.put(shape(f, paintAll(f.pos.length, (v) => v.copy(hex('#f4f7ff'))), 0), plaster, pen.line({ ink: '#3f3a68', mix: 0.1 }), g);
      return { g: g, teeth: teeth, gum: gum, base: base };
    }
    const lower = jaw('lower'), upper = jaw('upper'), upperRoot = new THREE.Group(), all = upper.teeth.concat(lower.teeth);
    upper.g.rotation.z = PI;
    upperRoot.add(upper.g);
    scene.add(lower.g, upperRoot);
    const tongue = world.soup((s) => s.ball([14, 5.2, 20], '#ff8b98', { nu: 40, nv: 26, gloss: 1, warp: (q, d) => [q[0] * (1 - 0.18 * ease(0.2, 1, d[2])), q[1] - (d[1] > 0 ? Math.exp(-q[0] * q[0] / 5) : 0), q[2]] }), { ink: '#8c2440', mix: 0.2 }, lower.g, flesh);
    tongue.position.set(0, -12.2, -41);
    tongue.rotation.x = -0.05;

    // ---------- where the gum ends and where the wall of a crown is ----------
    const margin = (c, x) => 1.7 + (c.papilla - 1.2) * Math.pow(Math.min(1, Math.abs(x) / (c.W / 2)), 2.6);
    function wall(c, x, y, out) {                    // z of the outer (out > 0) or inner wall at x, y
      let lo = out > 0 ? -1 : -9, hi = out > 0 ? 9 : 1;
      for (let i = 0; i < 22; i += 1) { const z = (lo + hi) / 2, inside = T.depth(c, x, y, z) > 0; if (inside === out > 0) lo = z; else hi = z; }
      return out > 0 ? lo : hi;
    }

    // ---------- the way of the brush ----------
    function knots(J, numbers, kind, row) {
      const list = [];
      numbers.forEach((k) => {
        const t = J.teeth[k], c = t.c, up = V(0, J === upper ? -1 : 1, 0), side = k > 6 ? -1 : 1;
        t.o.updateWorldMatrix(true, false);
        const m = t.o.matrixWorld, out = V(0, 0, 1).transformDirection(m);
        out.y = 0; out.normalize();
        [-0.36, 0, 0.36].forEach((f) => {
          const x = f * c.W * side, q = kind === 'in' ? -1 : 1, y1 = c.H * (kind === 'gum' ? 0.5 : 0.74), z = c.D * 0.22;
          const A = kind === 'top' ? V(x, c.top(x, -z), -z) : V(x, 2.2, wall(c, x, 2.2, q)), B = kind === 'top' ? V(x, c.top(x, z), z) : V(x, y1, wall(c, x, y1, q));
          const pose = kind === 'top' ? 'flat' : kind === 'in' && k % 7 < 3 ? 'upright' : J === upper ? 'up' : 'down';
          list.push({ A: A.applyMatrix4(m), B: B.applyMatrix4(m), out: out, up: up, t: t, k: k, row: row, kind: kind, pose: pose });
        });
      });
      list.sort((a, b) => Math.atan2(a.A.x, a.A.z + 30) - Math.atan2(b.A.x, b.A.z + 30));
      list.forEach((n, i) => {
        const a = list[Math.max(0, i - 1)], b = list[Math.min(list.length - 1, i + 1)];
        n.tan = b.A.clone().add(b.B).sub(a.A).sub(a.B).setY(0).normalize();
      });
      return list;
    }
    const both = (n) => Array.from({ length: n + 1 }, (_, i) => 7 + n - i).concat(Array.from({ length: n + 1 }, (_, i) => i));   // from tooth n on one side to n on the other

    // ---------- plaque ----------
    const facing = (a, b) => (nx, ny, nz) => ease(a, b, nz);
    const ZONE = {                                   // how much plaque a point of the crown carries at the start
      out: (t, x, y, z, nx, ny, nz) => facing(-0.1, 0.45)(nx, ny, nz) * (1 - ease(t.c.H * 0.93, t.c.H * 1.02, y)),
      in: (t, x, y, z, nx, ny, nz) => facing(-0.25, 0.4)(nx, ny, -nz) * (1 - ease(t.c.H * 0.8, t.c.H * 0.93, y)) * (t.c.back ? 1 - ease(-t.c.D * 0.3, -t.c.D * 0.2, z) : 1),
      top: (t, x, y, z, nx, ny) => ease(0.25, 0.6, ny),
      gum: (t, x, y, z, nx, ny, nz) => facing(-0.1, 0.4)(nx, ny, nz) * ease(margin(t.c, x) * 0.75 + 4.3, margin(t.c, x) * 0.75 + 2.5, y),
    };
    const counts = (t, i) => t.mesh.pos[3 * i + 1] > margin(t.c, t.mesh.pos[3 * i]) * 0.8 + 0.3;    // not under the gum
    function soil(t, zone) {
      const a = t.dirt.array, P = t.mesh.pos, N = t.mesh.nor;
      t.n = 0; t.ids = []; t.ok = 0;
      for (let i = 0; i < a.length; i += 1) {
        a[i] = clamp(zone(t, P[3 * i], P[3 * i + 1], P[3 * i + 2], N[3 * i], N[3 * i + 1], N[3 * i + 2]), 0, 1);
        if (a[i] > 0) t.ids.push(i);
        if (a[i] > 0.5 && counts(t, i)) t.n += a[i];
      }
      t.left = t.n;
      t.dirt.needsUpdate = true;
    }
    function rinse(t) { t.ids.forEach((i) => { t.dirt.array[i] = 0; }); t.left = 0; t.dirt.needsUpdate = true; }
    function washAll() { all.forEach((t) => { t.dirt.array.fill(0); t.dirt.needsUpdate = true; t.n = t.left = t.ok = 0; t.ids = []; }); }

    // ---------- one side of the teeth at a time ----------
    let stage = '', way = [], now = [], active = [], half = 0;       // way: all knots of the side; now: those that can be reached at the moment
    // stage: 'front' (both jaws, nothing to clean), 'out', 'in', 'top', 'gum', or 'none'. keep: the same side again, after the frame has turned.
    function set(name, keep) {
      const done = keep ? active.filter((t) => t.ok).map((t) => t) : [], tall = world.tall, two = name === 'front' || name === 'out';
      stage = name; half = 0; active = [];
      washAll();
      upperRoot.visible = two || name === 'gum';
      lower.g.visible = two || name === 'in' || name === 'top';
      tongue.visible = name === 'in' || name === 'top';
      upperRoot.position.y = two ? 1.6 : 0;
      lower.g.position.y = two ? -1.6 : 0;
      scene.updateMatrixWorld(true);
      if (two) { const n = tall ? 2 : 3; way = knots(upper, both(n), 'out', 0).concat(knots(lower, both(n), 'out', 1)); }
      else if (name === 'in') way = knots(lower, both(tall ? 3 : 4), 'in', 0);
      else if (name === 'top') way = knots(lower, [3, 4, 5, 6], 'top', 0).concat(knots(lower, [10, 11, 12, 13], 'top', 1));
      else if (name === 'gum') way = knots(upper, tall ? [7, 8, 9] : [7, 8, 9, 10], 'gum', 0);
      else way = [];
      now = way;
      way.forEach((n) => { if (!active.includes(n.t)) active.push(n.t); });
      if (name !== 'front') active.forEach((t) => soil(t, ZONE[name]));
      done.forEach((t) => { if (active.includes(t)) { rinse(t); t.ok = 1; } });
      if (name === 'top') { now = way.filter((n) => n.row === 0); if (now.every((n) => n.t.ok)) flip(); }
      lean.v = lean.u = lean.side = 0;
      aim(!!keep || two && name === 'front');
    }
    function flip() { half = 1; now = way.filter((n) => n.row === 1); aim(); }

    // ---------- camera ----------
    // The camera leans over to the side from which the teeth under the brush can be seen: lean.v up or down, lean.u round.
    // Inside: side teeth straight from behind and from low down, under the slanting brush; front teeth from their own side, past the upright one.
    const lean = { v: 0, u: 0, side: 0 };
    function watch(k, dt) {
      const f = 1 - Math.pow(0.08, dt), v = stage === 'out' ? (k.row ? -1 : 1) : 0, x = k.out.x;
      if (Math.abs(x) > 0.2 || !lean.side) lean.side = x < 0 ? -1 : 1;
      const u = stage === 'in' && k.pose === 'upright' ? lean.side : 0;
      lean.v += (v - lean.v) * f; lean.u += (u - lean.u) * f;
      aim();
    }
    const from = (round, high) => V(Math.sin(round) * Math.cos(high), Math.sin(high), Math.cos(round) * Math.cos(high));
    function aim(snap) {
      const tall = world.tall;
      if (stage === 'front') world.frame(V(0, 0, -12), from(0.4, 0.12), tall ? 66 : 92, tall ? 60 : 52, snap);
      if (stage === 'out') world.frame(V(0, 0, -6), from(0, 0.06 + lean.v * 0.3), tall ? 48 : 72, tall ? 47 : 44, snap);
      if (stage === 'in') world.frame(V(0, tall ? -3 : -2.5, tall ? -8 : -11), from(PI - lean.u * 0.8, 0.2 + 0.34 * Math.abs(lean.u)), tall ? 44 : 60, tall ? 40 : 35, snap);
      if (stage === 'top' || stage === 'gum') {
        const c = V(0, 0, 0), o = V(0, 0, 0);
        now.forEach((n) => { c.add(n.A).add(n.B); o.add(n.out); });
        c.multiplyScalar(0.5 / Math.max(1, now.length));
        if (stage === 'top') { c.y += 3.5; world.frame(c, from(c.x > 0 ? -0.95 : 0.95, 0.62), tall ? 36 : 54, tall ? 34 : 31, snap); }
        else { c.y -= 2.6; world.frame(c, from(Math.atan2(o.x, o.z) + 0.16, 0.42), tall ? 30 : 42, tall ? 28 : 25, snap); }
      }
    }

    // ---------- the brush at a place ----------
    const X = V(0, 0, 0), Y = V(0, 0, 0), Z = V(0, 0, 0), M = new THREE.Matrix4(), a3 = V(0, 0, 0), S = Math.SQRT1_2;
    let side = 1;
    const between = (a, b, f) => ({ A: a.A.clone().lerp(b.A, f), B: a.B.clone().lerp(b.B, f), out: a.out.clone().lerp(b.out, f).normalize(), tan: a.tan.clone().lerp(b.tan, f).normalize(), up: a.up, row: a.row, kind: a.kind, pose: (f < 0.5 ? a : b).pose, t: (f < 0.5 ? a : b).t });
    // k: a knot, v: 0 at the gum to 1 at the edge → where the tips stand (p), how the brush is turned (q), which way the bristles point (d),
    // and on which side the handle leaves
    function hold(k, v) {
      const p = k.A.clone().lerp(k.B, v), gum = k.up.clone().negate();
      let d;
      if (k.pose === 'flat' || Math.abs(k.out.x) > 0.62) side = k.tan.z >= 0 ? 1 : -1;      // through the front: it changes sides past the eye teeth
      if (k.pose === 'flat') { d = gum; X.copy(k.tan); p.addScaledVector(d, 0.9); }
      else if (k.pose === 'upright') { d = k.out.clone().addScaledVector(gum, 0.18).normalize(); X.copy(k.up); p.addScaledVector(k.up, 4.4).addScaledVector(d, -0.2); }
      else {
        d = k.out.clone().multiplyScalar(k.kind === 'in' ? S : -S).addScaledVector(gum, S);                                       // 45° towards the gum
        X.copy(k.tan);
        if (k.kind === 'in') X.addScaledVector(k.up, 0.2 * side);
        p.addScaledVector(d, -1.5);
      }
      Y.copy(d).negate().normalize();
      X.addScaledVector(Y, -X.dot(Y)).normalize();
      Z.crossVectors(X, Y);
      return { p: p, q: new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(X, Y, Z)), d: d, pose: k.pose, side: k.pose === 'upright' ? 1 : side, k: k };
    }
    const middle = (n) => a3.copy(n.A).add(n.B).multiplyScalar(0.5);
    // the place on the way that is nearest to a point of the screen
    function near(x, y) {
      let best = 1e9, out = null;
      for (let i = 0; i < now.length - 1; i += 1) {
        const m = now[i], n = now[i + 1];
        if (m.row !== n.row) continue;
        const a = world.at(middle(m)), b = world.at(middle(n)), dx = b.x - a.x, dy = b.y - a.y, f = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1), far = Math.hypot(x - a.x - dx * f, y - a.y - dy * f);
        if (far < best - 0.01) { best = far; out = { i: i, f: f }; }
      }
      const k = between(now[out.i], now[out.i + 1], out.f), a = world.at(k.A), b = world.at(k.B), dx = b.x - a.x, dy = b.y - a.y;
      return { k: k, v: clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1) };
    }

    // ---------- cleaning ----------
    // Only what the bristles touch, by the millimetres they travel over it. → the teeth that got cleaner
    const inverse = new THREE.Matrix4(), toBrush = new THREE.Matrix4(), place = V(0, 0, 0);
    function scrub(brush, mm, rate) {
      const hit = [];
      brush.updateMatrixWorld(true);
      inverse.copy(brush.matrixWorld).invert();
      place.setFromMatrixPosition(brush.matrixWorld);
      active.forEach((t) => {
        if (t.ok || a3.setFromMatrixPosition(t.o.matrixWorld).distanceTo(place) > 24) return;
        const e = toBrush.multiplyMatrices(inverse, t.o.matrixWorld).elements, P = t.mesh.pos, a = t.dirt.array;
        let left = 0, changed = false;
        t.ids.forEach((i) => {
          if (a[i] <= 0) return;
          const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2];
          const bx = e[0] * x + e[4] * y + e[8] * z + e[12], by = e[1] * x + e[5] * y + e[9] * z + e[13], bz = e[2] * x + e[6] * y + e[10] * z + e[14];
          const f = by > -7 ? (1 - ease(4.5, 8.5, Math.abs(bx))) * (1 - ease(4.6, 7.4, Math.abs(bz))) : 0;
          if (f > 0.02) { a[i] = Math.max(0, a[i] - f * mm * rate); changed = true; }
          if (counts(t, i)) left += a[i];
        });
        if (changed) { t.left = left; t.dirt.needsUpdate = true; hit.push(t); }
      });
      return hit;
    }
    // a white line runs over a tooth that has become clean (or white); t.fl counts from 1 to 0
    function shine(dt) {
      all.forEach((t) => {
        if (t.fl <= 0) return;
        t.fl = Math.max(0, t.fl - dt * 2.6);
        const a = t.flash.array, P = t.mesh.pos, y = TN.mix(-3, 14, 1 - t.fl);
        for (let i = 0; i < a.length; i += 1) a[i] = t.fl > 0 && Math.abs(P[3 * i + 1] + P[3 * i] * 0.5 - y) < 1.7 ? 0.85 : 0;
        t.flash.needsUpdate = true;
      });
    }

    return {
      upper: upper, lower: lower, upperRoot: upperRoot, teeth: all, flesh: flesh, enamel: enamel, margin: margin, wall: wall,
      set: set, flip: flip, aim: aim, watch: watch, near: near, hold: hold, between: between, scrub: scrub, rinse: rinse, shine: shine,
      get stage() { return stage; }, get way() { return way; }, get now() { return now; }, get active() { return active; }, get half() { return half; },
    };
  }

  window.DenteGameMouth = { create: create };
})();
