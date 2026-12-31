// The chibi children of the kids corner (Phase 2, P2-A3): shapes, hair, clothes, face, and one pose function. Drawn with toon.js.
// A child is 1 high, stands on y = 0 and looks to +z. Knows nothing about the room: kids-room.js tells it what to do.
// Our own children: made for this site, after nobody.
(function () {
  'use strict';
  const T = window.DenteToon, RAD = T.RAD, mix = T.mix, ease = T.ease, clamp = T.clamp;

  const LOOKS = {
    // girl, long hair, big bow, dress
    bow: { skin: '#FFE3CE', blush: '#FF9E8C', hair: '#7A4B39', gloss: '#A46C50', eye: '#4A2A22', lash: true, noEars: true },
    // boy, short hair with a tuft, overalls
    dungarees: { skin: '#FBD6B5', blush: '#F79478', hair: '#4B322C', eye: '#3A231E' },
    // girl, two tails, striped shirt
    stripes: { skin: '#F6CBA5', blush: '#F08A6E', hair: '#5D3A2F', eye: '#3E251F', lash: true },
    // small boy with a sun hat
    hat: { skin: '#FFDDC2', blush: '#FF9A86', hair: '#8A5A3F', eye: '#46291F' },
  };

  // ---------- head ----------
  const FACE = 0.4, MIDDLE = -0.035;                    // the drawn face: 0.4 × 0.4 large, so it stays a clean drawing at any size
  const C = [0, 0.2, 0];                                // middle of the head, seen from the neck
  const dirOf = (az, el) => [Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), Math.cos(az * RAD) * Math.cos(el * RAD)];
  // The children of the corner share one shape of head; the children of the toothpaste game bring their own (game-children.js).
  const SHAPE = { wide: 0.226, top: 0.208, low: 0.182, deep: 0.206, cheek: 0.075, cheekAt: -0.38, cheekHigh: 0.33 };
  // Everything that lies on a head of this shape: its skin, hair and face.
  function headOf(shape) {
    const H = Object.assign({}, SHAPE, shape);
    // point of the head in direction d, `off` above the skin: wide soft cheeks, small chin, flat at the front
    function skull(d, off) {
      const cheek = Math.exp(-Math.pow((d[1] - H.cheekAt) / H.cheekHigh, 2)), front = Math.max(0, d[2]);
      return [C[0] + d[0] * H.wide * (1 + H.cheek * cheek) + d[0] * off, C[1] + d[1] * (d[1] < 0 ? H.low : H.top) + d[1] * off, C[2] + d[2] * H.deep * (1 - 0.05 * front * front) + d[2] * off];
    }
    // A lock that lies on the head: points [azimuth, elevation, height above the skin] from root to tip.
    function lock(s, points, w, h, colour, o) {
      const opt = Object.assign({ gloss: 1, nu: 16, nv: 22, root: 0.25, tip: 0.55, power: 1, belly: 0.35 }, o), line = T.spline(points);
      const at = (t) => { const p = line(t); return [dirOf(p[0], p[1]), p[2]]; };
      s.sheet(opt.nu, opt.nv, (u, v) => {
        const t = 0.5 - 0.5 * Math.cos(v * Math.PI), a = at(t), T1 = T.unit(T.add(skull(at(Math.min(1, t + 0.01))[0], 0), skull(at(Math.max(0, t - 0.01))[0], 0), -1));
        const B = T.unit(T.cross(T1, a[0])), g = u * Math.PI * 2, f = Math.pow(T.pill(t, opt.root, opt.tip), opt.power), side = Math.cos(g) * w * f / 0.23, up = Math.sin(g);
        const d = T.unit(T.add(a[0].map((x) => x * Math.cos(side)), B, Math.sin(side)));
        return skull(d, a[1] + h * Math.pow(f, 0.7) * (up > 0 ? up : up * opt.belly));
      }, colour, opt);
    }
    // The hair on the skull itself: edge(azimuth) = elevation where it ends, puff(azimuth, elevation) = how far it stands off.
    function cap(s, edge, puff, colour) {
      s.sheet(48, 26, (u, v) => {
        const az = u * 360 - 180, e = edge(az), k = Math.min(1, v / 0.86), el = mix(90, e, k), end = clamp((v - 0.86) / 0.14, 0, 1);
        const off = puff(az, el) * Math.sqrt(1 - Math.pow(Math.max(0, k - 0.8) / 0.2, 2) * 0.45);
        return skull(dirOf(az, el - 4 * Math.sin(end * Math.PI / 2)), mix(off, -0.03, end * end));
      }, colour, { gloss: 2 });
    }

    // The sheet for the face, over the front of the head, 0.4 × 0.4 large.
    function faceSheet(THREE) {
      const g = new THREE.BufferGeometry(), pos = [], uv = [], idx = [], nor = [], n = 30;
      for (let j = 0; j <= n; j += 1) for (let i = 0; i <= n; i += 1) {
        const x = (i / n - 0.5) * FACE, y = (0.5 - j / n) * FACE + MIDDLE;
        // the direction in which the head has this x and y
        let d = [x / 0.24, y / 0.19, 0], l = Math.hypot(d[0], d[1]);
        if (l > 0.985) { d = [d[0] / l * 0.985, d[1] / l * 0.985, 0]; }
        for (let k = 0; k < 6; k += 1) { d[2] = Math.sqrt(Math.max(0.001, 1 - d[0] * d[0] - d[1] * d[1])); const p = skull(d, 0.003); d[0] += (x - (p[0] - C[0])) * 3.2; d[1] += (y - (p[1] - C[1])) * 3.6; l = Math.hypot(d[0], d[1]); if (l > 0.985) { d[0] *= 0.985 / l; d[1] *= 0.985 / l; } }
        d[2] = Math.sqrt(Math.max(0.001, 1 - d[0] * d[0] - d[1] * d[1]));
        pos.push(...skull(d, 0.003)); nor.push(...d); uv.push(i / n, j / n);
        if (i < n && j < n) { const a = j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      return g;
    }
    return { skull: skull, lock: lock, cap: cap, faceSheet: faceSheet };
  }
  const { skull, lock, cap, faceSheet } = headOf();

  // ---------- face ----------
  // eyes: 0 shut … 1 open, or 'happy' (two arcs), 'wink'; mouth: smile, open, o, teeth (a grin for the brush); wide: how far 'open' and 'teeth'
  // are open, 0 … 1; look: where the eyes go, -1 … 1
  function drawFace(c, size, look, f) {
    const k = size / FACE, X = (x) => (x + FACE / 2) * k, Y = (y) => (FACE / 2 - (y - MIDDLE)) * k;
    c.clearRect(0, 0, size, size);
    c.lineCap = 'round'; c.lineJoin = 'round';
    [-1, 1].forEach((s) => {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, look.blush + 'C8'); g.addColorStop(0.6, look.blush + '90'); g.addColorStop(1, look.blush + '00');
      c.save(); c.translate(X(s * 0.137), Y(-0.094)); c.scale(0.036 * k, 0.024 * k); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
    });
    [-1, 1].forEach((s) => {
      const x = s * 0.09 + f.x * 0.009, y = -0.043 + f.y * 0.007, rx = 0.0325, ry = 0.0475;
      const open = f.eyes === 'happy' ? 'arc' : f.eyes === 'wink' ? (s > 0 ? 'arc' : 1) : f.eyes;
      c.strokeStyle = look.eye;
      if (open === 'arc' || open < 0.18) {
        c.lineWidth = 0.0105 * k; c.beginPath();
        if (open === 'arc') { c.moveTo(X(x - 0.032), Y(y - 0.014)); c.quadraticCurveTo(X(x), Y(y + 0.036), X(x + 0.032), Y(y - 0.014)); }
        else { c.moveTo(X(x - 0.031), Y(y - 0.012)); c.quadraticCurveTo(X(x), Y(y - 0.032), X(x + 0.031), Y(y - 0.012)); }
        c.stroke();
      } else {
        const h = ry * open, low = y - ry * (1 - open) * 0.55;
        c.save();
        c.beginPath(); c.ellipse(X(x), Y(low), rx * k, h * k, 0, 0, 7); c.clip();
        c.fillStyle = look.eye; c.fillRect(0, 0, size, size);
        const g = c.createLinearGradient(0, Y(low + h), 0, Y(low - h));
        g.addColorStop(0.45, '#FFB07A00'); g.addColorStop(1, '#D9845A9C');
        c.fillStyle = g; c.fillRect(0, 0, size, size);
        c.fillStyle = '#FFFFFF';
        c.beginPath(); c.ellipse(X(x - 0.009), Y(low + h * 0.42), 0.0105 * k, 0.0125 * k * Math.min(1, open + 0.1), 0, 0, 7); c.fill();
        c.beginPath(); c.arc(X(x + 0.0115), Y(low - h * 0.42), 0.0048 * k, 0, 7); c.fill();
        c.restore();
        if (look.lash) { c.lineWidth = 0.0075 * k; c.beginPath(); [0.5, 0.12].forEach((q) => { c.beginPath(); c.moveTo(X(x + s * rx * 0.86), Y(low + h * q)); c.quadraticCurveTo(X(x + s * rx * 1.12), Y(low + h * q), X(x + s * rx * 1.3), Y(low + h * (q + 0.12))); c.stroke(); }); }
      }
    });
    const my = -0.104, mx = f.x * 0.004;
    c.save();
    c.strokeStyle = '#8E4334'; c.lineWidth = 0.0068 * k;
    c.beginPath();
    if (f.mouth === 'teeth') {
      const deep = 0.04 * f.wide, w = 0.03 + 0.008 * f.wide;
      c.moveTo(X(mx - w), Y(my + 0.009)); c.quadraticCurveTo(X(mx), Y(my + 0.004), X(mx + w), Y(my + 0.009)); c.bezierCurveTo(X(mx + w), Y(my + 0.004 - deep * 1.25), X(mx - w), Y(my + 0.004 - deep * 1.25), X(mx - w), Y(my + 0.009)); c.closePath();
      c.fillStyle = '#FFFFFF'; c.fill();
      c.save(); c.clip(); c.lineWidth = 0.003 * k; c.strokeStyle = '#E3B7A8'; c.beginPath(); c.moveTo(X(mx - w), Y(my + 0.002 - deep * 0.42)); c.quadraticCurveTo(X(mx), Y(my - 0.004 - deep * 0.42), X(mx + w), Y(my + 0.002 - deep * 0.42));
      [-0.6, -0.2, 0.2, 0.6].forEach((q) => { c.moveTo(X(mx + q * w), Y(my + 0.012)); c.lineTo(X(mx + q * w * 0.94), Y(my - 0.04)); }); c.stroke(); c.restore();
      c.beginPath(); c.moveTo(X(mx - w), Y(my + 0.009)); c.quadraticCurveTo(X(mx), Y(my + 0.004), X(mx + w), Y(my + 0.009)); c.bezierCurveTo(X(mx + w), Y(my + 0.004 - deep * 1.25), X(mx - w), Y(my + 0.004 - deep * 1.25), X(mx - w), Y(my + 0.009)); c.closePath(); c.stroke();
    } else if (f.mouth === 'open') {
      c.moveTo(X(mx - 0.027), Y(my + 0.006)); c.quadraticCurveTo(X(mx), Y(my + 0.0005), X(mx + 0.027), Y(my + 0.006)); c.bezierCurveTo(X(mx + 0.024), Y(my - 0.044 * f.wide), X(mx - 0.024), Y(my - 0.044 * f.wide), X(mx - 0.027), Y(my + 0.006)); c.closePath();
      c.fillStyle = '#A94A42'; c.fill(); c.stroke();
      c.clip(); c.fillStyle = '#FF9C93'; c.beginPath(); c.ellipse(X(mx), Y(my - 0.036), 0.017 * k, 0.013 * k, 0, 0, 7); c.fill();
    } else if (f.mouth === 'o') { c.ellipse(X(mx), Y(my - 0.006), 0.0095 * k, 0.012 * k, 0, 0, 7); c.fillStyle = '#A94A42'; c.fill(); c.stroke(); } else { c.moveTo(X(mx - 0.016), Y(my + 0.003)); c.quadraticCurveTo(X(mx), Y(my - 0.0135), X(mx + 0.016), Y(my + 0.003)); c.stroke(); }
    c.restore();
  }

  // ---------- hair ----------
  const HAIR = {
    bow: (s, swing, L) => {
      cap(s, (az) => { const a = Math.abs(az); return a < 48 ? 24 : mix(24, -36, ease(48, 84, a)); }, (az, el) => 0.03 + 0.016 * ease(-10, 60, el), L.hair);
      // long hair behind: one mass with soft waves at its end
      s.lathe([[0.02, 0.36], [0.16, 0.33], [0.232, 0.22], [0.25, 0.1], [0.248, -0.02], [0.262, -0.12], [0.235, -0.185], [0.12, -0.2], [0, -0.195]], L.hair, {
        z: 0.62, nu: 72, nv: 36, gloss: 1,
        wave: (g, t) => 1 + 0.035 * ease(0.35, 0.8, t) * Math.cos(g * 9), lift: (g, t) => 0.016 * ease(0.6, 0.85, t) * Math.cos(g * 9),
        warp: (p) => { const low = ease(0.12, 0.02, p[1]); return [p[0], p[1], (p[2] > 0 ? p[2] * (1 - 0.8 * low) : p[2]) - 0.085 - 0.03 * ease(0.1, -0.15, p[1])]; },   // behind the shoulders it is flat: room for the arms
      });
      // fringe, from the outside in; the parting is a little to one side
      lock(s, [[-30, 74, 0.03], [-60, 46, 0.036], [-70, 14, 0.036], [-68, -16, 0.03]], 0.068, 0.03, L.hair);
      lock(s, [[30, 74, 0.03], [60, 46, 0.036], [70, 14, 0.036], [68, -16, 0.03]], 0.068, 0.03, L.hair);
      lock(s, [[-14, 76, 0.03], [-38, 48, 0.036], [-41, 20, 0.034], [-34, 3, 0.026]], 0.074, 0.03, L.hair);
      lock(s, [[24, 76, 0.03], [40, 48, 0.036], [43, 20, 0.034], [36, 3, 0.026]], 0.07, 0.03, L.hair);
      lock(s, [[8, 80, 0.032], [4, 50, 0.04], [1, 22, 0.038], [7, 5, 0.03]], 0.082, 0.032, L.hair);
      // three heavy strands down the back
      [[0, -0.262, 0.105], [-0.135, -0.225, 0.085], [0.135, -0.225, 0.085]].forEach(([x, z, w], i) => s.tube([[x * 0.5, 0.36, -0.12], [x, 0.24, z + 0.02], [x * 1.05, 0.08, z - 0.012], [x * 1.12, -0.08, z - 0.03], [x * 0.9, -0.2 - (i ? 0 : 0.012), z + 0.005]], (t) => w * T.pill(t, 0.35, 0.3), L.hair, { flat: 0.42, up: [x * 2.4, 0, -1], nv: 34 }));
      // strands beside the cheeks, over the shoulders
      [-1, 1].forEach((q) => s.tube([[q * 0.2, 0.27, 0.06], [q * 0.236, 0.16, 0.062], [q * 0.232, 0.05, 0.056], [q * 0.202, -0.025, 0.066], [q * 0.205, -0.085, 0.06]], (t) => 0.056 * T.pill(t, 0.3, 0.45) * (1 - 0.12 * t), L.hair, { gloss: 1, flat: 0.62, up: [q, 0, 0.55] }));
    },
  };

  // boy: thick short pieces swept to one side, a tuft on the crown
  HAIR.dungarees = (s, swing, L) => {
    const h = L.hair;
    cap(s, (az) => { const a = Math.abs(az); return a < 50 ? 28 : a < 100 ? mix(28, 0, ease(50, 74, a)) : mix(0, -40, ease(100, 122, a)); }, (az, el) => 0.026 + 0.022 * ease(0, 70, el), h);
    [[152, -34], [180, -38], [-152, -34], [122, -26], [-122, -26]].forEach(([az, el]) => lock(s, [[az, 40, 0.028], [az, 8, 0.034], [az * 0.985, el - 9, 0.02]], 0.066, 0.02, h, { gloss: 0 }));
    [-1, 1].forEach((q) => lock(s, [[q * 58, 52, 0.032], [q * 74, 26, 0.034], [q * 72, -4, 0.024]], 0.052, 0.024, h, { gloss: 0 }));
    lock(s, [[34, 78, 0.034], [52, 50, 0.042], [58, 24, 0.036], [48, 6, 0.028]], 0.066, 0.03, h);
    lock(s, [[20, 82, 0.036], [26, 54, 0.046], [30, 28, 0.042], [18, 9, 0.03]], 0.07, 0.032, h);
    lock(s, [[-6, 84, 0.036], [-4, 58, 0.048], [-2, 32, 0.044], [-14, 11, 0.032]], 0.072, 0.034, h);
    lock(s, [[-30, 78, 0.034], [-34, 54, 0.044], [-34, 30, 0.04], [-45, 10, 0.03]], 0.068, 0.032, h);
    // the tuft
    s.tube([[0.01, 0.4, -0.02], [0.004, 0.455, -0.026], [0.03, 0.492, -0.02], [0.066, 0.492, -0.012]], (t) => 0.026 * T.pill(t, 0.05, 0.75), h, { gloss: 1, flat: 0.7, up: [0, 0, 1], nv: 20 });
    s.tube([[-0.004, 0.4, -0.03], [-0.024, 0.446, -0.036], [-0.052, 0.458, -0.034]], (t) => 0.021 * T.pill(t, 0.05, 0.75), h, { gloss: 1, flat: 0.7, up: [0, 0, 1], nv: 16 });
  };
  // girl: a parting, a short even fringe, two full tails
  HAIR.stripes = (s, swing, L) => {
    const h = L.hair;
    cap(s, (az) => { const a = Math.abs(az); return a < 50 ? 24 : a < 100 ? mix(24, 2, ease(50, 76, a)) : mix(2, -42, ease(100, 124, a)); }, (az, el) => 0.024 + 0.016 * ease(0, 70, el), h);
    [-1, 1].forEach((q) => {                          // the hair is combed towards the tails
      lock(s, [[q * 172, 72, 0.026], [q * 160, 30, 0.03], [q * 138, 8, 0.028]], 0.085, 0.018, h, { gloss: 0 });
      lock(s, [[q * 168, 26, 0.024], [q * 152, -8, 0.026], [q * 124, -4, 0.024]], 0.07, 0.018, h, { gloss: 0 });
      lock(s, [[q * 56, 58, 0.03], [q * 70, 28, 0.032], [q * 69, -10, 0.024]], 0.036, 0.022, h, { gloss: 0 });
      lock(s, [[q * 24, 78, 0.03], [q * 44, 52, 0.036], [q * 51, 26, 0.034], [q * 49, 7, 0.026]], 0.056, 0.028, h);
      lock(s, [[q * 10, 80, 0.032], [q * 22, 52, 0.04], [q * 26, 26, 0.038], [q * 25, 8, 0.028]], 0.058, 0.03, h);
    });
    lock(s, [[0, 80, 0.034], [0, 52, 0.044], [0, 28, 0.042], [1, 9, 0.03]], 0.054, 0.032, h);
  };
  // small boy: curls under the hat
  HAIR.hat = (s, swing, L) => {
    const h = L.hair;
    cap(s, (az) => { const a = Math.abs(az); return a < 50 ? 26 : a < 100 ? mix(26, 4, ease(50, 74, a)) : mix(4, -40, ease(100, 124, a)); }, () => 0.024, h);
    [[-46, 13, 0.05], [-24, 17, 0.052], [0, 15, 0.055], [23, 18, 0.05], [45, 13, 0.05], [66, 7, 0.042], [-66, 7, 0.042], [116, -12, 0.05], [-116, -12, 0.05], [136, -28, 0.056], [-136, -28, 0.056], [158, -32, 0.058], [-158, -32, 0.058], [180, -34, 0.06], [146, -8, 0.05], [-146, -8, 0.05], [170, -10, 0.05], [-170, -10, 0.05]].forEach(([az, el, r], i) => {
      const p = skull(dirOf(az, el), 0.014), d = dirOf(az, el);
      s.ball(r, h, { gloss: Math.abs(az) < 60 ? 1 : 0, nu: 18, nv: 12, warp: (q) => { const k = q[0] * d[0] + q[1] * d[1] + q[2] * d[2]; return [p[0] + q[0] - d[0] * k * 0.35, p[1] + q[1] - d[1] * k * 0.35 + (i % 2) * 0.006, p[2] + q[2] - d[2] * k * 0.35]; } });
    });
  };
  // hair that hangs from one point and swings: [point, shape]
  const SWING = {
    stripes: [-1, 1].map((q) => [[q * 0.222, 0.315, -0.045], (s, L) => {
      s.tube([[0, 0, 0], [q * 0.06, 0.012, 0], [q * 0.112, -0.045, 0.004], [q * 0.118, -0.135, 0.012], [q * 0.088, -0.215, 0.02]], (t) => 0.074 * T.pill(t, 0.34, 0.62) * (1 - 0.1 * t), L.hair, { gloss: 1, flat: 0.86, nv: 34, nu: 22 });
      s.tube([[q * 0.05, -0.01, 0.022], [q * 0.074, -0.08, 0.045], [q * 0.066, -0.168, 0.042]], (t) => 0.044 * T.pill(t, 0.4, 0.7), L.hair, { gloss: 0, flat: 0.8, nv: 22 });
      s.ball([0.026, 0.034, 0.034], '#FF8FA0', { nu: 16, nv: 12, warp: (p) => [p[0] + q * 0.006, p[1] + 0.002, p[2]] });
    }]),
  };

  // ---------- things on the head ----------
  // A ribbon tied in a bow, lying in the x-y plane: two full loops with a fold, two tails cut slanting, a knot.
  function ribbon(s, c, d) {
    [-1, 1].forEach((q) => {
      const g = [];
      for (let i = 0; i < 40; i += 1) {                // outline of a loop: narrow at the knot, full and a little lifted outside
        const a = i / 40 * Math.PI * 2, x = 0.5 - 0.5 * Math.cos(a), w = 0.018 + 0.056 * Math.pow(Math.sin(Math.min(1, x * 1.12) * Math.PI * 0.62), 1.5);
        g.push([q * (0.006 + x * 0.122), (a < Math.PI ? 1 : -1) * w * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, x - 0.62) / 0.38, 2))) + 0.02 * x]);
      }
      const mid = [q * 0.074, 0.012];
      s.part(() => [1, -1].forEach((side) => s.sheet(40, 8, (u, v) => { const p = g[Math.round((side > 0 ? u : 1 - u) * 40) % 40], r = Math.sin((1 - v) * Math.PI / 2); return [mix(mid[0], p[0], r), mix(mid[1], p[1], r), side * 0.034 * (1 - Math.pow(1 - v, 2.4))]; }, c, { exact: true })));
      s.tube([[q * 0.012, 0.004, 0.022], [q * 0.04, 0.01, 0.036], [q * 0.066, 0.012, 0.036]], (t) => 0.0065 * (1 - 0.7 * t) * T.pill(t, 0.1, 0.3), d, { nv: 10, nu: 8 });
      s.tube([[0, -0.004, 0.004], [q * 0.03, -0.04, 0.014], [q * 0.052, -0.088, 0.03]], (t) => mix(0.014, 0.03, t) * T.pill(t, 0.1, 0.1), d, { flat: 0.32, up: [0, 0, 1], nv: 14 });
    });
    s.ball([0.022, 0.026, 0.028], d, { warp: (p) => [p[0], p[1], p[2] + 0.006] });
  }
  const TOP = {
    bow: (s) => s.put({ at: [0.134, 0.41, 0.12], turn: [-34, 30, -20], size: 1.3 }, () => ribbon(s, '#F4785C', '#E4583F')),
    hat: (s) => s.put({ at: [0, 0.287, -0.022], turn: [-15, 0, 4] }, () => {
      const m = '#8FD0C2', edge = '#74BDAE';
      s.lathe([[0, 0.17], [0.09, 0.166], [0.17, 0.142], [0.218, 0.09], [0.238, 0.03], [0.248, -0.002], [0.276, -0.03], [0.312, -0.072], [0.322, -0.096], [0.31, -0.098], [0.272, -0.056], [0.235, -0.02], [0.1, -0.01], [0, -0.005]], [[0.33, m], [0.4, '#FFF6E4'], [0.6, m], [0.65, edge], [1, m]], { nu: 56, nv: 64, z: 0.97, lift: (g, t) => 0.012 * ease(0.45, 0.6, t) * Math.cos(g * 2) });
    }),
  };

  // ---------- clothes ----------
  const SHOE = (s, colour, sole) => { s.ball([0.044, 0.036, 0.064], [[0.68, colour], [1, sole]], { warp: (p) => [p[0] * (1 + p[2] * 1.2), Math.max(p[1], -0.022), p[2] + 0.018] }); };
  const WEAR = {
    bow: {
      body: (s, L) => {
        s.lathe([[0.02, 0.31], [0.066, 0.3], [0.086, 0.25], [0.094, 0.19], [0.108, 0.13], [0.1, 0.09], [0, 0.08]], '#FFA27F', { z: 0.88 });
        // sash and collar
        s.lathe([[0.1, 0.143], [0.111, 0.14], [0.115, 0.124], [0.111, 0.108], [0.1, 0.105]], '#F4785C', { z: 0.88, nv: 10 });
        s.lathe([[0.03, 0.322], [0.076, 0.308], [0.103, 0.272], [0.098, 0.26], [0.05, 0.28]], '#FFFDF8', { z: 0.94, nv: 16, lift: (g) => -0.012 * Math.pow(Math.max(0, Math.cos(g)), 2) });
        s.ball(0.013, '#FFD35C', { nu: 14, nv: 10, warp: (p) => [p[0], p[1] + 0.268, p[2] + 0.088] });
      },
      skirt: (s) => s.lathe([[0.09, 0.085], [0.108, 0.05], [0.142, -0.03], [0.172, -0.092], [0.163, -0.106], [0.08, -0.08], [0, -0.075]], [[0.5, '#FFA27F'], [0.62, '#FFF9F0'], [1, '#FF9F7C']], { z: 0.9, nu: 72, nv: 30, wave: (g, t) => 1 + 0.045 * ease(0.15, 0.55, t) * Math.cos(g * 10), lift: (g, t) => -0.006 * ease(0.3, 0.6, t) * Math.cos(g * 10) }),
      sleeve: (s) => s.lathe([[0.012, 0.03], [0.044, 0.018], [0.06, -0.018], [0.053, -0.047], [0.035, -0.054], [0, -0.046]], '#FFA27F', { nu: 26, nv: 18 }),
      leg: [[0.45, null], [0.75, '#FFFDF8'], [1, '#FFFDF8']], shoe: ['#B5654A', '#8A4A38'],
    },
    dungarees: {
      body: (s) => {
        s.lathe([[0.02, 0.312], [0.064, 0.302], [0.088, 0.25], [0.098, 0.19], [0.108, 0.13], [0.09, 0.08], [0, 0.07]], '#FFD56B', { z: 0.88 });
        s.lathe([[0.03, 0.318], [0.052, 0.314], [0.056, 0.302], [0.04, 0.298]], '#F4BE45', { z: 0.9, nv: 8, nu: 24 });
        s.lathe([[0.095, 0.155], [0.116, 0.15], [0.122, 0.09], [0.118, 0.02], [0.09, -0.025], [0, -0.035]], '#6C9FC6', { z: 0.88 });
        const front = (x, y, o) => { const r = 0.102 + 0.016 * ease(0.27, 0.13, y) + o; return [Math.sin(x / r) * r, y, Math.cos(x / r) * r * 0.88]; };   // on the chest
        s.sheet(14, 10, (u, v) => { const f = (t) => t * 2 - 1, a = f(u), b = f(v), e = Math.pow(Math.max(Math.abs(a), Math.abs(b)), 8); return front(a * (0.058 - 0.006 * (1 - v)), 0.205 - b * 0.052, 0.006 * (1 - e) - 0.004 * e); }, '#6C9FC6');
        s.sheet(12, 8, (u, v) => { const a = u * 2 - 1, b = v * 2 - 1, e = Math.pow(Math.max(Math.abs(a), Math.abs(b)), 8); return front(a * 0.03, 0.193 - b * 0.021 - (b > 0 ? 0.006 * (1 - a * a) : 0), 0.0125 * (1 - e) + 0.002 * e); }, '#86B4D6');
        [-1, 1].forEach((q) => {
          s.tube([[q * 0.044, 0.235, 0.086], [q * 0.05, 0.296, 0.052], [q * 0.05, 0.308, 0], [q * 0.044, 0.27, -0.068], [q * 0.03, 0.15, -0.1]], (t) => 0.0145 * T.pill(t, 0.05), '#6C9FC6', { flat: 0.5, up: (p) => [0, p[1] - 0.2, p[2]], nv: 24, nu: 10 });
          s.ball([0.0125, 0.0125, 0.008], '#FFF1C9', { nu: 12, nv: 8, warp: (p) => [p[0] + q * 0.044, p[1] + 0.232, p[2] + 0.101] });
        });
      },
      sleeve: (s) => s.lathe([[0.012, 0.03], [0.042, 0.018], [0.053, -0.022], [0.052, -0.062], [0.036, -0.066], [0, -0.056]], [[0.62, '#FFD56B'], [1, '#F4BE45']], { nu: 26, nv: 18 }),
      leg: [[0.62, '#6C9FC6'], [0.78, '#A9CBE2'], [1, '#FFFDF8']], wide: 1.14, shoe: ['#F27B5C', '#FFF6EA'],
    },
    stripes: {
      body: (s) => {
        const a = '#FFF9EE', b = '#4FAFA8', band = [[0.2, a]];
        for (let i = 0; i < 4; i += 1) band.push([0.27 + i * 0.16, b], [0.36 + i * 0.16, a]);
        band[band.length - 1][0] = 1;
        s.lathe([[0.02, 0.312], [0.066, 0.302], [0.09, 0.25], [0.1, 0.19], [0.112, 0.125], [0.114, 0.098], [0.1, 0.09], [0, 0.09]], band, { z: 0.88, nv: 44 });
        s.lathe([[0.03, 0.318], [0.052, 0.314], [0.056, 0.302], [0.04, 0.298]], b, { z: 0.9, nv: 8, nu: 24 });
      },
      skirt: (s) => s.lathe([[0.09, 0.06], [0.106, 0.045], [0.136, -0.02], [0.158, -0.072], [0.15, -0.084], [0.08, -0.06], [0, -0.055]], '#FFBE55', { z: 0.9, nu: 80, nv: 26, wave: (g, t) => 1 + 0.05 * ease(0.1, 0.55, t) * Math.cos(g * 14) }),
      sleeve: (s) => s.lathe([[0.012, 0.03], [0.042, 0.018], [0.051, -0.022], [0.049, -0.075], [0.044, -0.09], [0, -0.086]], [[0.36, '#FFF9EE'], [0.5, '#4FAFA8'], [0.62, '#FFF9EE'], [0.8, '#4FAFA8'], [1, '#FFF9EE']], { nu: 26, nv: 30 }),
      leg: [[0.55, null], [0.6, '#FF9FAE'], [1, '#FFFDF8']], shoe: ['#FF8FA0', '#FFF6EA'],
    },
    hat: {
      body: (s) => {
        s.lathe([[0.02, 0.312], [0.066, 0.302], [0.09, 0.25], [0.102, 0.19], [0.116, 0.12], [0.116, 0.086], [0.1, 0.08], [0, 0.08]], '#FFFCF4', { z: 0.9 });
        s.lathe([[0.03, 0.318], [0.052, 0.314], [0.056, 0.302], [0.04, 0.298]], '#F39A4E', { z: 0.9, nv: 8, nu: 24 });
        s.lathe([[0.09, 0.1], [0.112, 0.09], [0.116, 0.04], [0.105, -0.01], [0.07, -0.03], [0, -0.035]], '#E99A5A', { z: 0.9 });
        const star = [];
        for (let i = 0; i < 40; i += 1) { const a = i / 40 * Math.PI * 2, r = 0.03 * (0.76 + 0.24 * Math.cos(5 * a)); star.push([Math.sin(a) * r, Math.cos(a) * r]); }
        s.put({ at: [0, 0.188, 0.0885], turn: [-7, 0, 6] }, () => s.plate(star, 0.01, 0.004, '#FFC23D'));
      },
      sleeve: (s) => s.lathe([[0.012, 0.03], [0.042, 0.018], [0.053, -0.022], [0.052, -0.062], [0.036, -0.066], [0, -0.056]], '#F39A4E', { nu: 26, nv: 18 }),
      leg: [[0.5, '#E99A5A'], [0.74, null], [1, '#FFFDF8']], wide: 1.12, shoe: ['#8FD0C2', '#FFF6EA'],
    },
  };

  // ---------- one child ----------
  function child(THREE, pen, name, detail) {
    const L = LOOKS[name], W = WEAR[name], mesh = (fn, q) => { const s = T.Soup(THREE, detail); fn(s); return pen.draw(s.done(), q); }, group = () => new THREE.Group();
    const root = group(), squash = group(), hip = group(), neck = group(), headTurn = group();
    // legs hang at the hip and stay when the body leans; the body leans at the hip; the head sits on the neck
    headTurn.scale.setScalar(1.07);
    root.add(squash);
    squash.add(hip);
    hip.position.y = 0.17;
    const body = mesh((s) => W.body(s, L)), skirt = W.skirt ? mesh((s) => W.skirt(s, L)) : group();
    hip.add(body, skirt, neck);
    skirt.position.y = 0.07;
    neck.position.set(0, 0.297, 0.002);
    neck.add(headTurn);
    const SKIN = { shade: '#F7C9BB', edge: -0.42 };
    const head = mesh((s) => {
      s.sheet(44, 34, (u, v) => { const g = u * Math.PI * 2, h = v * Math.PI; return skull([Math.sin(g) * Math.sin(h), Math.cos(h), Math.cos(g) * Math.sin(h)], 0); }, L.skin);
      if (!L.noEars) [-1, 1].forEach((q) => { s.ball([0.03, 0.041, 0.026], L.skin, { nu: 18, nv: 14, warp: (p) => [p[0] + q * 0.243, p[1] + 0.168, p[2] + 0.012] }); s.ball([0.014, 0.022, 0.014], L.blush, { nu: 12, nv: 10, warp: (p) => [p[0] + q * 0.262, p[1] + 0.168, p[2] + 0.018] }); });
    }, SKIN);
    const swing = group(), hair = mesh((s) => HAIR[name](s, swing, L), { shade: '#C9A9A6' });
    headTurn.add(head, hair, swing);
    const tails = (SWING[name] || []).map(([at, fn]) => { const g = group(); g.position.fromArray(at); g.add(mesh((s) => fn(s, L), { shade: '#C9A9A6' })); swing.add(g); return g; });
    if (TOP[name]) headTurn.add(mesh((s) => TOP[name](s, L), { cast: name !== 'hat' }));   // the brim would put the whole face in the shade
    const size = 512, sheet = document.createElement('canvas'), ink = sheet.getContext('2d');
    sheet.width = size; sheet.height = size;
    const map = new THREE.CanvasTexture(sheet);
    map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 8; 
    const face = new THREE.Mesh(faceSheet(THREE), new THREE.MeshBasicMaterial({ map: map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    face.raycast = () => {};
    headTurn.add(face);

    const ARM = 0.15, LEG = 0.165;
    const arms = [-1, 1].map((q) => {
      const g = group(), arm = mesh((s) => {
        s.tube([[0, 0.012, 0], [0, -0.07, 0], [0, -0.165, 0.004]], (t) => mix(0.029, 0.035, ease(0.2, 0.9, t)) * T.pill(t, 0.2, 0.24), W.arm || L.skin, { up: [0, 0, 1] });
      }, { curl: ARM, shade: SKIN.shade, edge: -0.05 });
      g.add(arm);
      if (W.sleeve) { const up = mesh((s) => W.sleeve(s, L), { curl: ARM }); g.add(up); g.up = up; }
      g.position.set(q * 0.074, 0.262, 0);
      hip.add(g);
      g.arm = arm;
      return g;
    });
    const legs = [-1, 1].map((q) => {
      const g = group(), leg = mesh((s) => {
        const w = W.wide || 1; s.lathe([[0.03, 0.03], [0.046 * w, 0.0], [0.044 * w, -0.07], [0.039 * w, -0.13], [0.03, -0.155], [0, -0.16]], W.leg.map(([a, c]) => [a, c || L.skin]), { nu: 22, nv: 26 });
        s.put({ at: [0, -0.146, 0] }, () => SHOE(s, W.shoe[0], W.shoe[1]));
      }, { curl: LEG, shade: '#F6D3C8', edge: -0.15 });
      g.add(leg);
      g.position.set(q * 0.05, 0.17, 0);
      squash.add(g);
      g.leg = leg;
      return g;
    });

    // ---------- pose ----------
    const drawn = {}, now = { eyes: 1, mouth: 'smile', x: 0, y: 0, wide: 1 };
    function express(f) {
      Object.assign(now, f);
      const q = { eyes: typeof now.eyes === 'number' ? Math.round(clamp(now.eyes, 0, 1) * 5) / 5 : now.eyes, mouth: now.mouth, x: Math.round(now.x * 5) / 5, y: Math.round(now.y * 5) / 5, wide: Math.round(now.wide * 8) / 8 };
      if (Object.keys(q).every((k) => q[k] === drawn[k])) return;
      Object.assign(drawn, q);
      drawFace(ink, size, L, q);
      map.needsUpdate = true;
    }
    // Angles in degrees. arm: [forward, out, bend]; leg: [forward, out, bend back]; lean and head: [forward, to its left, turn]
    const rest = { up: 0, squash: 1, lean: [0, 0, 0], head: [0, 0, 0], armL: [6, 32, 16], armR: [6, 32, 16], legL: [0, 0, 0], legR: [0, 0, 0], skirt: 0 };
    function pose(p) {
      const v = Object.assign({}, rest, p);
      squash.position.y = v.up;
      squash.scale.set(1 / Math.sqrt(v.squash), v.squash, 1 / Math.sqrt(v.squash));
      hip.rotation.set(v.lean[0] * RAD, v.lean[2] * RAD, -v.lean[1] * RAD, 'YXZ');
      headTurn.rotation.set(v.head[0] * RAD, v.head[2] * RAD, -v.head[1] * RAD, 'YXZ');
      [v.armR, v.armL].forEach((a, i) => { const q = i ? 1 : -1; arms[i].rotation.set(-a[0] * RAD, 0, q * a[1] * RAD, 'XYZ'); arms[i].scale.y = 1 + 0.6 * ease(60, 104, a[1]) + 0.2 * ease(70, 120, Math.abs(a[0])); arms[i].arm.curl(a[2] * RAD); if (arms[i].up) arms[i].up.curl(a[2] * RAD); });
      [v.legR, v.legL].forEach((a, i) => { const q = i ? 1 : -1; legs[i].rotation.set(-a[0] * RAD, 0, q * a[1] * RAD, 'XYZ'); legs[i].leg.curl(-a[2] * RAD); });
      skirt.scale.set(1 + 0.16 * v.skirt, 1 - 0.42 * v.skirt, 1 + 0.22 * v.skirt);
    }
    pose(rest);
    express({});
    return { name: name, root: root, pose: pose, express: express, rest: rest, face: now, head: headTurn, tails: tails, hip: hip, arms: arms, legs: legs };   // arms, legs: [right, left], as in pose()
  }

  window.DenteKids = { child: child, NAMES: Object.keys(LOOKS), headOf: headOf, dirOf: dirOf, FACE: FACE, MIDDLE: MIDDLE };
})();
