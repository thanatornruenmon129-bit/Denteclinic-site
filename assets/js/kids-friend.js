// One child that stands on a stage, changes its pose when pressed and looks at the visitor (Phase 2, P2-A8). The child is the one of the kids
// corner (kids-model.js, toon.js); here is only how it moves. Knows no page: the script of the page gives it the time, the size and the pointer.
// Every joint is a spring, so a change of pose may come at any moment. A hand is told where to be, not at which angle: the arm follows it with
// the elbow to its side, and a guard keeps hand and forearm out of the head, the hair, the tails, the body and the skirt, also on the way.
// Lengths in heights of the child; places for hands are seen from the hip, turned with the body: x to her left, y up, z to the visitor.
(function () {
  'use strict';
  const T = window.DenteToon, K = window.DenteKids, RAD = T.RAD, TAU = Math.PI * 2;
  const clamp = T.clamp, mix = T.mix, ease = T.ease, sin = Math.sin, cos = Math.cos;
  const chance = (a, b) => a + Math.random() * (b - a);
  const HIP = 0.17, HEAD = 1.07, NECK = [0, 0.297, 0.002], SHOULDER = [0.074, 0.262, 0], ARM = 0.15, HAND = 0.132, PALM = 0.036;

  // ---------- poses ----------
  // f(t, side) → where everything wants to be t seconds after the pose began. L, R: hands; pL, pR: where the elbows point; bL, bR: least bend.
  // air: height above the floor, press: squashed (−) or stretched (+), spin: turn on the spot; these three come at once, not over a spring.
  const base = (t) => ({
    up: 0, squash: 1, lean: [0, 1.6 * sin(t * 1.3), 0], head: [0, 1.4 * sin(t * 1.3 - 0.7), 0], legL: [0, 1, 0], legR: [0, 1, 0], skirt: 0,
    L: [0.156, 0.125 + 0.004 * sin(t * 1.9), 0.035], R: [-0.156, 0.125 - 0.004 * sin(t * 1.9 + 0.5), 0.035], pL: [1, 0.1, -0.5], pR: [-1, 0.1, -0.5], bL: 24, bR: 24,
    air: 0, press: 0, spin: 0, eyes: 1, mouth: 'smile', wide: 1,
  });
  // a row of jumps [start, time in the air, height]: down before it, long in the air, down again when she lands
  function jumps(p, t, list) {
    list.forEach(([at, long, high]) => {
      const x = (t - at) / long, before = clamp((t - at + 0.17) / 0.17, 0, 1), after = clamp((t - at - long) / 0.24, 0, 1);
      if (x > 0 && x < 1) { p.air = high * 4 * x * (1 - x); p.press = 0.07 * (1 - x) * ease(0, 0.12, x); p.tuck = sin(x * Math.PI); }
      if (x <= 0 && before > 0) p.press = Math.min(p.press, -0.13 * sin(before * Math.PI * 0.5) * (high / 0.17));
      if (x >= 1 && after < 1) p.press = Math.min(p.press, -0.13 * sin(Math.sqrt(after) * Math.PI) * (high / 0.17));
    });
  }
  const POSES = {
    stand: (t) => base(t),
    wave: (t) => {
      const p = base(t), s = sin(t * 7.6), calm = 0.55 + 0.45 * ease(-0.2, 0.5, cos(t * 1.05));       // now more, now less
      p.L = [0.262 + 0.044 * s * calm, 0.452 - 0.014 * s * s * calm, 0.13]; p.pL = [0.8, -0.7, -0.1]; p.bL = 14;
      p.lean = [0, -3.5 + 1.6 * sin(t * 1.9), 3]; p.head = [-2, 6 + 2.4 * sin(t * 1.9 + 0.6), 0]; p.legL = [0, 3, 0];
      p.eyes = t % 5.2 > 3 && t % 5.2 < 4.2 ? 'happy' : 1; p.mouth = 'open'; p.wide = 0.8 + 0.2 * sin(t * 2.3);
      return p;
    },
    cheer: (t) => {
      const p = base(t), c = t % 4.6, up = ease(0.1, 0.22, t), s = sin(c * 5);
      p.tuck = 0;
      jumps(p, c, [[0.17, 0.44, 0.17], [0.79, 0.4, 0.135], [1.37, 0.34, 0.09]]);
      const free = ease(1.9, 2.3, c) * ease(4.6, 4.2, c);              // between the jumps she sways with her arms up
      p.L = [mix(0.17, 0.262 + 0.02 * s * free, up), mix(0.1, 0.476 + 0.03 * p.tuck, up), mix(-0.03, 0.125, up)];
      p.R = [mix(-0.17, -0.262 + 0.02 * s * free, up), mix(0.1, 0.476 + 0.03 * p.tuck, up), mix(-0.03, 0.125, up)];
      p.pL = [1, -0.5, -0.15]; p.pR = [-1, -0.5, -0.15]; p.bL = p.bR = 12;
      p.lean = [-2, 5 * s * free, 0]; p.head = [-5 + 5 * p.tuck, 5 * sin(c * 5 - 0.6) * free, 0];
      p.legL = [-6 * p.tuck, 5 + 4 * p.tuck, 40 * p.tuck]; p.legR = [-3 * p.tuck, 5 + 4 * p.tuck, 26 * p.tuck];
      p.eyes = 'happy'; p.mouth = 'open';
      return p;
    },
    // the right hand is led by the brush (see hold)
    brush: (t) => {
      const p = base(t), rest = ease(4.4, 4.7, t % 6.4) * ease(6.4, 6.1, t % 6.4), s = sin(t * 12.4) * (1 - rest);
      p.brush = { rub: s, side: 0.6 * sin(t * 1.5), out: rest };
      p.pR = [-1, -0.62, -0.25]; p.bR = 18;
      p.L = [0.128, 0.142, 0.05]; p.pL = [1, 0.12, -0.35]; p.bL = 60;
      p.lean = [2, 2 * sin(t * 2.1), 0]; p.head = [1 + 0.8 * s, -4 + 1.2 * s + 2 * sin(t * 1.5), 0];
      p.legL = [0, 4, 0]; p.eyes = rest > 0.5 ? 'happy' : 1; p.mouth = 'teeth'; p.wide = 0.9 + 0.1 * s;
      return p;
    },
    // once round on the spot, then a wink, a leg up and a hand beside the cheek; she winks again now and then
    star: (t) => {
      const p = base(t), round = ease(0.12, 0.42, t) * ease(1.05, 0.75, t), end = ease(0.8, 1.05, t), s = sin(t * 2.6), hop = ease(0.14, 0.3, t) * ease(0.6, 0.42, t);
      const k = t < 0.2 ? -0.4 * ease(0, 0.2, t) : mix(-0.4, TAU, 1 - Math.pow(1 - clamp((t - 0.2) / 0.95, 0, 1), 3) * (1 + 1.4 * clamp((t - 0.2) / 0.95, 0, 1)));
      p.spin = k; p.air = 0.03 * hop; p.press = -0.06 * ease(0, 0.12, t) * ease(0.26, 0.14, t);
      p.L = [mix(mix(0.156, 0.25, round), 0.258, end), mix(mix(0.125, 0.25, round), 0.4 + 0.008 * s, end), mix(0.04, 0.15, end)]; p.pL = [1, -0.55, -0.1]; p.bL = mix(14, 40, end);
      p.R = [mix(mix(-0.156, -0.25, round), -0.126, end), mix(mix(0.125, 0.25, round), 0.14, end), mix(0.04, 0.046, end)]; p.pR = [-1, 0.12, -0.35]; p.bR = mix(14, 60, end);
      p.lean = [0, (-6 + 1.6 * s) * end, 4 * end]; p.head = [-2, (9 + 1.6 * sin(t * 2.6 - 0.6)) * end, 0];
      p.legL = [-14 * end, 15 * end + 8 * round, 52 * end]; p.legR = [0, 1 + 8 * round, 0];
      p.eyes = t < 0.95 ? 1 : (t - 0.95) % 3.6 < 1.9 ? 'wink' : 1; p.mouth = 'open'; p.winks = t >= 0.95;
      return p;
    },
    sit: (t) => {
      const p = base(t), down = ease(0.12, 0.34, t), s = sin(t * 3.4), side = sin(t * 1.7);
      p.up = -0.098 * down; p.air = 0.05 * ease(0, 0.12, t) * ease(0.34, 0.16, t); p.press = -0.1 * ease(0.32, 0.4, t) * ease(0.62, 0.42, t);
      p.legL = [83 * down + 5 * s * down, 17 * down, 5]; p.legR = [83 * down - 5 * s * down, 17 * down, 5]; p.skirt = down;
      p.L = [0.098, 0.128, 0.158]; p.R = [-0.098, 0.128, 0.158]; p.pL = [1, 0, -0.1]; p.pR = [-1, 0, -0.1]; p.bL = p.bR = 30;
      p.lean = [-3, 3.4 * side, 0]; p.head = [0, 5 * sin(t * 1.7 - 0.5), 0];
      p.eyes = t % 6 > 4.4 && t % 6 < 5.4 ? 'happy' : 1; p.mouth = t % 6 > 3.8 ? 'open' : 'smile'; p.wide = 0.6;
      return p;
    },
    // both hands before the mouth, turning a little from side to side; now and then she peeps out
    shy: (t) => {
      const p = base(t), s = sin(t * 1.7), peep = t % 5 > 2.6 && t % 5 < 4.4;
      p.L = [0.041, 0.316 + 0.004 * s, 0.186]; p.R = [-0.041, 0.31 - 0.004 * s, 0.19]; p.pL = [1, -0.75, -0.1]; p.pR = [-1, -0.75, -0.1]; p.bL = p.bR = 34;
      p.lean = [2, 3 * s, 9 * sin(t * 1.7 - 0.4)]; p.head = [4, 7 + 2 * s, -4 * sin(t * 1.7 - 0.4)];
      p.legL = [0, -3, 0]; p.legR = [2, -3, 5]; p.eyes = peep ? 1 : 'happy'; p.mouth = 'smile';
      return p;
    },
    // for the pictures below on the page: a hand on the aching cheek
    ache: (t) => {
      const p = base(t), s = sin(t * 2);
      p.L = [0.19, 0.372, 0.17]; p.pL = [1, -0.7, -0.1]; p.bL = 30; p.R = [-0.03, 0.17, 0.135]; p.pR = [-1, -0.1, -0.2]; p.bR = 50;
      p.lean = [2, 2, 0]; p.head = [5, 12 + s, 0]; p.legL = [0, -2, 0]; p.legR = [0, -2, 0]; p.eyes = 0.6; p.mouth = 'o';
      return p;
    },
  };
  // how far the head may turn in a pose, in degrees: [to her right, to her left, down]
  const LOOK = { wave: [23, 15, 10], cheer: [17, 17, 8], brush: [15, 15, 10], shy: [20, 20, 3], star: [24, 17, 10], ache: [10, 10, 10] }, FAR = [29, 29, 10];
  // Her face stays free: a raised hand goes outwards when the head turns to its side (all of this at 13 degrees, nothing when she looks straight
  // ahead), and there the head goes down less, the eyes do the rest. Checked by p2-a8-face.playwright.js.
  const ASIDE = { wave: { L: [0.085, -0.055, -0.055] }, star: { L: [0.07, -0.035, -0.05] }, cheer: { L: [0.06, -0.03, -0.05], R: [-0.06, -0.03, -0.05] } };
  const turned = (side, turn) => ease(2, 13, side === 'L' ? turn : -turn);

  // ---------- a brush, along x, its bristles at 0 pointing to −z ----------
  function brush(THREE, pen) {
    const s = T.Soup(THREE), o = '#FF7A3C', w = '#FFFDF8';
    s.tube([[-0.018, 0, 0.03], [0.02, 0, 0.03], [0.05, 0, 0.034], [0.085, 0, 0.037], [0.15, 0, 0.034], [0.215, 0, 0.03]], (t) => (t < 0.24 ? 0.0105 : mix(0.0068, 0.0112, ease(0.3, 0.62, t))) * T.pill(t, 0.05, 0.06), (u, v) => (v < 0.2 ? '#5DBFB0' : v > 0.5 && v < 0.56 ? w : o), { nu: 14, nv: 46, even: true, up: [0, 0, 1] });
    s.put({ at: [0, 0, 0.004] }, () => s.box([0.034, 0.02, 0.026], 0.004, w, { n: 2 }));
    s.put({ at: [0, 0, 0.025] }, () => s.box([0.043, 0.026, 0.017], 0.0075, '#5DBFB0', { n: 3 }));
    return pen.draw(s.done());
  }
  function foam(THREE, pen) {
    const s = T.Soup(THREE);
    [[0, 0.004, 0, 0.0125], [0.017, -0.004, -0.004, 0.0095], [-0.015, -0.007, -0.003, 0.0105], [0.006, -0.013, 0, 0.0085]].forEach(([x, y, z, r]) => s.ball(r, '#FFFFFF', { nu: 14, nv: 10, warp: (p) => [p[0] + x, p[1] + y, p[2] + z] }));
    return pen.draw(s.done(), { cast: false });
  }

  function create(THREE, canvas, options) {
    const o = Object.assign({ name: 'stripes', pose: 'wave', order: ['cheer', 'brush', 'star', 'sit', 'shy', 'wave'], detail: 1, shadow: 1024, keep: false, tall: 1.62, line: 0.0062 }, options);
    const paper = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'low-power', preserveDrawingBuffer: o.keep });
    paper.shadowMap.enabled = true; paper.shadowMap.type = THREE.PCFShadowMap; paper.toneMapping = THREE.NoToneMapping;
    const pen = T.pen(THREE, { line: o.line }), scene = new THREE.Scene(), sun = T.sun(THREE, 0.95, o.shadow), turn = new THREE.Group(), kid = K.child(THREE, pen, o.name, o.detail);
    sun.position.set(-1.1, 2.6, 2.8); sun.target.position.set(0, 0.5, 0);
    scene.add(sun, sun.target, turn);
    turn.add(kid.root);
    const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 20), V = (x, y, z) => new THREE.Vector3(x, y, z);

    // the shadow on the hill: soft, warm, smaller while she is in the air
    const spot = document.createElement('canvas'), ink = spot.getContext('2d'), glow = ink.createRadialGradient(64, 64, 4, 64, 64, 62);
    spot.width = spot.height = 128;
    [[0, 0.5], [0.45, 0.32], [0.8, 0.09], [1, 0]].forEach(([at, a]) => glow.addColorStop(at, 'rgba(158,66,12,' + a + ')'));
    ink.fillStyle = glow; ink.fillRect(0, 0, 128, 128);
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.36), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(spot), transparent: true, depthWrite: false }));
    shade.rotation.x = -Math.PI / 2; shade.position.set(0.03, 0.003, 0.01);
    scene.add(shade);

    // ---------- brush: where it touches the teeth, seen from the head ----------
    const heads = K.headOf(), skin = (x, y) => {                         // the point of the face with this x and y (y from the middle of the head)
      const d = [x / 0.24, y / 0.19, 0];
      let p = null;
      for (let k = 0; k < 8; k += 1) { d[2] = Math.sqrt(Math.max(0.001, 1 - d[0] * d[0] - d[1] * d[1])); p = heads.skull(d, 0.003); d[0] += (x - p[0]) * 3.2; d[1] += (y - (p[1] - 0.2)) * 3.6; }
      return p;
    };
    const tool = brush(THREE, pen), bubbles = foam(THREE, pen), THICK = 1.34, GRIP = 0.125 * THICK;     // the hand holds it here, counted from the bristles
    kid.hip.add(tool); kid.head.add(bubbles);
    tool.visible = bubbles.visible = false;
    const TOOL = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 15 * RAD, (180 + 27) * RAD, 'YXZ'));
    const FREE = (() => { const x = V(-0.25, -0.72, -0.64).normalize(), y = V(0, 0, 1).cross(x).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y))); })();     // on its way: upright, leaning away from her

    // ---------- springs ----------
    // [strength, damping]: hands and feet are quick, the body is heavy, the head comes last
    const FEEL = { up: [13, 0.8], squash: [14, 0.6], lean: [9.5, 0.72], head: [8.5, 0.62], legL: [15, 0.82], legR: [15, 0.82], skirt: [13, 0.6], L: [13.5, 0.7], R: [13.5, 0.7], pL: [11, 1], pR: [11, 1], bL: [12, 0.9], bR: [12, 0.9] };
    const now = {}, speed = {}, names = Object.keys(FEEL);
    const start = base(0);
    names.forEach((n) => { now[n] = Array.isArray(start[n]) ? start[n].slice() : [start[n]]; speed[n] = now[n].map(() => 0); });
    const pull = (x, v, aim, w, z, dt) => { const a = v + (w * w * (aim - x) - 2 * z * w * v) * dt; return [x + a * dt, a]; };

    let mode = o.pose, t0 = 0, clock = 0, at = -1;
    const spin = { left: 0, v: 0, all: 0, rate: 0 }, press = { x: 0, v: 0 }, look = { hx: 0, hv: 0, hy: 0, hw: 0, bx: 0, bv: 0, t: 0.8, x: 0, y: 0, px: 0, py: 0, near: 0 };
    const tails = kid.tails.map((g, i) => ({ g: g, q: i ? 1 : -1, z: 0, vz: 0, y: 0, vy: 0, x: 0, vx: 0 })), was = { y: 0, vy: 0, a: 0, va: 0, r: 0 };
    const face = { eyes: 1, mouth: 'smile', wide: 0, shut: 0, blink: 1.6, kind: '' };
    let holds = 0, lead = 0, aim = POSES[mode](0), winked = false;

    // ---------- arms ----------
    const M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), v1 = V(), v2 = V(), v3 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = T.unit;
    // The arm is a hose that bends towards its own +z. Bend and length so that the hand comes to `hand`, then turned with the elbow to `pole`.
    function reach(i, hand, pole, least) {
      const g = kid.arms[i], q = i ? 1 : -1, lift = ease(0.28, 0.46, hand[1]), S = [q * (SHOULDER[0] + 0.007 * lift), SHOULDER[1] + 0.02 * lift, SHOULDER[2]];
      const d = [hand[0] - S[0], hand[1] - S[1], hand[2] - S[2]], far = Math.max(0.05, Math.hypot(d[0], d[1], d[2])), u = d.map((v) => v / far);
      let a = Math.max(3, least) * RAD;
      const chord = (b) => 2 * ARM / b * sin(b * HAND / ARM / 2);
      if (chord(a) > far) { let lo = a, hi = 4.2; for (let k = 0; k < 14; k += 1) { const m = (lo + hi) / 2; if (chord(m) > far) lo = m; else hi = m; } a = (lo + hi) / 2; }
      const r = ARM / a, w = a * HAND / ARM, z = r * (1 - cos(w)), y = r * sin(w), long = clamp(Math.sqrt(Math.max(0, far * far - z * z)) / Math.max(0.01, y), 1, 2.05);
      const c = unit([0, -y * long, z]), e = [0, -c[2], c[1]], x = cross(c, e), k = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2], P = unit([pole[0] - u[0] * k, pole[1] - u[1] * k, pole[2] - u[2] * k]), X = cross(u, P);
      M1.set(u[0], P[0], X[0], 0, u[1], P[1], X[1], 0, u[2], P[2], X[2], 0, 0, 0, 0, 1);
      M2.set(c[0], c[1], c[2], 0, e[0], e[1], e[2], 0, x[0], x[1], x[2], 0, 0, 0, 0, 1);
      g.quaternion.setFromRotationMatrix(M1.multiply(M2));
      g.position.set(S[0], S[1], S[2]);
      g.scale.set(1, long, 1);
      g.arm.curl(a);
      if (g.up) g.up.curl(a);
      g.bend = { a: a, r: r, long: long };
    }
    // a point of the arm, s from the shoulder (0) to the hand (HAND)
    function onArm(i, s) {
      const g = kid.arms[i], b = g.bend, w = b.a * s / ARM;
      v1.set(0, -b.r * sin(w) * b.long, b.r * (1 - cos(w))).applyQuaternion(g.quaternion).add(g.position);
      return [v1.x, v1.y, v1.z];
    }

    // ---------- the guard ----------
    // How far a ball of radius r at p stands inside something, as the way out [x, y, z]; seen from the hip.
    const BALLS = [[0.055, 0, 0, 0.054], [0.106, -0.042, 0.002, 0.077], [0.116, -0.09, 0.008, 0.078], [0.116, -0.135, 0.012, 0.074], [0.094, -0.2, 0.02, 0.052]];
    function wayOut(p, r, soft) {
      const out = [0, 0, 0];
      // head with its hair: an egg, seen from the head
      q1.copy(kid.head.quaternion).invert();
      v2.set(p[0] - NECK[0], p[1] - NECK[1], p[2] - NECK[2]).applyQuaternion(q1).divideScalar(HEAD);
      const d = [v2.x, v2.y - 0.2, v2.z], high = d[1] < 0 ? 0.184 : 0.208, cheek = 1 + 0.075 * Math.exp(-Math.pow((d[1] / high + 0.38) / 0.33, 2));
      const hair = 0.034 * Math.max(ease(0.02, 0.1, d[1]), ease(0.06, -0.02, d[2]) * ease(-0.17, -0.1, d[1])), A = 0.226 * cheek + hair, B = high + hair, C = 0.2 + hair;
      const f = Math.hypot(d[0] / A, d[1] / B, d[2] / C) || 0.01, deep = Math.hypot(d[0], d[1], d[2]) * (1 / f - 1) * HEAD + r;
      if (deep > 0) { const n = unit([d[0] / (A * A), d[1] / (B * B), d[2] / (C * C)]); v2.set(n[0], n[1], n[2]).multiplyScalar(deep).applyQuaternion(kid.head.quaternion); out[0] += v2.x; out[1] += v2.y; out[2] += v2.z; }
      // tails: four balls each, where they swing at this moment
      tails.forEach((s) => BALLS.forEach((b) => {
        v2.set(s.q * b[0], b[1], b[2]).applyEuler(s.g.rotation).add(s.g.position).multiplyScalar(HEAD).applyQuaternion(kid.head.quaternion);
        const x = p[0] - v2.x - NECK[0], y = p[1] - v2.y - NECK[1], z = p[2] - v2.z - NECK[2], l = Math.hypot(x, y, z) || 0.01, in1 = b[3] * HEAD + r - l;
        if (in1 > 0) { out[0] += x / l * in1 * 0.45; out[1] += y / l * in1 * 0.25; out[2] += in1 * 0.9; }                       // rather in front of the hair than behind it
      }));
      // body and skirt: rings, flatter than wide
      if (p[1] < 0.3 && p[1] > -0.06) {
        const cloth = kid.name === 'bow' ? 0.012 : 0, y = p[1], sit = now.skirt[0], body = y > 0.25 ? mix(0.09, 0.05, ease(0.25, 0.31, y)) : mix(0.116, 0.09, ease(0.1, 0.25, y)), low = mix(0.004, 0.034, sit), skirt = y < 0.12 && y > low - 0.02 ? mix(0.106, 0.158 * (1 + 0.2 * sit), ease(0.115, low, y)) + cloth : 0;
        const w = Math.max(body, skirt), x = p[0], z = p[2] / 0.89, l = Math.hypot(x, z) || 0.01, in2 = w + r * soft - l;
        if (in2 > 0) { out[0] += x / l * in2; out[2] += z / l * in2; }
      }
      return out;
    }
    const FOREARM = [[0.09, 0.033, 0.8], [0.114, 0.036, 0.9], [0.158, 0.024, 1]];        // [how far from the shoulder, how thick]
    // held: 1 while the brush stands on the teeth and leads the right hand. Gives the places where the hands came to be, right and left.
    function arms(L, R, held) {
      return [R, L].map((want, i) => {
        const hand = want.slice(), pole = (i ? now.pL : now.pR).slice(), least = (i ? now.bL : now.bR)[0], loose = i === 0 ? 1 - held : 1;
        for (let k = 0; k < 8; k += 1) {
          if (loose) { const a = wayOut(hand, PALM + 0.005, 1); for (let j = 0; j < 3; j += 1) hand[j] += a[j] * loose; }
          reach(i, hand, pole, least);
          const m = [0, 0, 0];
          FOREARM.forEach(([at, r, soft]) => wayOut(onArm(i, at), r, soft).forEach((v, j) => { if (Math.abs(v) > Math.abs(m[j])) m[j] = v; }));
          const l = Math.hypot(m[0], m[1], m[2]);
          if (l < 0.0012) { if (k) break; continue; }
          for (let j = 0; j < 3; j += 1) { hand[j] += m[j] * 0.8 * loose; pole[j] += m[j] * 7; }
        }
        return hand;
      });
    }

    // ---------- legs ----------
    // Lowest point of both shoes, seen from the floor with the body at height 0: the body rises when a foot would go through it.
    function lowest(tall) {
      let low = 9;
      ['legR', 'legL'].forEach((n, i) => {
        const a = -now[n][2] * RAD, L = 0.165;
        kid.legs[i].updateMatrix();
        [[-0.17, -0.05], [-0.17, 0.08], [-0.13, 0.085], [-0.13, -0.05]].forEach(([y, z]) => {
          let py = y, pz = z;
          if (Math.abs(a) > 0.001) { const s = -y, r = L / a, k = a * Math.min(s, L) / L, over = Math.max(0, s - L); py = -r * sin(k) - over * cos(k) + z * sin(k); pz = r * (1 - cos(k)) + over * sin(k) + z * cos(k); }
          low = Math.min(low, v3.set(0, py, pz).applyMatrix4(kid.legs[i].matrix).y * tall);
        });
      });
      return low;
    }

    // ---------- hearts and stars ----------
    const COLOURS = ['#FFDA5C', '#FF7F92', '#FFFFFF', '#FFDA5C', '#FF7F92'], bits = Array.from({ length: o.bits === undefined ? 10 : o.bits }, (_, i) => {
      const s = T.Soup(THREE), heart = i % 5 === 1 || i % 5 === 4, line = [];
      for (let j = 0; j < 40; j += 1) { const a = j / 40 * TAU, r = 0.046 * (0.74 + 0.26 * cos(5 * a)); line.push(heart ? [0.0029 * 16 * Math.pow(sin(a), 3), 0.0029 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a))] : [sin(a) * r, cos(a) * r]); }
      s.plate(line, 0.02, 0.009, COLOURS[i % 5]);
      const m = pen.draw(s.done(), { cast: false, receive: false });
      m.visible = false;
      scene.add(m);
      return { m: m, t: 9, long: 1 };
    });
    function shower(n, x, y, z, push) {
      bits.filter((b) => b.t > b.long).slice(0, n).forEach((b, i) => {
        const a = Math.PI * (n === 1 ? 0.3 : (i + 0.5) / n) + chance(-0.16, 0.16), f = push * chance(0.82, 1.2);
        Object.assign(b, { t: -i * 0.012, long: chance(0.8, 1.1), p: [x + cos(a) * 0.2, y + sin(a) * 0.2, z], v: [cos(a) * f, sin(a) * f * 0.9 + 0.35, chance(-0.1, 0.25)], w: chance(-4, 4), size: chance(0.72, 1.15) });
      });
    }

    // ---------- one picture later ----------
    function gaze(dt, limit) {
      look.t -= dt;
      if (look.t < 0) { look.t = chance(1.1, 3.4); const r = Math.random(); look.x = r < 0.45 ? 0 : chance(-34, 34); look.y = r < 0.45 ? 0 : chance(-9, 8); }
      const wantX = mix(look.x, look.px, look.near), wantY = mix(look.y, look.py, look.near), h = clamp(wantX * 0.74, -limit[0], limit[1]), v = clamp(wantY * 0.8, -15, mix(limit[2], 1, Math.max(0, ...Object.keys(ASIDE[mode] || {}).map((n) => turned(n, look.hx)))));
      [look.bx, look.bv] = pull(look.bx, look.bv, clamp(wantX * 0.2, -10, 10), 4.2, 0.85, dt);
      [look.hx, look.hv] = pull(look.hx, look.hv, h - look.bx * 0.25, 7.5, 0.78, dt);
      [look.hy, look.hw] = pull(look.hy, look.hw, v, 7.5, 0.85, dt);
      // the eyes are there first and come back to the middle when the head has followed
      return [clamp((wantX - look.hx - look.bx) / 24, -1, 1) * 1.25 + clamp(wantX / 60, -1, 1) * 0.45, -(clamp((wantY - look.hy) / 16, -1, 1) * 1.1 + clamp(wantY / 24, -1, 1) * 0.5)];
    }
    function swing(dt, y, a, roll) {
      const vy = (y - was.y) / dt, va = (a - was.a) / dt, vr = (roll - was.r) / dt, ay = clamp((vy - was.vy) / dt, -26, 26), out = clamp(va * va * 0.028, 0, 1.15);
      Object.assign(was, { y: y, vy: vy, a: a, va: va, r: roll });
      tails.forEach((s, i) => {
        const w = i ? 9.6 : 9.1;
        // up when she falls, down when she lands, outwards when she turns, late when the head turns or tips
        s.vz += (-w * w * (s.z - out * 0.75) - 5.2 * s.vz - ay * 1.5 - clamp(vr, -4, 4) * 9 * s.q) * dt; s.z += s.vz * dt;
        s.vy += (-w * w * 0.8 * s.y - 4.6 * s.vy - clamp(va, -9, 9) * 15) * dt; s.y += s.vy * dt;
        s.vx += (-w * w * (s.x - 0.05 * sin(clock * 2.1 + i * 1.3)) - 5 * s.vx) * dt; s.x += s.vx * dt;
        s.g.rotation.set(s.x, clamp(s.y, -0.6, 0.6), s.q * clamp(s.z, -0.1, 0.95));
      });
    }
    function express(dt, eyes) {
      const near = look.near > 0.5, want = near && aim.eyes === 'happy' && t0 % 4 > 1.1 ? 1 : aim.eyes;      // with the mouse beside her she keeps her eyes open to look
      const kind = typeof want === 'number' ? 'open' : want;
      if (kind !== face.kind) { if (face.kind) face.shut = 0.085; face.kind = kind; }                          // from one look to the next through a blink
      face.shut -= dt; face.blink -= dt;
      if (face.blink < 0) face.blink = Math.random() < 0.22 ? 0.36 : chance(1.7, 4.6);
      const lid = face.blink < 0.17 ? Math.abs(face.blink - 0.085) / 0.085 : 1;
      if (aim.mouth !== face.mouth) { face.wide -= dt * 9; if (face.wide <= 0.12) { face.mouth = aim.mouth; face.wide = 0.12; } } else face.wide += ((aim.mouth === 'smile' ? 0 : aim.wide) - face.wide) * (1 - Math.exp(-16 * dt));
      kid.express({ eyes: face.shut > 0 ? 0 : typeof want === 'number' ? want * (lid < 0.3 ? 0 : lid) : want, mouth: face.mouth, wide: face.wide, x: eyes[0], y: eyes[1] });
    }

    function step(dt) {
      clock += dt; t0 += dt;
      aim = POSES[mode](t0);
      Object.entries(ASIDE[mode] || {}).forEach(([n, d]) => d.forEach((v, i) => { aim[n][i] += v * turned(n, look.hx); }));
      // shy: the hands lie under the mouth, also when she looks down or aside, and do not swing over it on their way up
      if (mode === 'shy') { const k = Math.max(ease(1, 7, Math.abs(look.hx)), ease(0, 2, look.hy), 0.7 * ease(0.7, 0.5, t0)); aim.L[1] -= 0.026 * k; aim.R[1] -= 0.026 * k; }
      // springs: from the pose before to this one the body starts, arms and head follow
      names.forEach((n) => {
        const [w, z] = FEEL[n], k = w * mix(0.8, 1, ease(0, 0.3, t0)), to = Array.isArray(aim[n]) ? aim[n] : [aim[n]];
        for (let i = 0; i < to.length; i += 1) [now[n][i], speed[n][i]] = pull(now[n][i], speed[n][i], to[i], k, z, dt);
      });
      [spin.left, spin.v] = pull(spin.left, spin.v, 0, 8, 0.9, dt);
      [press.x, press.v] = pull(press.x, press.v, 0, 17, 0.42, dt);
      spin.rate = (aim.spin + spin.left - spin.all) / dt; spin.all = aim.spin + spin.left;
      const eyes = gaze(dt, LOOK[mode] || FAR), a = aim.spin + spin.left + look.bx * RAD, tall = clamp(now.squash[0] * (1 + 0.011 * sin(clock * 2.5)) + aim.press + press.x, 0.72, 1.2);
      const lean = [now.lean[0] + look.hy * 0.12, now.lean[1] - look.bx * 0.1, now.lean[2]];
      const pose = { up: 0, squash: tall, lean: lean, head: [now.head[0] + look.hy - lean[0] * 0.5, now.head[1], now.head[2] + look.hx], legL: now.legL, legR: now.legR, skirt: now.skirt[0] };
      kid.pose(pose);
      const up = Math.max(now.up[0], 0.001 - lowest(tall)) + aim.air;
      kid.root.children[0].position.y = up;
      turn.rotation.y = a;
      swing(dt, up + tall * 0.6, a + (lean[2] + pose.head[2]) * RAD, (lean[1] + pose.head[1]) * RAD);

      // the brush: it lies in the hand from the first moment; when the hand has come up, the bristles stand on the teeth
      const with1 = aim.brush ? 1 : 0;
      holds += ((with1 && t0 > 0.1 ? 1 : 0) - holds) * (1 - Math.exp(-(with1 ? 13 : 15) * dt));
      lead = aim.brush ? ease(0.16, 0.58, t0) : Math.max(0, lead - dt * 6);
      const hand = now.R.slice();
      let hold = null;
      tool.visible = holds > 0.02; bubbles.visible = false;
      if (tool.visible) {
        const b = aim.brush || { rub: 0, side: 0, out: 0 }, clear = Math.max(ease(0, 6, look.hx), ease(-1, -7, look.hy)), x = 0.013 + 0.01 * b.side + 0.0075 * b.rub - 0.014 * clear, m = skin(x, -0.108 - 0.004 * clear);   // the brush clear of her left eye
        q2.copy(kid.head.quaternion).multiply(TOOL);
        v2.set(m[0], m[1] + 0.002 * cos(t0 * 12.4), m[2] - 0.001 + 0.05 * b.out).multiplyScalar(HEAD).applyQuaternion(kid.head.quaternion);
        v2.x += NECK[0] - 0.02 * b.out; v2.y += NECK[1] - 0.05 * b.out; v2.z += NECK[2];
        q2.copy(q1.copy(FREE).slerp(q2, ease(0.35, 1, lead)));
        v3.set(GRIP, 0, 0.035 * THICK).applyQuaternion(q2);
        const grip = [v2.x + v3.x, v2.y + v3.y, v2.z + v3.z];
        for (let j = 0; j < 3; j += 1) { hand[j] = mix(hand[j], grip[j], lead); if (lead > 0.4) { now.R[j] = grip[j]; speed.R[j] *= 0.5; } }
        hold = [v3.x, v3.y, v3.z];
        tool.quaternion.copy(q2);
        tool.scale.setScalar(Math.max(0.02, holds) * THICK);
        const f = ease(0.9, 2, t0) * with1, s = skin(0.004, -0.112);
        bubbles.visible = f > 0.02;
        bubbles.position.set(s[0] + 0.022, s[1] - 0.006, s[2] + 0.002); bubbles.scale.setScalar(Math.max(0.02, f * (1 + 0.06 * sin(t0 * 9))));
      }
      const right = arms(now.L, hand, ease(0.8, 1, lead))[0];
      if (hold) tool.position.set(right[0] - hold[0] * holds, right[1] - hold[1] * holds, right[2] - hold[2] * holds);
      express(dt, eyes);
      if (aim.winks && !winked) { winked = true; kid.head.getWorldPosition(v1); shower(1, v1.x + 0.1, v1.y + 0.14, 0.24, 0.6); }

      const high = clamp(up, 0, 0.3), sat = now.skirt[0];
      shade.scale.set((1 - high * 1.8) * (1 + 0.16 * sat), 1 - high * 1.8, 1); shade.material.opacity = 1 - high * 2.2;
      bits.forEach((b) => {
        b.t += dt;
        b.m.visible = b.t > 0 && b.t < b.long;
        if (!b.m.visible) return;
        b.v[1] -= 1.5 * dt;
        [0, 1, 2].forEach((i) => { b.v[i] *= Math.exp(-1.5 * dt); b.p[i] += b.v[i] * dt; });
        const s = ease(0, 0.14, b.t) * ease(b.long, b.long * 0.62, b.t) * b.size;
        b.m.position.fromArray(b.p); b.m.scale.setScalar(Math.max(0.01, s * 1.15)); b.m.rotation.z = b.w * b.t * 0.6;
      });
    }

    // ---------- for the page ----------
    let wide = 1, tallPx = 1;
    function size(w, h, ratio) {
      wide = w; tallPx = h;
      paper.setPixelRatio(ratio);
      paper.setSize(w, h, false);
      camera.aspect = w / h;
      const d = o.tall / 2 / Math.tan(10 * RAD), m = o.tall / 2 - 0.045;
      camera.position.set(0, m + 0.16, d);
      camera.lookAt(0, m, 0);
      camera.updateProjectionMatrix();
      pen.fit(camera, h, 0.9);
    }
    function to(name) {
      const back = ((spin.all + Math.PI) % TAU + TAU) % TAU - Math.PI;     // the shortest way back to the front, with the swing she has
      was.a += back - spin.all;
      spin.left = spin.all = back; spin.v = clamp(spin.rate, -7, 7);
      mode = name; t0 = 0; winked = false;
    }
    return {
      size: size, step: step, to: to, shower: shower, kid: kid, scene: scene, camera: camera, paper: paper,
      draw: () => paper.render(scene, camera),
      ready: () => (paper.compileAsync ? paper.compileAsync(scene, camera) : Promise.resolve()),
      mode: () => mode,
      // the pose of the still picture: she has stood in it for a while and looks straight ahead; then she lives on by herself
      settle: (name, seconds) => {
        to(name);
        clock = 0;
        for (let i = 0, n = Math.round(seconds * 120); i < n; i += 1) { look.t = 9; look.x = look.y = 0; face.blink = 3; step(1 / 120); }
        look.t = 1.6; face.blink = 1.8;
      },
      next: () => { at = (at + 1) % o.order.length; press.v -= 1.9; to(o.order[at]); shower(9, 0, 0.72, 0.12, 1.25); look.t = 0.4; look.x = look.y = 0; },
      // the pointer, in points of the canvas from its upper left corner; near: 0 far away … 1 beside her
      watch: (x, y, near, dt) => {
        const k = o.tall / tallPx;
        look.near += (near - look.near) * (1 - Math.exp(-7 * dt));
        if (near > 0) { look.px = clamp(Math.atan2((x - wide / 2) * k, 0.62) / RAD, -68, 68); look.py = clamp(Math.atan2((y - tallPx * 0.52) * k, 0.9) / RAD, -34, 34); }
      },
      // for the pictures and the checks in for-claude/scripts only
      parts: { now: now, look: look, tails: tails, tool: tool, wayOut: wayOut, onArm: onArm, lowest: lowest, bubbles: bubbles, at: () => t0 },
    };
  }

  window.DenteKidsFriend = { create: create, POSES: Object.keys(POSES) };
})();
