// The lower part of /services/braces/ (Phase 2, P2-A9, P2-A10). Classic script, joined to braces.js by the build: the four teeth on the wire show the
// colour of the elastics that is chosen in the panel under the model. Without this script the teeth are pictures in orange and yellow.
(function () {
  'use strict';
  const list = document.querySelector('[data-elastics]'), stage = document.querySelector('[data-braces]');
  if (!list || !stage) return;
  const teeth = Array.from(list.querySelectorAll('.tooth')).map((box) => Array.from(box.querySelectorAll('.tooth__pic')));
  let chosen = 0;
  // The picture in the new colour comes on top and the old one goes when the new one is ready, so a tooth never blinks.
  stage.addEventListener('braces:elastics', (e) => {
    chosen = e.detail;
    teeth.forEach((pictures) => {
      const next = pictures.find((p) => (chosen ? Number(p.dataset.elastic) === chosen : p.hasAttribute('data-own')));
      next.loading = 'eager';                          // asked for now, also while the teeth are still below the screen
      next.hidden = false;
      next.style.zIndex = '3';
      const now = chosen, done = () => { if (now === chosen) pictures.forEach((p) => { p.hidden = p !== next; p.style.zIndex = ''; }); };
      next.decode().then(done, done);
    });
  });
}());
