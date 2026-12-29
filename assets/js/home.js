// Home page (Phase 2, P2-A2b and P2-A5). Everything that moves on this page, one part after the other:
//   1 the clock: pictures are drawn only for what is on the screen, never in a hidden tab, never with reduced motion
//   2 the stages: which parts stand still while the page scrolls on, and when the page must behave like any other page
//   3 the water that washes over the hero
//   4 the edge of the clinic photo
//   5 the paper that tears
// Without this script, with reduced motion and in print the page is the same, finished and still: home.css and the still water of tide.html.
// Colours: the water and the paper take them from the styles; the white inside of the paper is its own.
document.addEventListener('DOMContentLoaded', function () {      // after main.js, which may take ended promotions out first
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
  // A stage holds a section in place (position: sticky) while the page scrolls. Its class is-live is on only from shortly before its way; without the class the
  // page has exactly the same places and heights, so switching at either end of the way (at() <= 0 or >= 1) cannot be seen.
  // Before the keyboard, a link or find in page looks for something, the stages let go (plain): the browser then finds everything where it
  // will really stand. The next wheel, finger or arrow key takes them up again.
  const head = $('.site-header'), bar = $('.action-bar'), stages = [];
  let plain = false;
  const size = { head: 0, bar: 0, large: 0 };      // height of the header, of the bar on phones, of the screen without its address bar
  function settle(now) {
    stages.forEach((s) => {
      const at = s.at(), want = !plain && !calm.matches && (at > -s.early || (s.live && s.early > 0)) && at < 1 + s.late;
      if (want !== s.live && (now || at <= 0 || at >= 1)) { s.live = want; s.el.classList.toggle('is-live', want); s.show(); }
    });
  }
  function letGo(now) { plain = true; settle(now); }
  function takeUp() { if (plain) { plain = false; settle(); } }
  const scrolls = { ArrowDown: 1, ArrowUp: 1, PageDown: 1, PageUp: 1, Home: 1, End: 1, ' ': 1 };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'F3' || ((e.ctrlKey || e.metaKey) && 'fFgG'.includes(e.key))) letGo(true);
    else if (e.key === 'Tab') letGo();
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
    const paper = $('.rip');
    if (!$('section', front) && paper) front.append(paper);
    const canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
    if (!pen) return;
    canvas.className = 'tide__water';
    tide.append(canvas);
    const colours = ['back', 'middle', 'front'].map((n) => { const c = window.getComputedStyle($('.tide__' + n, tide)); return [c.fill, Number(c.fillOpacity)]; });
    const lead = $('.promotions > .container', front);
    let W = 0, H = 0, ratio = 1, way = 1, start = 0, up = 0, speed = 0, run = 0, push = 0, before = window.scrollY, lifted = false;
    const at = () => (window.scrollY - start) / way;
    const stage = {
      el: sea, live: false, early: 9, late: 9,                       // the hero is at the top of the page: always near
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

  // ---------- the facts: how they arrive ----------
  // Only what still lies below the screen waits for its entrance, so nothing that is already read disappears again.
  (function () {
    const run = $('.inside .btn-run');
    if (run) press(run);
    const parts = Array.from(document.querySelectorAll('.fact--hours, .fact--dentists, .why__quote, .print'));
    const touch = window.matchMedia('(hover: none)');
    const seen = new IntersectionObserver((list) => list.forEach((e) => {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      const el = e.target, waited = el.classList.contains('is-waiting');
      el.classList.remove('is-waiting');
      if (calm.matches) return;
      if (waited) { el.classList.add('is-coming'); window.setTimeout(() => el.classList.remove('is-coming'), 3200); }
      // no mouse to hover with: the stripes run once by themselves
      if (run && touch.matches && el.contains(run)) window.setTimeout(() => { run.classList.add('is-on'); window.setTimeout(() => run.classList.remove('is-on'), 1500); }, 1100);
    }), { threshold: 0.6 });
    parts.forEach((el) => {
      if (!calm.matches && el.getBoundingClientRect().top > window.innerHeight) el.classList.add('is-waiting');
      seen.observe(el);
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

  // ---------- 5 the paper that tears ----------
  // The section "why" is a sheet. While it stands still, a crack runs up from its lower edge and the two halves curl away to the upper left
  // and right. What still lies flat is the real section, cut along the fold (clip-path); the curled part is drawn over it with WebGL.
  // Scrolling sets how far it is torn: nothing is drawn while nobody scrolls. Without WebGL the section scrolls like any other.
  (function () {
    const rip = $('.rip'), sheet = rip && $('.inside', rip), under = rip && $('.rip__under', rip);
    if (!sheet || !under || !under.firstElementChild) return;
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) return;
    canvas.className = 'rip__fx';
    canvas.setAttribute('aria-hidden', 'true');

    // the line of the tear: it wanders. The same sum of waves stands in the shaders.
    const wander = (y) => 15 * Math.sin(y * 0.0087 + 0.6) + 7 * Math.sin(y * 0.0231 + 2.1) + 3.2 * Math.sin(y * 0.061 + 4.4) + 1.5 * Math.sin(y * 0.149 + 1.2);
    const GLSL = [
      'precision highp float;',
      'float wander(float y){return 15.*sin(y*.0087+.6)+7.*sin(y*.0231+2.1)+3.2*sin(y*.061+4.4)+1.5*sin(y*.149+1.2);}',
      'float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}',
      'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}',
    ].join('\n');
    // One mesh for a half: across = along the fold, down = away from the fold over the curl. The outline of the curl (place, height, angle)
    // is worked out once below in units of its radius; the radius grows from the crack outwards, so the curl is a cone, not a pipe.
    const MESH = GLSL + [
      '', 'attribute vec2 aAt;attribute vec3 aCurl;',
      'uniform vec2 uView,uFrom,uN,uT,uRange;uniform float uShade,uD,uR,uTip,uSeed;',
      'varying vec2 vP;varying vec3 vN;varying float vZ,vAng,vU;',
      'void main(){float t=mix(uRange.x,uRange.y,aAt.x),far=t-uTip;',
      'float R=uR*(.3+.7*smoothstep(-20.,420.,far))*(1.+.10*sin(t*.0113+uSeed)+.045*sin(t*.031+uSeed*2.3));',
      'float D=uD+4.+2.*sin(t*.017+uSeed)+1.5*sin(t*.043);',
      'float s=aAt.y*R,loose=min(aAt.y*.16,1.);',
      'float bend=.16*loose*sin(t*.0125+aAt.y*.35+uSeed*1.7),z=R*(aCurl.y+bend),d=D-R*aCurl.x;',
      'vP=uFrom+uN*(D-s)+uT*t;',
      'vec2 p=uFrom+uN*d+uT*t;',
      'vN=normalize(vec3(uN*sin(aCurl.z)-uT*bend*.9,cos(aCurl.z)));vZ=z;vAng=aCurl.z;vU=aAt.y;',
      'if(uShade>0.){p+=vec2(.34,.66)*z+vec2(1.,3.);gl_Position=vec4(p.x/uView.x*2.-1.,1.-p.y/uView.y*2.,0.,1.);return;}',
      'p+=vec2(0.,-.20)*z;vec2 c=uView*vec2(.5,.55);p=c+(p-c)*(1.+z*.00042);',
      'gl_Position=vec4(p.x/uView.x*2.-1.,1.-p.y/uView.y*2.,-z*.0012-aAt.y*.0004,1.);}',
    ].join('\n');
    const EDGE = [
      '', 'uniform vec4 uSheet;uniform float uX,uSide;varying vec2 vP;',
      'float rough(float t){return 4.5*noise(vec2(t*.045,3.))+3.2*noise(vec2(t*.16,7.))+2.2*noise(vec2(t*.6,1.));}',
      'float inside(){float a=(vP.x-uX-wander(vP.y))*uSide-rough(vP.y+uSide*70.)*.7,b=uSheet.w-vP.y-rough(vP.x+500.)*.9;return min(min(a,b),vP.y-uSheet.y);}',
    ].join('\n');
    const PAPER = GLSL + EDGE + [
      '', 'uniform vec3 uFront,uBack;uniform float uShade;varying vec3 vN;varying float vZ,vAng,vU;',
      'void main(){float edge=inside();if(edge<0.)discard;',
      'if(uShade>0.){gl_FragColor=vec4(0.,0.,0.,.9*smoothstep(2.,20.,vZ));return;}',
      'bool back=vAng>1.5708;float turned=smoothstep(.05,.6,vAng);',
      'vec2 crease=vec2(noise(vP*vec2(.021,.013)),noise(vP*vec2(.012,.024)+9.))-.5;',
      'vec3 N=normalize((back?-vN:vN)+vec3(crease*.42*turned,0.)),L=normalize(vec3(-.42,-.58,.80));',
      'float l=dot(N,L),lit=smoothstep(-.35,.92,l);',
      'float grain=noise(vP*.9)*.45+noise(vP*2.3)*.3+noise(vP*vec2(.07,1.3))*.25-.5;',
      'vec3 light=back?uBack:uFront,dark=back?mix(uBack*vec3(.83,.71,.60),uFront*.8,.25):uFront*vec3(.80,.64,.53);',
      'vec3 c=mix(dark,light,lit);',
      'float hot=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),18.);c+=back?hot*.05:0.;',
      'c*=1.+grain*.07*(.4+.6*turned);',
      'c*=mix(vec3(1.),mix(vec3(.86,.75,.65),vec3(1.),smoothstep(.0,.9,vZ/46.)),back?1.:turned);',
      // the torn edge: the coloured face stops first, then the white inside of the paper, ending in single fibres
      'float core=2.5+6.5*noise(vec2(vP.y*.05+vP.x*.03,uSide*4.))+2.*noise(vP*.7),white=1.-smoothstep(core-1.5,core+.8,edge);',
      'c=mix(c,vec3(1.,.996,.985)*mix(.80,1.,lit)*(.95+.09*noise(vP*1.1)),white*(back?.85:1.));',
      'float a=min(1.,edge*1.4)*(edge<2.2?.55+.45*step(.38,noise(vP*vec2(1.7,2.6))):1.);',
      'if(!back&&turned<1.)c=mix(uFront,c,turned);',
      'gl_FragColor=vec4(c*a,a);}',
    ].join('\n');
    // the shadow is drawn small, blurred across, then blurred down on its way to the screen
    const BLUR_AT = 'attribute vec2 aAt;varying vec2 vAt;void main(){vAt=aAt;gl_Position=vec4(aAt*2.-1.,0.,1.);}';
    const BLUR = 'precision mediump float;uniform sampler2D uFlat;uniform vec2 uStep;uniform vec4 uInk;varying vec2 vAt;void main(){float a=texture2D(uFlat,vAt).a*.18;a+=(texture2D(uFlat,vAt+uStep).a+texture2D(uFlat,vAt-uStep).a)*.16;a+=(texture2D(uFlat,vAt+uStep*2.).a+texture2D(uFlat,vAt-uStep*2.).a)*.12;a+=(texture2D(uFlat,vAt+uStep*3.).a+texture2D(uFlat,vAt-uStep*3.).a)*.08;a+=(texture2D(uFlat,vAt+uStep*4.).a+texture2D(uFlat,vAt-uStep*4.).a)*.05;a*=uInk.a;gl_FragColor=vec4(uInk.rgb*a,a);}';
    // the crack that runs ahead of the curl: the section itself is open there; this draws its white fibres and the shade inside
    const SLIT_AT = 'precision highp float;attribute vec2 aAt;uniform vec2 uView;uniform vec4 uBox;varying vec2 vP;void main(){vP=mix(uBox.xy,uBox.zw,aAt);gl_Position=vec4(vP.x/uView.x*2.-1.,1.-vP.y/uView.y*2.,0.,1.);}';
    const SLIT = GLSL + [
      '', 'uniform float uX,uTop,uRun;uniform vec3 uShadow,uFront;varying vec2 vP;',
      'void main(){float v=clamp((vP.y-uTop)/uRun,0.,1.);if(vP.y<uTop)discard;',
      'float x=vP.x-uX-wander(vP.y)-2.2*(noise(vec2(vP.y*.22,2.))-.5)-1.2*(noise(vec2(vP.y*.7,5.))-.5);',
      'float gap=pow(v,1.7)*8.+.15,fib=gap+1.1+v*(2.+5.*noise(vec2(vP.y*.09,x>0.?1.:8.)))+1.6*noise(vec2(vP.y*.8,x>0.?3.:6.))*v,q=abs(x);',
      'float hole=1.-smoothstep(gap-.6,gap+.5,q),white=1.-smoothstep(fib-.7,fib+.7,q);',
      'float lift=(1.-smoothstep(0.,16.*v+3.,q-fib))*v;vec3 side=x<0.?vec3(1.):uShadow;float la=lift*(x<0.?.34:.20);',
      'vec4 c=vec4(side*la,la);vec3 w=vec3(1.,.995,.98)*(.92+.1*noise(vP*1.3));',
      'c=mix(c,vec4(w,1.),white);float dark=.26+.42*(1.-smoothstep(-gap,gap*.7,x));dark=mix(.85,dark,smoothstep(.0,.35,v));c=mix(c,vec4(uShadow*dark,dark),hole);gl_FragColor=c*smoothstep(0.,.05,v);}',
    ].join('\n');

    function program(vs, fs) {
      const p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach((v) => { const s = gl.createShader(v[0]); gl.shaderSource(s, v[1]); gl.compileShader(s); gl.attachShader(p, s); });
      gl.bindAttribLocation(p, 0, 'aAt');
      gl.bindAttribLocation(p, 1, 'aCurl');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      const at = {};
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i += 1) { const n = gl.getActiveUniform(p, i).name; at[n] = gl.getUniformLocation(p, n); }
      return { p: p, at: at };
    }
    const ACROSS = 72, DOWN = 96, FAR = 18;          // the mesh; how long the curl may get, in radii
    const SMALL = 7;                                 // one point of the small shadow picture = 7px
    let paper = null, slit = null, blur = null, mesh = null, strip = null, faces = null, pads = [];
    const pad = (w, h) => {
      const tex = gl.createTexture(), to = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach((v) => gl.texParameteri(gl.TEXTURE_2D, v[0], v[1]));
      gl.bindFramebuffer(gl.FRAMEBUFFER, to);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { tex: tex, to: to, w: w, h: h };
    };
    const rowsAt = [];                               // the length each row of the mesh stands for
    function make() {
      paper = program(MESH, PAPER);
      slit = program(SLIT_AT, SLIT);
      blur = program(BLUR_AT, BLUR);
      pads = [];
      if (!paper || !slit || !blur) return false;
      const at = [], index = [];
      let u = 0, x = 0, z = 0;
      rowsAt.length = 0;
      const angle = (v) => 2.95 * (1 - Math.exp(-v / 2.3)) + 0.115 * v;      // steep at the fold, then the sheet lies back and goes on curling a little
      for (let j = 0; j <= DOWN; j += 1) {
        const to = FAR * Math.pow(j / DOWN, 1.45), n = 12;
        for (let i = 0; i < n; i += 1) { const v = u + (to - u) * (i + 0.5) / n, e = (to - u) / n; x += Math.cos(angle(v)) * e; z += Math.sin(angle(v)) * e; }
        u = to;
        rowsAt.push(u);
        for (let i = 0; i <= ACROSS; i += 1) at.push(i / ACROSS, u, x, Math.max(0.02, z), angle(u));
      }
      for (let j = 0; j < DOWN; j += 1) for (let i = 0; i < ACROSS; i += 1) { const a = j * (ACROSS + 1) + i, b = a + ACROSS + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
      mesh = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mesh); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(at), gl.STATIC_DRAW);
      faces = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
      strip = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, strip); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      gl.depthFunc(gl.LESS);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      return true;
    }
    if (!make()) return;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { lost = !make(); drawn = -1; stage.show(); });
    const rgb = (el, name) => { const v = window.getComputedStyle(el)[name].split('(')[1].split(',').map(parseFloat); return [v[0] / 255, v[1] / 255, v[2] / 255]; };
    const front = rgb(sheet, 'backgroundColor'), back = [1, 0.982, 0.952], shadow = [0.40, 0.19, 0.07];

    let W = 0, H = 0, E = 1, seam = 0, ratio = 1, lost = false, shown = 0, drawn = -1, asked = 0, before = 0;
    // what is left of a half: the part of the polygon beyond the fold
    function cut(points, n, from, D) {
      const side = (p) => (p[0] - from[0]) * n[0] + (p[1] - from[1]) * n[1] - D, out = [];
      points.forEach((a, i) => {
        const b = points[(i + 1) % points.length], x = side(a), y = side(b);
        if (x >= 0) out.push(a);
        if (x * y < 0) { const t = x / (x - y); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
      });
      return out.length > 2 ? 'M' + out.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z' : '';
    }
    function draw(q) {
      if (q === drawn) return;
      drawn = q;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      sheet.style.visibility = q >= 1 ? 'hidden' : '';      // rolled away: nothing in it can be read out or reached
      canvas.style.visibility = q > 0 && q < 1 ? '' : 'hidden';
      if (q <= 0 || q >= 1) { sheet.style.clipPath = ''; return; }
      const low = size.head + E, oy = low - H, high = Math.min(H, E) - seam;      // the lower edge of the sheet on the screen; its top; how much of it shows
      const th = clamp(1.12 - 0.36 * W / Math.max(1, high), 0.66, 1.02), cs = Math.cos(th), sn = Math.sin(th);
      const full = (W / 2) * cs + high * sn + 60, D = (q < 0.35 ? q * q * 1.7 : 0.20825 + (q - 0.35) * 1.21808) * full;
      const R = clamp(13 + D * 0.12, 13, W < 700 ? 46 : 84), yb = H - seam, yT = yb - D / sn, X = W / 2, tip = X + wander(yT + oy), from = [tip, yb];
      // the section, cut along both folds, and open where the crack is (same shape as in SLIT)
      const run = Math.max(1, Math.min(230, 40 + D * 0.7, D * 9)), top = yT - run, line = X + wander(top + oy), left = [[-40, -40], [line + 0.7, -40]], right = [[W + 40, -40], [line - 0.7, -40]];
      for (let i = 0; i <= 14; i += 1) { const v = i / 14, y = top + run * v, x = X + wander(y + oy), g = Math.max(-0.7, Math.pow(v, 1.7) * 8 - 1); left.push([x - g, y]); right.push([x + g, y]); }
      left.push([tip - 7, H + 40], [-40, H + 40]);
      right.push([tip + 7, H + 40], [W + 40, H + 40]);
      sheet.style.clipPath = 'path("' + cut(left, [-cs, -sn], from, D) + cut(right.reverse(), [cs, -sn], from, D) + 'M0 0Z")';      // both halves run clockwise: where they overlap nothing is cut out

      const VW = canvas.offsetWidth, VH = canvas.offsetHeight, w = Math.ceil(VW / SMALL), h = Math.ceil(VH / SMALL), u = paper.at, tipAt = -(D / sn) * cs;
      const flat = () => { gl.bindBuffer(gl.ARRAY_BUFFER, strip); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.disableVertexAttribArray(1); };
      let rows = 1;
      while (rows < DOWN && rowsAt[rows] < (D + 30) / (R * 0.62)) rows += 1;
      const halves = (shade) => {
        gl.useProgram(paper.p);
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces);
        gl.enableVertexAttribArray(0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0);
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 20, 8);
        gl.uniform2f(u.uView, VW, VH);
        gl.uniform1f(u.uShade, shade);
        gl.uniform1f(u.uD, D);
        gl.uniform1f(u.uR, R);
        gl.uniform1f(u.uTip, tipAt);
        gl.uniform1f(u.uX, X);
        gl.uniform4f(u.uSheet, 0, oy, W, low - seam);
        gl.uniform3fv(u.uFront, front);
        gl.uniform3fv(u.uBack, back);
        gl.uniform2f(u.uFrom, tip, yb + oy);
        gl.uniform2f(u.uRange, tipAt - 45, D * sn / cs + 30);
        [-1, 1].forEach((s) => {
          gl.uniform2f(u.uN, s * cs, -sn);
          gl.uniform2f(u.uT, s * sn, cs);
          gl.uniform1f(u.uSide, s);
          gl.uniform1f(u.uSeed, s > 0 ? 2.3 : 5.1);
          gl.drawElements(gl.TRIANGLES, rows * ACROSS * 6, gl.UNSIGNED_SHORT, 0);
        });
      };
      // the shadow, small, then blurred: tight while the curl is small, wide when it stands high
      if (!pads.length || pads[0].w !== w || pads[0].h !== h) { pads.forEach((v) => { gl.deleteTexture(v.tex); gl.deleteFramebuffer(v.to); }); pads = [pad(w, h), pad(w, h)]; }
      const soft = clamp(R / 50, 0.35, 1.25);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.viewport(0, 0, w, h);
      pads.forEach((v) => { gl.bindFramebuffer(gl.FRAMEBUFFER, v.to); gl.clear(gl.COLOR_BUFFER_BIT); });
      gl.bindFramebuffer(gl.FRAMEBUFFER, pads[0].to);
      halves(1);
      gl.useProgram(blur.p);
      flat();
      gl.bindFramebuffer(gl.FRAMEBUFFER, pads[1].to);
      gl.bindTexture(gl.TEXTURE_2D, pads[0].tex);
      gl.uniform2f(blur.at.uStep, soft / w, 0);
      gl.uniform4f(blur.at.uInk, 0, 0, 0, 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      // the crack lies under the shadow of the curls
      if (yT + oy > size.head - 40) {
        gl.useProgram(slit.p);
        gl.uniform2f(slit.at.uView, VW, VH);
        gl.uniform4f(slit.at.uBox, X - 70, top + oy, X + 70, Math.min(yT + oy + 6, low - seam));
        gl.uniform1f(slit.at.uX, X);
        gl.uniform1f(slit.at.uTop, top + oy);
        gl.uniform1f(slit.at.uRun, run);
        gl.uniform3fv(slit.at.uShadow, shadow);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.useProgram(blur.p);
      }
      gl.bindTexture(gl.TEXTURE_2D, pads[1].tex);
      gl.uniform2f(blur.at.uStep, 0, soft / h);
      gl.uniform4f(blur.at.uInk, shadow[0], shadow[1], shadow[2], 0.42 * clamp((1 - q) / 0.14, 0, 1));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.DEPTH_TEST);
      halves(0);
    }
    function step(now) {
      asked = 0;
      const to = stage.live && !lost ? clamp(stage.at(), 0, 1) : (stage.at() < 0.5 ? 0 : 1), dt = Math.min(0.05, (now - before) / 1000);
      before = now;
      // the paper follows the finger with a little weight; at both ends it arrives exactly
      shown += (to - shown) * (1 - Math.exp(-dt * 16));
      if (Math.abs(to - shown) < 0.0006) shown = to;
      if (!stage.live) return;
      draw(shown);
      if (shown !== to) ask();
    }
    function ask() { if (!asked) { if (window.performance.now() - before > 100) before = window.performance.now() - 16; asked = window.requestAnimationFrame(step); } }
    const stage = {
      el: rip, live: false, early: 0, late: 0,
      at: () => (size.head + E - H - rip.getBoundingClientRect().top) / E,
      measure() {
        W = sheet.offsetWidth; H = sheet.offsetHeight;
        // the torn lower edge of the sheet stands just below the screen when the tear begins: --lip in home.css
        const lip = $('.paper-seam', sheet).clientHeight;
        E = Math.max(1, size.large - size.head - size.bar + lip * 0.66);
        seam = lip * 0.5;
        // The section under the sheet takes its place before the sheet comes on the screen, and gives it back when it has left the screen itself:
        // nothing on the screen ever changes its place (the browser would count that as a shift of the page, although nobody sees it). For the
        // same reason a stage that is live stays so above its way (settle); a link, the Tab key or find in page still let it go at once.
        // A sheet lower than the screen stays an ordinary section.
        stage.early = H < E - 2 ? -9 : (size.large - size.head + H - E) / E + 0.05;
        stage.late = (size.head + under.offsetHeight) / E + 0.05;
        rip.style.setProperty('--sheet-h', H + 'px');
        rip.style.setProperty('--under-h', under.offsetHeight + 'px');
        const r = Math.min(window.devicePixelRatio || 1, W < 700 ? 2 : 1.5), w = Math.round(document.documentElement.clientWidth * r), h = Math.round(size.large * r);
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        drawn = -1;
      },
      show() {
        const at = stage.at();
        if (!stage.live) { sheet.style.clipPath = ''; sheet.style.visibility = ''; drawn = -1; }      // at once: the browser is about to look for something in it
        if (stage.live && (at <= -0.1 || at >= 1.1)) shown = clamp(at, 0, 1);
        ask();
      },
      // the keyboard reaches something while the paper is torn: back to the whole sheet, or on to the section under it
      focus(el) {
        const at = stage.at();
        if (at <= 0 || at >= 1) return null;
        const zero = window.scrollY - at * E;
        return sheet.contains(el) ? Math.floor(zero) : under.contains(el) ? Math.ceil(zero + E) : null;
      },
    };
    rip.append(canvas);
    stages.push(stage);
    watch.observe(sheet);
    watch.observe(under);
  })();

  watch.observe(head);
  watch.observe(ruler);
  window.addEventListener('resize', measure);
  if (window.location.hash) plain = true;                  // opened at a section: the browser has gone there already
  measure();
});
