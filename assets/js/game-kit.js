// What the three article games share on the page (Phase 2, P2-A4): the two canvases, the panels over them, steps and meter, the drawn effects,
// sound, keys, the clock, and pausing. Knows no teeth and no toothpaste. Classic script (window.DenteGameKit); the markup is
// templates/partials/article-game.html, the look assets/css/game.css, the words come with the page (data-words, content/articles.json).
//
// It draws only while a game runs, is on the screen and something moves. A finger belongs to the picture only while playing; before, after and
// while pausing it scrolls the page.
// mode: 'still' before the start, 'card' while the name of a stage shows, 'ask' and 'end' for the panels, any other name: the game is playing.
(function () {
  'use strict';
  const TAU = Math.PI * 2, INK = '#1f1420', COLOURS = { orange: '#f26a1b', sun: '#ffd24a', mint: '#9be7de', red: '#ff9a8a', white: '#ffffff', ink: INK };
  const RESTING = ['still', 'ask', 'end'], ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const IDLE = 12;                                   // seconds without a hand on it until it stops drawing

  // hooks: { view(snap) after a change of size, step(seconds), over(pen) to draw over the picture, key(name, down), start(), release() }
  function create(root, words, hooks) {
    const box = root.querySelector('[data-frame]'), calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const part = (name) => box.querySelector('[data-' + name + ']'), parts = (name) => Array.from(box.querySelectorAll('[data-' + name + ']'));
    const layer = (name) => { const c = document.createElement('canvas'); c.className = name; box.prepend(c); return c; };
    const over = layer('game__fx'), canvas = layer('game__canvas'), pen = over.getContext('2d');
    over.setAttribute('aria-hidden', 'true');
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'application');
    canvas.setAttribute('aria-label', words.canvas);
    const small = Math.min(window.innerWidth, window.innerHeight) < 600;
    const off = new AbortController(), listen = (el, name, fn, o) => el.addEventListener(name, fn, Object.assign({ signal: off.signal }, o));

    let world = null, mode = 'still', paused = false, seen = true, closed = false, frame = 0, last = 0, lastInput = 0, clock = 0, frames = 0, sharp = 0, sum = 0, count = 0, wide = 0;
    let effects = [], waits = [], shake = 0, sound = null, saidAt = -9, saidY = 0;
    const kit = { canvas: canvas, box: box, calm: calm, part: part, parts: parts, listen: listen, colours: COLOURS, score: 0, small: small, keys: { x: 0, y: 0 } };
    const playing = () => !RESTING.includes(mode);

    // ---------- the clock ----------
    // Everything that comes later waits on the clock of the game, so a pause holds it too.
    kit.after = (seconds, fn) => { waits.push({ left: seconds, fn: fn }); };
    function step(dt) {
      clock += dt;
      const due = waits.filter((w) => { w.left -= dt; return w.left <= 0; });
      waits = waits.filter((w) => w.left > 0);
      due.forEach((w) => w.fn());
      hooks.step(dt);
      effects.forEach((e) => { e.left -= dt; e.x += e.vx * dt; e.y += e.vy * dt; e.vy += (e.fall || 0) * dt; });
      effects = effects.filter((e) => e.left > 0);
      shake *= Math.pow(0.01, dt);
    }
    function paint(dt) {
      const sway = calm ? null : { x: Math.sin(clock * 90) * shake, y: Math.cos(clock * 70) * shake };
      world.render(dt || 1, calm || !dt, sway);
      const r = over.width / world.W;
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, over.width, over.height);
      pen.setTransform(r, 0, 0, r, 0, 0);
      if (hooks.over) hooks.over(pen);
      effects.forEach(draw);
      frames += 1;
    }
    const busy = () => waits.length > 0 || effects.length > 0 || (mode === 'end' ? !calm && clock - kit.ended < 14 : playing() && clock - lastInput < IDLE);
    function loop(t) {
      frame = 0;
      if (closed || paused || document.hidden) return;
      const gap = t - last;
      last = t;
      step(Math.min(0.05, Math.max(0.001, gap / 1000)));
      if (closed || paused) return;
      paint(Math.min(0.05, Math.max(0.001, gap / 1000)));
      // a slow device gets fewer points per picture, never a slower game
      if (gap > 4 && gap < 250) { sum += gap; count += 1; }
      if (count === 40) {
        if (sum / count > 25 && world.ratio > 1) { sharp = Math.max(1, world.ratio * 0.8); size(); }
        sum = 0; count = 0;
      }
      if (seen && busy()) wake();
    }
    function wake() {
      if (frame || closed || paused || document.hidden) return;
      if (window.performance.now() - last > 100) last = window.performance.now() - 16;
      frame = window.requestAnimationFrame(loop);
    }
    kit.wake = () => { lastInput = clock; wake(); };

    // ---------- size ----------
    // Each part of the panels says in CSS which side of the picture it takes (--takes); the camera keeps clear of it.
    function measure() {
      const b = canvas.getBoundingClientRect(), room = { left: 0, right: 0, top: 0, bottom: 0 };
      if (!part('hud').hidden) {
        parts('takes').forEach((el) => {
          const r = el.getBoundingClientRect(), side = window.getComputedStyle(el).getPropertyValue('--takes').trim();
          if (!r.width || !(side in room)) return;
          room[side] = Math.max(room[side], { left: r.right - b.left, right: b.right - r.left, top: r.bottom - b.top, bottom: b.bottom - r.top }[side] + 6);
        });
      }
      Object.assign(world.room, room);
    }
    function size() {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h || closed) return;
      const r = sharp || Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));      // thin lines need more points than a plain screen has
      world.size(w, h, r);
      over.width = Math.round(w * r); over.height = Math.round(h * r);
      kit.unit = Math.min(1.15, Math.max(0.8, Math.min(w / 700, h / 540)));
      measure();
      hooks.view(true);
      paint(0);
      if (wide && wide !== w && playing() && !paused) show(true);      // the phone was turned: the frame stands elsewhere now
      wide = w;
      wake();
    }
    kit.measure = measure;
    kit.unit = 1;

    // ---------- drawn effects ----------
    const letter = (n) => '600 ' + Math.round(Math.max(15, n)) + 'px Kanit, sans-serif';
    const outline = (n) => { pen.lineWidth = n; pen.strokeStyle = INK; pen.lineJoin = 'round'; pen.lineCap = 'round'; pen.stroke(); };
    function star(x, y, r, colour, turn) {
      pen.beginPath();
      for (let i = 0; i < 8; i += 1) { const a = turn + i * Math.PI / 4, q = i % 2 ? r * 0.3 : r; pen.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); }
      pen.closePath();
      pen.fillStyle = colour; pen.fill();
      outline(2.5);
    }
    function draw(e) {
      const q = e.left / e.life;
      pen.save();
      if (e.kind === 'star') { pen.globalAlpha = Math.min(1, q * 3); star(e.x, e.y, e.r * (0.5 + 0.5 * q), e.colour, e.turn); }
      else if (e.kind === 'dot' && e.r * q > 1.6) { pen.beginPath(); pen.arc(e.x, e.y, e.r * q, 0, TAU); pen.fillStyle = e.colour; pen.fill(); outline(2.5); }
      else if (e.kind === 'ring') { pen.globalAlpha = q; pen.beginPath(); pen.arc(e.x, e.y, e.r * (1.4 - q), 0, TAU); pen.lineWidth = 7 * q + 1; pen.strokeStyle = e.colour; pen.stroke(); }
      else if (e.kind === 'word') {
        const k = 1 + (calm ? 0 : 2.5 * Math.max(0, q - 0.8));
        pen.globalAlpha = Math.min(1, q * 2.5);
        pen.translate(e.x, e.y); pen.rotate(-0.07); pen.scale(k, k);
        pen.font = letter(e.r); pen.textAlign = 'center';
        pen.lineWidth = Math.max(6, e.r * 0.24); pen.strokeStyle = INK; pen.lineJoin = 'round'; pen.strokeText(e.text, 0, 0);
        pen.fillStyle = e.colour; pen.fillText(e.text, 0, 0);
      }
      pen.restore();
    }
    const effect = (e, life) => { effects.push(Object.assign({ vx: 0, vy: 0 }, e, { left: life, life: life })); wake(); };
    // o: { size, colour, life, own: true = stays where it is even when another word was just said there }
    kit.say = (text, x, y, options) => {
      const o = Object.assign({ size: 34, colour: COLOURS.white, life: 1.1 }, options), r = Math.max(20, o.size * kit.unit);
      let high = y;
      if (!o.own && clock - saidAt < 0.4 && Math.abs(y - saidY) < r * 1.3) high = saidY + r * 1.4;
      high = Math.min(world.H - world.room.bottom - 8, Math.max(world.room.top + r * 1.5, high));
      pen.font = letter(r);
      const half = pen.measureText(text).width / 2 + 10;
      saidAt = clock; saidY = high;
      effect({ kind: 'word', text: text, x: Math.max(half, Math.min(world.W - half, x)), y: high, vy: calm ? 0 : -30, r: r, colour: o.colour }, o.life);
    };
    kit.burst = (x, y, n, colours) => {
      for (let i = 0; i < (calm ? Math.min(3, n) : n); i += 1) {
        const a = Math.random() * TAU, v = (90 + Math.random() * 260) * kit.unit;
        effect({ kind: i % 2 ? 'star' : 'dot', x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, fall: 500, r: (i % 2 ? 12 + Math.random() * 9 : 4 + Math.random() * 7) * kit.unit, colour: colours[i % colours.length], turn: Math.random() * 3 }, 0.6 + Math.random() * 0.4);
      }
    };
    kit.ring = (x, y, r, colour) => effect({ kind: 'ring', x: x, y: y, r: (r || 80) * kit.unit, colour: colour || COLOURS.white }, 0.4);
    kit.shake = (n) => { if (!calm) shake = n; };
    kit.outline = outline;
    // a word on a small plate, its middle at x, its top at y; tip: a point at the upper edge
    kit.plate = (text, x, y, colour, tip) => {
      pen.save();
      pen.font = letter(18 * kit.unit);
      const w = pen.measureText(text).width + 20, h = Math.max(25, 30 * kit.unit), cx = Math.max(w / 2 + 4, Math.min(world.W - w / 2 - 4, x));
      const point = (a, b) => { pen.beginPath(); pen.moveTo(x - a, y + 1.5); pen.lineTo(x, y - b); pen.lineTo(x + a, y + 1.5); pen.closePath(); pen.fillStyle = colour; pen.fill(); };
      if (tip) { point(9, 13); outline(3.5); }
      pen.beginPath(); pen.roundRect(cx - w / 2, y, w, h, 8); pen.fillStyle = colour; pen.fill(); outline(3.5);
      if (tip) point(7, 9);
      pen.fillStyle = INK; pen.textAlign = 'center'; pen.textBaseline = 'middle';
      pen.fillText(text, cx, y + h / 2 + 1);
      pen.restore();
      return h;
    };

    // ---------- sound, off until switched on ----------
    kit.tone = (f, o) => {
      if (!sound || !sound.on) return;
      const q = Object.assign({ long: 0.08, type: 'triangle', loud: 0.09, to: 0, wait: 0 }, o), ac = sound.ac, osc = ac.createOscillator(), gain = ac.createGain(), at = ac.currentTime + q.wait;
      osc.type = q.type;
      osc.frequency.setValueAtTime(f, at);
      if (q.to) osc.frequency.exponentialRampToValueAtTime(q.to, at + q.long);
      gain.gain.setValueAtTime(q.loud, at);
      gain.gain.exponentialRampToValueAtTime(0.0008, at + q.long);
      osc.connect(gain).connect(ac.destination);
      osc.start(at); osc.stop(at + q.long);
    };
    kit.cheer = () => [660, 830, 990, 1320].forEach((f, i) => kit.tone(f, { long: 0.2, wait: i * 0.09 }));
    const speaker = part('sound');
    listen(speaker, 'click', () => {
      sound = sound || { ac: new window.AudioContext(), on: false };
      sound.on = !sound.on;
      speaker.setAttribute('aria-pressed', String(sound.on));
      kit.tone(660, { long: 0.15 });
      if (playing() && !paused) canvas.focus({ preventScroll: true });
    });

    // ---------- panels ----------
    const phrases = (el, text) => { el.textContent = ''; text.split(' ').forEach((w, i) => { if (i) el.append(' '); const s = document.createElement('span'); s.className = 'game__phrase'; s.textContent = w; el.append(s); }); };
    kit.phrases = phrases;                           // Thai text that breaks only at its spaces
    kit.panel = (name) => { parts('panel').forEach((p) => { p.hidden = p.dataset.panel !== name; }); box.classList.toggle('has-panel', !!name); };
    kit.live = (text) => { part('live').textContent = text; };
    kit.goal = (text) => phrases(part('goal'), text);
    kit.meter = (part01, number, unit) => { part('number').textContent = number; if (unit !== undefined) part('unit').textContent = unit; part('bar').style.transform = 'scaleX(' + Math.max(0, Math.min(1, part01)) + ')'; };
    kit.steps = (i, done) => parts('step').forEach((el, n) => {
      if (i < 0) el.classList.remove('is-on', 'is-ok');
      else { el.classList.toggle('is-on', n === i && !done); if (n === i && done) el.classList.add('is-ok'); }
      if (n === i) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current');
    });
    kit.card = (number, name, tip, then) => {        // the name of a stage runs over the picture, then the stage begins
      const card = part('card');
      kit.mode = 'card';
      part('card-number').textContent = number; part('card-name').textContent = name; phrases(part('card-tip'), tip);
      card.hidden = false;
      card.classList.remove('is-running'); card.getBoundingClientRect(); card.classList.add('is-running');
      kit.tone(240, { long: 0.25, type: 'sawtooth', loud: 0.05, to: 700 });
      kit.after(calm ? 1.1 : 1.5, () => { card.hidden = true; lastInput = clock; then(); });
    };
    // stars: three times true or false; reason: which of the last lines shows ('yes' or 'no')
    kit.end = (stars, reason) => {
      const n = stars.filter(Boolean).length;
      kit.mode = 'end'; kit.ended = clock;
      part('rank').textContent = ['C', 'B', 'A', 'S'][n];
      parts('star').forEach((el, i) => { el.classList.toggle('is-ok', stars[i]); el.querySelector('[data-got]').textContent = stars[i] ? words.star_yes : words.star_no; });
      parts('why').forEach((el) => { el.hidden = el.dataset.why !== reason; });
      part('score').textContent = kit.score.toLocaleString('th-TH');
      kit.panel('end');
      kit.live(words.end_live.replace('{n}', n));
      for (let i = 0; i < n; i += 1) kit.tone(520 * (1 + i * 0.25), { long: 0.3, wait: 0.45 + i * 0.22 });
      part('again').focus({ preventScroll: true });
      wake();
    };
    kit.ask = () => { kit.mode = 'ask'; kit.panel('ask'); part('answer').focus({ preventScroll: true }); };
    parts('answer').forEach((b) => listen(b, 'click', () => { if (mode === 'ask') hooks.answer(b.dataset.answer === 'yes'); }));

    // ---------- pause ----------
    function pause(quietly) {
      if (paused || !playing() || closed) return;
      paused = true;
      kit.keys.x = kit.keys.y = 0; held.clear();
      if (hooks.release) hooks.release();
      window.cancelAnimationFrame(frame);
      frame = 0;
      box.classList.add('is-paused');
      kit.panel('pause');
      if (sound) sound.ac.suspend();
      if (!quietly) part('resume').focus({ preventScroll: true });
      kit.live(words.paused);
    }
    function resume() {
      if (!paused) return;
      paused = false;
      box.classList.remove('is-paused');
      kit.panel('');
      if (sound) sound.ac.resume();
      canvas.focus({ preventScroll: true });
      show();
      kit.wake();
    }
    // the whole frame between the header and the bar with the booking button
    function show(atOnce) {
      const b = box.getBoundingClientRect(), head = document.querySelector('.site-header'), bar = document.querySelector('.action-bar');
      const top = head && window.getComputedStyle(head).position === 'sticky' ? head.offsetHeight : 0, low = window.innerHeight - (bar ? bar.offsetHeight : 0);
      const by = b.top < top ? b.top - top - 6 : b.bottom > low ? Math.min(b.bottom - low + 6, b.top - top - 6) : 0;
      if (Math.abs(by) > 1) window.scrollBy({ top: by, behavior: calm || atOnce ? 'instant' : 'smooth' });
    }
    listen(part('pause'), 'click', () => pause());
    listen(part('resume'), 'click', resume);
    listen(document, 'visibilitychange', () => { if (document.hidden) pause(true); else wake(); });
    const watcher = new IntersectionObserver((list) => {
      const e = list[list.length - 1];
      seen = e.isIntersecting && e.intersectionRatio > 0.05;
      if (e.intersectionRatio < 0.5) pause(true); else wake();
    }, { threshold: [0, 0.05, 0.25, 0.5, 0.75] });

    // ---------- hands ----------
    const held = new Set();
    const arrows = () => { kit.keys.x = kit.keys.y = 0; held.forEach((n) => { if (ARROWS[n]) { kit.keys.x += ARROWS[n][0]; kit.keys.y += ARROWS[n][1]; } }); };
    kit.place = (e) => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
    listen(canvas, 'keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || !playing() || paused) return;
      if (e.key === 'Escape') { pause(); return; }
      if (!ARROWS[e.key] && e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      kit.wake();
      if (e.repeat) return;
      held.add(e.key); arrows();
      if (hooks.key) hooks.key(e.key, true);
    });
    const up = (e) => { if (held.delete(e.key)) { arrows(); if (hooks.key) hooks.key(e.key, false); } };
    listen(window, 'keyup', up);
    listen(canvas, 'blur', () => { Array.from(held).forEach((n) => up({ key: n })); });
    ['pointerdown', 'pointermove'].forEach((n) => listen(canvas, n, () => { if (playing()) kit.wake(); }));
    listen(canvas, 'webglcontextlost', () => box.dispatchEvent(new CustomEvent('game:lost')));
    listen(canvas, 'contextmenu', (e) => { if (playing()) e.preventDefault(); });

    // ---------- begin and end ----------
    Object.defineProperty(kit, 'mode', { get: () => mode, set: (v) => { mode = v; lastInput = clock; box.classList.toggle('is-live', playing()); wake(); } });
    Object.defineProperty(kit, 'time', { get: () => clock });
    const observer = new ResizeObserver(size);
    kit.use = (w) => { world = w; };
    kit.start = () => {                              // also for playing again
      effects = []; waits = []; kit.score = 0;
      part('hud').hidden = false;
      kit.steps(-1);
      kit.panel('');
      hooks.start();
      canvas.focus({ preventScroll: true });
      show();
      kit.wake();
    };
    listen(part('again'), 'click', kit.start);
    kit.ready = () => { observer.observe(canvas); watcher.observe(box); size(); };
    kit.close = () => {
      closed = true;
      window.cancelAnimationFrame(frame);
      off.abort(); observer.disconnect(); watcher.disconnect();
      if (sound) sound.ac.close();
      speaker.setAttribute('aria-pressed', 'false');
      world.close();
      canvas.remove(); over.remove();
      box.classList.remove('is-live', 'is-paused', 'has-panel');
      part('hud').hidden = true; part('card').hidden = true;
    };
    kit.pause = pause;
    kit.resume = resume;
    // for the checks in for-claude/scripts only: it moves the clock without the screen
    kit.look = { step: (n) => { for (let i = 0; i < n; i += 1) step(1 / 60); }, frames: () => frames, isDrawing: () => frame !== 0, isPaused: () => paused, paint: () => paint(0) };
    return kit;
  }

  window.DenteGameKit = { create: create };
})();
