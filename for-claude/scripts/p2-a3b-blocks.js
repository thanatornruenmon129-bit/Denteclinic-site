// P2-A3b: the toy blocks round the kids corner on /about/, modelled with the parts of assets/js/toon.js (same pen, same light as the room).
// Only a tool: the page gets pictures of them (p2-a3b-bake.playwright.js). One unit = one letter cube; a block stands on y = 0, face to +z.
(function () {
  'use strict';
  const T = window.DenteToon, PI = Math.PI;
  const WOOD = '#F6D3A3', WOOD_LINE = '#C98F5A', INK = '#6B3F2C';
  const C = {
    coral: ['#F58C76', '#FCC3B2', '#C4513C', '#FBA893'], mint: ['#74C7B8', '#C8EAE0', '#2F8A7E', '#95D8CB'], orange: ['#FBA55F', '#FFDCB5', '#C9611F', '#FFBE86'],
    pink: ['#F6A6C0', '#FDD8E3', '#C54F7C', '#FBC2D4'], yellow: ['#FFCD54', '#FFEDB4', '#C98412', '#FFDD85'], sky: ['#8EC3E4', '#D2E8F5', '#3F7FA8', '#AED6EF'], cream: ['#FFF3DF', '#FFFAF0', '#C98F5A', '#FFFFFF'],
  };                                                     // face, field, cut, top

  // ---------- outlines ----------
  const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
  const ccw = (p) => (area(p) < 0 ? p.slice().reverse() : p);
  function even(p, n) {                                  // n points at equal distances
    const len = p.map((a, i) => { const b = p[(i + 1) % p.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); }), all = len.reduce((a, b) => a + b, 0), out = [];
    let i = 0, before = 0;
    for (let k = 0; k < n; k += 1) { const at = all * k / n; while (before + len[i] < at) { before += len[i]; i += 1; } const a = p[i], b = p[(i + 1) % p.length], f = (at - before) / len[i]; out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
    return out;
  }
  const soften = (p, times) => { let q = p; for (let t = 0; t < times; t += 1) q = q.map((a, i) => { const b = q[(i + q.length - 1) % q.length], c = q[(i + 1) % q.length]; return [(b[0] + 2 * a[0] + c[0]) / 4, (b[1] + 2 * a[1] + c[1]) / 4]; }); return q; };
  function round(w, h, r, x, y) {
    const p = [], cx = x || 0, cy = y || 0;
    [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].forEach(([sx, sy, a]) => { for (let i = 0; i <= 8; i += 1) { const g = (a + i * 11.25) * PI / 180; p.push([cx + sx * (w / 2 - r) + Math.cos(g) * r, cy + sy * (h / 2 - r) + Math.sin(g) * r]); } });
    return p;
  }
  // corners of a polygon rounded with radius r
  function corners(p, r) {
    const n = p.length, out = [], rs = Array.isArray(r) ? r : p.map(() => r);
    p.forEach((b, i) => {
      const a = p[(i + n - 1) % n], c = p[(i + 1) % n], u = T.unit([a[0] - b[0], a[1] - b[1], 0]), v = T.unit([c[0] - b[0], c[1] - b[1], 0]), half = Math.acos(T.clamp(u[0] * v[0] + u[1] * v[1], -1, 1)) / 2, d = rs[i] / Math.tan(half);
      if (!rs[i]) { out.push(b); return; }
      const s = [b[0] + u[0] * d, b[1] + u[1] * d], e = [b[0] + v[0] * d, b[1] + v[1] * d];
      for (let k = 0; k <= 8; k += 1) { const t = k / 8, m = 1 - t, w = 0.5 * (1 + Math.sin(half)); const q = [m * m * s[0] + 2 * m * t * (b[0] * w + (s[0] + e[0]) / 2 * (1 - w)) + t * t * e[0], m * m * s[1] + 2 * m * t * (b[1] * w + (s[1] + e[1]) / 2 * (1 - w)) + t * t * e[1]]; out.push(q); }
    });
    return out;
  }
  const inset = (p, d) => { const q = ccw(p), n = q.length; return q.map((b, i) => { const a = q[(i + n - 1) % n], c = q[(i + 1) % n], t = [c[0] - a[0], c[1] - a[1]], l = Math.hypot(...t) || 1; return [b[0] - t[1] / l * d, b[1] + t[0] / l * d]; }); };

  // The outlines of anything drawn on a canvas (marching squares); size: units over the whole canvas, the middle is 0, 0.
  function trace(draw, size, points) {
    const N = 420, c = document.createElement('canvas'); c.width = c.height = N;
    const k = c.getContext('2d', { willReadFrequently: true }); k.fillStyle = k.strokeStyle = '#000'; k.lineJoin = k.lineCap = 'round'; k.translate(N / 2, N / 2); draw(k, N);
    const d = k.getImageData(0, 0, N, N).data, at = (x, y) => d[(y * N + x) * 4 + 3] / 255, next = new Map(), pos = new Map();
    const edge = (x, y, side) => {                       // point on one side of a cell: 0 top, 1 right, 2 bottom, 3 left
      const [ax, ay, bx, by] = [[x, y, x + 1, y], [x + 1, y, x + 1, y + 1], [x, y + 1, x + 1, y + 1], [x, y, x, y + 1]][side], a = at(ax, ay), b = at(bx, by), t = (0.5 - a) / (b - a), id = ax + ',' + ay + ',' + (side % 2);
      pos.set(id, [ax + (bx - ax) * t, ay + (by - ay) * t]); return id;
    };
    const table = { 1: [[3, 2]], 2: [[2, 1]], 3: [[3, 1]], 4: [[1, 0]], 5: [[3, 0], [1, 2]], 6: [[2, 0]], 7: [[3, 0]], 8: [[0, 3]], 9: [[0, 2]], 10: [[0, 1], [2, 3]], 11: [[0, 1]], 12: [[1, 3]], 13: [[1, 2]], 14: [[2, 3]] };
    for (let y = 0; y < N - 1; y += 1) for (let x = 0; x < N - 1; x += 1) {
      const code = (at(x, y) > 0.5 ? 8 : 0) + (at(x + 1, y) > 0.5 ? 4 : 0) + (at(x + 1, y + 1) > 0.5 ? 2 : 0) + (at(x, y + 1) > 0.5 ? 1 : 0);
      (table[code] || []).forEach(([a, b]) => next.set(edge(x, y, a), edge(x, y, b)));
    }
    const loops = [];
    while (next.size) { const first = next.keys().next().value, p = []; let id = first; while (next.has(id)) { p.push(pos.get(id)); const n = next.get(id); next.delete(id); id = n; } if (p.length > 24) loops.push(p.map(([x, y]) => [(x / N - 0.5) * size, (0.5 - y / N) * size])); }
    return loops.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a))).map((p, i) => soften(ccw(even(p, i ? Math.round((points || 120) * 0.6) : points || 120)), 1));
  }

  // ---------- parts ----------
  // Flat body with holes between z0 and z1; the upper edge is rounded with r. top: colour of the face, side: of the walls.
  function plate(THREE, s, outer, holes, z0, z1, r, top, side) {
    const rings = [ccw(outer)].concat((holes || []).map((h) => ccw(h).reverse())), steps = 3, rows = [[0, z0]];
    for (let i = 0; i <= steps; i += 1) { const g = i / steps * PI / 2; rows.push([r * (1 - Math.cos(g)), z1 - r * (1 - Math.sin(g))]); }
    const pull = (p, d) => { const n = p.length; return p.map((b, i) => { const a = p[(i + n - 1) % n], c = p[(i + 1) % n], t = [c[0] - a[0], c[1] - a[1]], l = Math.hypot(...t) || 1; return [b[0] - t[1] / l * d, b[1] + t[0] / l * d]; }); };
    s.part(() => {
      rings.forEach((p) => { const all = rows.map(([d, z]) => pull(p, d).map((q) => [q[0], q[1], z])), n = p.length; s.sheet(n, rows.length - 1, (u, v) => all[Math.round(v * (rows.length - 1))][Math.round(u * n) % n], side || top, { exact: true }); });
      const flat = (d) => rings.map((p) => pull(p, d)), tops = flat(r), v2 = (p) => p.map((q) => new THREE.Vector2(q[0], q[1]));
      const tri = THREE.ShapeUtils.triangulateShape(v2(tops[0]), tops.slice(1).map(v2)), pts = tops.flat();
      const turned = tri.map((t) => { const [a, b, c] = t.map((i) => pts[i]); return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0 ? t : [t[0], t[2], t[1]]; });
      s.patch(pts.map((q) => [q[0], q[1], z1]), turned, top);
      s.patch(rings.flat().map((q) => [q[0], q[1], z0]), turned.map((t) => [t[0], t[2], t[1]]), top);
    });
  }

  function make(THREE, pen, o) {
    const opt = Object.assign({ ink: 0.0085 }, o), soup = (fn, q) => { const s = T.Soup(THREE, 1); fn(s); return pen.draw(s.done(), q); };
    let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    // ---------- wood ----------
    const grain = (w, h, draw) => T.picture(THREE, w, h, (c) => { c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, h); c.lineCap = 'round'; draw(c, w, h); });
    const LINE = 'rgba(201,143,90,', long = () => grain(512, 512, (c, w, h) => {      // lines along the board
      for (let i = 0; i < 9; i += 1) { const y = (i + 0.2 + rnd() * 0.6) * h / 9, a = 5 + rnd() * 9, f = rnd() * 6; c.strokeStyle = LINE + (0.1 + rnd() * 0.14) + ')'; c.lineWidth = 3 + rnd() * 3; c.beginPath(); const from = rnd() < 0.4 ? rnd() * 0.4 : 0, to = rnd() < 0.4 ? 1 - rnd() * 0.4 : 1; for (let x = from; x <= to; x += 0.02) c.lineTo(x * w, y + Math.sin(x * 5 + f) * a); c.stroke(); }
    });
    const rings = () => grain(512, 512, (c, w, h) => {                               // rings of the tree on a sawn end
      const x = w * (0.2 + rnd() * 0.6), y = h * (1.05 + rnd() * 0.3), f = rnd() * 6;
      for (let r = 70; r < 900; r += 44 + rnd() * 26) { c.strokeStyle = LINE + (0.3 + rnd() * 0.28) + ')'; c.lineWidth = 4 + rnd() * 4; c.beginPath(); for (let g = 0; g <= 6.3; g += 0.06) c.lineTo(x + Math.cos(g) * r * (1 + 0.025 * Math.sin(g * 3 + f)), y + Math.sin(g) * r * 0.86 * (1 + 0.025 * Math.sin(g * 4 + f))); c.stroke(); }
    });
    const E = 0.085;                                     // radius of the worn edges
    const lines = (g, q) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: q || INK, side: THREE.DoubleSide })); m.raycast = () => {}; m.userData.ink = true; return m; };
    // a drawn line round a flat outline, at height z
    function drawn(p, z, wide, colour) {
      const a = inset(p, -(wide || opt.ink) / 2), b = inset(p, (wide || opt.ink) / 2), v = [], idx = [], n = a.length;
      a.forEach((q, i) => v.push(q[0], q[1], z, b[i][0], b[i][1], z));
      for (let i = 0; i < n; i += 1) { const j = (i + 1) % n; idx.push(2 * i, 2 * i + 1, 2 * j, 2 * j, 2 * i + 1, 2 * j + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx); return lines(g, colour);
    }
    // turns the drawing side (x, y, +z) to a side of the block; at: distance of that side
    const faces = { front: [0, 0, 0], right: [0, 90, 0], left: [0, -90, 0], top: [-90, 0, 0] };
    const on = (side, at, y, build) => { const g = new THREE.Group(), out = new THREE.Group(); build(g); g.position.z = at; out.add(g); out.rotation.set(...faces[side].map((v) => v * PI / 180)); out.position.y = y; return out; };
    const body = (w, h, d, q) => { const m = soup((s) => s.put({ at: [0, h / 2, 0] }, () => s.box([w, h, d], E, WOOD, { n: 5 })), Object.assign({ map: long() }, q)); return m; };
    const paint = (p, colour, z, thick, r, edge) => { const g = new THREE.Group(); g.add(soup((s) => plate(THREE, s, p, [], z - 0.02, z + thick, r === undefined ? 0.008 : r, colour), edge ? {} : { line: false })); if (!edge) { g.add(drawn(p, z + 0.006, opt.ink * 0.8, WOOD_LINE)); return g; }
      // seen from far aside a line lying on the face is too thin: a sheet in the colour of the line looks out under the front edge instead
      const q = p.map(([x, y]) => [x + opt.ink * 0.35, y - (edge === 'top' ? opt.ink * 2.6 : opt.ink * 0.5)]), b = new THREE.BufferGeometry();
      b.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap(([x, y]) => [x, y, z + 0.005]), 3)); b.setIndex(THREE.ShapeUtils.triangulateShape(q.map((v) => new THREE.Vector2(...v)), []).flat()); g.add(lines(b, WOOD_LINE)); return g; };
    const sawn = (p, z) => {                             // bare wood with rings, flat on the body
      const tri = THREE.ShapeUtils.triangulateShape(p.map((q) => new THREE.Vector2(...q)), []), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), k = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0), g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p.flatMap((q) => [q[0], q[1], z]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.flatMap(() => [0, 0, 1]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(p.flatMap((q) => [(q[0] - x0) / k, (q[1] - y0) / k]), 2));
      const col = new THREE.Color(WOOD).toArray(); g.setAttribute('color', new THREE.Float32BufferAttribute(p.flatMap(() => col), 3)); g.setAttribute('gloss', new THREE.Float32BufferAttribute(p.map(() => 0), 1)); g.setIndex(tri.flat());
      return pen.draw(g, { map: rings(), line: false, cast: false, side: THREE.DoubleSide });
    };

    // ---------- pictures ----------
    const letter = (ch) => trace((c, N) => { c.font = '600 ' + N * 0.86 + 'px Kanit'; c.textAlign = 'center'; const m = c.measureText(ch); c.lineWidth = N * 0.028; const y = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, x = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2; c.fillText(ch, x, y); c.strokeText(ch, x, y); }, 0.92, 170);
    const TOOTH = [[0, 0.6], [0.13, 0.65], [0.26, 0.6], [0.315, 0.44], [0.29, 0.24], [0.235, 0.06], [0.2, -0.13], [0.145, -0.2], [0.09, -0.12], [0.055, 0.05], [0, 0.13], [-0.055, 0.05], [-0.09, -0.12], [-0.145, -0.2], [-0.2, -0.13], [-0.235, 0.06], [-0.29, 0.24], [-0.315, 0.44], [-0.26, 0.6], [-0.13, 0.65]];
    const smooth = (p, n) => { const l = T.spline(p.concat([p[0], p[1], p[2]])), m = p.length; return Array.from({ length: n }, (_, i) => l((1 + i / n * m) / (m + 2))); };   // closed
    const heart = trace((c, N) => { const k = N / 100; c.beginPath(); c.moveTo(0, 30 * k); c.bezierCurveTo(-48 * k, 2 * k, -36 * k, -30 * k, -16 * k, -28 * k); c.bezierCurveTo(-6 * k, -27 * k, 0, -20 * k, 0, -14 * k); c.bezierCurveTo(0, -20 * k, 6 * k, -27 * k, 16 * k, -28 * k); c.bezierCurveTo(36 * k, -30 * k, 48 * k, 2 * k, 0, 30 * k); c.lineWidth = 3 * k; c.fill(); c.stroke(); }, 0.84, 120)[0];
    const star = trace((c, N) => { const R = N * 0.32; c.beginPath(); for (let i = 0; i < 10; i += 1) { const g = i * PI / 5 - PI / 2, r = i % 2 ? R * 0.56 : R; c.lineTo(Math.cos(g) * r, Math.sin(g) * r + N * 0.02); } c.closePath(); c.lineWidth = N * 0.1; c.fill(); c.stroke(); }, 0.72, 150)[0];

    // ---------- blocks ----------
    // cube with a painted frame round a pale field; the letter is cut through the field down to a deep colour
    function cube(size, k, picture, q) {
      const w = size, z = w / 2, set = Object.assign({ side: 'sawn' }, q), g = new THREE.Group(), rim = 0.055, pw = w - 2 * rim, fr = 0.1 * w;
      g.add(soup((s) => s.put({ at: [0, w / 2, -0.08] }, () => s.box([w, w, w - 0.16], E, WOOD, { n: 5 })), { map: long() }));
      g.add(on('front', z - 0.08, w / 2, (f) => {
        f.add(soup((s) => plate(THREE, s, round(w, w, E), [round(w - 2 * fr, w - 2 * fr, 0.075)], -0.19, 0.08, 0.035, WOOD), {}));
        const frame = round(pw, pw, 0.075), hole = round(w - 2 * fr - 0.05, w - 2 * fr - 0.05, 0.085);
        f.add(soup((s) => plate(THREE, s, frame, [hole], 0.02, 0.094, 0.012, k[0]), { line: false }));
        f.add(drawn(frame, 0.0835, opt.ink * 0.8, WOOD_LINE), drawn(hole, 0.0945, opt.ink * 0.9, INK));
        picture(f, k);
      }));
      const p = round(pw, pw, 0.075);
      g.add(on('top', w - 0.002, 0, (f) => { f.position.y = 0; f.add(paint(p, k[3], 0, 0.012, 0.008, 'top')); }));
      g.add(on('right', z - 0.002, w / 2, (f) => { f.add(set.side === 'sawn' ? sawn(round(w - 2 * E * 0.8, w - 2 * E * 0.8, 0.05), 0.004) : paint(p, k[0], 0, 0.012)); }));
      g.userData = { w: w, h: w, d: w };
      return g;
    }
    const cut = (ch) => (f, k) => {
      const [outer, ...inner] = letter(ch), field = round(0.8, 0.8, 0.08);
      f.add(soup((s) => plate(THREE, s, field, [outer], -0.03, 0.052, 0.012, k[1], k[0]), { line: false }));
      inner.forEach((p) => f.add(soup((s) => plate(THREE, s, p, [], -0.03, 0.052, 0.012, k[1], k[0]), { line: false }), drawn(p, 0.0545, opt.ink, INK)));
      f.add(soup((s) => plate(THREE, s, field, [], -0.05, -0.02, 0.001, k[2]), { line: false }), drawn(outer, 0.0545, opt.ink, INK));
    };
    const raised = (shape, colour, more) => (f, k) => {
      f.add(soup((s) => plate(THREE, s, round(0.8, 0.8, 0.08), [], -0.03, 0.03, 0.002, k[1]), { line: false }));
      f.add(soup((s) => plate(THREE, s, shape, [], 0.02, 0.1, 0.022, colour), { line: false }), drawn(inset(shape, -opt.ink * 0.45), 0.079, opt.ink * 1.05, INK));
      if (more) more(f, k);
    };
    const dark = '#3B2A2A';
    const toothFace = (f) => f.add(soup((s) => {
      [-1, 1].forEach((q) => s.ball([0.026, 0.038, 0.012], dark, { nu: 14, nv: 10, warp: (p) => [p[0] + q * 0.09, p[1] + 0.09, p[2] + 0.1] }));
      s.tube([[-0.045, 0.045, 0.103], [0, 0.015, 0.105], [0.045, 0.045, 0.103]], 0.009, dark, { nu: 8, nv: 14 });
      [-1, 1].forEach((q) => s.ball([0.036, 0.026, 0.006], '#FF9DB2', { nu: 16, nv: 8, warp: (p) => [p[0] + q * 0.15, p[1] + 0.03, p[2] + 0.1] }));
    }, { line: false, receive: false }));

    // arch: a board with a door; the inside of the door is bare wood
    function arch(w, h, d, k, door) {
      const g = new THREE.Group(), r = door[0] / 2, up = door[1] - r, line = (o2) => { const p = [[r + o2, 0]]; for (let i = 0; i <= 28; i += 1) { const a = i / 28 * PI; p.push([Math.cos(a) * (r + o2), up + Math.sin(a) * (r + o2)]); } p.push([-r - o2, 0]); return p; };
      const L = w / 2, shape = (e, o2, y0) => {
        const p = [[r + o2, y0]], c = corners([[L - e, y0], [L - e, h - e], [-L + e, h - e], [-L + e, y0]], 0.07);
        return c.concat(line(o2).slice(1, -1).map(([x, y]) => [x, y]).reverse().map(([x, y]) => [x, Math.max(y, y0)]).reduce((a, q) => { a.push(q); return a; }, [[-r - o2, y0]]), p);
      };
      g.add(soup((s) => s.put({ at: [0, 0, -d / 2] }, () => s.plate(soften(even(shape(0, 0, 0), 320), 5), d, 0.04, WOOD, { side: WOOD })), {}));
      const face = soften(even(shape(0.055, 0.05, 0.075), 300), 4);
      g.add(on('front', d / 2 - 0.002, 0, (f) => { f.position.y = 0; f.add(paint(face, k[0], 0, 0.014)); }));
      const bow = [], a0 = r + 0.1, a1 = r + 0.19, y0 = 0.125;
      for (let i = 0; i <= 40; i += 1) { const a = i / 40 * PI; bow.push([Math.cos(a) * a1, up + Math.sin(a) * a1]); }
      bow.push([-a1, y0], [-a0, y0]);
      for (let i = 40; i >= 0; i -= 1) { const a = i / 40 * PI; bow.push([Math.cos(a) * a0, up + Math.sin(a) * a0]); }
      bow.push([a0, y0], [a1, y0]);
      if (a1 + up < h - 0.09) g.add(on('front', d / 2 + 0.012, 0, (f) => { f.position.y = 0; const b = soften(even(bow, 260), 3); f.add(soup((s) => plate(THREE, s, b, [], 0, 0.009, 0.004, k[1]), { line: false }), drawn(b, 0.0105, opt.ink * 0.75, k[2])); }));
      g.add(on('top', h - 0.002, 0, (f) => f.add(paint(round(w - 0.11, d - 0.11, 0.07), k[3], 0, 0.012, 0.008, 'top'))));
      g.add(on('right', L - 0.002, h / 2, (f) => f.add(sawn(round(d - 0.13, h - 0.13, 0.04), 0.004))));
      g.userData = { w: w, h: h, d: d };
      return g;
    }
    function plank(w, h, d, k) {
      const g = new THREE.Group();
      g.add(body(w, h, d));
      g.add(on('front', d / 2 - 0.002, h / 2, (f) => { f.add(paint(round(w - 0.1, h - 0.1, 0.06), k[0], 0, 0.012)); for (let i = -3; i <= 3; i += 1) { const p = round(0.11, 0.11, 0.054, i * 0.3, 0); f.add(soup((s) => plate(THREE, s, p, [], 0, 0.02, 0.004, k[1]), { line: false }), drawn(p, 0.0215, opt.ink * 0.75, k[2])); } }));
      g.add(on('top', h - 0.002, 0, (f) => f.add(paint(round(w - 0.1, d - 0.1, 0.07), k[3], 0, 0.012, 0.008, 'top'))));
      g.add(on('right', w / 2 - 0.002, h / 2, (f) => f.add(sawn(round(d - 0.12, h - 0.1, 0.05), 0.004))));
      g.userData = { w: w, h: h, d: d };
      return g;
    }
    function roof(w, h, d, k) {
      const g = new THREE.Group(), tri = (e) => corners([[-w / 2 + e * 2.1, e], [w / 2 - e * 2.1, e], [0, h - e * 1.5]], [0.06, 0.06, 0.07]);
      g.add(soup((s) => s.put({ at: [0, 0, -d / 2] }, () => s.plate(even(tri(0), 200), d, 0.045, WOOD, {})), {}));
      g.add(on('front', d / 2 - 0.002, 0, (f) => {
        f.add(paint(even(tri(0.055), 200), k[0], 0, 0.014));
        const hole = even([[-0.12, h * 0.2], [0.12, h * 0.2], ...Array.from({ length: 21 }, (_, i) => [Math.cos(i / 20 * PI) * 0.12, h * 0.36 + Math.sin(i / 20 * PI) * 0.12])], 90);
        f.add(soup((s) => plate(THREE, s, inset(hole, -0.045), [], 0, 0.018, 0.004, k[1]), { line: false }), drawn(inset(hole, -0.045), 0.0195, opt.ink * 0.75, k[2]));
        f.add(soup((s) => plate(THREE, s, hole, [], 0, 0.022, 0.002, k[2]), { line: false }), drawn(hole, 0.0235, opt.ink, INK));
      }));
      // painted right slope
      const a = Math.atan2(h, w / 2), l = Math.hypot(h, w / 2), slope = new THREE.Group(), in2 = new THREE.Group();
      in2.add(paint(round(d - 0.11, l - 0.2, 0.06), k[0], 0, 0.012, 0.008, true));
      const wide = d - 0.11, tall = l - 0.2, n = 4;            // rows of round tiles, cut in
      for (let row = 0; row < 3; row += 1) { const y = tall / 2 - (row + 1) * tall / 3.35, half2 = row % 2 ? 0.5 : 0, u = wide / n; for (let i = 0; i < n + (half2 ? 1 : 0); i += 1) { const cx = -wide / 2 + (i + 0.5 - half2) * u, v = [], idx = [], m = 14; for (let j = 0; j <= m; j += 1) { const a = PI + j / m * PI, x = T.clamp(cx + Math.cos(a) * u / 2, -wide / 2 + 0.012, wide / 2 - 0.012), t = opt.ink * 0.9; v.push(x, y + Math.sin(a) * u * 0.42, 0.016, x, y + Math.sin(a) * u * 0.42 - t, 0.016); if (j) idx.push(2 * j - 2, 2 * j - 1, 2 * j, 2 * j, 2 * j - 1, 2 * j + 1); } const g3 = new THREE.BufferGeometry(); g3.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g3.setIndex(idx); in2.add(lines(g3, k[2])); } }
      in2.rotation.y = PI / 2; slope.add(in2); slope.rotation.z = PI / 2 - a; slope.position.set(w / 4 - 0.004, h / 2 - 0.004, 0);
      g.add(slope);
      g.userData = { w: w, h: h, d: d };
      return g;
    }
    function drum(r, h, k, cap) {                        // cylinder, painted, bare rims; cap: a cone on it
      const g = new THREE.Group(), y0 = 0.05, y1 = h - 0.05;
      g.add(soup((s) => s.lathe([[0, h], [r - 0.03, h], [r - 0.008, h - 0.01], [r, h - 0.035], [r, 0.035], [r - 0.008, 0.01], [r - 0.03, 0], [0, 0]], WOOD, { straight: true, nu: 72, nv: 42, exact: true }), {}));
      g.add(soup((s) => s.lathe([[r, y1], [r + 0.012, y1 - 0.01], [r + 0.012, y0 + 0.01], [r, y0]], k[0], { straight: true, nu: 72, nv: 12, exact: true }), { mix: 0.7 }));
      if (cap) g.add(soup((s) => { s.lathe([[0, h + cap], [0.035, h + cap - 0.012], [r + 0.045, h + 0.055], [r + 0.05, h + 0.03], [r + 0.03, h], [0, h]], cap && k.cap ? k.cap : '#F0805F', { straight: true, nu: 72, nv: 40, exact: true }); }, {}));
      g.userData = { w: 2 * r, h: h + (cap || 0), d: 2 * r };
      return g;
    }
    function half(w, d, k) {                             // half round, like the piece cut out of the arch
      const g = new THREE.Group(), r = w / 2, sh = (e) => { const p = []; for (let i = 0; i <= 40; i += 1) { const a = i / 40 * PI; p.push([Math.cos(a) * (r - e), e + Math.sin(a) * (r - 2 * e)]); } return soften(even(p, 200), 14); };
      g.add(soup((s) => s.put({ at: [0, 0, -d / 2] }, () => s.plate(sh(0), d, 0.045, WOOD, { side: k[0] })), {}));
      g.add(on('front', d / 2 - 0.002, 0, (f) => {
        f.add(paint(sh(0.055), k[0], 0, 0.014));
        const bow = (a, b, colour, z) => { const p = []; for (let i = 0; i <= 40; i += 1) { const t = i / 40 * PI; p.push([Math.cos(t) * a, 0.056 + Math.sin(t) * a]); } for (let i = 40; i >= 0; i -= 1) { const t = i / 40 * PI; p.push([Math.cos(t) * b, 0.056 + Math.sin(t) * b]); } f.add(soup((s) => plate(THREE, s, p, [], 0, z, 0.002, colour), { line: false }), drawn(p, z + 0.001, opt.ink * 0.8, WOOD_LINE)); };
        bow(r * 0.68, r * 0.36, k[1], 0.018);
      }));
      g.userData = { w: w, h: r, d: d };
      return g;
    }
    function ball(r) {
      const map = T.picture(THREE, 1024, 512, (c, w, h) => { ['#F58C76', '#FFFDF6', '#FFCD54', '#FFFDF6', '#74C7B8', '#FFFDF6'].forEach((x, i) => { c.fillStyle = x; c.fillRect(i * w / 6, 0, w / 6 + 1, h); }); c.fillStyle = '#FFFDF6'; c.fillRect(0, 0, w, h * 0.09); c.strokeStyle = '#8A5238'; c.lineWidth = 7; for (let i = 0; i < 6; i += 1) { c.beginPath(); c.moveTo(i * w / 6, h * 0.09); c.lineTo(i * w / 6, h); c.stroke(); } c.lineWidth = 5; c.beginPath(); c.moveTo(0, h * 0.09); c.lineTo(w, h * 0.09); c.stroke(); });
      const g = new THREE.Group(), m = soup((s) => s.ball(r, '#FFFFFF', { nu: 72, nv: 48 }), { map: map, mix: 0 });
      m.rotation.set(0.75, 0.5, -0.45); m.position.y = r; g.add(m); g.userData = { w: 2 * r, h: 2 * r, d: 2 * r };
      return g;
    }

    const toothShape = smooth(TOOTH, 110).map(([x, y]) => [x * 0.86, (y - 0.225) * 0.71]);
    return {
      D: () => cube(1, C.coral, cut('D')), E1: () => cube(1, C.mint, cut('E')), N: () => cube(1, C.orange, cut('N')), T: () => cube(1, C.pink, cut('T'), { side: 'paint' }), E2: () => cube(1, C.yellow, cut('E')),
      arch: () => arch(1.7, 1.0, 1.06, C.mint, [0.82, 0.66]),
      star: () => cube(0.86, C.orange, raised(star, '#FFD75F')), half: () => half(0.8, 0.5, C.sky), ball: () => ball(0.33),
      plank: () => plank(2.3, 0.36, 1.05, C.orange),
      heart: () => cube(0.96, C.yellow, raised(heart, '#F0785F')), tooth: () => cube(0.96, C.pink, raised(toothShape, '#FFFFFF', toothFace)),
      bridge: () => arch(1.98, 0.94, 0.96, C.sky, [0.94, 0.6]),
      towerL: () => drum(0.2, 0.62, Object.assign([].concat(C.pink), { cap: '#74C7B8' }), 0.42), towerR: () => drum(0.2, 0.62, Object.assign([].concat(C.yellow), { cap: '#F0805F' }), 0.42),
      mint: () => cube(0.88, C.mint, raised(star, '#FFD75F')), roof: () => roof(1.3, 0.78, 0.92, C.coral),
    };
  }
  window.DenteBlocks = { make: make, trace: trace };
})();
