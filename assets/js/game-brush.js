// The brush, the paste on it and the tube of the article games (Phase 2, P2-A4). Needs game-world.js. Classic script (window.DenteGameBrush).
// The brush in its own space: tips of the bristles at y = 0, the head above them, x along the head. The handle leaves to +x; `side` (1 to -1)
// takes it over to the other side by drawing it in and out again, so that it never swings through the picture.
(function () {
  'use strict';
  const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const HIGH = 10.6;                                 // from the tips to the head

  // colours: [head and handle, middle of the handle, end]; bristle: two colours of the tufts, tips: their lower end
  function brush(world, options) {
    const o = Object.assign({ colours: ['#ff7a2a', '#ffffff', '#ffd24a'], bristle: ['#2ec4b6', '#7fe0d6'], tips: '#ffffff', ink: '#6b1f0c', bristleInk: '#1d5b63' }, options);
    const root = new world.THREE.Group(), tufts = new world.THREE.Group(), handle = new world.THREE.Group(), pen = world.pen;
    root.add(tufts, handle);
    world.scene.add(root);
    const COLS = 9, ROWS = 5, DX = 1.98, DZ = 1.78;
    world.soup((s) => {
      for (let i = 0; i < COLS; i += 1) {
        for (let j = 0; j < ROWS; j += 1) {
          if ((i === 0 || i === COLS - 1) && (j === 0 || j === ROWS - 1)) continue;
          // the outer tufts stand a little longer, so that the row of tips is not a ruler line
          const long = 5.4 + 0.18 * Math.cos(i * 2.4 + j * 1.7);
          s.put({ at: [(i - (COLS - 1) / 2) * DX, 5.2, (j - (ROWS - 1) / 2) * DZ] }, (q) => q.lathe([[0, -long - 0.05], [0.45, -long], [0.74, -long + 0.3], [0.82, -long + 0.8], [0.82, -2.6], [0.8, 5.3]], [[0.5, o.bristle[(i + j) % 2]], [1, o.tips]], { nu: 9, nv: 12, straight: true }));
        }
      }
    }, { ink: o.bristleInk, mix: 0.12, wide: 0.1 }, tufts);
    world.soup((s) => {
      const round = Array.from({ length: 44 }, (_, i) => { const g = i / 44 * 2 * PI, c = Math.cos(g), n = Math.sin(g); return [Math.sign(c) * Math.pow(Math.abs(c), 0.42) * 9.9, Math.sign(n) * Math.pow(Math.abs(n), 0.5) * 5.1]; });
      s.put({ at: [0, 12.2, 0] }, (q) => q.put({ at: [0, 1.6, 0], turn: [90, 0, 0] }, (w) => w.plate(round, 3.1, 1.2, o.colours[0])));
    }, { ink: o.ink, mix: 0.15 }, root);
    world.soup((s) => {
      s.tube([[7, 12.1, 0], [15, 12.2, 0], [26, 12.7, 0], [44, 13.5, 0], [70, 14.1, 0], [100, 13.7, 0], [126, 12.7, 0], [138, 12.3, 0]],
        (t) => mix(1.65, 3.6, ease(0.12, 0.42, t)) * Math.sqrt(clamp(1 - Math.pow(clamp((t - 0.93) / 0.07, 0, 1), 2), 0, 1)) + 0.02,
        [[0.42, o.colours[0]], [0.47, o.colours[1]], [0.9, o.colours[0]], [1, o.colours[2]]], { nu: 22, nv: 60, even: true, flat: 0.82, up: [0, 1, 0] });
    }, { ink: o.ink, mix: 0.15 }, handle);
    let side = 1;
    return {
      root: root, tufts: tufts, high: HIGH,
      get side() { return side; },
      set side(v) { side = v; handle.scale.x = (v < 0 ? -1 : 1) * Math.max(0.02, Math.abs(v)); handle.visible = Math.abs(v) > 0.05; },
      // the bristles lean over by `lean` and are pressed together a little while the brush lies on
      bend: (lean, press) => { const k = 0.07 * press; tufts.matrixAutoUpdate = false; tufts.matrix.set(1, -lean, 0, lean * HIGH, 0, 1 - k, 0, k * HIGH, 0, 0, 1, 0, 0, 0, 0, 1); },
    };
  }

  // A row of dots of paste on the bristles; show(i, size 0 to 1); too small to see it as paste = gone.
  function paste(world, parent, n) {
    const dots = Array.from({ length: n }, (_, i) => {
      const m = world.soup((s) => { s.ball([1.6, 1.7, 2.6], '#ffffff', { nu: 18, nv: 12 }); s.part((q) => q.put({ at: [0, 0.9, 0] }, (w) => w.ball([1, 1.1, 1.1], i % 2 ? '#ff8a4a' : '#35c9bb', { nu: 14, nv: 10 }))); }, { ink: '#4a3c66', mix: 0.1 }, parent);
      m.position.set((i - (n - 1) / 2) * 2.05, -0.9, 0);
      m.rotation.x = PI;
      m.visible = false;
      return m;
    });
    return { dots: dots, show: (i, size) => { dots[i].visible = size > 0.3; dots[i].scale.setScalar(Math.max(0.02, size)); } };
  }

  // The tube hangs with its nozzle down, the opening at the origin. word: printed on it.
  function tube(world, word) {
    const THREE = world.THREE, g = new THREE.Group(), pen = world.pen;
    world.scene.add(g);
    const print = window.DenteToon.picture(THREE, 512, 512, (c, w, h) => {
      const band = (colour, a, b, d, e) => { c.fillStyle = colour; c.beginPath(); c.moveTo(0, h * a); c.lineTo(w, h * b); c.lineTo(w, h * d); c.lineTo(0, h * e); c.fill(); };
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
      band('#ff7a2a', 0.26, 0.14, 0.52, 0.64);
      band('#17a398', 0.67, 0.55, 0.6, 0.72);
      c.fillStyle = '#ffffff'; c.font = '600 46px Kanit, sans-serif'; c.textAlign = 'center';
      [0, 0.5, 1].forEach((x) => { c.save(); c.translate(w * x, h * (0.45 - 0.12 * x)); c.rotate(-0.117); c.fillText(word, 0, 0); c.restore(); });
    });
    print.wrapS = THREE.RepeatWrapping;
    const s = world.Soup();
    s.sheet(44, 30, (u, v) => {                      // flat at the end, round at the shoulder
      const a = u * 2 * PI, y = mix(46, 7, v), k = ease(0, 0.85, v), R = mix(10.8, 7.6, ease(0.55, 1, v)), last = v > 0.97, z = mix(0.5, R, k);
      return [Math.sin(a) * (last ? R * 0.82 : R), y, Math.cos(a) * Math.max(0.5, z * (last ? 0.85 : 1))];
    }, '#ffffff');
    const body = world.put(s.done(), world.rim(pen.paint({ map: print, shade: '#c5b0cf', edge: 0.02 }), { rim: 0.5 }), pen.line({ ink: '#43305c', mix: 0.1 }), g);
    body.rotation.y = PI;
    world.soup((q) => {
      q.put({ at: [0, 47.4, 0] }, (w) => w.box([22.4, 3.6, 2.2], 0.8, '#17a398'));
      q.lathe([[0, 7.4], [7, 7.2], [6.6, 6.2], [3.2, 4.8], [2.9, 4.4], [2.9, 0.3], [2.2, 0], [0, 0]], '#17a398', { nu: 26, nv: 22, straight: true });
    }, { ink: '#0b3c44', mix: 0.1 }, g);
    return { root: g, body: body };
  }

  window.DenteGameBrush = { brush: brush, paste: paste, tube: tube };
})();
