// The clinic's play corner as a doll's house (Phase 2, P2-A3): two walls and a floor on a round base, with the things from the real corner
// (assets/img/about-kids-669.webp): the teal sign with the crowned tooth, the pink slide, the yellow bouncing caterpillar, the mat with roads,
// the shelf. No frames, papers or faces from the photo. Units: a child is about 1.2 high. x to the right wall's far end, z to the visitor's left.
(function () {
  'use strict';
  const T = window.DenteToon, mix = T.mix, ease = T.ease, TAU = Math.PI * 2;
  const HALF = 1.7, HIGH = 2.4, SLIDE = { x: -0.32, z: 0.16, wide: 0.42 };   // z: the whole slide stands this far in front of its own numbers
  // the bed of the slide from the top to its flat end: [z, y]
  const BED = T.spline([[-1.0, 0.93], [-0.84, 0.9], [-0.56, 0.7], [-0.22, 0.42], [0.12, 0.21], [0.42, 0.125], [0.74, 0.11]]);
  // the road round which the car is pushed: a rounded square, t from 0 to 1 → [x, z]
  const LOOP = { x: 0.74, z: 0.62, a: 0.52, b: 0.6 };
  const road = (t) => { const g = t * TAU, c = Math.cos(g), s = Math.sin(g), n = 2 / 3.4; return [LOOP.x + LOOP.a * Math.sign(c) * Math.pow(Math.abs(c), n), LOOP.z + LOOP.b * Math.sign(s) * Math.pow(Math.abs(s), n)]; };
  const MAT = { x: 0.1, z: 0.12, w: 3.0, d: 2.9 };

  const round = (w, h, r, n) => {                    // rounded rectangle, as points
    const out = [], k = n || 9;
    [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([x, y, q]) => { for (let i = 0; i <= k; i += 1) { const a = (q + i / k) * Math.PI / 2; out.push([x * (w / 2 - r) + Math.cos(a) * r, y * (h / 2 - r) + Math.sin(a) * r]); } });
    return out;
  };
  const smooth = (points, n) => { const loop = points.concat([points[0]]), f = T.spline([points[points.length - 1]].concat(loop, [points[1]])), out = [], k = points.length + 2; for (let i = 0; i < n; i += 1) out.push(f((1 + i / n * points.length) / k)); return out; };

  // ---------- drawings ----------
  function drawMat(c, w, h) {
    const X = (x) => (x - MAT.x + MAT.w / 2) / MAT.w * w, Y = (z) => (z - MAT.z + MAT.d / 2) / MAT.d * h, u = w / MAT.w;
    c.fillStyle = '#FBF4E4'; c.fillRect(0, 0, w, h);
    c.lineJoin = 'round'; c.lineCap = 'round';
    const spot = (x, z, a, b, colour) => { c.fillStyle = colour; c.beginPath(); c.ellipse(X(x), Y(z), a * u, b * u, 0, 0, 7); c.fill(); };
    spot(0.74, 0.62, 0.34, 0.41, '#DDEBCB'); spot(-0.95, -0.75, 0.4, 0.3, '#DDEBCB'); spot(1.15, -0.62, 0.3, 0.24, '#DDEBCB'); spot(-0.2, 1.3, 0.5, 0.16, '#DDEBCB');
    const roads = [
      () => { for (let i = 0; i <= 90; i += 1) { const p = road(i / 90); c[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1])); } },
      () => { c.moveTo(X(0.22), Y(0.62)); c.bezierCurveTo(X(-0.1), Y(0.62), X(-0.05), Y(1.22), X(-0.5), Y(1.22)); c.lineTo(X(-1.7), Y(1.22)); },
      () => { c.moveTo(X(1.26), Y(0.62)); c.lineTo(X(1.8), Y(0.62)); },
      () => { c.moveTo(X(0.74), Y(0.02)); c.lineTo(X(0.74), Y(-1.6)); },
      () => { c.moveTo(X(0.74), Y(-0.95)); c.lineTo(X(-1.7), Y(-0.95)); },
      () => { c.moveTo(X(0.74), Y(-0.28)); c.lineTo(X(1.8), Y(-0.28)); },
    ];
    [['#8DB09D', 0.225], ['#A9C8B4', 0.19]].forEach(([colour, wide]) => roads.forEach((r) => { c.strokeStyle = colour; c.lineWidth = wide * u; c.beginPath(); r(); c.stroke(); }));
    c.setLineDash([0.05 * u, 0.055 * u]); c.strokeStyle = '#FFFDF4'; c.lineWidth = 0.014 * u;
    roads.forEach((r) => { c.beginPath(); r(); c.stroke(); });
    c.setLineDash([]);
    const house = (x, z, s, wall, roof) => {
      const a = X(x), b = Y(z), k = s * u;
      c.strokeStyle = '#A56B4C'; c.lineWidth = 0.011 * u;
      c.fillStyle = wall; c.beginPath(); c.rect(a - 0.5 * k, b - 0.1 * k, k, 0.62 * k); c.fill(); c.stroke();
      c.fillStyle = roof; c.beginPath(); c.moveTo(a - 0.64 * k, b - 0.1 * k); c.lineTo(a, b - 0.62 * k); c.lineTo(a + 0.64 * k, b - 0.1 * k); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#FFFDF4'; c.fillRect(a - 0.34 * k, b + 0.06 * k, 0.2 * k, 0.2 * k); c.fillRect(a + 0.14 * k, b + 0.06 * k, 0.2 * k, 0.2 * k);
      c.fillStyle = '#A56B4C'; c.fillRect(a - 0.08 * k, b + 0.24 * k, 0.17 * k, 0.28 * k);
    };
    const tree = (x, z, s, colour) => { c.fillStyle = '#A56B4C'; c.fillRect(X(x) - 0.012 * u, Y(z), 0.024 * u, 0.09 * u); [[0, -0.05, 0.075], [-0.045, 0, 0.055], [0.045, 0, 0.055]].forEach(([p, q, r]) => spot(x + p * s, z + q * s, r * s, r * s, colour)); };
    house(0.66, 0.5, 0.24, '#FFD9A8', '#F0805F'); house(0.88, 0.8, 0.2, '#CFE6EE', '#F2B04A');
    house(0.34, -0.3, 0.22, '#FFE3A6', '#79B5A8'); house(1.2, -0.66, 0.24, '#FFD3CB', '#7FA9CC'); house(-1.05, 0.55, 0.2, '#CFE6EE', '#F0805F');
    house(0.16, 1.36, 0.2, '#FFD3CB', '#F2B04A'); house(1.42, 1.3, 0.2, '#FFE3A6', '#F0805F');
    [[0.58, 0.82, 1], [0.92, 0.42, 1], [1.46, 0.86, 1.1], [1.45, 0.05, 1], [0.12, 0.3, 1], [0.36, -0.68, 1], [-1.1, -0.65, 1.2], [-0.7, -0.72, 1], [-0.25, 1.42, 1], [-0.9, 1.44, 1], [0.8, 1.42, 1], [1.02, -1.15, 1], [0.1, -1.2, 0.9]].forEach(([x, z, s], i) => tree(x, z, s, ['#8CC29A', '#F5B870', '#A6CF8F'][i % 3]));
  }
  function drawWood(c, w, h) {
    c.fillStyle = '#EDBE90'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i += 1) {
      const y = i * h / 9;
      c.fillStyle = ['#EDBE90', '#E9B685', '#F1C69B'][(i * 2) % 3]; c.fillRect(0, y, w, h / 9);
      c.strokeStyle = '#C98F62'; c.lineWidth = h / 420; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); const x = ((i * 0.37 + 0.2) % 1) * w; c.moveTo(x, y); c.lineTo(x, y + h / 9); c.stroke();
    }
  }
  function drawName(c, w, h) {
    const word = 'Dent\u00e9 Clinic', font = '600 ' + Math.round(h * 0.42) + 'px Mali, Kanit, cursive';
    c.font = font; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
    const all = c.measureText(word).width, R = w * 0.92;
    [[h * 0.13, '#FFFFFF', 0], [h * 0.022, '#3B2A2A', 1]].forEach(([wide, colour, fill]) => {
      let x = -all / 2;
      for (const ch of word) {
        const s = c.measureText(ch).width, a = (x + s / 2) / R;
        c.save(); c.translate(w / 2 + Math.sin(a) * R, h * 0.62 - (1 - Math.cos(a)) * R + h * 0.12); c.rotate(-a); c.transform(1, 0, -0.14, 1, 0, 0);
        c.strokeStyle = colour; c.lineWidth = wide; c.strokeText(ch, 0, 0); if (fill) { c.fillStyle = colour; c.fillText(ch, 0, 0); }
        c.restore();
        x += s;
      }
    });
  }

  function build(THREE, pen, detail) {
    const all = new THREE.Group(), soup = (fn, q) => { const s = T.Soup(THREE, detail); fn(s); return pen.draw(s.done(), q); }, group = (parent) => { const g = new THREE.Group(); (parent || all).add(g); return g; };
    const flat = (w, h, map, at, turn, q) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial(Object.assign({ map: map, transparent: true, depthWrite: false }, q))); m.position.fromArray(at); m.rotation.y = turn || 0; m.raycast = () => {}; return m; };
    const top = (w, d, x, y, z, map) => { const s = T.Soup(THREE); s.sheet(1, 1, (u, v) => [x + (u - 0.5) * w, y, z + (v - 0.5) * d], '#FFFFFF', { exact: true, flip: false }); const m = pen.draw(s.done(), { map: map, line: false, cast: false, side: THREE.DoubleSide }); m.geometry.attributes.normal.array.forEach((_, i, a) => { a[i] = i % 3 === 1 ? 1 : 0; }); return m; };

    // ---------- base, floor, walls ----------
    all.add(soup((s) => {
      s.lathe([[0, -0.1], [2.3, -0.1], [2.47, -0.11], [2.54, -0.17], [2.54, -0.24], [2.47, -0.3], [2.3, -0.31], [0, -0.31]], '#FFF4E3', { nu: 96, nv: 40, straight: true, exact: true });
      s.box([HALF * 2 + 0.2, 0.12, HALF * 2 + 0.2], 0.035, '#F3BE90');
    }, { cast: false }));
    all.children[0].position.y = -0.0; all.children[0].children[0].material = pen.line({ mix: 0.3 });
    const floor = top(HALF * 2 + 0.13, HALF * 2 + 0.13, 0, 0.061, 0, T.picture(THREE, 512, 512, drawWood));
    all.add(floor);
    const walls = soup((s) => {
      // the walls get lower towards their free ends in a soft step, like a cut-open doll's house
      // (two points close together at each corner: so the light turns there and nowhere else)
      const end = HALF + 0.05, back = -HALF - 0.12, line = [[back, 0.03], [back, 0], [back + 0.03, 0], [end - 0.03, 0], [end, 0], [end, 0.03], [end, HIGH * 0.66]], n = 22;
      for (let i = 0; i <= n; i += 1) { const x = mix(HALF + 0.05, 0.4, i / n), t = (HALF + 0.05 - x) / (HALF - 0.35); line.push([x, HIGH * (0.7 + 0.3 * Math.pow(Math.sin(t * Math.PI / 2), 0.8))]); }
      line.push([0.3, HIGH + 0.004], [back + 0.03, HIGH + 0.03], [back, HIGH + 0.03], [back, HIGH]);
      const wall = (colour, side) => s.plate(line, 0.12, 0.012, colour, { side: side });
      s.put({ at: [0, 0, -HALF - 0.12] }, () => wall('#FFF3E2', '#FFFBF3'));
      s.put({ at: [-HALF, 0, 0], turn: [0, -90, 0], size: [1, 1, 1] }, () => wall('#FFF9EF', '#FFFBF3'));
      s.put({ at: [0.02, 0.13, -HALF + 0.012] }, () => s.box([HALF * 2, 0.13, 0.035], 0.014, '#F9BFCF', { n: 2 }));
      s.put({ at: [-HALF + 0.012, 0.13, 0.02] }, () => s.box([0.035, 0.13, HALF * 2], 0.014, '#F9BFCF', { n: 2 }));
    });
    all.add(walls);

    // ---------- mat ----------
    all.add(soup((s) => s.put({ at: [MAT.x, 0.078, MAT.z] }, () => s.box([MAT.w, 0.036, MAT.d], 0.014, '#F3E3C4', { n: 2 })), { cast: false }));
    all.add(top(MAT.w - 0.03, MAT.d - 0.03, MAT.x, 0.0965, MAT.z, T.picture(THREE, detail < 1 ? 1024 : 1536, detail < 1 ? 1024 : 1536, drawMat)));
    const GROUND = 0.097;

    // ---------- sign ----------
    const sign = group();
    sign.position.set(-HALF, 1.46, -0.5);
    sign.rotation.y = Math.PI / 2;
    sign.add(soup((s) => {
      s.plate(round(1.36, 1.62, 0.26), 0.05, 0.02, '#F7BACB');
      s.put({ at: [0, 0, 0.012] }, () => s.plate(round(1.22, 1.48, 0.2), 0.05, 0.01, '#54B4C0'));
    }));
    const tooth = group(sign);
    tooth.position.set(0, -0.2, 0.075);
    tooth.scale.set(0.9, 0.9, 1);
    const shape = smooth([[0, 0.6], [0.13, 0.65], [0.26, 0.6], [0.315, 0.44], [0.29, 0.24], [0.235, 0.06], [0.2, -0.13], [0.145, -0.2], [0.09, -0.12], [0.055, 0.05], [0, 0.13], [-0.055, 0.05], [-0.09, -0.12], [-0.145, -0.2], [-0.2, -0.13], [-0.235, 0.06], [-0.29, 0.24], [-0.315, 0.44], [-0.26, 0.6], [-0.13, 0.65]], 84);
    const DARK = '#3B2A2A';
    tooth.add(soup((s) => {
      s.plate(shape, 0.085, 0.03, '#FFFFFF', {});
      s.ball([0.026, 0.042, 0.012], DARK, { nu: 14, nv: 10, warp: (p) => [p[0] - 0.115, p[1] + 0.38, p[2] + 0.086] });
      s.tube([[-0.045, 0.31, 0.088], [0, 0.28, 0.09], [0.045, 0.31, 0.088]], 0.0085, DARK, { nu: 8, nv: 14 });
      [-1, 1].forEach((q) => s.ball([0.038, 0.032, 0.006], '#FF9DB2', { nu: 16, nv: 8, warp: (p) => [p[0] + q * 0.175, p[1] + 0.3, p[2] + 0.086] }));
    }, { ink: '#3F2A26', wide: 0.011, mix: 0, receive: false }));
    const wink = soup((s) => s.tube([[0.075, 0.385, 0.088], [0.115, 0.4, 0.09], [0.155, 0.38, 0.088]], 0.0085, DARK, { nu: 8, nv: 14 }), { line: false }), awake = soup((s) => s.ball([0.026, 0.042, 0.012], DARK, { nu: 14, nv: 10, warp: (p) => [p[0] + 0.115, p[1] + 0.38, p[2] + 0.086] }), { line: false });
    awake.visible = false;
    tooth.add(wink, awake);
    const crown = group(tooth);
    crown.position.set(0, 0.635, 0.02);
    crown.rotation.z = -0.09;
    crown.add(soup((s) => {
      const line = [[-0.15, 0], [0.15, 0]];
      [[0.2, 0.17], [0.095, 0.085], [0, 0.225], [-0.095, 0.085], [-0.2, 0.17]].forEach((p, i) => { line.push(i % 2 ? p : [p[0] + 0.012, p[1]], ...(i % 2 ? [] : [[p[0] - 0.012, p[1]]])); });
      s.plate(line, 0.06, 0.014, '#FFC83D', {});
      [[0.2, 0.185], [0, 0.24], [-0.2, 0.185]].forEach(([x, y]) => s.ball(0.03, '#FFDC7A', { nu: 14, nv: 10, warp: (p) => [p[0] + x, p[1] + y, p[2] + 0.03] }));
      [[-0.085, '#F0724E'], [0, '#E9564A'], [0.085, '#F0724E']].forEach(([x, colour]) => s.ball([0.022, 0.028, 0.012], colour, { nu: 14, nv: 8, warp: (p) => [p[0] + x, p[1] + 0.045, p[2] + 0.06] }));
    }, { ink: '#3F2A26', wide: 0.009, mix: 0.1 }));
    sign.add(flat(1.08, 0.405, T.picture(THREE, 768, 288, drawName), [0, -0.52, 0.075], 0));
    sign.children[sign.children.length - 1].scale.y = -1;                       // textures of toon.js run downwards

    // ---------- shelf with toys ----------
    all.add(soup((s) => s.put({ at: [0.72, 1.62, -HALF] }, () => {
      const P = '#F7BACB', leaf = '#83BE8C';
      s.plate(round(1.36, 0.58, 0.2), 0.07, 0.022, P);
      s.put({ at: [0, 0, 0.01] }, () => s.plate(round(1.22, 0.44, 0.14), 0.063, 0.006, '#FFE4CC'));
      s.put({ at: [0, -0.235, 0.09] }, () => s.box([1.28, 0.05, 0.2], 0.02, P, { n: 3 }));
      s.put({ at: [-0.1, -0.66, 0.09] }, () => s.box([1.5, 0.05, 0.22], 0.02, P, { n: 3 }));
      const pot = (x, y, colour, k) => s.put({ at: [x, y, 0.11], size: k || 1 }, () => { s.lathe([[0, 0.09], [0.05, 0.09], [0.056, 0.08], [0.042, 0], [0, 0]], colour, { nu: 20, nv: 14, straight: true }); [[0, 0.17, 0.052], [-0.038, 0.135, 0.042], [0.04, 0.138, 0.042], [0, 0.125, 0.045]].forEach(([a, b, r], i) => s.ball(r, i % 2 ? '#9ACB8F' : leaf, { nu: 16, nv: 10, warp: (p) => [p[0] + a, p[1] + b, p[2] + (i === 3 ? 0.03 : 0)] })); });
      pot(-0.5, -0.21, '#FFFDF6'); pot(-0.68, -0.635, '#FFCF6E', 1.05); pot(0.52, -0.635, '#FFFDF6', 1.05);
      [['#F0805F', 0.24, 0.042], ['#FFD26E', 0.27, 0.05], ['#7FB2D6', 0.22, 0.045], ['#8FD0C2', 0.25, 0.042]].forEach(([colour, h, w], i) => s.put({ at: [-0.27 + i * 0.056, -0.21 + h / 2, 0.1], turn: [0, 0, i === 3 ? -9 : 0] }, () => s.box([w, h, 0.13], 0.01, colour, { n: 2 })));
      // a ball, a ring tower, blocks
      s.ball(0.085, [[0.36, '#FFFDF6'], [0.64, '#F0805F'], [1, '#FFFDF6']], { nu: 24, nv: 20, warp: (p) => [p[0] + 0.17, p[1] - 0.125, p[2] + 0.11] });
      s.put({ at: [0.45, -0.21, 0.11] }, () => { [['#F0805F', 0.075, 0.028], ['#FFC94F', 0.062, 0.078], ['#7FC4B8', 0.05, 0.126]].forEach(([colour, r, y]) => s.lathe([[0, y + 0.024], [r - 0.012, y + 0.024], [r, y + 0.01], [r, y - 0.012], [r - 0.012, y - 0.026], [0, y - 0.026]], colour, { nu: 24, nv: 14, straight: true })); s.ball(0.03, '#F7BACB', { nu: 14, nv: 10, warp: (p) => [p[0], p[1] + 0.172, p[2]] }); });
      [['#FFC94F', -0.36, 0, 6], ['#7FC4B8', -0.22, 0, -8], ['#F0805F', -0.29, 0.13, 14]].forEach(([colour, x, y, a]) => s.put({ at: [x, -0.57 + y, 0.11], turn: [0, a, 0] }, () => s.box([0.125, 0.125, 0.125], 0.02, colour, { n: 3 })));
      // a small cloth rabbit
      s.put({ at: [0.14, -0.63, 0.12], turn: [0, 12, 0] }, () => { const w = '#FFF6EA'; s.ball([0.058, 0.062, 0.05], w, { warp: (p) => [p[0], p[1] + 0.055, p[2]], nu: 18, nv: 12 }); s.ball([0.066, 0.056, 0.055], w, { warp: (p) => [p[0], p[1] + 0.15, p[2] + 0.004], nu: 18, nv: 12 }); [-1, 1].forEach((q) => { s.tube([[q * 0.026, 0.18, 0], [q * 0.034, 0.245, 0], [q * 0.05, 0.29, 0.004]], (t) => 0.02 * T.pill(t, 0.2, 0.4), w, { nu: 10, nv: 12 }); s.ball(0.0085, DARK, { nu: 8, nv: 6, warp: (p) => [p[0] + q * 0.024, p[1] + 0.156, p[2] + 0.056] }); }); });
    })));

    // ---------- slide ----------
    const slide = group();
    slide.position.z = SLIDE.z;
    const PINK = '#FBC3D4', DEEP = '#F28BAE', at = (t, x, up) => { const p = BED(t), q = BED(Math.min(1, t + 0.01)), o = BED(Math.max(0, t - 0.01)), l = Math.hypot(q[0] - o[0], q[1] - o[1]); return [SLIDE.x + x, p[1] + up * (q[0] - o[0]) / l, p[0] - up * (q[1] - o[1]) / l]; };
    slide.add(soup((s) => {
      const w = SLIDE.wide / 2;
      s.part(() => {                                  // bed, thin
        const turn = [[-w, 0], [w, 0], [w, -0.035], [-w, -0.035], [-w, 0]];
        turn.slice(0, 4).forEach((a, i) => s.sheet(3, 34, (u, v) => at(v, mix(a[0], turn[i + 1][0], u), mix(a[1], turn[i + 1][1], u)), i ? '#E67A9F' : DEEP));
      });
    }));
    slide.add(soup((s) => {
      const w = SLIDE.wide / 2;
      [-1, 1].forEach((q) => s.tube(Array.from({ length: 16 }, (_, i) => at(i / 15, q * (w + 0.022), 0.035)), (t) => 0.03 * T.pill(t, 0.03, 0.05), PINK, { flat: 3.1, up: [0, 1, 0], nv: 44, nu: 18, even: false }));
      // the two sides at the top: a long body with a round head and two small ears
      const side = smooth([[-0.17, 0], [-0.06, 0], [-0.075, 0.3], [-0.03, 0.55], [0.05, 0.55], [0.1, 0.32], [0.1, 0], [0.21, 0], [0.2, 0.5], [0.17, 0.9], [0.14, 1.06], [0.2, 1.2], [0.15, 1.38], [0, 1.45], [-0.14, 1.38], [-0.19, 1.2], [-0.13, 1.06], [-0.15, 0.8], [-0.18, 0.4]], 96);
      [-1, 1].forEach((q) => s.put({ at: [SLIDE.x + q * (w + 0.05) - 0.028, 0.06, -1.13], turn: [0, 90, 0] }, () => {
        s.plate(side, 0.056, 0.02, PINK);
        [-1, 1].forEach((e) => s.tube([[e * 0.07, 1.4, 0.028], [e * 0.1, 1.5, 0.028], [e * 0.105, 1.545, 0.028]], (t) => mix(0.018, 0.034, ease(0.3, 0.8, t)) * T.pill(t, 0.05, 0.3), PINK, { nu: 12, nv: 14 }));
      }));
      [-1, 1].forEach((q) => { const x = SLIDE.x + q * (w + 0.08); s.ball([0.008, 0.024, 0.024], '#8A4A4A', { nu: 10, nv: 8, warp: (p) => [p[0] + x, p[1] + 1.29, p[2] - 1.08] }); s.ball([0.006, 0.026, 0.034], DEEP, { nu: 12, nv: 8, warp: (p) => [p[0] + x, p[1] + 1.21, p[2] - 1.03] }); });
      s.put({ at: [SLIDE.x, 0.895, -1.13] }, () => s.box([SLIDE.wide + 0.06, 0.05, 0.36], 0.018, DEEP, { n: 3 }));
      // steps
      [-1, 1].forEach((q) => s.tube([[SLIDE.x + q * w * 0.92, 0.06, -1.5], [SLIDE.x + q * w * 0.92, 0.5, -1.38], [SLIDE.x + q * w * 0.92, 0.9, -1.28]], (t) => 0.026 * T.pill(t, 0.04), PINK, { nu: 12, nv: 20 }));
      for (let i = 1; i < 5; i += 1) s.put({ at: [SLIDE.x, 0.06 + i * 0.17, -1.5 + i * 0.045 + 0.01] }, () => s.box([SLIDE.wide * 0.96, 0.036, 0.1], 0.014, i % 2 ? '#FFD98A' : '#FFE7B4', { n: 2 }));
    }));
    // the yellow hoop
    slide.add(soup((s) => {
      s.put({ at: [SLIDE.x + SLIDE.wide / 2 + 0.24, 1.06, -1.1], turn: [6, 0, -4] }, () => { const ring = []; for (let i = 0; i <= 14; i += 1) { const a = i / 14 * TAU; ring.push([0.125 + 0.018 * Math.cos(a), 0.022 * Math.sin(a)]); } s.lathe(ring, '#FFC83D', { nu: 32, nv: 14, straight: true }); s.lathe([[0.112, 0], [0.095, -0.07], [0.085, -0.12], [0.08, -0.12], [0.088, -0.07], [0.105, 0]], '#FFE9AE', { nu: 24, nv: 12, straight: true }); });
      s.put({ at: [SLIDE.x + SLIDE.wide / 2 + 0.1, 1.06, -1.1] }, () => s.box([0.07, 0.05, 0.07], 0.015, '#FFC83D', { n: 2 }));
    }));

    // ---------- caterpillar: looks to +z of its own, stands on its feet ----------
    const crawler = group(), bounce = group(crawler), Y = '#FFCB3D';
    crawler.position.set(-1.08, GROUND, 1.02);
    crawler.rotation.y = 0.5;
    bounce.add(soup((s) => {
      s.put({ at: [0, 0.27, 0], turn: [90, 0, 0] }, () => s.lathe([[0, 0.56], [0.12, 0.545], [0.215, 0.46], [0.24, 0.33], [0.205, 0.17], [0.178, 0.05], [0.2, -0.1], [0.225, -0.24], [0.19, -0.39], [0.1, -0.465], [0, -0.475]], Y, { nu: 36, nv: 48, warp: (p) => { const head = ease(0.12, 0.42, p[1]); return [p[0] * (1 + 0.06 * head), p[1], p[2] - 0.1 * head - 0.02 * ease(-0.1, -0.4, p[1])]; } }));
      [[-0.13, 0.32], [0.13, 0.32], [-0.13, -0.26], [0.13, -0.26]].forEach(([x, z]) => s.ball([0.07, 0.055, 0.085], '#F5A93A', { nu: 16, nv: 10, warp: (p) => [p[0] + x, p[1] + 0.05, p[2] + z] }));
      [-1, 1].forEach((q) => {
        s.put({ at: [0, 0.36, 0.335], turn: [-13, q * 33, 0] }, () => {
          s.ball([0.056, 0.064, 0.022], '#5A93C9', { nu: 20, nv: 12, warp: (p) => [p[0], p[1], p[2] + 0.222] });
          s.ball([0.037, 0.046, 0.022], '#2E3450', { nu: 16, nv: 10, warp: (p) => [p[0], p[1], p[2] + 0.232] });
          s.ball([0.013, 0.015, 0.008], '#FFFFFF', { nu: 10, nv: 6, warp: (p) => [p[0] - 0.012, p[1] + 0.018, p[2] + 0.252] });
        });
        s.put({ at: [0, 0.36, 0.335], turn: [12, q * 47, 0] }, () => s.ball([0.036, 0.026, 0.012], '#F78F5E', { nu: 14, nv: 8, warp: (p) => [p[0], p[1], p[2] + 0.226] }));
      });
      s.tube([[-0.05, 0.345, 0.553], [0, 0.32, 0.566], [0.05, 0.345, 0.553]], 0.0085, '#8E4A20', { nu: 8, nv: 12 });
      s.tube([[0, 0.45, -0.43], [0, 0.49, -0.49], [0, 0.53, -0.5]], (t) => 0.034 * T.pill(t, 0.1, 0.4), Y, { nu: 12, nv: 12 });
      [[0.2, 0.36, -0.1], [-0.2, 0.36, -0.1], [0.215, 0.3, -0.25], [-0.215, 0.3, -0.25]].forEach(([x, y, z], i) => s.ball([0.012, 0.035, 0.035], i > 1 ? '#F27B5C' : '#FF9FB6', { nu: 12, nv: 8, warp: (p) => [p[0] + x, p[1] + y - 0.05, p[2] + z] }));
    }));
    const horns = [-1, 1].map((q) => { const g = group(bounce); g.position.set(q * 0.08, 0.565, 0.36); g.add(soup((s) => { s.tube([[0, 0, 0], [q * 0.012, 0.08, 0.004], [q * 0.05, 0.14, 0.012]], (t) => 0.022 * T.pill(t, 0.05, 0.2), Y, { nu: 12, nv: 14 }); s.ball(0.038, '#F5A93A', { nu: 14, nv: 10, warp: (p) => [p[0] + q * 0.056, p[1] + 0.155, p[2] + 0.014] }); })); return g; });

    // ---------- toy car: drives to +z of its own ----------
    const car = group();
    car.add(soup((s) => {
      s.put({ at: [0, 0.075, 0] }, () => s.box([0.18, 0.085, 0.32], 0.035, '#F0694E', { n: 4 }));
      s.put({ at: [0, 0.145, -0.02] }, () => s.box([0.15, 0.09, 0.17], 0.035, '#CDE8EF', { n: 4 }));
      s.put({ at: [0, 0.192, -0.02] }, () => s.box([0.145, 0.025, 0.15], 0.012, '#F0694E', { n: 3 }));
      [-1, 1].forEach((q) => { s.ball([0.02, 0.018, 0.01], '#FFF1B8', { nu: 10, nv: 8, warp: (p) => [p[0] + q * 0.055, p[1] + 0.082, p[2] + 0.16] }); [0.095, -0.095].forEach((z) => s.put({ at: [q * 0.088, 0.045, z], turn: [0, 0, 90] }, () => s.lathe([[0, 0.02], [0.018, 0.021], [0.036, 0.016], [0.045, 0.006], [0.045, -0.008], [0.034, -0.018], [0, -0.02]], [[0.28, '#FFE7B4'], [0.72, '#5A4038'], [1, '#FFE7B4']], { nu: 18, nv: 18, straight: true }))); });
    }));

    // where a held child would land: a soft ring on the ground
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.17, 0.225, 40), new THREE.MeshBasicMaterial({ color: '#F0694E', transparent: true, opacity: 0, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2;
    ring.raycast = () => {};
    all.add(ring);

    // the lettering is drawn again when the font of the site is there
    const name = sign.children[sign.children.length - 1].material.map;
    if (document.fonts && document.fonts.load) document.fonts.load('400 40px Mali', 'Dent\u00e9 Clinic').then(() => { const c = name.image.getContext('2d'); c.clearRect(0, 0, name.image.width, name.image.height); drawName(c, name.image.width, name.image.height); name.needsUpdate = true; }).catch(() => {});

    return { all: all, floor: floor, walls: walls, sign: sign, tooth: tooth, crown: crown, wink: wink, awake: awake, slide: slide, crawler: crawler, bounce: bounce, horns: horns, car: car, ring: ring, GROUND: GROUND };
  }

  window.DenteKidsRoom = { build: build, BED: BED, SLIDE: SLIDE, road: road, HALF: HALF, HIGH: HIGH, LOOP: LOOP, MAT: MAT };
})();
