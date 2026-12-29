// The game in the article on whitening (Phase 2, P2-A4): which teeth keep their colour? Three rounds: a crown (grey edge at the gum), a partial
// denture (pink base and clasp), both together. Pick, whiten, see. Needs game-kit, game-world, game-mouth. Classic script
// (window.DenteGames.whitening). The words come from content/articles.json with the page. Three stars: one for each round without a mistake.
(function () {
  'use strict';
  // the upper teeth that are not natural; tall: for an upright frame, which shows fewer teeth
  const ROUNDS = [{ wide: { crown: [1], denture: [] }, tall: { crown: [1], denture: [] } },
    { wide: { crown: [], denture: [8, 2] }, tall: { crown: [], denture: [8, 1] } },
    { wide: { crown: [0, 9], denture: [2] }, tall: { crown: [8], denture: [1] } }];
  const MADE = 0.74, FROM = -0.12, WAY = 1.24;       // colour of the teeth that were made; where the wave of whitening starts and how far it runs
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rest = (left, dt) => 1 - Math.pow(left, dt);

  function create(root, words) {
    const kit = window.DenteGameKit.create(root, words, { view: view, step: step, over: over, key: key, start: start, release: release, answer: null });
    const calm = kit.calm, C = kit.colours, part = kit.part;
    const world = window.DenteGameWorld.create(kit.canvas, { detail: kit.small ? 0.72 : 1, shadow: kit.small ? 1024 : 2048 });
    kit.use(world);
    const mouth = window.DenteGameMouth.create(world), V = world.V, U = mouth.upper.teeth;
    const steel = world.pen.line({ ink: '#3a2a4a', mix: 0.1 }), pink = world.pen.line({ ink: '#8a1c48', mix: 0.1 });
    // every tooth has a colour of its own, so that each can whiten by itself
    mouth.teeth.forEach((t) => {
      t.paint = mouth.enamel(); t.o.material = t.paint;
      t.natural = 0.62 + 0.22 * Math.abs(Math.sin(t.k * 7.3 + 1));
      t.colour = t.natural; t.goal = null; t.hop = 0; t.kind = 'natural';
    });
    let round = 0, cast = [], marks = new Set(), made = [], first = [], wave = -1, yaw = 0, turn = 0, drag = null, focus = -1, byKey = false;

    // ---------- what the dentist made ----------
    function add(soup, line, tooth) {
      const m = world.put(soup.done(), world.thing, line, mouth.upper.g);
      if (tooth) { m.matrixAutoUpdate = false; m.matrix.copy(tooth.o.matrix); }
      made.push(m);
    }
    function clear() { made.forEach((m) => { m.parent.remove(m); m.geometry.dispose(); }); made = []; }
    // a crown: its metal edge shows as a grey line along the gum
    function crownEdge(t) {
      const c = t.c, line = [], s = world.Soup();
      for (let i = 0; i <= 16; i += 1) { const x = (i / 16 - 0.5) * c.W * 0.93, y = mouth.margin(c, x) * 0.93 - 0.2; line.push([x, y, mouth.wall(c, x, y, 1) + 0.12]); }
      s.tube(line, 0.36, '#7d8798', { nu: 10, nv: 40, even: true, gloss: 1 });
      add(s, steel, t);
    }
    // How far the gum (or the neck of the tooth) stands out at a place in front of a tooth: measured on a coarse net and smoothed between.
    function ground(t, a, low, high) {
      const N = 9, net = [], o = V(0, 0, 0), d = V(0, 0, -1).transformDirection(t.o.matrixWorld), ray = new world.THREE.Raycaster();
      for (let j = 0; j < N; j += 1) {
        for (let i = 0; i < N; i += 1) {
          const x = a * (2 * i / (N - 1) - 1), y = low + (high - low) * j / (N - 1), neck = Math.abs(x) < t.c.W * 0.46 && y > 0.4 ? mouth.wall(t.c, x, y, 1) : -9;
          ray.set(o.set(x, y, 30).applyMatrix4(t.o.matrixWorld), d);
          const h = ray.intersectObject(mouth.upper.gum, false)[0];
          net.push(Math.max(neck, h ? 30 - h.distance : -9));
        }
      }
      return (x, y) => {
        const u = clamp((x / a + 1) / 2, 0, 1) * (N - 1), v = clamp((y - low) / (high - low), 0, 1) * (N - 1), i = Math.min(N - 2, Math.floor(u)), j = Math.min(N - 2, Math.floor(v)), f = u - i, g = v - j;
        const q = (k, l) => net[(j + l) * N + i + k];
        return (q(0, 0) * (1 - f) + q(1, 0) * f) * (1 - g) + (q(0, 1) * (1 - f) + q(1, 1) * f) * g;
      };
    }
    // a partial denture: a pink plate with a round edge that lies on the gum, and a clasp that grows out of it and holds the next tooth
    function denture(t, next) {
      const c = t.c, a = c.W * 0.66, low = -4.6, thick = 1.7, s = world.Soup(), high = c.papilla + 1.2, z = ground(t, a, low, high);
      s.ball([1, 1, 1], '#ff6f9c', { nu: 56, nv: 36, gloss: 1, warp: (p, q) => {
        const flat = Math.hypot(q[0], q[1]) || 1e-6, cx = q[0] / flat, cy = q[1] / flat, r = 1 - Math.asin(clamp(Math.abs(q[2]), 0, 1)) / (Math.PI / 2);
        const k = r / Math.pow(Math.pow(Math.abs(cx), 2.8) + Math.pow(Math.abs(cy), 2.8), 1 / 2.8), x = a * cx * k, up = cy * k, y = up > 0 ? up * (mouth.margin(c, clamp(x, -c.W / 2, c.W / 2)) * 0.93 + 0.5) : -up * low;
        const edge = clamp((r - 0.68) / 0.32, 0, 1);  // flat in the middle, a quarter of a circle towards the edge
        return [x, y, z(x, y) - 0.25 + (q[2] > 0 ? thick * Math.sqrt(1 - edge * edge) : -0.6 * (1 - edge))];
      } });
      add(s, pink, t);
      const n = next.c, side = (a1, b1) => (V(0, 0, 0).applyMatrix4(a1.o.matrix).applyMatrix4(b1.o.matrix.clone().invert()).x > 0 ? 1 : -1);      // on which side of b1 is a1
      const here = side(next, t), there = side(t, next), path = [];
      const from = (tooth, x, y, d) => { const p = V(x, y, d).applyMatrix4(tooth.o.matrix); path.push([p.x, p.y, p.z]); };
      [[0.3, -1.6, 0.9], [0.55, -1.1, 1.5], [0.78, -0.1, 1.55]].forEach((q) => from(t, here * a * q[0], q[1], z(here * a * q[0], q[1]) + q[2]));
      for (let i = 0; i <= 12; i += 1) { const q = i / 12, x = there * n.W * (0.44 - q * 0.72), y = n.H * 0.27 + Math.sin(q * Math.PI) * 0.8; from(next, x, y, mouth.wall(n, x, y, 1) + 0.32); }
      const w = world.Soup(), end = path[path.length - 1];
      w.tube(path, 0.5, '#aab6c8', { nu: 12, nv: 60, even: true, gloss: 1 });
      w.part((b) => b.put({ at: end }, (e) => e.ball(0.74, '#aab6c8', { nu: 14, nv: 10, gloss: 1 })));
      add(w, steel);
    }
    function setUp(i) {
      const r = ROUNDS[i][world.tall ? 'tall' : 'wide'];
      clear(); marks.clear(); wave = -1; focus = -1;
      mouth.set('front');
      mouth.upper.g.updateMatrixWorld(true);
      mouth.teeth.forEach((t) => { t.kind = 'natural'; t.colour = t.natural; t.goal = null; t.hop = 0; t.fl = 0; });
      r.crown.forEach((n) => { U[n].kind = 'crown'; U[n].colour = MADE; crownEdge(U[n]); });
      r.denture.forEach((n) => { U[n].kind = 'denture'; U[n].colour = MADE; denture(U[n], U[n + 1]); });
      gather();
    }
    const gather = () => { cast = mouth.active.filter((t) => t.upper); };              // the upper teeth in view, from left to right
    const wanted = () => cast.filter((t) => t.kind !== 'natural').length;
    const middle = (t) => world.at(V(0, t.c.H * 0.52, mouth.wall(t.c, 0, t.c.H * 0.52, 1)).applyMatrix4(t.o.matrixWorld));

    // ---------- the rounds ----------
    const button = part('act');
    function press(text, on) { button.hidden = false; button.textContent = text; button.disabled = !on; }
    function go(i) {
      round = i;
      setUp(i);
      yaw = turn = 0; look(true);
      kit.steps(i);
      part('hint').dataset.round = i;
      part('label').textContent = words.chosen_label;
      kit.goal(world.tall || world.low ? words.goal_short : words.goal);
      press(words.whiten, false);
      count();
      kit.canvas.focus({ preventScroll: true });
      kit.card((i + 1) + '/3', words.round_names[i], words.round_tips[i], () => { kit.mode = 'pick'; });
      kit.live(words.round_live.replace('{n}', i + 1) + ' ' + words.round_names[i] + ' ' + words.round_tips[i] + ' ' + words.keys_live);
    }
    function count() {
      const all = wanted();
      kit.meter(marks.size / all, marks.size, '/' + all + ' ' + words.unit);
      button.disabled = marks.size !== all;
    }
    function mark(t) {
      if (kit.mode !== 'pick') return;
      if (marks.has(t)) { marks.delete(t); kit.tone(300); }
      else {
        if (marks.size >= wanted()) marks.delete(Array.from(marks)[0]);                // one too many: the oldest goes
        marks.add(t);
        t.hop = 1;
        const a = middle(t);
        kit.ring(a.x, a.y, 56, C.sun);
        kit.tone(620, { long: 0.1 });
      }
      count();
      kit.live(words.chosen_label + ' ' + marks.size + '/' + wanted() + ' ' + words.unit + (button.disabled ? '' : ' ' + words.whiten));
    }
    function whiten() {
      if (kit.mode !== 'pick' || marks.size !== wanted()) return;
      kit.mode = 'wash';
      press(words.whiten, false);
      kit.goal(words.whitening);
      kit.live(words.whitening);
      turn = 0; wave = 0;
      kit.canvas.focus({ preventScroll: true });
      kit.tone(300, { long: 1.2, type: 'sine', loud: 0.05, to: 900 });
    }
    function reached(t) {                            // the wave is at this tooth
      const a = middle(t);
      if (t.kind === 'natural') {
        t.goal = 0; t.fl = calm ? 0 : 1;
        if (cast.includes(t) && !marks.has(t)) { kit.burst(a.x, a.y, 4, [C.white, C.sun, C.mint]); kit.tone(700 + a.x / world.W * 500, { long: 0.1 }); }
      } else { t.hop = 1; kit.tone(170, { long: 0.16, type: 'square', loud: 0.04 }); }
    }
    function verdict() {
      const right = Array.from(marks).every((t) => t.kind !== 'natural');
      first[round] = right;
      kit.mode = 'show';
      kit.steps(round, true);
      kit.score += right ? 1000 + round * 500 : 300;
      if (right) {
        kit.cheer();
        cast.filter((t) => t.kind !== 'natural').forEach((t) => { const a = middle(t); kit.burst(a.x, a.y, 14, [C.sun, C.white, C.orange]); });
        kit.shake(5);
      } else kit.tone(200, { long: 0.3, to: 120 });
      const free = world.H - world.room.top - world.room.bottom;
      kit.say(right ? words.right : words.wrong, (world.room.left + world.W - world.room.right) / 2, world.room.top + free * 0.24, { size: 56, colour: right ? C.sun : C.red, life: 1.7, own: true });
      kit.goal(right ? words.right_goal : words.wrong_goal);
      press(round < 2 ? words.next : words.result, true);
      button.focus({ preventScroll: true });
      kit.live((right ? words.right : words.wrong) + ' ' + (right ? words.right_goal : words.wrong_goal));
    }
    kit.listen(button, 'click', () => {
      if (kit.mode === 'pick') whiten();
      else if (kit.mode === 'show') { if (round < 2) go(round + 1); else kit.end([first[0], first[1], first[2]], first.every(Boolean) ? 'yes' : 'no'); }
    });

    // ---------- the hooks of the kit ----------
    function look(snap) {
      const r = yaw * 0.62, tall = world.tall;
      world.frame(V(0, tall ? 1 : 1.2, -9), V(Math.sin(r), -0.02 + Math.abs(yaw) * 0.05, Math.cos(r)), tall ? 45 : 74, tall ? 46 : 42, snap);
    }
    function view() {
      if (kit.mode === 'still') { setUp(2); yaw = turn = 0.36; }
      else { mouth.set('front', true); gather(); }   // the frame has another shape: the same teeth, fewer or more of the natural ones
      look(true);
    }
    function start() { first = []; go(0); }
    function step(dt) {
      if (kit.mode === 'end' && !calm) yaw = turn = Math.sin((kit.time - kit.ended) * 0.6) * 0.75;
      if (kit.keys.x && byKey === 'turn') turn = clamp(turn + kit.keys.x * dt, -1, 1);
      yaw += (turn - yaw) * (calm ? 1 : rest(0.001, dt));
      look(calm || kit.mode === 'end');
      if (kit.mode === 'wash') {
        const was = wave ? FROM + wave * WAY : -9;
        wave += dt / (calm ? 0.6 : 2.1);
        const now = wave > 1 ? 9 : FROM + wave * WAY;
        mouth.teeth.forEach((t) => { const x = middle(t).x / world.W; if (x >= was && x < now) reached(t); });
        if (wave > 1.15) verdict();
      }
      mouth.teeth.forEach((t) => {
        if (t.goal !== null) t.colour += (t.goal - t.colour) * rest(0.02, dt);
        t.paint.uniforms.uStain.value = t.colour;
        t.hop = Math.max(0, t.hop - dt * 2.4);
      });
      mouth.shine(dt);
    }
    // over the picture: a sign at each chosen tooth, the answer after whitening, the wave
    function over(pen) {
      const mode = kit.mode, u = kit.unit, down = (world.low ? 46 : world.tall ? 66 : 76) * u;
      const sign = (t, text, colour, more) => { const a = middle(t); kit.plate(text, a.x, a.y + down + (more || 0) - Math.sin(Math.min(1, t.hop) * Math.PI) * 12, colour, true); };
      if (mode === 'pick' || mode === 'wash') {
        marks.forEach((t) => sign(t, words.mark, C.sun));
        if (byKey && cast[focus] && mode === 'pick') {
          const a = middle(cast[focus]);
          pen.beginPath(); pen.ellipse(a.x, a.y, 34 * u, 54 * u, 0, 0, Math.PI * 2);
          kit.outline(10); pen.lineWidth = 5; pen.strokeStyle = C.white; pen.stroke();
        }
      }
      if (mode === 'show') {
        cast.forEach((t) => {
          if (t.kind !== 'natural') sign(t, words.same, marks.has(t) ? C.sun : C.white);
          else if (marks.has(t)) sign(t, words.whiter, C.red, 36 * u);
        });
      }
      if (mode === 'wash' && !calm) {
        const x = (FROM + wave * WAY) * world.W, glow = pen.createLinearGradient(x - 90, 0, x + 26, 0);
        glow.addColorStop(0, 'rgba(190,245,255,0)'); glow.addColorStop(0.8, 'rgba(200,248,255,.55)'); glow.addColorStop(1, 'rgba(255,255,255,.95)');
        pen.save();
        pen.transform(1, 0, -0.22, 1, world.H * 0.11, 0);
        pen.fillStyle = glow; pen.fillRect(x - 90, -20, 116, world.H + 40);
        pen.fillStyle = C.white; pen.fillRect(x + 20, -20, 7, world.H + 40);
        pen.restore();
      }
    }

    // ---------- hands ----------
    function release() { drag = null; }
    // left and right: the next tooth. Space: choose. Enter: choose, and once enough are chosen, whiten.
    function key(name, down) {
      if (!down || kit.mode !== 'pick') return;
      byKey = true;
      const way = name === 'ArrowRight' ? 1 : name === 'ArrowLeft' ? -1 : 0;
      if (way) {
        focus = focus < 0 ? 0 : clamp(focus + way, 0, cast.length - 1);
        const t = cast[focus];
        kit.live(words.tooth_live.replace('{n}', focus + 1).replace('{all}', cast.length) + ' ' + words[t.kind] + (marks.has(t) ? ' ' + words.marked : ''));
      } else if (name === 'Enter' && marks.size === wanted()) whiten();
      else if ((name === ' ' || name === 'Enter') && cast[focus]) mark(cast[focus]);
    }
    function toothAt(x, y) {
      const h = world.hit(x, y, cast.map((t) => t.o));
      if (h) return cast.find((t) => t.o === h.object);
      let near = 60 * kit.unit, found = null;
      cast.forEach((t) => { const a = middle(t), d = Math.hypot(a.x - x, (a.y - y) * 0.6); if (d < near) { near = d; found = t; } });
      return found;
    }
    kit.listen(kit.canvas, 'pointerdown', (e) => {
      if (e.button || (kit.mode !== 'pick' && kit.mode !== 'show')) return;
      const p = kit.place(e);
      byKey = false;
      drag = { x: p.x, y: p.y, from: turn, far: 0 };
      try { kit.canvas.setPointerCapture(e.pointerId); } catch (_) { /* the finger is already gone */ }
    });
    kit.listen(kit.canvas, 'pointermove', (e) => {
      const p = kit.place(e);
      if (!drag) { if (e.pointerType === 'mouse') kit.canvas.style.cursor = kit.mode === 'pick' ? (toothAt(p.x, p.y) ? 'pointer' : 'grab') : ''; return; }
      drag.far = Math.max(drag.far, Math.hypot(p.x - drag.x, p.y - drag.y));
      if (drag.far > 9) turn = clamp(drag.from - (p.x - drag.x) / world.W * 2.4, -1, 1);
    });
    kit.listen(kit.canvas, 'pointerup', () => { if (drag && drag.far <= 9) { const t = toothAt(drag.x, drag.y); if (t) mark(t); } drag = null; });
    kit.listen(kit.canvas, 'pointercancel', release);

    kit.ready();
    return {
      start: kit.start, close: kit.close, kit: kit, world: world, mouth: mouth, marks: marks, middle: middle, view: view,
      get cast() { return cast; }, get stage() { return round; },
    };
  }

  window.DenteGames = window.DenteGames || {};
  window.DenteGames.whitening = create;
})();
