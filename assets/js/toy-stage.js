// The stage at the top of a service page with a toy model (Phase 2, P2-A10): from the still picture to the live model, size, light hand, run-on, rest.
// Classic script, after toy-look.js; asked for by toy.js. What the model of one page does stands in that page's own script:
//   DenteToy.pages.crowns = async (kit) => ({ tap(), step(dt) -> true while something moves, state() -> which label, set(n) for checks })
// kit: { THREE, turn: group that turns with the hand, flash(): the lines round the model, on(bool): the stars, calm(), step: size of the mesh }
(function () {
  'use strict';
  const toy = window.DenteToy, T = window.THREE, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const START = -0.35;                                 // as in the still picture (for-claude/scripts/p2-a10-still.playwright.js)
  toy.live = async function (root, taps) {
    const view = root.querySelector('[data-view]'), press = root.querySelector('[data-press]'), calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    const still = window.location.search === '?still', small = window.matchMedia('(max-width: 767.98px)').matches;
    const canvas = document.createElement('canvas');
    canvas.className = 'toy__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const pen = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'low-power', preserveDrawingBuffer: still });
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(24.5, 4 / 3, 10, 200), whole = new T.Group(), turn = new T.Group(), stand = toy.stand();
    camera.position.set(0, 9, 56);
    camera.lookAt(0, 4.9, 0);
    const inner = new T.Group(), BASE = -3.9;          // it leans round the middle of the stand
    stand.position.y = -3.3;
    inner.add(stand, turn);
    inner.position.y = -BASE;
    whole.position.y = BASE;
    whole.add(inner);
    scene.add(whole);

    const flash = () => { if (calm.matches) return; root.classList.remove('is-flash'); void root.offsetWidth; root.classList.add('is-flash'); };
    const kit = { THREE: T, turn: turn, flash: flash, on: (v) => root.classList.toggle('is-on', v), calm: () => calm.matches || still, step: small ? 0.3 : 0.25, say: say };
    const page = await toy.pages[root.dataset.toy](kit);

    // ---------- what moves ----------
    const now = { yaw: START, tip: 0, side: 0 }, aim = { yaw: START, tip: 0, side: 0 };
    let held = false, touched = false, slow = 0, clock = 0, last = 0, frame = 0, seen = false, sharp = 0, sum = 0, count = 0;
    function step(dt) {
      const quiet = calm.matches || still, idle = !touched && !quiet;
      let busy = held || idle;
      if (idle) { clock += dt; aim.yaw = START + 0.3 * Math.sin(clock * 0.8); }
      if (!held && slow) {                             // let go: it rolls on and comes to rest
        aim.yaw += slow * dt;
        slow *= Math.exp(-2.8 * dt);
        if (Math.abs(slow) < 0.02) slow = 0;
        busy = true;
      }
      Object.keys(now).forEach((k) => {
        const d = aim[k] - now[k];
        if (quiet || Math.abs(d) < 0.0005) now[k] = aim[k]; else { now[k] += d * (1 - Math.exp(-(k === 'yaw' ? 14 : 7) * dt)); busy = true; }
      });
      if (page.step(dt)) busy = true;
      return busy;
    }
    const spot = new T.Vector3();
    function place() {
      whole.rotation.set(now.tip, 0, now.side);
      turn.rotation.y = now.yaw;
      whole.updateMatrixWorld();
      const wide = Math.hypot(Math.cos(now.yaw), 0.74 * Math.sin(now.yaw));   // the tooth is less deep than wide: the gleam keeps its distance from the edge
      turn.children.forEach((o) => { if (o.look) { o.look.wide.value = wide; o.look.lift.value = o.getWorldPosition(spot).y; } });
    }
    function size() {
      const w = view.clientWidth, h = view.clientHeight;
      if (!w || !h) return;
      pen.setPixelRatio(Math.min(window.devicePixelRatio || 1, sharp || 2));
      pen.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      draw();                                          // at once: a canvas that changes its size is empty
      wake();
    }
    function draw() { place(); pen.render(scene, camera); }
    function loop(t) {
      frame = 0;
      if (!seen || document.hidden) return;
      const gap = t - last, busy = step(clamp(gap / 1000, 0.001, 0.034));
      last = t;
      draw();
      // a slow device gets fewer points per picture, never a slower page
      if (gap > 4 && gap < 200) { sum += gap; count += 1; }
      if (count === 30) {
        const ratio = pen.getPixelRatio();
        if (sum / count > 24 && ratio > 1) { sharp = Math.max(1, ratio * 0.75); size(); }
        sum = 0; count = 0;
      }
      if (busy && !frame) frame = window.requestAnimationFrame(loop);
    }
    function wake() {
      if (frame || !seen || document.hidden) return;
      last = window.performance.now() - 16;
      frame = window.requestAnimationFrame(loop);
    }

    // ---------- hands ----------
    const says = root.dataset.says.split('|'), word = root.querySelector('[data-say]');
    function say() { const text = says[page.state()]; if (word.textContent !== text) word.textContent = text; }
    function touch() { if (!touched) { touched = true; root.classList.add('is-touched'); } }
    function tap() { touch(); page.tap(); say(); wake(); }
    let x = 0, y = 0, fromX = 0, fromY = 0, when = 0, moved = false;
    press.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      held = true; moved = false; x = fromX = e.clientX; y = fromY = e.clientY; when = e.timeStamp; slow = 0;
      aim.yaw = now.yaw;
      touch();
      try { press.setPointerCapture(e.pointerId); } catch (_) { /* the finger is already gone */ }
      wake();
    });
    press.addEventListener('pointermove', (e) => {
      if (!held) return;
      if (Math.hypot(e.clientX - fromX, e.clientY - fromY) > 8) moved = true;
      if (!moved) return;
      const by = (e.clientX - x) * 4.2 / Math.max(320, view.clientWidth), dt = Math.max(1, e.timeStamp - when) / 1000;
      aim.yaw += by;
      slow = slow * 0.6 + clamp(by / dt, -6, 6) * 0.4;
      if (e.pointerType === 'mouse') aim.tip = clamp(aim.tip + (e.clientY - y) * 0.004, -0.14, 0.24);
      x = e.clientX; y = e.clientY; when = e.timeStamp;
      wake();
    });
    const drop = (e) => {
      if (!held) return;
      held = false;
      if (e.timeStamp - when > 90 || e.type === 'pointercancel' || calm.matches) slow = 0;
      wake();
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => press.addEventListener(n, drop));
    press.addEventListener('click', (e) => { if (e.detail === 0 || !moved) tap(); });   // detail 0: a key
    press.addEventListener('keydown', (e) => {
      const by = { ArrowLeft: -0.35, ArrowRight: 0.35 }[e.key];
      if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      touch();
      slow = 0;
      aim.yaw += by;
      wake();
    });
    // a mouse that comes near: it leans a little towards it
    view.addEventListener('pointermove', (e) => {
      if (held || e.pointerType !== 'mouse' || calm.matches) return;
      const b = view.getBoundingClientRect();
      aim.side = clamp((e.clientX - b.left) / b.width - 0.5, -0.5, 0.5) * -0.12;
      aim.tip = clamp((e.clientY - b.top) / b.height - 0.5, -0.5, 0.5) * 0.2;
      wake();
    });
    view.addEventListener('pointerleave', () => { if (!held) { aim.side = 0; aim.tip = 0; wake(); } });

    // ---------- on the page ----------
    view.insertBefore(canvas, press);
    new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; root.classList.toggle('is-away', !seen); wake(); }).observe(view);
    new ResizeObserver(size).observe(view);
    document.addEventListener('visibilitychange', wake);
    calm.addEventListener('change', wake);
    canvas.addEventListener('webglcontextlost', () => root.classList.remove('is-live'));
    canvas.addEventListener('webglcontextrestored', () => { root.classList.add('is-live'); draw(); wake(); });
    size();
    root.classList.add('is-live');
    for (let i = 0; i < taps(); i += 1) tap();         // pressed while it was on its way
    // for the pictures and checks in for-claude/scripts only
    root.toy = { now: now, aim: aim, page: page, turn: turn, whole: whole, scene: scene, pen: pen, camera: camera, draw: draw, tap: tap, wake: wake, isDrawing: () => frame !== 0 };
    wake();
  };
  toy.pages = toy.pages || {};
}());
