// The page of the children's dentistry (Phase 2, P2-A8): the girl in the arch. Classic script, asked for by /services/pediatric-dentistry/ only.
// Until the engine is here, and for good with reduced motion, without WebGL or with data saving, she is a picture; a press shows the picture of the
// next pose. The engine (three.js, toon.js, kids-model.js, kids-friend.js) is asked for after the page has loaded; it draws only while she is on
// the screen and the tab in front. The page scrolls normally over her: nothing here holds a touch.
(function () {
  'use strict';
  const here = document.currentScript && document.currentScript.src;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  // the small drawings rest while their section is off the screen
  if (window.IntersectionObserver) {
    const rest = new IntersectionObserver((list) => list.forEach((e) => e.target.classList.toggle('is-away', !e.isIntersecting)), { rootMargin: '80px' });
    document.querySelectorAll('.care-hero, .care-part').forEach((e) => rest.observe(e));
  }
  // the parts below the first view are laid out right after it was painted (pediatric-dentistry.css, .is-whole): 0.2 s earlier on a slow phone
  window.requestAnimationFrame(() => window.requestAnimationFrame(() => document.documentElement.classList.add('is-whole')));
  const kid = document.querySelector('[data-kid]');
  if (!kid || !here) return;
  const picture = kid.querySelector('.kid__still'), button = kid.querySelector('[data-press]'), say = kid.querySelector('[data-say]');
  const stills = (kid.dataset.stills || '').split(' ').filter(Boolean), saving = !!(navigator.connection && navigator.connection.saveData);
  const folder = here.slice(0, here.lastIndexOf('/') + 1), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let state = 'still', friend = null, shown = -1, asked = 0, wake = () => {};

  function nextPicture() {
    shown = (shown + 1) % stills.length;
    picture.removeAttribute('srcset');
    picture.src = stills[shown];                     // the browser keeps the old picture until the new one is here
  }
  button.addEventListener('click', () => {
    say.classList.add('is-off');
    if (friend && !calm.matches) { friend.next(); wake(); return; }
    if (!calm.matches && window.WebGLRenderingContext && (state === 'still' || state === 'loading')) { asked += 1; start(); return; }
    if (stills.length) nextPicture();
  });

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
    Promise.all(['../vendor/three.min.js', 'toon.js', 'kids-model.js', 'kids-friend.js'].map(script)).then(open).catch((e) => {
      window.console.warn('children:', e);
      state = 'failed';                              // the picture stays; a press shows the next one
      friend = null;
      kid.classList.remove('is-live');
      while (asked > 0) { asked -= 1; nextPicture(); }
    });
  }

  async function open() {
    const small = window.matchMedia('(max-width: 767.98px)').matches, canvas = document.createElement('canvas');
    canvas.className = 'kid__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    const girl = window.DenteKidsFriend.create(window.THREE, canvas, { pose: 'wave', detail: small ? 0.66 : 1, shadow: small ? 512 : 1024 });
    let seen = false, frame = 0, last = 0, sharp = 0, sum = 0, count = 0, frames = 0;
    const mouse = { x: 0, y: 0, here: false, until: 0 };

    function size() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return;
      girl.size(w, h, sharp || clamp(window.devicePixelRatio || 1, 1.5, 2));     // thin lines need more points than a plain screen has
      wake();
    }
    function loop(t) {
      frame = 0;
      if (!seen || document.hidden || calm.matches) return;
      const gap = t - last, dt = clamp(gap / 1000, 0.001, 0.05), n = Math.ceil(dt * 90);
      last = t;
      const b = canvas.getBoundingClientRect(), x = mouse.x - b.left, y = mouse.y - b.top;
      const far = Math.hypot(x - b.width / 2, y - b.height / 2) / b.width, on = mouse.until ? t < mouse.until : mouse.here;
      girl.watch(x, y, on ? clamp((1.55 - far) / 0.55, 0, 1) : 0, dt);
      for (let i = 0; i < n; i += 1) girl.step(dt / n);
      girl.draw();
      frames += 1;
      // a slow device gets fewer points per picture, never a slower page
      if (gap > 4 && gap < 1000) { sum += gap; count += 1; }
      if (count === 40) {
        const ratio = girl.paper.getPixelRatio();
        if (sum / count > 25 && ratio > 1) { sharp = Math.max(1, ratio * 0.78); size(); }
        sum = 0; count = 0;
      }
      frame = window.requestAnimationFrame(loop);
    }
    wake = () => {
      if (frame || !seen || document.hidden || calm.matches || state !== 'live') return;
      last = window.performance.now() - 16;
      frame = window.requestAnimationFrame(loop);
    };

    kid.insertBefore(canvas, button);
    size();
    await girl.ready();
    girl.settle('wave', 1);
    girl.draw();
    if (girl.paper.getContext().isContextLost()) throw new Error('no picture');
    state = 'live';
    friend = girl;
    const show = () => { kid.classList.toggle('is-live', !calm.matches); wake(); };
    new IntersectionObserver((list) => { seen = list[list.length - 1].isIntersecting; wake(); }).observe(kid);
    new ResizeObserver(size).observe(kid);
    document.addEventListener('visibilitychange', wake);
    calm.addEventListener('change', show);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); friend = null; state = 'failed'; kid.classList.remove('is-live'); });
    canvas.addEventListener('webglcontextrestored', () => { friend = girl; state = 'live'; show(); });
    // The mouse anywhere near her; a finger: she looks at the place it touched for a moment. Both only listen.
    window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') Object.assign(mouse, { x: e.clientX, y: e.clientY, here: true, until: 0 }); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { mouse.here = false; });
    window.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') Object.assign(mouse, { x: e.clientX, y: e.clientY, until: window.performance.now() + 1300 }); }, { passive: true });
    show();
    while (asked > 0) { asked -= 1; girl.next(); }
    // for the pictures and checks in for-claude/scripts only
    kid.friend = { girl: girl, frames: () => frames, drawing: () => frame !== 0, ratio: () => girl.paper.getPixelRatio() };
    kid.dispatchEvent(new CustomEvent('kid:live'));
  }

  if (saving || calm.matches || !window.WebGLRenderingContext) return;           // then only a press asks for her
  const later = () => (window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 2500 }) : window.setTimeout(start, 400));
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later, { once: true });
})();
