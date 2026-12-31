// Home page (Phase 2, P2-A2b and P2-A5). What moves here:
//   1 the clock: pictures are drawn only for what is on the screen, never in a hidden tab, never with reduced motion
//   2 the water at the lower edge of the hero
//   3 the hero buttons and the button to the dentists
//   4 the edge of the clinic photo
// The page scrolls like any other: no section stays in place or is covered (Pao, 2026-12-29).
// Without this script, with reduced motion and in print the page is the same, finished and still: home.css and the still water of tide.html.
document.addEventListener('DOMContentLoaded', function () {      // after main.js, which may take ended promotions out first
  'use strict';
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)'), wide = window.matchMedia('(min-width: 1024px)');
  const $ = (s, r) => (r || document).querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  if (!('IntersectionObserver' in window) || !('ResizeObserver' in window)) return;

  // ---------- 1 the clock ----------
  // A job draws while its element is on the screen: draw(time) at `rate` pictures a second.
  const jobs = [];
  let frame = 0, last = 0;
  function tick(now) {
    frame = 0;
    if (document.hidden || calm.matches) return;
    let any = false;
    jobs.forEach((j) => {
      if (!j.on) return;
      any = true;
      const dt = (now - j.last) / 1000;
      if (dt < 0.9 / j.rate) return;
      j.last = now;
      j.time += Math.min(0.06, dt);
      j.draw(j.time);
    });
    last = now;
    if (any) frame = window.requestAnimationFrame(tick);
  }
  function wake() {
    if (frame || document.hidden || calm.matches || !jobs.some((j) => j.on)) return;
    const now = window.performance.now();
    if (now - last > 200) jobs.forEach((j) => { j.last = now - 1000 / j.rate; });
    frame = window.requestAnimationFrame(tick);
  }
  function job(el, rate, start, draw) {
    const j = { on: false, last: 0, time: start, rate: rate, draw: draw };
    jobs.push(j);
    new IntersectionObserver((e) => { j.on = e[e.length - 1].isIntersecting; wake(); }).observe(el);
    return j;
  }
  document.addEventListener('visibilitychange', wake);
  calm.addEventListener('change', wake);

  // ---------- 2 the water at the lower edge of the hero ----------
  // tide:start   (for-claude/scripts/make-tide.mjs reads this part and writes the still water from it)
  // Three sheets, back to front: [phase, speed and direction, height above the front one, depth of the waves]. Heights in pixels.
  const SHEETS = [[2.1, 0.8, 15, 1.2], [4.2, -0.62, 8, 1.08], [0, 1, 0, 1]], REST = 16, DEEP = 9, STILL = 3;
  const length = (w) => clamp(w * 0.62, 520, 1150);        // of a wave
  const turn = 2 * Math.PI / 30;                           // one wave in 30 s: 20 % slower than the sun of the dentists page
  // height of the water of sheet s at x, between -1.22 and 1.22; k: 2π / length
  const ripple = (s, x, k, t) => 0.72 * Math.sin(k * x - turn * t * s[1] + s[0]) + 0.34 * Math.sin(k * 1.9 * x + turn * 1.4 * t * s[1] + s[0] * 2) + 0.16 * Math.sin(k * 3.3 * x - turn * 2.1 * t + s[0]);
  // tide:end
  (function () {
    const tide = $('.tide'), canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
    if (!tide || !pen) return;
    canvas.className = 'tide__water';
    tide.append(canvas);
    const colours = ['back', 'middle', 'front'].map((n) => { const c = window.getComputedStyle($('.tide__' + n, tide)); return [c.fill, Number(c.fillOpacity)]; });
    let W = 0, H = 0, ratio = 1;
    const water = job(canvas, 30, STILL, (t) => {
      const k = 2 * Math.PI / length(W);
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, W, H);
      SHEETS.forEach((s, i) => {
        pen.beginPath();
        pen.moveTo(-4, H + 2);
        for (let x = -4; x <= W + 8; x += 8) pen.lineTo(x, H - 2 - REST - s[2] - DEEP * s[3] * ripple(s, x, k, t));
        pen.lineTo(W + 8, H + 2);
        pen.closePath();
        pen.globalAlpha = colours[i][1];
        pen.fillStyle = colours[i][0];
        pen.fill();
      });
      canvas.classList.add('is-on');                       // from now on instead of the still water
    });
    new ResizeObserver(() => {
      const w = canvas.offsetWidth, h = canvas.offsetHeight, r = Math.min(window.devicePixelRatio || 1, w < 768 ? 2 : 1.5);
      if (w === W && h === H && r === ratio) return;
      W = w; H = h; ratio = r;
      canvas.width = Math.round(W * r); canvas.height = Math.round(H * r);
      if (canvas.classList.contains('is-on')) water.draw(water.time);      // a new size empties the canvas
    }).observe(canvas);
    calm.addEventListener('change', () => { if (calm.matches) canvas.classList.remove('is-on'); });
  })();

  // ---------- 3 the hero buttons and the button to the dentists ----------
  // A finger plays them on the press and lets them run on for a moment; the link goes where it goes, at once.
  function press(el) {
    let timer = 0;
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      window.clearTimeout(timer);
      el.classList.add('is-on');
      timer = window.setTimeout(() => el.classList.remove('is-on'), 1500);
    });
  }
  (function () {
    const go = $('.btn-go'), peek = $('.peek');
    if (go) press(go);
    if (!peek) return;
    press(peek);
    // [x, y, where it hides: dx, dy, turn]: from the left end over the top to the right end; the middle one first
    const PLACES = [[1, 97, 16, -16, -24], [5, 12, 16, 12, -18], [26, -12, 4, 24, -9], [50, -20, 0, 28, 4], [74, -12, -4, 24, 10], [95, 12, -16, 12, 18], [99, 97, -16, -16, 24]];
    document.querySelectorAll('.service-list .service-item__icon').forEach((drawing, i) => {
      const at = PLACES[i];
      if (!at) return;
      const one = document.createElement('span'), copy = drawing.cloneNode(true);
      one.className = 'peek__one';
      one.setAttribute('aria-hidden', 'true');
      copy.removeAttribute('class');
      copy.classList.add('drawing');
      ['--x:' + at[0] + '%', '--y:' + at[1] + '%', '--dx:' + at[2] + 'px', '--dy:' + at[3] + 'px', '--turn:' + at[4] + 'deg', '--i:' + Math.abs(i - 3), '--tint:var(--color-service-tint-' + (i + 1) + ')'].forEach((v) => { const p = v.split(':'); one.style.setProperty(p[0], p[1]); });
      one.append(copy);
      peek.append(one);
    });
  })();

  (function () {
    const run = $('.inside .btn-run');
    if (!run) return;
    press(run);
    // no mouse to hover with: the stripes run once by themselves when the button comes on the screen
    if (!window.matchMedia('(hover: none)').matches) return;
    const seen = new IntersectionObserver((list) => {
      if (!list[list.length - 1].isIntersecting) return;
      seen.disconnect();
      if (calm.matches) return;
      window.setTimeout(() => { run.classList.add('is-on'); window.setTimeout(() => run.classList.remove('is-on'), 1500); }, 700);
    }, { threshold: 1 });
    seen.observe(run);
  })();

  // ---------- the promotions: shapes and water rest while nobody sees them ----------
  (function () {
    const promos = $('.promotions');
    if (promos) new IntersectionObserver((e) => promos.classList.toggle('is-away', !e[e.length - 1].isIntersecting)).observe(promos);
  })();

  // ---------- 4 the edge of the clinic photo ----------
  // Long slow swells run along it, down the side and round the bottom; the orange paper behind has its own rhythm. Below 1024px only the
  // lower edge shows, so only that moves.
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

  (function () {
    const photo = $('.inside__photo'), back = $('.inside__back');
    if (!photo || !back) return;
    const draw = (t) => { const s = shapes(wide.matches, t); photo.style.clipPath = s[0]; back.style.clipPath = s[1]; };
    const still = () => { photo.style.clipPath = ''; back.style.clipPath = ''; };
    const j = job(photo, 30, START, draw);
    wide.addEventListener('change', () => { if (calm.matches) still(); else draw(j.time); });
    calm.addEventListener('change', () => { if (calm.matches) still(); });
  })();
});
