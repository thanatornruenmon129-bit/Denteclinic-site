// Page "เกี่ยวกับเรา" (Phase 2, P2-A3): turns the picture of the kids corner into the corner itself. Classic script, asked for by /about/ only.
// The heavy part (three.js, toon.js, kids-*.js) is asked for after the page has loaded and when the picture comes near the screen; with data
// saving only on a tap. With reduced motion, without WebGL or without JavaScript the picture stays. Works from file:// too.
// Hands: the floor sideways turns the room, a child can be carried, a tap says hello; a finger moving up or down on the floor, or flicking up or
// down anywhere, scrolls the page. Arrow keys turn, the button sends the next child down the slide. It draws only on the screen and in front.
(function () {
  'use strict';
  const here = document.currentScript && document.currentScript.src;
  const root = document.querySelector('[data-kids]');
  if (!root || !here || !window.IntersectionObserver || !window.Promise) return;
  const view = root.querySelector('[data-view]'), picture = view.querySelector('img'), button = root.querySelector('[data-go]');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)'), saving = !!(navigator.connection && navigator.connection.saveData);
  const folder = here.slice(0, here.lastIndexOf('/') + 1), still = window.location.search === '?still';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180;
  // The first position is the one of the still picture (for-claude/scripts/p2-a3-still.playwright.js draws it with ?still).
  const VIEW = { yaw: 45, pitch: 21, turn: 34, high: 0.8, wide: 5.42, fov: 20 };

  let state = 'still', live = null, asked = 0;       // still > loading > live | failed

  function script(src) {
    return new Promise((done, fail) => {
      const s = document.createElement('script');
      s.src = folder + src;
      s.async = false;                               // fetched together, run in this order: each needs the ones before it
      s.onload = done;
      s.onerror = fail;
      document.head.appendChild(s);
    });
  }
  function start() {
    if (state !== 'still' || calm.matches) return;
    state = 'loading';
    Promise.all(['../vendor/three.min.js', 'toon.js', 'kids-model.js', 'kids-room.js', 'kids-play.js'].map(script)).then(open).catch((e) => {
      window.console.warn('kids corner:', e);
      state = 'failed';                              // the picture stays; the button, which could do nothing, goes
      root.classList.remove('is-live');
      root.classList.add('is-failed');
    });
  }

  async function open() {
    const THREE = window.THREE, small = window.matchMedia('(max-width: 767.98px)').matches;
    const canvas = document.createElement('canvas');
    canvas.className = 'kids__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const pen = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'low-power', preserveDrawingBuffer: still });
    pen.shadowMap.enabled = true;
    pen.shadowMap.type = THREE.PCFShadowMap;
    pen.toneMapping = THREE.NoToneMapping;
    const play = await window.DenteKidsPlay.create(THREE, { detail: small ? 0.62 : 1, shadow: small ? 1024 : 2048 });
    const camera = new THREE.PerspectiveCamera(VIEW.fov, 1.2, 1, 60), now = { yaw: VIEW.yaw, aim: VIEW.yaw, slow: 0 };
    let seen = false, frame = 0, last = 0, clock = 0, touched = false, sharp = 0, sum = 0, count = 0, frames = 0;

    function place() {
      const d = VIEW.wide / 2 / Math.tan(VIEW.fov * RAD / 2) / camera.aspect, p = VIEW.pitch * RAD, y = now.yaw * RAD;
      camera.position.set(d * Math.sin(y) * Math.cos(p), VIEW.high + d * Math.sin(p), d * Math.cos(y) * Math.cos(p));
      camera.lookAt(0, VIEW.high, 0);
      camera.updateMatrixWorld();
    }
    function size() {
      const w = view.clientWidth, h = view.clientHeight;
      if (!w || !h) return;
      pen.setPixelRatio(sharp || clamp(window.devicePixelRatio || 1, 1.5, 2));   // thin lines need more points than a plain screen has
      pen.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      play.pen.fit(camera, h, small ? 0.8 : 0.9);
      wake();
    }
    const low = VIEW.yaw - VIEW.turn, top = VIEW.yaw + VIEW.turn;
    function step(dt) {
      clock += dt;
      if (!touched) now.aim = VIEW.yaw + 7 * Math.sin(clock * 0.35);          // a slow sway shows that there is a room to turn
      if (!hand.turning && now.slow) { now.aim += now.slow * dt; now.slow *= Math.exp(-4 * dt); if (Math.abs(now.slow) < 0.5) now.slow = 0; }
      if (!hand.turning) now.aim += (clamp(now.aim, low, top) - now.aim) * (1 - Math.exp(-10 * dt));   // past the end it comes back softly
      now.yaw += (now.aim - now.yaw) * (1 - Math.exp(-(hand.turning ? 24 : 9) * dt));
      place();
      play.step(dt, camera);
    }
    function loop(t) {
      frame = 0;
      if (!seen || document.hidden || calm.matches) return;
      const gap = t - last;
      last = t;
      step(clamp(gap / 1000, 0.001, 0.04));
      pen.render(play.scene, camera);
      frames += 1;
      // a slow device gets fewer points per picture, never a slower page
      if (gap > 4 && gap < 200) { sum += gap; count += 1; }
      if (count === 40) {
        const ratio = pen.getPixelRatio();
        if (sum / count > 27 && ratio > 1) { sharp = Math.max(1, ratio * 0.78); size(); }
        sum = 0; count = 0;
      }
      frame = window.requestAnimationFrame(loop);
    }
    function wake() {
      if (frame || !seen || document.hidden || calm.matches || still) return;
      last = window.performance.now() - 16;
      frame = window.requestAnimationFrame(loop);
    }

    // ---------- hands ----------
    const hand = { id: null, what: null, turning: false, child: null, x: 0, y: 0, x0: 0, y0: 0, when: 0, since: 0 };
    let wait = 0;
    const touch = () => { if (!touched) { touched = true; now.aim = now.yaw; root.classList.add('is-touched'); } };
    const point = (e) => { const b = view.getBoundingClientRect(); return { x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }; };
    function lift() {                                // the child is in the hand from now on
      window.clearTimeout(wait);
      if (hand.child || !hand.what || !hand.what.model) return;
      hand.child = hand.what;
      play.grab(hand.child, point({ clientX: hand.x0, clientY: hand.y0 }), camera);
      play.carry(point({ clientX: hand.x, clientY: hand.y }), camera);
      view.classList.add('is-held');
    }
    view.addEventListener('pointerdown', (e) => {
      if (e.button || hand.id !== null) return;
      Object.assign(hand, { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, when: e.timeStamp, since: e.timeStamp, turning: false, child: null });
      hand.what = play.pick(point(e), camera, e.pointerType === 'touch' ? 1.12 : 1);
      now.slow = 0;
      try { view.setPointerCapture(e.pointerId); } catch (_) { /* the finger is already gone */ }
      if (hand.what && hand.what.model) wait = window.setTimeout(lift, 170);
    });
    // A finger on a child must not scroll the page; a quick flick up or down still does, so nobody gets stuck on a phone.
    view.addEventListener('touchmove', (e) => {
      if (hand.id === null || !e.cancelable) return;
      if (hand.child) { e.preventDefault(); return; }
      if (!hand.what || !hand.what.model || e.touches.length > 1) return;
      const p = e.touches[0], dx = Math.abs(p.clientX - hand.x0), dy = Math.abs(p.clientY - hand.y0), time = Math.max(1, e.timeStamp - hand.since);
      if (time < 130 && dy > 2 * dx && dy / time > 0.45) return;
      e.preventDefault();
      if (dx + dy > 3) lift();
    }, { passive: false });
    view.addEventListener('pointermove', (e) => {
      if (hand.id === null) { if (e.pointerType === 'mouse') view.classList.toggle('is-over', !!play.pick(point(e), camera)); return; }
      if (e.pointerId !== hand.id) return;
      const far = Math.hypot(e.clientX - hand.x0, e.clientY - hand.y0), dt = Math.max(1, e.timeStamp - hand.when) / 1000, turn = (e.clientX - hand.x) * -100 / Math.max(320, view.clientWidth);
      const mouse = e.pointerType !== 'touch';
      hand.x = e.clientX; hand.y = e.clientY; hand.when = e.timeStamp;
      if (hand.child) { play.carry(point(e), camera); return; }
      if (hand.what && hand.what.model) { if (mouse && far > 5) { touch(); lift(); } return; }
      if (!hand.turning && Math.abs(e.clientX - hand.x0) > 6) { hand.turning = true; touch(); view.classList.add('is-held'); }
      if (hand.turning) {
        const past = Math.max(0, now.aim - top, low - now.aim);
        now.aim = clamp(now.aim + turn / (1 + past * 0.5), low - 9, top + 9);
        now.slow = now.slow * 0.6 + clamp(turn / dt, -260, 260) * 0.4;
      }
    });
    const drop = (e) => {
      if (hand.id === null || e.pointerId !== hand.id) return;
      window.clearTimeout(wait);
      const gone = e.type !== 'pointerup', far = Math.hypot(hand.x - hand.x0, hand.y - hand.y0);
      if (hand.child) { touch(); play.drop(); } else if (hand.turning) { if (gone || e.timeStamp - hand.when > 90) now.slow = 0; } else if (!gone && far < 9) { touch(); play.tap(hand.what); }
      Object.assign(hand, { id: null, what: null, child: null, turning: false });
      view.classList.remove('is-held');
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => view.addEventListener(n, drop));
    view.addEventListener('keydown', (e) => {
      const by = { ArrowLeft: 9, ArrowRight: -9 }[e.key];
      if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      touch();
      now.slow = 0;
      now.aim = clamp(now.aim + by, low, top);
    });

    // ---------- on the page ----------
    view.appendChild(canvas);
    view.tabIndex = 0;
    view.setAttribute('role', 'application');
    view.setAttribute('aria-label', 'มุมเด็กเล่นจำลอง กดลูกศรซ้ายหรือขวาเพื่อหมุน');
    new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; root.classList.toggle('is-away', !seen); wake(); }).observe(view);
    new ResizeObserver(size).observe(view);
    document.addEventListener('visibilitychange', wake);
    const quiet = () => { root.classList.toggle('is-live', !calm.matches); picture.style.visibility = calm.matches ? '' : 'hidden'; wake(); };
    calm.addEventListener('change', quiet);
    canvas.addEventListener('webglcontextlost', () => { root.classList.remove('is-live'); picture.style.visibility = ''; });
    canvas.addEventListener('webglcontextrestored', quiet);
    place();
    size();
    if (pen.compileAsync) await pen.compileAsync(play.scene, camera);
    play.begin();
    for (let i = 0; i < 24; i += 1) step(1 / 60);
    clock = 0; now.yaw = now.aim = VIEW.yaw;
    place();
    pen.render(play.scene, camera);
    state = 'live';
    root.classList.add('is-live');
    live = { send: () => { touch(); play.send(); wake(); } };
    if (asked) live.send();
    window.setTimeout(() => { if (!calm.matches) picture.style.visibility = 'hidden'; }, 500);
    // for the pictures and checks in for-claude/scripts only
    root.kids = { play: play, now: now, camera: camera, pen: pen, place: place, step: step, frames: () => frames, isDrawing: () => frame !== 0 };
    root.dispatchEvent(new CustomEvent('kids:live'));
    wake();
  }

  // ---------- before the corner is there ----------
  if (button) button.addEventListener('click', () => { if (live) live.send(); else { asked += 1; start(); } });
  view.addEventListener('click', start);
  if (saving) return;
  const near = new IntersectionObserver((list) => {
    if (!list[list.length - 1].isIntersecting || calm.matches) return;
    near.disconnect();
    if (window.requestIdleCallback) window.requestIdleCallback(start, { timeout: 1500 }); else window.setTimeout(start, 200);
  }, { rootMargin: '200px 0px' });
  if (document.readyState === 'complete') near.observe(view); else window.addEventListener('load', () => near.observe(view));
})();

// The toy blocks round the corner (P2-A3b): pictures that stand on each other. They drop in once, wobble with everything that stands on them,
// and topple when a block at the bottom is tapped. Without this script, and with reduced motion, they simply stand. All lengths in units (one letter
// cube), y upwards from the floor. It draws only while something moves.
(function () {
  'use strict';
  const section = document.querySelector('.about-corner'), calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!section || !window.IntersectionObserver) return;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180, num = (el, name) => parseFloat(el.style.getPropertyValue(name));
  // Where the blocks come to rest when their tower falls: middle [x, y], turn in degrees, 1 = lies on the floor in front.
  const HEAPS = {
    tower: { lean: -1, E2: [-0.36, 0.44, -92, 1], T: [0.72, 0.4, 88, 1], N: [0.14, 1.5, -14, 0], E1: [1.86, 0.42, 94, 1], D: [-0.62, 1.62, -80, 0] },
    castle: { lean: 1, heart: [-1.02, 0.42, -90, 1], tooth: [0.62, 0.38, 86, 1], bridge: [0.05, 1.02, 5, 0], towerL: [-0.2, 0.12, -84, 1], mint: [-0.42, 1.98, -13, 0], towerR: [0.6, 1.72, 82, 0], roof: [1.32, 1.28, 38, 0] },
  };
  // Pressing one of these topples it. The castle: its whole lowest row, for the plank alone is too thin for a finger.
  const TOPPLES = { tower: ['arch'], castle: ['plank', 'heart', 'tooth'] };

  Array.from(document.querySelectorAll('[data-toys]')).forEach((root) => {
    const by = {}, heap = HEAPS[root.dataset.toys], topples = TOPPLES[root.dataset.toys] || [];
    const toys = Array.from(root.querySelectorAll('.toy')).map((el) => {
      const cut = el.firstElementChild, w = num(cut, '--w'), h = num(cut, '--h'), x = num(el, '--x') + w / 2, y = num(el, '--y');
      const t = { el: el, cut: cut, dark: el.querySelector('.toy__dark'), w: w, h: h, x0: x, y0: y + h / 2, foot: y + 0.05, wide: w / 2 - 0.12, on: (el.dataset.on || '').split(' ').filter(Boolean).map((id) => by[id]),
        mode: 'up', a: 0, va: 0, gap: 0, lift: 0, x: x, y: y + h / 2, r: 0, seen: 1, bx: x, by: y + 0.05, vx: 0, vy: 0, vr: 0, wait: 0 };
      by[el.dataset.toy] = t;
      return t;
    });
    const low = toys[0], floors = Array.from(root.querySelectorAll('.toy-floor'));
    toys.filter((t) => !t.on.length).forEach((t, i) => { t.floor = floors[i]; });
    let k = 1, frame = 0, before = 0, seen = false, busy = '', since = 0, later = [], come = false;

    // ---------- movement ----------
    function stand(t, dt) {                          // rocks on its foot, first on one edge, then on the other, and is carried by what is below
      t.va += (-320 * t.a - 9 * t.va) * dt;
      t.a += t.va * dt;
      if (Math.abs(t.a) < 0.0006 && Math.abs(t.va) < 0.02) t.a = t.va = 0;
      let x = t.x0, y = t.foot, r = 0, under = 0;
      if (t.on.length) {
        x = y = 0;
        t.on.forEach((s) => { const dx = t.x0 - s.x0, dy = t.foot - s.foot, c = Math.cos(s.r), n = Math.sin(s.r); x += (s.bx + dx * c - dy * n) / t.on.length; y += (s.by - s.lift + dx * n + dy * c) / t.on.length; r += s.r / t.on.length; under = Math.max(under, s.lift); });
      }
      t.r = r + t.a;
      t.bx = x;
      t.lift = t.gap > 0.6 ? t.gap : Math.max(under, t.gap);   // in the air on its own; near its place it goes with the block below
      t.by = y + Math.abs(Math.sin(t.a)) * t.wide + t.lift;
      t.x = t.bx - Math.sin(t.r) * (t.y0 - t.foot);
      t.y = t.by + Math.cos(t.r) * (t.y0 - t.foot);
    }
    function push(t, v) {                            // the block, and a little later, weaker and the other way, everything on it
      t.va += v;
      toys.forEach((o) => { if (o.on.includes(t)) later.push({ at: 0.055, go: () => push(o, -v * 0.62) }); });
    }
    function land(t, v) {
      t.va += (t.x0 > 0 ? -1 : 1) * v * 0.09;
      t.on.forEach((s) => { s.va += (t.x0 > s.x0 ? -1 : 1) * v * 0.03; });
    }
    const MOVE = {
      wait: () => {},
      up: stand,
      drop: (t, dt) => {
        t.vy -= 52 * dt;
        t.gap += t.vy * dt;
        t.seen = Math.min(1, t.seen + dt * 9);
        if (t.gap <= 0) { const v = -t.vy; t.gap = 0; if (v > 2.6) { t.vy = v * (t.round ? 0.5 : 0.16); land(t, Math.min(v, 14)); } else { t.vy = 0; t.mode = 'up'; } }
        stand(t, dt);
      },
      fall: (t, dt) => {
        t.wait -= dt;
        if (t.wait > 0) return stand(t, dt);
        const [x, y, turn] = t.goal, high = clamp((t.y - y - 0.9) / 1.5, 0, 1), aim = heap.lean * x < 0 && high ? x * (1 - high) : x;   // on the way down it stays over the heap
        t.vx += ((aim - t.x) * 26 - 7 * t.vx) * dt;
        t.vy -= 30 * dt;
        t.vr += ((turn * RAD - t.r) * 30 - 5.5 * t.vr) * dt;
        t.x += t.vx * dt; t.y += t.vy * dt; t.r += t.vr * dt;
        if (t.y < y) { t.y = y; t.vy = t.vy < -2 ? -t.vy * 0.3 : 0; }
      },
      back: (t, dt) => {
        t.wait -= dt;
        if (t.wait > 0) return;
        if (!t.from) { t.from = [t.x, t.y, t.r]; t.time = 0; }
        t.time += dt / 0.62;
        const s = clamp(t.time, 0, 1), soft = s * s * (3 - 2 * s), side = 1 - Math.pow(1 - clamp(s * 1.35, 0, 1), 3), [x, y, r] = t.from, up = Math.max(0, t.y0 - y) * 0.16 + 0.55;
        t.x = x + (t.x0 - x) * side;                 // first over the tower, then up: never through the words beside it
        t.y = y + (t.y0 - y) * soft + up * Math.sin(s * Math.PI);
        t.r = r * (1 - soft);
        if (s === 1) { Object.assign(t, { mode: 'up', from: null, a: 0, va: 0, gap: 0 }); t.el.style.zIndex = ''; land(t, 6); }
      },
    };
    function draw(t) {
      t.el.style.transform = 'translate(' + ((t.x - t.x0) * k).toFixed(2) + 'px, ' + ((t.y0 - t.y) * k).toFixed(2) + 'px) rotate(' + (-t.r / RAD).toFixed(2) + 'deg)';
      if (t.dark) {                                  // the shadow of the blocks above goes when they go
        const far = Math.max(...toys.filter((o) => o.on.includes(t)).map((o) => (o.mode === 'up' ? 0 : o.mode === 'wait' ? 9 : Math.hypot(o.x - o.x0, o.y - o.y0))));
        t.dark.style.opacity = clamp(1 - far * 1.6, 0, 1).toFixed(2);
      }
      t.el.style.opacity = t.seen < 1 ? t.seen.toFixed(2) : '';
      if (t.floor) t.floor.style.opacity = t.mode === 'wait' ? 0 : clamp(1 - t.gap / 2.5, 0, 1).toFixed(2);
      if (t.spot) t.spot.style.opacity = t.mode === 'fall' && t.wait <= 0 || t.mode === 'back' ? clamp(1 - (t.y - t.goal[1]) * 1.2 - Math.abs(t.x - t.goal[0]), 0, 1).toFixed(2) : 0;
    }
    function step(dt) {
      later.forEach((e) => { e.at -= dt; });
      const now = later.filter((e) => e.at <= 0);
      later = later.filter((e) => e.at > 0);
      now.forEach((e) => e.go());
      toys.forEach((t) => MOVE[t.mode](t, dt));
      if (!busy) return;
      since += dt;
      if (busy === 'lean' && since > 0.5) {          // over it goes: every block takes the swing along that it has
        busy = 'fall'; since = 0;
        toys.slice(1).forEach((t, i) => { const [, , , front] = t.goal; Object.assign(t, { mode: 'fall', wait: i * 0.035, vx: heap.lean * (t.y0 - low.y0) * 0.5, vy: 0.6, vr: -heap.lean * 1.2 }); if (front) t.el.style.zIndex = 5; });
        low.va += heap.lean * 1.4;
      } else if (busy === 'lean') toys.slice(1).forEach((t) => { t.va -= heap.lean * 8.2 * dt * (1 + since * 4); });
      else if (busy === 'fall' && since > 2.5) { busy = 'back'; since = 0; toys.slice(1).forEach((t, i) => Object.assign(t, { mode: 'back', wait: i * 0.24, from: null })); }
      else if (busy === 'back' && toys.every((t) => t.mode === 'up')) busy = '';
    }
    function loop(t) {
      frame = 0;
      if (!seen || document.hidden || calm.matches) { rest(); return; }
      let gap = clamp((t - before) / 1000, 0.001, 0.05);
      before = t;
      for (; gap > 0; gap -= 1 / 120) step(Math.min(gap, 1 / 120));
      toys.forEach(draw);
      if (busy || later.length || toys.some((o) => o.mode !== 'up' || o.a || o.va)) frame = window.requestAnimationFrame(loop);
    }
    function wake() {
      k = low.cut.offsetWidth / low.w;
      if (!frame) { before = window.performance.now() - 8; frame = window.requestAnimationFrame(loop); }
    }
    function rest() {                                // everything in its place, at once
      if (!come) return;
      busy = ''; later = [];
      toys.forEach((t) => { Object.assign(t, { mode: 'up', seen: 1, a: 0, va: 0, gap: 0, lift: 0, r: 0, x: t.x0, y: t.y0, from: null }); t.el.style.transform = t.el.style.zIndex = t.el.style.visibility = t.el.style.opacity = ''; if (t.floor) t.floor.style.opacity = ''; if (t.dark) t.dark.style.opacity = ''; if (t.spot) t.spot.style.opacity = 0; });
    }

    // ---------- hands ----------
    toys.forEach((t, i) => {
      t.round = t.el.dataset.toy === 'ball';
      if (heap && i) {
        t.goal = heap[t.el.dataset.toy];
        if (t.goal[3]) { t.spot = document.createElement('span'); t.spot.className = 'toys__spot'; t.spot.style.cssText = 'left:calc(' + t.goal[0] + ' * var(--k));bottom:calc(-0.13 * var(--k))'; root.prepend(t.spot); }
      }
      const play = (strong, side) => {
        if (calm.matches || busy || !come || (t.mode !== 'up' && !(t.round && strong && t.gap < 0.6))) return;
        if (t.round) { t.mode = 'drop'; t.vy = strong ? 9 : 5; t.va += side * 1.5; } else if (strong && topples.includes(t.el.dataset.toy)) { busy = 'lean'; since = 0; } else push(t, (heap ? -heap.lean : side) * (strong ? 2 : 1.3));   // a tower swings away from the words and the room first
        wake();
      };
      const side = (e) => { const b = t.el.getBoundingClientRect(); return e.clientX > b.left + b.width / 2 ? 1 : -1; };
      t.el.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && Math.abs(t.va) < 0.3) play(false, side(e)); });
      t.el.addEventListener('click', (e) => play(true, side(e)));
    });

    // ---------- on the page ----------
    // How far above its place a block may appear: above the section, or, with words or the button over it, just under them (it fades in there).
    function room(t, base, top) {
      const mid = root.getBoundingClientRect().left + t.x0 * k, half = (t.w / 2 + 0.35) * k, own = base - (t.y0 + t.h / 2) * k;
      const over = Array.from(section.querySelectorAll('h2 > *, h2 + p, .kids__go')).map((e) => { const g = document.createRange(); g.selectNodeContents(e); return !e.offsetParent ? null : (e.matches('button') ? e : g).getBoundingClientRect(); })
        .filter((b) => b && b.width && b.left < mid + half && b.right > mid - half && b.bottom < own + 8).map((b) => b.bottom);
      const free = Math.min(9, over.length ? (own - Math.max(...over)) / k - 0.35 : 9), all = top - t.y0 + t.h;
      return free < all ? { gap: Math.max(0.3, free), seen: 0 } : { gap: Math.max(1, all), seen: 1 };
    }
    function begin() {                               // one after another
      if (come) return;
      come = true;
      k = low.cut.offsetWidth / low.w;
      const base = root.getBoundingClientRect().bottom, top = (base - section.getBoundingClientRect().top) / k;
      let down = 0;                                  // when the last one lands
      toys.forEach((t, i) => {
        t.mode = 'wait';
        t.el.style.visibility = 'hidden';
        // a low start is a short way: planned from the landing, so that no block arrives before the one it stands on
        const from = room(t, base, top), way = (Math.sqrt(4 + 104 * from.gap) - 2) / 52, at = Math.max(0.05 + i * 0.13, down + 0.13 - way);
        down = at + way;
        later.push({ at: at, go: () => { t.mode = 'drop'; Object.assign(t, from); t.vy = -2; t.a = (i % 2 ? 1 : -1) * 0.1; t.el.style.visibility = ''; } });
      });
      root.classList.remove('is-waiting');
      wake();
    }
    if (!calm.matches) root.classList.add('is-waiting'); else come = true;
    new IntersectionObserver((list) => {
      const e = list[list.length - 1];
      seen = e.isIntersecting;
      if (!seen || come || calm.matches) return;
      const picture = low.el.querySelector('img');
      (picture.complete ? Promise.resolve() : new Promise((ok) => { picture.addEventListener('load', ok, { once: true }); picture.addEventListener('error', ok, { once: true }); })).then(begin);
    }, { rootMargin: '0px 0px 35% 0px' }).observe(floors[0]);   // the shadow on the floor: it never moves, and a tower is higher than it
    calm.addEventListener('change', () => { come = true; root.classList.remove('is-waiting'); rest(); });
    root.toys = { toys: toys, by: by, step: step, draw: draw, begin: begin, again: () => { come = false; begin(); }, state: () => ({ busy: busy, moving: frame !== 0, come: come }) };   // for the checks only
  });
})();
