// Home page (Phase 2, P2-A2b): the edge of the clinic photo in "ที่เดนเต้มีอะไรบ้าง" is water. Long slow swells run along it, down the side
// and round the bottom; the orange paper behind has its own rhythm. Below 1024px only the lower edge shows, so only that moves.
// Without this script, with reduced motion and in print the still shape of home.css shows: the same shape at the moment START.
// It draws only while the photo is on the screen and the tab is in front.
(function () {
  'use strict';

  const START = 2;                                  // seconds: the moment home.css holds (for-claude/scripts/make-photo-edge.mjs)

  // shape:start   (make-photo-edge.mjs reads this part)
  // Both return the outline as a CSS polygon in % of the box. t: seconds, k: phase of the swells, low: depth of the lower edge.
  const polygon = (p) => 'polygon(' + p.map((v) => (Math.min(1, v[0]) * 100).toFixed(2) + '% ' + (Math.min(1, v[1]) * 100).toFixed(2) + '%').join(',') + ')';
  function sideShape(t, k, low) {
    const w = (y) => 0.52 + 0.40 * Math.pow(y, 0.62) + 0.052 * Math.sin(y * 11.5 - t * 0.95 + k) + 0.024 * Math.sin(y * 21 - t * 1.5 + k * 2) + 0.016 * Math.sin(y * 5 + t * 0.6);
    const b = (x) => low - 0.030 + 0.022 * Math.sin(x * 10 + t + k) + 0.012 * Math.sin(x * 19 + t * 1.6 + k * 2);
    const p = [[0, 0]], Y = 0.70, R = 0.20, X = w(Y), cx = X - R, yb = b(cx), e = 0.001;
    for (let i = 0; i <= 46; i++) { const y = Y * Math.pow(i / 46, 1.6); p.push([w(y), y]); }   // closer together at the top, where it bends most
    // the corner takes over the slope of the side and hands over the slope of the bottom, so the line never breaks
    const side = (w(Y) - w(Y - e)) / e, floor = (b(cx + e) - b(cx)) / e;
    for (let i = 1; i <= 20; i++) {
      const s = i / 20, q = s * Math.PI / 2, dx = R * Math.cos(q), dy = (yb - Y) * Math.sin(q);
      p.push([cx + dx + side * dy * (1 - s) * (1 - s), Y + dy + floor * dx * s * s]);
    }
    for (let i = 1; i <= 30; i++) { const x = cx * (1 - i / 30); p.push([x, b(x)]); }
    return polygon(p);
  }
  function footShape(t, k, low) {
    const p = [[0, 0], [1, 0]];
    for (let i = 48; i >= 0; i--) { const x = i / 48; p.push([x, (0.885 + 0.045 * Math.sin(x * 8 - t + k) + 0.022 * Math.sin(x * 15 - t * 1.55 + k * 2)) * low]); }
    return polygon(p);
  }
  const shapes = (wide, t) => (wide ? [sideShape(t, 0, 0.895), sideShape(t * 0.86 + 0.3, -0.55, 0.925)] : [footShape(t, 0, 1), footShape(t * 0.86 + 0.3, -0.55, 1.01)]);
  // shape:end

  const photo = document.querySelector('.inside__photo'), back = document.querySelector('.inside__back');
  if (!photo || !back || !('IntersectionObserver' in window)) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)'), wide = window.matchMedia('(min-width: 1024px)');
  let seen = false, frame = 0, last = 0, time = START;

  function draw() {
    const s = shapes(wide.matches, time);
    photo.style.clipPath = s[0];
    back.style.clipPath = s[1];
  }
  function loop(now) {
    frame = 0;
    if (!seen || document.hidden || calm.matches) return;
    if (now - last > 30) {                         // about 30 pictures a second are enough for a slow swell
      time += Math.min(0.1, (now - last) / 1000);
      last = now;
      draw();
    }
    frame = window.requestAnimationFrame(loop);
  }
  function wake() {
    if (frame || !seen || document.hidden || calm.matches) return;
    last = window.performance.now();
    frame = window.requestAnimationFrame(loop);
  }
  function still() { photo.style.clipPath = ''; back.style.clipPath = ''; }

  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; wake(); }).observe(photo);
  document.addEventListener('visibilitychange', wake);
  wide.addEventListener('change', () => { if (calm.matches) still(); else draw(); });
  calm.addEventListener('change', () => { if (calm.matches) still(); else wake(); });
})();
