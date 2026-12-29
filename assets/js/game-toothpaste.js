// The game in the article on milk teeth (Phase 2, P2-A4): how much toothpaste for the age of the child? Four children of game-children.js one
// after the other behind a counter, a real grain of rice and a pea on a dish to compare with, and at the end what to say about the foam. Needs
// game-kit, game-world, game-brush, game-children. Classic script (window.DenteGames.toothpaste). The words come from content/articles.json.
// Three stars: no child under 3 got too much, no child of 3 or more got too much, the right answer at the end.
(function () {
  'use strict';
  // length of the paste in mm: enough from `from`, too much above `to`
  const RICE = { from: 1.75, to: 3.35, ideal: 2.6, name: 'rice', rule: 'rice_rule' }, PEA = { from: 4.5, to: 6.9, ideal: 6.3, name: 'pea', rule: 'pea_rule' };
  const ORDER = [1, 4, 2, 3], wants = (age) => (age < 3 ? RICE : PEA), MOST = 11.5;
  const TOP = -13.4, SIZE = 0.86;                    // the counter, so that the brush lies on it with its tips at y = 0
  // where everything stands: wide frame, upright frame; close: the camera while a rice grain is squeezed out
  const PLACES = {
    wide: { brush: [0, 0, 3], dish: [-24, 4], child: [31, -19, 56], look: [-38, -20], view: [[4, 6.4, 0], 92, 58], close: [[3, 5.4, 0], 81, 55], front: 26, all: [[-39, -17, 0, 46], [-13, -17, 0, 46], [13, -17, 0, 46], [40, -17, 0, 46]], group: [[0, 3, 0], 108, 56] },
    tall: { brush: [7, 0, 5], dish: [-9, 24], child: [-14, -17, 48], look: [34, -22], view: [[0, 2.6, 4], 52, 68], close: [[-0.5, -1.4, 6], 49, 62], front: 42, all: [[-11, -14, 0, 44], [11, -14, 0, 44], [-13, -34, 21, 42], [12, -34, 21, 42]], group: [[0, 10, 0], 50, 80] },
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, rest = (left, dt) => 1 - Math.pow(left, dt);

  function create(root, words) {
    const kit = window.DenteGameKit.create(root, words, { view: view, step: step, over: over, key: key, start: start, release: release, answer: finish });
    const calm = kit.calm, C = kit.colours, part = kit.part, TN = window.DenteToon, detail = kit.small ? 0.66 : 1;
    const world = window.DenteGameWorld.create(kit.canvas, { detail: detail, shadow: kit.small ? 1024 : 2048, light: 52 }), V = world.V, THREE = world.THREE;
    kit.use(world);
    let now = 0, paste = 0, holding = false, much = [], mood = 'wait', wipe = 0, lift = 1, shown = 0, alone = false;

    // ---------- things on the counter ----------
    const brush = window.DenteGameBrush.brush(world, { colours: ['#4a90e2', '#ffffff', '#ffd24a'], bristle: ['#ff86b4', '#ffa9ca'], tips: '#ff86b4', ink: '#173a6b', bristleInk: '#8a2f5c' });
    brush.root.scale.setScalar(SIZE);
    brush.root.quaternion.setFromEuler(new THREE.Euler(Math.PI, 0, 0));
    const tube = window.DenteGameBrush.tube(world, words.tube);
    tube.root.traverse((m) => { m.castShadow = false; });       // its shadow would cut the face of the child in two
    const counters = {};
    ['wide', 'tall'].forEach((name) => {
      const deep = PLACES[name].front + 9.5;
      counters[name] = world.soup((s) => {
        s.box([260, 4, deep], 1.2, '#7ed3c8');
        s.part((q) => q.put({ at: [0, -13, 0] }, (w) => w.box([260, 22, deep - 5], 1, '#fff6e4')));
      }, { ink: '#0f5a55', mix: 0.1 });
      counters[name].position.set(0, TOP - 2, PLACES[name].front - deep / 2);
    });
    // the paste: white with two coloured stripes that run along it, so that even a grain of it reads on the bristles
    const blob = world.soup((s) => {
      s.ball([1, 1, 1], '#ffffff', { nu: 34, nv: 24, warp: (p, d) => { const w = 1 + 0.07 * Math.sin(d[0] * 7); return [p[0], p[1] * w, p[2] * w]; } });
      [[0.44, '#ff7a2a'], [-0.3, '#17a398']].forEach(([z, colour]) => s.part((q) => q.tube([[-0.9, 0.36, z * 0.7], [-0.4, 0.82, z], [0.1, 0.88, z * 1.1], [0.5, 0.78, z], [0.92, 0.33, z * 0.7]], 0.24, colour, { nu: 10, nv: 22 })));
    }, { ink: '#3b2a5c', mix: 0.05, wide: 0.22 });
    // the two real things to compare with, on a small dish
    const dish = new THREE.Group();
    world.scene.add(dish);
    world.soup((s) => s.lathe([[0, 0], [5.5, 0], [6.2, 0.3], [10.6, 1.8], [11.3, 2.5], [11.2, 3.1], [10.6, 3.3], [9.8, 2.9], [6, 1.55], [0, 1.4]], [[0.55, '#dfe9ff'], [1, '#ffffff']], { nu: 54, nv: 30, gloss: 1, x: 1.12 }), { ink: '#3f3a68', mix: 0.1 }, dish);
    const rice = world.soup((s) => s.ball([2.75, 0.95, 0.95], '#fff3d6', { nu: 24, nv: 16, gloss: 1, warp: (p, d) => [p[0], p[1] * (1 - 0.25 * d[0]), p[2] * (1 - 0.25 * d[0])] }), { ink: '#7a5a2a', mix: 0.1 }, dish);
    rice.position.set(-5, 2.4, 1.6); rice.rotation.y = 0.3;
    const pea = world.soup((s) => { s.ball(3.2, '#6cc04a', { nu: 28, nv: 20, gloss: 1 }); s.part((q) => q.put({ at: [0.9, 2.9, 0.6] }, (w) => w.ball([0.7, 0.3, 0.45], '#3f8a2a', { nu: 12, nv: 8 }))); }, { ink: '#1f4a16', mix: 0.1 }, dish);
    pea.position.set(4.6, 4.5, 0.4);

    // ---------- the children ----------
    const pens = TN.pen(THREE, { line: 0.3 }), kids = ORDER.map((age) => { const k = window.DenteChildren.child(THREE, pens, age, detail); world.scene.add(k.root); return k; });
    const ABOVE = 0.05;                              // the counter is this much above the hip, in lengths of the child
    const P = () => PLACES[world.tall ? 'tall' : 'wide'];
    function stand(k, x, z, up, size) { k.root.position.set(x, TOP + up - (k.hip + ABOVE) * size, z); k.root.scale.setScalar(size); k.root.visible = true; }
    function place() {
      const p = P();
      Object.keys(counters).forEach((n) => { counters[n].visible = PLACES[n] === p; });
      brush.root.position.fromArray(p.brush);
      dish.position.set(p.dish[0], TOP, p.dish[1]);
      tube.root.scale.setScalar(world.tall ? 0.56 : 0.6);
      kids.forEach((k) => { k.root.visible = false; });
      if (alone) stand(kids[now], p.child[0] + (ORDER[now] === 4 && !world.tall ? 3 : 0), p.child[1], 0, p.child[2]);    // room for the bunches of the eldest
      else kids.slice().sort((a, b) => a.age - b.age).forEach((k, i) => stand(k, p.all[i][0], p.all[i][1], p.all[i][2], p.all[i][3]));
      tube.root.visible = alone;
    }
    // A child looks at the paste; for a grain of rice the camera comes closer and higher, and goes back to show the face.
    function look(snap) {
      const p = P(), close = alone && wants(ORDER[now]) === RICE && ((kit.mode === 'squeeze' && paste > 0) || (kit.mode === 'good' && shown < 0.9) || (kit.mode === 'wipe' && wipe > 0.55)), v = close ? p.close : alone ? p.view : p.group;
      world.frame(V(v[0][0], v[0][1] - (world.low ? 1.5 : 0), v[0][2]), V(world.tall ? 0 : -0.05, close ? 0.72 : 0.42, 1), v[1], v[2] + (world.low ? 7 : 0), snap);
    }
    function live(dt) {
      const p = P(), want = wants(ORDER[now]);
      kids.forEach((k) => { if (k.root.visible) k.act(dt, { mood: mood, near: alone ? clamp(paste / want.to, 0, 1) : 0, look: alone ? p.look : [0, 0], desk: ABOVE, hold: holding, calm: calm }); });
    }

    // ---------- paste ----------
    function shape() {
      blob.visible = paste > 0.15;
      if (!blob.visible) return;
      const p = brush.root.position, m = clamp((paste - 2.6) / 2.6, 0, 1), big = Math.max(0, paste - 7.2), w = calm || !holding ? 0 : Math.sin(kit.time * 30) * 0.035;      // from long and flat to round
      const x = paste * mix(1.95, 1, m) / 2 + big * 0.75, y = paste * mix(0.62, 0.95, m) / 2 - big * 0.12, z = paste * mix(0.75, 1, m) / 2 - big * 0.12;
      blob.scale.set(x * (1 + w), Math.max(0.3, y) * (1 - w), z * (1 + w));
      blob.position.set(p.x, p.y + y * 0.72 + 0.35 * (1 - m), p.z + 1.2 * (1 - m));
    }
    function child(i) {
      now = i; alone = true; paste = 0; holding = false; mood = 'wait'; wipe = 0; lift = 1;
      kit.mode = 'card';
      place(); look(true);
      kids[i].at({ mood: 'wait', look: P().look, desk: ABOVE });
      kit.steps(i);
      kit.meter(i / 4, i, '/4');
      kit.goal(words.goal);
      const age = words.age.replace('{n}', ORDER[i]);
      kit.card((i + 1) + '/4', age, words.card_tip, () => { kit.mode = 'squeeze'; });
      kit.live(words.child_live.replace('{n}', ORDER[i]));
    }
    function release() {
      if (!holding) return;
      holding = false;
      if (kit.mode !== 'squeeze' || paste < 0.3) return;
      const want = wants(ORDER[now]), a = world.at(blob.position), said = { own: true };
      if (paste < want.from) {
        kit.say(words.little, a.x + 30, a.y - 60, Object.assign(said, { size: 38 }));
        kit.tone(420, { long: 0.1 });
        kit.live(words.little_live);
      } else if (paste <= want.to) {
        kit.mode = 'good'; mood = 'good'; shown = 0;
        kit.score += much[now] ? 500 : 1000;
        kit.burst(a.x, a.y - 10, 16, [C.sun, C.white, C.mint]);
        kit.ring(a.x, a.y, 90, C.sun);
        kit.say(words.right, a.x, a.y - 80, Object.assign(said, { size: 56, colour: C.sun, life: 1.5 }));
        kit.cheer();
        kit.steps(now, true);
        kit.meter((now + 1) / 4, now + 1);
        kit.goal(words[want.rule]);
        kit.live(words.right + ' ' + words[want.rule]);
        kit.after(calm ? 2 : 3, () => { if (now < 3) child(now + 1); else kit.ask(); });
      } else {
        much[now] = true;
        kit.mode = 'wipe'; mood = 'much'; wipe = 1;
        kit.shake(6);
        kit.say(words.much, a.x, a.y - 80, Object.assign(said, { size: 52, colour: C.red, life: 1.4 }));
        kit.tone(180, { long: 0.3, type: 'square', loud: 0.05, to: 110 });
        kit.goal(words.compare.replace('{name}', words[want.name]));
        kit.live(words.much + ' ' + words.compare.replace('{name}', words[want.name]));
      }
    }
    function squeeze() { if (kit.mode === 'squeeze') { holding = true; mood = 'wait'; } }

    // ---------- the hooks of the kit ----------
    function start() {
      much = [];
      part('label').textContent = words.done_label;
      child(0);
    }
    function finish(right) {
      alone = false; paste = RICE.ideal; holding = false; mood = right ? 'good' : 'much';
      place(); look(true);
      kit.score += right ? 500 : 0;
      const none = (want) => !ORDER.some((age, i) => wants(age) === want && much[i]);
      kit.end([none(RICE), none(PEA), right], right ? 'yes' : 'no');
    }
    function view() {
      pens.fit(world.camera, world.H, world.tall ? 1.1 : 1.25);
      if (kit.mode === 'still') { alone = false; paste = RICE.ideal; mood = 'good'; kids.forEach((k, i) => k.at({ mood: 'good', desk: ABOVE }, 0.25 + i * 0.13)); }
      place(); look(true); shape();
    }
    function step(dt) {
      if (holding && kit.mode === 'squeeze') {
        const was = paste;
        paste = Math.min(MOST, paste + dt * (paste < 3.4 ? 1.75 : 2.7));
        if (Math.floor(paste * 2) !== Math.floor(was * 2)) kit.tone(240 + paste * 42, { long: 0.06, loud: 0.05 });
        if (paste >= MOST) release();
      }
      if (kit.mode === 'good') shown += dt;
      if (kit.mode === 'wipe') {
        wipe -= dt * (calm ? 0.8 : 0.6);
        if (wipe < 0.45) paste = Math.max(0, paste - dt * 26);
        if (wipe <= 0) { paste = 0; mood = 'wait'; kit.mode = 'squeeze'; }
      }
      lift += ((holding || kit.mode === 'squeeze' ? 0 : 1) - lift) * rest(0.002, dt);
      shape();
      const p = brush.root.position, high = blob.visible ? blob.position.y + blob.scale.y : p.y, k = holding ? 0.9 + (calm ? 0 : Math.sin(kit.time * 22) * 0.02) : 1;
      tube.root.position.set(p.x, Math.max(p.y + 1.8, high - 0.4) + (holding ? 0 : 2.6) + lift * (kit.mode === 'good' || kit.mode === 'wipe' ? 15 : 3.4) + (calm ? 0 : Math.sin(kit.time * 2) * 0.25), p.z);
      tube.root.rotation.z = holding ? -0.05 : -0.1;
      tube.body.scale.set(2 - k, 1, k);
      look();
      live(dt);
    }
    function over() {
      if (!alone || kit.mode === 'still' || kit.mode === 'end' || kit.mode === 'ask') return;
      const d = dish.position, apart = world.low ? 9 : 6.8, a = world.at(V(d.x - apart, TOP, d.z + 10)), b = world.at(V(d.x + apart, TOP, d.z + 10)), k = kids[now].root.position, c = world.at(V(k.x, TOP - 3, P().front - 6));
      const low = world.H - world.room.bottom - 19;  // above the instruction bar
      kit.plate(words.rice_short, a.x, Math.min(a.y, low), '#fff3d6');
      kit.plate(words.pea, b.x, Math.min(b.y, low), '#c9efb8');
      if (!world.tall && !world.low) kit.plate(words.age.replace('{n}', ORDER[now]), c.x, c.y - 4, C.sun);
    }
    function key(name, down) { if (name !== ' ' && name !== 'Enter') return; if (down) squeeze(); else release(); }
    kit.listen(kit.canvas, 'pointerdown', (e) => {
      if (e.button || kit.mode !== 'squeeze') return;
      squeeze();
      try { kit.canvas.setPointerCapture(e.pointerId); } catch (_) { /* the finger is already gone */ }
    });
    ['pointerup', 'pointercancel'].forEach((n) => kit.listen(kit.canvas, n, release));

    kit.ready();
    return {
      start: kit.start, close: kit.close, kit: kit, world: world, kids: kids, brush: brush, tube: tube, dish: dish, blob: blob, stand: stand, counters: counters, view: view,
      want: () => wants(ORDER[now]), get paste() { return paste; }, set paste(v) { paste = v; shape(); }, get stage() { return now; },
    };
  }

  window.DenteGames = window.DenteGames || {};
  window.DenteGames.toothpaste = create;
})();
