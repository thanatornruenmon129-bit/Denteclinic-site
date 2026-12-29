// Home page (Phase 2, P2-A2b and P2-A5). Everything that moves on this page, one part after the other:
//   1 the clock: pictures are drawn only for what is on the screen, never in a hidden tab, never with reduced motion
//   2 the stages: which parts stand still while the page scrolls on, and when the page must behave like any other page
//   3 the water that washes over the hero
//   4 the edge of the clinic photo
// Without this script, with reduced motion and in print the page is the same, finished and still: home.css and the still water of tide.html.
// Colours: the water takes them from the styles.
(function () {
  'use strict';
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)'), wide = window.matchMedia('(min-width: 1024px)');
  const $ = (s, r) => (r || document).querySelector(s), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
  if (!('IntersectionObserver' in window) || !('ResizeObserver' in window)) return;

  // ---------- 1 the clock ----------
  // A job draws while its element is on the screen: draw(time, dt) at `rate` pictures a second; it returns true when it needs every picture.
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
      if (!j.busy && dt < 0.9 / j.rate) return;
      j.last = now;
      j.time += Math.min(0.06, dt);
      j.busy = j.draw(j.time, Math.min(0.06, dt)) === true;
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
    const j = { on: false, busy: false, last: 0, time: start, rate: rate, draw: draw };
    jobs.push(j);
    new IntersectionObserver((e) => { j.on = e[e.length - 1].isIntersecting; wake(); }).observe(el);
    return j;
  }
  document.addEventListener('visibilitychange', wake);
  calm.addEventListener('change', wake);

  // ---------- 2 the stages ----------
  // A stage holds a section in place (position: sticky) while the page scrolls. Its class is-live is on only near its way; without the class the
  // page has exactly the same places and heights, so switching at either end of the way (at() <= 0 or >= 1) cannot be seen.
  // Before the keyboard, a link or find in page looks for something, the stages let go (plain): the browser then finds everything where it
  // will really stand. The next wheel, finger or arrow key takes them up again.
  const head = $('.site-header'), bar = $('.action-bar'), stages = [];
  let plain = false;
  const size = { head: 0, bar: 0, large: 0 };      // height of the header, of the bar on phones, of the screen without its address bar
  function settle(now) {
    stages.forEach((s) => {
      const at = s.at(), want = !plain && !calm.matches && at > -s.near && at < 1 + s.near;
      if (want !== s.live && (now || at <= 0 || at >= 1)) { s.live = want; s.el.classList.toggle('is-live', want); s.show(); }
    });
  }
  function letGo(now) { plain = true; settle(now); }
  function takeUp() { if (plain) { plain = false; settle(); } }
  const reads = { Tab: 1, F3: 1 }, scrolls = { ArrowDown: 1, ArrowUp: 1, PageDown: 1, PageUp: 1, Home: 1, End: 1, ' ': 1 };
  document.addEventListener('keydown', (e) => {
    if (reads[e.key] || ((e.ctrlKey || e.metaKey) && 'fFgG'.includes(e.key))) letGo();
    else if (scrolls[e.key]) takeUp();
  }, true);
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href]'); if (a && a.hash && a.pathname === window.location.pathname) letGo(true); }, true);
  window.addEventListener('blur', () => letGo());
  window.addEventListener('popstate', () => letGo(true));
  ['wheel', 'touchmove', 'pointerdown', 'focus'].forEach((n) => window.addEventListener(n, takeUp, { passive: true }));
  // Something inside a stage got the focus while the stage was on its way: go to the end of the way where it can be seen.
  document.addEventListener('focusin', (e) => {
    stages.forEach((s) => {
      const to = s.focus(e.target);
      if (to === null) return;
      letGo(true);
      window.scrollTo({ top: to, behavior: 'instant' });
      e.target.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    });
  });
  let asked = false;
  window.addEventListener('scroll', () => {
    if (asked) return;
    asked = true;
    window.requestAnimationFrame(() => { asked = false; settle(); stages.forEach((s) => s.show()); wake(); });
  }, { passive: true });
  const ruler = document.createElement('div');
  ruler.className = 'ruler';
  document.body.append(ruler);
  function measure() {
    size.head = head.offsetHeight; size.bar = bar ? bar.offsetHeight : 0; size.large = ruler.offsetHeight;
    document.documentElement.style.setProperty('--head', size.head + 'px');
    document.documentElement.style.setProperty('--bar', size.bar + 'px');
    stages.forEach((s) => s.measure());
    settle();
    stages.forEach((s) => s.show());
    wake();
  }
  const watch = new ResizeObserver(measure);

  // ---------- 3 the water ----------
  // tide:start   (for-claude/scripts/make-tide.mjs reads this part and writes the still water from it)
  // Three sheets, back to front: [phase, speed and direction, height above the front one, depth of the waves]. Heights in pixels.
  const SHEETS = [[2.1, 0.8, 15, 1.2], [4.2, -0.62, 8, 1.08], [0, 1, 0, 1]], REST = 16, DEEP = 9, STILL = 3;
  const length = (w) => clamp(w * 0.62, 520, 1150);        // of a wave
  const turn = 2 * Math.PI / 30;                           // one wave in 30 s: 20 % slower than the sun of the dentists page
  // height of the water of sheet s at x, between -1.22 and 1.22; k: 2π / length, run: how far the scrolling has pushed it on
  const ripple = (s, x, k, t, run) => 0.72 * Math.sin(k * x - turn * t * s[1] + s[0] - run) + 0.34 * Math.sin(k * 1.9 * x + turn * 1.4 * t * s[1] + s[0] * 2 - run * 1.3) + 0.16 * Math.sin(k * 3.3 * x - turn * 2.1 * t + s[0] - run * 1.7);
  // tide:end
  (function () {
    const sea = $('.sea'), hero = $('.hero', sea), tide = $('.tide', sea), front = $('.sea__front', sea);
    if (!tide) return;
    // the last promotion ended after the build (main.js took the section out): the paper that follows moves up behind the water
    if (!$('section', front) && sea.nextElementSibling) front.append(sea.nextElementSibling);
    const canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
    if (!pen) return;
    canvas.className = 'tide__water';
    tide.append(canvas);
    const colours = ['back', 'middle', 'front'].map((n) => { const c = window.getComputedStyle($('.tide__' + n, tide)); return [c.fill, Number(c.fillOpacity)]; });
    const lead = $('.promotions > .container', front);
    let W = 0, H = 0, ratio = 1, way = 1, start = 0, up = 0, speed = 0, run = 0, push = 0, before = window.scrollY, lifted = false;
    const at = () => (window.scrollY - start) / way;
    const stage = {
      el: sea, live: false, near: 9,                       // the hero is at the top of the page: always near
      at: at,
      measure() {
        sea.style.setProperty('--hero-h', hero.offsetHeight + 'px');
        const small = canvas.offsetHeight / 0.62, bottom = sea.getBoundingClientRect().top + window.scrollY + hero.offsetHeight;
        const pinned = Math.min(size.head + hero.offsetHeight, small - size.bar);      // where the lower edge of the hero stops on the screen
        start = Math.max(0, bottom - pinned);
        way = Math.max(200, pinned - size.head);
        const w = canvas.offsetWidth, h = canvas.offsetHeight, r = Math.min(window.devicePixelRatio || 1, w < 768 ? 2 : 1.5);
        if (w !== W || h !== H || r !== ratio) { W = w; H = h; ratio = r; canvas.width = Math.round(W * r); canvas.height = Math.round(H * r); }
      },
      show() {},
      // the keyboard reaches something in the hero while water stands over it: back to the whole hero
      focus: (el) => (hero.contains(el) && at() > 0.02 && at() < 1 ? start : null),
    };
    stages.push(stage);
    // How high the water stands over its place at rest: a small scroll already carries it past the middle of the hero; at the end it lies flat.
    const wanted = (p) => Math.sin(Math.PI * Math.pow(p, 0.62)) * Math.min(size.large * (W < 768 ? 0.38 : 0.32), H * 0.68);
    job(tide, 30, STILL, (t, dt) => {
      const y = window.scrollY, p = stage.live ? clamp(at(), 0, 1) : 0, steps = Math.max(1, Math.ceil(dt / 0.012)), d = dt / steps, want = wanted(p);
      // a spring: the crest runs ahead, swings back and settles. Scrolling also pushes the waves sideways.
      push += (clamp((y - before) / dt, -2600, 2600) * 0.0016 - push) * Math.min(1, dt * 7);
      before = y;
      for (let i = 0; i < steps; i += 1) { speed += ((want - up) * 95 - speed * 11.5) * d; up += speed * d; }
      run += push * dt;
      const swell = Math.sin(Math.PI * p), wild = clamp(Math.abs(speed) / 900, 0, 1), deep = DEEP * (1 + 1.7 * swell + 0.9 * wild), k = TAU / length(W), rise = Math.max(0, up);
      if (lead && (up > 0.5 || lifted)) { lifted = up > 0.5; lead.style.transform = lifted ? 'translateY(' + (-up * 0.82).toFixed(1) + 'px)' : ''; }
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, W, H);
      SHEETS.forEach((s, i) => {
        const base = H - 2 - REST - up * (1 + s[2] * 0.004) - s[2] * (1 + 2.6 * swell);
        const edge = (x) => {                               // risen water has pointed crests and wide hollows
          const r = ripple(s, x, k, t, run);
          return base - deep * s[3] * (r + 0.34 * swell * (r * r - 0.4)) - rise * 0.085 * Math.sin(k * 0.55 * x + s[0] * 0.4 - run * 0.6 + 0.8);
        };
        pen.beginPath();
        pen.moveTo(-4, H + 2);
        for (let x = -4; x <= W + 8; x += 8) pen.lineTo(x, edge(x));
        pen.lineTo(W + 8, H + 2);
        pen.closePath();
        pen.globalAlpha = colours[i][1];
        pen.fillStyle = colours[i][0];
        pen.fill();
        if (i === 2 || swell < 0.02) return;
        // light on the water: a band under the edge, broad where the wave stands high, gone in the hollows
        pen.beginPath();
        for (let x = -4; x <= W + 8; x += 8) pen.lineTo(x, edge(x) + 7);
        for (let x = W + 8; x >= -4; x -= 8) pen.lineTo(x, edge(x) + 7 + 7 * swell * Math.max(0, ripple(s, x + 40, k, t, run) + 0.25));
        pen.closePath();
        pen.globalAlpha = 0.5 * swell;
        pen.fillStyle = colours[2][0];
        pen.fill();
      });
      pen.globalAlpha = 1;
      canvas.classList.add('is-on');
      return Math.abs(speed) > 2 || Math.abs(want - up) > 0.5 || Math.abs(push) > 0.02;
    });
    watch.observe(hero);
    watch.observe(canvas);
  })();

  // ---------- the two hero buttons ----------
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

  watch.observe(head);
  watch.observe(ruler);
  window.addEventListener('resize', measure);
  if (window.location.hash) plain = true;                  // opened at a section: the browser has gone there already
  measure();
})();
