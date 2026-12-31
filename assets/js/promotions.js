// The page /promotions/: water and shapes of a band rest while the band is off the screen (promotions.css). A hidden tab rests by itself.
(function () {
  'use strict';
  if (!('IntersectionObserver' in window)) return;
  const watch = new IntersectionObserver((list) => {
    list.forEach((e) => e.target.classList.toggle('is-away', !e.isIntersecting));
  }, { rootMargin: '48px 0px' });
  document.querySelectorAll('.promo-block').forEach((block) => watch.observe(block));
})();
