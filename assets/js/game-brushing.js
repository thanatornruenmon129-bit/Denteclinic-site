// The game in the article on brushing (Phase 2, P2-A4): paste on the brush, then four sides of the teeth, each with the right position of the
// brush, gentle at the gum line, and at the end the foam out without water. Needs game-kit, game-world, game-brush, game-mouth. Classic script
// (window.DenteGames.brushing). The words come from content/articles.json with the page.
// Three stars: all four sides (always, the game ends only then), a gentle hand at the gum line, the right answer at the end.
(function () {
  'use strict';
  const SIDES = ['out', 'in', 'top', 'gum'], GERMS = ['#a07be8', '#4fbf70', '#ff6f9f', '#4f9df0'];
  const DOTS = 9, STEP = 2.05, FIRST = -8.2;         // the row of paste on the bristles
  const HARD = 0.84, FAST = 64;                      // at the gum line: this many mm a second are full force, and from HARD on it is too much
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (rest, dt) => 1 - Math.pow(rest, dt);

  function create(root, words) {
    let world = null, mouth = null, brush = null, paste = null, tube = null;
    const kit = window.DenteGameKit.create(root, words, { view: view, step: step, over: over, key: key, start: start, release: release, answer: finish });
    const calm = kit.calm, C = kit.colours;
    world = window.DenteGameWorld.create(kit.canvas, { detail: kit.small ? 0.72 : 1, shadow: kit.small ? 1024 : 2048 });
    kit.use(world);
    mouth = window.DenteGameMouth.create(world);
    brush = window.DenteGameBrush.brush(world);
    paste = window.DenteGameBrush.paste(world, brush.root, DOTS);
    tube = window.DenteGameBrush.tube(world, words.tube);
    tube.root.scale.setScalar(0.72);
    const V = world.V, at = world.at, POSE = { up: words.pose_slant, down: words.pose_slant, upright: words.pose_upright, flat: words.pose_flat };

    // stage: -1 before and after, 0-3 the sides. Everything about the hand on the brush stands in `hand`, about the brush itself in `tip`.
    const hand = { x: 0, y: 0, on: false, sx: 0, sy: 0, held: 0, speed: 0 }, tip = { p: V(0, -60, 60), q: new world.THREE.Quaternion(), lift: 1, placed: false, speed: 0, swing: 0, side: 1, pose: '' };
    let stage = -1, germs = [], foam = [], row = 0, best = 0, lastTooth = null, force = 0, sore = 0, tooHard = 0, gentle = false, used = 0, warned = -9, rasped = 0;

    // ---------- paste on the bristles ----------
    const UPSIDE = new world.THREE.Quaternion().setFromEuler(new world.THREE.Euler(Math.PI, 0, 0));
    const squeeze = { p: V(0, 0, 0), held: false, dx: 0, dy: 0, on: [] }, spot = V(0, 0, 0);
    const lookAtBrush = (snap) => world.frame(V(world.tall ? 3 : 14, world.tall ? 14 : 11, 0), V(-0.12, 0.36, 1), world.tall ? 48 : 92, world.tall ? 62 : 58, snap);
    function pasteBegins() {
      kit.mode = 'paste';
      mouth.set('none');
      brush.root.position.set(0, 0, 0); brush.root.quaternion.copy(UPSIDE); brush.side = 1; brush.bend(0, 0);
      squeeze.on = Array(DOTS).fill(0); squeeze.held = false;
      squeeze.p.set(world.tall ? 12 : 17, 17, 0);
      tube.root.visible = true;
      lookAtBrush(true);
    }
    function keepNear() { const m = world.tall ? 20 : 34; squeeze.p.x = clamp(squeeze.p.x, -m, m + 6); squeeze.p.y = clamp(squeeze.p.y, 3.4, 32); }
    function pasteStep(dt) {
      const p = squeeze.p;
      if (kit.mode === 'paste') {
        if (kit.keys.x || kit.keys.y) { squeeze.held = true; p.x += kit.keys.x * 30 * dt; p.y -= kit.keys.y * 30 * dt; keepNear(); }
        const i = Math.round((p.x - FIRST) / STEP);
        if (squeeze.held && p.y < 9 && i >= 0 && i < DOTS && !squeeze.on[i]) {
          squeeze.on[i] = kit.time;
          kit.tone(330 + i * 45, { long: 0.09 });
          const n = squeeze.on.filter(Boolean).length;
          kit.meter(n / DOTS, Math.round(n / DOTS * 100));
          if (n === DOTS) {
            squeeze.held = false;
            const a = at(V(0, 3, 0));
            kit.burst(a.x, a.y, 14, [C.orange, C.white, '#5fd0c4']);
            kit.say(words.ready, a.x, a.y - 80, { size: 44, colour: C.sun });
            kit.tone(880, { long: 0.25 });
            kit.mode = 'wait';
            kit.after(calm ? 0.3 : 0.9, () => side(0));
          }
        }
      } else p.y += dt * 70;                         // full: the tube leaves upwards
      tube.root.position.copy(p);
      tube.root.rotation.z = squeeze.held ? -0.16 : (calm ? 0 : Math.sin(kit.time * 2) * 0.035) - 0.1;
      const k = squeeze.held ? 0.95 : 1;
      tube.body.scale.set(k, 1, k);
    }
    const showPaste = () => squeeze.on.forEach((since, i) => paste.show(i, !since ? 0 : (calm ? 1 : clamp((kit.time - since) * 6, 0, 1)) * (stage < 0 ? 1 : 0.7 * (1 - used))));

    // ---------- one side after the other ----------
    const knotsOf = (t) => mouth.way.filter((n) => n.t === t), middle = (t) => { const k = knotsOf(t)[1]; return at(k.A.clone().add(k.B).multiplyScalar(0.5)); };
    function side(i) {
      stage = i;
      const name = words.side_names[i], hint = words.side_tips[i];
      part('pose').hidden = false;
      part('force').hidden = SIDES[i] !== 'gum';
      kit.goal(words.side_goals[i]);
      part('label').textContent = words.clean_label;
      kit.meter(0, 0);
      kit.steps(i);
      tube.root.visible = false;
      used = i * 0.25; foam = []; row = 0; lastTooth = null; force = 0; sore = 0; tooHard = 0;
      hand.on = false; tip.placed = false; tip.pose = '';
      kit.measure();
      mouth.set(SIDES[i]);
      number();
      sow();
      hand.x = world.room.left / 2 + (world.W - world.room.right) / 2; hand.y = (world.room.top + world.H - world.room.bottom) / 2;
      kit.card((i + 1) + '/4', name, hint, () => { kit.mode = 'brush'; });
      const k = mouth.near(hand.x, hand.y).k;
      kit.live(words.side_live.replace('{n}', i + 1) + ' ' + name + ' ' + hint + ' ' + POSE[k.pose].join(' '));
    }
    // Neighbours get numbers next to each other, the rows are far apart: cleaning in order counts.
    function number() { let n = 0, before = null; mouth.active.forEach((t) => { const r = knotsOf(t)[0].row; if (before !== null && r !== before) n += 5; before = r; t.place = n; n += 1; }); }
    function cleaned(t) {
      mouth.rinse(t);
      t.ok = 1; t.fl = calm ? 0 : 1;
      row = lastTooth === null || Math.abs(t.place - lastTooth) === 1 ? row + 1 : 1;
      lastTooth = t.place;
      best = Math.max(best, row);
      kit.score += 100 + row * 20;
      const a = middle(t);
      kit.burst(a.x, a.y, 8, [C.white, C.sun, C.mint]);
      if (row > 1) kit.say(words.in_row + ' ×' + row, a.x, a.y - 20, { size: 34 + Math.min(row, 8) * 2, colour: C.sun, life: 0.95 }); else kit.say(words.clean, a.x, a.y - 20, { life: 0.95 });
      [0, 1].forEach((k) => kit.tone((560 + Math.min(row, 9) * 70) * (1 + k * 0.5), { long: 0.12, wait: k * 0.07 }));
      germs.filter((g) => g.tooth === t).forEach((g) => pop(g, true));
      if (mouth.active.every((q) => q.ok)) sideDone();
      else if (SIDES[stage] === 'top' && !mouth.half && mouth.now.every((n) => n.t.ok)) { tip.placed = false; kit.say(words.other_side, world.W / 2, world.H * 0.4, { size: 46, colour: C.sun }); mouth.flip(); }
    }
    function sideDone() {
      germs.slice().forEach((g) => pop(g, true));
      kit.mode = 'wait';
      hand.on = false;
      kit.meter(1, 100);
      kit.steps(stage, true);
      if (SIDES[stage] === 'gum') gentle = tooHard < 0.9;
      kit.cheer();
      kit.after(calm ? 0.5 : 1.25, () => { if (stage < 3) side(stage + 1); else { part('force').hidden = true; part('pose').hidden = true; kit.ask(); } });
    }

    // ---------- germs ----------
    function germ(colour) {
      const g = new world.THREE.Group();
      world.soup((s) => {
        s.ball([2.5, 2.35, 2.1], colour, { nu: 26, nv: 18, warp: (q, d) => { const b = 1 + 0.09 * Math.sin(5 * Math.atan2(d[0], d[1]) + 1); return [q[0] * b, q[1] * b, q[2]]; } });
        [-1, 1].forEach((k) => {
          s.part((q) => q.tube([[k * 0.8, 1.9, 0], [k * 1.2, 2.9, 0.1], [k * 1.9, 3.5, 0.2]], 0.26, colour, { nu: 8, nv: 8 }));
          s.part((q) => q.put({ at: [k * 2, 3.6, 0.2] }, (w) => w.ball(0.55, colour, { nu: 12, nv: 8 })));
          s.part((q) => q.put({ at: [k * 0.86, 0.35, 1.72], turn: [0, k * 16, 0] }, (w) => w.ball([0.44, 0.66, 0.3], '#2a1020', { nu: 12, nv: 8 })));
          s.part((q) => q.put({ at: [k * 0.86 - 0.13, 0.62, 2] }, (w) => w.ball([0.17, 0.2, 0.1], '#ffffff', { nu: 8, nv: 6 })));
        });
        s.part((q) => q.put({ at: [0, -0.75, 1.86] }, (w) => w.ball([0.42, 0.34, 0.2], '#2a1020', { nu: 12, nv: 8 })));
      }, { ink: '#2a1020', mix: 0.25, wide: 0.16 }, g);
      return g;
    }
    const stock = GERMS.map(germ);
    function sow() {
      germs = [];
      stock.forEach((o) => { o.visible = false; });
      const teeth = mouth.active, n = world.tall ? 3 : 4, gum = SIDES[stage] === 'gum';
      for (let i = 0; i < n; i += 1) {
        const t = teeth[Math.floor((i + 0.5) * teeth.length / n)];
        if (!t || t.ok) continue;
        const ks = knotsOf(t), k = ks[1] || ks[0], p = k.A.clone().lerp(k.B, gum ? 0.2 : 0.55).addScaledVector(k.kind === 'top' ? k.up : k.out, k.kind === 'in' ? -1.9 : 1.9);
        stock[i].visible = true;
        germs.push({ o: stock[i], p: p, hits: 3, hurt: 0, since: 0, i: i, colour: GERMS[i], tooth: t });
      }
    }
    function pop(g, quiet) {                         // quiet: another word is said there already
      kit.score += 50;
      const a = at(g.p);
      kit.burst(a.x, a.y, 16, [g.colour, C.white, C.sun]);
      kit.ring(a.x, a.y);
      if (!quiet) kit.say(words.pop, a.x, a.y - 30, { size: 38, colour: C.sun, life: 0.95 });
      kit.tone(520, { long: 0.18, loud: 0.12, to: 1300 });
      kit.shake(5);
      g.o.visible = false;
      germs = germs.filter((q) => q !== g);
    }
    function germStep(dt) {
      germs.forEach((g) => {
        g.hurt = Math.max(0, g.hurt - dt);
        g.o.quaternion.slerp(world.camera.quaternion, 0.2);
        g.o.position.copy(g.p);
        if (g.hurt > 0 && !calm) g.o.position.x += Math.sin(kit.time * 70) * 0.35;
        const w = calm ? 0 : Math.sin(kit.time * 4 + g.i * 2) * 0.03, z = (world.tall ? 1.05 : 1.2) * (stage === 3 ? 0.72 : stage === 2 ? 0.95 : 1) * (0.75 + 0.25 * g.hits / 3), h = g.hurt > 0 ? 1.22 : 1;
        g.o.scale.set(z * h * (1 + w), z / h * (1 - w), z);
      });
    }

    // ---------- brushing ----------
    // The player only moves the brush; it takes the right position by itself (mouth.hold).
    function brushStep(dt) {
      if (kit.mode === 'brush' && (kit.keys.x || kit.keys.y)) {
        const v = (stage === 3 ? 190 : 300) * kit.unit * dt;
        hand.on = true;
        hand.x = clamp(hand.x + kit.keys.x * v, 0, world.W); hand.y = clamp(hand.y + kit.keys.y * v, 0, world.H);
      }
      const on = hand.on && kit.mode === 'brush', f = tip.placed ? soft(0.00004, dt) : 1;
      const mx = (hand.x - hand.sx) * f, my = (hand.y - hand.sy) * f;
      hand.sx += mx; hand.sy += my;
      hand.held = on ? hand.held + dt : 0;
      const n = mouth.near(hand.sx, hand.sy), h = mouth.hold(n.k, n.v), before = tip.p.clone();
      if (h.pose !== tip.pose) setPose(h.pose);
      tip.lift += ((on ? 0 : 1) - tip.lift) * soft(0.0005, dt);
      const far = tip.p.distanceTo(h.p);
      h.p.addScaledVector(h.d, -(tip.lift * 5 + (tip.placed ? clamp((far - 7) * 0.7, 0, 9) : 0)));      // over a gap it jumps in a small arc
      tip.p.lerp(h.p, tip.placed ? soft(0.00001, dt) : 1);
      tip.q.slerp(h.q, tip.placed ? soft(0.0006, dt) : 1);
      tip.side += (h.side - tip.side) * (tip.placed ? soft(0.00002, dt) : 1);
      const way = tip.placed ? tip.p.distanceTo(before) : 0;
      tip.placed = true;
      tip.speed += ((on && dt ? way / dt : 0) - tip.speed) * 0.25;
      // short strokes, about one tooth wide
      const wide = calm ? 0.8 : 2, was = Math.sin(tip.swing) * wide;
      if (on) tip.swing += dt * (calm ? 12 : 27);
      const now = Math.sin(tip.swing) * wide, rub = on ? Math.abs(now - was) : 0;
      brush.root.position.copy(tip.p).addScaledVector(V(1, 0, 0).applyQuaternion(tip.q), now * (1 - tip.lift));
      brush.root.quaternion.copy(tip.q);
      brush.side = tip.side;
      brush.bend(on ? clamp(-Math.cos(tip.swing) * 0.16, -0.32, 0.32) * (1 + force) : 0, 1 - tip.lift);
      mouth.watch(n.k, dt);

      if (!on) force *= Math.pow(0.2, dt);
      else {
        const gum = stage === 3;
        if (gum) {
          // the brush stops at the end of the row, but a hand that races past it rubs just as hard: on a phone the row is short
          const a = at(h.p), b = at(h.p.clone().add(V(0, 5, 0))), dot = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y) / 5);      // points for a millimetre
          hand.speed = hand.held > 0.15 && dt ? hand.speed + (Math.hypot(mx, my) / dot / dt - hand.speed) * 0.25 : 0;
          force += (Math.min(1.15, Math.max(tip.speed, hand.speed) / FAST) - force) * soft(0.01, dt);
          if (force > HARD && kit.time - warned > 1.1) { warned = kit.time; const a = at(tip.p); kit.say(words.gentle, a.x, a.y - 60, { colour: C.red }); kit.tone(150, { long: 0.18, type: 'square', loud: 0.05 }); row = 0; }
        }
        if ((!gum || force < HARD) && tip.p.distanceTo(h.p) <= 7) rubOff(Math.min(5, rub * (calm ? 4 : 1.25) + Math.min(way, 1.5) * 0.5), gum ? 0.014 : 0.03, dt);   // a fast swipe cleans little
      }
      if (force > HARD) { sore = Math.min(1, sore + dt * 1.6); tooHard += dt; } else sore = Math.max(0, sore - dt * 0.9);
      mouth.flesh.uniforms.uTint.value = sore * 0.5;
      if (stage === 3) part('needle').style.transform = 'rotate(' + (-80 + Math.min(1, force) * 160) + 'deg)';
    }
    function rubOff(mm, rate, dt) {
      const hit = mouth.scrub(brush.root, mm, rate);
      const share = 1 - mouth.active.reduce((sum, t) => sum + (t.ok ? 0 : t.left / t.n), 0) / mouth.active.length;
      kit.meter(share, Math.round(share * 100));
      if (hit.length) {
        if (kit.time - rasped > 0.11) { rasped = kit.time; kit.tone(900 + Math.random() * 500, { long: 0.05, type: 'sawtooth', loud: 0.018, to: 500 }); }
        if (foam.length < 60 && Math.random() < dt * 34) { const a = at(brush.root.position), u = kit.unit; foam.push({ x: a.x + (Math.random() - 0.5) * 100 * u, y: a.y + (Math.random() - 0.5) * 55 * u, r: (3 + Math.random() * 8) * u, left: 0.7 + Math.random() * 0.9, up: 8 + Math.random() * 16 }); }
      }
      hit.filter((t) => !t.ok && t.left / t.n < 0.1).forEach((t) => { if (kit.mode === 'brush') cleaned(t); });
      if (kit.mode !== 'brush') return;
      germs.slice().forEach((g) => {
        if (kit.time - g.since < 0.22 || g.p.distanceTo(tip.p) > 8.5) return;
        g.since = kit.time; g.hits -= 1; g.hurt = 0.2;
        kit.tone(300 + g.hits * 60, { long: 0.08, type: 'square', loud: 0.05 });
        if (g.hits <= 0) pop(g);
      });
    }
    const part = kit.part;
    function setPose(p) {
      tip.pose = p;
      const el = part('pose');
      el.dataset.pose = p;
      part('pose-name').textContent = POSE[p][0];
      kit.phrases(part('pose-how'), POSE[p][1]);
      el.classList.remove('is-new'); el.getBoundingClientRect(); el.classList.add('is-new');
    }

    // ---------- the hooks of the kit ----------
    function start() {
      stage = -1; best = 0; germs = []; foam = []; gentle = false; used = 0; tooHard = 0;
      stock.forEach((o) => { o.visible = false; });
      mouth.flesh.uniforms.uTint.value = 0;
      part('pose').hidden = true; part('force').hidden = true;
      part('label').textContent = words.paste_label;
      kit.goal(words.paste_goal);
      kit.meter(0, 0, '%');
      kit.measure();
      brush.root.visible = true;
      pasteBegins();
      kit.live(words.paste_live);
      kit.tone(440, { long: 0.1 });
    }
    function finish(right) {
      stage = -1;
      mouth.set('front');
      brush.root.visible = false;
      stock.forEach((o) => { o.visible = false; });
      part('best').textContent = best;
      kit.end([true, gentle, right], right ? 'yes' : 'no');
    }
    // the picture before the game: the brush at an upper front tooth
    function opening() {
      mouth.set('front');
      tube.root.visible = false;
      stock.forEach((o) => { o.visible = false; });
      const list = mouth.way.filter((n) => n.row === 0 && n.k === 1), h = mouth.hold(list[1], 0.25);
      brush.root.visible = true;
      brush.root.position.copy(h.p).addScaledVector(h.d, -2); brush.root.quaternion.copy(h.q); brush.side = h.side; brush.bend(0, 0);
    }
    let wasTall = null;
    function view() {
      const turned = wasTall !== null && wasTall !== world.tall;
      wasTall = world.tall;
      if (kit.mode === 'still') opening();
      else if (stage < 0 && kit.mode !== 'end') lookAtBrush(true);
      else if (stage >= 0 && turned) {               // the phone was turned: the same side, with what is clean staying clean
        mouth.set(SIDES[stage], true); number(); sow(); tip.placed = false;
        if (mouth.active.every((t) => t.ok) && kit.mode === 'brush') sideDone();
      } else mouth.aim(true);
    }
    function step(dt) {
      if (kit.mode === 'paste' || (kit.mode === 'wait' && stage < 0)) pasteStep(dt);
      else if (stage >= 0 && (kit.mode === 'brush' || kit.mode === 'card' || kit.mode === 'wait')) brushStep(dt);
      if (kit.mode === 'end' && !calm) {             // at the end the clean teeth turn once round
        const a = 0.4 + (kit.time - kit.ended) * 0.22, v = world.view, far = v.tp.distanceTo(v.tt);
        v.p.set(Math.sin(a) * far, far * 0.16, Math.cos(a) * far + v.tt.z); v.tp.copy(v.p);
      }
      showPaste();
      germStep(dt);
      mouth.shine(dt);
      foam.forEach((b) => { b.left -= dt * 0.55; b.y += b.up * dt; });
      foam = foam.filter((b) => b.left > 0);
    }
    function over(pen) {
      foam.forEach((b) => {
        pen.globalAlpha = Math.min(1, b.left * 2);
        pen.fillStyle = C.white; pen.beginPath(); pen.arc(b.x, b.y, b.r, 0, Math.PI * 2); pen.fill();
        pen.lineWidth = 2; pen.strokeStyle = '#6d8fb0'; pen.stroke();
        pen.beginPath(); pen.arc(b.x, b.y, b.r * 0.62, Math.PI * 1.05, Math.PI * 1.45); pen.strokeStyle = '#bfe3f2'; pen.stroke();
      });
      pen.globalAlpha = 1;
    }
    function release() { squeeze.held = false; hand.on = false; }
    function key(name, down) {
      if (name === ' ' || name === 'Enter') hand.on = down && kit.mode === 'brush';
      else if (!down && !kit.keys.x && !kit.keys.y) release();
    }

    // ---------- the hand ----------
    const above = (e) => (e.pointerType === 'touch' ? -34 * kit.unit : 0);      // the brush stands above the finger, so that it can be seen
    kit.listen(kit.canvas, 'pointerdown', (e) => {
      if (e.button) return;
      const p = kit.place(e);
      if (kit.mode === 'paste') {
        const a = at(V(squeeze.p.x, squeeze.p.y + 16, 0));
        if (Math.abs(p.x - a.x) < 80 && Math.abs(p.y - a.y) < 140 && world.plane(p.x, p.y, spot)) { squeeze.held = true; squeeze.dx = spot.x - squeeze.p.x; squeeze.dy = spot.y - squeeze.p.y; }
      } else if (kit.mode === 'brush') { hand.on = true; hand.x = p.x; hand.y = p.y + above(e); } else return;
      try { kit.canvas.setPointerCapture(e.pointerId); } catch (_) { /* the finger is already gone */ }
    });
    kit.listen(kit.canvas, 'pointermove', (e) => {
      const p = kit.place(e);
      if (kit.mode === 'paste' && squeeze.held) { if (world.plane(p.x, p.y, spot)) { squeeze.p.x = spot.x - squeeze.dx; squeeze.p.y = spot.y - squeeze.dy; keepNear(); } }
      else if (kit.mode === 'brush' && (hand.on || e.pointerType === 'mouse')) { hand.x = p.x; hand.y = p.y + above(e); }
    });
    ['pointerup', 'pointercancel'].forEach((n) => kit.listen(kit.canvas, n, release));

    kit.ready();
    return { start: kit.start, close: kit.close, kit: kit, world: world, mouth: mouth, brush: brush, tube: tube, hand: hand, squeeze: squeeze, view: view, get stage() { return stage; }, get force() { return force; } };
  }

  window.DenteGames = window.DenteGames || {};
  window.DenteGames.brushing = create;
})();
