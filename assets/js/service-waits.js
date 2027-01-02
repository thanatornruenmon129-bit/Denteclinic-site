// What lies below the first view of a service page with a model at the top (Phase 2, P2-A10; the waiting itself since P2-A9). Classic script, joined to the
// page's own first script by the build. The first view comes first: the parts below wait with their layout until the page has loaded, and with their pictures
// until the visitor moves, or a few seconds more, so that the picture and the files of the model do not stand in line behind them. The element that waits:
// class="paper-body" data-waits (service-paper.css). Without this script nothing waits.
(function () {
  'use strict';
  const body = document.querySelector('[data-waits]');
  if (!body) return;
  const SIGNS = ['scroll', 'pointerdown', 'keydown', 'beforeprint'], MORE = 4000;
  const pictures = () => { SIGNS.forEach((s) => window.removeEventListener(s, pictures)); body.removeAttribute('data-waits'); };
  const layout = () => {
    if (!body.hasAttribute('data-waits')) return;
    if (body.getBoundingClientRect().top < window.innerHeight) { pictures(); return; }   // a tall screen shows them already
    body.setAttribute('data-waits', 'pictures');
    window.setTimeout(pictures, MORE);
  };
  SIGNS.forEach((s) => window.addEventListener(s, pictures, { passive: true }));
  // the model asks for its files at the first quiet moment after loading; this takes the next one
  const quiet = () => (window.requestIdleCallback ? window.requestIdleCallback(layout, { timeout: 2000 }) : window.setTimeout(layout, 400));
  const soon = () => window.requestAnimationFrame(() => window.requestAnimationFrame(quiet));
  if (document.readyState === 'complete') soon(); else window.addEventListener('load', soon);
}());
