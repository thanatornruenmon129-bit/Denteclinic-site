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
        var first = nav.querySelector('a');
        if (first) first.focus();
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

  document.addEventListener('DOMContentLoaded', function () {
    initCtaPreview();
    initMenu();
    initCarousels();
  });
})();
