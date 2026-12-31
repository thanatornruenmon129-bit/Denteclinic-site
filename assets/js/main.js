// Dente Clinic — Phase 0. Classic script (loaded with defer), wrapped in an IIFE.
// No type="module", no import/export: Chrome blocks modules on file:// (plan Global Constraints).
// Task 4 adds initCarousels().
(function () {
  'use strict';

  var root = document.documentElement;

  /** ?cta=a previews CTA Option A (MASTER §3.2.4). Without JS, or without the param, Option B shows. */
  function initCtaPreview() {
    var params = new URLSearchParams(window.location.search);
    if (params.get('cta') === 'a') {
      root.dataset.cta = 'a';
    }
  }

  /** Mobile menu (MASTER §6.2.1 rule 4): aria-expanded, Escape closes, focus moves in and returns. */
  function initMenu() {
    var toggle = document.querySelector('.menu-toggle');
    if (!toggle) return;
    var nav = document.getElementById(toggle.getAttribute('aria-controls'));
    if (!nav) return;
    var desktop = window.matchMedia('(min-width: 1024px)');

    function isOpen() {
      return toggle.getAttribute('aria-expanded') === 'true';
    }

    function setOpen(open, returnFocus) {
      toggle.setAttribute('aria-expanded', String(open));
      if (open) {
        root.dataset.menu = 'open';
        // the first link that shows: the language link stands here only where the header row has no room for it (Task 11)
        Array.prototype.some.call(nav.querySelectorAll('a'), function (link) {
          if (link.offsetWidth) link.focus();
          return link.offsetWidth > 0;
        });
      } else {
        delete root.dataset.menu;
        if (returnFocus) toggle.focus();
      }
    }

    toggle.addEventListener('click', function () {
      setOpen(!isOpen(), false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && isOpen()) {
        setOpen(false, true);
      }
    });

    nav.addEventListener('click', function (event) {
      if (isOpen() && event.target.closest('a')) setOpen(false, false);
    });

    // Tab past the last item would otherwise focus page content hidden under the open panel (SC 2.4.11; Task 7M).
    // Only a move to another focusable element closes it: back to the menu button keeps it open.
    nav.addEventListener('focusout', function (event) {
      var next = event.relatedTarget;
      if (isOpen() && next && next !== toggle && !nav.contains(next)) setOpen(false, false);
    });

    desktop.addEventListener('change', function (event) {
      if (event.matches && isOpen()) setOpen(false, false);
    });

    // From 1024 the button shows by a rem container query (text size, not only width): when it hides, the menu closes,
    // so it never comes back open or reports aria-expanded="true" on a hidden button (P1-A3).
    if ('ResizeObserver' in window) new ResizeObserver(function () {
      if (isOpen() && !toggle.offsetWidth) setOpen(false, false);
    }).observe(toggle);
  }

  /**
   * Carousels (MASTER §6.2.8): the track is a native scroll-snap list that works without JS.
   * JS only adds the arrows: one card per press, aria-disabled at the ends, arrows shown only
   * when the track overflows. Scrolling is instant: smooth scrolling is a Phase 2 motion hook
   * (MASTER §7.7), so prefers-reduced-motion is respected by construction.
   */
  function initCarousels() {
    var carousels = document.querySelectorAll('[data-carousel]');
    Array.prototype.forEach.call(carousels, function (carousel) {
      var track = carousel.querySelector('.carousel__track');
      var prev = carousel.querySelector('.carousel__prev');
      var next = carousel.querySelector('.carousel__next');
      if (!track || !prev || !next) return;

      function cardStep() {
        var item = track.querySelector('li');
        if (!item) return track.clientWidth;
        var gap = parseFloat(window.getComputedStyle(track).columnGap) || 0;
        return item.getBoundingClientRect().width + gap;
      }

      function update() {
        var maxScroll = track.scrollWidth - track.clientWidth;
        var overflows = maxScroll > 1;
        prev.hidden = !overflows;
        next.hidden = !overflows;
        prev.setAttribute('aria-disabled', String(track.scrollLeft <= 1));
        next.setAttribute('aria-disabled', String(track.scrollLeft >= maxScroll - 1));
      }

      function go(direction, button) {
        if (button.getAttribute('aria-disabled') === 'true') return;
        track.scrollBy({ left: direction * cardStep(), behavior: 'auto' });
      }

      prev.addEventListener('click', function () { go(-1, prev); });
      next.addEventListener('click', function () { go(1, next); });
      track.addEventListener('scroll', update, { passive: true });
      if ('ResizeObserver' in window) new ResizeObserver(update).observe(track);
      else window.addEventListener('resize', update);
      update();
    });
  }

  /**
   * First visit journey path (Task 8C, MASTER v1.15 §5.2.2): one dotted path from circle 1 past circle 2 to an arrow
   * next to circle 3, written from the measured circles so it follows the layout (side by side or stacked).
   * Each leg is a gentle S-curve (≤ 4px off the axis), 11px clear of the discs. Decoration only: no JS, no path.
   */
  function initStepsPath() {
    var svg = document.querySelector('.steps__path');
    var line = svg && svg.querySelector('.steps__path-line');
    var steps = document.querySelector('.steps');
    if (!line || !steps) return;
    var nums = steps.querySelectorAll('.step__art');   /* P2-A2: the discs with the drawings */
    if (nums.length < 2) return;
    var CLEAR = 11;   /* clear of the paper shape behind each disc */
    var BELOW = 6;    /* under a disc the shape hardly shows */
    var WOBBLE = 13;   /* max control-point offset (leg / 6 on short legs, almost straight under 60px: the arrow needs a calm end); the curve strays 0.29 × this (≤ 4px) off the axis */

    function r1(v) { return Math.round(v * 10) / 10; }

    function draw() {
      var o = svg.getBoundingClientRect();
      var c = Array.prototype.map.call(nums, function (n) {
        var q = n.getBoundingClientRect();
        return { x: q.left - o.left + q.width / 2, y: q.top - o.top + q.height / 2, r: q.width / 2 };
      });
      var side = Math.abs(c[0].y - c[1].y) < 1;
      var d = '';
      for (var i = 0; i < c.length - 1; i++) {
        var a = c[i], b = c[i + 1];
        var leg = side ? (b.x - b.r) - (a.x + a.r) - 2 * CLEAR : (b.y - b.r) - (a.y + a.r) - CLEAR - BELOW;
        var h = Math.min(WOBBLE, leg / (leg < 60 ? 14 : 6)) * (i % 2 ? -1 : 1);
        if (side) {
          var x1 = a.x + a.r + CLEAR, x2 = b.x - b.r - CLEAR, lx = (x2 - x1) / 3;
          d += 'M' + r1(x1) + ' ' + r1(a.y) + 'C' + r1(x1 + lx) + ' ' + r1(a.y - h) + ' ' + r1(x1 + 2 * lx) + ' ' + r1(a.y + h) + ' ' + r1(x2) + ' ' + r1(a.y);
        } else {
          var y1 = a.y + a.r + BELOW, y2 = b.y - b.r - CLEAR, ly = (y2 - y1) / 3;
          d += 'M' + r1(a.x) + ' ' + r1(y1) + 'C' + r1(a.x + h) + ' ' + r1(y1 + ly) + ' ' + r1(a.x - h) + ' ' + r1(y1 + 2 * ly) + ' ' + r1(a.x) + ' ' + r1(y2);
        }
      }
      line.setAttribute('d', d);
      ends = c.map(function (q) { return side ? q.x - q.r : q.y - q.r; });
      across = side;
      if (tip !== null) reveal();
    }

    /* P2-A2 (MASTER §5.2.2): the path draws itself as the visitor scrolls and never goes back; a disc jumps a little when
       the path arrives. Reduced motion: the whole path at once. */
    var ends = [], across = false, tip = null, asked = false;
    var items = steps.children;
    function reveal() {
      asked = false;
      var o = svg.getBoundingClientRect(), vh = window.innerHeight;
      /* side by side: from the row 85 % down the window to 45 %; stacked: the tip stays 68 % down the window */
      var to = across ? (0.85 * vh - o.top) / (0.4 * vh) * o.width : 0.68 * vh - o.top;
      if (window.scrollY + vh >= document.documentElement.scrollHeight - 2) to = o.width + o.height;   /* the end of the page: nothing more to wait for */
      tip = Math.max(tip, Math.min(to, across ? o.width : o.height));
      svg.style.clipPath = across ? 'inset(-20px ' + r1(o.width - tip) + 'px -20px -20px)' : 'inset(-20px -20px ' + r1(o.height - tip) + 'px -20px)';
      for (var i = 0; i < ends.length; i++) if (tip >= ends[i] - 4) items[i].classList.add('is-reached');
      if (tip < ends[ends.length - 1]) return;
      tip = null;
      svg.style.clipPath = '';
      window.removeEventListener('scroll', ask);
    }
    function ask() { if (!asked && tip !== null) { asked = true; window.requestAnimationFrame(reveal); } }
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      tip = 0;
      window.addEventListener('scroll', ask, { passive: true });
    }

    if ('ResizeObserver' in window) new ResizeObserver(draw).observe(steps);
    else window.addEventListener('resize', draw);
    draw();
  }

  /**
   * Promotions that ended after the last build (Task 5): the build leaves ended ones out, this covers the days until the
   * next build. The end day itself still counts, in Bangkok time (UTC+7, no summer time). None left: the promotions page
   * shows its empty state, the home drops the section. One left on the home: the single wide card, no carousel.
   */
  function initPromoExpiry() {
    var list = document.querySelector('[data-promo-list]');
    if (!list) return;
    var today = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
    var ended = Array.prototype.filter.call(list.querySelectorAll('[data-promo-end]'), function (item) {
      return item.getAttribute('data-promo-end') < today;
    });
    if (!ended.length) return;
    ended.forEach(function (item) { item.remove(); });

    var left = list.querySelectorAll('[data-promo]').length;
    if (!left) {
      var empty = document.querySelector('[data-promo-empty]');
      if (empty) empty.hidden = false;
      list.remove();
      return;
    }
    var first = list.querySelector('.promo-card');
    if (first) first.classList.add('promo-card--featured');
    var carousel = list.querySelector('[data-carousel]');
    if (carousel && left === 1) {
      // Task 6: "โปรเด่น" only beside another promotion: the ribbon and its hidden label go, the title names the card
      Array.prototype.forEach.call(first.querySelectorAll('.promo-ribbon, [id$="-featured"]'), function (e) { e.remove(); });
      first.setAttribute('aria-labelledby', first.querySelector('.promo-card__title').id);
      var solo = document.createElement('div');
      solo.className = 'promo-solo';
      solo.appendChild(first);
      carousel.replaceWith(solo);
    }
  }

  /** ?badges shows the "ตัวอย่าง" badges again (P2-A5, Pao: a clean preview). They are only not drawn; the marks stay in the page. */
  function initBadges() {
    if (new URLSearchParams(window.location.search).has('badges')) root.dataset.badges = '';
  }

  /** Questions slide open and shut (P2-A5). <details> does the work, also without this script; this only draws the way between the two
   *  states. It can be turned round at any moment and goes on from where it is. Reduced motion: opens at once, as the browser does it. */
  function initQuestions() {
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!Element.prototype.animate) return;
    document.querySelectorAll('.faq-item').forEach(function (item) {
      var body = item.querySelector('.faq-item__body'), running = [];
      function stop() { running.forEach(function (a) { a.onfinish = null; a.cancel(); }); running = []; }
      item.querySelector('summary').addEventListener('click', function (e) {
        if (calm.matches || !body) return;
        e.preventDefault();
        var opening = !item.open || item.classList.contains('is-closing');
        // where it stands now, also in the middle of the way
        var now = item.open ? window.getComputedStyle(body) : null, words = Array.prototype.slice.call(body.children);
        var from = now ? { height: body.getBoundingClientRect().height + 'px', paddingBlockEnd: now.paddingBlockEnd } : { height: '0px', paddingBlockEnd: '0px' };
        var seen = words.map(function (w) { var s = window.getComputedStyle(w); return now ? { opacity: s.opacity, transform: s.transform } : { opacity: 0, transform: 'translateY(-14px)' }; });
        stop();
        item.open = true;
        item.classList.toggle('is-closing', !opening);
        var full = body.getBoundingClientRect().height, time = Math.min(900, 380 + full * 1.5);
        var to = opening ? { height: full + 'px', paddingBlockEnd: window.getComputedStyle(body).paddingBlockEnd } : { height: '0px', paddingBlockEnd: '0px' };
        time *= opening ? 1 : 0.75;
        body.classList.add('is-sliding');
        words.forEach(function (w, i) {
          running.push(w.animate([seen[i], opening ? { opacity: 1, transform: 'none' } : { opacity: 0, transform: 'translateY(-8px)' }], { duration: time * (opening ? 0.9 : 0.6), easing: 'ease-out', fill: 'forwards' }));
        });
        var slide = body.animate([from, to], { duration: time, easing: 'cubic-bezier(0.3, 0.75, 0.25, 1)', fill: 'forwards' });
        running.push(slide);
        slide.onfinish = function () {
          if (!opening) item.open = false;
          item.classList.remove('is-closing');
          body.classList.remove('is-sliding');
          stop();
        };
      });
    });
  }

  /** /faq/#<id> opens its question (Task 8b). Without JS the browser still goes to the closed question. */
  function initQuestionLink() {
    function openFromAddress() {
      var item = document.getElementById(window.location.hash.slice(1));   // the ids are plain letters, digits and "-"
      if (!item || !item.classList.contains('faq-item')) return;
      item.open = true;
      item.scrollIntoView();                     // below the sticky header: scroll-padding (base.css)
    }
    window.addEventListener('hashchange', openFromAddress);
    openFromAddress();
  }

  /** Service drawings (P2-A2, MASTER §6.2.4): on touch screens each one moves once when it comes into view, one after another.
   *  With a mouse or the keyboard the styles do it alone (motion.css). Reduced motion: nothing moves. */
  function initServiceDrawings() {
    var items = document.querySelectorAll('.service-item');
    if (!items.length || !('IntersectionObserver' in window)) return;
    if (!window.matchMedia('(hover: none)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var free = 0;                                  // when the next one may start
    var watch = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var item = entry.target;
        watch.unobserve(item);
        var now = performance.now(), at = Math.max(now, free);
        free = at + 170;
        window.setTimeout(function () { item.classList.add('is-playing'); }, at - now);
        window.setTimeout(function () { item.classList.remove('is-playing'); }, at - now + 1500);
      });
    }, { threshold: 0.7 });
    items.forEach(function (item) { watch.observe(item); });
  }

  /** /dentists/ (P2-A2, P2-A6): the stage fills itself from the list (dentists.js). If that did not work, the list shows again. */
  function initStageGuard() {
    window.addEventListener('load', function () {
      window.setTimeout(function () {
        var page = document.querySelector('.dentists');
        if (page && !page.classList.contains('is-ready')) page.classList.add('is-plain');
      }, 4000);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initCtaPreview();
    initPromoExpiry();                           // before the carousels: it may take one away
    initMenu();
    initCarousels();
    initStepsPath();
    initBadges();
    initQuestions();
    initQuestionLink();
    initStageGuard();
    initServiceDrawings();
  });
})();
