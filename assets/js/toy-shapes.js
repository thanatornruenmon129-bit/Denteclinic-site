// The toy teeth of the service pages (Phase 2, P2-A10): a chubby tooth with two soft humps and two short roots, the tooth prepared for a crown, the crown
// and the broken tooth. Classic script, no three.js in here: each shape is a formula (how far is this point from the surface: below 0 = inside), and
// mesh() walks over it and returns points, normals and triangles. So the shapes weigh a few KB instead of some hundred, and a test can measure them
// (build/tests/toy.test.mjs). A page that needs one more shape adds it: DenteToy.add('implant', field, [x0, y0, z0, x1, y1, z1]).
// Measures: the tooth is 10.7 wide (x), 12.6 high (y, its roots end at -3.1) and 8.6 deep (z); z points to the visitor.
(function (host) {
  'use strict';
  // ---------- joining: k = how round the seam is ----------
  const smin = (a, b, k) => { const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (b - a) / k)); return b * (1 - h) + a * h - k * h * (1 - h); };
  const smax = (a, b, k) => -smin(-a, -b, k);
  const ellipsoid = (x, y, z, cx, cy, cz, rx, ry, rz, n) => (Math.pow(Math.pow(Math.abs((x - cx) / rx), n) + Math.pow(Math.abs((y - cy) / ry), n) + Math.pow(Math.abs((z - cz) / rz), n), 1 / n) - 1) * Math.min(rx, ry, rz);
  const capsule = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)));
    const ux = x - ax - t * dx, uy = y - ay - t * dy, uz = z - az - t * dz;
    return Math.sqrt(ux * ux + uy * uy + uz * uz) - (ra + (rb - ra) * t);
  };

  // ---------- the shapes ----------
  const MARGIN = 2.3, GAP = 0.12;                      // where crown and tooth meet; the room between them everywhere
  const tooth = (x, y, z) => {
    const s = x < 0 ? -1 : 1;                          // both sides are the same; near the middle both count
    let f = ellipsoid(x, y, z, 0, 4.5, 0, 5.35, 4.05, 4.3, 2.6);
    for (let i = 0; i < 2; i += 1) {
      const e = i ? s : -s;
      f = smin(f, ellipsoid(x, y, z, e * 2.55, 7.2, 0, 2.75, 2.3, 3.3, 2.2), 1.3);
      f = smin(f, capsule(x, y, z, e * 2.45, 2, 0, e * 2.85, -1.5, 0, 2.5, 1.6), 1.7);
    }
    return smax(f, -capsule(x, y, z, 0, 10.1, -6, 0, 10.1, 6, 0.95, 0.95), 1.5);
  };
  // Prepared for a crown: below the margin the tooth itself, a round shoulder, and above it a core that grows narrower all the way up. So a crown
  // that comes straight down never touches it.
  const core = (x, y, z) => {
    const up = Math.max(0, y - MARGIN), rx = 4.15 - 0.17 * up, rz = 3.2 - 0.15 * up, n = 2.5;
    const side = (Math.pow(Math.pow(Math.abs(x) / rx, n) + Math.pow(Math.abs(z) / rz, n), 1 / n) - 1) * rz;
    const top = 7.15 - 0.2 * Math.exp(-x * x / 1.6) - 0.012 * z * z;
    return smax(smax(side, y - top, 1.3), 1.9 - y, 0.2);   // it begins inside the tooth, under the shoulder
  };
  const stump = (x, y, z) => smin(smax(tooth(x, y, z) + 0.1, y - MARGIN, 0.5), core(x, y, z), 0.45);
  const crown = (x, y, z) => smax(smax(tooth(x, y, z) - 0.1, MARGIN + GAP - y, 0.3), GAP - stump(x, y, z), 0.2);
  // Broken: a piece of the right half is gone. Three large teeth of the edge; the cut leans to the visitor, so its face is seen. The line of the cut is
  // softened (the mean of six points round each one): every ridge and valley is round, as on a toy.
  const BREAK = [[-1.9, 13], [-1.3, 8.6], [0.75, 5.1], [2.15, 7.35], [3.6, 3.5], [4.6, 5.3], [5.7, 2.9], [9, 2], [9, 13]], SOFT = [0, 1, 2, 3, 4, 5].map((i) => [0.27 * Math.cos(i * Math.PI / 3 + 0.3), 0.27 * Math.sin(i * Math.PI / 3 + 0.3)]);
  const line = (px, py) => {
    let d = Infinity, inside = false;
    for (let i = 0, j = BREAK.length - 1; i < BREAK.length; j = i, i += 1) {
      const a = BREAK[i], b = BREAK[j], ex = b[0] - a[0], ey = b[1] - a[1], wx = px - a[0], wy = py - a[1], t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey)));
      const qx = wx - ex * t, qy = wy - ey * t; d = Math.min(d, qx * qx + qy * qy);
      if ((a[1] > py) !== (b[1] > py) && px < (b[0] - a[0]) * (py - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
    }
    return (inside ? -1 : 1) * Math.sqrt(d);
  };
  const missing = (x, y, z) => {
    const px = x + 0.1 * z, py = y + 0.17 * z - 0.05 + 0.3 * Math.sin(0.55 * z + 0.9 * x); let sum = 0;
    for (const o of SOFT) sum += line(px + o[0], py + o[1]);
    return sum / SOFT.length * 0.94;
  };
  const broken = (x, y, z) => smax(tooth(x, y, z), -missing(x, y, z), 0.28);

  // inner: where the page may colour a second material (the face of the break), as the distance to its edge: above 0 = on it
  const SHAPES = {
    tooth: { field: tooth, box: [-6, -3.8, -5, 6, 10, 5] },
    stump: { field: stump, box: [-6, -3.8, -5, 6, 8, 5] },
    crown: { field: crown, box: [-6.2, 1.8, -5.2, 6.2, 10.2, 5.2] },
    broken: { field: broken, box: [-6, -3.8, -5, 6, 10, 5], inner: (x, y, z) => -missing(x, y, z) - tooth(x, y, z) },
  };

  // ---------- from formula to surface ----------
  // One point in every small cube the surface runs through, moved onto the surface; neighbours are joined. First large cubes, then small ones only
  // near the surface. A generator: it gives way after every small piece of work, so the page stays quick while a shape is made.
  function* walk(shape, step) {
    const f = shape.field, [x0, y0, z0] = shape.box, M = 4, n = [0, 1, 2].map((i) => Math.ceil((shape.box[i + 3] - shape.box[i]) / step / M) * M);
    const nx = n[0] + 1, ny = n[1] + 1, nz = n[2] + 1, val = new Float32Array(nx * ny * nz).fill(NaN), at = (i, j, k) => i + nx * (j + ny * k);
    const value = (i, j, k) => { const q = at(i, j, k); let v = val[q]; if (v !== v) { v = f(x0 + i * step, y0 + j * step, z0 + k * step); val[q] = v; } return v; };
    const reach = step * M * 1.25, cubes = [];
    for (let k = 0; k < n[2]; k += M) {
      for (let j = 0; j < n[1]; j += M) for (let i = 0; i < n[0]; i += M) if (Math.abs(f(x0 + (i + M / 2) * step, y0 + (j + M / 2) * step, z0 + (k + M / 2) * step)) < reach) cubes.push(i, j, k);
      yield;
    }
    const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], cells = [], E = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7], c = new Float64Array(8);
    for (let q = 0; q < cubes.length; q += 3) {
      for (let k = cubes[q + 2]; k < cubes[q + 2] + M; k += 1) for (let j = cubes[q + 1]; j < cubes[q + 1] + M; j += 1) for (let i = cubes[q]; i < cubes[q] + M; i += 1) {
        let inside = 0;
        for (let e = 0; e < 8; e += 1) { c[e] = value(i + (e & 1), j + (e >> 1 & 1), k + (e >> 2)); if (c[e] < 0) inside += 1; }
        if (inside === 0 || inside === 8) continue;
        let px = 0, py = 0, pz = 0, m = 0;
        for (let e = 0; e < 24; e += 2) {
          const a = E[e], b = E[e + 1]; if ((c[a] < 0) === (c[b] < 0)) continue;
          const t = c[a] / (c[a] - c[b]); m += 1;
          px += (a & 1) + t * ((b & 1) - (a & 1)); py += (a >> 1 & 1) + t * ((b >> 1 & 1) - (a >> 1 & 1)); pz += (a >> 2) + t * ((b >> 2) - (a >> 2));
        }
        id[at(i, j, k)] = pos.length / 3; cells.push(i, j, k);
        pos.push(x0 + (i + px / m) * step, y0 + (j + py / m) * step, z0 + (k + pz / m) * step);
      }
      if (q % 30 === 0) yield;
    }
    // onto the surface, and the direction it looks
    const count = pos.length / 3, nor = new Float32Array(count * 3), inner = shape.inner ? new Float32Array(count) : null, h = 0.02;
    for (let p = 0; p < count; p += 1) {
      let x = pos[p * 3], y = pos[p * 3 + 1], z = pos[p * 3 + 2];
      for (let turn = 0; turn < 3; turn += 1) {
        const a = f(x + h, y - h, z - h), b = f(x - h, y - h, z + h), d = f(x - h, y + h, z - h), e = f(x + h, y + h, z + h);
        const gx = (a - b - d + e) / (4 * h), gy = (-a - b + d + e) / (4 * h), gz = (-a + b - d + e) / (4 * h), g = gx * gx + gy * gy + gz * gz || 1, l = Math.sqrt(g);
        if (turn === 2) { nor[p * 3] = gx / l; nor[p * 3 + 1] = gy / l; nor[p * 3 + 2] = gz / l; break; }
        const off = Math.max(-step, Math.min(step, (a + b + d + e) / 4 / g)) * (turn ? 1 : 0.9);
        x -= gx * off; y -= gy * off; z -= gz * off;
      }
      pos[p * 3] = x; pos[p * 3 + 1] = y; pos[p * 3 + 2] = z;
      if (inner) inner[p] = shape.inner(x, y, z);
      if (p % 60 === 0) yield;
    }
    // every edge of the grid that goes through the surface joins the four cubes round it
    const idx = [], D = [1, nx, nx * ny], ring = [[1, 2], [2, 0], [0, 1]];
    for (let q = 0; q < cells.length; q += 3) {
      const base = at(cells[q], cells[q + 1], cells[q + 2]);
      for (let axis = 0; axis < 3; axis += 1) {
        const [u, v] = ring[axis]; if (!cells[q + u] || !cells[q + v]) continue;
        const a = val[base] < 0, b = val[base + D[axis]] < 0; if (a === b) continue;
        const p0 = id[base], p1 = id[base - D[u]], p2 = id[base - D[u] - D[v]], p3 = id[base - D[v]]; if (Math.min(p0, p1, p2, p3) < 0) continue;
        if (a) idx.push(p0, p1, p2, p0, p2, p3); else idx.push(p0, p2, p1, p0, p3, p2);
      }
    }
    return { position: new Float32Array(pos), normal: nor, index: count < 65536 ? new Uint16Array(idx) : new Uint32Array(idx), inner };
  }
  const mesh = (name, step) => { const w = walk(SHAPES[name], step); let r = w.next(); while (!r.done) r = w.next(); return r.value; };
  // The same in small pieces of some milliseconds, for a page somebody is using.
  const meshSoon = (name, step) => new Promise((done) => {
    const w = walk(SHAPES[name], step);
    const on = () => { const end = performance.now() + 7; let r = w.next(); while (!r.done && performance.now() < end) r = w.next(); if (r.done) done(r.value); else window.setTimeout(on, 0); };
    on();
  });
  host.DenteToy = Object.assign(host.DenteToy || {}, { mesh, meshSoon, field: (name) => SHAPES[name].field, add: (name, field, box, inner) => { SHAPES[name] = { field, box, inner }; }, join: { smin, smax, ellipsoid, capsule }, tooth: { MARGIN, GAP } });
}(typeof window === 'undefined' ? globalThis : window));
