// Layout assertions that need a real browser (the Node checks cannot measure layout).
// Run with Playwright MCP: browser_run_code_unsafe { filename: "for-claude/scripts/layout-check.playwright.js" }
// Needs the local server on http://127.0.0.1:8123/. Returns a PASS/FAIL report string.
// Method (Pao, Task 5): every width below 768 runs in mobile emulation (isMobile + hasTouch,
// overlay scrollbars) so results match a real phone; 768 and up run in desktop Chromium.
async (page) => {
  const BASE = 'http://127.0.0.1:8123/';
  const lines = [];
  let failures = 0;
  const check = (ok, msg) => { lines.push(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) failures++; };

  const measure = (p) => p.evaluate(() => {
    const lineCount = (el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
    const h1 = document.querySelector('h1');
    const bar = document.querySelector('.action-bar');
    const barVisible = getComputedStyle(bar).display !== 'none';
    const whyImg = document.querySelector('.why__media .ph-img').getBoundingClientRect();
    const containers = [...document.querySelectorAll('.container')].map((c) => c.getBoundingClientRect());
    const widest = Math.max(...containers.map((b) => b.width));
    // centre within the content width (desktop Chromium reserves a classic scrollbar inside innerWidth)
    const cw = document.documentElement.clientWidth;
    const centred = containers.every((b) => Math.abs(b.left - (cw - b.right)) <= 1);
    // html/body use overflow-x: clip (Task 6), so scrollWidth can no longer reveal overflow on its own:
    // find any element reaching past the content width that is not inside a scroll/clip container.
    const inScroller = (el) => { for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) { if (['auto', 'scroll', 'hidden', 'clip'].includes(getComputedStyle(n).overflowX)) return true; } return false; };
    const overflowing = [...document.body.querySelectorAll('*')].filter((e) => {
      const b = e.getBoundingClientRect();
      return b.width > 0 && (b.right > cw + 1 || b.left < -1) && !inScroller(e) && !e.closest('.skip-link, .visually-hidden') && getComputedStyle(e).position !== 'fixed';
    }).map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`);
    return {
      overflowing,
      vw: innerWidth,
      h1Lines: lineCount(h1),
      h1Px: +parseFloat(getComputedStyle(h1).fontSize).toFixed(1),
      scrollOk: document.documentElement.scrollWidth <= innerWidth,
      headerH: +document.querySelector('.site-header').getBoundingClientRect().height.toFixed(1),
      barH: barVisible ? +bar.getBoundingClientRect().height.toFixed(1) : null,
      titleLines: [...document.querySelectorAll('.section-head__title > span')].map(lineCount),
      articleTitleLines: [...document.querySelectorAll('.article-card h3')].map(lineCount),
      whyRatio: +(whyImg.width / whyImg.height).toFixed(2),
      containerMax: Math.round(widest),
      containersCentred: centred,
    };
  });

  // Scroll to the very bottom: the footer's last line must sit fully above the action bar,
  // and its last link must be focusable without being covered.
  const footerEnd = (p) => p.evaluate(async () => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const bar = document.querySelector('.action-bar');
    const barTop = getComputedStyle(bar).display === 'none' ? innerHeight : bar.getBoundingClientRect().top;
    const footer = document.querySelector('.site-footer');
    const leaves = [...footer.querySelectorAll('*')].filter((e) => !e.children.length && e.textContent.trim() && e.getBoundingClientRect().height > 0);
    const last = leaves.reduce((a, b) => (b.getBoundingClientRect().bottom > a.getBoundingClientRect().bottom ? b : a));
    const links = [...footer.querySelectorAll('a')];
    const lastLink = links[links.length - 1];
    lastLink.focus();
    const lr = lastLink.getBoundingClientRect();
    return { lastBottom: Math.round(last.getBoundingClientRect().bottom), barTop: Math.round(barTop), lastText: last.textContent.trim().slice(0, 20), linkVisible: lr.top >= 0 && lr.bottom <= barTop + 0.5, linkText: lastLink.textContent.trim() };
  });

  const assertAll = (m, label) => {
    check(m.h1Lines === 2, `${label}: H1 is 2 lines (got ${m.h1Lines}, ${m.h1Px}px)`);
    check(m.scrollOk, `${label}: no horizontal page scroll`);
    check(m.overflowing.length === 0, `${label}: no element overflows the viewport (${m.overflowing.slice(0, 3).join(', ') || 'none'})`);
    const maxHeader = m.vw >= 1024 ? 72 : 60;
    check(m.headerH <= maxHeader + 0.1, `${label}: header ${m.headerH}px ≤ ${maxHeader}px`);
    if (m.barH !== null) check(m.barH <= 64.1, `${label}: action bar ${m.barH}px ≤ 64px`);
    check(m.titleLines.every((n) => n === 1), `${label}: section titles 1 line each (${m.titleLines.join(',')})`);
    if (m.articleTitleLines.length) check(m.articleTitleLines.every((n) => n <= 2), `${label}: article titles ≤ 2 lines (${m.articleTitleLines.join(',')})`);
    const wantRatio = m.vw >= 768 && m.vw < 1024 ? 1.78 : 1.33;
    check(Math.abs(m.whyRatio - wantRatio) < 0.02, `${label}: Why photo ratio ${m.whyRatio} (want ${wantRatio})`);
    check(m.containerMax <= 1200 && m.containersCentred, `${label}: containers ≤ 1200px and centred (widest ${m.containerMax}px)`);
  };

  // ---------- Task 7A: decoration layer (MASTER §2.2.3, §5.2.2, §7.4) ----------
  // Accents are [data-decor] SVGs; blobs are .ph-img::before in .hero__media / .why__media; the wave is .hero::after.
  // Pseudo-element boxes are rebuilt from computed insets (resolved to px by the browser) and the host's padding box.
  const decorMeasure = (p) => p.evaluate(() => {
    const box = (r) => ({ left: r.left, top: r.top + scrollY, right: r.right, bottom: r.bottom + scrollY });
    const pseudo = (el, which) => {
      if (!el) return null;
      const s = getComputedStyle(el, which);
      if (s.content === 'none' || s.content === 'normal' || s.display === 'none') return null;
      const h = getComputedStyle(el), b = el.getBoundingClientRect();
      const pad = { left: b.left + parseFloat(h.borderLeftWidth), top: b.top + parseFloat(h.borderTopWidth), right: b.right - parseFloat(h.borderRightWidth), bottom: b.bottom - parseFloat(h.borderBottomWidth) };
      return box({ left: pad.left + parseFloat(s.left), top: pad.top + parseFloat(s.top), right: pad.right - parseFloat(s.right), bottom: pad.bottom - parseFloat(s.bottom) });
    };
    const shown = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).display !== 'none'; };
    const accents = [...document.querySelectorAll('[data-decor]')];
    const accentBoxes = accents.filter(shown).map((e) => ({ kind: e.dataset.decor, ...box(e.getBoundingClientRect()) }));
    const blobs = [
      { kind: 'hero-blob', b: pseudo(document.querySelector('.hero__media .ph-img'), '::before') },
      { kind: 'why-blob', b: pseudo(document.querySelector('.why__media .ph-img'), '::before') },
      { kind: 'wave', b: pseudo(document.querySelector('.hero'), '::after') },
    ];
    // text boxes: headings, paragraphs, links, list items, buttons, chips, and any element with its own text.
    // Exemption: the placeholder label inside a photo slot (the blob sits behind the slot by design).
    const texts = [...document.querySelectorAll('body *')].filter((e) => {
      // the fixed action bar has no fixed page position (its relation to content is covered by the focus tests)
      if (e.closest('[data-decor], .ph-img, .visually-hidden, script, style, svg, .action-bar')) return false;
      const ownText = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      return (ownText || e.matches('h1, h2, h3, p, a, li, button, .chip')) && shown(e);
    }).map((e) => ({ name: `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''}`, ...box(e.getBoundingClientRect()) }));
    const meets = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
    const dist = (a, b) => Math.hypot(Math.max(0, a.left - b.right, b.left - a.right), Math.max(0, a.top - b.bottom, b.top - a.bottom));
    const decor = [...accentBoxes, ...blobs.filter((x) => x.b).map((x) => ({ kind: x.kind, ...x.b }))];
    const hits = [];
    for (const d of decor) for (const t of texts) if (meets(d, t)) hits.push(`${d.kind}×${t.name}`);
    // fractional layout width: on scaled displays clientWidth is rounded down (e.g. 805 vs a 805.56px body)
    const cw = Math.max(document.documentElement.clientWidth, document.documentElement.getBoundingClientRect().width);
    const overflow = decor.filter((d) => d.left < -0.5 || d.right > cw + 0.5).map((d) => `${d.kind} [${Math.round(d.left)}…${Math.round(d.right)}]`);
    const cta = box(document.querySelector('.hero .btn-primary').getBoundingClientRect());
    const lead = box(document.querySelector('.hero__lead').getBoundingClientRect());
    const leadToCta = dist(lead, cta);
    const nearest = decor.filter((d) => d.kind !== 'wave' && d.kind !== 'why-blob').map((d) => ({ kind: d.kind, d: dist(d, cta) }));
    let maxInWindow = 0;
    for (const a of accentBoxes) maxInWindow = Math.max(maxInWindow, accentBoxes.filter((x) => x.top >= a.top && x.top < a.top + innerHeight).length);
    return {
      vw: innerWidth, accentsShown: accentBoxes.length, accentsTotal: accents.length,
      blobs: Object.fromEntries(blobs.map((x) => [x.kind, !!x.b])),
      hits: [...new Set(hits)], overflow, leadToCta: +leadToCta.toFixed(1),
      ctaDistances: nearest.map((n) => `${n.kind} ${n.d.toFixed(1)}`), ctaOk: nearest.every((n) => n.d >= leadToCta - 0.5),
      maxInWindow,
    };
  });
  const assertDecor = (d, label) => {
    check(d.blobs['hero-blob'] && d.blobs['why-blob'] && d.blobs.wave, `${label}: hero blob, Why blob and wave present (${JSON.stringify(d.blobs)})`);
    check(d.hits.length === 0, `${label}: no decoration overlaps text (${d.hits.slice(0, 4).join(', ') || 'none'})`);
    check(d.overflow.length === 0, `${label}: no decoration overflows the viewport (${d.overflow.join(', ') || 'none'})`);
    check(d.maxInWindow <= 3, `${label}: ≤ 3 accents in any viewport-height window (max ${d.maxInWindow})`);
    check(d.ctaOk, `${label}: decoration ≥ sub-copy distance from the CTA (sub-copy ${d.leadToCta}px; ${d.ctaDistances.join('; ')})`);
    if (d.vw < 768) check(d.accentsShown === 0, `${label}: hearts/sparkles hidden below 768px (shown ${d.accentsShown})`);
    else check(d.accentsShown === d.accentsTotal && d.accentsTotal === 4, `${label}: all 4 accents shown from 768px (shown ${d.accentsShown}/${d.accentsTotal})`);
  };

  const browser = page.context().browser();
  for (const w of [320, 360, 390]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    await p.goto(BASE);
    await p.evaluate(() => document.fonts.ready);
    assertAll(await measure(p), `${w} mobile`);
    assertDecor(await decorMeasure(p), `${w} mobile`);
    if (await p.$('.site-footer *')) {
      const f = await footerEnd(p);
      check(f.lastBottom <= f.barTop, `${w} mobile: footer last line ("${f.lastText}") bottom ${f.lastBottom} ≤ bar top ${f.barTop}`);
      check(f.linkVisible, `${w} mobile: last footer link "${f.linkText}" focusable and not covered`);
    }
    await ctx.close();
  }
  for (const w of [768, 820, 1024, 1440, 1920]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(BASE);
    await page.evaluate(() => document.fonts.ready);
    assertAll(await measure(page), `${w} desktop`);
    assertDecor(await decorMeasure(page), `${w} desktop`);
  }

  lines.push(failures ? `RESULT: FAIL (${failures})` : 'RESULT: PASS');
  return lines.join('\n');
}
