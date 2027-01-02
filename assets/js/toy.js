// A service page with a toy model at the top (Phase 2, P2-A10; first page: /services/crowns/). Classic script, small: it asks for the library, the shared
// parts and the page's own script once the page has loaded and the picture is near the screen; with reduced motion or data saving only when somebody presses
// the picture. Until then, and without WebGL, the still picture stands there. Works from file:// too. A new page: one line in PAGES, and see CLAUDE.md.
(function () {
  'use strict';
  const here = document.currentScript && document.currentScript.src, root = document.querySelector('[data-toy]');
  if (!root || !here || !window.IntersectionObserver || !window.Promise) return;
  const PAGES = { crowns: 'crowns.js' };
  const press = root.querySelector('[data-press]'), folder = here.slice(0, here.lastIndexOf('/') + 1), calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const saving = !!(navigator.connection && navigator.connection.saveData);
  let state = 'still', taps = 0;
  function script(src) {
    return new Promise((done, fail) => {
      const s = document.createElement('script');
      s.src = folder + src;
      s.async = false;                                 // fetched together, run in this order: each needs the ones before it
      s.onload = done;
      s.onerror = fail;
      document.head.appendChild(s);
    });
  }
  function start() {
    if (state !== 'still') return;
    state = 'loading';
    Promise.all(['../vendor/three.min.js', 'toy-shapes.js', 'toy-look.js', 'toy-stage.js', PAGES[root.dataset.toy]].map(script))
      .then(() => window.DenteToy.live(root, () => taps)).then(() => { state = 'live'; }).catch((e) => {
        window.console.warn('toy model:', e);
        state = 'failed';                              // the picture stays; the button and its label, which could do nothing, go
        root.classList.add('is-failed');
      });
  }
  press.addEventListener('click', () => { if (state === 'live') return; taps += 1; start(); });
  if (calm.matches || saving) return;
  const near = new IntersectionObserver((list) => {
    if (!list[list.length - 1].isIntersecting) return;
    near.disconnect();
    if (window.requestIdleCallback) window.requestIdleCallback(start, { timeout: 1500 }); else window.setTimeout(start, 200);
  }, { rootMargin: '200px 0px' });
  if (document.readyState === 'complete') near.observe(root); else window.addEventListener('load', () => near.observe(root));
}());
