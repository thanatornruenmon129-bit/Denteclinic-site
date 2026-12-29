// An article with a game (Phase 2, P2-A4): the start button. Classic script, asked for by those pages only. Until the button is pressed there
// is a picture and nothing else is fetched; then the library and the files of this one game, with a word that it is on its way, or that it did
// not come and can be tried again. Without WebGL the picture stays, with one line that says what the game shows. Works from file:// too.
(function () {
  'use strict';
  const here = document.currentScript && document.currentScript.src, root = document.querySelector('[data-game]');
  if (!root || !here || !window.Promise || !window.IntersectionObserver || !window.ResizeObserver || !window.AbortController) return;
  const folder = here.slice(0, here.lastIndexOf('/') + 1), kind = root.dataset.game;
  const box = root.querySelector('[data-frame]'), panel = box.querySelector('[data-panel="start"]'), button = box.querySelector('[data-start]'), says = box.querySelector('[data-state]');
  let game = null, loaded = false, state = 'still';  // still > loading > live, back to still; or off for good

  const script = (src) => new Promise((done, fail) => {
    const s = document.createElement('script');
    s.src = folder + src;
    s.async = false;                                 // fetched together, run in this order: each needs the ones before it
    s.onload = done;
    s.onerror = () => { s.remove(); fail(new Error('not loaded: ' + src)); };
    document.head.appendChild(s);
  });
  const play = () => new Promise((done, fail) => {   // how the signs and the panels look
    if (document.querySelector('[data-play]')) { done(); return; }
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = folder + '../css/game-play.css';
    l.dataset.play = '';
    l.onload = done;
    l.onerror = () => { l.remove(); fail(new Error('not loaded: game-play.css')); };
    document.head.appendChild(l);
  });
  const FILES = {
    brushing: () => ['../vendor/three.min.js', 'toon.js', 'teeth.js', 'teeth-fit.js', 'game-kit.js', 'game-world.js', 'game-brush.js', 'game-mouth.js', 'game-brushing.js'].map(script),
    whitening: () => ['../vendor/three.min.js', 'toon.js', 'teeth.js', 'teeth-fit.js', 'game-kit.js', 'game-world.js', 'game-mouth.js', 'game-whitening.js'].map(script),
    toothpaste: () => ['../vendor/three.min.js', 'toon.js', 'kids-model.js', 'game-kit.js', 'game-world.js', 'game-brush.js', 'game-children.js', 'game-toothpaste.js'].map(script),
  };
  function show(name) {
    state = name;
    box.classList.toggle('is-loading', name === 'loading');
    root.classList.toggle('is-playing', name === 'live');
    root.classList.toggle('is-off', name === 'off');
    button.setAttribute('aria-disabled', String(name === 'loading'));
  }
  const font = () => (document.fonts && document.fonts.load ? Promise.all(['ก', 'a'].map((c) => document.fonts.load('600 20px Kanit', c))).catch(() => {}) : null);   // for the words drawn on the picture
  // The picture is drawn once behind the still picture before the player sees it.
  function open() {
    if (state !== 'loading') return;
    loaded = true;
    const probe = document.createElement('canvas');
    if (!probe.getContext('webgl2')) { show('off'); return; }
    game = window.DenteGames[kind](root, JSON.parse(root.dataset.words));
    show('live');
    says.textContent = '';
    game.start();
  }
  function start() {
    if (state !== 'still') return;
    show('loading');
    says.textContent = says.dataset.loading;
    Promise.all(loaded ? [] : FILES[kind]().concat(play())).then(font).then(() => new Promise((go) => { window.setTimeout(go, 30); })).then(open).catch((e) => {
      window.console.warn('game:', e);
      if (loaded) { leave(); show('off'); return; }  // everything came, but it does not run here: trying again would not help
      show('still');
      says.textContent = says.dataset.failed;
      button.textContent = button.dataset.retry;
    });
  }
  function leave() {
    if (game) game.close();
    game = null;
    show('still');
    box.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p !== panel; });
    button.textContent = button.dataset.label;
  }
  button.dataset.label = button.textContent;
  button.addEventListener('click', start);
  box.querySelectorAll('[data-leave]').forEach((b) => b.addEventListener('click', () => { leave(); button.focus({ preventScroll: true }); }));
  window.addEventListener('pagehide', () => { if (state === 'live') leave(); });
  box.addEventListener('game:lost', () => { if (state === 'live') leave(); });
  root.classList.add('is-ready');
})();
