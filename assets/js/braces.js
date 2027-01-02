// Page "จัดฟัน" (Phase 2, P2-A1): turns the picture of the model into the model itself. Classic script, asked for by /services/braces/ only.
// The heavy part (three.js and teeth*.js) is asked for after the page has loaded and when the picture is near the screen; with reduced
// motion or data saving only when somebody uses the slider, a view button or the picture. Works from file:// too.
// Turning: mouse in all directions, finger sideways only (up and down scrolls the page), arrow keys. It draws only while something
// moves, the model is on the screen and the tab is in front.
(function () {
  'use strict';
  const here = document.currentScript && document.currentScript.src;
  const root = document.querySelector('[data-braces]');
  if (!root || !here || !window.IntersectionObserver || !window.Promise) return;
  const view = root.querySelector('[data-view]'), picture = view.querySelector('img'), range = root.querySelector('input[type="range"]');
  const looks = Array.prototype.slice.call(root.querySelectorAll('[data-look]'));
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)'), saving = !!(navigator.connection && navigator.connection.saveData);
  const folder = here.slice(0, here.lastIndexOf('/') + 1);
  const colours = Array.prototype.slice.call(root.querySelectorAll('[data-colour]'));   // P2-A10: none while "elastics" in services.json is false
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), RAD = Math.PI / 180;

  // The first position is the one of the still picture (for-claude/scripts/p2-a1-still.playwright.js draws it with ?still).
  const START = { yaw: -26, pitch: 10, open: 5.5 };
  const LOOKS = {
    free: { pitch: START.pitch, open: START.open, up: 0, down: 0 },
    bite: { pitch: 4, open: 0, up: 0, down: 0 },
    upper: { pitch: -58, open: 0, up: 0, down: 1 },
    lower: { pitch: 56, open: 0, up: 1, down: 0 },
  };

  // The colours of the elastics, two for each choice: every second tooth has the second one. 0 = orange and yellow in turn, the colours of teeth-scene.js.
  const ELASTICS = [null, ['#F2701F', '#F2701F'], ['#FFC83D', '#FFC83D'], ['#0E9C8C', '#0E9C8C'], ['#F4578F', '#F4578F']];

  function setFill() { root.style.setProperty('--at', range.value + '%'); }
  setFill();

  let state = 'still', model = null;                 // still > loading > live | failed
  const wants = { look: 'free', colour: 0 };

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
    if (state !== 'still') return;
    state = 'loading';
    root.classList.add('is-loading');
    Promise.all(['../vendor/three.min.js', 'teeth.js', 'teeth-fit.js', 'teeth-scene.js'].map(script)).then(live).catch((e) => {
      window.console.warn('braces model:', e);
      state = 'failed';                              // the picture stays; the controls, which could do nothing, go
      root.classList.remove('is-loading');
      root.classList.add('is-failed');
    });
  }

  async function live() {
    const THREE = window.THREE, small = window.matchMedia('(max-width: 767.98px)').matches;
    const canvas = document.createElement('canvas');
    canvas.className = 'braces__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const pen = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'low-power', preserveDrawingBuffer: window.location.search === '?still' });
    pen.shadowMap.enabled = true;
    pen.shadowMap.type = THREE.PCFShadowMap;
    pen.toneMapping = THREE.NeutralToneMapping;
    const m = await window.DenteTeethScene.build(THREE, pen, { fine: !small, shadow: small ? 1024 : 2048 });
    const camera = new THREE.PerspectiveCamera(22, 1.25, 20, 700);
    camera.position.set(0, 3, 208);
    camera.lookAt(0, -1, 0);

    // ---------- what moves ----------
    const now = { yaw: START.yaw, pitch: START.pitch, open: START.open, t: range.value / 100, up: 0, down: 0 };
    const speed = { yaw: 0, pitch: 0, open: 0, t: 0, up: 0, down: 0 }, aim = { yaw: START.yaw, pitch: START.pitch };
    let held = false, touched = false, slow = 0, clock = 0, last = 0, frame = 0, seen = false, sharp = 0, sum = 0, count = 0;

    // A spring without swinging back: weight is how lazily the model follows (seconds).
    function follow(key, to, weight, dt) {
      const w = 2 / weight, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = now[key] - to, v = (speed[key] + w * d) * dt;
      speed[key] = (speed[key] - w * v) * e;
      now[key] = to + (d + v) * e;
      if (Math.abs(now[key] - to) < 0.0004 && Math.abs(speed[key]) < 0.0004) { now[key] = to; speed[key] = 0; return false; }
      return true;
    }
    const jump = (key, to) => { now[key] = to; speed[key] = 0; };

    function step(dt) {
      const look = LOOKS[wants.look], idle = !touched && !calm.matches;
      let busy = held || idle;
      if (idle) { clock += dt; aim.yaw = START.yaw + 30 * Math.sin(clock * 0.42); }
      if (!held && slow) {                           // let go: it rolls on and comes to rest
        aim.yaw += slow * dt;
        slow *= Math.exp(-2.6 * dt);
        if (Math.abs(slow) < 0.6) slow = 0;
        busy = true;
      }
      const jaw = look.open + (idle && wants.look === 'free' ? 0.9 * Math.sin(clock * 0.9) : 0);
      const to = { yaw: aim.yaw, pitch: aim.pitch, open: jaw, t: range.value / 100, up: look.up, down: look.down };
      const weight = { yaw: held ? 0.09 : 0.24, pitch: held ? 0.09 : 0.5, open: 0.5, t: 0.22, up: 0.55, down: 0.55 };
      Object.keys(to).forEach((k) => { if (calm.matches) jump(k, to[k]); else if (follow(k, to[k], weight[k], dt)) busy = true; });
      return busy;
    }
    function place() {
      m.set(clamp(now.t, 0, 1), Math.max(0, now.open));
      m.spin.rotation.y = now.yaw * RAD;
      m.tilt.rotation.x = now.pitch * RAD;
      // one jaw alone: the other one slides away, up behind the menu or down behind the paper
      m.hinge.visible = now.up < 0.985;
      m.low.visible = now.down < 0.985;
      m.hinge.position.y = 6 + 95 * now.up * now.up;
      m.low.position.y = -95 * now.down * now.down;
      m.tilt.position.y = 9 * now.up - 9 * now.down;
      m.shade.visible = now.pitch > 2 && m.low.visible;
      m.shade.material.opacity = 0.5 * clamp(now.pitch / 8, 0, 1) * (1 - clamp(now.down * 3, 0, 1));
    }
    function size() {
      const w = view.clientWidth, h = view.clientHeight;
      if (!w || !h) return;
      pen.setPixelRatio(Math.min(window.devicePixelRatio || 1, sharp || 2));
      pen.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      wake();
    }
    function loop(t) {
      frame = 0;
      if (!seen || document.hidden) return;
      const gap = t - last, dt = clamp(gap / 1000, 0.001, 0.05);
      last = t;
      const busy = step(dt);
      place();
      pen.render(m.scene, camera);
      // a slow device gets fewer points per picture, never a slower page
      if (gap > 4 && gap < 200) { sum += gap; count += 1; }
      if (count === 30) {
        const ratio = pen.getPixelRatio();
        if (sum / count > 30 && ratio > 1) { sharp = Math.max(1, ratio * 0.75); size(); }
        sum = 0; count = 0;
      }
      if (busy) frame = window.requestAnimationFrame(loop);
    }
    function wake() {
      if (frame || !seen || document.hidden) return;
      last = window.performance.now() - 16;
      frame = window.requestAnimationFrame(loop);
    }

    // ---------- hands ----------
    function touch() { if (!touched) { touched = true; root.classList.add('is-touched'); } }
    function show(name) {
      wants.look = name;
      looks.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.look === name)));
      aim.pitch = LOOKS[name].pitch;
      if (name !== 'free') aim.yaw = Math.round(now.yaw / 360) * 360 + (name === 'bite' ? -14 : 0);
      slow = 0;
      touch();
      wake();
    }
    function dye(n) {
      (ELASTICS[n] || window.DenteTeethScene.COLOURS.elastic).forEach((c, i) => m.rubber[i].color.set(c));
      wake();
    }
    let x = 0, y = 0, when = 0;
    view.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      held = true; x = e.clientX; y = e.clientY; when = e.timeStamp; slow = 0;
      aim.yaw = now.yaw;
      touch();
      try { view.setPointerCapture(e.pointerId); } catch (_) { /* the finger is already gone */ }
      view.classList.add('is-held');
      wake();
    });
    view.addEventListener('pointermove', (e) => {
      if (!held) return;
      const turn = (e.clientX - x) * 200 / Math.max(320, view.clientWidth), dt = Math.max(1, e.timeStamp - when) / 1000;
      aim.yaw += turn;
      slow = slow * 0.6 + clamp(turn / dt, -420, 420) * 0.4;
      if (e.pointerType === 'mouse') aim.pitch = clamp(aim.pitch + (e.clientY - y) * 0.3, -75, 75);
      x = e.clientX; y = e.clientY; when = e.timeStamp;
      wake();
    });
    const drop = (e) => {
      if (!held) return;
      held = false;
      if (e.timeStamp - when > 90 || e.type === 'pointercancel' || calm.matches) slow = 0;
      view.classList.remove('is-held');
      wake();
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => view.addEventListener(n, drop));
    view.addEventListener('keydown', (e) => {
      const by = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
      if (!by || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      touch();
      slow = 0;
      aim.yaw += by[0];
      aim.pitch = clamp(aim.pitch + by[1], -75, 75);
      wake();
    });
    root.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) touch(); });
    range.addEventListener('input', () => { touch(); wake(); });
    model = { show: show, wake: wake, dye: dye };

    // ---------- on the page ----------
    view.appendChild(canvas);
    view.tabIndex = 0;
    view.setAttribute('role', 'application');
    view.setAttribute('aria-label', 'แบบจำลองฟันใส่เครื่องมือจัดฟัน กดปุ่มลูกศรเพื่อหมุน');
    new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; root.classList.toggle('is-away', !seen); wake(); }).observe(view);
    new ResizeObserver(size).observe(view);
    document.addEventListener('visibilitychange', wake);
    calm.addEventListener('change', wake);
    canvas.addEventListener('webglcontextlost', () => { root.classList.remove('is-live'); });
    canvas.addEventListener('webglcontextrestored', () => { root.classList.add('is-live'); wake(); });
    dye(wants.colour);
    place();
    size();
    if (pen.compileAsync) await pen.compileAsync(m.scene, camera);
    place();
    pen.render(m.scene, camera);
    state = 'live';
    root.classList.remove('is-loading');
    root.classList.add('is-live');
    if (wants.look !== 'free') show(wants.look);
    if (wants.used) touch();
    root.dispatchEvent(new CustomEvent('braces:live'));
    window.setTimeout(() => { picture.style.visibility = 'hidden'; }, calm.matches ? 0 : 500);
    // for the pictures and checks in for-claude/scripts only
    root.braces = { now: now, aim: aim, scene: m, pen: pen, camera: camera, isDrawing: () => frame !== 0, touch: touch, wake: wake, place: place };
    wake();
  }

  // ---------- before the model is there ----------
  range.addEventListener('input', () => { setFill(); wants.used = true; start(); });
  looks.forEach((b) => b.addEventListener('click', () => {
    const next = b.getAttribute('aria-pressed') === 'true' ? 'free' : b.dataset.look;
    wants.used = true;
    if (model) { model.show(next); return; }
    wants.look = next;
    looks.forEach((o) => o.setAttribute('aria-pressed', String(o === b && next !== 'free')));
    start();
  }));
  colours.forEach((b) => b.addEventListener('click', () => {
    wants.colour = Number(b.dataset.colour);
    colours.forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    root.dispatchEvent(new CustomEvent('braces:elastics', { detail: wants.colour }));   // braces-lower.js: the teeth below
    if (model) model.dye(wants.colour); else start();
  }));
  view.addEventListener('click', start);
  if (calm.matches || saving) return;
  const near = new IntersectionObserver((list) => {
    if (!list[list.length - 1].isIntersecting) return;
    near.disconnect();
    if (window.requestIdleCallback) window.requestIdleCallback(start, { timeout: 1500 }); else window.setTimeout(start, 200);
  }, { rootMargin: '200px 0px' });
  if (document.readyState === 'complete') near.observe(view); else window.addEventListener('load', () => near.observe(view));
})();
