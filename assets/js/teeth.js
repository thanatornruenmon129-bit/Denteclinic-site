// Teeth in code (Phase 2, P2-A1): 28 crowns, gum, plaster base, brackets, elastics and wire as plain number lists. Classic script,
// no library and no page needed (window.DenteTeeth), so that a check can run it in Node and the brushing game can use the same teeth.
// Lengths in millimetres. The crown measures follow the usual tables of dental anatomy (width, depth, height of each tooth).
//
// A tooth in its own space: x = away from the middle of the mouth, y = up to the biting edge (0 = neck, H = edge), z = out to the lip.
// A jaw in its own space: the biting plane at y = 0, teeth pointing up, z = front. Both jaws are built the same way; the scene turns the
// upper one over.
(function (root) {
  'use strict';

  const rad = Math.PI / 180;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const bell = (x, w) => Math.exp(-(x * x) / (w * w));

  // A soft curve through [x, y] pairs that never swings past them.
  function through(xs, ys) {
    const n = xs.length, m = new Array(n), d = [];
    for (let i = 0; i < n - 1; i += 1) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
    m[0] = d[0];
    m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i += 1) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return (x) => {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      let i = 0;
      while (x > xs[i + 1]) i += 1;
      const w = xs[i + 1] - xs[i], t = (x - xs[i]) / w, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * w * m[i] + (3 * t2 - 2 * t3) * ys[i + 1] + (t3 - t2) * w * m[i + 1];
    };
  }

  // ---------- the crowns ----------
  // Outline of a crown at a height h (0 = neck, 1 = edge): half width, front and back.
  const HS = [-0.55, 0, 0.15, 0.3, 0.5, 0.7, 0.85, 1];
  const A_FRONT = [0.30, 0.395, 0.435, 0.462, 0.486, 0.499, 0.5, 0.488];
  const A_LOWER = [0.27, 0.355, 0.385, 0.412, 0.447, 0.478, 0.495, 0.497];
  const A_EYE = [0.33, 0.39, 0.435, 0.468, 0.495, 0.498, 0.46, 0.40];
  const A_BACK = [0.33, 0.405, 0.445, 0.475, 0.498, 0.499, 0.478, 0.435];
  const F_BACK = [0.33, 0.43, 0.48, 0.5, 0.485, 0.445, 0.405, 0.35];
  const L_BACK = [-0.33, -0.42, -0.455, -0.485, -0.5, -0.475, -0.43, -0.365];
  const scale = (list, k) => list.map((v) => v * k);

  // Biting faces. A cusp is a blunt cone; where two of them meet, a groove stays.
  const cones = (list, pit) => (x, z) => {
    let top = -99;
    for (let i = 0; i < list.length; i += 1) {
      const c = list[i], dx = x - c[0], dz = z - c[1], v = c[2] - c[3] * (Math.sqrt(dx * dx + dz * dz + 0.55) - 0.74);
      const k = 0.16, d = clamp(0.5 + 0.5 * (v - top) / k, 0, 1);
      top = mix(top, v, d) + k * d * (1 - d);
    }
    for (let i = 0; i < pit.length; i += 1) top -= pit[i][2] * bell(x - pit[i][0], pit[i][3]) * bell(z - pit[i][1], pit[i][4] || pit[i][3]);
    return top;
  };
  const edge = (H, W, near, far) => (x) => {
    const half = W * 0.494, r = x < 0 ? near : far, over = Math.abs(x) - (half - r);
    const drop = over <= 0 ? 0 : r * (1 - Math.sqrt(Math.max(0, 1 - Math.min(1, over / r) * Math.min(1, over / r)))) * 0.92;
    return H - drop + 0.05 * Math.cos(x / W * 6 * Math.PI) - (x > 0 ? 0.05 * x : 0);
  };
  const point = (H, near, far) => (x) => H - (Math.sqrt(x * x + 0.5) - 0.7) * (x < 0 ? near : far);

  function crown(o) {
    const back = !!o.cusps;
    const c = {
      name: o.name, W: o.W, D: o.D, H: o.H, back: back,
      a: through(HS, scale(o.a, o.W)), f: through(HS, back ? scale(F_BACK, o.D) : o.f), l: through(HS, back ? scale(L_BACK, o.D) : o.l),
      nf: o.nf || 2.5, nl: o.nl || 2.1, narrow: o.narrow || 0, round: o.round, grooves: o.grooves || [], lobes: o.lobes || 0, wide: back ? 0.5 : 0.6,
      top: back ? cones(o.cusps, o.pit || []) : o.top, bracket: o.bracket, tube: !!o.tube, gum: o.gum || 0.55, papilla: o.papilla,
    };
    return c;
  }
  const CROWNS = {
    U1: crown({ name: 'U1', W: 8.6, D: 7, H: 10.4, a: A_FRONT, f: [2.1, 3.15, 3.6, 3.7, 3.5, 3.0, 2.5, 1.75], l: [-2.3, -3.2, -3.45, -2.95, -1.75, -0.75, -0.15, 0.3],
      top: edge(10.4, 8.6, 1.1, 2.0), narrow: 0.3, round: 0.5, lobes: 0.13, bracket: 4.7, papilla: 4.3 }),
    U2: crown({ name: 'U2', W: 6.7, D: 6, H: 9.2, a: A_FRONT, f: [1.8, 2.7, 3.1, 3.2, 3.0, 2.55, 2.05, 1.4], l: [-2.1, -2.8, -3.0, -2.6, -1.5, -0.65, -0.15, 0.2],
      top: edge(9.2, 6.7, 1.3, 2.3), narrow: 0.32, round: 0.45, lobes: 0.1, bracket: 4.15, papilla: 3.9 }),
    U3: crown({ name: 'U3', W: 7.7, D: 8, H: 10.3, a: A_EYE, f: [2.6, 3.6, 4.1, 4.3, 4.05, 3.35, 2.5, 1.35], l: [-2.9, -3.7, -3.9, -3.45, -2.4, -1.4, -0.7, -0.15],
      top: point(10.3, 0.5, 0.68), nf: 2.2, narrow: 0.34, round: 0.4, lobes: 0.12, bracket: 4.85, papilla: 3.8 }),
    U4: crown({ name: 'U4', W: 7.1, D: 9.2, H: 8.5, a: A_BACK, cusps: [[0.1, 2.75, 8.5, 0.62], [-0.5, -2.75, 7.6, 0.55]], pit: [[-1.7, 0, 0.35, 1.0], [1.7, 0, 0.35, 1.0]],
      nf: 2.2, narrow: 0.2, round: 0.75, lobes: 0.07, bracket: 4.3, papilla: 3.3 }),
    U5: crown({ name: 'U5', W: 7, D: 9.2, H: 7.9, a: A_BACK, cusps: [[0, 2.7, 7.9, 0.55], [-0.3, -2.7, 7.5, 0.52]], pit: [[-1.5, 0, 0.3, 1.0], [1.5, 0, 0.3, 1.0]],
      nf: 2.2, narrow: 0.14, round: 0.75, lobes: 0.06, bracket: 4.1, papilla: 3.0 }),
    U6: crown({ name: 'U6', W: 10.4, D: 11.2, H: 7.5, a: A_BACK, cusps: [[-2.35, 3.1, 7.4, 0.5], [2.35, 3.0, 7.1, 0.52], [-1.9, -2.9, 7.5, 0.42], [2.8, -3.2, 6.6, 0.5]],
      pit: [[-1.0, 0.7, 0.55, 1.3], [2.6, -0.3, 0.35, 0.9]], nf: 2.9, nl: 2.6, narrow: 0.06, round: 0.95, grooves: [[0.05, 1], [1.1, -1]], bracket: 3.8, tube: true, papilla: 2.7 }),
    U7: crown({ name: 'U7', W: 9.4, D: 10.8, H: 7.1, a: A_BACK, cusps: [[-2.1, 3.0, 7.0, 0.5], [2.0, 2.7, 6.6, 0.52], [-1.3, -2.9, 7.0, 0.44], [2.6, -2.8, 5.7, 0.5]],
      pit: [[-0.6, 0.5, 0.5, 1.2]], nf: 2.7, nl: 2.4, narrow: 0.12, round: 0.95, grooves: [[0, 1], [1.2, -1]], bracket: 3.35, tube: true, papilla: 2.4 }),
    L1: crown({ name: 'L1', W: 5.3, D: 6, H: 8.9, a: A_LOWER, f: [1.8, 2.55, 2.85, 2.85, 2.6, 2.2, 1.8, 1.15], l: [-2.2, -2.8, -2.95, -2.5, -1.6, -0.85, -0.35, 0.05],
      top: edge(8.9, 5.3, 0.7, 0.9), nf: 2.4, narrow: 0.34, round: 0.4, lobes: 0.07, bracket: 4.4, papilla: 3.7 }),
    L2: crown({ name: 'L2', W: 5.8, D: 6.3, H: 9.2, a: A_LOWER, f: [1.9, 2.65, 2.95, 2.95, 2.7, 2.25, 1.85, 1.2], l: [-2.3, -2.95, -3.1, -2.6, -1.7, -0.9, -0.4, 0.05],
      top: edge(9.2, 5.8, 0.75, 1.2), nf: 2.4, narrow: 0.34, round: 0.4, lobes: 0.08, bracket: 4.4, papilla: 3.7 }),
    L3: crown({ name: 'L3', W: 6.9, D: 7.6, H: 10.6, a: A_EYE, f: [2.5, 3.4, 3.8, 3.85, 3.55, 2.9, 2.1, 1.05], l: [-2.8, -3.5, -3.7, -3.25, -2.25, -1.35, -0.75, -0.25],
      top: point(10.6, 0.42, 0.62), nf: 2.2, narrow: 0.34, round: 0.4, lobes: 0.1, bracket: 4.7, papilla: 3.7 }),
    L4: crown({ name: 'L4', W: 7.1, D: 7.8, H: 8.6, a: A_BACK, cusps: [[-0.1, 1.55, 8.6, 0.62], [-0.3, -2.5, 6.1, 0.5]], pit: [[-1.6, -0.9, 0.3, 0.9], [1.6, -0.9, 0.35, 0.9]],
      nf: 2.2, narrow: 0.26, round: 0.7, lobes: 0.06, bracket: 4.3, papilla: 3.2 }),
    L5: crown({ name: 'L5', W: 7.2, D: 8.3, H: 8.0, a: A_BACK, cusps: [[0, 2.05, 8.0, 0.56], [-1.35, -2.4, 7.2, 0.52], [1.6, -2.4, 6.9, 0.54]], pit: [[0, -0.2, 0.4, 1.1]],
      nf: 2.3, narrow: 0.12, round: 0.75, lobes: 0.05, bracket: 4.1, papilla: 2.9 }),
    L6: crown({ name: 'L6', W: 11.1, D: 10.4, H: 7.5, a: A_BACK, cusps: [[-3.0, 2.45, 7.2, 0.5], [0.5, 2.6, 7.15, 0.5], [3.65, 1.7, 6.7, 0.52], [-2.5, -2.75, 7.5, 0.5], [2.2, -2.75, 7.35, 0.5]],
      pit: [[0, 0, 0.5, 1.5, 0.9]], nf: 2.9, nl: 2.7, narrow: 0.08, round: 0.9, grooves: [[-1.3, 1], [2.4, 1], [-0.1, -1]], bracket: 3.6, tube: true, papilla: 2.6 }),
    L7: crown({ name: 'L7', W: 10.4, D: 10.1, H: 7.1, a: A_BACK, cusps: [[-2.4, 2.5, 6.9, 0.5], [2.4, 2.4, 6.7, 0.5], [-2.3, -2.6, 7.1, 0.5], [2.3, -2.6, 6.9, 0.5]],
      pit: [[0, 0, 0.55, 1.2]], nf: 2.8, nl: 2.7, narrow: 0.08, round: 0.9, grooves: [[0, 1], [0, -1]], bracket: 3.5, tube: true, papilla: 2.4 }),
  };

  const cut = (c, h) => { const f = c.f(h), l = c.l(h); return { a: c.a(h), f: f, l: l, c: mix(l, f, c.wide) }; };
  // 1 on the wall of the crown, less inside, more outside; y below the biting face is not asked here.
  function reach(c, x, y, z) {
    const s = cut(c, clamp(y / c.H, -0.55, 1)), out = z > s.c, b = out ? s.f - s.c : s.c - s.l, n = out ? c.nf : c.nl, q = Math.abs(z - s.c) / b;
    const a = out ? s.a : s.a * (1 - c.narrow * Math.min(1, q));
    return Math.pow(Math.pow(Math.abs(x) / a, n) + Math.pow(q, n), 1 / n);
  }
  // How deep a point is inside a crown, in mm (0 or less: outside).
  function depth(c, x, y, z) {
    if (Math.abs(x) > c.W || Math.abs(z) > c.D || y > c.H + 0.5 || y < -0.55 * c.H) return -1;
    const r = reach(c, x, y, z);
    if (r >= 1) return (1 - r) * 2;
    return Math.min((1 - r) * Math.min(c.W, c.D) * 0.5, c.top(x, z) - c.round * Math.pow(r, 4) - y);
  }

  function normals(pos, idx) {
    const n = new Float32Array(pos.length);
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3;
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      n[a] += x; n[a + 1] += y; n[a + 2] += z; n[b] += x; n[b + 1] += y; n[b + 2] += z; n[c] += x; n[c + 1] += y; n[c + 2] += z;
    }
    for (let i = 0; i < n.length; i += 3) {
      const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
      n[i] /= l; n[i + 1] /= l; n[i + 2] /= l;
    }
    return n;
  }

  // The surface of a crown: rings from under the gum up to the rim, then in over the biting face.
  // info per point: height (0 neck, 1 edge) | how much light passes (thin edge) | how deep in a gap or groove.
  function crownMesh(c, around, up, inside) {
    const pos = [], info = [], idx = [];
    const at = (th, h) => {
      const s = cut(c, h), co = Math.cos(th), si = Math.sin(th), out = si >= 0, n = out ? c.nf : c.nl, q = Math.pow(Math.abs(si), 2 / n);
      const x = Math.sign(co) * Math.pow(Math.abs(co), 2 / n) * s.a * (out ? 1 : 1 - c.narrow * q);
      let z = s.c + (out ? q * (s.f - s.c) : -q * (s.c - s.l));
      if (out && c.lobes) z -= q * c.lobes * ease(0.25, 0.85, h) * (bell(x / c.W - 0.17, 0.09) + bell(x / c.W + 0.17, 0.09));
      for (let i = 0; i < c.grooves.length; i += 1) if ((c.grooves[i][1] > 0) === out) z -= Math.sign(si) * q * 0.42 * bell(x - c.grooves[i][0], 0.75) * ease(0.3, 1, h);
      return [x, z];
    };
    const rim = [];
    for (let i = 0; i < around; i += 1) {
      const th = i / around * 2 * Math.PI;
      let y = c.H, p;
      for (let k = 0; k < 5; k += 1) { p = at(th, y / c.H); y = c.top(p[0], p[1]) - c.round; }
      rim.push([p[0], y, p[1], th]);
    }
    for (let j = 0; j <= up; j += 1) {
      for (let i = 0; i < around; i += 1) {
        const y = mix(-0.4 * c.H, rim[i][1], Math.pow(j / up, 0.9)), h = y / c.H, p = at(rim[i][3], h);
        pos.push(p[0], y, p[1]);
        info.push(h, 0, 0);
      }
    }
    const mid = cut(c, 1).c;
    for (let j = 1; j <= inside; j += 1) {
      const r = 1 - j / inside;
      for (let i = 0; i < (j === inside ? 1 : around); i += 1) {
        const x = rim[i][0] * r, z = mid + (rim[i][2] - mid) * r, y = c.top(x, z) - c.round * Math.pow(r, 4);
        pos.push(x, y, z);
        info.push(y / c.H, 0, c.back ? 0.75 * ease(0.9, 2.6, c.H - y) : 0);
      }
    }
    const rings = up + inside;
    for (let j = 0; j < rings; j += 1) {
      for (let i = 0; i < around; i += 1) {
        const k = (i + 1) % around, a = j * around + i, b = j * around + k;
        if (j === rings - 1) idx.push(a, rings * around, b);
        else idx.push(a, a + around, b, b, a + around, b + around);
      }
    }
    const P = new Float32Array(pos), N = normals(P, idx), I = new Float32Array(info);
    for (let i = 0; i < I.length; i += 3) {
      I[i + 1] = c.back ? 0.3 * ease(0.8, 1, I[i]) : ease(0.62, 1, I[i]) * (0.65 + 0.35 * ease(0.1, 0.45, Math.abs(P[i]) / c.W));
      I[i + 2] = Math.max(I[i + 2], 1.25 * ease(0.4, 1, Math.abs(N[i])) * (1 - 0.7 * ease(0.65, 1, I[i])));
    }
    return { pos: P, nor: N, info: I, idx: idx };
  }

  // ---------- the two arches ----------
  function arch(points) {
    const all = points.slice(1).reverse().map((p) => [-p[0], p[1]]).concat(points), first = points.length - 1, xs = [], zs = [], len = [];
    const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    let sum = 0;
    for (let i = first; i < all.length; i += 1) {
      const a = all[i - 1], b = all[i], end = i === all.length - 1, c = end ? [2 * b[0] - a[0], 2 * b[1] - a[1]] : all[i + 1];
      const d = i < all.length - 2 ? all[i + 2] : [2 * c[0] - b[0], 2 * c[1] - b[1]];
      for (let k = 0; k < 24; k += 1) {
        const x = cat(a[0], b[0], c[0], d[0], k / 24), z = cat(a[1], b[1], c[1], d[1], k / 24);
        if (xs.length) sum += Math.hypot(x - xs[xs.length - 1], z - zs[zs.length - 1]);
        xs.push(x); zs.push(z); len.push(sum);
      }
    }
    // place on the arch at s mm from the middle (negative: the other side): x, z and the way out to the lip
    const place = (s) => {
      const v = Math.abs(s);
      let lo = 0, hi = len.length - 1;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (len[m] > v) hi = m; else lo = m; }
      const t = (v - len[lo]) / (len[hi] - len[lo]);
      return [mix(xs[lo], xs[hi], t), mix(zs[lo], zs[hi], t)];
    };
    return (s) => {
      const p = place(s), a = place(Math.abs(Math.abs(s) - 1.6)), b = place(Math.abs(s) + 1.6), ax = Math.abs(s) < 1.6 ? -a[0] : a[0];
      const tx = b[0] - ax, tz = b[1] - a[1], l = Math.hypot(tx, tz), side = s < 0 ? -1 : 1;
      return { x: side * p[0], z: p[1], nx: -side * tz / l, nz: tx / l };
    };
  }

  // Per tooth, from the middle outwards. Straight: height against the biting plane, crown out / in, crown leaning to the middle (degrees).
  // Crooked, added to it: out (mm), up (mm), turn, lean, tilt (degrees). [left side of the jaw space, other side].
  const JAWS = {
    upper: {
      teeth: ['U1', 'U2', 'U3', 'U4', 'U5', 'U6', 'U7'],
      arch: arch([[0, 0], [4.35, -0.35], [11.7, -3.0], [17.5, -8.3], [21.4, -14.8], [24.0, -21.4], [26.3, -29.8], [28.2, -39.2], [29.3, -46]]),
      straight: [[0.55, 9, 2], [0.05, 8, 4], [0.45, 1, 5], [0, -4, 1], [0, -4, 1], [-0.05, -5, 2], [-0.4, -6, 2]],
      crooked: [
        [[0.5, 0, 13, 4, 2], [-1.35, -0.3, -13, -4, -4], [1.35, -2.1, 4, 7, 5], [-0.5, 0, 13, 2, -2], [0.5, 0, -10, 0, 2], [0, 0, 4, 1, 0], [0, 0, 0, 0, 0]],
        [[0.1, -0.6, -11, -5, -2], [1.0, 0.1, 17, 6, 3], [0.9, -1.4, -14, -5, 2], [0.2, -0.3, 10, 3, 3], [-0.8, 0.1, -13, -2, -3], [0.2, 0, 4, 0, 0], [0, 0, 2, 0, 0]],
      ],
      vault: [-14.2, 4.2], floor: -17.6,
      base: [[0, 9.6], [21.6, 1.6], [36, -30], [36, -44], [29.5, -52.6]],
    },
    lower: {
      teeth: ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7'],
      arch: arch([[0, -2.5], [2.65, -2.6], [8.05, -3.9], [13.7, -7.4], [18.1, -13.1], [20.8, -19.7], [23.3, -28.5], [25.7, -39.1], [27, -46]]),
      straight: [[0.3, 3, 0], [0.3, 3, 1], [0.4, -3, 3], [0, -7, 2], [-0.05, -9, 2], [-0.1, -13, 3], [0, -14, 3]],
      crooked: [
        [[0.8, 0.3, -16, -3, 2], [-1.3, -0.2, 17, 5, -4], [0.8, -0.6, -6, 5, 4], [-0.2, 0, 9, 3, 0], [0.2, 0, -9, 0, 0], [0, 0, 3, 0, 0], [0, 0, 0, 0, 0]],
        [[-0.9, -0.1, 14, 4, -3], [0.8, 0.5, -17, -6, 3], [0.2, -0.4, 16, 3, 0], [0.4, 0, -12, 2, 2], [-0.6, 0, 10, 0, -2], [0, 0, -3, 0, 0], [0, 0, 0, 0, 0]],
      ],
      vault: [-14, 0.6], floor: -17.2,
      base: [[0, 6.6], [11.4, 4.9], [21.8, -3.8], [34, -32], [34, -44], [27.5, -52.6]],
    },
  };

  // Position of tooth k (0-6 one side, 7-13 the other) at slider t (0-1), standing at s on the arch, as 12 numbers:
  // three columns (x, y, z axis of the tooth) and the place. The front teeth start a little earlier than the back ones.
  function progress(k, t) { const i = k % 7, late = [0.02, 0.1, 0.16, 0.06, 0.12, 0, 0][i] + (k > 6 ? 0.05 : 0); return ease(0, 1, clamp((t - late) / 0.78, 0, 1)); }
  function pose(jaw, k, t, s) {
    const J = JAWS[jaw], i = k % 7, side = k > 6 ? -1 : 1, c = CROWNS[J.teeth[i]], st = J.straight[i], cr = J.crooked[k > 6 ? 1 : 0][i], q = 1 - progress(k, t);
    const p = J.arch(side * s), ry = cr[2] * q * rad, rx = (st[1] + cr[4] * q) * rad, rz = (st[2] + cr[3] * q) * rad;
    const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx), cz = Math.cos(rz), sz = Math.sin(rz);
    // turn · tilt · lean, as columns
    const R = [cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz, -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz, sy * cx, -sx, cy * cx];
    const piv = 0.45 * c.H, lx = -R[3] * piv, ly = piv - R[4] * piv - c.H + st[0] + cr[1] * q, lz = -R[5] * piv + cr[0] * q;
    const tx = side * p.nz, tz = -side * p.nx;                  // away from the middle
    const put = (a, b, d) => [tx * a + p.nx * d, b, tz * a + p.nz * d];
    const x = put(R[0], R[1], R[2]), y = put(R[3], R[4], R[5]), z = put(R[6], R[7], R[8]), o = put(lx, ly, lz);
    return [x[0], x[1], x[2], y[0], y[1], y[2], z[0], z[1], z[2], o[0] + p.x, o[1], o[2] + p.z];
  }
  const move = (m, x, y, z) => [m[0] * x + m[3] * y + m[6] * z + m[9], m[1] * x + m[4] * y + m[7] * z + m[10], m[2] * x + m[5] * y + m[8] * z + m[11]];
  const back = (m, x, y, z) => { const a = x - m[9], b = y - m[10], c = z - m[11]; return [m[0] * a + m[1] * b + m[2] * c, m[3] * a + m[4] * b + m[5] * c, m[6] * a + m[7] * b + m[8] * c]; };
  const turn = (m, x, y, z) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];

  // Places on the arch and the closing height come from teeth-fit.js (make-teeth-fit.mjs solves them, so that no tooth is inside another).
  function fitAt(fit, t) {
    const x = clamp(t, 0, 1) * (fit.length - 1), i = Math.min(fit.length - 2, Math.floor(x)), f = x - i;
    return fit[i].map((v, k) => {
      const a = fit[Math.max(0, i - 1)][k], b = fit[i + 1][k], c = fit[Math.min(fit.length - 1, i + 2)][k], m0 = (b - a) / 2, m1 = (c - v) / 2;
      return ((2 * f - 3) * f * f + 1) * v + ((f - 2) * f + 1) * f * m0 + (3 - 2 * f) * f * f * b + (f - 1) * f * f * m1;
    });
  }
  const poses = (jaw, fit, t) => fitAt(fit, t).map((s, k) => pose(jaw, k, t, s));

  // ---------- the gum ----------
  // One sheet: up the outer side, over the ridge (inside the teeth), down the inner side and on to the middle line of the mouth.
  // Its edge goes round every tooth: low in front of it, up into the gap between two. Every point hangs on its two nearest teeth, so
  // that the gum follows them.
  const ROWS = [0, 0.5, 1, 1.5, 2, 2.4, 2.8, 3.2, 3.6, 4, 4.3, 4.6, 4.85, 5.1, 5.4, 5.7, 6, 6.5, 7, 7.5, 8, 8.3, 8.6, 8.9, 9.15, 9.4, 9.7, 10, 10.4, 10.8, 11.3, 11.8, 12.4, 13, 13.7, 14.4, 15.2, 16];
  function gumMesh(jaw, fit) {
    const J = JAWS[jaw], S = fit[fit.length - 1], M = S.map((s, k) => pose(jaw, k, 1, s)), C = S.map((s, k) => CROWNS[J.teeth[k % 7]]);
    const order = [13, 12, 11, 10, 9, 8, 7, 0, 1, 2, 3, 4, 5, 6], where = order.map((k) => (k > 6 ? -S[k] : S[k]));
    const border = (n) => (n < 0 ? where[0] - C[order[0]].W / 2 : n > 12 ? where[13] + C[order[13]].W / 2 : (where[n] + C[order[n]].W / 2 + where[n + 1] - C[order[n + 1]].W / 2) / 2);
    const cols = [];
    const tail = 3.6, inner = 16;
    for (let q = -4; q < 0; q += 1) cols.push({ s: border(-1) + tail * q / 4, n: 0, f: 1, past: -q / 4 });
    for (let n = 0; n < 14; n += 1) {
      const a = border(n - 1), b = border(n);
      for (let i = 0; i < inner; i += 1) { const s = mix(a, b, i / inner), half = s < where[n] ? where[n] - a : b - where[n]; cols.push({ s: s, n: n, f: Math.abs(s - where[n]) / half, past: 0 }); }
    }
    for (let q = 0; q <= 4; q += 1) cols.push({ s: border(13) + tail * q / 4, n: 13, f: 1, past: q / 4 });

    const neck = (n) => M[order[n]][10] + 0.0, W = cols.length;
    const pap = (n) => (n < 0 ? neck(0) + 1.1 : n > 12 ? neck(13) + 1.1 : (neck(n) + neck(n + 1)) / 2 + (C[order[n]].papilla + C[order[n + 1]].papilla) / 2);
    cols.forEach((c) => {
      const p = J.arch(c.s), low = neck(c.n) + C[order[c.n]].gum, high = pap(c.s < where[c.n] ? c.n - 1 : c.n), v = Math.pow(c.f, 2.3);
      c.p = p;
      c.y = [mix(low, high, v), mix(low + 0.1, high - 0.5, v)].map((y) => y - 1.6 * c.past * c.past - 0.8 * c.past);
      // how far the teeth reach out and in at the height of the edge
      c.d = [1, -1].map((dir, side) => {
        let far = 0;
        for (let n = Math.max(0, c.n - 1); n <= Math.min(13, c.n + 1); n += 1) {
          const m = M[order[n]], cr = C[order[n]];
          for (let d = 7.5; d > far; d -= 0.3) {
            const at = (e) => { const l = back(m, p.x + dir * e * p.nx, c.y[side], p.z + dir * e * p.nz); return reach(cr, l[0], l[1], l[2]); };
            if (at(d) < 1) { let lo = d, hi = d + 0.3; for (let k = 0; k < 6; k += 1) { const mid = (lo + hi) / 2; if (at(mid) < 1) lo = mid; else hi = mid; } far = lo; break; }
          }
        }
        return far;
      });
    });
    const smooth = (get, set, times, r) => { for (let k = 0; k < times; k += 1) { const v = cols.map(get); cols.forEach((c, i) => { let a = 0, w = 0; for (let j = -r; j <= r; j += 1) { const u = v[clamp(i + j, 0, W - 1)], g = r + 1 - Math.abs(j); a += u * g; w += g; } set(c, a / w); }); } };
    [0, 1].forEach((k) => {
      cols.forEach((c) => { const wide = C[order[c.n]].D * 0.42; if (c.past) c.d[k] = wide * (0.95 * Math.sqrt(1 - 0.72 * c.past * c.past)); else c.d[k] = Math.max(c.d[k], wide * 0.36); });
      smooth((c) => c.y[k], (c, v) => { c.y[k] = v; }, 1, 1);
      cols.forEach((c) => { c.e = c.e || []; c.e[k] = c.d[k]; c.b = c.y[k]; });
      smooth((c) => c.d[k], (c, v) => { c.d[k] = Math.max(v, c.d[k] - 0.12); }, 1, 1);
      smooth((c) => c.e[k], (c, v) => { c.e[k] = v; }, 5, 7);   // the bone under it: only the large shape
      smooth((c) => c.b, (c, v) => { c.b = v; }, 4, 7);
      cols.forEach((c) => { c.e[k] *= 1 - 0.42 * c.past * c.past; c.cut = 1 - 0.5 * c.past * c.past; });
    });

    const zEnd = cols[0].p.z, pos = [], info = [], hang = [], stiff = [], idx = [], R = ROWS.length;
    const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
    cols.forEach((c) => {
      const root = 1 - ease(0.1, 0.95, c.f), F = c.d[0], L = c.d[1], f = c.e[0], l = c.e[1], a = c.y[0], b = c.y[1], y0 = J.floor;
      // [out (+) or in (-) from the arch, height]
      const P = [[f + 2.5 * c.cut, y0], [f + 2.45 * c.cut, y0 + 2.4], [f + (1.6 + 0.45 * root) * c.cut, a - 4.3], [mix(f, F, 0.6) + 1.05 + 0.3 * root, a - 2.3], [F + 0.72, a - 0.85], [F + 0.36, a - 0.12], [F - 0.1, a + 0.02], [F - 0.8, a - 0.5],
        [-L + 0.8, b - 0.5], [-L + 0.1, b + 0.02], [-L - 0.36, b - 0.12], [-L - 0.72, b - 0.85], [-l - 1.3, c.b - 2.6]];
      if (c.past) {
        const u = ease(0, 0.5, c.past), top = Math.min(a, b) + 0.5, wide = (F + L) / 2;
        [[5, 0.8, -0.75], [6, 0.52, -0.25], [7, 0.2, 0], [8, -0.2, 0], [9, -0.52, -0.25], [10, -0.8, -0.75], [4, 1.1, -1.7], [11, -1.1, -1.7]].forEach((q) => { P[q[0]] = [mix(P[q[0]][0], q[1] * wide, u), mix(P[q[0]][1], top + q[2], u)]; });
      }
      const front = J.arch(0).z - 13, zm = front + (c.p.z - J.arch(0).z) * (zEnd - front) / (zEnd - J.arch(0).z);
      const from = P[12], fx = c.p.x + from[0] * c.p.nx, fz = c.p.z + from[0] * c.p.nz, vy = J.vault[0] + J.vault[1] * bell(zm - J.arch(0).z, 17);
      const line = P.map((q) => [c.p.x + q[0] * c.p.nx, q[1], c.p.z + q[0] * c.p.nz]);
      [0.2, 0.55, 1].forEach((t, i) => line.push([mix(fx, 0, t), mix(from[1], vy, [0.6, 0.96, 1][i]), mix(fz, zm, t)]));
      const last = line[line.length - 1];
      line.push([-line[14][0], line[14][1], line[14][2]]);
      const get = (i) => line[clamp(i, 0, line.length - 1)];
      ROWS.forEach((r) => {
        const v = r * 15 / 16, i = Math.min(14, Math.floor(v)), t = v - i, q = [0, 1, 2].map((k) => (r === 16 ? last[k] : cat(get(i - 1)[k], get(i)[k], get(i + 1)[k], get(i + 2)[k], t)));
        const edgeY = v < 7.5 ? a : b, under = edgeY - q[1], rugae = jaw === 'upper' && v > 12.4 ? 0.16 * bell(q[2] + 14, 6) * Math.sin(q[2] * 1.9 + Math.abs(q[0]) * 0.5) * ease(12.4, 13.4, v) * ease(0.4, 3, Math.abs(q[0])) : 0;
        pos.push(q[0], q[1] + rugae, q[2]);
        info.push(under, v > 5.2 && v < 9.8 ? 1 : 0, c.f);
        // the hold of the teeth ends in the depth and towards the middle of the mouth
        const hold = ease(-8.5, -1, -under) * (v > 12 ? 1 - ease(12, 14, v) : 1), nb = clamp(c.s < where[c.n] ? c.n - 1 : c.n + 1, 0, 13), g = nb === c.n ? 0 : 0.5 * ease(0.25, 1.0, c.f);
        hang.push(order[c.n], (1 - g) * hold, order[nb], g * hold);
        stiff.push(ease(-3.6, -0.3, -under));
      });
    });
    // the back wall: the last section, pulled down to the base
    const close = (from) => {
      const start = pos.length / 3;
      for (let e = 1; e <= 5; e += 1) for (let r = 0; r < R; r += 1) {
        const o = (from * R + r) * 3, t = e / 5, g = Math.sin(t * Math.PI / 2);
        const wall = 1 - ease(10.5, 13, ROWS[r] * 15 / 16), pad = cols[from].p.x, fall = 1 - Math.cos(t * Math.PI / 2);
        pos.push(mix(pos[o], pad, 0.2 * wall * Math.sin(Math.min(1, t * 1.5) * Math.PI / 2) * Math.min(1, (pos[o + 1] - J.floor) / 6)), mix(pos[o + 1], J.floor, fall), pos[o + 2] - 2.2 * g);
        info.push(6, 0, 1);
        const h = (from * R + r) * 4;                                    // the wall goes along with the last tooth, less and less towards the base
        hang.push(hang[h], hang[h + 1] * (1 - fall), hang[h + 2], hang[h + 3] * (1 - fall));
        stiff.push(stiff[from * R + r] * (1 - t));
      }
      return start / R;
    };
    const quad = (a, b, flip) => { for (let r = 0; r < R - 1; r += 1) { const p = a * R + r, q = b * R + r; if (flip) idx.push(p, p + 1, q, p + 1, q + 1, q); else idx.push(p, q, p + 1, p + 1, q, q + 1); } };
    for (let i = 0; i < W - 1; i += 1) quad(i, i + 1, false);
    [[0, true], [W - 1, false]].forEach((e) => { const at = close(e[0]); for (let i = 0; i < 5; i += 1) quad(i ? at + i - 1 : e[0], at + i, e[1]); });
    const P = new Float32Array(pos), made = { idx: idx, cols: W };
    return { pos: P, nor: gumNormals(made, P), cols: W, info: new Float32Array(info), hang: hang, stiff: stiff, idx: idx };
  }
  // Normals of the gum: its two halves meet in the middle line of the mouth, where the surface is level from side to side.
  function gumNormals(gum, pos) {
    const n = normals(pos, gum.idx), R = ROWS.length;
    for (let i = R - 1; i < gum.cols * R; i += R) { const l = Math.hypot(n[i * 3 + 1], n[i * 3 + 2]) || 1; n[i * 3] = 0; n[i * 3 + 1] /= l; n[i * 3 + 2] /= l; }
    return n;
  }
  // The gum moved along with the teeth: straight and now are lists of poses.
  function gumFollow(gum, straight, now, out) {
    const move2 = straight.map((a, k) => { const b = now[k]; return [0, 1, 2].map((r) => [0, 1, 2].map((c) => b[r] * a[c] + b[3 + r] * a[3 + c] + b[6 + r] * a[6 + c])); });
    const P = gum.pos, H = gum.hang;
    const shift = straight.map((a, k) => { const p = move(now[k], 0, 2, 0), q = move(a, 0, 2, 0); return [p[0] - q[0], p[1] - q[1], p[2] - q[2]]; });
    for (let i = 0, h = 0, n3 = 0; i < P.length; i += 3, h += 4, n3 += 1) {
      const x = P[i], y = P[i + 1], z = P[i + 2], own = gum.stiff[n3], soft = 1 - own;
      let dx = 0, dy = 0, dz = 0;
      for (let k = 0; k < 4; k += 2) {
        const w = H[h + k + 1];
        if (!w) continue;
        const n = H[h + k], D = move2[n], a = straight[n], b = now[n], u = x - a[9], v = y - a[10], q = z - a[11];
        dx += w * (own * (D[0][0] * u + D[0][1] * v + D[0][2] * q + b[9] - x) + soft * shift[n][0]);
        dy += w * (own * (D[1][0] * u + D[1][1] * v + D[1][2] * q + b[10] - y) + soft * shift[n][1]);
        dz += w * (own * (D[2][0] * u + D[2][1] * v + D[2][2] * q + b[11] - z) + soft * shift[n][2]);
      }
      out[i] = x + dx; out[i + 1] = y + dy; out[i + 2] = z + dz;
    }
    return out;
  }

  // ---------- small parts: rounded boxes, tubes, the base ----------
  function join(parts) {
    const pos = [], nor = [], idx = [];
    parts.forEach((p) => { const n = pos.length / 3; Array.prototype.push.apply(pos, p.pos); Array.prototype.push.apply(nor, p.nor); p.idx.forEach((i) => idx.push(i + n)); });
    return { pos: new Float32Array(pos), nor: new Float32Array(nor), idx: idx };
  }
  // w, h, d at x, y, z; r = radius of the edges; shape(p) may bend it
  function box(w, h, d, r, x, y, z, shape) {
    const pos = [], idx = [], g = [-1, -0.88, -0.6, 0.6, 0.88, 1], n = g.length;
    const half = [w / 2, h / 2, d / 2];
    [[0, 1, 2], [1, 2, 0], [2, 0, 1]].forEach((ax) => [1, -1].forEach((s) => {
      const start = pos.length / 3;
      g.forEach((u) => g.forEach((v) => {
        const e = [0, 0, 0];
        e[ax[0]] = half[ax[0]] * s;
        [[ax[1], u], [ax[2], v]].forEach((q) => { const a = Math.abs(q[1]), in1 = half[q[0]] - r; e[q[0]] = Math.sign(q[1]) * (a > 0.61 ? in1 + r * (a - 0.6) / 0.4 : in1 * a / 0.6); });
        const c = e.map((k, i) => clamp(k, -half[i] + r, half[i] - r)), l = Math.hypot(e[0] - c[0], e[1] - c[1], e[2] - c[2]) || 1;
        let p = c.map((k, i) => k + (e[i] - k) / l * r);
        p = [p[0] + x, p[1] + y, p[2] + z];
        if (shape) shape(p);
        pos.push(p[0], p[1], p[2]);
      }));
      for (let i = 0; i < n - 1; i += 1) for (let j = 0; j < n - 1; j += 1) { const a = start + i * n + j, b = a + n; if (s > 0) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, a + 1, b, a + 1, b + 1, b); }
    }));
    return { pos: pos, nor: Array.from(normals(new Float32Array(pos), idx)), idx: idx };
  }
  // A round tube along points (closed = a ring). Writes into out when given, so that the wire can move without new memory.
  function tube(pts, r, sides, closed, out) {
    const n = pts.length, P = out ? out.pos : new Float32Array(n * sides * 3), N = out ? out.nor : new Float32Array(n * sides * 3);
    let ux = 0, uy = 1, uz = 0;
    for (let i = 0; i < n; i += 1) {
      const a = pts[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)], p = pts[i];
      let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2];
      const tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      if (closed) { ux = 0; uy = 0; uz = 1; }
      const d = ux * tx + uy * ty + uz * tz;
      ux -= d * tx; uy -= d * ty; uz -= d * tz;
      const ul = Math.hypot(ux, uy, uz) || 1;
      ux /= ul; uy /= ul; uz /= ul;
      const vx = ty * uz - tz * uy, vy = tz * ux - tx * uz, vz = tx * uy - ty * ux;
      for (let k = 0; k < sides; k += 1) {
        const th = k / sides * 2 * Math.PI, c = Math.cos(th), s = Math.sin(th), o = (i * sides + k) * 3;
        N[o] = c * ux + s * vx; N[o + 1] = c * uy + s * vy; N[o + 2] = c * uz + s * vz;
        P[o] = p[0] + r * N[o]; P[o + 1] = p[1] + r * N[o + 1]; P[o + 2] = p[2] + r * N[o + 2];
      }
    }
    if (out) return out;
    const idx = [];
    for (let i = 0; i < (closed ? n : n - 1); i += 1) for (let k = 0; k < sides; k += 1) {
      const a = i * sides + k, b = i * sides + (k + 1) % sides, c = ((i + 1) % n) * sides + k, d = ((i + 1) % n) * sides + (k + 1) % sides;
      idx.push(a, b, c, b, d, c);
    }
    return { pos: P, nor: N, idx: idx };
  }

  // Bracket: z = out from the tooth, the slot for the wire along x at z = SLOT.
  const SLOT = 1.28;
  function bracketMesh() {
    const bend = (p) => { p[2] -= 0.055 * p[0] * p[0]; };        // the pad lies on a round tooth
    const parts = [box(3.4, 3.2, 0.42, 0.18, 0, 0, 0.12, bend), box(2.9, 1.5, 0.8, 0.12, 0, 0, 0.55)];
    [-1, 1].forEach((x) => [-1, 1].forEach((y) => {
      parts.push(box(1.16, 1.14, 0.84, 0.3, x * 0.92, y * 0.95, 1.42, (p) => { const o = Math.max(0, p[1] * y - 0.8); p[2] -= o * o * 0.75; p[0] -= x * o * 0.12; }));
    }));
    parts.push(box(2.96, 0.5, 0.5, 0.08, 0, 0, 0.82));
    return join(parts);
  }
  function tubeMesh() {
    const bend = (p) => { p[2] -= 0.03 * p[0] * p[0]; };
    return join([box(4.6, 3.0, 0.42, 0.16, 0, 0, 0.12, bend), box(3.7, 1.7, 1.6, 0.42, 0, 0, 1.06), box(0.62, 1.5, 0.55, 0.2, -1.2, -1.2, 1.25), box(0.7, 0.5, 0.62, 0.2, -1.2, -1.85, 1.5)]);
  }
  // The elastic: under the four wings, over the wire on both sides.
  function elasticMesh() {
    const pts = [], n = 44;
    for (let i = 0; i < n; i += 1) {
      const th = i / n * 2 * Math.PI, c = Math.cos(th), s = Math.sin(th), x = Math.sign(c) * Math.pow(Math.abs(c), 0.62) * 1.7, y = Math.sign(s) * Math.pow(Math.abs(s), 0.72) * 1.36;
      pts.push([x, y, 0.92 + 0.78 * Math.pow(Math.abs(c), 5)]);
    }
    return tube(pts, 0.23, 10, true);
  }
  // Where the brackets sit: straight on the front of the tooth. The slot distances are evened out along the arch, so that the wire is a
  // calm curve when the teeth stand straight. Result per tooth: 12 numbers in the space of the tooth.
  function bracketSeats(jaw, fit) {
    const J = JAWS[jaw], S = fit[fit.length - 1], order = [13, 12, 11, 10, 9, 8, 7, 0, 1, 2, 3, 4, 5, 6];
    const M = S.map((s, k) => pose(jaw, k, 1, s)), seat = [], out = [];
    S.forEach((s, k) => {
      const c = CROWNS[J.teeth[k % 7]], y = c.H - c.bracket, z = c.f(y / c.H), dz = (c.f((y + 0.6) / c.H) - c.f((y - 0.6) / c.H)) / 1.2, l = Math.hypot(1, dz);
      const x0 = c.tube && c.grooves.length ? -1.3 : 0, q = (c.f(y / c.H) - cut(c, y / c.H).c), dip = q * (1 - Math.pow(1 - Math.pow(Math.abs(x0) / cut(c, y / c.H).a, c.nf), 1 / c.nf));
      seat[k] = { p: [x0, y, z - dip], n: [0, -dz / l, 1 / l] };
    });
    const slot = (k, d) => { const e = seat[k]; return move(M[k], e.p[0] + e.n[0] * d, e.p[1] + e.n[1] * d, e.p[2] + e.n[2] * d); };
    // distance of each slot from the middle line of the arch; a slot that lies deeper than its neighbours gets a thicker pad (as real ones do)
    const lift = order.map(() => 0), far = order.map((k) => { const q = slot(k, SLOT), a = J.arch(k > 6 ? -S[k] : S[k]); return (q[0] - a.x) * a.nx + (q[2] - a.z) * a.nz; });
    for (let n = 0; n < 200; n += 1) for (let i = 1; i < 13; i += 1) {
      const want = (far[i - 1] + lift[i - 1] + far[i + 1] + lift[i + 1]) / 2 - 0.06;
      lift[i] = clamp(Math.max(lift[i], want - far[i]), 0, 1.1);
    }
    const pts = order.map((k, i) => slot(k, SLOT + lift[i]));
    order.forEach((k, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(13, i + 1)], w = k > 6 ? -1 : 1, e = seat[k], m = M[k];
      const t = [(b[0] - a[0]) * w, (b[1] - a[1]) * w, (b[2] - a[2]) * w], lt = [0, 3, 6].map((q) => t[0] * m[q] + t[1] * m[q + 1] + t[2] * m[q + 2]);   // along the wire, in the space of the tooth
      const dn = lt[0] * e.n[0] + lt[1] * e.n[1] + lt[2] * e.n[2], x = lt.map((v, q) => v - dn * e.n[q]), l = Math.hypot(x[0], x[1], x[2]);
      // square on the tooth and in line with the wire (the tilt a real bracket has built in)
      const ux = x.map((v) => v / l), ul = Math.hypot(ux[0], ux[1], ux[2]), X = ux.map((v) => v / ul), Z0 = e.n, d = X[0] * Z0[0] + X[1] * Z0[1] + X[2] * Z0[2];
      let Z = [Z0[0] - d * X[0], Z0[1] - d * X[1], Z0[2] - d * X[2]];
      const zl = Math.hypot(Z[0], Z[1], Z[2]);
      Z = Z.map((v) => v / zl);
      const Y = [Z[1] * X[2] - Z[2] * X[1], Z[2] * X[0] - Z[0] * X[2], Z[0] * X[1] - Z[1] * X[0]];
      out[k] = { m: X.concat(Y, Z, [e.p[0] + e.n[0] * lift[i], e.p[1] + e.n[1] * lift[i], e.p[2] + e.n[2] * lift[i]]), lift: lift[i] };
    });
    return out;
  }
  // m (tooth in the jaw) · b (bracket on the tooth)
  function times(m, b) {
    const x = turn(m, b[0], b[1], b[2]), y = turn(m, b[3], b[4], b[5]), z = turn(m, b[6], b[7], b[8]), o = move(m, b[9], b[10], b[11]);
    return [x[0], x[1], x[2], y[0], y[1], y[2], z[0], z[1], z[2], o[0], o[1], o[2]];
  }
  // The wire: straight inside each slot, a springy curve from one to the next. Where the corner of a tooth stands in its way it bows out.
  const WIRE = 0.27;                                // half its thickness
  function wirePoints(jaw, now, seats, step) {
    const order = [13, 12, 11, 10, 9, 8, 7, 0, 1, 2, 3, 4, 5, 6], ends = [], pts = [];
    order.forEach((k) => {
      const m = times(now[k], seats[k].m), w = k > 6 ? -1 : 1, half = CROWNS_TUBE[k % 7] ? 1.9 : 1.5, c = move(m, 0, 0, SLOT);
      const d = [m[0] * w, m[1] * w, m[2] * w];
      ends.push([c.map((v, i) => v - d[i] * half), c.map((v, i) => v + d[i] * half), d]);
    });
    const first = ends[0], last = ends[13];
    pts.push(first[0].map((v, i) => v - first[2][i] * 0.7));
    for (let n = 0; n < 14; n += 1) {
      const e = ends[n];
      pts.push(e[0], e[0].map((v, i) => (v + e[1][i]) / 2), e[1]);
      if (n === 13) break;
      const f = ends[n + 1], l = Math.hypot(f[0][0] - e[1][0], f[0][1] - e[1][1], f[0][2] - e[1][2]);
      const span = [], two = [order[n], order[n + 1]], out = [now[two[0]][6] + now[two[1]][6], now[two[0]][8] + now[two[1]][8]], ol = Math.hypot(out[0], out[1]);
      for (let k = 1; k < step; k += 1) {
        const t = k / step, t2 = t * t, t3 = t2 * t;
        span.push([0, 1, 2].map((i) => (2 * t3 - 3 * t2 + 1) * e[1][i] + (t3 - 2 * t2 + t) * l * e[2][i] + (3 * t2 - 2 * t3) * f[0][i] + (t3 - t2) * l * f[2][i]));
      }
      for (let turn3 = 0; turn3 < 4; turn3 += 1) {
        let need = 0;
        span.forEach((p, k) => two.forEach((w) => {
          const q = back(now[w], p[0], p[1], p[2]), d = depth(CROWNS[JAWS[jaw].teeth[w % 7]], q[0], q[1], q[2]) + WIRE + 0.05;
          if (d > 0) need = Math.max(need, d / Math.sin((k + 1) / step * Math.PI));
        }));
        if (!need) break;
        span.forEach((p, k) => { const s = need * Math.sin((k + 1) / step * Math.PI); p[0] += out[0] / ol * s; p[2] += out[1] / ol * s; });
      }
      Array.prototype.push.apply(pts, span);
    }
    pts.push(last[1].map((v, i) => v + last[2][i] * 0.7));
    return pts;
  }
  const CROWNS_TUBE = [false, false, false, false, false, true, true];

  // The plaster base of a study model: straight cut sides, soft edges.
  function baseMesh(jaw, high) {
    const half = JAWS[jaw].base, all = half.concat(half.slice(1).reverse().map((p) => [-p[0], p[1]])), n = all.length, line = [];
    all.forEach((p, i) => {
      const a = all[(i + n - 1) % n], b = all[(i + 1) % n], r = i ? 3.2 : 5, la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      const s = [p[0] + (a[0] - p[0]) / la * r, p[1] + (a[1] - p[1]) / la * r], e = [p[0] + (b[0] - p[0]) / lb * r, p[1] + (b[1] - p[1]) / lb * r];
      for (let k = 0; k <= 7; k += 1) { const t = k / 7; line.push([(1 - t) * (1 - t) * s[0] + 2 * t * (1 - t) * p[0] + t * t * e[0], (1 - t) * (1 - t) * s[1] + 2 * t * (1 - t) * p[1] + t * t * e[1]]); }
    });
    const m = line.length, y1 = JAWS[jaw].floor + 0.9, y0 = y1 - high, cz = -22, pos = [], idx = [];
    const rings = [[1, y1], [1, y1], [0.55, y1 - 0.08], [0.18, y1 - 0.35], [0, y1 - 0.9], [0, y1 - 1.6], [0, y0 + 1.6], [0, y0 + 0.9], [0.18, y0 + 0.35], [0.55, y0 + 0.08], [1, y0], [1, y0]];
    rings.forEach((g) => line.forEach((p, i) => {
      const a = line[(i + m - 1) % m], b = line[(i + 1) % m], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      pos.push(p[0] + g[0] * (b[1] - a[1]) / l, g[1], p[1] - g[0] * (b[0] - a[0]) / l);
    }));
    for (let r = 1; r < rings.length - 2; r += 1) for (let i = 0; i < m; i += 1) { const a = r * m + i, b = r * m + (i + 1) % m; idx.push(a, a + m, b, b, a + m, b + m); }
    const top = pos.length / 3;
    pos.push(0, y1, cz, 0, y0, cz);
    for (let i = 0; i < m; i += 1) { const j = (i + 1) % m, e = (rings.length - 1) * m; idx.push(top, i, j, top + 1, e + j, e + i); }
    const P = new Float32Array(pos);
    return { pos: P, nor: normals(P, idx), idx: idx, line: line, bottom: y0 };
  }

  root.DenteTeeth = {
    CROWNS: CROWNS, JAWS: JAWS, SLOT: SLOT, WIRE: WIRE, crownMesh: crownMesh, depth: depth, pose: pose, poses: poses, fitAt: fitAt, move: move, back: back, times: times, normals: normals,
    gumMesh: gumMesh, gumFollow: gumFollow, gumNormals: gumNormals, bracketMesh: bracketMesh, tubeMesh: tubeMesh, elasticMesh: elasticMesh, bracketSeats: bracketSeats, wirePoints: wirePoints, tube: tube, baseMesh: baseMesh,
    ease: ease, clamp: clamp, mix: mix,
  };
})(typeof window === 'undefined' ? globalThis : window);
