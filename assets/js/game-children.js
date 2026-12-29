// The four children of the toothpaste game (Phase 2, P2-A4), aged 1 to 4. Drawn with toon.js; their heads are made with the method of the kids
// corner (headOf in kids-model.js), everything below the head is their own: neck, shoulders, arms that bend at the elbow, hands with fingers.
// A child stands on y = 0 and looks to +z; the four-year-old is about 1 high, the younger ones are smaller. act() lets a child live: it blinks,
// breathes, looks at the tube, and shows one of three moods. Our own children: made for this site, after nobody.
(function () {
  'use strict';
  const T = window.DenteToon, K = window.DenteKids, RAD = T.RAD, mix = T.mix, ease = T.ease, clamp = T.clamp, add = T.add, unit = T.unit, cross = T.cross;

  // ---------- who they are ----------
  // Age shows in the measures: the youngest has the shortest legs and arms, the roundest belly, the largest head for its body, the fullest
  // cheeks and the lowest eyes. leg, torso, arm: lengths; chest, belly: half widths; girth: half thickness of an arm.
  const LOOKS = {
    1: {
      leg: 0.085, torso: 0.2, chest: 0.088, belly: 0.116, arm: 0.135, girth: 0.034, head: 1.0, hand: 0.92,
      shape: { wide: 0.209, top: 0.214, low: 0.189, deep: 0.207, cheek: 0.13, cheekAt: -0.42, cheekHigh: 0.42 },
      skin: '#FFE0C8', blush: '#FF9C8E', hair: '#B47E56', eye: '#4B2C22', eyeY: -0.056, eyeGap: 0.094, eyeSize: 1.02, blushY: -0.1, mouthY: -0.108, teeth: 2,
      cheer: 'up', fright: 'cheeks',
    },
    2: {
      leg: 0.13, torso: 0.225, chest: 0.088, belly: 0.108, arm: 0.158, girth: 0.032, head: 1.0, hand: 0.95,
      shape: { wide: 0.212, top: 0.212, low: 0.19, deep: 0.205, cheek: 0.11, cheekAt: -0.42, cheekHigh: 0.38 },
      skin: '#FBD8B8', blush: '#F98F7C', hair: '#7B4A34', eye: '#46281E', eyeY: -0.05, eyeGap: 0.091, eyeSize: 1, blushY: -0.099, mouthY: -0.107, lash: true, teeth: 6,
      cheer: 'clap', fright: 'mouth',
    },
    3: {
      leg: 0.175, torso: 0.245, chest: 0.092, belly: 0.102, arm: 0.176, girth: 0.0305, head: 1.0, hand: 1,
      shape: { wide: 0.213, top: 0.21, low: 0.192, deep: 0.204, cheek: 0.08, cheekAt: -0.42, cheekHigh: 0.36 },
      skin: '#F3C79F', blush: '#EE8468', hair: '#4B322A', eye: '#38211C', eyeY: -0.045, eyeGap: 0.089, eyeSize: 0.97, blushY: -0.098, mouthY: -0.108, brow: 1.35, teeth: 8,
      cheer: 'up', fright: 'mouth',
    },
    4: {
      leg: 0.215, torso: 0.265, chest: 0.09, belly: 0.092, arm: 0.196, girth: 0.0285, head: 1.0, hand: 1.02,
      shape: { wide: 0.21, top: 0.213, low: 0.195, deep: 0.202, cheek: 0.06, cheekAt: -0.42, cheekHigh: 0.36 },
      skin: '#FFDFC6', blush: '#FF9386', hair: '#38303F', eye: '#33222A', eyeY: -0.041, eyeGap: 0.087, eyeSize: 0.96, blushY: -0.097, mouthY: -0.109, lash: true, teeth: 8,
      cheer: 'clap', fright: 'mouth',
    },
  };

  // ---------- face ----------
  // look: which child; f: eyes 0 shut … 1 open, 'happy' or 'wide'; mouth 'smile', 'grin', 'oh' or 'ah'; x, y where the eyes go; brow -1 … 1
  const FACE = K.FACE, MIDDLE = K.MIDDLE, NECK = -0.004;   // the chin sits a little lower than the collar
  function drawFace(c, size, L, f) {
    const k = size / FACE, X = (x) => (x + FACE / 2) * k, Y = (y) => (FACE / 2 - (y - MIDDLE)) * k;
    c.clearRect(0, 0, size, size);
    c.lineCap = 'round'; c.lineJoin = 'round';
    [-1, 1].forEach((s) => {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, L.blush + 'D0'); g.addColorStop(0.6, L.blush + '92'); g.addColorStop(1, L.blush + '00');
      c.save(); c.translate(X(s * (L.eyeGap + 0.045)), Y(L.blushY)); c.scale(0.036 * k, 0.024 * k); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
    });
    [-1, 1].forEach((s) => {
      const wide = f.eyes === 'wide', z = L.eyeSize * (wide ? 1.13 : 1), x = s * L.eyeGap + f.x * 0.009, y = L.eyeY + f.y * 0.007, rx = 0.0325 * z, ry = 0.0475 * z, open = wide ? 1 : f.eyes;
      c.strokeStyle = L.eye;
      if (open === 'happy' || open < 0.18) {
        c.lineWidth = 0.0108 * k; c.beginPath();
        const up = open === 'happy' ? 1 : -1;
        c.moveTo(X(x - 0.032), Y(y - 0.013)); c.quadraticCurveTo(X(x), Y(y + (up > 0 ? 0.037 : -0.033)), X(x + 0.032), Y(y - 0.013));
        c.stroke();
      } else {
        const h = ry * open, low = y - ry * (1 - open) * 0.55;
        c.save();
        c.beginPath(); c.ellipse(X(x), Y(low), rx * k, h * k, 0, 0, 7); c.clip();
        c.fillStyle = L.eye; c.fillRect(0, 0, size, size);
        const g = c.createLinearGradient(0, Y(low + h), 0, Y(low - h));
        g.addColorStop(0.45, '#FFB07A00'); g.addColorStop(1, '#D9845A9C');
        c.fillStyle = g; c.fillRect(0, 0, size, size);
        c.fillStyle = '#FFFFFF';
        c.beginPath(); c.ellipse(X(x - 0.009), Y(low + h * 0.42), 0.0108 * z * k, 0.0128 * z * k * Math.min(1, open + 0.1), 0, 0, 7); c.fill();
        c.beginPath(); c.arc(X(x + 0.0115), Y(low - h * 0.42), (wide ? 0.0066 : 0.0048) * k, 0, 7); c.fill();
        c.restore();
        if (L.lash) { c.lineWidth = 0.0075 * k; [0.5, 0.12].forEach((q) => { c.beginPath(); c.moveTo(X(x + s * rx * 0.86), Y(low + h * q)); c.quadraticCurveTo(X(x + s * rx * 1.12), Y(low + h * q), X(x + s * rx * 1.3), Y(low + h * (q + 0.12))); c.stroke(); }); }
      }
      // brow: a short soft stroke, higher when surprised
      const by = L.eyeY + 0.066 + f.brow * 0.019, tilt = f.brow > 0 ? 0.004 : 0;
      c.strokeStyle = L.browInk; c.lineWidth = 0.0072 * (L.brow || 1) * k; c.beginPath();
      c.moveTo(X(s * (L.eyeGap - 0.019)), Y(by + tilt)); c.quadraticCurveTo(X(s * (L.eyeGap + 0.002)), Y(by + 0.0085), X(s * (L.eyeGap + 0.021)), Y(by - 0.002 - tilt)); c.stroke();
    });
    const my = L.mouthY, mx = f.x * 0.004;
    c.save();
    c.strokeStyle = '#8E4334'; c.lineWidth = 0.0068 * k;
    c.beginPath();
    if (f.mouth === 'grin' || f.mouth === 'ah') {     // wide open, with the teeth a child of this age has
      const w = f.mouth === 'grin' ? 0.043 : 0.021, deep = f.mouth === 'grin' ? 0.066 : 0.032, lip = my + 0.014;
      const lips = () => { c.beginPath(); c.moveTo(X(mx - w), Y(lip)); c.quadraticCurveTo(X(mx), Y(lip - 0.007), X(mx + w), Y(lip)); c.bezierCurveTo(X(mx + w * 0.92), Y(lip - deep), X(mx - w * 0.92), Y(lip - deep), X(mx - w), Y(lip)); c.closePath(); };
      lips();
      c.fillStyle = '#A94A42'; c.fill();
      c.save(); c.clip();
      c.fillStyle = '#FF9C93'; c.beginPath(); c.ellipse(X(mx), Y(lip - deep * 0.78), w * 0.62 * k, deep * 0.3 * k, 0, 0, 7); c.fill();
      c.fillStyle = '#FFFFFF';
      if (L.teeth === 2) [-1, 1].forEach((s) => { c.beginPath(); c.ellipse(X(mx + s * 0.0076), Y(lip - 0.0072), 0.0068 * k, 0.0104 * k, 0, 0, 7); c.fill(); });
      else { c.beginPath(); c.ellipse(X(mx), Y(lip + 0.001), w * 0.8 * k, 0.0125 * k, 0, 0, 7); c.fill(); }
      c.restore();
      lips(); c.stroke();
    } else if (f.mouth === 'oh') { c.ellipse(X(mx), Y(my - 0.002), 0.0145 * k, 0.0195 * k, 0, 0, 7); c.fillStyle = '#A94A42'; c.fill(); c.stroke(); } else { c.moveTo(X(mx - 0.017), Y(my + 0.003)); c.quadraticCurveTo(X(mx), Y(my - 0.0145), X(mx + 0.017), Y(my + 0.003)); c.stroke(); }
    c.restore();
  }

  // ---------- hair ----------
  const hairline = (front, side, back) => (az) => { const a = Math.abs(az); return a < 50 ? front : a < 100 ? mix(front, side, ease(50, 76, a)) : mix(side, back, ease(100, 126, a)); };
  // points of a flat spiral, for the curl and the buns
  const spiral = (turns, n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n * turns * Math.PI * 2, i / n));
  const HAIR = {
    // one curl on nearly bare hair: a thin soft cap with a clean edge, a few wisps
    1: (s, H, L) => {
      H.cap(s, (az) => { const a = Math.abs(az); return a < 90 ? 44 - 40 * Math.pow(a / 90, 2.3) : mix(4, -27, ease(90, 130, a)); }, () => 0.007, L.hair);
      s.tube([[-0.004, 0.39, 0.062], [-0.004, 0.418, 0.07]].concat(spiral(1.2, 12, (a, t) => { const r = 0.043 * (1 - 0.6 * t); return [0.004 + Math.sin(a) * r, 0.47 - Math.cos(a) * r, 0.074 + 0.012 * t]; })), (t) => 0.0145 * T.pill(t, 0.04, 0.5) * (1 - 0.25 * t), L.hair, { gloss: 1, nv: 72, nu: 18, up: [0, 0, 1] });
      H.lock(s, [[26, 74, 0.006], [16, 60, 0.012], [-3, 50, 0.011], [-17, 45, 0.004]], 0.02, 0.009, L.hair, { nu: 12, nv: 18, tip: 0.8 });
    },
    // two small buns: parted in the middle, combed out to the buns, a little fluff over the forehead
    2: (s, H, L) => {
      H.cap(s, hairline(33, 2, -38), (az, el) => 0.017 + 0.012 * ease(0, 60, el), L.hair);
      [-1, 1].forEach((q) => {
        H.lock(s, [[q * 8, 82, 0.026], [q * 20, 58, 0.03], [q * 44, 36, 0.028], [q * 64, 18, 0.02]], 0.07, 0.022, L.hair);
        H.lock(s, [[q * 40, 74, 0.024], [q * 62, 46, 0.028], [q * 76, 18, 0.026], [q * 74, -12, 0.014]], 0.056, 0.02, L.hair, { gloss: 0, tip: 0.7 });
        H.lock(s, [[q * 172, 60, 0.02], [q * 150, 30, 0.024], [q * 124, -4, 0.022]], 0.085, 0.014, L.hair, { gloss: 0 });
        H.lock(s, [[q * 176, 14, 0.018], [q * 160, -14, 0.022], [q * 130, -22, 0.016]], 0.07, 0.014, L.hair, { gloss: 0 });
      });
      H.lock(s, [[180, 70, 0.02], [180, 34, 0.026], [180, -8, 0.024], [180, -34, 0.01]], 0.062, 0.014, L.hair, { gloss: 0 });
      H.lock(s, [[-3, 58, 0.018], [-8, 42, 0.026], [-15, 29, 0.018]], 0.022, 0.014, L.hair, { nu: 12, nv: 16, tip: 0.8 });
      H.lock(s, [[4, 58, 0.018], [6, 41, 0.028], [2, 26, 0.02]], 0.024, 0.014, L.hair, { nu: 12, nv: 16, tip: 0.8 });
      [-1, 1].forEach((q) => s.put({ at: [q * 0.152, 0.393, -0.03], turn: [-6, 0, -q * 34] }, () => {
        // one round knot, a tie round its foot
        s.ball([0.067, 0.06, 0.066], L.hair, { gloss: 1, nu: 30, nv: 22, warp: (p) => [p[0], p[1] + 0.056, p[2]] });
        s.lathe([[0.03, 0.018], [0.05, 0.015], [0.056, 0.003], [0.05, -0.009], [0.03, -0.012]], '#FFC94D', { nu: 26, nv: 10 });
      }));
    },
    // short spikes, brushed up and a little to one side
    3: (s, H, L) => {
      const h = L.hair, spike = (az, el, long, w, side, lift) => {
        const d = K.dirOf(az, el), p = H.skull(d, 0.004), up = unit([d[0] + side, d[1] + lift, d[2]]), tip = add(p, up, long), mid = add(add(p, up, long * 0.5), d, long * 0.1);
        s.tube([add(p, d, -0.03), mid, tip], (t) => w * Math.sqrt(T.pill(t, 0.2, 0.001)) * Math.pow(1 - t, 0.78) + 0.0004, h, { gloss: 1, nu: 14, nv: 20, flat: 0.74, up: d, even: true });
      };
      H.cap(s, hairline(31, 6, -34), (az, el) => 0.02 + 0.012 * ease(0, 60, el), h);
      [[180, -36], [150, -33], [-150, -33], [120, -24], [-120, -24]].forEach(([az, el]) => H.lock(s, [[az, 34, 0.024], [az, 4, 0.028], [az, el - 8, 0.012]], 0.06, 0.016, h, { gloss: 0, tip: 0.8 }));
      // fringe: short pointed pieces, all swept the same way
      [[-44, 0.05], [-22, 0.052], [1, 0.054], [24, 0.052], [46, 0.048]].forEach(([az, w], i) => H.lock(s, [[az - 9, 62, 0.024], [az - 4, 42, 0.034], [az + 11, 19 - (i % 2) * 4, 0.022]], w, 0.022, h, { tip: 0.95, power: 0.9 }));
      [-1, 1].forEach((q) => H.lock(s, [[q * 60, 46, 0.026], [q * 72, 22, 0.03], [q * 70, -6, 0.014]], 0.044, 0.02, h, { gloss: 0, tip: 0.85 }));
      [[-74, 40, 0.105, 0.07], [74, 40, 0.105, 0.07], [-40, 56, 0.125, 0.074], [2, 62, 0.14, 0.078], [44, 56, 0.125, 0.074], [180, 80, 0.13, 0.08], [116, 54, 0.115, 0.078], [-116, 54, 0.115, 0.078], [180, 42, 0.095, 0.08], [142, 24, 0.075, 0.07], [-142, 24, 0.075, 0.07]]
        .forEach(([az, el, long, w]) => spike(az, el, long, w, 0.16, 0.42));
    },
    // parted at the side, a fringe swept across, two tails with bows
    4: (s, H, L) => {
      const h = L.hair;
      H.cap(s, hairline(30, 2, -40), (az, el) => 0.02 + 0.014 * ease(0, 70, el), h);
      H.lock(s, [[-24, 78, 0.03], [2, 54, 0.04], [30, 34, 0.036], [54, 13, 0.022]], 0.07, 0.028, h, { tip: 0.7 });
      H.lock(s, [[-26, 72, 0.028], [-10, 46, 0.038], [12, 26, 0.034], [33, 12, 0.02]], 0.062, 0.026, h, { tip: 0.75 });
      H.lock(s, [[-28, 70, 0.026], [-42, 48, 0.034], [-56, 26, 0.03], [-62, 8, 0.018]], 0.056, 0.024, h, { tip: 0.75 });
      H.lock(s, [[-24, 62, 0.024], [-22, 42, 0.036], [-14, 24, 0.028], [2, 14, 0.018]], 0.044, 0.022, h, { tip: 0.8 });
      [-1, 1].forEach((q) => {
        H.lock(s, [[q * 58, 56, 0.028], [q * 72, 28, 0.03], [q * 70, -8, 0.016]], 0.04, 0.02, h, { gloss: 0, tip: 0.8 });
        H.lock(s, [[q * 172, 72, 0.024], [q * 156, 34, 0.028], [q * 126, 14, 0.026]], 0.085, 0.016, h, { gloss: 0 });
        H.lock(s, [[q * 170, 22, 0.022], [q * 150, -10, 0.026], [q * 118, 2, 0.022]], 0.075, 0.016, h, { gloss: 0 });
      });
      H.lock(s, [[180, 66, 0.022], [180, 30, 0.026], [180, -14, 0.024], [180, -36, 0.012]], 0.05, 0.014, h, { gloss: 0 });
    },
  };
  // What hangs from one point of the head and swings: [point, shape].
  const TAILS = {
    4: [-1, 1].map((q) => [[q * 0.204, 0.318, -0.05], (s, L) => {
      s.tube([[0, 0, 0], [q * 0.052, 0.022, 0], [q * 0.084, -0.04, 0.002], [q * 0.074, -0.13, 0.01], [q * 0.058, -0.2, 0.016], [q * 0.086, -0.252, 0.022]], (t) => 0.058 * T.pill(t, 0.3, 0.75) * (1 - 0.22 * t), L.hair, { gloss: 1, flat: 0.86, nv: 40, nu: 20 });
      s.tube([[q * 0.042, 0.0, 0.02], [q * 0.056, -0.06, 0.04], [q * 0.044, -0.14, 0.036], [q * 0.05, -0.19, 0.03]], (t) => 0.034 * T.pill(t, 0.4, 0.8), L.hair, { gloss: 0, flat: 0.8, nv: 24 });
      s.put({ at: [q * 0.004, 0.012, 0.058], turn: [-6, q * 12, q * 16], size: 0.86 }, () => bow(s, '#FF8F73', '#EF6F55'));
    }]),
  };

  // A small ribbon bow in the x-y plane: two full loops and a knot.
  function bow(s, c, d) {
    [-1, 1].forEach((q) => {
      s.ball([0.052, 0.04, 0.026], c, { nu: 22, nv: 16, warp: (p) => { const x = (p[0] * q + 0.052) / 0.104, w = 0.35 + 0.9 * ease(0, 0.75, x); return [q * (0.004 + x * 0.1), p[1] * w + 0.012 * x, p[2] * w + 0.012]; } });
      s.tube([[q * 0.02, 0.002, 0.034], [q * 0.052, 0.008, 0.042]], (t) => 0.0058 * T.pill(t, 0.2, 0.5), d, { nv: 8, nu: 8 });
    });
    s.ball([0.02, 0.023, 0.02], d, { nu: 14, nv: 10, warp: (p) => [p[0], p[1], p[2] + 0.018] });
  }

  // ---------- body ----------
  // Outline of the body [half width, height], from the neck to the seat; the clothes follow it.
  const trunk = (L) => [[0.02, L.torso + 0.004], [0.048, L.torso - 0.001], [L.chest * 0.84, L.torso - 0.018], [L.chest, L.torso - 0.05], [mix(L.chest, L.belly, 0.6), L.torso * 0.5], [L.belly, L.torso * 0.24], [L.belly * 0.9, 0.01], [0, -0.012]];
  const FLAT = 0.88;                                    // a body is a little flatter than wide
  function onBody(L) {                                 // a point on the chest: x along the cloth, y height, o above it
    const line = T.spline(trunk(L)), at = (y) => { let a = 0.05, b = 1; for (let i = 0; i < 18; i += 1) { const m = (a + b) / 2; if (line(m)[1] > y) a = m; else b = m; } return line(a)[0]; };
    return (x, y, o) => { const r = at(y) + o; return [Math.sin(x / r) * r, y, Math.cos(x / r) * r * FLAT]; };
  }
  // A flat piece sewn on the chest: outline(angle) → [x, y], `thick` high with a soft edge, `rim` = colour of the outer band.
  function patchOn(s, on, mid, outline, thick, colour, rim, under) {
    s.part(() => s.sheet(40, 10, (u, v) => { const p = outline(u * Math.PI * 2), r = 1 - v * 0.999; return on(mid[0] + p[0] * r, mid[1] + p[1] * r, v < 0.12 ? mix(under || -0.004, thick, Math.sqrt(v / 0.12)) : thick); }, rim ? (u, v) => (v < 0.26 ? rim : colour) : colour, { flip: false }));
  }
  const oval = (w, h, n) => (a) => { const c = Math.cos(a), i = Math.sin(a), p = 2 / (n || 2); return [Math.sign(c) * Math.pow(Math.abs(c), p) * w, Math.sign(i) * Math.pow(Math.abs(i), p) * h]; };
  const button = (s, on, x, y, colour, r) => { const p = on(x, y, 0.009); s.ball([r || 0.0125, r || 0.0125, 0.008], colour, { nu: 14, nv: 10, warp: (q) => [q[0] + p[0], q[1] + p[1], q[2] + p[2]] }); };
  const shoe = (s, colour, sole) => s.ball([0.043, 0.034, 0.06], [[0.68, colour], [1, sole]], { nu: 20, nv: 14, warp: (p) => [p[0] * (1 + p[2] * 1.2), Math.max(p[1], -0.021), p[2] + 0.018] });

  const WEAR = {
    // mint romper, white bib with a coral edge
    1: {
      sleeve: { to: 0.5, wide: 0.012, colour: '#96D8C6', edge: '#74C3AF', puff: 0.8 },
      body: (s, L, on) => {
        s.lathe(trunk(L), '#96D8C6', { z: FLAT });
        s.lathe([[L.belly * 0.93, 0.036], [L.belly * 1.05, 0.02], [L.belly * 1.03, -0.018], [L.belly * 0.72, -0.05], [0, -0.056]], '#96D8C6', { z: FLAT, nu: 44 });
        patchOn(s, on, [0, L.torso * 0.6], (a) => { const p = oval(0.079, 0.074, 2.5)(a); return [p[0] * (1 - 0.3 * ease(-0.01, 0.074, p[1])), p[1]]; }, 0.012, '#FFFDF7', '#FF9A86');
        s.lathe([[0.034, L.torso + 0.012], [0.053, L.torso + 0.008], [0.06, L.torso - 0.006], [0.05, L.torso - 0.012]], '#FF9A86', { z: 0.92, nv: 10, nu: 28 });
        const heart = (a) => { const x = Math.pow(Math.sin(a), 3), y = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16; return [x * 0.024, y * 0.023]; };
        patchOn(s, on, [0, L.torso * 0.5], heart, 0.0165, '#FFB64F', null, 0.0115);
      },
      leg: [[0.3, '#96D8C6'], [0.62, null], [1, '#FFFDF8']], shoe: ['#FFFDF8', '#F3E4D2'],
    },
    // pink dress with a round white collar
    2: {
      sleeve: { to: 0.48, wide: 0.016, colour: '#FF9FB6', edge: '#F582A0', puff: 1 },
      body: (s, L, on) => {
        s.lathe(trunk(L), '#FF9FB6', { z: FLAT });
        [-1, 1].forEach((q) => patchOn(s, on, [q * 0.034, L.torso - 0.026], (a) => { const p = oval(0.036, 0.023)(a), t = -q * 26 * RAD; return [p[0] * Math.cos(t) - p[1] * Math.sin(t), p[0] * Math.sin(t) + p[1] * Math.cos(t)]; }, 0.0125, '#FFFDF8'));
        s.lathe([[0.034, L.torso + 0.01], [0.05, L.torso + 0.006], [0.058, L.torso - 0.01], [0.048, L.torso - 0.016]], '#FFFDF8', { z: 0.92, nv: 10, nu: 28 });
        button(s, on, 0, L.torso * 0.62, '#FFC94D'); button(s, on, 0, L.torso * 0.4, '#FFC94D');
      },
      skirt: (s, L) => s.lathe([[L.belly * 0.86, L.torso * 0.34], [L.belly * 1.03, L.torso * 0.22], [L.belly * 1.32, -0.03], [L.belly * 1.5, -0.085], [L.belly * 1.42, -0.099], [0.07, -0.07], [0, -0.066]], [[0.52, '#FF9FB6'], [0.6, '#FFFDF8'], [1, '#FF9FB6']], { z: 0.92, nu: 72, nv: 30, wave: (g, t) => 1 + 0.045 * ease(0.15, 0.55, t) * Math.cos(g * 10) }),
      leg: [[0.55, null], [1, '#FFFDF8']], shoe: ['#FF8F73', '#FFF6EA'],
    },
    // blue hoodie: hood behind the neck, two strings, a pocket
    3: {
      sleeve: { to: 0.93, wide: 0.0115, colour: '#86B7E4', edge: '#5F97CC', cuff: 0.8 },
      body: (s, L, on) => {
        const wide = Object.assign({}, L, { chest: L.chest + 0.007, belly: L.belly + 0.013 });
        s.lathe(trunk(wide), [[0.86, '#86B7E4'], [1, '#5F97CC']], { z: FLAT + 0.02 });
        s.put({ at: [0, L.torso + 0.004, -0.048], turn: [-16, 0, 0] }, () => s.lathe([[0.03, 0.026], [0.076, 0.03], [0.1, 0.008], [0.094, -0.022], [0.05, -0.034], [0, -0.03]], '#86B7E4', { z: 0.74, nu: 36, nv: 20 }));   // the hood, lying down
        s.lathe([[0.04, L.torso + 0.016], [0.06, L.torso + 0.014], [0.072, L.torso - 0.002], [0.066, L.torso - 0.018], [0.05, L.torso - 0.02]], '#5F97CC', { z: 0.92, nv: 12, nu: 32, lift: (g) => -0.012 * Math.pow(Math.max(0, Math.cos(g)), 3) });
        const out = onBody(wide);
        patchOn(s, out, [0, L.torso * 0.3], (a) => { const p = oval(0.064, 0.033, 5)(a); return [p[0] * (1 - 0.26 * ease(-0.02, 0.033, p[1])), p[1]]; }, 0.009, '#A9CDEE');
        [-1, 1].forEach((q) => { const pts = [[q * 0.024, L.torso - 0.024], [q * 0.029, L.torso - 0.055], [q * 0.026, L.torso - 0.088 - (q > 0 ? 0.012 : 0)]].map(([x, y]) => out(x, y, 0.0075)); s.tube(pts, (t) => 0.0052 * T.pill(t, 0.1), '#FFFDF8', { nu: 8, nv: 14 }); });
      },
      leg: [[0.62, '#6E88BC'], [0.76, null], [1, '#FFFDF8']], wide: 1.16, shoe: ['#FFC94D', '#FFF6EA'],
    },
    // lilac pinafore over a white blouse
    4: {
      sleeve: { to: 0.46, wide: 0.021, colour: '#FFFDF8', edge: '#E9DDF4', puff: 1 },
      body: (s, L, on) => {
        s.lathe(trunk(L), [[0.62, '#FFFDF8'], [1, '#AC9BE2']], { z: FLAT });
        [-1, 1].forEach((q) => patchOn(s, on, [q * 0.032, L.torso - 0.024], (a) => { const p = oval(0.034, 0.02)(a), t = -q * 30 * RAD; return [p[0] * Math.cos(t) - p[1] * Math.sin(t), p[0] * Math.sin(t) + p[1] * Math.cos(t)]; }, 0.011, '#FFD3DC'));
        const wide = Object.assign({}, L, { belly: L.belly + 0.006 });
        s.lathe([[L.chest * 0.98, L.torso * 0.47], [L.chest * 1.06, L.torso * 0.44], [wide.belly * 1.02, L.torso * 0.25], [wide.belly * 0.9, 0.01], [0, -0.004]], '#AC9BE2', { z: FLAT + 0.01 });
        patchOn(s, on, [0, L.torso * 0.54], (a) => { const p = oval(0.05, 0.05, 5)(a); return [p[0] * (1 - 0.12 * ease(0, 0.05, p[1])), p[1]]; }, 0.0095, '#AC9BE2');
        [-1, 1].forEach((q) => {
          const pts = [on(q * 0.041, L.torso * 0.7, 0.011), on(q * 0.05, L.torso * 0.86, 0.01), [q * 0.053, L.torso - 0.008, 0.03], [q * 0.053, L.torso - 0.004, -0.03], [q * 0.044, L.torso * 0.8, -L.chest * FLAT - 0.004], [q * 0.034, L.torso * 0.46, -L.belly * FLAT - 0.004]];
          s.tube(pts, (t) => 0.0135 * T.pill(t, 0.05), '#AC9BE2', { flat: 0.42, up: (p) => [p[0] * 0.4, p[1] - L.torso * 0.55, p[2]], nv: 34, nu: 12 });
          button(s, on, q * 0.037, L.torso * 0.67, '#FFC94D', 0.011);
        });
      },
      skirt: (s, L) => s.lathe([[L.belly * 0.9, L.torso * 0.36], [L.belly * 1.1, L.torso * 0.26], [L.belly * 1.42, -0.03], [L.belly * 1.66, -0.095], [L.belly * 1.58, -0.108], [0.07, -0.08], [0, -0.076]], '#AC9BE2', { z: 0.92, nu: 80, nv: 28, wave: (g, t) => 1 + 0.05 * ease(0.15, 0.55, t) * Math.cos(g * 12) }),
      leg: [[0.62, null], [0.66, '#AC9BE2'], [1, '#FFFDF8']], shoe: ['#FF8F73', '#FFF6EA'],
    },
  };

  // ---------- an arm that bends ----------
  // A tube from shoulder to wrist round the elbow; bend(shoulder, elbow, wrist, side) moves its points. radius(t); colour: bands [[to, colour], ...].
  // `side` = the direction across the plane in which the arm bends: with it the tube never twists.
  function limb(THREE, pen, radius, colour, from, to, q) {
    const nu = 14, nv = 22, n = (nu + 1) * (nv + 1), g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [], c = new THREE.Color();
    const row = (j) => 0.5 - 0.5 * Math.cos(j / nv * Math.PI);       // closer together at the round ends
    for (let j = 0; j <= nv; j += 1) for (let i = 0; i <= nu; i += 1) {
      const k = j * (nu + 1) + i;
      c.set((colour.find(([end]) => row(j) <= end + 1e-6) || colour[colour.length - 1])[1]).toArray(col, k * 3);
      uv[k * 2] = i / nu; uv[k * 2 + 1] = j / nv;
      if (i < nu && j < nv) { const b = k + nu + 1; idx.push(k, b, k + 1, k + 1, b, b + 1); }
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('gloss', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setIndex(idx);
    const mesh = pen.draw(g, q);
    mesh.frustumCulled = false; if (mesh.hull) mesh.hull.frustumCulled = false;
    mesh.bend = (S, E, W, side) => {
      // straight, round the elbow, straight: a quadratic curve cuts the corner
      const cut = 0.62, a = add(E.map((v, i) => S[i] + (v - S[i]) * (1 - cut)), [0, 0, 0], 0), b = E.map((v, i) => W[i] + (v - W[i]) * (1 - cut)), line = (t) => {
        if (t < 0.3) return S.map((v, i) => mix(v, a[i], t / 0.3));
        if (t > 0.7) return W.map((v, i) => mix(v, b[i], (1 - t) / 0.3));
        const f = (t - 0.3) / 0.4; return a.map((v, i) => (1 - f) * (1 - f) * v + 2 * f * (1 - f) * E[i] + f * f * b[i]);
      };
      const long = Math.hypot(...add(S, E, -1)) + Math.hypot(...add(E, W, -1));
      for (let j = 0; j <= nv; j += 1) {
        const v = row(j), t = mix(from, to, v), p = line(t), D = unit(add(line(Math.min(1, t + 0.02)), line(Math.max(0, t - 0.02)), -1)), N = unit(cross(side, D)), r = radius(v), dr = (radius(Math.min(1, v + 0.01)) - radius(Math.max(0, v - 0.01))) / 0.02 / (long * (to - from));
        for (let i = 0; i <= nu; i += 1) {
          const k = (j * (nu + 1) + i) * 3, h = i / nu * Math.PI * 2, ca = Math.cos(h), sa = Math.sin(h), slope = clamp(dr, -8, 8), l = 1 / Math.hypot(1, slope);
          for (let x = 0; x < 3; x += 1) { const o = side[x] * ca + N[x] * sa; pos[k + x] = p[x] + o * r; nor[k + x] = (o - D[x] * slope) * l; }
        }
      }
      g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
    };
    return mesh;
  }
  // Where the elbow is: between shoulder and wrist, out to the side `pole` when the arm is not stretched.
  function elbow(S, W, a, b, pole) {
    const d = add(W, S, -1), l = Math.max(1e-4, Math.hypot(...d)), u = d.map((v) => v / l), far = Math.min(l, a + b - 1e-4), x = (a * a - b * b + far * far) / (2 * far), h = Math.sqrt(Math.max(0, a * a - x * x));
    const along = pole[0] * u[0] + pole[1] * u[1] + pole[2] * u[2], out = unit(add(pole, u, -along));
    return { E: add(add(S, u, x / far * l), out, h), side: unit(cross(u, out)) };
  }
  // A hand hangs from the wrist: fingers to -y, palm to +z, thumb to the side of the body (q = -1 for the hand on the left of the picture).
  function hand(s, L, q) {
    const c = L.skin, z = L.hand;
    s.put({ size: z }, () => {
      s.ball([0.031, 0.036, 0.0195], c, { nu: 22, nv: 16, warp: (p) => [p[0] * (1 - 8 * Math.max(0, p[1])), p[1] - 0.027, p[2]] });
      [-0.0235, -0.008, 0.008, 0.0235].forEach((x, i) => { const end = i === 0 || i === 3 ? 0.01 : 0; s.tube([[x * 0.8, -0.036, 0], [x * 1.1, -0.062 + end * 0.6, 0.002], [x * 1.34, -0.086 + end, 0.006]], (t) => 0.0098 * T.pill(t, 0.2, 0.3), c, { nu: 12, nv: 14 }); });
      s.tube([[-q * 0.014, -0.012, 0.003], [-q * 0.036, -0.028, 0.008], [-q * 0.05, -0.05, 0.012]], (t) => 0.0112 * T.pill(t, 0.2, 0.32), c, { nu: 12, nv: 14 });
    });
  }

  // ---------- one child ----------
  function child(THREE, pen, age, detail) {
    const L = LOOKS[age], W = WEAR[age], H = K.headOf(L.shape), group = () => new THREE.Group(), mesh = (fn, q) => { const s = T.Soup(THREE, detail); fn(s); return pen.draw(s.done(), q); };
    const SKIN = { shade: '#F7C9BB', edge: -0.42 }, LIMB = { shade: SKIN.shade, edge: -0.1 }, HAIRS = { shade: '#C9A9A6' }, on = onBody(L);
    L.browInk = '#' + new THREE.Color(L.hair).multiplyScalar(0.62).getHexString();
    const root = group(), squash = group(), hip = group(), neck = group(), head = group(), legs = group();
    root.add(squash); squash.add(legs, hip);
    hip.position.y = L.leg;
    const body = group();                                // breathes
    body.add(mesh((s) => W.body(s, L, on)));
    if (W.skirt) hip.add(mesh((s) => W.skirt(s, L)));
    hip.add(body, neck);
    neck.position.set(0, L.torso + NECK, 0.004);
    hip.add(mesh((s) => s.lathe([[0, 0.06], [0.038, 0.05], [0.041, 0.018], [0.046, 0], [0.052, -0.014], [0, -0.024]].map(([r, y]) => [r, y + L.torso]), L.skin, { nu: 24, nv: 14 }), { shade: '#F9D3C6', edge: 0.1 }));
    neck.add(head);
    head.scale.setScalar(L.head);
    head.add(mesh((s) => {
      s.sheet(44, 34, (u, v) => { const g = u * Math.PI * 2, h = v * Math.PI; return H.skull([Math.sin(g) * Math.sin(h), Math.cos(h), Math.cos(g) * Math.sin(h)], 0); }, L.skin);
      const x = L.shape.wide * (1 + L.shape.cheek * 0.5);
      [-1, 1].forEach((q) => { s.ball([0.028, 0.037, 0.025], L.skin, { nu: 18, nv: 14, warp: (p) => [p[0] + q * (x + 0.006), p[1] + 0.164, p[2] + 0.006] }); s.ball([0.013, 0.021, 0.013], L.blush, { nu: 12, nv: 10, warp: (p) => [p[0] + q * (x + 0.0245), p[1] + 0.164, p[2] + 0.013] }); });
    }, SKIN));
    head.add(mesh((s) => HAIR[age](s, H, L), HAIRS));
    const tails = (TAILS[age] || []).map(([at, fn]) => { const g = group(); g.position.fromArray(at); g.add(mesh((s) => fn(s, L), HAIRS)); head.add(g); return g; });
    const size = 512, sheet = document.createElement('canvas'), ink = sheet.getContext('2d');
    sheet.width = size; sheet.height = size;
    const map = new THREE.CanvasTexture(sheet);
    map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 8;
    const face = new THREE.Mesh(H.faceSheet(THREE), new THREE.MeshBasicMaterial({ map: map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    head.add(face);
    const wide = W.wide || 1;
    [-1, 1].forEach((q) => {
      const g = mesh((s) => {
        s.lathe([[0.03, 0.03], [0.045 * wide, 0], [0.043 * wide, -L.leg * 0.42], [0.038 * wide, -L.leg * 0.78], [0.03, -L.leg + 0.01], [0, -L.leg + 0.006]], W.leg.map(([a, c]) => [a, c || L.skin]), { nu: 22, nv: 24 });
        s.put({ at: [0, -L.leg + 0.021, 0] }, () => shoe(s, W.shoe[0], W.shoe[1]));
      }, { shade: '#F6D3C8', edge: -0.15 });
      g.position.set(q * 0.05, L.leg, 0);
      legs.add(g);
    });

    // arms, index 0 on the left of the picture
    const A = W.sleeve, half = L.arm / 2, arms = [-1, 1].map((q) => {
      const g = group(), r = L.girth, arm = limb(THREE, pen, (t) => mix(r, r * 0.6, ease(0.3, 0.95, t)) * T.pill(t, 0.12, 0.06), [[1, L.skin]], 0, 1, LIMB);
      const cut = A.cuff || 0.82, up = limb(THREE, pen, (t) => {
        if (A.puff) return t < cut ? (r + 0.005) * T.pill(t, 0.2) + A.wide * Math.pow(Math.sin(Math.PI * clamp(t / cut * 0.94 + 0.03, 0, 1)), 0.6) : (r + 0.007) * T.pill(t, 0.01, 0.05);   // a ball of cloth, gathered in a band
        const cloth = r + A.wide * (1 - 0.25 * ease(cut - 0.06, cut, t));
        return cloth * T.pill(t, 0.16) * (t > 0.965 ? mix(1, 0.72, (t - 0.965) / 0.035) : 1) * Math.min(1, 0.55 + 6 * t);
      }, [[cut, A.colour], [1, A.edge]], 0, A.to, { shade: A.colour === '#FFFDF8' ? '#D9CDE8' : undefined });
      const h = group();
      h.add(mesh((s) => hand(s, L, q), { shade: SKIN.shade, edge: -0.1, wide: pen.shared.uWide.value * 0.7 }));
      g.add(arm, up, h);
      hip.add(g);
      return { q: q, arm: arm, up: up, hand: h, S: [q * (L.chest - L.girth * 0.5), L.torso - 0.012 - L.girth, 0] };
    });

    // ---------- where the hands go ----------
    // Every place: [wrist, palm (which way it looks), pole (where the elbow goes), fingers (which way they point)], seen from the hip.
    const v3 = new THREE.Vector3(), inHead = (p) => { head.updateWorldMatrix(true, false); hip.updateWorldMatrix(true, false); return hip.worldToLocal(head.localToWorld(v3.fromArray(p))).toArray(); };
    const REACH = L.arm;
    const PLACES = {
      side: (q) => [[q * (L.chest + REACH * 0.42), L.torso - 0.05 - REACH * 0.8, 0.03], [-q, 0, 0.3], [q, 0, -0.6], [q * 0.35, -1, 0.1]],
      desk: (q, d) => [[q * (L.chest * 0.92), d.desk + 0.024, REACH * 0.82], [0, -1, 0.1], [q, -0.35, -0.3], [-q * 0.25, -0.12, 1]],
      up: (q, d) => { const w = Math.sin(d.time * 15 + (q > 0 ? 0.9 : 0)) * (d.calm ? 0 : 1); return [[q * (0.235 + 0.012 * w), L.torso + REACH * 0.36 + 0.018 * w, 0.085], [0, 0.05, 1], [q, -0.9, -0.1], [q * (0.42 + 0.2 * w), 1, 0.06]]; },
      clap: (q, d) => { const w = d.calm ? 0.35 : Math.abs(Math.sin(d.time * 11)); return [[q * (0.022 + 0.04 * w), L.torso * 0.62 + 0.008 * w, L.belly * FLAT + 0.075], [-q, 0, 0.35], [q, -0.8, -0.2], [-q * 0.12, 1, 0.5]]; },
      mouth: (q) => { const z = L.shape.deep; return [inHead([q * 0.068, 0.2 + L.mouthY - 0.062, z + 0.026]), [-q * 0.1, 0.1, -1], [q, -0.7, 0.2], [-q * 0.62, 0.8, 0.02]]; },
      cheeks: (q) => [inHead([q * 0.176, 0.2 + L.blushY - 0.066, 0.15]), [-q * 0.8, 0.1, -0.6], [q, -0.7, 0.1], [q * 0.06, 1, 0.12]],
    };
    const hold = arms.map(() => null), basis = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
    // k: how far each hand goes to its new place in this step, 1 = at once
    function reach(i, place, d, k) {
      const a = arms[i], goal = PLACES[place](a.q, d), now = hold[i];
      hold[i] = now ? goal.map((v, n) => (n ? unit(v.map((x, j) => mix(now[n][j], x, k))) : v.map((x, j) => mix(now[n][j], x, k)))) : goal.map((v, n) => (n ? unit(v) : v));
      const [wrist, palm, pole, fingers] = hold[i], e = elbow(a.S, wrist, half, half, pole);
      a.arm.bend(a.S, e.E, wrist, e.side); a.up.bend(a.S, e.E, wrist, e.side);
      Y.fromArray(fingers).negate(); Z.fromArray(palm); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z);
      a.hand.quaternion.setFromRotationMatrix(basis.makeBasis(X, Y, Z));
      a.hand.position.fromArray(wrist);
    }

    // ---------- the face, drawn again only when it changes ----------
    let drawn = '';
    function express(f) {
      const e = { eyes: typeof f.eyes === 'number' ? Math.round(clamp(f.eyes, 0, 1) * 5) / 5 : f.eyes, mouth: f.mouth, x: Math.round(clamp(f.x, -1, 1) * 5) / 5, y: Math.round(clamp(f.y, -1, 1) * 5) / 5, brow: Math.round((f.brow || 0) * 4) / 4 }, key = JSON.stringify(e);
      if (key === drawn) return;
      drawn = key;
      drawFace(ink, size, L, e);
      map.needsUpdate = true;
    }

    // ---------- alive ----------
    // d: { mood: 'wait' | 'good' | 'much', near: 0 … 1 how far the paste has grown, look: [to its left, up] in degrees, desk: height of the table seen
    // from the hip or null, hold: the tube is being squeezed, calm: no movement }. at() puts a child in a pose at once, for pictures.
    const me = { time: 0, since: 0, mood: 'wait', blink: 1.4 + age * 0.45, lean: 0, yaw: 0, pitch: 0, roll: 0, up: 0, side: 0 };
    function act(dt, d) {
      const calm = !!d.calm, k = calm || !dt ? 1 : 1 - Math.exp(-9 * dt), quick = calm || !dt ? 1 : 1 - Math.exp(-15 * dt), wave = calm ? () => 0 : Math.sin;
      if (d.mood !== me.mood) { me.mood = d.mood; me.since = 0; }
      me.time += dt; me.since += dt;
      const t = me.time, s = me.since, good = d.mood === 'good', much = d.mood === 'much', look = d.look || [0, 0], near = d.near || 0;
      me.blink -= dt;
      if (me.blink < -0.17) me.blink = 1.7 + (Math.sin(t * 7.3 + age * 2) + 1) * 1.5;
      const shut = me.blink < 0 && !calm ? Math.abs(me.blink + 0.085) / 0.085 : 1;
      // good: two or three small hops; much: a start backwards
      const hop = good && !calm ? Math.abs(Math.sin(s * 7.4)) * Math.exp(-s * 0.9) : 0, start = much && !calm ? Math.exp(-s * 5) * Math.sin(Math.min(s * 14, Math.PI)) : 0;
      me.up = hop * 0.05 + start * 0.02;
      me.lean += ((good ? -3 : much ? -7 : 3 + near * 11 + (d.hold ? 2 : 0)) - me.lean) * k;
      me.yaw += ((good ? look[0] * 0.15 : look[0] * 0.62) - me.yaw) * k;
      me.pitch += ((good ? -6 : much ? 3 : clamp(-look[1] * 0.3 - 2, -10, 14)) - me.pitch) * k;
      me.roll += ((good ? 5 * wave(s * 7.4) : much ? -4 : 2.5 * wave(t * 0.9 + age)) - me.roll) * k;
      squash.position.y = me.up;
      const press = 1 + (good && !calm ? 0.035 * Math.cos(s * 14.8) * Math.exp(-s * 0.9) : 0);
      squash.scale.set(1 / Math.sqrt(press), press, 1 / Math.sqrt(press));
      const breath = 1 + 0.012 * wave(t * 2.3 + age);
      body.scale.set(breath, 1, breath);
      hip.rotation.set(me.lean * RAD, me.yaw * 0.22 * RAD, 0, 'YXZ');
      neck.position.y = L.torso + NECK + 0.0022 * wave(t * 2.3 + age - 0.4);
      head.rotation.set((me.pitch - me.lean * 0.75) * RAD, me.yaw * 0.78 * RAD, me.roll * RAD, 'YXZ');
      tails.forEach((g, i) => { const q = i ? 1 : -1; g.rotation.set(3 * wave(t * 1.9 + i) * RAD, 0, (-me.roll * 0.8 + q * (hop * 16 + 2 * wave(t * 2.2 + i * 2))) * RAD); });
      const rest = d.desk === null || d.desk === undefined ? 'side' : 'desk', put = { desk: d.desk, time: s, calm: calm };
      if (good) { reach(0, L.cheer, put, quick); reach(1, L.cheer, put, quick); } else if (much) { reach(0, L.fright === 'cheeks' ? 'cheeks' : rest, put, quick); reach(1, L.fright, put, quick); } else {
        reach(0, rest, put, k); reach(1, rest, put, k);
      }
      express({ eyes: good ? 'happy' : much ? 'wide' : shut, mouth: good ? 'grin' : much ? 'oh' : d.hold && near > 0.3 ? 'ah' : 'smile', x: good ? 0 : look[0] / 34, y: good ? 0 : clamp(look[1] / 30, -1, 1), brow: much ? 1 : good ? 0.5 : d.hold ? 0.5 : 0 });
    }
    // the whole pose at once, `time` seconds into a mood
    function at(d, time) { me.mood = d.mood; me.time = 1; me.since = time || 0; me.blink = 1; hold[0] = hold[1] = null; for (let i = 0; i < 3; i += 1) act(0, d); }
    at({ mood: 'wait' });
    return { age: age, root: root, head: head, legs: legs, act: act, at: at, high: L.leg + L.torso + 0.41, hip: L.leg };
  }

  window.DenteChildren = { child: child, AGES: Object.keys(LOOKS).map(Number) };
})();
