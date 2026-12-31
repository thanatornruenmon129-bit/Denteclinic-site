// Dentists page (Phase 2, P2-A6: the soft look). Classic script in an IIFE, asked for by /dentists/ only.
// All facts come from the plain list in the page (.dentist-list), which stays the page without JavaScript, in print and in forced
// colours. One person at a time: portraits, arrows, arrow keys, or a swipe on the person. Colours, shapes and timing: dentists.css.
(function () {
  'use strict';

  const root = document.querySelector('.dentists');
  const stage = root && root.querySelector('[data-stage]');
  if (!stage) return;
  const find = (sel) => stage.querySelector(sel);
  const who = find('.stage-who'), pick = find('.stage-pick'), card = find('.stage-card'), words = find('.stage-words'), steps = find('.stage-steps'), say = find('[data-say]');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const SVG = 'http://www.w3.org/2000/svg';
  const OUT = 440;                                  // ms: as long as .is-out in dentists.css, and a little more
  const PATIENCE = 1500;                            // ms: so long a change waits for its picture

  // ---------- the people, from the list ----------
  const people = Array.prototype.map.call(root.querySelectorAll('.dentist-card'), (li) => {
    const d = li.dataset;
    return {
      name: li.querySelector('.dentist-card__name').textContent.trim(), title: d.title, first: d.first, last: d.last, look: d.look,
      parts: d.parts ? d.parts.split(';;') : [], licence: d.licence, licenceLabel: li.querySelector('.dentist-card__licence .nowrap').textContent,
      picture: d.picture, face: d.face, ready: null,
    };
  });
  if (!people.length) return;
  const many = people.length > 1;

  // ---------- small helpers ----------
  const html = (tag, cls, into, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    if (into) into.appendChild(e);
    return e;
  };
  const drawing = (box, cls, d, into) => {
    const s = document.createElementNS(SVG, 'svg'), p = document.createElementNS(SVG, 'path');
    s.setAttribute('viewBox', box);
    s.setAttribute('class', cls);
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    p.setAttribute('d', d);
    s.appendChild(p);
    into.appendChild(s);
    return s;
  };
  const NOBODY = 'M360 150C450 150 500 220 494 318C490 400 450 462 414 480L416 540C520 566 612 604 640 720L652 1010L68 1010L80 720C108 604 200 566 304 540L306 480C270 462 230 400 226 318C220 220 270 150 360 150Z';
  const ICONS = {
    study: 'M2.5 9.500L12 5l9.500 4.500L12 14zM6.500 11.700V16c3 2.300 8 2.300 11 0v-4.300M21.500 9.500v5',
    tooth: 'M12 6.200C10.400 4.500 5.200 4 4.600 8.200c-.4 2.600.8 4.300 1.300 6.600.5 2.500.5 5.700 2 5.700 1.900 0 1.500-5 4.100-5s2.200 5 4.100 5c1.500 0 1.500-3.200 2-5.700.5-2.300 1.700-4 1.300-6.600C18.800 4 13.600 4.500 12 6.200z',
    card: 'M5.500 5h13A2.500 2.500 0 0 1 21 7.500v9a2.500 2.500 0 0 1-2.500 2.500h-13A2.500 2.500 0 0 1 3 16.500v-9A2.500 2.500 0 0 1 5.500 5zM6.700 10.700a2 2 0 1 0 4 0a2 2 0 1 0-4 0M5.800 16c.5-1.900 1.500-2.600 2.900-2.600s2.400.7 2.900 2.600M14.500 10H18M14.500 14H18',
  };

  // ---------- the words ----------
  // Words move to the next line whole; "|" is a further place where a line may break.
  function spread(text, into) {
    text.split(' ').forEach((w, i) => {
      if (i) into.appendChild(document.createTextNode(' '));
      w.split('|').forEach((v) => html('span', 'stage-word', into, v));
    });
  }
  function fill(box, p) {
    box.replaceChildren();
    let k = 0;
    const later = (e) => { e.style.setProperty('--i', k); k += 1; return e; };
    const name = html('h2', 'stage-name', box);
    if (p.title) later(html('span', 'stage-title', name, p.title));
    const both = html('span', 'stage-names', name);
    later(html('span', '', both, p.first));
    if (p.last) { both.appendChild(document.createTextNode(' ')); later(html('span', '', both, p.last)); }
    const facts = html('ul', 'stage-facts', box);
    facts.setAttribute('role', 'list');
    const fact = (icon) => { const li = later(html('li', '', facts)); drawing('0 0 24 24', 'stage-icon', ICONS[icon], li); return html('span', '', li); };
    p.parts.forEach((t, i) => spread(t, fact(i || t.indexOf('ทันตกรรมทั่วไป') === 0 ? 'tooth' : 'study')));
    const licence = fact('card');
    html('small', 'stage-word', licence, p.licenceLabel);
    licence.appendChild(document.createTextNode(' '));
    html('span', 'stage-word', licence, p.licence);
  }
  // The longest name decides the size of all, the tallest card the height of all: nothing jumps from one dentist to the next.
  function measure() {
    const pen = document.createElement('canvas').getContext('2d'), wide = (t) => pen.measureText(t).width / 100;
    pen.font = '600 100px ' + window.getComputedStyle(card).fontFamily;
    card.style.setProperty('--long', Math.max.apply(null, people.map((p) => Math.max(wide(p.first), wide(p.last)))) + 0.05);
    card.style.setProperty('--both', Math.max.apply(null, people.map((p) => wide(p.first) + wide(p.last))) + 0.4);
    const probe = html('div', 'stage-words stage-words--probe', card);
    const tall = Math.max.apply(null, people.map((p) => { fill(probe, p); return probe.getBoundingClientRect().height; }));
    probe.remove();
    words.style.minBlockSize = Math.ceil(tall) + 'px';
  }

  // ---------- the person ----------
  // Resolves when the picture can be drawn at once (or cannot be had: then the silhouette stands in).
  function ready(p) {
    if (!p.picture) return Promise.resolve();
    if (!p.ready) {
      const img = new Image();
      img.src = p.picture;
      p.ready = img.decode().catch(() => { p.ready = null; });
    }
    return p.ready;
  }
  function figure(p) {
    const f = html('div', 'stage-pic');
    const nobody = () => { f.replaceChildren(); drawing('0 0 720 960', 'stage-nobody', NOBODY, f); };
    if (!p.picture) { nobody(); return f; }
    const img = html('img', '', f);
    img.alt = p.name;
    img.width = 730;
    img.height = 900;
    img.draggable = false;
    img.addEventListener('error', nobody);
    img.src = p.picture;
    return f;
  }

  // ---------- the change ----------
  let cur = 0, shown = -1, turn = 0, told = 0;
  // now: at once, without a word to screen readers (the first one)
  function show(i, way, now) {
    const p = people[i], still = now || calm.matches;
    shown = i;
    stage.dataset.look = p.look;
    const next = figure(p);
    who.querySelectorAll('.stage-pic').forEach((old) => {
      if (still) { old.remove(); return; }
      old.style.setProperty('--way', way);
      old.classList.remove('is-pre');
      old.classList.add('is-out');
      old.setAttribute('aria-hidden', 'true');
      window.setTimeout(() => old.remove(), OUT);
    });
    next.style.setProperty('--way', way);
    if (!still) next.classList.add('is-pre');
    who.appendChild(next);
    if (!still) window.setTimeout(() => next.classList.remove('is-pre'), 60);
    fill(words, p);
    words.classList.toggle('is-new', !still);
  }
  function press(i) {
    Array.prototype.forEach.call(pick.children, (b, k) => b.setAttribute('aria-pressed', String(k === i)));
  }
  // The portrait answers at once. Person, words and colours change together as soon as the picture is there; of several quick presses only
  // the last one counts.
  function go(to, quiet) {
    const n = people.length, i = (to + n) % n;
    if (i === cur) return;
    const way = to > cur ? 1 : -1, mine = turn += 1;
    cur = i;
    press(i);
    Promise.race([ready(people[i]), new Promise((r) => window.setTimeout(r, PATIENCE))]).then(() => {
      if (mine === turn && shown !== i) show(i, way, false);
    });
    window.clearTimeout(told);
    say.textContent = '';
    if (!quiet) told = window.setTimeout(() => { say.textContent = people[i].name; }, 500);
  }

  // ---------- portraits, arrows, keys, swipe ----------
  let seen = true;
  function controls() {
    pick.style.setProperty('--people', people.length);
    people.forEach((p, i) => {
      const b = html('button', '', pick);
      b.type = 'button';
      b.setAttribute('aria-label', p.name);
      const face = html('span', 'stage-face', b);
      face.dataset.look = p.look;
      if (p.face) {
        const img = html('img', '', face);
        img.alt = '';
        img.width = img.height = 192;
        img.decoding = 'async';
        img.fetchPriority = 'low';
        img.src = p.face;
      } else drawing('60 90 600 600', 'stage-nobody', NOBODY, face);
      // the button says its own name when it has the focus: no second announcement
      b.addEventListener('click', () => go(i, document.activeElement === b));
    });
    press(cur);
    steps.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(cur + Number(b.dataset.step)); });
    document.addEventListener('keydown', (e) => {
      const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key], on = document.activeElement;
      if (!way || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !seen || !(on === document.body || stage.contains(on))) return;
      e.preventDefault();
      go(cur + way, pick.contains(on));
      if (pick.contains(on)) pick.children[cur].focus();
    });
    // a swipe sideways on the person; up and down stays with the page (touch-action: pan-y)
    let from = null;
    who.addEventListener('pointerdown', (e) => { from = e.isPrimary ? [e.clientX, e.clientY] : null; });
    window.addEventListener('pointercancel', () => { from = null; });
    window.addEventListener('pointerup', (e) => {
      if (!from) return;
      const x = e.clientX - from[0], y = e.clientY - from[1];
      from = null;
      if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.3) go(cur + (x < 0 ? 1 : -1));
    });
  }

  // ---------- petals: the same few at every visit ----------
  function petals() {
    const into = find('.stage-petals');
    let s = 77;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 13; i++) {
      const k = (i * 5) % 13;                       // spread over the width, also when a phone shows only the first eight
      const p = drawing('0 0 20 20', '', 'M10 1c5 3 7.500 8 5 13-1 2.500-3 4-5 5-2-1-4-2.500-5-5C2.500 9 5 4 10 1z', into), d = 15 + r() * 13;
      Object.entries({ '--x': (4 + k * 7.6 + r() * 4).toFixed(1) + '%', '--y': (4 + r() * 46).toFixed(1) + '%', '--s': (11 + r() * 13).toFixed(0) + 'px',
        '--r': (r() * 360).toFixed(0) + 'deg', '--d': d.toFixed(1) + 's', '--at': (-r() * d).toFixed(1) + 's' }).forEach((v) => p.style.setProperty(v[0], v[1]));
    }
  }

  // ---------- start ----------
  measure();
  show(0, 1, true);
  if (many) controls(); else root.classList.add('is-alone');
  petals();
  root.classList.add('is-ready');
  let width = card.clientWidth, height = window.innerHeight;
  const again = () => { width = card.clientWidth; height = window.innerHeight; measure(); };
  const check = () => { if (card.clientWidth !== width || Math.abs(window.innerHeight - height) > 120) again(); };   // not for the address bar of a phone
  new ResizeObserver(check).observe(root);
  window.addEventListener('resize', check);
  if (document.fonts) document.fonts.ready.then(again);
  const rest = () => root.classList.toggle('is-away', !seen || document.hidden);
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; rest(); }).observe(stage);
  document.addEventListener('visibilitychange', rest);
  // the other pictures after the first page is there
  const others = () => people.forEach(ready);
  if (many) { if (document.readyState === 'complete') others(); else window.addEventListener('load', others); }
})();
