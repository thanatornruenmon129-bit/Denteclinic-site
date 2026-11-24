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

    desktop.addEventListener('change', function (event) {
      if (event.matches && isOpen()) setOpen(false, false);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initCtaPreview();
    initMenu();
  });
})();
