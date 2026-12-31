// The teeth on the wire (Phase 2, P2-A9). Classic script, joined to braces.js by the build; only the first lines do anything while the switch "elastics" in services.json is off.
// A press gives the elastic the next of four colours; the tooth shakes softly and takes the wire with it. The wire of a row is one line: while a tooth
// shakes, the line is drawn through it as a plucked string, and the other teeth of the row ride on it. It draws only while something moves.
// Reduced motion: the colour changes, nothing shakes. Without this script the teeth are pictures.
(function () {
  'use strict';
  const body = document.querySelector('[data-waits]'), whole = () => { if (body) body.removeAttribute('data-waits'); };   // see service-paper.css
  // the model above asks for its files at the first quiet moment after loading (braces.js); this takes the next one
  const quiet = () => (window.requestIdleCallback ? window.requestIdleCallback(whole, { timeout: 2000 }) : window.setTimeout(whole, 400));
  const soon = () => window.requestAnimationFrame(() => window.requestAnimationFrame(quiet));
  if (document.readyState === 'complete') soon(); else window.addEventListener('load', soon);
  const list = document.querySelector('[data-elastics]');
  if (!list) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const UNIT = 400;                                    // a tooth is 400 units wide in its drawing, the wire counts in the same units
  const REACH = 430;                                   // how far a pull is felt along the wire
  const teeth = Array.from(list.querySelectorAll('.tooth')).map((box) => ({
    box, parts: box.querySelectorAll('.tooth__back, .tooth__over, .step__num'), wire: box.querySelector('.tooth__wire'), colour: box.classList.contains('elastic-2') ? 2 : 1, y: 0, vy: 0, turn: 0, vt: 0, x: 0,
  }));
  let rows = [], frame = 0, last = 0, spare = 0;

  function measure() {                                 // which teeth share a wire now, and where they hang on it
    rows = [];
    teeth.forEach((t) => {
      if (getComputedStyle(t.wire).display !== 'none') rows.push({ wire: t.wire.querySelectorAll('path'), left: t.box.getBoundingClientRect(), teeth: [] });
      const row = rows[rows.length - 1], r = t.box.getBoundingClientRect();
      t.x = (r.left - row.left.left) / r.width * UNIT;
      t.scale = r.width / UNIT;
      row.teeth.push(t);
    });
  }
  const pull = (row, x) => row.teeth.reduce((sum, t) => { const d = (x - t.x) / REACH; return sum + t.y * Math.exp(-d * d); }, 0);

  function draw() {
    rows.forEach((row) => {
      const still = row.teeth.every((t) => !t.y && !t.turn);
      const x0 = row.teeth[0].x - 3 * REACH, x1 = row.teeth[row.teeth.length - 1].x + 3 * REACH;
      let line = 'M-20000 0';
      if (!still) for (let x = x0; x <= x1; x += 45) line += 'L' + x.toFixed(0) + ' ' + pull(row, x - 184).toFixed(2);
      line += 'L20000 0';
      row.wire.forEach((path, i) => { path.setAttribute('d', still ? 'M-20000 ' + (i === 2 ? 7.2 : 0) + 'H20000' : line); path.setAttribute('transform', !still && i === 2 ? 'translate(0 7.2)' : ''); });
      row.teeth.forEach((t) => {
        const move = still ? '' : 'translateY(' + (pull(row, t.x) * t.scale).toFixed(2) + 'px) rotate(' + t.turn.toFixed(3) + 'deg)';
        t.parts.forEach((p) => { p.style.transform = move; });
      });
    });
  }

  function step(now) {
    spare += Math.min(0.05, (now - last) / 1000);
    last = now;
    for (; spare > 0; spare -= 1 / 240) {
      teeth.forEach((t) => {
        t.vy += (-1500 * t.y - 13 * t.vy) / 240; t.y += t.vy / 240;
        t.vt += (-900 * t.turn - 11 * t.vt) / 240; t.turn += t.vt / 240;
      });
    }
    const moving = teeth.some((t) => Math.abs(t.y) + Math.abs(t.vy) / 40 > 0.12 || Math.abs(t.turn) + Math.abs(t.vt) / 30 > 0.02);
    if (!moving) teeth.forEach((t) => { t.y = 0; t.vy = 0; t.turn = 0; t.vt = 0; });
    draw();
    frame = moving ? window.requestAnimationFrame(step) : 0;
  }

  teeth.forEach((t, i) => {
    t.box.querySelector('.tooth__press').addEventListener('click', () => {
      t.box.classList.remove('elastic-' + t.colour);
      t.colour = t.colour % 4 + 1;
      t.box.classList.add('elastic-' + t.colour);
      if (calm.matches) return;
      if (!frame) { measure(); last = performance.now(); spare = 0; frame = window.requestAnimationFrame(step); }
      t.vy = Math.min(900, t.vy + 800);                // quick presses add up to a limit, so the tooth never leaves its place
      t.vt = Math.max(-130, Math.min(130, t.vt + (i % 2 ? -105 : 105)));
    });
  });
  window.addEventListener('resize', () => { if (frame) measure(); });
}());
