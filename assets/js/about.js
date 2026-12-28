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
