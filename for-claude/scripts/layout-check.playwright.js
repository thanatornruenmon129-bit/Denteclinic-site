// Layout assertions that need a real browser (the Node checks cannot measure layout).
// Run with Playwright MCP: browser_run_code_unsafe { filename: "for-claude/scripts/layout-check.playwright.js" }
// Needs the local server on http://127.0.0.1:8123/. Returns a PASS/FAIL report string.
// Since P1-A5 (Phase 1 Task 2a) the page under test is the BUILT site: `node build.mjs --preview`, then
// `node for-claude/scripts/serve.mjs` (serves dist/ at / and for-claude/ at /for-claude/ for the saved baselines).
// Since P1-A11 (Phase 1 Task 5) the home shows the active promotions of the data. The blocks before 9D check the carousel of
// four cards, so they run on the four-promotion fixture site: node for-claude/scripts/promo-fixtures.mjs, then
// node for-claude/scripts/serve.mjs 8123 for-claude/scratch/promo-4. Blocks 9D to 9H run on dist/.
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
    const whyImg = document.querySelector('.inside__pic .photo').getBoundingClientRect();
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
    // Task 7I: from 1024px the Why photo is full-bleed and full section height (its box is checked in the 7I block)
    if (m.vw < 1024) check(m.whyRatio >= 1.15 && m.whyRatio <= 2.15, `${label}: Why photo ratio ${m.whyRatio} (P2-A2b: a height, not a ratio: want 1.15–2.15; before 4:3 and 16:9)`);
    check(m.containerMax <= 1200 && m.containersCentred, `${label}: containers ≤ 1200px and centred (widest ${m.containerMax}px)`);
  };

  // ---------- Task 7A: decoration layer (MASTER §2.2.3, §5.2.2, §7.4) ----------
  // Accents are [data-decor] SVGs; blobs are .ph-img::before in .hero__media and the paper behind the clinic photo; the wave is .hero::after.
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
      { kind: 'hero-blob', b: pseudo(document.querySelector('.hero__media .photo'), '::before') },
      // Task 7I: the 7A Why blob (.photo::before) is replaced by the water edge's back layer, a real element
      // P2-A2b: the paper layer (.inside__back) is cut by a polygon: the box of what it shows, not of the element
      { kind: 'why-back', b: (() => { const e = document.querySelector('.inside__back'); if (!e || !(e.getBoundingClientRect().width > 0)) return null; const q = e.getBoundingClientRect(), v = [...getComputedStyle(e).clipPath.matchAll(/([\d.]+)% ([\d.]+)%/g)]; return box({ left: q.left, top: q.top, right: q.left + q.width * Math.max(...v.map((x) => x[1])) / 100, bottom: q.top + q.height * Math.max(...v.map((x) => x[2])) / 100 }); })() },
      { kind: 'wave', b: pseudo(document.querySelector('.hero'), '::after') },
    ];
    // text boxes: headings, paragraphs, links, list items, buttons, chips, and any element with its own text.
    // Exemption: the placeholder label inside a photo slot (the blob sits behind the slot by design).
    const texts = [...document.querySelectorAll('body *')].filter((e) => {
      // the fixed action bar has no fixed page position (its relation to content is covered by the focus tests)
      // P1-A13: a closed <details> keeps a layout box for its answer, over what follows it, but paints nothing
      if (e.closest('[data-decor], .ph-img, .visually-hidden, script, style, svg, .action-bar, details:not([open]) > :not(summary)')) return false;
      const ownText = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      return (ownText || e.matches('h1, h2, h3, p, a, li, button, .chip')) && shown(e);
    }).map((e) => ({ name: `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''}`, inPhoto: !!e.closest('.photo'), ...box(e.getBoundingClientRect()) }));
    const meets = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
    const dist = (a, b) => Math.hypot(Math.max(0, a.left - b.right, b.left - a.right), Math.max(0, a.top - b.bottom, b.top - a.bottom));
    const decor = [...accentBoxes, ...blobs.filter((x) => x.b).map((x) => ({ kind: x.kind, ...x.b }))];
    const hits = [];
    // a blob sits behind its photo by design, so the photo's own ตัวอย่าง badge is exempt for blobs (never for hearts/sparkles);
    // P1-A19: the same for the paper layer behind the reception photo, which has a badge now
    for (const d of decor) for (const t of texts) if (!(t.inPhoto && /blob|why-back/.test(d.kind)) && meets(d, t)) hits.push(`${d.kind}×${t.name}`);
    // fractional layout width: on scaled displays clientWidth is rounded down (e.g. 805 vs a 805.56px body)
    const cw = Math.max(document.documentElement.clientWidth, document.documentElement.getBoundingClientRect().width);
    const overflow = decor.filter((d) => d.left < -0.5 || d.right > cw + 0.5).map((d) => `${d.kind} [${Math.round(d.left)}…${Math.round(d.right)}]`);
    const cta = box(document.querySelector('.hero .btn-primary').getBoundingClientRect());
    const lead = box(document.querySelector('.hero__lead').getBoundingClientRect());
    const leadToCta = dist(lead, cta);
    const nearest = decor.filter((d) => d.kind !== 'wave' && d.kind !== 'why-back').map((d) => ({ kind: d.kind, d: dist(d, cta) }));
    let maxInWindow = 0;
    for (const a of accentBoxes) maxInWindow = Math.max(maxInWindow, accentBoxes.filter((x) => x.top >= a.top && x.top < a.top + innerHeight).length);
    return {
      vw: innerWidth, accentsShown: accentBoxes.length, accentsTotal: accents.length, heroAccents: accents.filter((e) => e.closest('.hero')).length,
      blobs: Object.fromEntries(blobs.map((x) => [x.kind, !!x.b])),
      hits: [...new Set(hits)], overflow, leadToCta: +leadToCta.toFixed(1),
      ctaDistances: nearest.map((n) => `${n.kind} ${n.d.toFixed(1)}`), ctaOk: nearest.every((n) => n.d >= leadToCta - 0.5),
      maxInWindow,
    };
  });
  const assertDecor = (d, label) => {
    // Task 7I: the Why back layer (paper under the water edge) at every width
    check(d.blobs['hero-blob'] && d.blobs['why-back'] && d.blobs.wave, `${label}: hero blob, Why back layer and wave present (${JSON.stringify(d.blobs)})`);
    check(d.hits.length === 0, `${label}: no decoration overlaps text (${d.hits.slice(0, 4).join(', ') || 'none'})`);
    check(d.overflow.length === 0, `${label}: no decoration overflows the viewport (${d.overflow.join(', ') || 'none'})`);
    check(d.maxInWindow <= 3, `${label}: ≤ 3 accents in any viewport-height window (max ${d.maxInWindow})`);
    check(d.ctaOk, `${label}: decoration ≥ sub-copy distance from the CTA (sub-copy ${d.leadToCta}px; ${d.ctaDistances.join('; ')})`);
    // Task 7C (spec): below 768 the 2 hero hearts show (sparkles hidden); 7A hid every accent there.
    // Task 8H (MASTER v1.19): the phone hiding below the hero is lifted: 2 hero hearts + the 5 header stickers (hero sparkle still hidden)
    // P1-A14 (Task 7b, MASTER v1.28): one hero heart + 2 header stickers (First visit, Contact), at every width
    if (d.vw < 768) check(d.accentsShown === 3 && d.accentsTotal === 3, `${label}: below 768px the hero heart + 2 header stickers show (8H; shown ${d.accentsShown}/${d.accentsTotal})`);
    // Task 7F (MASTER v1.4): + accents below the hero; Task 8A-2 (MASTER v1.9 R1): 3 in the hero + at most 6 below, all shown from 768px
    else check(d.accentsShown === d.accentsTotal && d.heroAccents === 1 && d.accentsTotal - d.heroAccents === 2, `${label}: all accents shown from 768px, 1 in the hero + 2 below (shown ${d.accentsShown}/${d.accentsTotal}, hero ${d.heroAccents})`);
  };

  // ---------- Task 7B: placeholder photos (CLS, weight, srcset choice, badge vs face) ----------
  // CLS observer is installed before navigation (init script) so load-time shifts are counted.
  const CLS_INIT = () => {
    window.__cls = 0; window.__shifts = []; window.__imgShift = 0;
    try {
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          if (e.hadRecentInput) continue;
          window.__cls += e.value;
          // a shift whose source is an image or a photo wrapper is image-caused (must never happen)
          if ((e.sources || []).some((s) => { const n = s.node && (s.node.nodeType === 1 ? s.node : s.node.parentElement); return n && (n.tagName === 'IMG' || n.closest('.photo')); })) window.__imgShift += e.value;
          window.__shifts.push({ v: +e.value.toFixed(4), src: (e.sources || []).map((s) => s.node && s.node.nodeName + (s.node.className ? '.' + String(s.node.className).split(' ')[0] : '')).join(',') });
        }
      }).observe({ type: 'layout-shift', buffered: true });
    } catch (err) { window.__clsError = String(err); }
  };
  const imageMeasure = (p) => p.evaluate(async () => {
    const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150))));
    // never hang: an image that does not load within 4 s is reported as not loaded (FAIL line), not awaited forever
    const loaded = (i) => (i.complete ? Promise.resolve() : Promise.race([new Promise((r) => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); }), new Promise((r) => setTimeout(r, 4000))]));
    await document.fonts.ready; await settle();
    const imgsDone = () => Promise.all([...document.querySelectorAll('.photo img:not([data-decor])')].filter((i) => i.loading !== 'lazy' || i.getBoundingClientRect().top < innerHeight).map(loaded));
    await imgsDone(); await settle();
    const res = () => performance.getEntriesByType('resource').filter((e) => /\/assets\/img\/.+\.webp/.test(e.name));
    const firstView = res().map((e) => ({ file: e.name.split('/').pop(), kb: +(e.encodedBodySize / 1024).toFixed(1) }));
    const clsFirstView = window.__cls;
    // scroll the whole page so every lazy image loads, then measure again
    // carousel cards off to the right never enter the viewport by vertical scrolling: sweep each track horizontally too
    const tracks = [...document.querySelectorAll('.carousel__track')];
    for (let y = 0; y <= document.documentElement.scrollHeight; y += Math.round(innerHeight * 0.6)) {
      window.scrollTo(0, y); await settle();
      for (const t of tracks) { const b = t.getBoundingClientRect(); if (b.bottom > 0 && b.top < innerHeight && t.scrollWidth > t.clientWidth) { t.scrollLeft = t.scrollWidth; await settle(); t.scrollLeft = 0; await settle(); } }
    }
    await Promise.all([...document.querySelectorAll('.photo img:not([data-decor])')].map(loaded));
    await settle();
    window.scrollTo(0, 0); await settle();
    const dpr = devicePixelRatio;
    const imgs = [...document.querySelectorAll('.photo img:not([data-decor])')].map((i) => {
      const card = i.closest('.promo-card, .article-card, .hero, .why');
      const kind = card ? (card.classList.contains('hero') ? 'hero' : card.classList.contains('why') ? 'why' : card.classList.contains('promo-card') ? 'promo' : 'article') : '?';
      const chosen = +((i.currentSrc.match(/-(\d+)\.webp/) || [])[1] || 0);
      const widths = i.srcset.split(',').map((s) => +s.trim().split(/\s+/)[1].replace('w', ''));
      const need = i.getBoundingClientRect().width * dpr;
      return { kind, file: i.currentSrc.split('/').pop(), rendered: +i.getBoundingClientRect().width.toFixed(1), chosen, enough: chosen >= need - 1 || chosen === Math.max(...widths), loaded: i.complete && i.naturalWidth > 0 };
    });
    // hero badge vs face (face + hands box in image coordinates, mapped through object-fit: cover + object-position)
    const hero = document.querySelector('.hero .photo img:not([data-decor])'), badge = document.querySelector('.hero .photo .sample-badge');
    let badgeClearOfFace = null;
    if (hero && badge) {
      const R = hero.getBoundingClientRect(), s = Math.max(R.width / hero.naturalWidth, R.height / hero.naturalHeight);
      const dw = hero.naturalWidth * s, dh = hero.naturalHeight * s;
      const [px, py] = getComputedStyle(hero).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
      const ox = R.left + (R.width - dw) * px, oy = R.top + (R.height - dh) * py;
      const face = { left: ox + 0.38 * dw, right: ox + 0.76 * dw, top: oy + 0.12 * dh, bottom: oy + 0.68 * dh };
      const b = badge.getBoundingClientRect();
      badgeClearOfFace = b.right <= face.left || b.left >= face.right || b.bottom <= face.top || b.top >= face.bottom;
    }
    // Task 7D: Why = owner's real reception photo. No badge rendered; the counter stays in view when cropped.
    // Counter box in image fractions (351626.jpg, measured by eye): x 0.34–0.89, y 0.51–0.94.
    const whyBlock = document.querySelector('.why .photo'), whyImg = whyBlock && whyBlock.querySelector('img:not([data-decor])');
    let why = null;
    if (whyImg) {
      const R = whyImg.getBoundingClientRect(), s = Math.max(R.width / whyImg.naturalWidth, R.height / whyImg.naturalHeight);
      const dw = whyImg.naturalWidth * s, dh = whyImg.naturalHeight * s;
      const op = getComputedStyle(whyImg).objectPosition;
      const [px, py] = op.split(' ').map((v) => parseFloat(v) / 100);
      const ox = R.left + (R.width - dw) * px, oy = R.top + (R.height - dh) * py;
      const c = { left: ox + 0.34 * dw, right: ox + 0.89 * dw, top: oy + 0.51 * dh, bottom: oy + 0.94 * dh };
      const vis = (Math.max(0, Math.min(c.right, R.right) - Math.max(c.left, R.left)) * Math.max(0, Math.min(c.bottom, R.bottom) - Math.max(c.top, R.top))) / ((c.right - c.left) * (c.bottom - c.top));
      why = { real: whyBlock.dataset.real === 'photo', waiting: whyBlock.dataset.ph === 'photo-signoff', badges: whyBlock.querySelectorAll('.sample-badge').length, ratio: +(R.width / R.height).toFixed(3), objectPosition: op, counterVisible: +vis.toFixed(3), counterTopIn: c.top >= R.top };
    }
    const all = res().map((e) => e.encodedBodySize);
    return {
      why,
      clsFirstView: +clsFirstView.toFixed(4), clsAfterScroll: +window.__cls.toFixed(4), imgShift: +window.__imgShift.toFixed(4), shifts: window.__shifts.slice(0, 4), clsError: window.__clsError || null,
      firstView, firstViewKb: +(firstView.reduce((a, b) => a + b.kb, 0)).toFixed(1), allKbAfterScroll: +(all.reduce((a, b) => a + b, 0) / 1024).toFixed(1),
      imgs, badgeClearOfFace, photos: document.querySelectorAll('.photo').length,
    };
  });
  const assertImages = (m, label) => {
    // P1-A14: 10 = the 9 of Phase 0 + the kids corner photo
    check(m.photos === 10, `${label}: 10 photos present (found ${m.photos})`);
    // Pao (Task 7B): total CLS must be 0.00 at 360 (phone) and 1440. Everywhere: no shift may come from an image.
    const detail = `first view ${m.clsFirstView}, after full scroll ${m.clsAfterScroll}${m.shifts.length ? '; ' + JSON.stringify(m.shifts) : ''}`;
    check(!m.clsError && m.imgShift === 0, `${label}: no layout shift caused by images (image CLS ${m.imgShift})`);
    if (label === '360 mobile' || label === '1440 desktop') check(!m.clsError && m.clsAfterScroll.toFixed(2) === '0.00', `${label}: total CLS 0.00 (${detail})`);
    else lines.push(`INFO  ${label}: total CLS ${m.clsAfterScroll.toFixed(4)} (${detail})`);
    check(m.imgs.length === 10 && m.imgs.every((i) => i.loaded), `${label}: all 10 images loaded after scrolling`);
    check(m.imgs.every((i) => i.enough), `${label}: srcset choice ≥ rendered width × DPR (${m.imgs.map((i) => `${i.kind} ${i.rendered}px→${i.chosen}w`).join('; ')})`);
    check(m.badgeClearOfFace === true, `${label}: hero ตัวอย่าง badge clear of the face`);
    const y = m.why || {};
    // P1-A19 (Pao): the photo is not signed off yet (clinic.json interior_photo_approved), so a preview shows one badge
    check(y.real === true && y.badges === 1 && y.waiting, `${label}: Why photo is the real photo (data-real="photo") with one ตัวอย่าง badge until it is signed off (badges ${y.badges})`);
    check(y.counterTopIn === true && y.counterVisible >= 0.85, `${label}: Why reception counter in view (${Math.round((y.counterVisible || 0) * 100)}% visible, top edge in: ${y.counterTopIn}; ratio ${y.ratio}, object-position ${y.objectPosition})`);
    lines.push(`INFO  ${label}: first view loads ${m.firstView.length} image file(s), ${m.firstViewKb} KB (${m.firstView.map((f) => `${f.file} ${f.kb}`).join(', ') || 'none'}); after full scroll ${m.allKbAfterScroll} KB`);
  };

  const browser = page.context().browser();
  for (const w of [320, 360, 390]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    await p.addInitScript(CLS_INIT);
    await p.goto(BASE);
    await p.evaluate(() => document.fonts.ready);
    assertAll(await measure(p), `${w} mobile`);
    assertDecor(await decorMeasure(p), `${w} mobile`);
    assertImages(await imageMeasure(p), `${w} mobile`);
    if (await p.$('.site-footer *')) {
      const f = await footerEnd(p);
      check(f.lastBottom <= f.barTop, `${w} mobile: footer last line ("${f.lastText}") bottom ${f.lastBottom} ≤ bar top ${f.barTop}`);
      check(f.linkVisible, `${w} mobile: last footer link "${f.linkText}" focusable and not covered`);
    }
    await ctx.close();
  }
  for (const w of [768, 820, 1024, 1440, 1920]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
    const dp = await ctx.newPage();
    await dp.addInitScript(CLS_INIT);
    await dp.goto(BASE);
    await dp.evaluate(() => document.fonts.ready);
    assertAll(await measure(dp), `${w} desktop`);
    assertDecor(await decorMeasure(dp), `${w} desktop`);
    assertImages(await imageMeasure(dp), `${w} desktop`);
    await ctx.close();
  }

  // ---------- Task 7C: frameless hero cut-out rising from the hero's bottom edge ----------
  // Widths per the plan: phones in mobile emulation (incl. landscape 740×360), desktop from 768.
  const T7C = [[320, 740, true], [360, 740, true], [390, 740, true], [740, 360, true], [768, 900, false], [1024, 900, false], [1440, 900, false], [1920, 900, false]];
  const heroMeasure = (p) => p.evaluate(async () => {
    await document.fonts.ready;
    const ph = document.querySelector('.hero .photo'), img = ph.querySelector('img:not([data-decor])'), hero = document.querySelector('.hero');
    if (!img.complete) await new Promise((r) => { img.addEventListener('load', r, { once: true }); setTimeout(r, 4000); });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const hb = hero.getBoundingClientRect(), ib = img.getBoundingClientRect();
    const waveH = parseFloat(getComputedStyle(hero, '::after').height) || 0;
    return {
      bg: getComputedStyle(ph).backgroundColor, radius: getComputedStyle(img).borderTopLeftRadius,
      imgBottom: ib.bottom + scrollY, heroBottom: hb.bottom + scrollY, waveH,
      waveTop: hb.bottom + scrollY - waveH, imgLeft: ib.left, imgRight: ib.right,
    };
  });
  // A hard horizontal edge above the wave = a row pair where ≥ 60 % of the image's columns step by > 25 luminance.
  // The screenshot (device pixels) is decoded in the page via <canvas>; band = the 40 CSS px ending 2 px above the wave top.
  const edgeScan = async (p, h) => {
    const top = Math.max(0, Math.round(h.waveTop - 42)), bottom = Math.round(h.waveTop - 2);
    const clip = { x: Math.max(0, Math.floor(h.imgLeft)), y: top, width: Math.floor(h.imgRight - Math.max(0, h.imgLeft)), height: bottom - top };
    const b64 = (await p.screenshot({ clip, fullPage: true })).toString('base64');
    return p.evaluate(async (src) => {
      const im = new Image(); im.src = src; await im.decode();
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data, L = (i) => 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      let worst = 0;
      for (let y = 0; y + 1 < c.height; y++) {
        let n = 0;
        for (let col = 0; col < c.width; col++) { const i = (y * c.width + col) * 4, j = ((y + 1) * c.width + col) * 4; if (Math.abs(L(i) - L(j)) > 25) n++; }
        worst = Math.max(worst, n / c.width);
      }
      return +worst.toFixed(3);
    }, 'data:image/png;base64,' + b64);
  };
  for (const [w, hgt, mobile] of T7C) {
    const label = `${w}×${hgt}${mobile ? ' mobile' : ''}`;
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: hgt }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: hgt } });
    const p = await ctx.newPage();
    await p.addInitScript(CLS_INIT);
    await p.goto(BASE);
    const h = await heroMeasure(p);
    check(/rgba\(0, 0, 0, 0\)|transparent/.test(h.bg) && h.radius === '0px', `${label}: hero-frameless (photo background ${h.bg}, img radius ${h.radius})`);
    check(h.imgBottom >= h.heroBottom - h.waveH - 0.5, `${label}: hero-bottom-bleed (img bottom ${h.imgBottom.toFixed(1)} ≥ hero bottom ${h.heroBottom.toFixed(1)} − wave ${h.waveH.toFixed(1)})`);
    const step = await edgeScan(p, h);
    check(step < 0.6, `${label}: hero-no-edge-pixels (worst row step covers ${Math.round(step * 100)}% of the image width; < 60%)`);
    const { cls, img } = await p.evaluate(async () => { await new Promise((r) => setTimeout(r, 300)); return { cls: window.__cls, img: window.__imgShift }; });
    // Pao (2026-11-28, Task 7C): 0.00 required at every phone width, 1440 and 1920; image-caused CLS 0 everywhere.
    // 768–1024 only: the pre-existing font swap
    // (H1 wraps to 3 lines in the system Thai font, 2 in Kanit) is accepted and recorded as a known shift:
    // capped at 0.05 so it cannot grow unnoticed. Phase 1 item: fallback font metrics (size-adjust etc.) after the
    // client picks the font trio; then restore the cap to 0.00.
    if (!mobile && w >= 768 && w <= 1024) check(img === 0 && cls <= 0.05, `${label}: hero-cls ${cls.toFixed(4)} ≤ 0.05 (known font-swap shift, Phase 1 item; image part ${img})`);
    else check(cls.toFixed(2) === '0.00' && img === 0, `${label}: hero-cls CLS ${cls.toFixed(4)} = 0.00`);
    await ctx.close();
  }

  // ---------- Task 7C: paper-cut accents (one "Accent positions" CSS block) ----------
  // Keep-out zone (spec): x 30–80 %, y 5–75 % of the hero image box. Accents also stay off the hero text column,
  // CTAs, chips, the accent phrase and every ตัวอย่าง badge, are not clipped by the viewport, and (stricter than the
  // spec's box) never cover the girl herself: max alpha of the cut-out under each accent must stay ≤ 32.
  const accentMeasure = (p, zoom) => p.evaluate(async (zoom) => {
    if (zoom) document.documentElement.style.fontSize = zoom;   // browser text zoom: every rem scales
    await document.fonts.ready;
    const ph = document.querySelector('.hero .photo'), img = ph.querySelector('img:not([data-decor])');
    if (!img.complete) await new Promise((r) => { img.addEventListener('load', r, { once: true }); setTimeout(r, 4000); });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 100))));
    const R = img.getBoundingClientRect(), cw = document.documentElement.clientWidth;
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const k = img.naturalWidth / R.width;   // object-fit: contain, 4:3 file in a 4:3 box → the image fills the box
    const keep = { left: R.left + 0.3 * R.width, right: R.left + 0.8 * R.width, top: R.top + 0.05 * R.height, bottom: R.top + 0.75 * R.height };
    const meets = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
    const avoid = [['hero__text', document.querySelector('.hero__text')], ['accent-phrase', document.querySelector('.hero .accent-phrase')],
      ...[...document.querySelectorAll('.hero .btn')].map((e) => ['cta', e]), ...[...document.querySelectorAll('.hero .chip')].map((e) => ['chip', e]),
      ...[...document.querySelectorAll('.hero .sample-badge')].map((e) => ['badge', e])].map(([n, e]) => [n, e.getBoundingClientRect()]);
    const shown = (e) => { const b = e.getBoundingClientRect(); return getComputedStyle(e).display !== 'none' && b.width > 0; };
    const acc = [...document.querySelectorAll('.hero [data-decor]')].filter(shown).map((e) => {
      const b = e.getBoundingClientRect();
      const x0 = Math.max(0, Math.floor((b.left - R.left) * k)), y0 = Math.max(0, Math.floor((b.top - R.top) * k));
      const x1 = Math.min(c.width, Math.ceil((b.right - R.left) * k)), y1 = Math.min(c.height, Math.ceil((b.bottom - R.top) * k));
      let alpha = 0;
      if (x1 > x0 && y1 > y0) { const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data; for (let i = 3; i < d.length; i += 4) alpha = Math.max(alpha, d[i]); }
      return { cls: [...e.classList].find((x) => x.startsWith('decor-accent--')), kind: e.dataset.decor, w: e.offsetWidth /* own width, not the rotated bounding box */,
        keep: meets(b, keep), hits: avoid.filter(([, a]) => meets(b, a)).map(([n]) => n), clipped: b.left < -0.5 || b.right > cw + 0.5, alpha,
        rot: Math.abs(Math.round(Math.atan2(...(() => { const m = new DOMMatrix(getComputedStyle(e).transform === 'none' ? undefined : getComputedStyle(e).transform); return [m.b, m.a]; })()) * 180 / Math.PI)) };
    });
    const whySparkle = document.querySelector('.why [data-decor]');
    return { acc, whyShown: whySparkle ? shown(whySparkle) : null };
  }, zoom || null);
  const assertAccents = (m, label, wide) => {
    const hearts = m.acc.filter((a) => a.kind === 'heart'), sparkles = m.acc.filter((a) => a.kind === 'sparkle');
    // P1-A14 (Task 7b): one heart, no sparkle, at every width (was 2 hearts + 1 sparkle; phones 2 hearts)
    if (wide) check(hearts.length === 1 && sparkles.length === 0, `${label}: accent set ≥768 = 1 heart (shown ${hearts.length} + ${sparkles.length})`);
    else {
      check(hearts.length === 1 && sparkles.length === 0, `${label}: accent set <768 = 1 heart (shown ${hearts.length} + ${sparkles.length})`);
      check(hearts.every((a) => a.w >= 28 - 0.5 && a.w <= 36 + 0.5), `${label}: phone hearts 28–36px wide (${hearts.map((a) => a.w).join(', ')})`);
    }
    for (const a of m.acc) {
      check(!a.keep && a.hits.length === 0 && !a.clipped && a.alpha <= 32 && a.rot <= 20, `${label}: ${a.cls} clear (keep-out ${a.keep ? 'HIT' : 'clear'}; text/CTA/chips/phrase/badge ${a.hits.join('+') || 'clear'}; viewport ${a.clipped ? 'CLIPPED' : 'ok'}; girl alpha ${a.alpha} ≤ 32; rotation ${a.rot}° ≤ 20)`);
    }
  };
  const T7C_WIDE = [[768, 900], [1023, 900], [1024, 900], [1440, 900], [1920, 900], [1440, 900, '200%']];
  const T7C_PHONE = [[320, 740], [360, 740], [390, 740], [430, 740], [767, 740], [740, 360]];
  for (const [w, hgt, zoom] of T7C_WIDE) {
    const ctx = await browser.newContext({ viewport: { width: w, height: hgt } });
    const p = await ctx.newPage(); await p.goto(BASE);
    assertAccents(await accentMeasure(p, zoom), `${w}×${hgt}${zoom ? ' text ' + zoom : ''} accents`, true);
    await ctx.close();
  }
  for (const [w, hgt] of T7C_PHONE) {
    const ctx = await browser.newContext({ viewport: { width: w, height: hgt }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage(); await p.goto(BASE);
    assertAccents(await accentMeasure(p), `${w}×${hgt} mobile accents`, false);
    await ctx.close();
  }
  // forced colours: no accent and no blob visible (hearts, sparkles, both blobs, wave)
  for (const [w, hgt, mobile] of [[360, 740, true], [1440, 900, false]]) {
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: hgt }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: hgt } });
    const p = await ctx.newPage(); await p.emulateMedia({ forcedColors: 'active' }); await p.goto(BASE);
    const f = await p.evaluate(() => ({
      accents: [...document.querySelectorAll('[data-decor]')].filter((e) => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0).length,
      blobs: ['.hero__media .photo'].filter((s) => getComputedStyle(document.querySelector(s), '::before').display !== 'none').length + [...document.querySelectorAll('.inside__back, .paper-seam')].filter((e) => e.getBoundingClientRect().width > 0).length,   // rendered boxes; P2-A2b: the paper behind the clinic photo and the torn paper
    }));
    check(f.accents === 0 && f.blobs === 0, `${w}×${hgt} forced colours: no accent and no blob visible (accents ${f.accents}, blobs ${f.blobs})`);
    await ctx.close();
  }

  // ---------- Task 7C-2: organic hero blobs (main + left + corner), never behind text ----------
  // Pixel method: two screenshots of the hero with all hero text made transparent, blobs ON and blobs OFF.
  // Their difference is exactly where the blobs paint. Contrast is sampled on the blobs-ON shot under every
  // rendered text line (Range client rects), against each element's computed text colour.
  const WAVE_BASE = {   // .hero::after computed style recorded before Task 7C-2 (the wave must not change); P1-A14: bottom 0 → −2px (overlap)
    360: 'content="" | position=absolute | left=0px | right=0px | bottom=-2px | height=23.9955px | backgroundColor=rgb(252, 251, 246) | maskImage=url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 1440 40\' preserveAspectRatio=\'none\'%3E%3Cpath d=\'M0 40V22C180 6 360 0 540 8s360 26 540 24 270-12 360-20V40z\' fill=\'black\'/%3E%3C/svg%3E") | maskSize=100% 100% | maskPosition=50% 100% | maskRepeat=no-repeat | zIndex=auto',
    1440: 'content="" | position=absolute | left=0px | right=0px | bottom=-2px | height=39.9926px | backgroundColor=rgb(252, 251, 246) | maskImage=url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 1440 40\' preserveAspectRatio=\'none\'%3E%3Cpath d=\'M0 40V22C180 6 360 0 540 8s360 26 540 24 270-12 360-20V40z\' fill=\'black\'/%3E%3C/svg%3E") | maskSize=100% 100% | maskPosition=50% 100% | maskRepeat=no-repeat | zIndex=auto',
  };
  const BLOBS_OFF = '.hero::before, .hero__inner::after, .hero__media::before, .hero__media .photo::before { display: none !important; }';
  const TEXT_OFF = '.hero, .hero * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; } .hero svg { visibility: hidden !important; } .site-header, .action-bar { visibility: hidden !important; }';   // fixed bars would be painted over the hero in a full-page shot
  const blobGeometry = (p) => p.evaluate(() => {
    const cb = (el) => { let n = el; while (n && getComputedStyle(n).position === 'static') n = n.parentElement; return n || document.documentElement; };
    const box = (host, which) => {
      const s = getComputedStyle(host, which);
      if (s.content === 'none' || s.content === 'normal' || s.display === 'none') return null;
      const c = cb(host), r = c.getBoundingClientRect(), cs = getComputedStyle(c);
      const left = r.left + parseFloat(cs.borderLeftWidth) + parseFloat(s.left), top = r.top + parseFloat(cs.borderTopWidth) + parseFloat(s.top);
      return { left, right: left + parseFloat(s.width), top, bottom: top + parseFloat(s.height), mask: s.maskImage || s.webkitMaskImage, bg: s.backgroundColor };
    };
    const q = (s) => document.querySelector(s);
    const wave = getComputedStyle(q('.hero'), '::after');
    return {
      // fractional layout width, as in the 7A decoration test (clientWidth rounds a 1009.6px page down to 1009)
      cw: Math.max(document.documentElement.clientWidth, document.documentElement.getBoundingClientRect().width),
      main: box(q('.hero__media .photo'), '::before'),
      leftWide: box(q('.hero'), '::before'), leftPhone: box(q('.hero__media'), '::before'), corner: box(q('.hero__inner'), '::after'),
      wave: ['content', 'position', 'left', 'right', 'bottom', 'height', 'backgroundColor', 'maskImage', 'maskSize', 'maskPosition', 'maskRepeat', 'zIndex'].map((k) => k + '=' + wave[k]).join(' | '),
    };
  });
  // text runs: every visible text node in the hero → line rects + its element's colour + "large" flag
  const heroTextRuns = (p) => p.evaluate(() => {
    const hero = document.querySelector('.hero'), hb = hero.getBoundingClientRect(), runs = [];
    const walker = document.createTreeWalker(hero, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement, s = getComputedStyle(el);
      if (s.visibility === 'hidden' || s.display === 'none' || el.closest('.visually-hidden')) continue;
      const rg = document.createRange(); rg.selectNodeContents(n);
      const px = parseFloat(s.fontSize), bold = parseInt(s.fontWeight, 10) >= 700;
      const name = (el.closest('.btn, .chip, .sample-badge, .accent-phrase, .eyebrow, .hero__line, .hero__lead, .cta-note') || el).className.split(' ')[0] || el.tagName;
      for (const r of rg.getClientRects()) if (r.width > 1 && r.height > 1) runs.push({ name, inPhoto: !!el.closest('.photo'), color: s.color, large: px >= 24 || (px >= 18.66 && bold), x: r.left - hb.left, y: r.top - hb.top, w: r.width, h: r.height });
    }
    const rel = (e) => { const r = e.getBoundingClientRect(); return { x: r.left - hb.left, y: r.top - hb.top, w: r.width, h: r.height }; };
    const img = document.querySelector('.hero .photo img:not([data-decor])');
    return { runs, ctas: [...hero.querySelectorAll('.btn')].map(rel), chips: [...hero.querySelectorAll('.chip')].map(rel), girl: rel(img), heroW: hb.width, heroH: hb.height };
  });
  const heroShot = async (p) => {
    const b = await p.evaluate(() => { window.scrollTo(0, 0); const r = document.querySelector('.hero').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, tall: r.bottom > innerHeight }; });
    // Task 7G: never a full-page capture here. In mobile emulation Playwright's full-page capture resizes the window
    // (logged: resize to 6×6 and back), the hero <img> re-picks its srcset file mid-capture (hero-480 loads, then
    // hero-768/1440 again), and a shot could paint the girl from the wrong file: the intermittent "whole girl differs"
    // blob-girl failure. The caller makes the viewport tall enough for the hero first (heroFit), so this is a plain clip.
    // On desktop a full-page capture would also drop the classic scrollbar and shift the page 15px.
    // stable capture (Task 7E): capture until two consecutive shots are identical (at most 6 tries).
    if (b.tall) throw new Error('heroShot: hero taller than the viewport; call heroFit first (Task 7G)');
    let prev = null;
    for (let i = 0; i < 6; i++) {
      const cur = (await p.screenshot({ clip: { x: b.x, y: b.y, width: b.w, height: b.h } })).toString('base64');
      if (cur === prev) return cur;
      prev = cur;
    }
    return prev;
  };
  // three shots (text hidden): ON = all blobs, MAINOFF = main blob hidden, OFF = all blobs hidden.
  // main-blob pixels = ON vs MAINOFF; extra-blob pixels (left + corner) = MAINOFF vs OFF.
  const blobPixels = (p, on, mainOff, off, t) => p.evaluate(async ({ on, mainOff, off, t }) => {
    const load = async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data }; };
    const A = await load(on), M = await load(mainOff), B = await load(off), k = A.w / t.heroW;
    const dif = (P, Q) => (x, y) => { const i = (y * A.w + x) * 4; return Math.abs(P.d[i] - Q.d[i]) + Math.abs(P.d[i + 1] - Q.d[i + 1]) + Math.abs(P.d[i + 2] - Q.d[i + 2]) > 6; };
    const dMain = dif(A, M), dExtra = dif(M, B), diff = (x, y) => dMain(x, y) || dExtra(x, y);
    const inRect = (r, pad, fn) => { const x0 = Math.max(0, Math.floor((r.x - pad) * k)), y0 = Math.max(0, Math.floor((r.y - pad) * k)), x1 = Math.min(A.w, Math.ceil((r.x + r.w + pad) * k)), y1 = Math.min(A.h, Math.ceil((r.y + r.h + pad) * k)); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) fn(x, y); };
    let mainPx = 0, extraPx = 0; for (let y = 0; y < A.h; y += 2) for (let x = 0; x < A.w; x += 2) { if (dMain(x, y)) mainPx++; if (dExtra(x, y)) extraPx++; }
    // 1. text clear (Pao 2026-11-28: blobs never behind text): no blob pixel within 4 px of any text run.
    //    The main blob sits behind the photo by design (MASTER §5.2.2), so the photo's own ตัวอย่าง badge is exempt
    //    for the main blob only (as in 7A); the left and corner blobs must clear every run, that badge included.
    const textHits = new Set(), ctaHits = new Set();
    for (const r of t.runs) inRect(r, 4, (x, y) => { if (dExtra(x, y) || (!r.inPhoto && dMain(x, y))) textHits.add(r.name + (dExtra(x, y) ? '(extra)' : '(main)')); });
    t.ctas.forEach((r, i) => inRect(r, 4, (x, y) => { if (diff(x, y)) ctaHits.add('cta' + (i + 1)); }));
    t.chips.forEach((r, i) => inRect(r, 4, (x, y) => { if (diff(x, y)) ctaHits.add('chip' + (i + 1)); }));
    // 2. girl: where the cut-out is opaque, the pixels must not change with the blobs (blobs are behind her)
    const img = document.querySelector('.hero .photo img:not([data-decor])'); const gc = document.createElement('canvas'); gc.width = img.naturalWidth; gc.height = img.naturalHeight;
    const gg = gc.getContext('2d'); gg.drawImage(img, 0, 0); const gd = gg.getImageData(0, 0, gc.width, gc.height).data, gk = gc.width / t.girl.w;
    // "opaque" = alpha ≥ 250 at the pixel AND 5 image px around it in 8 directions: at her hair edge the browser's
    // own resampling of the srcset file differs from this canvas copy, so edge pixels are not a fair test
    const opaque = (ix, iy) => [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5], [4, 4], [-4, 4], [4, -4], [-4, -4]].every(([dx, dy]) => { const a = ix + dx, b = iy + dy; return a >= 0 && b >= 0 && a < gc.width && b < gc.height && gd[(b * gc.width + a) * 4 + 3] >= 250; });
    let girlHits = 0;
    inRect(t.girl, 0, (x, y) => { const ix = Math.floor((x / k - t.girl.x) * gk), iy = Math.floor((y / k - t.girl.y) * gk); if (opaque(ix, iy) && diff(x, y)) girlHits++; });
    // 3. contrast (Pao's brief): wherever a blob lies behind text, the rendered pixel (text hidden, blobs on) must
    //    give ≥ 4.5:1 (≥ 3:1 large) against the text colour. Sampled 2 px inside each line box (a badge's 0.8px dashed
    //    border is not a background). Also reported: the lowest 2nd-percentile ratio over ALL text, blob or not.
    const lum = (r, g, b) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const ratio = (l1, l2) => (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    let worst = null, info = null;
    for (const r of t.runs) {
      const m = r.color.match(/[\d.]+/g).map(Number); const lt = lum(m[0], m[1], m[2]); let low = Infinity; const all = [];
      inRect({ x: r.x + 2, y: r.y + 2, w: r.w - 4, h: r.h - 4 }, 0, (x, y) => { if ((x + y) % 3) return; const i = (y * A.w + x) * 4; const c = ratio(lt, lum(A.d[i], A.d[i + 1], A.d[i + 2])); all.push(c); if (diff(x, y)) low = Math.min(low, c); });
      const need = r.large ? 3 : 4.5;
      if (low !== Infinity && (!worst || low / need < worst.low / worst.need)) worst = { name: r.name, low, need };
      if (all.length) { all.sort((a, b) => a - b); const p2 = all[Math.floor(all.length * 0.02)]; if (!info || p2 / need < info.low / info.need) info = { name: r.name, low: p2, need }; }
    }
    return { mainPx, extraPx, textHits: [...textHits], ctaHits: [...ctaHits], girlHits, worst, info };
  }, { on, mainOff, off, t });
  const contrastTable = [];
  for (const [w, hgt, mobile] of [[320, 740, true], [360, 740, true], [390, 740, true], [740, 360, true], [768, 900, false], [1024, 900, false], [1440, 900, false], [1920, 900, false]]) {
    const label = `${w}×${hgt}${mobile ? ' mobile' : ''} blobs`;
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: hgt }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: hgt } });
    const p = await ctx.newPage(); await p.goto(BASE);
    // settle: at 768–1024 the late font swap can still move the hero after fonts.ready (the known shift);
    // measuring text before it lands and shooting after would compare two different layouts
    await p.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('.hero img')) await i.decode().catch(() => {}); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 400)))); });
    const g = await blobGeometry(p);
    const leftBlob = w < 768 ? g.leftPhone : g.leftWide;
    check(!!leftBlob && !!g.corner && !!g.main && g.main.mask && g.main.mask !== 'none', `${label}: blob-present (left ${leftBlob ? 'yes' : 'NO'}, corner ${g.corner ? 'yes' : 'NO'}, main blob organic mask ${g.main && g.main.mask && g.main.mask !== 'none' ? 'yes' : 'NO'})`);
    const out = [['main', g.main], ['left', leftBlob], ['corner', g.corner]].filter(([, b]) => b && (b.left < -0.5 || b.right > g.cw + 0.5)).map(([n, b]) => `${n} [${Math.round(b.left)}…${Math.round(b.right)}]`);
    check(out.length === 0, `${label}: blob-overflow, every blob inside the viewport (${out.join(', ') || 'none'})`);
    if (WAVE_BASE[w]) check(g.wave === WAVE_BASE[w], `${label}: wave-unchanged (computed .hero::after = baseline)`);
    const t = await heroTextRuns(p);
    // Task 7G heroFit: a taller viewport (same width, so the same `sizes` and srcset file) lets heroShot use a plain
    // clip. The hero has no height-dependent CSS; heroState proves the settled page and every shot match.
    const heroState = () => p.evaluate(() => { const img = document.querySelector('.hero .photo img:not([data-decor])'), r = img.getBoundingClientRect(), h = document.querySelector('.hero').getBoundingClientRect(); return `${img.currentSrc.split('/').pop()} nw=${img.naturalWidth} girl=${[r.left, r.top + scrollY, r.width, r.height].map((v) => v.toFixed(2))} hero=${[h.left, h.top + scrollY, h.width, h.height].map((v) => v.toFixed(2))}`; });
    const settled = await heroState();
    const heroBottom = await p.evaluate(() => { window.scrollTo(0, 0); return document.querySelector('.hero').getBoundingClientRect().bottom; });
    if (heroBottom > hgt) { await p.setViewportSize({ width: w, height: Math.ceil(heroBottom) + 1 }); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 100))))); }
    const states = [await heroState()];
    const style = await p.addStyleTag({ content: TEXT_OFF });
    await p.waitForTimeout(50);
    const on = await heroShot(p);
    states.push(await heroState());
    await p.addStyleTag({ content: ".hero__media .photo::before { display: none !important; }" });
    await p.waitForTimeout(50);
    const mainOff = await heroShot(p);
    states.push(await heroState());
    await p.addStyleTag({ content: BLOBS_OFF });
    await p.waitForTimeout(50);
    const off = await heroShot(p);
    states.push(await heroState());
    const drift = states.filter((s) => s !== settled);
    check(drift.length === 0, `${label}: blob-capture-stable, hero file + girl/hero boxes identical to the settled page in all shots (${drift.length ? 'settled ' + settled + ' / drifted ' + drift.join(' | ') : settled})`);
    const r = await blobPixels(p, on, mainOff, off, t);
    check(r.textHits.length === 0, `${label}: blob-text-clear, no blob within 4px of any text (${r.textHits.join(', ') || 'clear'}; main ${r.mainPx} / extra ${r.extraPx} px painted, 1-in-4 sample)`);
    check(r.ctaHits.length === 0, `${label}: blob-cta-edge, nothing behind CTAs/chips or within 4px of their edges (${r.ctaHits.join(', ') || 'clear'})`);
    check(r.girlHits === 0, `${label}: blob-girl, no blob over the girl's opaque pixels (${r.girlHits})`);
    check(!r.worst || r.worst.low >= r.worst.need, `${label}: hero-contrast where a blob lies behind text: ${r.worst ? r.worst.low.toFixed(2) + ':1 on "' + r.worst.name + '" (needs ' + r.worst.need + ':1)' : 'no blob behind any text'}`);
    contrastTable.push(`${w}${mobile ? 'm' : ''}: behind-blob ${r.worst ? r.worst.low.toFixed(2) + ' ' + r.worst.name : 'none'}; all text 2nd-pct ${r.info ? r.info.low.toFixed(2) + ' ' + r.info.name : '?'}`);
    await ctx.close();
  }
  lines.push(`INFO  contrast table (lowest ratio per width, element): ${contrastTable.join(' · ')}`);
  // forced colours: the two new blobs hidden too
  for (const [w, hgt, mobile] of [[360, 740, true], [1440, 900, false]]) {
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: hgt }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: hgt } });
    const p = await ctx.newPage(); await p.emulateMedia({ forcedColors: 'active' }); await p.goto(BASE);
    const g = await blobGeometry(p);
    const shown = ['main', 'leftWide', 'leftPhone', 'corner'].filter((k) => g[k]);
    check(shown.length === 0, `${w}×${hgt} forced colours: all 4 blob pseudo-elements hidden (${shown.join(', ') || 'none shown'})`);
    await ctx.close();
  }


  // ---------- Task 7E: apricot Why band (spec 2026-11-28 rev 3) + Task 7E-fix: no free blobs below the hero ----------
  // Text contrast is measured on rendered pixels: every lower section is shot with its text made transparent, and the
  // background under each text line (Range rects, 2px inside) is compared with that line's computed colour.
  // 7E-fix (Pao, 2026-11-28, option C): the five 7E section blobs were removed; no-stray-blob keeps them out. Shapes
  // attached to content come back in Task 7F (MASTER §5.2.2 v1.3). The Why photo blob (7A) is checked in the 7A block.
  const E_SECTIONS = ['services', 'why', 'first-visit', 'promotions', 'reviews', 'info'];
  const E_STRAY_HOSTS = ['.services', '.why', '.promotions', '.reviews', '.contact-rows'];   // P1-A15: .contact-map is gone
  const E_TEXT_OFF = 'main > .section:not(.hero) * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; } .site-header, .action-bar { visibility: hidden !important; }';
  const APRICOT_100 = 'rgb(255, 224, 191)', PEACH_100 = 'rgb(253, 231, 214)';
  const eGeometry = (p, hosts) => p.evaluate((hosts) => {
    const sec = (name) => document.querySelector(`main > .section.${name}`);
    const effBg = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c; } return 'rgb(255, 255, 255)'; };
    const why = sec('why');
    const sections = {};
    for (const name of ['services', 'why', 'first-visit', 'promotions', 'reviews', 'info']) { const r = sec(name).getBoundingClientRect(); sections[name] = { top: r.top + scrollY, bottom: r.bottom + scrollY, h: r.height }; }
    // a decorative ::before shape on one of the 7E hosts = any ::before that renders (content set, not display: none)
    const stray = hosts.filter((h) => { const e = document.querySelector(h); if (!e) return false; const s = getComputedStyle(e, '::before'); return s.content !== 'none' && s.content !== 'normal' && s.display !== 'none'; });
    return {
      scrollOk: document.documentElement.scrollWidth <= innerWidth,
      whyBg: getComputedStyle(why).backgroundColor,
      whyPrev: effBg(why.previousElementSibling), whyNext: effBg(why.nextElementSibling),
      cta: getComputedStyle(document.querySelector('.btn-primary')).backgroundColor,
      sections, stray,
    };
  }, hosts);
  // text runs in the lower sections, page coordinates
  const eTextRuns = (p) => p.evaluate((names) => {
    const runs = [];
    for (const name of names) {
      const s = document.querySelector(`main > .section.${name}`);
      const walker = document.createTreeWalker(s, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement, st = getComputedStyle(el);
        if (st.visibility === 'hidden' || st.display === 'none' || el.closest('.visually-hidden, [hidden]')) continue;
        const rg = document.createRange(); rg.selectNodeContents(n);
        const px = parseFloat(st.fontSize), bold = parseInt(st.fontWeight, 10) >= 700;
        const label = (el.closest('[class]') || el).className.split(' ')[0] || el.tagName.toLowerCase();
        // Task 7F-fix: clip each line to its element's inside-the-border box. A badge's dashed border is not the text's
        // background; at fractional positions (e.g. the Contact badge at 768 after the 3.4px shift) it fell into the samples.
        const eb = el.getBoundingClientRect(), bx = { l: eb.left + parseFloat(st.borderLeftWidth), t: eb.top + parseFloat(st.borderTopWidth), r: eb.right - parseFloat(st.borderRightWidth), b: eb.bottom - parseFloat(st.borderBottomWidth) };
        const hasBorder = ['Top', 'Right', 'Bottom', 'Left'].some((side) => parseFloat(st[`border${side}Width`]) > 0 && st[`border${side}Style`] !== 'none');
        for (const q of rg.getClientRects()) {
          const r = hasBorder ? { left: Math.max(q.left, bx.l), top: Math.max(q.top, bx.t), right: Math.min(q.right, bx.r), bottom: Math.min(q.bottom, bx.b) } : q;
          const rw = r.right - r.left, rh = r.bottom - r.top;
          if (rw > 4 && rh > 4 && r.right > 0 && r.left < innerWidth) runs.push({ section: name, name: label, color: st.color, large: px >= 24 || (px >= 18.66 && bold), x: r.left, y: r.top + scrollY, w: rw, h: rh });
        }
      }
    }
    return runs;
  }, E_SECTIONS);
  // one shot of a section (page coords). Phones: full-page capture (overlay scrollbars, no re-layout).
  // Desktop: the viewport is made taller than the tallest section, the section scrolled to the top, no full page.
  // Returns the image and `top`, the page y of its first pixel row. P1-A6 fix: the scroll does not always land on a
  // fractional section top (1920 after the hero phone line: asked 4010.70, got 4010.32), and the image starts at the
  // scroll reached, so mapping text boxes from sec.top put the samples 0.38px off (onto a badge's dashed border).
  // The clip offset is a whole pixel so that `top` is exact. Limits, sampling and percentile are unchanged.
  const eShot = async (p, sec, mobile) => {
    if (mobile) return { b64: (await p.screenshot({ clip: { x: 0, y: sec.top, width: p.viewportSize().width, height: sec.h }, fullPage: true })).toString('base64'), top: sec.top };
    await p.evaluate((y) => window.scrollTo(0, y), sec.top);
    await p.waitForTimeout(30);
    const sy = await p.evaluate(() => scrollY);
    const cw = await p.evaluate(() => document.documentElement.clientWidth);
    const dy = Math.round(sec.top - sy);
    return { b64: (await p.screenshot({ clip: { x: 0, y: dy, width: cw, height: sec.h } })).toString('base64'), top: sy + dy };
  };
  // contrast under every text line: 2nd percentile of the sampled pixels (stray decoration and anti-aliasing aside)
  const eContrast = (p, shot, sec, runs) => p.evaluate(async ({ shot, sec, runs }) => {
    const im = new Image(); im.src = 'data:image/png;base64,' + shot; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const A = { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data }, k = A.w / document.documentElement.clientWidth;
    const inRect = (r, fn) => { const x0 = Math.max(0, Math.floor(r.x * k)), y0 = Math.max(0, Math.floor((r.y - sec.top) * k)), x1 = Math.min(A.w, Math.ceil((r.x + r.w) * k)), y1 = Math.min(A.h, Math.ceil((r.y - sec.top + r.h) * k)); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) fn(x, y); };
    const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    const ratio = (l1, l2) => (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    let worst = null;
    for (const r of runs) {
      const m = r.color.match(/[\d.]+/g).map(Number); const lt = lum(m[0], m[1], m[2]); const all = [];
      inRect({ x: r.x + 2, y: r.y + 2, w: r.w - 4, h: r.h - 4 }, (x, y) => { if ((x + y) % 3) return; const i = (y * A.w + x) * 4; all.push(ratio(lt, lum(A.d[i], A.d[i + 1], A.d[i + 2]))); });
      const need = r.large ? 3 : 4.5;
      if (all.length) { all.sort((a, b) => a - b); const p2 = all[Math.floor(all.length * 0.02)]; if (!worst || p2 / need < worst.low / worst.need) worst = { name: r.name, low: p2, need }; }
    }
    return { worst };
  }, { shot, sec, runs });
  // CIE Lab (D65) chroma, for "the CTA stays the most saturated colour"
  const lab = (rgb) => { const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; const [R, G, B] = rgb.map(f); const t = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116); const X = t((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), Y = t(R * 0.2126 + G * 0.7152 + B * 0.0722), Z = t((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
  const chroma = (rgb) => { const l = lab(rgb); return Math.hypot(l[1], l[2]); };
  const nums = (c) => c.match(/[\d.]+/g).slice(0, 3).map(Number);

  const eTable = [];
  for (const [w, mobile] of [[360, true], [768, false], [900, false], [1024, false], [1100, false], [1280, false], [1440, false], [1920, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 7E`;
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
    const p = await ctx.newPage(); await p.goto(BASE);
    const settle = () => p.evaluate(async () => { for (const i of document.querySelectorAll('img')) i.loading = 'eager'; await document.fonts.ready; for (const i of document.querySelectorAll('img')) await i.decode().catch(() => {}); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 400)))); });
    await settle();
    if (!mobile) {   // taller viewport so each section fits on screen (the page still scrolls: the scrollbar stays)
      const tallest = await p.evaluate(() => Math.max(...[...document.querySelectorAll('main > .section:not(.hero)')].map((s) => s.getBoundingClientRect().height)));
      await p.setViewportSize({ width: w, height: Math.max(900, Math.ceil(tallest) + 20) });
      await settle();
    }
    const g = await eGeometry(p, E_STRAY_HOSTS);
    // Why band (Task 7E-2): apricot-100, and no peach-100 band directly above or below it
    check(g.whyBg === APRICOT_100, `${label}: Why band is apricot-100 (${g.whyBg})`);
    check(g.whyPrev !== PEACH_100 && g.whyNext !== PEACH_100, `${label}: no peach-100 band next to the apricot Why band (above ${g.whyPrev}, below ${g.whyNext})`);
    check(chroma(nums(g.whyBg)) <= chroma(nums(g.cta)), `${label}: Why band chroma ${chroma(nums(g.whyBg)).toFixed(1)} ≤ CTA ${chroma(nums(g.cta)).toFixed(1)}`);
    check(g.scrollOk, `${label}: no horizontal page scroll`);
    // Task 7E-fix: no free blob below the hero
    check(g.stray.length === 0, `${label}: no-stray-blob, no decorative ::before shape on services, why, promotions, reviews, contact-rows (${g.stray.join(', ') || 'none'})`);
    const runs = await eTextRuns(p);
    await p.addStyleTag({ content: E_TEXT_OFF }); await p.waitForTimeout(50);
    const row = [];
    for (const name of E_SECTIONS) {
      const sec = g.sections[name];
      const shot = await eShot(p, sec, mobile);
      const r = await eContrast(p, shot.b64, { ...sec, top: shot.top }, runs.filter((x) => x.section === name));
      check(!r.worst || r.worst.low >= r.worst.need, `${label} ${name}: text contrast on rendered pixels ${r.worst ? r.worst.low.toFixed(2) + ':1 on "' + r.worst.name + '" (needs ' + r.worst.need + ':1)' : 'no text'}`);
      row.push(`${name} ${r.worst ? r.worst.low.toFixed(2) + ' ' + r.worst.name : '-'}`);
    }
    eTable.push(`${w}${mobile ? 'm' : ''}: ${row.join(', ')}`);
    await ctx.close();
  }
  lines.push(`INFO  7E lowest text contrast per section (2nd percentile, element): ${eTable.join(' · ')}`);

  // ---------- Task 7F: one card recipe + attached depth (spec 2026-11-28 task7f) ----------
  // Recipe: white surface, 1px --color-card-border, --shadow-card, one radius, one inner padding, for steps, reviews and
  // articles (articles: the image bleeds to the card edge, so the inline padding sits on the title). Promotions: --shadow-raised.
  // Expected values come from probe elements styled with the tokens, so the test follows the tokens, not hard-coded px.
  const F_RECIPE = ['.step', '.review-card', '.article-card'];
  const cardStyle = (p) => p.evaluate((sels) => {
    const probe = (css) => { const d = document.createElement('div'); d.style.cssText = css; document.body.append(d); const s = getComputedStyle(d); const o = { bg: s.backgroundColor, border: s.borderTopColor, bw: s.borderTopWidth, shadow: s.boxShadow, radius: s.borderTopLeftRadius, pad: s.paddingTop }; d.remove(); return o; };
    const want = probe('background-color: var(--color-surface); border: 1px solid var(--color-card-border); box-shadow: var(--shadow-card); border-radius: var(--radius-lg); padding: var(--space-5)');
    // articles pad only their text part, inline: --space-5 from 768px, --space-4 on phones (MASTER §2.2.1 card padding mobile/desktop)
    const artPad = probe(innerWidth >= 768 ? 'padding: var(--space-5)' : 'padding: var(--space-4)').pad;
    const raised = probe('box-shadow: var(--shadow-raised)').shadow;
    const style = (el, padEl) => { const s = getComputedStyle(el), ps = getComputedStyle(padEl || el); return { bg: s.backgroundColor, borders: [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].join(' '), border: [s.borderTopColor, s.borderRightColor, s.borderBottomColor, s.borderLeftColor], shadow: s.boxShadow, radius: [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius], pad: padEl ? [ps.paddingRight, ps.paddingLeft] : [ps.paddingTop, ps.paddingRight, ps.paddingBottom, ps.paddingLeft] }; };
    const cards = {};
    for (const sel of sels) { const el = document.querySelector(sel); cards[sel] = el ? style(el, sel === '.article-card' ? el.querySelector('.article-card__title') : null) : null; }
    const promo = getComputedStyle(document.querySelector('.promo-card')).boxShadow;
    // what each card set sits on: the nearest ancestor with a painted background
    const effBg = (el) => { for (let n = el.parentElement; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c; } return 'rgb(255, 255, 255)'; };
    const pairs = ['.step', '.review-card', '.article-card', '.promo-card'].map((sel) => { const el = document.querySelector(sel); return [sel, getComputedStyle(el).backgroundColor, effBg(el)]; });
    const st = probe('background-color: var(--color-step-1); border: 1px solid transparent');
    return { want, raised, cards, promo, pairs, artPad, stepWant: { bg: st.bg, border: st.border } };
  }, F_RECIPE);
  const recipeMisses = (c, w) => {
    if (!c) return ['missing'];
    const m = [];
    if (c.bg !== w.bg) m.push(`bg ${c.bg}`);
    if (c.borders !== [w.bw, w.bw, w.bw, w.bw].join(' ')) m.push(`border widths ${c.borders}`);   // 1px as this display computes it (0.79px at 126 % scaling)
    if (c.border.some((x) => x !== w.border)) m.push(`border ${c.border[0]}`);
    if (c.shadow !== w.shadow) m.push('shadow');
    if (c.radius.some((x) => x !== w.radius)) m.push(`radius ${c.radius.join('/')}`);
    if (c.pad.some((x) => x !== w.pad)) m.push(`padding ${c.pad.join('/')}`);
    return m;
  };
  for (const [w, mobile] of [[360, true], [768, false], [900, false], [1024, false], [1100, false], [1280, false], [1440, false], [1920, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 7F`;
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
    const p = await ctx.newPage(); await p.goto(BASE);
    await p.evaluate(async () => { await document.fonts.ready; });
    const cs = await cardStyle(p);
    for (const sel of F_RECIPE) { const m = recipeMisses(cs.cards[sel], sel === '.article-card' ? { ...cs.want, pad: cs.artPad } : sel === '.step' ? { ...cs.want, ...cs.stepWant } : cs.want);   // P2-A2: a step has its own colour and no edge; radius, shadow and padding as before
      check(m.length === 0, `${label}: card-recipe ${sel} (${m.join(', ') || 'white, 1px card border, shadow-card, radius ' + cs.want.radius + ', padding ' + cs.want.pad})`); }
    check(cs.promo === cs.raised && cs.raised !== 'none', `${label}: promo cards use --shadow-raised (${cs.promo === cs.raised ? 'yes' : cs.promo})`);
    // articles (Task 7F-3): the whole card is one link that fills it, ≥ 44px target, focus ring ≥ 3:1 on card and section,
    // titles never cut off by the 2-line clamp
    await p.keyboard.press('Tab');   // keyboard modality, so .focus() below matches :focus-visible
    const art = await p.evaluate(() => {
      const lum = (c) => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(Number).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
      const effBg = (el) => { for (let n = el.parentElement; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c; } return 'rgb(255, 255, 255)'; };
      return [...document.querySelectorAll('.article-card')].map((card) => {
        const links = card.querySelectorAll('a'), a = links[0], cr = card.getBoundingClientRect(), lr = a.getBoundingClientRect(), cs = getComputedStyle(card);
        const bw = parseFloat(cs.borderTopWidth) || 0;
        a.focus(); const fs = getComputedStyle(a); const ring = fs.outlineColor, ringW = parseFloat(fs.outlineWidth); a.blur();
        const cardBg = cs.backgroundColor.includes('rgba(0, 0, 0, 0)') ? effBg(card) : cs.backgroundColor;
        const t = card.querySelector('.article-card__title');
        return { links: links.length, fills: Math.abs(lr.width - (cr.width - 2 * bw)) <= 1.5 && Math.abs(lr.height - (cr.height - 2 * bw)) <= 1.5, h: +lr.height.toFixed(1), ringW, onCard: +ratio(ring, cardBg).toFixed(2), onSection: +ratio(ring, effBg(card)).toFixed(2), cut: t.scrollHeight > t.clientHeight + 1 };
      });
    });
    check(art.every((x) => x.links === 1 && x.fills), `${label}: article card = one link that fills the card (${art.map((x) => x.links + (x.fills ? ' fills' : ' SHORT')).join(', ')})`);
    check(art.every((x) => x.h >= 44), `${label}: article link target ≥ 44px (${art.map((x) => x.h).join(', ')})`);
    check(art.every((x) => x.ringW >= 2 && x.onCard >= 3 && x.onSection >= 3), `${label}: article focus ring ≥ 3:1 on card and section (${art.map((x) => x.ringW + 'px ' + x.onCard + '/' + x.onSection).join(', ')})`);
    check(art.every((x) => !x.cut), `${label}: article titles not cut off (${art.map((x) => (x.cut ? 'CUT' : 'ok')).join(', ')})`);
    if (w === 360 || w === 1440) lines.push(`INFO  ${label}: card vs what it sits on, ΔE76: ${cs.pairs.map(([sel, c, b]) => `${sel} ${c.includes('rgba(0, 0, 0, 0)') ? 'no surface' : Math.hypot(...lab(nums(c)).map((v, i) => v - lab(nums(b))[i])).toFixed(1)}`).join(', ')}`);
    await ctx.close();
  }
  // Attached shapes (Task 7F-4, MASTER §5.2.2 v1.3): a panel behind the reviews row, halos behind alternate service
  // circles. Each is attached to one element, rounded, z-index −1, no pointer events, clear of text by ≥ 4px (cards
  // cover the panel, so text inside cards does not count), faint (ΔE76 6–12 vs its section), chroma ≤ CTA.
  const shapeInfo = (p) => p.evaluate(() => {
    const box = (host, which) => {
      const s = getComputedStyle(host, which);
      if (s.content === 'none' || s.content === 'normal' || s.display === 'none') return null;
      const r = host.getBoundingClientRect(), hs = getComputedStyle(host);
      const left = r.left + parseFloat(hs.borderLeftWidth) + parseFloat(s.left), top = r.top + scrollY + parseFloat(hs.borderTopWidth) + parseFloat(s.top);
      const w = parseFloat(s.width), h = parseFloat(s.height);
      return { left, top, right: left + w, bottom: top + h, w, h, z: s.zIndex, pe: s.pointerEvents, radius: s.borderTopLeftRadius, radiusAll: [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius], bg: s.backgroundColor };
    };
    const rect = (e) => { const r = e.getBoundingClientRect(); return { left: r.left, top: r.top + scrollY, right: r.right, bottom: r.bottom + scrollY, w: r.width, h: r.height }; };
    const runsIn = (root, skip) => { const out = []; const wk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? 1 : 2) }); for (let n = wk.nextNode(); n; n = wk.nextNode()) { const el = n.parentElement; if (skip && el.closest(skip)) continue; const st = getComputedStyle(el); if (st.visibility === 'hidden' || st.display === 'none' || el.closest('[hidden], .visually-hidden')) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) if (r.width > 1 && r.height > 1 && r.right > 0 && r.left < innerWidth) out.push({ left: r.left, top: r.top + scrollY, right: r.right, bottom: r.bottom + scrollY, t: el.className.split(' ')[0] || el.tagName }); } return out; };
    const effBg = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c; } return 'rgb(255, 255, 255)'; };
    const car = document.querySelector('.carousel--reviews'), track = car.querySelector('.carousel__track'), tr = rect(track);
    const cards = [...track.querySelectorAll('.review-card')].map(rect).filter((c) => c.right > tr.left + 1 && c.left < tr.right - 1);
    const row = cards.length ? { left: Math.max(tr.left, Math.min(...cards.map((c) => c.left))), right: Math.min(tr.right, Math.max(...cards.map((c) => c.right))), top: Math.min(...cards.map((c) => c.top)), bottom: Math.max(...cards.map((c) => c.bottom)) } : null;
    const items = [...document.querySelectorAll('.service-list > li')];
    const halos = items.map((li) => { const c = li.querySelector('.service-item__circle'); const h = box(c, '::before'); const cr = rect(c); return h && { ...h, dx: (h.left + h.right) / 2 - (cr.left + cr.right) / 2, dy: (h.top + h.bottom) / 2 - (cr.top + cr.bottom) / 2, onScreen: cr.left >= 0 && cr.right <= innerWidth }; });
    return {
      cw: Math.max(document.documentElement.clientWidth, document.documentElement.getBoundingClientRect().width),
      panel: box(car, '::before'), row, reviewsBg: effBg(document.querySelector('.reviews')), servicesBg: effBg(document.querySelector('.services')),
      reviewText: runsIn(document.querySelector('.reviews'), '.review-card'), serviceText: runsIn(document.querySelector('.services')),
      halos, items: items.length,
      reviewsSec: rect(document.querySelector('.reviews')), servicesSec: rect(document.querySelector('.services')),
    };
  });
  // composite a computed colour (rgb/rgba/color(srgb …)) over an opaque background
  const over = (c, bg) => { const b = nums(bg); let r, g, bl, a = 1; const m = c.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/); if (m) { [r, g, bl] = [m[1], m[2], m[3]].map((v) => +v * 255); a = m[4] === undefined ? 1 : +m[4]; } else { const v = c.match(/[\d.]+/g).map(Number); [r, g, bl] = v; a = v[3] === undefined ? 1 : v[3]; } return [r, g, bl].map((v, i) => v * a + b[i] * (1 - a)); };
  const dE76 = (a, b) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));
  const gap = (a, b) => Math.hypot(Math.max(0, a.left - b.right, b.left - a.right), Math.max(0, a.top - b.bottom, b.top - a.bottom));
  const shapeChecks = (label, sh, ctaRgb) => {
    const pn = sh.panel, row = sh.row;
    // Task 7F-fix (Pao): on phones the row bleeds to the screen edge (the track reaches it so shadows are not cut);
    // where the cards run off-screen, the panel may end at the screen edge instead of 16px past the cards
    const phone = sh.cw < 768, edgeL = phone && row && row.left <= 0.5 && pn && pn.left <= 0.5, edgeR = phone && row && row.right >= sh.cw - 0.5 && pn && pn.right >= sh.cw - 0.5;
    check(!!pn && !!row && (pn.left <= row.left - 16 + 0.5 || edgeL) && (pn.right >= row.right + 16 - 0.5 || edgeR) && pn.top <= row.top - 16 + 0.5 && pn.bottom >= row.bottom + 16 - 0.5, `${label}: reviews panel holds the card row + ≥ 16px each side${phone ? ' (or the screen edge where cards run off-screen)' : ''} (${pn && row ? [row.left - pn.left, pn.right - row.right, row.top - pn.top, pn.bottom - row.bottom].map((v) => v.toFixed(1)).join('/') : 'no panel'})`);
    check(!!pn && pn.radiusAll.every((r) => parseFloat(r) >= 24) && pn.z === '-1' && pn.pe === 'none', `${label}: reviews panel rounded ≥ 24px, z-index −1, no pointer events (${pn ? pn.radius + ' ' + pn.z + ' ' + pn.pe : '-'})`);
    check(!!pn && pn.left >= -0.5 && pn.right <= sh.cw + 0.5 && pn.top > sh.reviewsSec.top && pn.bottom < sh.reviewsSec.bottom, `${label}: reviews panel inside the screen and clear of the section edges`);
    const pText = pn ? sh.reviewText.filter((t) => gap(pn, t) < 4) : [];
    check(pText.length === 0, `${label}: reviews panel ≥ 4px from all text outside the cards (${pText.map((t) => t.t).join(', ') || 'clear'})`);
    // Task 7F-fix (Pao): service halos removed (they read as swollen ovals); they return with real service photos
    const halos = sh.halos.filter(Boolean);
    check(halos.length === 0, `${label}: no ::before shape on .service-item__circle (${halos.length} found)`);
    const cc = chroma(ctaRgb), faint = [];
    if (pn) faint.push(['panel', over(pn.bg, sh.reviewsBg), nums(sh.reviewsBg)]);
    for (const [n, c, b] of faint) {
      const d = dE76(c, b);
      check(d >= 6 && d <= 12 && chroma(c) <= cc, `${label}: ${n} reads faint, ΔE76 ${d.toFixed(1)} vs its section (6–12), chroma ${chroma(c).toFixed(1)} ≤ CTA ${cc.toFixed(1)}`);
    }
  };
  for (const [w, mobile] of [[360, true], [768, false], [900, false], [1024, false], [1100, false], [1280, false], [1440, false], [1920, false]]) {
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
    const p = await ctx.newPage(); await p.goto(BASE); await p.evaluate(async () => { await document.fonts.ready; await new Promise((r) => setTimeout(r, 200)); });
    const cta = await p.evaluate(() => getComputedStyle(document.querySelector('.btn-primary')).backgroundColor);
    shapeChecks(`${w}${mobile ? ' mobile' : ''} 7F shapes`, await shapeInfo(p), nums(cta));
    await ctx.close();
  }
  for (const [w, mobile, mode] of [[360, true, 'forced'], [1440, false, 'forced'], [1440, false, 'print']]) {
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
    const p = await ctx.newPage(); await p.emulateMedia(mode === 'forced' ? { forcedColors: 'active' } : { media: 'print' }); await p.goto(BASE);
    const sh = await shapeInfo(p);
    check(!sh.panel && sh.halos.every((h) => !h), `${w} ${mode === 'forced' ? 'forced colours' : 'print'}: reviews panel hidden, no service halos`);
    await ctx.close();
  }
  // Carousel shadows (Task 7F-fix): a scroll container clips at its padding box, so every card's full shadow
  // (offset + blur + spread, every layer) must lie inside its track's padding box. Only the part on screen is judged:
  // past the screen edge everything is cut anyway. Cards only partly in view (phone peek) are judged top and bottom.
  // Keyboard: focusing the last card's first link scrolls that card fully into view.
  const shadowBox = (r, shadow) => {
    if (!shadow || shadow === 'none') return { ...r };
    const layers = []; let depth = 0, cur = '';
    for (const ch of shadow) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && depth === 0) { layers.push(cur); cur = ''; } else cur += ch; }
    layers.push(cur);
    const b = { ...r };
    for (const l of layers) {
      const px = (l.replace(/[a-z-]+\([^)]*\)/gi, '').match(/-?[\d.]+px/g) || []).map(parseFloat);
      const [x = 0, y = 0, blur = 0, spread = 0] = px, e = blur + spread;
      b.left = Math.min(b.left, r.left + x - e); b.right = Math.max(b.right, r.right + x + e);
      b.top = Math.min(b.top, r.top + y - e); b.bottom = Math.max(b.bottom, r.bottom + y + e);
    }
    return b;
  };
  for (const [w, mobile] of [[360, true], [768, false], [900, false], [1024, false], [1100, false], [1280, false], [1440, false], [1920, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 7F-fix`;
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
    const p = await ctx.newPage(); await p.goto(BASE); await p.evaluate(async () => { await document.fonts.ready; });
    const tracks = await p.evaluate(() => [...document.querySelectorAll('.carousel__track')].map((t) => {
      const tr = t.getBoundingClientRect(), ts = getComputedStyle(t);
      const pad = { left: tr.left + parseFloat(ts.borderLeftWidth), right: tr.right - parseFloat(ts.borderRightWidth), top: tr.top + parseFloat(ts.borderTopWidth), bottom: tr.bottom - parseFloat(ts.borderBottomWidth) };
      const cards = [...t.querySelectorAll(':scope > li > *')].map((c) => { const r = c.getBoundingClientRect(); return { r: { left: r.left, right: r.right, top: r.top, bottom: r.bottom }, shadow: getComputedStyle(c).boxShadow }; });
      return { name: t.parentElement.className.split(' ').pop(), pad, cards, cw: document.documentElement.clientWidth };
    }));
    for (const t of tracks) {
      const bad = [];
      t.cards.forEach((c, i) => {
        const full = c.r.left >= t.pad.left - 0.5 && c.r.right <= t.pad.right + 0.5;
        if (c.r.right <= t.pad.left || c.r.left >= t.pad.right) return;   // scrolled out of view
        const s = shadowBox(c.r, c.shadow);
        const vis = { left: Math.max(s.left, 0), right: Math.min(s.right, t.cw), top: s.top, bottom: s.bottom };
        const miss = [];
        if (vis.top < t.pad.top - 0.5) miss.push(`top ${(t.pad.top - vis.top).toFixed(1)}`);
        if (vis.bottom > t.pad.bottom + 0.5) miss.push(`bottom ${(vis.bottom - t.pad.bottom).toFixed(1)}`);
        if (full && vis.left < t.pad.left - 0.5) miss.push(`left ${(t.pad.left - vis.left).toFixed(1)}`);
        if (full && vis.right > t.pad.right + 0.5) miss.push(`right ${(vis.right - t.pad.right).toFixed(1)}`);
        if (miss.length) bad.push(`card ${i + 1}: ${miss.join('/')}px cut`);
      });
      check(bad.length === 0, `${label}: ${t.name} card shadows inside the track (${bad.slice(0, 3).join('; ') || 'all'})`);
    }
    // keyboard: focus the last card's first link; the card must end fully inside the track
    // ("last card" = the last card that has a link or button; for Promotions card 4, for Reviews card 3 since P1-A13, when
    // every review card got its link)
    await p.keyboard.press('Tab');
    for (const sel of ['.carousel--promos', '.carousel--reviews']) {
      const r = await p.evaluate(async (sel) => {
        const t = document.querySelector(`${sel} .carousel__track`), li = [...t.children].filter((x) => x.querySelector('a, button')).pop(), a = li.querySelector('a, button');
        a.focus(); await new Promise((res) => setTimeout(res, 400));
        const tr = t.getBoundingClientRect(), c = li.firstElementChild.getBoundingClientRect();
        return { ok: c.left >= tr.left - 0.5 && c.right <= tr.right + 0.5, c: [c.left, c.right].map(Math.round), t: [tr.left, tr.right].map(Math.round), focused: document.activeElement === a };
      }, sel);
      check(r.focused && r.ok, `${label}: ${sel.slice(11)} keyboard focus scrolls the last card fully into view (card ${r.c.join('…')} in track ${r.t.join('…')})`);
    }
    await ctx.close();
  }
  // Section gaps (Task 7F-5): the space between two lower sections' content is 2 × the section padding:
  // phones 96px and 768–1023 128px (unchanged), from 1024 144px (72px a side, was 192px).
  // Decoration below the hero (MASTER §5.2.2 v1.9 R1, Task 8A-2): max 6 spots on the page and max 1 per section, ≤ 3 in any
  // viewport-height window (hero accents included), one each in the Services and Reviews headers (Task 7F/7H) and one next
  // to the Why, First visit and Contact headings (≥ 768), aria-hidden, ≥ 4px from text, ≥ 48px from the orange CTA and the
  // LINE button, inside the screen, hidden in forced colours. Phones: hidden until Task 8H (MASTER v1.19), shown since.
  const F_GAP = (w) => (w >= 1024 ? 144 : w >= 768 ? 128 : 96);
  for (const [w, mobile] of [[360, true], [768, false], [900, false], [1024, false], [1100, false], [1280, false], [1440, false], [1920, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 7F`;
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
    const p = await ctx.newPage(); await p.goto(BASE); await p.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('img')) i.loading = 'eager'; for (const i of document.querySelectorAll('img')) await i.decode().catch(() => {}); });
    const r = await p.evaluate(() => {
      const secs = [...document.querySelectorAll('main > .section')];
      // P2-A2b: #why ends in torn paper and has its own room (7b facts), so the pairs with it are not compared
      const gaps = []; for (let i = 0; i + 1 < secs.length; i++) { if (secs[i].id === 'why' || secs[i + 1].id === 'why') continue; const a = secs[i].querySelector(':scope > .container').getBoundingClientRect(), b = secs[i + 1].querySelector(':scope > .container').getBoundingClientRect(); gaps.push(+(b.top - a.bottom).toFixed(1)); }
      const rect = (e) => { const q = e.getBoundingClientRect(); return { left: q.left, top: q.top + scrollY, right: q.right, bottom: q.bottom + scrollY }; };
      const gap = (a, b) => Math.hypot(Math.max(0, a.left - b.right, b.left - a.right), Math.max(0, a.top - b.bottom, b.top - a.bottom));
      const shown = (e) => { const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && getComputedStyle(e).display !== 'none'; };
      const hero = document.querySelector('.hero');
      const below = [...document.querySelectorAll('[data-decor]')].filter((e) => !hero.contains(e));
      const vis = below.filter(shown);
      const texts = []; const wk = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? 1 : 2) });
      for (let n = wk.nextNode(); n; n = wk.nextNode()) { const el = n.parentElement; if (el.closest('[hidden], .visually-hidden, details:not([open]) > :not(summary)' /* P1-A13: as in 7A */) || getComputedStyle(el).visibility === 'hidden') continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (q.width > 1 && q.height > 1) texts.push({ left: q.left, top: q.top + scrollY, right: q.right, bottom: q.bottom + scrollY, t: el.className.split(' ')[0] || el.tagName }); }
      const ctas = [...document.querySelectorAll('.btn-primary, .btn-line')].filter((e) => shown(e) && getComputedStyle(e).position !== 'fixed' && !e.closest('.action-bar, .site-header')).map(rect);
      const cw = Math.max(document.documentElement.clientWidth, document.documentElement.getBoundingClientRect().width);
      // R1 (8A-2): per section = the nearest <section> (Contact and Articles are their own sections inside .info)
      const perSec = {}; for (const e of below) { const id = e.closest('section') ? e.closest('section').id : 'none'; perSec[id] = (perSec[id] || 0) + 1; }
      // "next to the heading": the spot is ≤ 32px from its section's h2 box (never on it: the ≥ 4px text rule below)
      const nextTo = (id) => vis.filter((e) => e.closest('section') && e.closest('section').id === id && gap(rect(e), rect(e.closest('section').querySelector('h2'))) <= 32).length;
      const allAcc = [...document.querySelectorAll('[data-decor]')].filter(shown).map(rect);
      let maxInWindow = 0; for (const a of allAcc) maxInWindow = Math.max(maxInWindow, allAcc.filter((x) => x.top >= a.top && x.top < a.top + innerHeight).length);
      return {
        gaps,
        total: below.length, shown: vis.length, perSec, maxInWindow,
        heads: { 'first-visit'   /* P1-A14: no star at #why any more */: nextTo('first-visit'), contact: nextTo('contact') },
        hidden: below.filter((e) => e.getAttribute('aria-hidden') !== 'true').map((e) => e.getAttribute('class')),
        promo: vis.filter((e) => e.closest('.services .section-head')).length, reviews: vis.filter((e) => e.closest('.reviews .section-head')).length,
        // getAttribute('class'): Task 8A-2 stickers are <svg> (their className is not a string)
        nearText: vis.flatMap((e) => texts.filter((t) => gap(rect(e), t) < 4).map((t) => `${e.getAttribute('class').split(' ').pop()}×${t.t}`)),
        nearCta: vis.flatMap((e) => ctas.filter((c) => gap(rect(e), c) < 48).map(() => e.getAttribute('class').split(' ').pop())),
        out: vis.filter((e) => { const q = e.getBoundingClientRect(); return q.left < -0.5 || q.right > cw + 0.5; }).length,
        // Task 8A-3: the element's own laid-out size (computed, before its rotation), not the rotated bounding box
        sizes: vis.map((e) => { const s = getComputedStyle(e); return { k: e.getAttribute('data-decor'), w: +parseFloat(s.width).toFixed(1), h: +parseFloat(s.height).toFixed(1) }; }),
      };
    });
    const want = F_GAP(w);
    check(r.gaps.every((g) => Math.abs(g - want) <= 8), `${label}: section gap ${want}px ± 8 between lower sections (${r.gaps.join(', ')})`);
    check(r.total <= 6, `${label}: R1 ≤ 6 decoration spots below the hero in the page (${r.total})`);
    check(Object.values(r.perSec).every((n) => n <= 1), `${label}: R1 ≤ 1 decoration spot per section (${Object.entries(r.perSec).map(([k, n]) => `${k} ${n}`).join(', ') || 'none'})`);
    check(r.maxInWindow <= 3, `${label}: R1 ≤ 3 decorations in any viewport-height window, hero included (max ${r.maxInWindow})`);
    check(r.hidden.length === 0, `${label}: every decoration below the hero is aria-hidden (${r.hidden.join(', ') || 'all'})`);
    // Task 8H (MASTER v1.19): the phone-hiding rule (7F, kept in 8A-2) is lifted: every header sticker shows on phones too
    // P1-A14 (Task 7b): only the First visit and Contact stickers are left; Services and Reviews have their yellow marker
    if (mobile) check(r.total === 2 && r.shown === r.total && r.promo === 0 && r.reviews === 0 && Object.values(r.heads).every((n) => n === 1), `${label}: 8H header stickers shown on phones (${r.shown}/${r.total}; Services ${r.promo}, Reviews ${r.reviews}, next to the headings ${Object.entries(r.heads).map(([k, n]) => `${k} ${n}`).join(', ')})`);
    else {
      check(r.promo === 0 && r.reviews === 0 && r.shown === 2, `${label}: no paper accent in the Services and Reviews headers (${r.promo} / ${r.reviews}; ${r.shown} shown below the hero)`);
      check(Object.values(r.heads).every((n) => n === 1), `${label}: R1 (8A-2) exactly one decoration next to the First visit and Contact headings (${Object.entries(r.heads).map(([k, n]) => `${k} ${n}`).join(', ')})`);
      // Task 8A-3 (Pao 2026-11-30): header stickers/accents 32–36px tall from 768; the washi tape ≈ 2.5 × its height
      check(r.sizes.length > 0 && r.sizes.every((s) => s.h >= 32 && s.h <= 36), `${label}: 8A-3 sticker height 32–36px (${r.sizes.map((s) => `${s.k} ${s.w}×${s.h}`).join(', ')})`);
      // Task 8H (Pao 2026-12-01): the Contact tape sticker became a map pin (taller than wide); no tape sticker is left
      const pin = r.sizes.find((s) => s.k === 'pin');
      check(!!pin && pin.h / pin.w >= 1.1 && pin.h / pin.w <= 1.5 && !r.sizes.some((s) => s.k === 'tape'), `${label}: 8H Contact map pin taller than wide, no tape sticker (${pin ? (pin.h / pin.w).toFixed(2) : 'no pin'})`);
    }
    check(r.nearText.length === 0, `${label}: decorations below the hero ≥ 4px from text (${[...new Set(r.nearText)].join(', ') || 'clear'})`);
    check(r.nearCta.length === 0, `${label}: decorations below the hero ≥ 48px from the orange CTA and the LINE button (${r.nearCta.join(', ') || 'clear'})`);
    check(r.out === 0, `${label}: decorations below the hero inside the screen`);
    await ctx.close();
  }
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage(); await p.emulateMedia({ forcedColors: 'active' }); await p.goto(BASE);
    const n = await p.evaluate(() => { const hero = document.querySelector('.hero'); return [...document.querySelectorAll('[data-decor]')].filter((e) => !hero.contains(e) && getComputedStyle(e).display !== 'none').length; });
    check(n === 0, `1440 forced colours: decorations below the hero hidden (${n} shown)`);
    await ctx.close();
  }
  // 320px phone: cards stay inside the screen, no horizontal page scroll
  {
    const ctx = await browser.newContext({ viewport: { width: 320, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage(); await p.goto(BASE); await p.evaluate(async () => { await document.fonts.ready; });
    const r = await p.evaluate(() => ({ scroll: document.documentElement.scrollWidth <= innerWidth, out: [...document.querySelectorAll('.step, .article-card')].filter((e) => { const b = e.getBoundingClientRect(); return b.left < -0.5 || b.right > document.documentElement.clientWidth + 0.5; }).length }));
    check(r.scroll && r.out === 0, `320 mobile 7F: no horizontal scroll, steps and article cards inside the screen (${r.out} outside)`);
    await ctx.close();
  }
  // forced colours: every card keeps a visible border (shadows are dropped in forced colours)
  for (const [w, mobile] of [[360, true], [1440, false]]) {
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
    const p = await ctx.newPage(); await p.emulateMedia({ forcedColors: 'active' }); await p.goto(BASE);
    const bad = await p.evaluate(() => ['.step', '.review-card', '.article-card', '.promo-card'].filter((sel) => { const s = getComputedStyle(document.querySelector(sel)); return !(parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none'); }));
    check(bad.length === 0, `${w} forced colours: every card keeps a border (${bad.join(', ') || 'all'})`);
    await ctx.close();
  }

  // ---------- Task 7H-1: section order + alternating backgrounds (spec 2026-11-29 task7h-7i) ----------
  // Order: Hero, Promotions, Why, First visit, Services, Reviews, Articles + Contact (one .info band), then the footer.
  // Each band's computed background must equal its token (probe element), and no two neighbours (hero … footer) match.
  // P1-A13 (Task 7): the questions, --color-surface-tint, stand between Reviews and the .info band.
  const H_ORDER = ['promotions', 'why', 'first-visit', 'services', 'reviews', 'faq', 'info'];
  const H_BG = { promotions: '--color-bg', why: '--color-surface-apricot', 'first-visit': '--color-bg', services: '--color-surface-soft' /* Task 8F (Pao 2026-12-01, MASTER v1.18): peach-100, was cream-100 */, reviews: '--color-bg', faq: '--color-surface-tint', info: '--color-surface-warm' };
  const H_WIDTHS = [[360, true], [768, false], [900, false], [1024, false], [1100, false], [1280, false], [1440, false], [1920, false]];
  const hCtx = (w, mobile, hgt) => browser.newContext(mobile ? { viewport: { width: w, height: hgt || 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: hgt || 900 } });
  for (const [w, mobile] of H_WIDTHS) {
    const label = `${w}${mobile ? ' mobile' : ''} 7H`;
    const ctx = await hCtx(w, mobile);
    const p = await ctx.newPage(); await p.goto(BASE); await p.evaluate(() => document.fonts.ready);
    const r = await p.evaluate(({ names, bgs }) => {
      const probe = (tok) => { const d = document.createElement('div'); d.style.backgroundColor = `var(${tok})`; document.body.append(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; };
      const effBg = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') return c; } return 'rgb(255, 255, 255)'; };
      const main = document.querySelector('main');
      const first = main.firstElementChild;
      const lower = [...main.querySelectorAll(':scope > .section')];
      const order = lower.map((s) => names.find((n) => s.classList.contains(n)) || s.className);
      const bands = [first, ...lower, document.querySelector('.site-footer')].map((e) => ({ name: e.classList[e.classList.length - 1] || e.tagName, bg: effBg(e) }));
      const want = Object.fromEntries(Object.entries(bgs).map(([k, t]) => [k, probe(t)]));
      const got = Object.fromEntries(lower.map((s, i) => [order[i], getComputedStyle(s).backgroundColor === 'rgba(0, 0, 0, 0)' ? effBg(s) : getComputedStyle(s).backgroundColor]));
      return { heroFirst: first.classList.contains('hero'), order, bands, want, got, peach100: probe('--color-surface-soft'), apricot: probe('--color-surface-apricot') };
    }, { names: H_ORDER, bgs: H_BG });
    check(r.heroFirst && r.order.join(',') === H_ORDER.join(','), `${label}: section order hero,${H_ORDER.join(',')} (got ${r.heroFirst ? 'hero' : 'NO HERO FIRST'},${r.order.join(',')})`);
    const bad = H_ORDER.filter((n) => r.got[n] !== r.want[n]);
    check(bad.length === 0, `${label}: section backgrounds per the table (${bad.map((n) => `${n} ${r.got[n]} ≠ ${H_BG[n]} ${r.want[n]}`).join('; ') || 'all match'})`);
    const same = []; for (let i = 0; i + 1 < r.bands.length; i++) if (r.bands[i].bg === r.bands[i + 1].bg) same.push(`${r.bands[i].name}/${r.bands[i + 1].name}`);
    check(same.length === 0, `${label}: no two neighbouring bands share a background, hero … footer (${same.join(', ') || 'all alternate'})`);
    const ai = r.bands.findIndex((b) => b.bg === r.apricot);
    check(ai > 0 && r.bands[ai - 1].bg !== r.peach100 && r.bands[ai + 1].bg !== r.peach100, `${label}: apricot band not next to a peach-100 band (${ai > 0 ? r.bands[ai - 1].name + ' / ' + r.bands[ai + 1].name : 'no apricot'})`);
    await ctx.close();
  }

  // ---------- Task 7H-2: header menu in-page links ----------
  // Menu order follows the page; every link but Home (and, since P1-A7, Services → its own page) is "#id" of an existing
  // section; the hero button stays #services.
  // Tapping each link (phones: through the open mobile menu) lands with the section heading below the sticky header and
  // above the action bar, closes the mobile menu, and the next Tab goes into (or past) that section, never back up the page.
  // P1-A7 (Task 3a, Pao): "บริการของเรา" opens the services page (services/index.html), no longer #services.
  const H_NAV = [['หน้าแรก', 'index.html'], ['โปรโมชัน', 'promotions/index.html'], ['เกี่ยวกับเรา', 'about/index.html'], ['บริการของเรา', 'services/index.html'], ['รีวิวจากผู้ใช้บริการ', 'reviews/index.html'], ['คำถามที่พบบ่อย', 'faq/index.html'] /* P1-A13: in the menu panel only; P1-A16: was #faq */, ['บทความ', 'articles/index.html'] /* P1-A13: was #articles */, ['ติดต่อเรา', 'contact/index.html'] /* P1-A15: was #contact */];
  {
    const ctx = await hCtx(1440, false); const p = await ctx.newPage(); await p.goto(BASE);
    const r = await p.evaluate(() => ({
      nav: [...document.querySelectorAll('.site-header nav a')].filter((a) => !a.closest('.site-nav__lang')).map((a) => [a.textContent.trim(), a.getAttribute('href'), a.getAttribute('aria-current')]),
      // P1-A18: the language link: first in the menu panel, and once in the header row, outside the menu
      langs: [...document.querySelectorAll('.site-header .lang-link')].map((a) => [a.closest('nav') ? ([...a.closest('nav').querySelectorAll('a')][0] === a ? 'first in the panel' : 'later in the panel') : 'row', a.getAttribute('href'), a.getAttribute('hreflang'), a.getBoundingClientRect().width > 0]),
      hero: document.querySelector('.hero .btn-secondary').getAttribute('href'),
      ids: [...document.querySelectorAll('[id]')].map((e) => e.id),
    }));
    check(JSON.stringify(r.nav.map(([t, h]) => [t, h])) === JSON.stringify(H_NAV), `7H-2: header menu order + targets (${r.nav.map(([t, h]) => `${t}→${h}`).join(', ')})`);
    check(JSON.stringify(r.langs) === JSON.stringify([['first in the panel', 'en/index.html', 'en', false], ['row', 'en/index.html', 'en', true]]), `7H-2: language link once in the panel (first, hidden while the panel is) and once in the header row, shown (${r.langs.map((x) => x.join(' ')).join('; ')})`);
    const missing = r.nav.filter(([, h]) => h.startsWith('#') && (h === '#' || !r.ids.includes(h.slice(1)))).map(([t, h]) => `${t}→${h}`);
    check(missing.length === 0 && !r.nav.some(([, h]) => h === '#'), `7H-2: every header menu hash is an existing id, no bare "#" (${missing.join(', ') || 'all resolve'})`);
    check(r.nav.filter(([, , c]) => c === 'page').length === 1 && r.nav[0][2] === 'page', `7H-2: aria-current="page" stays on หน้าแรก only`);
    check(r.hero === '#services', `7H-2: hero button "ดูบริการของเรา" still → #services (${r.hero})`);
    await ctx.close();
  }
  for (const [w, mobile] of [[360, true], [768, false], [1440, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 7H-2`;
    for (const [, navHref] of H_NAV.slice(1)) {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE);
      const ready = () => p.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('img')) i.loading = 'eager'; for (const i of document.querySelectorAll('img')) await i.decode().catch(() => {}); });
      await ready();
      const toggle = await p.$('.menu-toggle');
      const usesMenu = toggle && await toggle.isVisible();
      if (usesMenu) await toggle.click();
      const link = p.locator(`.site-header nav a[href="${navHref}"]`);
      if (!(await link.count())) { check(false, `${label} ${navHref}: no header link`); await ctx.close(); continue; }
      // P1-A7 (Task 3a): a menu item that opens another page (services/index.html). Its tap row: the page opens, the menu
      // is closed there and the page's h1 sits under the sticky header and above the action bar. The #services landing
      // rows (same limits as before) then run from the hero button "ดูบริการของเรา", which still targets #services.
      // P1-A10 (Task 4b): "เกี่ยวกับเรา" opens the about page the same way. The #why landing rows (same limits) stay, because
      // #why is the link's target while that page is not built: here the URL jumps to #why directly.
      // P1-A11 (Task 5): "โปรโมชัน" opens the promotions page; the #promotions landing rows (same limits) stay, reached by URL.
      // P1-A12 (Task 6): "รีวิวจากผู้ใช้บริการ" opens the reviews page; the #reviews landing rows (same limits) stay, reached by URL.
      const opensPage = !navHref.startsWith('#'), byUrl = { about: '#why', promotions: '#promotions', reviews: '#reviews', articles: '#articles' /* P1-A13, same limits */, faq: '#faq' /* P1-A16, same limits */ }[navHref.split('/')[0]];
      const href = byUrl ?? (opensPage ? '#services' : navHref);
      if (opensPage) {
        // P1-A13: the one-line menu does not show "คำถามที่พบบ่อย"; its footer link leads there (P1-A16: to the page)
        const footOnly = !usesMenu && navHref === 'faq/index.html';
        if (footOnly) check(!(await link.isVisible()), `${label} #faq: the link is not in the one-line menu`);
        await Promise.all([p.waitForURL((u) => u.pathname.endsWith(`/${navHref}`)), (footOnly ? p.locator('.site-footer nav a[href="faq/index.html"]') : link).click()]);
        await ready();
        const m = await p.evaluate(() => {
          const h1 = document.querySelector('main h1').getBoundingClientRect(), head = document.querySelector('.site-header').getBoundingClientRect(), bar = document.querySelector('.action-bar');
          const barTop = getComputedStyle(bar).display === 'none' ? innerHeight : bar.getBoundingClientRect().top;
          return { path: location.pathname, top: +h1.top.toFixed(1), bottom: +h1.bottom.toFixed(1), headBottom: +head.bottom.toFixed(1), barTop: +barTop.toFixed(1), expanded: document.querySelector('.menu-toggle') ? document.querySelector('.menu-toggle').getAttribute('aria-expanded') : null, menu: document.documentElement.dataset.menu || null };
        });
        const landed = m.path.endsWith(`/${navHref}`) && m.top >= m.headBottom - 0.5 && m.bottom <= m.barTop + 0.5;
        if (usesMenu) check(landed && m.expanded === 'false' && !m.menu, `${label} ${navHref}: mobile menu closed after the tap (aria-expanded ${m.expanded}; opened ${m.path}, h1 ${m.top}…${m.bottom}, header bottom ${m.headBottom}, bar top ${m.barTop})`);
        else check(landed, `${label} ${navHref}: the ${navHref.split('/')[0]} page opens with its h1 under the header and above the action bar (h1 ${m.top}…${m.bottom}, header bottom ${m.headBottom}, bar top ${m.barTop})`);
        await p.goto(BASE); await ready();
        if (byUrl) await p.evaluate((h) => { location.hash = h; }, byUrl);
        else await p.locator('.hero .btn-secondary[href="#services"]').click();
      } else {
        await link.click();
      }
      await p.waitForTimeout(150);
      const r = await p.evaluate((href) => {
        const t = document.querySelector(href), hd = t.querySelector('h2') || t;
        const head = document.querySelector('.site-header').getBoundingClientRect(), bar = document.querySelector('.action-bar');
        const barTop = getComputedStyle(bar).display === 'none' ? innerHeight : bar.getBoundingClientRect().top;
        const hr = hd.getBoundingClientRect();
        return { hash: location.hash, top: +hr.top.toFixed(1), bottom: +hr.bottom.toFixed(1), headBottom: +head.bottom.toFixed(1), barTop: +barTop.toFixed(1), expanded: document.querySelector('.menu-toggle') ? document.querySelector('.menu-toggle').getAttribute('aria-expanded') : null, menu: document.documentElement.dataset.menu || null };
      }, href);
      check(r.hash === href && r.top >= r.headBottom - 0.5 && r.bottom <= r.barTop + 0.5, `${label} ${href}: heading visible under the header and above the action bar (heading ${r.top}…${r.bottom}, header bottom ${r.headBottom}, bar top ${r.barTop})`);
      if (usesMenu && !opensPage) check(r.expanded === 'false' && !r.menu, `${label} ${href}: mobile menu closed after the tap (aria-expanded ${r.expanded})`);
      await p.keyboard.press('Tab');
      const f = await p.evaluate((href) => {
        const t = document.querySelector(href), a = document.activeElement;
        if (!a || a === document.body) return { ok: false, what: 'body' };
        const inside = t.contains(a), after = !!(t.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING);
        return { ok: inside || after, what: `${a.tagName.toLowerCase()} "${(a.textContent || '').trim().slice(0, 16)}" ${inside ? 'inside' : after ? 'after' : 'BEFORE'}` };
      }, href);
      check(f.ok, `${label} ${href}: next Tab goes into or past the section (${f.what})`);
      await ctx.close();
    }
  }

  // ---------- Task 7I: Why photo soft water edge (spec 2026-11-29 task7h-7i); P2-A2b: a moving edge, cut by a polygon ----------
  // The rows below read the still shape (reduced motion); 'A2b edge moves' reads the moving one.
  // Pixel method: the Why section is shot with its text transparent, its band white, the photo box painted pure black
  // (img hidden; the mask still applies), the apricot back layer pure red and the droplets pure blue. Each pixel then says
  // exactly which shape paints there, masks included. Content boxes (text lines, tiles, quote, badge) come from the DOM.
  // P1-A14 (Task 7b): the kids corner photo and the rules between the facts are content, not part of the edge: not painted.
  const I_STYLE = '.why .fact { border-color: transparent !important; } .why .print, .why .print *, .why .slip, .why .paper-seam { visibility: hidden !important; } .why { background: #fff !important; } .why, .why * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; } .why svg, .why img.decor-accent, .why .photo img { visibility: hidden !important; } .why .feature-tile, .why .sample-badge, .why .btn { background: transparent !important; border-color: transparent !important; box-shadow: none !important; } .why .photo { background: #000 !important; } .inside__back { background: #f00 !important; } .site-header, .action-bar { visibility: hidden !important; }';
  const whyPaint = async (p) => {
    // P1-A19: a phone's scrollbar takes no room, but shows for a moment after the scroll and lay over the wave's right end
    await p.addStyleTag({ content: '@media (hover: none) { ::-webkit-scrollbar { display: none; } }' });
    await p.evaluate(async () => { for (const i of document.querySelectorAll('img')) i.loading = 'eager'; await document.fonts.ready; for (const i of document.querySelectorAll('img')) await i.decode().catch(() => {}); });
    const vp = p.viewportSize();
    const secH = await p.evaluate(() => document.querySelector('.why').getBoundingClientRect().height);
    if (secH + 40 > vp.height) await p.setViewportSize({ width: vp.width, height: Math.ceil(secH) + 40 });   // same width → same srcset file
    await p.evaluate(async () => { window.scrollTo(0, document.querySelector('.why').getBoundingClientRect().top + scrollY - 20); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150)))); });
    const geo = await p.evaluate(() => {
      const R = (e) => { const q = e.getBoundingClientRect(); return { left: q.left, top: q.top, right: q.right, bottom: q.bottom, w: q.width, h: q.height }; };
      const sec = document.querySelector('.why'), photo = sec.querySelector('.photo'), img = photo.querySelector('img'), ps = getComputedStyle(photo);
      const runs = []; const wk = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? 1 : 2) });
      for (let n = wk.nextNode(); n; n = wk.nextNode()) { const el = n.parentElement; if (el.closest('.visually-hidden, [hidden], .inside__pic .sample-badge')) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (q.width > 1 && q.height > 1) runs.push({ name: el.className.split(' ')[0] || el.tagName.toLowerCase(), left: q.left, top: q.top, right: q.right, bottom: q.bottom }); }
      // P1-A19: the badge on the reception photo itself stands above the shapes, not beside them
      const boxes = [...sec.querySelectorAll('.fact, .why__quote, .sample-badge, .section-head__title, .btn')].filter((e) => !e.closest('.inside__pic')).map((e) => ({ name: e.className.split(' ')[0], ...R(e) }));
      // counter box (image fractions x 0.34–0.89, y 0.51–0.94, as in the 7B check) through object-fit: cover + object-position
      const ir = R(img), s = Math.max(ir.w / img.naturalWidth, ir.h / img.naturalHeight), dw = img.naturalWidth * s, dh = img.naturalHeight * s;
      const [px, py] = getComputedStyle(img).objectPosition.split(' ').map((v) => parseFloat(v) / 100);
      const ox = ir.left + (ir.w - dw) * px, oy = ir.top + (ir.h - dh) * py;
      const counter = { left: ox + 0.34 * dw, right: ox + 0.89 * dw, top: oy + 0.51 * dh, bottom: oy + 0.94 * dh };
      const back = sec.querySelector('.inside__back');
      const bs = back && getComputedStyle(back);
      return {
        cw: Math.max(document.documentElement.clientWidth, document.documentElement.getBoundingClientRect().width), vw: innerWidth,
        scrollOk: document.documentElement.scrollWidth <= innerWidth,
        sec: R(sec), photo: R(photo), media: R(sec.querySelector('.inside__pic')), runs, boxes, counter,
        clip: ps.clipPath, img: ir,
        back: back ? { ...R(back), display: bs.display, bg: bs.backgroundColor, pe: bs.pointerEvents, aria: back.getAttribute('aria-hidden'), z: bs.zIndex } : null,
        backToken: (() => { const d = document.createElement('div'); d.style.backgroundColor = 'var(--color-chip-apricot)'; document.body.append(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; })(),
      };
    });
    const style = await p.addStyleTag({ content: I_STYLE }); await p.waitForTimeout(80);
    const s = geo.sec;
    const shot = (await p.screenshot({ clip: { x: 0, y: s.top, width: Math.floor(geo.cw), height: s.h } })).toString('base64');
    await style.evaluate((e) => e.remove());
    // classify pixels (1 sample per CSS px) → grid of 0 none, 1 photo (black), 2 back (red), 3 drop (blue)
    const grid = await p.evaluate(async ({ shot, s }) => {
      const im = new Image(); im.src = 'data:image/png;base64,' + shot; await im.decode();
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data, k = c.width / Math.floor(Math.max(document.documentElement.clientWidth, document.documentElement.getBoundingClientRect().width));
      const W = Math.floor(c.width / k), H = Math.floor(c.height / k); const out = [];
      for (let y = 0; y < H; y++) { let row = ''; for (let x = 0; x < W; x++) { const i = (Math.floor(y * k + k / 2) * c.width + Math.floor(x * k + k / 2)) * 4; const r = d[i], gg = d[i + 1], b = d[i + 2]; row += r < 90 && gg < 90 && b < 90 ? '1' : r > 160 && gg < 90 && b < 90 ? '2' : b > 160 && r < 90 && gg < 90 ? '3' : r < 250 || gg < 250 || b < 250 ? '4' : '0'; } out.push(row); }
      return { W, H, rows: out };
    }, { shot, s });
    return { geo, grid };
  };
  // distance-24 test: shape pixels (photo, back, drops) inside any content box grown by 24px
  const nearShapes = (geo, grid, pad) => {
    const hits = new Set(), s = geo.sec;
    for (const b of [...geo.runs, ...geo.boxes]) {
      const x0 = Math.max(0, Math.floor(b.left - pad)), x1 = Math.min(grid.W, Math.ceil(b.right + pad)), y0 = Math.max(0, Math.floor(b.top - s.top - pad)), y1 = Math.min(grid.H, Math.ceil(b.bottom - s.top + pad));
      for (let y = y0; y < y1 && !hits.has(b.name); y++) for (let x = x0; x < x1; x++) if (grid.rows[y][x] !== '0' && grid.rows[y][x] !== '4') { hits.add(b.name); break; }
    }
    return [...hits];
  };
  // skipRight: on phones (mobile emulation) the overlay scrollbar paints a grey bar in the last ~6px after a scroll; it is not page paint
  // skipTop (Task 8D, accepted by Pao 2026-12-01): when the section starts at a fractional y, grid row 0 is shared with
  // the band above (cream-50 blended with the paint-off white, e.g. 253,252,249 at 1280 after 8D) and is not paint of
  // this section. LIMIT: skipTop is 0 or 1 only — exactly that single boundary pixel row, and only when s.top has a
  // fraction (the caller passes 1 only if s.top % 1 > 0.01). Every other row is judged; thresholds unchanged.
  const strayPaint = (grid, skipRight = 0, skipTop = 0) => {
    if (skipTop !== 0 && skipTop !== 1) throw new Error('strayPaint: skipTop must be 0 or 1 (one boundary row)');
    let n = 0, fx = -1, fy = -1;
    for (let y = skipTop; y < grid.H; y++) for (let x = 0; x < grid.W - skipRight; x++) {
      if (grid.rows[y][x] !== '4') continue;
      let near = false;
      for (let dy = -3; dy <= 3 && !near; dy++) { const row = grid.rows[y + dy]; if (!row) continue; for (let dx = -3; dx <= 3; dx++) { const v = row[x + dx]; if (v === '1' || v === '2' || v === '3') { near = true; break; } } }
      if (!near) { n++; if (fx < 0) { fx = x; fy = y; } }
    }
    return { n, x: fx, y: fy };
  };
  const bend = (pts) => { let min = Infinity; for (let i = 8; i + 8 < pts.length; i += 2) { const [A, B, C] = [pts[i - 8], pts[i], pts[i + 8]]; const ab = Math.hypot(A[0] - B[0], A[1] - B[1]), bc = Math.hypot(B[0] - C[0], B[1] - C[1]), ca = Math.hypot(C[0] - A[0], C[1] - A[1]); const area2 = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])); if (area2 > 1e-6) min = Math.min(min, (ab * bc * ca) / (2 * area2)); } return min; };
  const chord = (v) => { const L = Math.ceil(v.length * 0.35); let least = Infinity; for (let a = 0; a + L < v.length; a += 4) { let dev = 0; for (let i = a; i <= a + L; i++) dev = Math.max(dev, Math.abs(v[i] - (v[a] + ((v[a + L] - v[a]) * (i - a)) / L))); least = Math.min(least, dev); } return least; };
  const mean = (v) => v.reduce((a, b) => a + b, 0) / (v.length || 1);
  const seenShare = (grid, s, c) => { let n = 0; for (let y = Math.max(0, Math.ceil(c.top - s.top)); y < Math.min(grid.H, Math.floor(c.bottom - s.top)); y += 2) for (let x = Math.max(0, Math.ceil(c.left)); x < Math.min(grid.W, Math.floor(c.right)); x += 2) if (grid.rows[y][x] === '1') n++; return n / (((c.right - c.left) * (c.bottom - c.top)) / 4); };
  for (const [w, mobile] of [[1024], [1100], [1280], [1440], [1920], [320, true], [360, true], [768], [900]]) {
    const wide = w >= 1024, label = `${w}${mobile ? ' mobile' : ''} 7I`;
    const ctx = await hCtx(w, !!mobile); const p = await ctx.newPage(); await p.emulateMedia({ reducedMotion: 'reduce' }); await p.goto(BASE);
    const { geo, grid } = await whyPaint(p);
    const s = geo.sec, ph = geo.photo, top = Math.round(ph.top - s.top), H = Math.round(ph.h);
    check(ph.left <= 0.5 && Math.abs(ph.top - s.top) <= 1 && (wide ? Math.abs(ph.bottom - s.bottom) <= 1 : ph.right >= geo.cw - 0.5), `${label}: photo from the screen's left edge and the section's top, ${wide ? "over the section's full height" : 'full width'} (${ph.left.toFixed(1)}…${ph.right.toFixed(1)}, ${(ph.top - s.top).toFixed(1)}…${(ph.bottom - s.top).toFixed(1)} of ${s.h.toFixed(1)})`);
    check(/^polygon\(/.test(geo.clip), `${label}: photo cut by a polygon, no picture to load (${geo.clip.slice(0, 30)})`);
    // the edge: from 1024 the rightmost photo pixel of each row down to where the corner turns (68 %); below it the lowest one of each column
    const edge = [], paper = [];
    if (wide) for (let y = 0; y < Math.floor(H * 0.68); y++) { const row = grid.rows[y + top]; edge.push(row.lastIndexOf('1')); paper.push(row.lastIndexOf('2')); }
    else for (let x = 0; x < grid.W; x++) { let e = -1, b = -1; for (let y = grid.H - 1; y >= 0 && e < 0; y--) { const v = grid.rows[y][x]; if (b < 0 && (v === '1' || v === '2')) b = y; if (v === '1') e = y; } edge.push(e); paper.push(b); }
    const dev = chord(edge), r = bend(edge.map((v, i) => [v, i])), peek = mean(edge.map((v, i) => Math.max(0, paper[i] - v)));
    check(dev >= Math.min(3, edge.length * 0.007) && r >= 12, `${label}: the edge has no straight stretch (least bend in any 35 % window ${dev.toFixed(1)}px, need ≥ ${Math.min(3, edge.length * 0.007).toFixed(1)}) and no sharp tip (tightest bend ${r.toFixed(1)}px, need ≥ 12)`);
    const want = wide ? [ph.w * 0.05, ph.w * 0.16] : [8, 30];
    check(!!geo.back && geo.back.bg === geo.backToken && geo.back.aria === 'true' && peek >= want[0] && peek <= want[1], `${label}: paper layer behind it, --color-chip-apricot, aria-hidden, shows ${peek.toFixed(1)}px on average (${want.map((v) => v.toFixed(0)).join('–')})`);
    const near = nearShapes(geo, grid, 16);
    check(near.length === 0, `${label}: every text, strip and button ≥ 16px from photo and paper (${near.join(', ') || 'clear'})`);
    const kept = seenShare(grid, s, geo.counter);
    check(kept >= (wide ? 0.5 : 0.85), `${label}: reception counter ${(kept * 100).toFixed(0)}% visible inside the edge (≥ ${wide ? '50, a tall narrow window' : 85}%)`);
    const stray = strayPaint(grid, mobile ? 8 : 0, s.top % 1 > 0.01 ? 1 : 0);
    check(geo.scrollOk && stray.n === 0, `${label}: no horizontal scroll, no stray paint away from the shapes (${stray.n} px${stray.n ? ', first at x ' + stray.x + ' y ' + stray.y : ''})`);
    await ctx.close();
  }
  // P2-A2b: the moving edge. The browser's frames are handed out by hand, 0.1 s each: a full minute of swells in a moment. At every
  // step the outline of photo and paper keeps clear of the texts; it holds still off the screen and with reduced motion.
  for (const [w, h] of [[320, 740], [390, 844], [820, 1180], [1024, 768], [1280, 720], [1440, 900], [1900, 820]]) {
    const label = `${w} A2b edge moves`, ctx = await browser.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage();
    await p.addInitScript(() => { const q = []; window.__q = q; const own = window.requestAnimationFrame.bind(window); window.__own = own; window.requestAnimationFrame = (f) => q.push(f); });
    await p.goto(BASE);
    const m = await p.evaluate(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms)), photo = document.querySelector('.inside__photo'), back = document.querySelector('.inside__back');
      let t = performance.now(); const step = () => { t += 100; for (const f of window.__q.splice(0)) f(t); };
      await document.fonts.ready; document.documentElement.style.scrollBehavior = 'auto';
      scrollTo(0, 0); await wait(200); for (let i = 0; i < 20; i++) step();
      const early = photo.style.clipPath !== '';
      photo.scrollIntoView({ block: 'center' }); await wait(300);
      const rects = []; const wk = document.createTreeWalker(document.querySelector('.inside__body'), NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() && !n.parentElement.closest('.visually-hidden') ? 1 : 2) });
      for (let n = wk.nextNode(); n; n = wk.nextNode()) { const g = document.createRange(); g.selectNodeContents(n); rects.push(...g.getClientRects()); }
      for (const e of document.querySelectorAll('.slip, .print, .inside .btn')) rects.push(e.getBoundingClientRect());
      const seen = new Set(); let gap = Infinity;
      for (let i = 0; i < 600; i++) {
        step(); seen.add(photo.style.clipPath);
        for (const e of [photo, back]) { const b = e.getBoundingClientRect(); for (const v of e.style.clipPath.matchAll(/([\d.]+)% ([\d.]+)%/g)) { const x = b.left + b.width * v[1] / 100, y = b.top + b.height * v[2] / 100; for (const r of rects) gap = Math.min(gap, Math.hypot(Math.max(0, r.left - x, x - r.right), Math.max(0, r.top - y, y - r.bottom))); } }
      }
      scrollTo(0, document.body.scrollHeight); await wait(300); step(); const a = photo.style.clipPath; for (let i = 0; i < 10; i++) step();
      return { early, n: seen.size, gap, stops: a === photo.style.clipPath };
    });
    check(m.n > 500 && m.gap >= 12, `${label}: a minute of swells, ${m.n} different shapes, never closer than ${m.gap.toFixed(1)}px to a text, strip or button (≥ 12)`);
    check(!m.early && m.stops, `${label}: untouched before it comes on the screen (${!m.early}), stands still after it left (${m.stops})`);
    await p.emulateMedia({ reducedMotion: 'reduce' });
    const calm = await p.evaluate(async () => { const e = document.querySelector('.inside__photo'); e.scrollIntoView({ block: 'center' }); await new Promise((r) => setTimeout(r, 200)); for (const f of window.__q.splice(0)) f(performance.now()); return e.style.clipPath === '' && window.__q.length === 0 && /^polygon/.test(getComputedStyle(e).clipPath); });
    check(calm, `${label}: reduced motion shows the still shape and draws nothing`);
    await ctx.close();
  }
  // forced colours and print: no paper layer, no torn paper, the photo whole
  for (const [w, mobile, mode] of [[360, true, 'forced'], [1440, false, 'forced'], [1440, false, 'print'], [360, true, 'print']]) {
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.emulateMedia(mode === 'forced' ? { forcedColors: 'active' } : { media: 'print' }); await p.goto(BASE);
    const r = await p.evaluate(() => {
      const ph = document.querySelector('.inside__photo'), hid = [...document.querySelectorAll('.inside__back, .paper-seam')];
      return { n: hid.length, shown: hid.filter((e) => e.getBoundingClientRect().width > 0).length, clip: getComputedStyle(ph).clipPath, slips: [...document.querySelectorAll('.slip__paper')].every((e) => getComputedStyle(e).clipPath === 'none' && parseFloat(getComputedStyle(e).borderTopWidth) > 0), w: ph.getBoundingClientRect().width };
    });
    check(r.n === 2 && r.shown === 0 && r.clip === 'none' && r.slips && r.w > 0, `${w} ${mode === 'forced' ? 'forced colours' : 'print'} 7I: paper layer and torn paper hidden, photo whole, hours in plain boxes (shown ${r.shown}, clip ${r.clip})`);
    await ctx.close();
  }

  // ---------- Task 7J: file-open-safe masks (spec 2026-11-29 task7j) ----------
  // file-open-why: opened by double-click (file://), Chrome blocks mask images from other files and a failed mask hides
  // the whole element. Same pixel method as 7I: the photo box must paint (black) over its safe zone, the paper layer
  // (red) must paint, both masks are data: URIs, and the console has no blocked-resource error.
  const FILE_URL = 'file:///C:/Users/hp/Desktop/dente%20web/dist/index.html';   // P1-A5: the built page (node build.mjs --preview)
  for (const [w, mobile] of [[1440, false], [360, true]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 7J file-open-why`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); const errs = [], hints = [];
    // P1-A18: Chrome refuses the font preload hints on file:// (a message per hint, nothing else); the fonts themselves load
    // from the stylesheet. So a message about one of those hints is set apart, and the row asks that every font did load.
    p.on('console', (m) => { if (m.type() === 'error') (/\/assets\/fonts\/[\w-]+\.woff2/.test(`${m.location().url} ${m.text()}`) ? hints : errs).push(m.text().slice(0, 120)); });
    await p.goto(FILE_URL);
    const fonts = await p.evaluate(async () => { await document.fonts.ready; const own = [...document.fonts].filter((f) => /^"?(Kanit|Noto Sans Thai Looped|Mali)"?$/.test(f.family)); const files = [...document.querySelectorAll('link[rel="preload"][as="font"]')].length; return { files, loaded: own.filter((f) => f.status === 'loaded').length, error: own.filter((f) => f.status === 'error').length }; });
    const cuts = await p.evaluate(() => ['.inside__photo', '.inside__back'].map((q) => getComputedStyle(document.querySelector(q)).clipPath.slice(0, 20)));
    const { geo, grid } = await whyPaint(p);
    const s = geo.sec, ph = geo.photo;
    check(cuts.every((c) => /^polygon\(/.test(c)), `${label}: photo and paper cut by polygons, nothing to load (${cuts.join(' / ')})`);
    let n = 0, inn = 0, back = 0;
    for (let y = Math.max(0, Math.ceil(ph.top - s.top)); y < Math.min(grid.H, Math.floor(ph.bottom - s.top)); y += 2) {
      for (let x = Math.ceil(Math.max(0, ph.left)); x < grid.W; x += 2) { const v = grid.rows[y][x]; if (v === '2') back++; if (x < ph.left + ph.w * 0.4 && y > (ph.top - s.top) + ph.h * 0.1 && y < (ph.top - s.top) + ph.h * 0.8) { n++; if (v === '1') inn++; } }
    }
    check(n > 0 && inn / n >= 0.99, `${label}: photo visible over its safe zone (${n ? ((inn / n) * 100).toFixed(1) : 0}% painted)`);
    check(back >= 100, `${label}: paper layer visible (${back} sampled px)`);
    const blocked = errs.filter((e) => /CORS|ERR_FAILED|blocked/i.test(e));
    check(blocked.length === 0 && fonts.error === 0 && fonts.loaded >= fonts.files && fonts.files > 0, `${label}: no blocked-resource console errors (${blocked.join(' | ') || 'none'}; ${hints.length} about font hints); fonts loaded ${fonts.loaded}, of the first screen ${fonts.files}, failed ${fonts.error}`);
    await ctx.close();
  }

  // P2-A2b: "why-top-unchanged" (boxes of commit a6e491c) is gone with the old edge; 7I holds the photo's place below 1024px.

  // ---------- Task 7J-3: footer links + Thai tile phrases ----------
  // footer-links: every footer menu link goes where the header menu link with the same label goes; every "#id" exists;
  // no bare "#" anywhere in the footer (P1-A15: the privacy page exists; before, its link was "#" with data-ph="page-todo").
  {
    const ctx = await hCtx(1440, false); const p = await ctx.newPage(); await p.goto(BASE);
    const r = await p.evaluate(() => {
      const map = (sel) => [...document.querySelectorAll(sel)].map((a) => ({ t: a.textContent.trim(), h: a.getAttribute('href') }));
      const head = map('.site-header nav a'), allFoot = map('.site-footer nav a');
      // Task 4a: "ทันตแพทย์" is the one footer-only link (last, to the dentists page); the other 7 mirror the header.
      const dentists = allFoot.filter((f) => f.t === 'ทันตแพทย์' && f.h === 'dentists/index.html').length === 1 && allFoot.at(-1).t === 'ทันตแพทย์';
      const foot = dentists ? allFoot.slice(0, -1) : allFoot;
      const bad = foot.filter((f) => { const hd = head.find((x) => x.t === f.t); return !hd || hd.h !== f.h || f.h === '#' || (f.h.startsWith('#') && !document.getElementById(f.h.slice(1))); }).map((f) => `${f.t} → ${f.h}`);
      const todo = [...document.querySelectorAll('.site-footer a[href="#"], .site-footer a[data-ph="page-todo"]')].map((a) => a.textContent.trim());
      return { n: foot.length, dentists, bad, todo };
    });
    check(r.n === 8 && r.dentists && r.bad.length === 0, `1440 7J footer-links: 8 (P1-A13: with the questions; before 7) footer menu links match the header menu targets, plus "ทันตแพทย์" last (${r.bad.join(', ') || 'all match'})`);
    check(r.todo.length === 0, `1440 7J footer-links: no "#" link and no page-todo left in the footer (${r.todo.join(', ') || 'ok'})`);
    await ctx.close();
  }
  // tile-phrases: no line starts or ends inside a listed phrase (320/360/390/412, phones), the text is unchanged and
  // not clipped
  // P1-A14 (Task 7b, Pao 2026-12-24): the six tiles became three facts: same rows and widths, read on .fact
  const PHRASES = ['จันทร์–ศุกร์', '17.00–20.00 น.', 'เสาร์–อาทิตย์', 'วันธรรมดา', 'วันหยุด', '09.00–17.00 น.', 'ทันตแพทย์', 'สไลเดอร์', 'พื้นที่', 'เล็กๆ', 'ที่นั่งรอ'];
  const TILE_TEXT = ['เปิดช่วงเย็นวันธรรมดา จันทร์–ศุกร์ 17.00–20.00 น. เสาร์–อาทิตย์และวันหยุดเปิด 09.00–17.00 น.', 'ทันตแพทย์ 7 ท่าน ดูรายชื่อทันตแพทย์' /* P1-A15: was 7 คน */, 'มีมุมให้เด็กเล่น มีสไลเดอร์กับพื้นที่เล่นเล็กๆ อยู่ข้างที่นั่งรอ ตัวอย่าง' /* P2-A2b: the words above the photo */];
  for (const w of [320, 360, 390, 412, 1024, 1440]) {
    const mobile = w < 768, label = `${w}${mobile ? ' mobile' : ''} 7J tile-phrases`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE);
    await p.addStyleTag({ content: '.slip, .print { rotate: none !important; }' });   // P2-A2b: tilted paper: read the lines level
    const r = await p.evaluate(async (PHRASES) => {
      await document.fonts.ready;
      return [...document.querySelectorAll('.fact')].map((tile) => {
        // line index of every character of the tile text (text nodes in order, by the top of each character's box)
        const chars = []; const wk = document.createTreeWalker(tile, NodeFilter.SHOW_TEXT);
        for (let n = wk.nextNode(); n; n = wk.nextNode()) for (let i = 0; i < n.length; i++) { const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1); const q = rg.getClientRects()[0]; chars.push({ c: n.data[i], y: q ? q.top + q.height / 2 : null }); }
        const vis = chars.filter((c) => c.y !== null && c.c.trim() !== '' || c.c === ' ');
        const text = chars.map((c) => c.c).join('').replace(/\s+/g, ' ').trim();
        const ys = [...new Set(vis.filter((c) => c.c.trim()).map((c) => Math.round(c.y)))].sort((a, b) => a - b);
        const lineOf = (y) => ys.findIndex((v) => Math.abs(v - y) < 6);
        const flat = chars.filter((c) => c.c.trim()).map((c) => ({ c: c.c, l: lineOf(c.y) }));
        const s = flat.map((c) => c.c).join('');
        const cut = [];
        for (const ph of PHRASES) { const k = ph.replace(/\s/g, ''); let i = s.indexOf(k); while (i >= 0) { const ls = new Set(flat.slice(i, i + k.length).map((c) => c.l)); if (ls.size > 1) cut.push(ph); i = s.indexOf(k, i + 1); } }
        const span = tile.querySelector(':scope > span'); const tb = tile.getBoundingClientRect();
        // P1-A15: from 1024px the kids photo with its badge stands beside all facts, so its badge is held against the list, not its own fact
        const lb = tile.closest('.fact-list').getBoundingClientRect();
        const clipped = [...tile.querySelectorAll('span, h3, p, a')].filter((e) => !e.closest('.visually-hidden')).some((e) => { const b = e.getBoundingClientRect(), box = tb; return b.right > box.right + 0.5 || b.left < box.left - 0.5; });
        return { text, cut, lines: ys.length, clipped, top: Math.round(tb.top), h: +tb.height.toFixed(1) };
      });
    }, PHRASES);
    const cuts = r.flatMap((t, i) => t.cut.map((c) => `tile ${i + 1}: ${c}`));
    check(cuts.length === 0, `${label}: no line break inside ${PHRASES.join(' / ')} (${cuts.join(', ') || 'none'}; lines ${r.map((t) => t.lines).join(',')})`);
    check(r.length === 3 && r.every((t, i) => t.text === TILE_TEXT[i]), `${label}: tile text unchanged (${r.filter((t, i) => t.text !== TILE_TEXT[i]).map((t) => t.text).join(' | ') || 'same'})`);
    check(r.every((t) => !t.clipped), `${label}: no tile text sticks out of its tile`);
    check(new Set(r.map((t) => t.top)).size === 3, `${label}: one fact per row (tops ${r.map((t) => t.top).join(', ')}; heights ${r.map((t) => t.h).join('/')})`);
    await ctx.close();
  }

  // ---------- Task 7K-1: footer without the operator line, Facebook row (spec 2026-11-29 task7k) ----------
  // footer-no-operator: no "ดำเนินการโดย" in the footer and no .site-footer__legal-name; the licence line stays.
  // footer-facebook: the row right after the LINE row holds one link with exactly the confirmed href, same markup and
  // look as the LINE row (label span lang="en", link class nowrap, same font size / line height / row spacing),
  // rel="noopener", no data-ph, visible, on one line, inside the footer column, at 320/360 (phones) to 1920.
  const FB = 'https://www.facebook.com/denteclinic.khon';
  for (const w of [320, 360, 768, 1024, 1440, 1920]) {
    const mobile = w < 768, label = `${w}${mobile ? ' mobile' : ''} 7K`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE);
    const r = await p.evaluate(async (FB) => {
      await document.fonts.ready;
      const f = document.querySelector('.site-footer');
      const op = { text: f.textContent.includes('ดำเนินการโดย'), cls: !!f.querySelector('.site-footer__legal-name'), licence: !!f.querySelector('.site-footer__licence') };
      const lineA = [...f.querySelectorAll('a')].find((a) => a.getAttribute('href').startsWith('https://line.me/R/ti/p/'));
      const lineP = lineA && lineA.closest('p');
      const fbP = lineP && lineP.nextElementSibling;
      const fbs = [...f.querySelectorAll('a')].filter((a) => /facebook\.com/.test(a.getAttribute('href')));
      const fbA = fbP && fbP.querySelector('a');
      if (!fbA) return { op, fb: null, fbCount: fbs.length };
      const cs = (e) => getComputedStyle(e);
      const box = (e) => e.getBoundingClientRect();
      const rects = fbA.getClientRects();
      const col = box(fbP.parentElement), fa = box(fbA);
      const label = fbP.querySelector(':scope > span');
      return {
        op, fbCount: fbs.length,
        fb: {
          tag: fbP.tagName, href: fbA.getAttribute('href'), rel: fbA.getAttribute('rel'), ph: fbA.hasAttribute('data-ph') || fbP.hasAttribute('data-ph'),
          text: fbA.textContent.trim(), label: label ? label.textContent.trim() : null, lang: label ? label.getAttribute('lang') : null,
          cls: fbA.className, lineCls: lineA.className, links: fbP.querySelectorAll('a').length, imgs: fbP.querySelectorAll('img, svg').length,
          same: ['fontSize', 'lineHeight', 'fontFamily', 'color'].every((k) => cs(fbA)[k] === cs(lineA)[k]) && ['marginBlockStart', 'marginBlockEnd', 'fontSize', 'lineHeight'].every((k) => cs(fbP)[k] === cs(lineP)[k]),
          gapLine: +(box(fbP).top - box(lineP).bottom).toFixed(1), gapPrev: lineP.previousElementSibling ? +(box(lineP).top - box(lineP.previousElementSibling).bottom).toFixed(1) : null,
          hLine: +box(lineP).height.toFixed(1), hFb: +box(fbP).height.toFixed(1),
          oneLine: rects.length === 1, inCol: fa.left >= col.left - 0.5 && fa.right <= col.right + 0.5,
          visible: fa.width > 0 && fa.height > 0 && cs(fbA).visibility === 'visible' && cs(fbP).display !== 'none',
        },
      };
    }, FB);
    check(!r.op.text && !r.op.cls && r.op.licence, `${label} footer-no-operator: no "ดำเนินการโดย", no .site-footer__legal-name, licence line kept (text ${r.op.text}, class ${r.op.cls}, licence ${r.op.licence})`);
    const fb = r.fb;
    check(!!fb && fb.href === FB && r.fbCount === 1, `${label} footer-facebook: row right after the LINE row has the confirmed link, one Facebook link in the footer (${fb ? fb.href : 'no row/link after LINE'}; ${r.fbCount} found)`);
    if (!fb) { await ctx.close(); continue; }
    check(fb.tag === 'P' && fb.label === 'Facebook' && fb.lang === 'en' && fb.text === 'คลินิกทันตกรรมเดนเต้' /* P1-A16: the page's name; was "Dente Clinic" */ && fb.links === 1 && fb.imgs === 0, `${label} footer-facebook: markup like LINE (<p>, label "${fb.label}" lang=${fb.lang}, text "${fb.text}", ${fb.links} link, ${fb.imgs} icon)`);
    check(fb.rel === 'noopener' && !fb.ph && fb.cls === fb.lineCls, `${label} footer-facebook: rel="${fb.rel}", no data-ph (${!fb.ph}), class "${fb.cls}" = LINE "${fb.lineCls}"`);
    check(fb.same && fb.hFb === fb.hLine && (fb.gapPrev === null || Math.abs(fb.gapLine - fb.gapPrev) <= 0.5), `${label} footer-facebook: same type and spacing as the LINE row (styles ${fb.same}, height ${fb.hFb}/${fb.hLine}, gap ${fb.gapLine}/${fb.gapPrev})`);
    check(fb.visible && fb.oneLine && fb.inCol, `${label} footer-facebook: visible, link on one line, inside its column (visible ${fb.visible}, one line ${fb.oneLine}, in column ${fb.inCol})`);
    await ctx.close();
  }

  // ---------- Task 7L: Why photo top edge straight again (owner removed the 7J-2/7K-2 hump; spec 2026-11-29 task7l) ----------
  // why-top-straight (≥ 1024, plus forced colours and print at 1440): the Why photo box, the paper layer box and the media
  // box start at the section top (±1px), and nothing from .why paints above the section top: with Promotions hidden on
  // white and the Why shapes painted solid (photo black, paper red, droplets blue, I_STYLE), the 40px band above the
  // section line holds no shape pixel. The pixel test reads the screenshot at 1x; the section line row itself is skipped.
  const L_STYLE = `${I_STYLE} .promotions { background: #fff !important; } .promotions * { visibility: hidden !important; } body, main { background: #fff !important; }`;
  for (const [w, mode] of [[1024], [1100], [1280], [1440], [1920], [1440, 'forced'], [1440, 'print']]) {
    const label = `${w}${mode ? ' ' + (mode === 'forced' ? 'forced colours' : 'print') : ''} 7L why-top-straight`;
    const ctx = await hCtx(w, false); const p = await ctx.newPage();
    if (mode) await p.emulateMedia(mode === 'forced' ? { forcedColors: 'active' } : { media: 'print' });
    await p.goto(BASE);
    await p.evaluate(async () => { for (const i of document.querySelectorAll('img')) i.loading = 'eager'; await document.fonts.ready; window.scrollTo(0, document.querySelector('.why').getBoundingClientRect().top + scrollY - 200); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150)))); });
    const g = await p.evaluate(() => {
      const top = (sel) => { const e = document.querySelector(sel); if (!e) return null; const q = e.getBoundingClientRect(); return q.width && q.height ? q.top : null; };
      return { sec: top('.why'), photo: top('.why .photo'), back: top('.inside__back'), media: top('.inside__pic'), cw: document.documentElement.clientWidth };
    });
    const off = (v) => (v === null ? null : +(v - g.sec).toFixed(1));
    const boxes = { photo: off(g.photo), paper: off(g.back), media: off(g.media) };
    const bad = Object.entries(boxes).filter(([, v]) => v !== null && Math.abs(v) > 1);
    check(boxes.photo !== null && bad.length === 0, `${label}: photo, paper and media boxes start at the section top ±1px (${Object.entries(boxes).map(([k, v]) => `${k} ${v === null ? 'hidden' : v}`).join(', ')})`);
    if (!mode) {
      const style = await p.addStyleTag({ content: L_STYLE }); await p.waitForTimeout(80);
      const shot = (await p.screenshot({ clip: { x: 0, y: g.sec - 40, width: g.cw, height: 40 } })).toString('base64');
      await style.evaluate((e) => e.remove());
      const hit = await p.evaluate(async ({ shot }) => {
        const im = new Image(); im.src = 'data:image/png;base64,' + shot; await im.decode();
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const gg = c.getContext('2d', { willReadFrequently: true }); gg.drawImage(im, 0, 0);
        const d = gg.getImageData(0, 0, c.width, c.height).data; let n = 0, first = null;
        for (let y = 0; y < c.height - 1; y++) for (let x = 0; x < c.width; x++) { const i = (y * c.width + x) * 4; const r = d[i], g2 = d[i + 1], b = d[i + 2]; const shape = (r < 90 && g2 < 90 && b < 90) || (r > 160 && g2 < 90 && b < 90) || (b > 160 && r < 90 && g2 < 90); if (shape) { n++; if (!first) first = [x, y - c.height]; } }
        return { n, first };
      }, { shot });
      check(hit.n === 0, `${label}: nothing from .why paints in the 40px above the section line (${hit.n} shape px${hit.first ? ', first at x ' + hit.first[0] + ' y ' + hit.first[1] : ''})`);
    }
    await ctx.close();
  }

  // ---------- Task 7M: final Phase 0 QA fixes (report for-claude/qa-final-report.md) ----------
  // Shared helper: line index of every non-space character of an element (by the vertical centre of each character box).
  const charLines = (p, sel) => p.evaluate((sel) => [...document.querySelectorAll(sel)].map((el) => {
    const chars = []; const wk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = wk.nextNode(); n; n = wk.nextNode()) for (let i = 0; i < n.length; i++) { if (!n.data[i].trim()) continue; const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1); const q = rg.getClientRects()[0]; if (q) chars.push({ c: n.data[i], y: q.top + q.height / 2, r: q.right }); }
    const ys = []; for (const c of chars) if (!ys.some((v) => Math.abs(v - c.y) < 8)) ys.push(c.y);
    ys.sort((a, b) => a - b);
    const b = el.getBoundingClientRect();
    return { s: chars.map((c) => c.c).join(''), l: chars.map((c) => ys.findIndex((v) => Math.abs(v - c.y) < 8)), text: el.textContent.replace(/\s+/g, ' ').trim(), lines: ys.length, over: chars.some((c) => c.r > b.right + 0.5), sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
  }), sel);
  const cutIn = (t, phrases) => phrases.filter((ph) => { const k = ph.replace(/\s/g, ''); const i = t.s.indexOf(k); return i >= 0 && new Set(t.l.slice(i, i + k.length)).size > 1; });

  // quote-phrases (7M finding a): the Why tagline never breaks inside ความใส่ใจ or ทุกขั้นตอน (the 1024 "ทุกขั้น / ตอน"
  // split), text unchanged, no character past the quote box, no horizontal scroll, 320 → 1920.
  // Task 8A-3 (Pao 2026-11-30): new draft phrase; its two halves are the whole-word phrases.
  const QUOTE = 'ไม่ต้องกล้า แค่มาก่อนก็พอ', Q_PHRASES = ['ไม่ต้องกล้า', 'แค่มาก่อนก็พอ'];
  for (const w of [320, 340, 360, 390, 412, 430, 600, 768, 1023, 1024, 1060, 1100, 1280, 1440, 1920]) {
    const mobile = w < 768, label = `${w}${mobile ? ' mobile' : ''} 7M quote-phrases`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE); await p.evaluate(() => document.fonts.ready);
    const [t] = await charLines(p, '.why__quote');
    const cut = cutIn(t, Q_PHRASES);
    check(cut.length === 0, `${label}: no line break inside ${Q_PHRASES.join(' / ')} (${cut.join(', ') || 'none'}; ${t.lines} line${t.lines > 1 ? 's' : ''})`);
    check(t.text === QUOTE && !t.over && t.sw <= t.cw, `${label}: text unchanged, nothing past the quote box, no horizontal scroll (${t.text === QUOTE ? 'same text' : t.text}; scroll ${t.sw}/${t.cw})`);
    await ctx.close();
  }

  // service-names (7M): no service name breaks inside ความงาม / ทันตกรรม (1024 and 320 showed "ทันตกรรมความ / งาม"), names unchanged.
  // P1-A7 (Task 3a): the home shows the 7 featured services from services.json (Pao 2026-12-15), labels short-or-full.
  const SVC_NAMES = ['ทันตกรรมทั่วไป', 'ทันตกรรมสำหรับเด็ก', 'จัดฟัน', 'รากฟันเทียม', 'ฟอกสีฟัน', 'ฟันปลอม', 'รักษารากฟัน'];
  for (const w of [320, 360, 390, 768, 1024, 1100, 1440]) {
    const mobile = w < 768, label = `${w}${mobile ? ' mobile' : ''} 7M service-names`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE); await p.evaluate(() => document.fonts.ready);
    const r = await charLines(p, '.service-item__name');
    const cuts = r.flatMap((t) => cutIn(t, ['ความงาม', 'ทันตกรรม']).map((c) => `${t.text}: ${c}`));
    check(cuts.length === 0, `${label}: no line break inside ความงาม / ทันตกรรม (${cuts.join(', ') || 'none'})`);
    check(r.length === 7 && r.every((t, i) => t.text === SVC_NAMES[i] && !t.over), `${label}: names unchanged and inside their boxes`);
    await ctx.close();
  }

  // anchor-glyphs (7M, MASTER §6.2.1 rule 2): after a header menu link, the target heading's TEXT (glyph box, Thai tone
  // marks included) starts ≥ 8px below the sticky header and above the action bar. 1440 showed #articles / #contact with
  // the h2 box 0.3px and the tone marks 4.3px under the header.
  for (const [w, mobile] of [[390, true], [768, false], [1024, false], [1440, false], [1920, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 7M anchor-glyphs`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE); await p.evaluate(() => document.fonts.ready);
    const hrefs = await p.evaluate(() => [...document.querySelectorAll('#site-nav a[href^="#"]')].map((a) => a.getAttribute('href')));
    // P1-A10 (Task 4b): "เกี่ยวกับเรา" opens the about page; #why (its target while that page is not built) by its URL.
    if (!hrefs.includes('#why')) hrefs.splice(1, 0, '#why');
    // P1-A7 (Task 3a): the menu's "บริการของเรา" opens the services page; #services is still reached by the hero button
    // "ดูบริการของเรา", so the 6 targets keep the same limit and #services is followed through that button.
    if (!hrefs.includes('#services')) hrefs.splice(2, 0, '#services');
    // P1-A11 (Task 5): "โปรโมชัน" opens the promotions page; #promotions (same limit) by its URL, as #why.
    if (!hrefs.includes('#promotions')) hrefs.unshift('#promotions');
    // P1-A12 (Task 6): "รีวิวจากผู้ใช้บริการ" opens the reviews page; #reviews (same limit) by its URL too.
    if (!hrefs.includes('#reviews')) hrefs.push('#reviews');
    // P1-A13 (Task 7): "บทความ" opens the articles page, #articles by its URL; #faq is new, by its URL where the one-line
    // menu hides its link. 7 targets (before: 6), same limit.
    if (!hrefs.includes('#faq')) hrefs.push('#faq');   // P1-A16 (Task 8b): the menu opens /faq/; same limit, by URL
    if (!hrefs.includes('#articles')) hrefs.push('#articles');
    if (!hrefs.includes('#contact')) hrefs.push('#contact');   // P1-A15 (Task 8): the menu opens the contact page; same limit, by URL
    const res = [];
    for (const href of hrefs) {
      await p.evaluate(() => window.scrollTo(0, 0));
      if (href === '#services' && !(await p.$('#site-nav a[href="#services"]'))) { await p.click('.hero .btn-secondary[href="#services"]'); await p.waitForTimeout(80); } else if (['#why', '#promotions', '#reviews', '#faq', '#articles', '#contact'].includes(href) && !(await p.$(`#site-nav a[href="${href}"]`))) { await p.evaluate((h) => { location.hash = h; }, href); await p.waitForTimeout(80); } else {
      if (await p.isVisible('.menu-toggle')) await p.click('.menu-toggle');
      await p.click(`#site-nav a[href="${href}"]`); await p.waitForTimeout(80);
      }
      res.push(await p.evaluate((href) => {
        const h = document.querySelector(`${href} h2`) || document.querySelector(href);
        const rg = document.createRange(); rg.selectNodeContents(h); const g = rg.getBoundingClientRect();
        const hb = document.querySelector('.site-header').getBoundingClientRect().bottom;
        const bar = document.querySelector('.action-bar'); const bt = getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().top : innerHeight;
        return { href, gap: +(g.top - hb).toFixed(1), ok: g.top >= hb + 8 && g.bottom <= bt };
      }, href));
    }
    check(res.length === 7 && res.every((r) => r.ok), `${label}: every menu target's heading text lands ≥ 8px under the header (${res.map((r) => `${r.href} ${r.gap}`).join(', ')})`);
    await ctx.close();
  }

  // menu-focus-leaves (7M, SC 2.4.11): with the mobile menu open, Tab past the last item closes the menu, so the next
  // focused element is not under the menu panel; Shift+Tab from the first item to the menu button keeps it open; Esc still
  // closes and returns focus to the button.
  for (const [w, mobile] of [[390, true], [768, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 7M menu-focus-leaves`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE); await p.evaluate(() => document.fonts.ready);
    const state = () => p.evaluate(() => { const e = document.activeElement; const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2))); return { open: document.querySelector('.menu-toggle').getAttribute('aria-expanded') === 'true', name: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 24), visible: !!top && (top === e || e.contains(top)), toggle: e.classList.contains('menu-toggle') }; });
    await p.focus('.menu-toggle'); await p.keyboard.press('Enter');
    for (let i = 0; i < 8; i++) await p.keyboard.press('Tab');   // P1-A19: 8 links in the panel: the language link is in the row here (P1-A18: 9)
    const a = await state();
    check(!a.open && a.visible, `${label}: Tab past the 8th item closes the menu and the next focus ("${a.name}") is visible (open ${a.open}, visible ${a.visible})`);
    await p.keyboard.press('Escape'); await p.focus('.menu-toggle'); await p.keyboard.press('Enter'); await p.keyboard.press('Shift+Tab');
    const b = await state();
    check(b.open && b.toggle, `${label}: Shift+Tab from the first item to the menu button keeps the menu open (open ${b.open}, on button ${b.toggle})`);
    await p.keyboard.press('Tab'); await p.keyboard.press('Escape');
    const c = await state();
    check(!c.open && c.toggle, `${label}: Esc closes and focus returns to the menu button`);
    await ctx.close();
  }

  // touch-targets (7M, MASTER §6.2 / §15.1.2 B1): on phones every visible link and button outside the closed menu is at
  // least 44×44 CSS px (the review "อ่านต่อ" link was 43px wide).
  for (const w of [320, 360, 390]) {
    const label = `${w} mobile 7M touch-targets`;
    const ctx = await hCtx(w, true); const p = await ctx.newPage(); await p.goto(BASE); await p.evaluate(() => document.fonts.ready);
    const small = await p.evaluate(() => [...document.querySelectorAll('a[href], button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('#site-nav') && !e.matches('.skip-link'); }).map((e) => { const r = e.getBoundingClientRect(); return { n: (e.getAttribute('aria-label') || e.textContent).replace(/\s+/g, ' ').trim().slice(0, 24), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; }).filter((x) => x.w < 44 || x.h < 44));
    check(small.length === 0, `${label}: every visible link/button ≥ 44×44 (${small.map((s) => `${s.n} ${s.w}×${s.h}`).join(', ') || 'all'})`);
    await ctx.close();
  }

  // ---------- P1-A14 (Task 7b, Pao 2026-12-24): the facts section "ที่เดนเต้มีอะไรบ้าง" ----------
  // P2-A2b (Pao's prototype): the hours on two torn strips, the dentists with a pill, the kids corner: words above, photo below as a
  // taped print; beside the other facts as soon as the column has room, under them on a phone. Same rows: no icon, photo whole.
  for (const [w, mobile] of [[320, true], [360, true], [390, true], [768, false], [820, false], [1024, false], [1100, false], [1250, false], [1440, false], [1920, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 7b facts`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE); await p.evaluate(() => document.fonts.ready);
    await p.addStyleTag({ content: '.slip, .print { rotate: none !important; }' });
    const m = await p.evaluate(() => {
      const R = (e) => e.getBoundingClientRect(), q = (x) => document.querySelector('.inside ' + x), f = [...document.querySelectorAll('.inside .fact')];
      const img = q('.fact__photo img'), print = R(q('.print')), text = R(q('.fact__text')), title = R(q('.section-head__title')), cw = document.documentElement.clientWidth;
      const slips = [...document.querySelectorAll('.slip')].map((e) => ({ r: R(e), lines: (R(e).height / parseFloat(getComputedStyle(e.querySelector('.slip__time')).fontSize)) })), pills = [...document.querySelectorAll('.inside .btn')];
      const texts = [...document.querySelectorAll('.inside h2, .slip, .inside__close, .fact--dentists')].map(R);
      return {
        n: f.length, icons: f.filter((e) => e.querySelector('svg')).length, order: title.bottom <= slips[0].r.top && slips[0].r.bottom <= slips[1].r.top && slips[1].r.bottom <= R(q('.fact--dentists')).top + 1 && R(q('.fact--dentists')).bottom <= R(q('.inside__close')).top + 1,
        slipsIn: slips.every((x) => x.r.right <= cw - 8), time: Math.min(...[...document.querySelectorAll('.slip__time')].map((e) => parseFloat(getComputedStyle(e).fontSize))),
        pills: pills.map((e) => [Math.round(R(e).height), getComputedStyle(e).fontSize, getComputedStyle(e).borderTopColor, getComputedStyle(e).backgroundColor, getComputedStyle(e).paddingLeft].join(' ')), tall: Math.min(...pills.map((e) => R(e).height)),
        ratio: R(img).width / R(img).height, file: Number(img.getAttribute('width')) / Number(img.getAttribute('height')), w: print.width, big: R(q('.inside__photo')).width, below: text.bottom <= print.top,
        beside: texts.every((x) => x.right <= print.left + 1 || x.bottom <= print.top), under: texts.every((x) => x.bottom <= text.top + 1), inside: print.right <= cw - 8 && print.bottom <= R(q('.paper-seam')).top + 24,
      };
    });
    check(m.n === 3 && m.icons === 0 && m.order, `${label}: 3 facts, no icons, in order: heading, two strips, dentists, quote (${m.n}, ${m.icons}, ${m.order})`);
    check(m.slipsIn && m.time >= 24 - 0.01, `${label}: strips inside the screen, hours ${m.time.toFixed(1)}px (≥ 24)`);
    check(new Set(m.pills).size === 1 && m.pills.length === 2 && m.tall >= 44 - 0.01 /* float rounding */, `${label}: both pills of one kind, ≥ 44px high (${m.pills.join(' | ')})`);
    check(Math.abs(m.ratio - m.file) <= 0.01 && m.below && m.w <= m.big * 0.6, `${label}: kids photo not cropped (shown ${m.ratio.toFixed(3)}, file ${m.file.toFixed(3)}), under its words, smaller than the reception photo (print ${m.w.toFixed(0)}px, ${m.big.toFixed(0)}px)`);
    check((w < 768 ? m.under : m.beside) && m.inside, `${label}: kids corner ${w < 768 ? 'under' : 'beside'} the other facts, clear of the torn paper`);
    await ctx.close();
  }

  // ---------- Task 8A-1: heading marker highlight + two "view all" link types (MASTER v1.10 §4.2.2, §6.2.2, §4.4.2) ----------
  // Pao 2026-11-29: the 4 headers with a "ดู…ทั้งหมด" link (Promotions, Services, Reviews, Articles) each get ONE marker
  // highlight (.heading-mark, a ::before swipe behind the lower half of the text). Links alternate in page order:
  // Type 1 soft pill (.view-all-pill: peach fill, no border) for Promotions + Reviews, Type 2 pen link (.view-all-pen:
  // text + hand-drawn wavy underline ::after) for Services + Articles; same doodle arrow svg (aria-hidden) in all 4.
  const VA_TYPE = { promotions: 'pill', services: 'pen', reviews: 'pill', faq: 'pen' /* P1-A16: the fifth link, below its list */, articles: 'pen' };
  const vaMeasure = (p) => p.evaluate(() => {
    const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
    const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
    const ratio = (a, b) => { const A = parse(a), B = parse(b); if (!A || !B) return 0; const [hi, lo] = [lum(A), lum(B)].sort((x, y) => y - x); return +((hi + 0.05) / (lo + 0.05)).toFixed(2); };
    const clear = (c) => c === 'transparent' || /^rgba\(.*,\s*0\)$/.test(c);   // any alpha-0 colour (forced colours gives rgba(255, 255, 255, 0))
    const effBg = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!clear(c)) return c; } return 'rgb(255, 255, 255)'; };
    const probe = (tok) => { const d = document.createElement('div'); d.style.backgroundColor = tok; document.body.append(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; };
    const action = [probe('var(--color-action)'), probe('var(--color-action-hover)')], canvas = probe('Canvas');
    const shown = (e) => { const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && getComputedStyle(e).display !== 'none'; };
    const pseudo = (el, which) => {   // box of an absolutely positioned pseudo-element (resolved insets on the host's padding box)
      const s = getComputedStyle(el, which);
      if (s.content === 'none' || s.content === 'normal' || s.display === 'none') return null;
      const h = getComputedStyle(el), b = el.getBoundingClientRect();
      const pad = { left: b.left + parseFloat(h.borderLeftWidth), top: b.top + parseFloat(h.borderTopWidth), right: b.right - parseFloat(h.borderRightWidth), bottom: b.bottom - parseFloat(h.borderBottomWidth) };
      return { left: pad.left + parseFloat(s.left), top: pad.top + parseFloat(s.top), right: pad.right - parseFloat(s.right), bottom: pad.bottom - parseFloat(s.bottom), bg: s.backgroundColor, z: s.zIndex };
    };
    const links = [...document.querySelectorAll('main a')].filter((a) => shown(a) && /^ดู\S*ทั้งหมด→?$/.test(a.textContent.replace(/\s+/g, '')));
    const vas = links.map((a) => {
      const s = getComputedStyle(a), q = a.getBoundingClientRect(), svg = a.querySelector('svg');
      const type = a.classList.contains('view-all-pill') ? 'pill' : a.classList.contains('view-all-pen') ? 'pen' : 'none';
      const behind = clear(s.backgroundColor) ? effBg(a.parentElement) : s.backgroundColor;
      const ul = pseudo(a, '::after');
      return {
        sec: a.closest('section').id, type, text: a.textContent.replace(/\s+/g, ' ').trim(), w: +q.width.toFixed(1), h: +q.height.toFixed(1),
        svg: svg ? svg.outerHTML : null, svgHidden: !!svg && svg.getAttribute('aria-hidden') === 'true' && !a.textContent.includes('→'),
        bg: s.backgroundColor, color: s.color, bgClear: clear(s.backgroundColor), canvas, border: parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && !clear(s.borderTopColor),
        radiusOk: parseFloat(s.borderTopLeftRadius) >= q.height / 2 - 0.5, textCr: ratio(s.color, behind),
        ul: ul ? { h: +(ul.bottom - ul.top).toFixed(1), w: +(ul.right - ul.left).toFixed(1), cr: ratio(ul.bg, behind) } : null,
        // CTA colour = the action fill (orange-750) and its hover fill as a background, or orange-750 as text. orange-800
        // (--color-action-hover) is also --color-text-accent, MASTER's link text colour (§3.2.3), so it is allowed as text.
        deco: s.textDecorationLine, usesAction: action.includes(s.backgroundColor) || s.color === action[0],
      };
    });
    const heads = [...document.querySelectorAll('main h2')].map((h) => {
      const marks = [...h.querySelectorAll('.heading-mark')];
      const sec = h.closest('section').id;
      if (marks.length !== 1) return { sec, n: marks.length };
      const m = marks[0], q = m.getBoundingClientRect(), s = getComputedStyle(m), hl = pseudo(m, '::before');
      const b = document.createElement('span'); b.style.cssText = 'display:inline-block;inline-size:0;block-size:0;vertical-align:baseline'; m.append(b);
      const base = b.getBoundingClientRect().top; b.remove();
      const cv = document.createElement('canvas').getContext('2d'); cv.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      const xh = cv.measureText('น').actualBoundingBoxAscent;
      // Task 8A-2: the h2 line box that holds the mark's baseline (h2 top + whole line-heights)
      const hq = h.getBoundingClientRect(), lh = parseFloat(getComputedStyle(h).lineHeight), lineTop = hq.top + Math.floor((base - hq.top) / lh) * lh;
      return {
        sec, n: 1, word: m.textContent, top: q.top, mid: q.top + q.height / 2, base, xh: +xh.toFixed(1), stack: s.position !== 'static' && s.zIndex !== 'auto',
        lineTop, lh,
        hl: hl ? { top: hl.top, bottom: hl.bottom, cover: +((hl.right - hl.left) / q.width).toFixed(2), z: hl.z, cr: ratio(s.color, hl.bg), bg: hl.bg } : null,
      };
    });
    return { vas, heads, markColour: probe('var(--sun-400)') };   // Task 8B-2 (MASTER v1.14 §4.2.2): sun-400, was apricot-300
  });
  for (const [w, mobile] of [[390, true], [768, false], [1024, false], [1440, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 8A-1`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE); await p.evaluate(() => document.fonts.ready);
    const { vas, heads, markColour } = await vaMeasure(p);
    check(vas.length === 5 && vas.every((v) => v.type === VA_TYPE[v.sec]), `${label} view-all-types: 5 "ดู…ทั้งหมด" links, Promotions + Reviews Type 1 pill, Services + Questions + Articles Type 2 pen (${vas.map((v) => `${v.sec}=${v.type}`).join(', ')})`);
    check(vas.length === 5 && vas.every((v) => v.w >= 44 && v.h >= 44), `${label} view-all-target: every link box ≥ 44×44 (${vas.map((v) => `${v.w}×${v.h}`).join(', ')})`);
    check(vas.length === 5 && vas.every((v) => v.svg && v.svgHidden && v.svg === vas[0].svg), `${label} view-all-arrow: same doodle arrow svg in every link, aria-hidden, no "→" text (${vas.map((v) => (v.svg ? (v.svgHidden ? 'svg' : 'svg not hidden') : 'no svg')).join(', ')})`);
    // Task 8A-2 (Pao's 8A-1 review): hand-drawn arrow = a wavy shaft (first path, ≥ 2 curve segments) and an open head
    // (no closed path, no fill), round caps
    const arrowPaths = vas.length ? [...(vas[0].svg || '').matchAll(/ d="([^"]+)"/g)].map((x) => x[1]) : [];
    const shaftCurves = arrowPaths.length ? (arrowPaths[0].match(/[cCsSqQtT]/g) || []).length : 0;
    check(arrowPaths.length >= 2 && shaftCurves >= 2 && arrowPaths.every((d) => !/[zZ]/.test(d)), `${label} view-all-arrow-drawn: wavy shaft (${shaftCurves} curve segments, want ≥ 2) and an open head (${arrowPaths.length} paths, closed: ${arrowPaths.some((d) => /[zZ]/.test(d))})`);
    check(vas.length === 5 && vas.every((v) => v.textCr >= 4.5), `${label} view-all-contrast: link text ≥ 4.5:1 on what is behind it (${vas.map((v) => v.textCr).join(', ')})`);
    const pills = vas.filter((v) => v.type === 'pill'), pens = vas.filter((v) => v.type === 'pen');
    check(pills.length === 2 && pills.every((v) => !v.bgClear && !v.border && v.radiusOk), `${label} view-all-pill: Type 1 has a fill, no border, pill radius (${pills.map((v) => `${v.sec} fill ${!v.bgClear} border ${v.border} round ${v.radiusOk}`).join('; ') || 'none'})`);
    check(pens.length === 3 && pens.every((v) => v.bgClear && !v.border && v.ul && v.ul.h >= 3 && v.ul.w >= 0.8 * v.w - 44 && v.ul.cr >= 3), `${label} view-all-pen: Type 2 is plain text with a drawn underline ≥ 3:1 (${pens.map((v) => `${v.sec} ${v.ul ? `${v.ul.w}×${v.ul.h} ${v.ul.cr}:1` : 'no underline'}`).join('; ') || 'none'})`);
    check(vas.length === 5 && vas.every((v) => !v.usesAction), `${label} view-all-not-cta: no link uses the main CTA colour (${vas.filter((v) => v.usesAction).map((v) => v.sec).join(', ') || 'none'})`);
    // P1-A14 (Task 7b): the marker is on Promotions, Services and Reviews only (Articles had one too)
    check(heads.map((h) => (h.n ? `${h.sec} ${h.n}` : '')).filter(Boolean).join() === 'promotions 1,services 1,reviews 1', `${label} heading-mark-count: one highlight in Promotions, Services and Reviews, none in any other h2 (${heads.map((h) => `${h.sec} ${h.n}`).join(', ')})`);
    const marked = heads.filter((h) => h.n === 1);
    check(marked.length === 3 && marked.every((h) => h.hl && h.stack && parseInt(h.hl.z, 10) < 0 && h.hl.cr >= 4.5), `${label} heading-mark-contrast: drawn behind the text, heading text ≥ 4.5:1 on the highlight (${marked.map((h) => `${h.word} ${h.hl ? h.hl.cr : 'none'}`).join(', ') || 'none'})`);
    // Task 8A-2 (Pao's 8A-1 review, MASTER v1.11): a marker, not an underline. The top edge is at or above 50 % of the h2
    // line box measured from its bottom (covers the lower half) and still below the top of the x-height (Thai upper vowels
    // and tone marks stay on the plain band); the bottom starts just below the baseline (≤ 0.45 × x-height under it).
    check(marked.length === 3 && marked.every((h) => h.hl && (h.lineTop + h.lh - h.hl.top) / h.lh >= 0.5 && h.hl.top > h.base - h.xh && h.hl.bottom > h.base && h.hl.bottom <= h.base + 0.45 * h.xh && h.hl.cover >= 0.9),
      `${label} heading-mark-lower: swipe from just below the baseline up past the line-box middle, below the x-height top (${marked.map((h) => (h.hl ? `${h.word} top at ${(100 * (h.lineTop + h.lh - h.hl.top) / h.lh).toFixed(1)}% of the line box from the bottom, ${(h.base - h.hl.top).toFixed(1)}px above baseline (xh ${h.xh}), bottom ${(h.hl.bottom - h.base).toFixed(1)}px below baseline, cover ${h.hl.cover}` : `${h.word} none`)).join('; ') || 'none'})`);
    check(marked.length === 3 && marked.every((h) => h.hl && h.hl.bg === markColour), `${label} heading-mark-colour: swipe is sun-400 (MASTER v1.14) (${marked.map((h) => `${h.word} ${h.hl ? h.hl.bg : 'none'}`).join(', ')}; want ${markColour})`);
    await ctx.close();
  }
  for (const [w, mobile] of [[390, true], [1440, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} forced colours 8A-1`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.emulateMedia({ forcedColors: 'active' }); await p.goto(BASE); await p.evaluate(() => document.fonts.ready);
    const { vas, heads } = await vaMeasure(p);
    check(heads.every((h) => h.n === 0 || !h.hl), `${label}: no highlight drawn (${heads.filter((h) => h.hl).map((h) => h.word).join(', ') || 'none'})`);
    check(vas.length === 5 && vas.every((v) => (v.bgClear || v.bg === v.canvas) && !v.ul && /underline/.test(v.deco)), `${label}: pill fill and drawn underline gone, all 5 links plainly underlined (${vas.map((v) => `${v.sec} bg ${v.bgClear ? 'none' : v.bg === v.canvas ? 'Canvas' : v.bg} ul ${v.ul ? 'drawn' : 'none'} ${v.deco}`).join('; ')})`);
    await ctx.close();
  }

  // ---------- Task 8A-4: hero leads with social security + real hours and map link (Pao 2026-11-30, confirmed-facts.md) ----------
  // One social-security badge right under the H1: the official SSO logo (assets/img/sso-logo*.webp, scaled only: source
  // 3840×4041) + "ประกันสังคม" (bold) / "ไม่ต้องสำรองจ่าย". The badge background is tilted −1° (MASTER §6.2.14 R2); the
  // logo stays upright (no transform on it or its ancestors). Hours line (2 lines, each no-wrap from 360) above the CTAs.
  // Contact: the same hours in the table, no ตัวอย่าง on hours, Google Maps link to the real URL in a new tab.
  const SSO_RATIO = 3840 / 4041;
  const MAPS_URL = 'https://maps.app.goo.gl/BXjr3trpoaer4Pxg9';
  const T84 = {
    eyebrow: 'คลินิกทันตกรรมเดนเต้', lines: ['ทำฟันกับเดนเต้', 'ใช้ประกันสังคมได้'],   // Pao 2026-11-30: line 2 shortened from "ใช้สิทธิประกันสังคมได้" (301px at 34px wrapped below ~335px)
    lead: 'ขูดหินปูน อุดฟัน ถอนฟัน ผ่าฟันคุด ฟันปลอม ใช้สิทธิได้ แค่พกบัตรประชาชนมาด้วยนะคะ',
    hours: ['จ.–ศ. 17.00–20.00 น.', 'ส.–อา. และวันหยุดนักขัตฤกษ์ 09.00–17.00 น.'], badge: ['ประกันสังคม', 'ไม่ต้องสำรองจ่าย ตัวอย่าง'],   // P1-A19: line 2 waits for the clinic, so a preview marks it
    table: [['จันทร์–ศุกร์', '17.00–20.00 น.'], ['เสาร์–อาทิตย์ และวันหยุดนักขัตฤกษ์', '09.00–17.00 น.']],
  };
  const ssoMeasure = (p) => p.evaluate(async () => {
    await document.fonts.ready;
    for (const i of document.querySelectorAll('.hero img')) i.loading = 'eager';
    await Promise.all([...document.querySelectorAll('.hero img')].map((i) => (i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; }))));
    const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
    const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
    const ratio = (a, b) => { const A = parse(a), B = parse(b); if (!A || !B) return 0; const [hi, lo] = [lum(A), lum(B)].sort((x, y) => y - x); return +((hi + 0.05) / (lo + 0.05)).toFixed(2); };
    const clear = (c) => c === 'transparent' || /^rgba\(.*,\s*0\)$/.test(c);
    const effBg = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!clear(c)) return c; } return 'rgb(255, 255, 255)'; };
    const angle = (t) => { const m = t.match(/matrix\(([^)]+)\)/); if (!m) return 0; const [a, b] = m[1].split(',').map(Number); return +(Math.atan2(b, a) * 180 / Math.PI).toFixed(2); };
    const lines = (el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
    const hero = document.querySelector('.hero'), contact = document.getElementById('contact');
    const h1 = hero.querySelector('h1'), hl = [...h1.querySelectorAll('.hero__line')];
    const badges = [...hero.querySelectorAll('.sso-badge')], badge = badges[0];
    let b = null;
    if (badge) {
      // 8A-5: the badge also holds the frame image; the logo is img.sso-badge__logo, and the tilted "background" is the frame
      const img = badge.querySelector('img.sso-badge__logo'), q = img ? img.getBoundingClientRect() : null, frameEl = badge.querySelector('img.sso-badge__frame');
      const bs = frameEl ? getComputedStyle(frameEl) : getComputedStyle(badge, '::before');
      const turned = []; for (let n = img; n && n !== hero; n = n.parentElement) if (getComputedStyle(n).transform !== 'none') turned.push(n.tagName.toLowerCase() + '.' + n.className);
      const bgCol = !clear(bs.backgroundColor) ? bs.backgroundColor : effBg(badge);
      const texts = [...badge.querySelectorAll('*')].filter((e) => !e.children.length && norm(e.textContent));
      const qb = badge.getBoundingClientRect();
      b = {
        prevIsH1: badge.previousElementSibling === h1,
        img: img ? { loaded: img.complete && img.naturalWidth > 0, src: img.currentSrc.split('/').pop(), w: +q.width.toFixed(2), h: +q.height.toFixed(2), alt: img.getAttribute('alt') } : null,
        turned, tilt: angle(bs.transform), selfTilt: angle(getComputedStyle(badge).transform),
        text: badge.innerText.split('\n').map(norm).filter(Boolean),
        boldTitle: texts.some((e) => norm(e.textContent) === 'ประกันสังคม' && parseInt(getComputedStyle(e).fontWeight, 10) >= 600),
        cr: texts.map((e) => ratio(getComputedStyle(e).color, bgCol)), px: texts.map((e) => parseFloat(getComputedStyle(e).fontSize)),
        border: [badge, 'before'].map((t) => { const s = t === 'before' ? bs : getComputedStyle(badge); return { w: parseFloat(s.borderTopWidth), st: s.borderTopStyle, c: s.borderTopColor }; }),
        frame: frameEl ? { shown: getComputedStyle(frameEl).display !== 'none', loaded: frameEl.complete && frameEl.naturalWidth > 0 } : null,
        logoBorder: img ? (() => { const s = getComputedStyle(img); return { w: parseFloat(s.borderTopWidth), st: s.borderTopStyle, c: s.borderTopColor }; })() : null,
        bg: bgCol, inView: qb.left >= 0 && qb.right <= document.documentElement.clientWidth,
      };
    }
    const hours = hero.querySelector('.hero__hours'), ctas = hero.querySelector('.hero__ctas');
    let h = null;
    if (hours) {
      const ls = [...hours.querySelectorAll('.hero__hours-line')], bg = effBg(hours);
      h = {
        text: ls.map((e) => norm(e.textContent)), lines: ls.map(lines), cr: ls.map((e) => ratio(getComputedStyle(e).color, bg)), px: ls.map((e) => parseFloat(getComputedStyle(e).fontSize)),
        icon: !!hours.querySelector('svg.icon[aria-hidden="true"]'), aboveCta: !!ctas && hours.compareDocumentPosition(ctas) === Node.DOCUMENT_POSITION_FOLLOWING && hours.getBoundingClientRect().bottom <= ctas.getBoundingClientRect().top + 0.5,
      };
    }
    const map = [...contact.querySelectorAll('a')].find((a) => norm(a.textContent) === 'ดูเส้นทางใน Google Maps');
    const rows = [...contact.querySelectorAll('.hours tr')].map((tr) => [norm(tr.querySelector('th')?.textContent), norm(tr.querySelector('td')?.textContent)]);
    const hoursRow = contact.querySelector('.hours')?.closest('.contact-row');
    // Pao 2026-11-30 (8A-4): the long day label may wrap only at the space between its two .nowrap halves; times never wrap
    const tbl = contact.querySelector('.hours');
    const tableFit = tbl ? { right: +tbl.getBoundingClientRect().right.toFixed(1), cw: document.documentElement.clientWidth,
      halves: [...tbl.querySelectorAll('th .nowrap')].map((e) => e.getClientRects().length), tds: [...tbl.querySelectorAll('td')].map((td) => { const r = document.createRange(); r.selectNodeContents(td); return new Set([...r.getClientRects()].map((x) => Math.round(x.bottom))).size; }),   // text line boxes (a td's own height is the row's)
      // Pao 2026-11-30: the time always sits under its day label (stacked at every width), so the Maps pill keeps its room
      stacked: [...tbl.querySelectorAll('tr')].every((tr) => { const th = tr.querySelector('th'), td = tr.querySelector('td'); return th && td && td.getBoundingClientRect().top >= th.getBoundingClientRect().bottom - 0.5; }),
      pillH: (() => { const a = [...contact.querySelectorAll('a')].find((x) => norm(x.textContent) === 'ดูเส้นทางใน Google Maps'); return a ? +a.getBoundingClientRect().height.toFixed(1) : null; })(),
      wholeTh: [...tbl.querySelectorAll('th')].every((th) => th.querySelectorAll('.nowrap').length && norm([...th.querySelectorAll('.nowrap')].map((e) => e.textContent).join(' ')) === norm(th.textContent)) } : null;
    return {
      tableFit,
      eyebrow: norm(hero.querySelector('.eyebrow')?.textContent), eyebrowLang: hero.querySelector('.eyebrow')?.getAttribute('lang'),
      eyebrowTrack: hero.querySelector('.eyebrow') ? getComputedStyle(hero.querySelector('.eyebrow')).letterSpacing : null,
      hl: hl.map((e) => ({ t: norm(e.textContent), accent: e.classList.contains('display-accent'), mark: !!e.querySelector('.heading-mark'), n: lines(e) })), h1Lines: lines(h1),
      lead: norm(hero.querySelector('.hero__lead')?.textContent).replace(/⁠/g, ''), nBadges: badges.length, b, h,
      braces: [hero, contact].map((s) => (s.textContent.match(/\{[^}]*\}/g) || [])).flat(),
      map: map ? { href: map.getAttribute('href'), target: map.getAttribute('target'), rel: (map.getAttribute('rel') || '').split(/\s+/) } : null,
      rows, hoursBadge: hoursRow ? !!hoursRow.querySelector('.sample-badge') : null, hoursNote: !!contact.querySelector('.hours__note'),
    };
  });
  for (const [w, mobile] of [[360, true], [390, true], [768, false], [1024, false], [1280, false], [1440, false], [1920, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 8A-4`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE);
    const m = await ssoMeasure(p);
    check(m.eyebrow === T84.eyebrow && m.eyebrowLang !== 'en', `${label} eyebrow: "${m.eyebrow}" (want "${T84.eyebrow}", not lang="en": ${m.eyebrowLang})`);
    // Pao 2026-11-30: Thai is never letter-spaced (MASTER §4.5 allowed tracking only for the Latin "DENTE CLINIC")
    check(m.eyebrowTrack === 'normal' || parseFloat(m.eyebrowTrack) === 0, `${label} eyebrow-no-tracking: Thai eyebrow letter-spacing ${m.eyebrowTrack}`);
    check(m.hl.length === 2 && m.hl.every((l, i) => l.t === T84.lines[i]) && !m.hl[0].accent && m.hl[1].accent && !m.hl[1].mark, `${label} heading: "${m.hl.map((l) => l.t).join(' / ')}", line 2 accent colour, no highlight (want "${T84.lines.join(' / ')}")`);
    check(m.h1Lines === 2 && m.hl.every((l) => l.n === 1), `${label} heading-one-line: H1 2 lines, each line 1 line (${m.hl.map((l) => l.n).join(',')})`);
    check(m.lead === T84.lead, `${label} lead: "${m.lead}"`);
    check(m.nBadges === 1 && m.b && m.b.prevIsH1, `${label} sso-badge-count: exactly 1 badge in the hero, right under the H1 (${m.nBadges}, after H1: ${m.b ? m.b.prevIsH1 : '-'})`);
    {
      check(!!(m.b && m.b.img && m.b.img.loaded && /^sso-logo/.test(m.b.img.src)), `${label} sso-logo-loaded: logo image loaded (${m.b && m.b.img ? `${m.b.img.src} ${m.b.img.loaded}` : 'no img'})`);
      check(!!(m.b && m.b.img && Math.abs(m.b.img.w / m.b.img.h / SSO_RATIO - 1) <= 0.01 && m.b.img.h >= 40), `${label} sso-logo-ratio: rendered ${m.b && m.b.img ? `${m.b.img.w}×${m.b.img.h} = ${(m.b.img.w / m.b.img.h).toFixed(4)}` : '-'} vs source ${SSO_RATIO.toFixed(4)} (±1 %), height ≥ 40px`);
      // 8A-5: the tilted background layer is now the kraft frame image (was the badge's ::before)
      check(!!(m.b && m.b.turned.length === 0 && m.b.selfTilt === 0 && Math.abs(m.b.tilt + 1) <= 0.05), `${label} sso-tilt: frame (badge background) −1° (${m.b ? m.b.tilt : '-'}°), logo and text upright (transformed: ${m.b ? m.b.turned.join(', ') || 'none' : '-'})`);
      check(!!(m.b && m.b.text.join('|') === T84.badge.join('|') && m.b.boldTitle), `${label} sso-text: "${m.b ? m.b.text.join(' / ') : ''}", title bold (${m.b ? m.b.boldTitle : '-'})`);
      check(!!(m.b && m.b.cr.length >= 2 && m.b.cr.every((c) => c >= 4.5) && m.b.px.every((x) => x >= 15)), `${label} sso-contrast: badge text ≥ 4.5:1 and ≥ 15px (${m.b ? m.b.cr.map((c, i) => `${c}:1 ${m.b.px[i]}px`).join(', ') : '-'})`);
      // 8A-5 (Pao 2026-11-30): the dashed sticker edge is replaced by the kraft paper frame image (the frame IS the sticker)
      check(!!(m.b && m.b.frame && m.b.frame.loaded && m.b.frame.shown && m.b.border.every((x) => x.st !== 'dashed')), `${label} sso-edge: kraft frame shown, no dashed edge (frame ${m.b && m.b.frame ? m.b.frame.loaded : '-'}; ${m.b ? m.b.border.map((x) => `${x.w}px ${x.st}`).join(' / ') : '-'})`);
      check(!!(m.b && m.b.inView), `${label} sso-in-view: badge inside the content width`);
      check(!!(m.h && m.h.cr.length === 2 && m.h.cr.every((c) => c >= 4.5) && m.h.px.every((x) => x >= 15)), `${label} hours-contrast: hero hours ≥ 4.5:1, ≥ 15px (${m.h ? m.h.cr.map((c, i) => `${c}:1 ${m.h.px[i]}px`).join(', ') : 'no hours line'})`);
    }
    check(!!(m.h && m.h.text.join('|') === T84.hours.join('|') && m.h.icon && m.h.aboveCta), `${label} hours-text: "${m.h ? m.h.text.join(' / ') : ''}", clock icon ${m.h ? m.h.icon : '-'}, above the CTAs ${m.h ? m.h.aboveCta : '-'}`);
    check(!!(m.h && m.h.lines.length === 2 && m.h.lines.every((n) => n === 1)), `${label} hours-nowrap: each hours line on 1 line (${m.h ? m.h.lines.join(',') : '-'})`);
    check(m.braces.length === 0, `${label} no-placeholder: no {…} left in the hero or contact (${m.braces.join(', ') || 'none'})`);
    check(!!(m.map && m.map.href === MAPS_URL && m.map.target === '_blank' && m.map.rel.includes('noopener')), `${label} maps-link: ${m.map ? `${m.map.href} target=${m.map.target} rel=${m.map.rel.join(' ')}` : 'missing'}`);
    check(m.rows.length === 2 && m.rows.every((r, i) => r[0] === T84.table[i][0] && r[1] === T84.table[i][1]) && m.hoursBadge === false && !m.hoursNote, `${label} contact-hours: ${m.rows.map((r) => r.join(' ')).join(' / ')}; ตัวอย่าง on hours ${m.hoursBadge}; holiday note ${m.hoursNote}`);
    const tf = m.tableFit;
    check(!!(tf && tf.right <= tf.cw && tf.wholeTh && tf.halves.length >= 3 && tf.halves.every((n) => n === 1) && tf.tds.every((n) => n === 1)), `${label} contact-hours-fit: table inside the screen (right ${tf ? `${tf.right} ≤ ${tf.cw}` : '-'}), day labels made of whole .nowrap phrases (${tf ? tf.wholeTh : '-'}), each phrase 1 line (${tf ? tf.halves.join(',') : '-'}), times 1 line (${tf ? tf.tds.join(',') : '-'})`);
    check(!!(tf && tf.stacked), `${label} contact-hours-stacked: each time under its day label (${tf ? tf.stacked : '-'})`);
    // P1-A15 (Task 8): a full button in the map's place, 48px (before: a 44px pill under the map card)
    check(!!(tf && tf.pillH !== null && tf.pillH >= 47.99 && tf.pillH <= 48.5), `${label} maps-button-one-line: "ดูเส้นทางใน Google Maps" button ${tf ? tf.pillH : '-'}px tall (one line = 48px)`);
    await ctx.close();
  }
  for (const [w, mobile] of [[390, true], [1440, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} forced colours 8A-4`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.emulateMedia({ forcedColors: 'active' }); await p.goto(BASE);
    const m = await ssoMeasure(p);
    // 8A-5: in forced colours the frame image is hidden and the logo carries the visible system-colour border
    const lb = m.b && m.b.logoBorder;
    check(!!(lb && lb.w > 0 && lb.st !== 'none' && lb.st !== 'hidden' && !/^rgba\(.*,\s*0\)$/.test(lb.c) && lb.c !== m.b.bg), `${label}: logo keeps a visible border (${lb ? `${lb.w}px ${lb.st} ${lb.c}` : 'no logo'}; exact 1px width is checked in 8A-5)`);
    check(!!(m.b && m.b.cr.length >= 2 && m.b.cr.every((c) => c >= 4.5)), `${label}: badge text readable ≥ 4.5:1 (${m.b ? m.b.cr.join(', ') : '-'})`);
    check(!!(m.b && m.b.img && m.b.img.loaded), `${label}: logo still shown`);
    await ctx.close();
  }

  // ---------- Task 8A-5: lead nowrap, readable Thai eyebrow, Thai contact heading, SSO logo in a kraft paper frame (Pao 2026-11-30) ----------
  // Fix 1: "ใช้สิทธิได้" whole. Fix 2: eyebrow one step up the type scale (--text-sm 15px → --text-body 17→18px), one line,
  // ≥ 4.5:1, no tracking. Fix 3: contact h2 "ติดต่อเดนเต้", washi tape sticker kept.
  // Fix 4: the frame (assets/img/sso-frame*.webp from for-claude/reference/sso-frame-kraft.png 1228×1266; inner window
  // measured x 231–1022, y 233–1020) holds the unchanged logo, upright, ≥ 4px inside the window. The frame may tilt ≤ 1°
  // (R2). Below 1320 one row under the H1: frame 96px, text right, vertically centred; from 1320 the badge sits right of
  // the H1, frame 140px, text centred under it. Pao 2026-11-30: 1024–1279 has no room beside the H1; then 1320, not 1280,
  // because at 1280–1310 the wider fallback font painted the H1 on 3 lines until Kanit loaded (CLS 0.025).
  const F85 = { lead: 'ใช้สิทธิได้', contact: 'ติดต่อเดนเต้', beside: 1320, heroMax1440: 655.6,   // 655.6 = Step 0 hero height at 1440
    win: { l: 231 / 1228, t: 233 / 1266, r: 1023 / 1228, b: 1021 / 1266 }, frameRatio: 1228 / 1266, logoRatio: 3840 / 4041 };
  const m85 = (p) => p.evaluate(async () => {
    await document.fonts.ready;
    for (const i of document.querySelectorAll('.hero img')) i.loading = 'eager';
    await Promise.all([...document.querySelectorAll('.hero img')].map((i) => (i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; }))));
    const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
    const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
    const ratio = (a, b) => { const A = parse(a), B = parse(b); if (!A || !B) return 0; const [hi, lo] = [lum(A), lum(B)].sort((x, y) => y - x); return +((hi + 0.05) / (lo + 0.05)).toFixed(2); };
    const clear = (c) => c === 'transparent' || /^rgba\(.*,\s*0\)$/.test(c);
    const effBg = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!clear(c)) return c; } return 'rgb(255, 255, 255)'; };
    const angle = (t) => { const m = t.match(/matrix\(([^)]+)\)/); if (!m) return 0; const [a, b] = m[1].split(',').map(Number); return +(Math.atan2(b, a) * 180 / Math.PI).toFixed(3); };
    const textRects = (el) => { const g = document.createRange(); g.selectNodeContents(el); return [...g.getClientRects()].filter((q) => q.width > 0); };
    const lineCount = (el) => new Set(textRects(el).map((q) => Math.round(q.bottom))).size;
    const R = (q) => ({ l: +q.left.toFixed(1), t: +q.top.toFixed(1), r: +q.right.toFixed(1), b: +q.bottom.toFixed(1), w: +q.width.toFixed(1), h: +q.height.toFixed(1) });
    const hero = document.querySelector('.hero');
    // 8A-5 (Pao): kept whole by U+2060 word joiners inside one text node (a .nowrap span made the font swap move the
    // text after it a whole line at 1024: hero CLS 0.067)
    const leadEl = hero.querySelector('.hero__lead'), WJ = 'ใช้⁠สิทธิ⁠ได้';
    const wjNode = [...leadEl.childNodes].find((n) => n.nodeType === 3 && n.textContent.includes(WJ));
    let wjLines = 0;
    if (wjNode) { const g = document.createRange(), i0 = wjNode.textContent.indexOf(WJ); g.setStart(wjNode, i0); g.setEnd(wjNode, i0 + WJ.length); wjLines = new Set([...g.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.bottom))).size; }
    const nw = { found: !!wjNode, lines: wjLines, spans: leadEl.querySelectorAll('.nowrap').length };
    const eb = hero.querySelector('.eyebrow'), es = getComputedStyle(eb);
    const eyebrow = { px: parseFloat(es.fontSize), weight: parseInt(es.fontWeight, 10), track: es.letterSpacing, lines: lineCount(eb), cr: ratio(es.color, effBg(eb)), rect: R(textRects(eb).reduce((a, q) => ({ left: Math.min(a.left, q.left), top: Math.min(a.top, q.top), right: Math.max(a.right, q.right), bottom: Math.max(a.bottom, q.bottom), width: 0, height: 0 }), { left: 1e9, top: 1e9, right: -1e9, bottom: -1e9 })) };
    const ch = document.getElementById('contact-title');
    const contact = ch ? { t: norm([...ch.childNodes].filter((n) => !(n.nodeType === 1 && n.tagName.toLowerCase() === 'svg')).map((n) => n.textContent).join('')), tape: !!ch.querySelector('svg.decor-sticker--pin[data-decor="pin"]') } : null;   // Task 8H: the heading sticker is now a map pin (key kept)
    // frame + logo
    const badge = hero.querySelector('.sso-badge'), h1 = hero.querySelector('h1');
    let f = null;
    if (badge) {
      const fr = badge.querySelector('img.sso-badge__frame'), lg = badge.querySelector('img.sso-badge__logo'), tx = badge.querySelector('.sso-badge__text');
      const bs = getComputedStyle(badge), bb = getComputedStyle(badge, '::before');
      const rot = []; let net = 0;
      for (let n = lg; n && n !== document.body; n = n.parentElement) { const a = angle(getComputedStyle(n).transform); if (a) { rot.push(`${n.tagName.toLowerCase()}.${n.className} ${a}°`); net += a; } }
      let inside = null, frameTilt = null;
      if (fr && lg) {
        frameTilt = angle(getComputedStyle(fr).transform);
        const q = fr.getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2, W = fr.offsetWidth, H = fr.offsetHeight, a = frameTilt * Math.PI / 180;
        const pt = (u, v) => { const x = (u - 0.5) * W, y = (v - 0.5) * H; return [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)]; };
        const w = window.__F85win;
        const quad = [pt(w.l, w.t), pt(w.r, w.t), pt(w.r, w.b), pt(w.l, w.b)];
        const lq = lg.getBoundingClientRect(), corners = [[lq.left, lq.top], [lq.right, lq.top], [lq.right, lq.bottom], [lq.left, lq.bottom]];
        let min = Infinity;   // signed distance of each logo corner to each window edge (inside > 0; clockwise quad on screen)
        for (let i = 0; i < 4; i++) { const [x1, y1] = quad[i], [x2, y2] = quad[(i + 1) % 4], L = Math.hypot(x2 - x1, y2 - y1); for (const [x, y] of corners) min = Math.min(min, ((x2 - x1) * (y - y1) - (y2 - y1) * (x - x1)) / L); }
        inside = +min.toFixed(2);
      }
      const h1Right = Math.max(...[...h1.querySelectorAll('.hero__line')].map((l) => Math.max(...textRects(l).map((q) => q.right))));
      const tq = tx ? tx.getBoundingClientRect() : null, fq = fr ? fr.getBoundingClientRect() : null;
      const media = hero.querySelector('.hero__media').getBoundingClientRect(), col = hero.querySelector('.hero__text').getBoundingClientRect();
      // blob boxes from the pseudo-elements' used sizes (each is absolutely positioned inside its host)
      const blobs = [['.hero__inner', '::after'], ['.hero', '::before'], ['.hero__media', '::before'], ['.hero__media .photo', '::before']].map(([s, ps]) => {
        const host = hero.matches(s) ? hero : hero.querySelector(s); if (!host) return null; const c = getComputedStyle(host, ps); if (c.content === 'none' || c.display === 'none') return null;
        const hq = host.getBoundingClientRect(), wd = parseFloat(c.width), ht = parseFloat(c.height);
        const l = c.left !== 'auto' ? hq.left + parseFloat(c.left) : hq.right - parseFloat(c.right) - wd, t = c.top !== 'auto' ? hq.top + parseFloat(c.top) : hq.bottom - parseFloat(c.bottom) - ht;
        return { n: `${s}${ps}`, l, t, r: l + wd, b: t + ht };
      }).filter(Boolean);
      const bq = badge.getBoundingClientRect();
      const gap = (a, b) => Math.max(a.l - b.r, b.l - a.r, a.t - b.b, b.t - a.b);
      const B = { l: bq.left, t: bq.top, r: bq.right, b: bq.bottom };
      f = {
        frame: fr ? { loaded: fr.complete && fr.naturalWidth > 0, src: fr.currentSrc.split('/').pop(), nat: fr.naturalWidth, w: fr.offsetWidth, h: fr.offsetHeight, alt: fr.getAttribute('alt'), shown: getComputedStyle(fr).display !== 'none' } : null,
        logo: lg ? { loaded: lg.complete && lg.naturalWidth > 0, w: +lg.getBoundingClientRect().width.toFixed(2), h: +lg.getBoundingClientRect().height.toFixed(2), alt: lg.getAttribute('alt'), border: (() => { const s = getComputedStyle(lg); return { w: parseFloat(s.borderTopWidth), st: s.borderTopStyle, c: s.borderTopColor }; })() } : null,
        frameTilt, rot, net: +net.toFixed(3), inside,
        oldSticker: { border: bs.borderTopStyle !== 'none' && parseFloat(bs.borderTopWidth) > 0, shadow: bs.boxShadow !== 'none', bg: !clear(bs.backgroundColor), before: bb.content !== 'none' && bb.content !== 'normal' },
        frameBox: fq ? R(fq) : null, textBox: tq ? R(tq) : null, h1: R(h1.getBoundingClientRect()), h1Right: +h1Right.toFixed(1), badge: R(bq), media: R(media), col: R(col),
        textCentred: tx && fq ? [...tx.children].every((e) => { const r = textRects(e); const l = Math.min(...r.map((q) => q.left)), rr = Math.max(...r.map((q) => q.right)); return Math.abs((l + rr) / 2 - (fq.left + fq.width / 2)) <= 1.5; }) : false,
        blobGap: blobs.map((x) => ({ n: x.n, g: +gap(B, x).toFixed(1) })),
      };
    }
    // what "1px" computes to in this browser (headless Chromium reports 1px borders as 0.793651px here)
    const probe = document.createElement('div'); probe.style.border = '1px solid'; document.body.append(probe); const onePx = parseFloat(getComputedStyle(probe).borderTopWidth); probe.remove();
    return { nw, eyebrow, contact, f, onePx, hero: +hero.getBoundingClientRect().height.toFixed(1), vw: document.documentElement.clientWidth };
  });
  for (const [w, mobile] of [[320, true], [360, true], [390, true], [768, false], [1024, false], [1280, false], [1319, false], [1320, false], [1440, false], [1920, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 8A-5`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE);
    await p.evaluate((win) => { window.__F85win = win; }, F85.win);
    const m = await m85(p);
    // fix 1
    check(m.nw.found && m.nw.lines === 1 && m.nw.spans === 0, `${label} lead-whole: "${F85.lead}" joined with U+2060 in the lead text, on ${m.nw.lines} line (want 1), .nowrap spans in the lead ${m.nw.spans} (want 0)`);
    // fix 2
    const e = m.eyebrow;
    check(e.px >= 17 && e.weight >= 500, `${label} eyebrow-size: ${e.px}px weight ${e.weight} (want ≥ 17px, one step up from --text-sm 15px)`);
    check(e.lines === 1 && (e.track === 'normal' || parseFloat(e.track) === 0) && e.cr >= 4.5, `${label} eyebrow-readable: ${e.lines} line, letter-spacing ${e.track}, ${e.cr}:1`);
    // fix 3
    check(!!(m.contact && m.contact.t === F85.contact && m.contact.tape), `${label} contact-heading: "${m.contact ? m.contact.t : '-'}" (want "${F85.contact}"), map pin sticker (8H) ${m.contact ? m.contact.tape : '-'}`);
    // fix 4
    const f = m.f, wide = w >= F85.beside, fw = wide ? 140 : 96;
    check(!!(f && f.frame && f.frame.loaded && /^sso-frame(-2x)?\.webp$/.test(f.frame.src) && [140, 280].includes(f.frame.nat) && f.frame.alt === ''), `${label} sso-frame-loaded: ${f && f.frame ? `${f.frame.src} natural ${f.frame.nat}px loaded ${f.frame.loaded} alt="${f.frame.alt}"` : 'no frame img'}`);
    check(!!(f && f.frame && Math.abs(f.frame.w - fw) <= 0.5 && Math.abs(f.frame.w / f.frame.h / F85.frameRatio - 1) <= 0.01), `${label} sso-frame-width: ${f && f.frame ? `${f.frame.w}×${f.frame.h}` : '-'} (want ${fw}px wide, source ratio)`);
    check(!!(f && f.logo && f.logo.loaded && f.logo.alt === '' && Math.abs(f.logo.w / f.logo.h / F85.logoRatio - 1) <= 0.01), `${label} sso-logo-in-frame: logo loaded, alt="", ratio ${f && f.logo ? (f.logo.w / f.logo.h).toFixed(4) : '-'} vs ${F85.logoRatio.toFixed(4)} ±1 %`);
    check(!!(f && f.inside !== null && f.inside >= 4), `${label} sso-logo-inside-window: logo ≥ 4px inside the frame's measured window (min ${f ? f.inside : '-'}px)`);
    check(!!(f && f.net === 0 && f.frameTilt !== null && Math.abs(f.frameTilt) <= 1), `${label} sso-rotation: logo net rotation ${f ? f.net : '-'}° (${f && f.rot.length ? f.rot.join(', ') : 'no transform on logo or ancestors'}), frame tilt ${f ? f.frameTilt : '-'}° (≤ 1°)`);
    check(!!(f && !Object.values(f.oldSticker).some(Boolean)), `${label} sso-no-old-sticker: badge has no border/shadow/surface/::before (${f ? JSON.stringify(f.oldSticker) : '-'})`);
    if (f && f.frameBox && f.textBox) {
      if (wide) {
        check(f.badge.t < f.h1.b && f.badge.l >= f.h1Right + 16 && f.badge.r <= f.col.r + 0.5 && f.badge.r + 16 <= f.media.l, `${label} sso-beside-h1: badge ${f.badge.l}–${f.badge.r} × ${f.badge.t}–${f.badge.b}, H1 text right ${f.h1Right} (+16), H1 bottom ${f.h1.b}, column right ${f.col.r}, photo column left ${f.media.l} (−16)`);
        check(f.textBox.t >= f.frameBox.t + f.frame.h - 1 && f.textCentred, `${label} sso-text-under-frame: text top ${f.textBox.t} under frame (${(f.frameBox.t + f.frame.h).toFixed(1)}), each line centred under the frame ${f.textCentred}`);
      } else {
        check(f.badge.t >= f.h1.b - 0.5 && f.frameBox.r <= f.textBox.l && Math.abs((f.textBox.t + f.textBox.b) / 2 - (f.frameBox.t + f.frameBox.b) / 2) <= 2, `${label} sso-row: badge under the H1 (${f.badge.t} ≥ ${f.h1.b}), frame left of the text (${f.frameBox.r} ≤ ${f.textBox.l}), text centred on the frame (${((f.textBox.t + f.textBox.b) / 2).toFixed(1)} vs ${((f.frameBox.t + f.frameBox.b) / 2).toFixed(1)})`);
      }
      // brief: ≥ 16px from every blob for the badge beside the H1 (≥ 1280). Below 1280 the badge sits at the text column's
      // left edge like all hero text, and the ≥ 768 leaf blob (.hero::before) is drawn to stop 8px short of that column.
      const minGap = wide ? 16 : 8;
      check(f.badge.r <= m.vw && f.blobGap.every((x) => x.g >= minGap), `${label} sso-clear: inside the screen, ≥ ${minGap}px from every hero blob (${f.blobGap.map((x) => `${x.n} ${x.g}`).join(', ')})`);
    } else check(false, `${label} sso-layout: frame or text missing`);
    if (w === 1440) check(m.hero <= F85.heroMax1440, `${label} hero-not-taller: hero ${m.hero}px ≤ Step 0 ${F85.heroMax1440}px`);
    await ctx.close();
  }
  // cold load (fresh context, fonts from the network): the H1 is 2 lines already at first paint and the font swap moves
  // nothing (CLS 0.00 as in 7A outside 768–1024), around the beside-layout boundary
  for (const w of [1280, 1319, 1320, 1440]) {
    const label = `${w} 8A-5 cold load`;
    const ctx = await hCtx(w, false); const p = await ctx.newPage();
    await p.addInitScript(() => { window.__cls85 = 0; window.__h1first = null; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls85 += e.value; }).observe({ type: 'layout-shift', buffered: true }); document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(() => { const h = document.querySelector('.hero__title'); window.__h1first = h ? +(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)).toFixed(2) : null; })); });
    await p.goto(`${BASE}?cold=${Date.now()}`);
    const r = await p.evaluate(async () => { await document.fonts.ready; await new Promise((res) => setTimeout(res, 500)); return { cls: window.__cls85, first: window.__h1first }; });
    check(r.first !== null && Math.round(r.first) === 2 && r.cls.toFixed(2) === '0.00', `${label}: H1 ${r.first} lines at first paint (want 2), CLS ${r.cls.toFixed(4)} (want 0.00)`);
    await ctx.close();
  }
  for (const [w, mobile] of [[390, true], [1440, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} forced colours 8A-5`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.emulateMedia({ forcedColors: 'active' }); await p.goto(BASE);
    await p.evaluate((win) => { window.__F85win = win; }, F85.win);
    const mf = await m85(p), f = mf.f;
    check(!!(f && f.frame && !f.frame.shown), `${label}: frame image hidden (${f && f.frame ? f.frame.shown : 'no frame'})`);
    check(!!(f && f.logo && f.logo.loaded && f.logo.border.w >= mf.onePx && f.logo.border.st === 'solid' && !/^rgba\(.*,\s*0\)$/.test(f.logo.border.c)), `${label}: logo shown with a 1px system-colour border (${f && f.logo ? `${f.logo.border.w}px ${f.logo.border.st} ${f.logo.border.c}; 1px computes ${mf.onePx}px` : '-'})`);
    check(!!(f && f.logo && Math.abs(f.logo.w / f.logo.h / F85.logoRatio - 1) <= 0.01), `${label}: logo ratio kept (${f && f.logo ? `${f.logo.w}×${f.logo.h}` : '-'})`);
    await ctx.close();
  }

  // ---------- Task 8B-2: yellow accent spots, stronger orange, warm service tints (Pao 2026-11-30 "a + b", MASTER v1.14) ----------
  // Yellow sun-400 only on the listed small spots (heading highlight, the 3 heading stickers, Type 1 pill, promotion badge;
  // pill hover sun-200); never as text colour; any other sun-400 background no larger than a promotion badge. One action
  // orange site-wide (header = hero = action bar). Hero only: display line and blobs. One warm tint per service circle.
  const C82 = {
    sun400: 'rgb(255, 218, 92)', sun200: 'rgb(255, 229, 143)', action: 'rgb(191, 74, 10)', hover: 'rgb(160, 64, 12)',
    display: 'rgb(220, 90, 16)', blob: 'rgb(255, 193, 151)',
    tints: ['rgb(255, 223, 200)', 'rgb(255, 234, 176)', 'rgb(255, 214, 200)', 'rgb(255, 227, 211)', 'rgb(255, 226, 168)', 'rgb(255, 216, 224)', 'rgb(248, 226, 198)'],
  };
  const m82 = (p, c) => p.evaluate((C) => {
    const cs = (el, ps) => getComputedStyle(el, ps || null);
    const all = (s) => [...document.querySelectorAll(s)];
    const area = (q) => q.width * q.height;
    const tag = (e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : ''}`;
    const marks = all('.heading-mark').map((e) => cs(e, '::before').backgroundColor);
    const stickers = all('svg.decor-sticker').map((e) => `${e.dataset.decor}:${cs(e).fill}`);
    const pills = all('.view-all-pill').map((e) => cs(e).backgroundColor);
    const badges = all('.promo-badge').map((e) => cs(e).backgroundColor);
    const badgeArea = Math.max(...all('.promo-badge').map((e) => area(e.getBoundingClientRect())));
    const hdr = document.querySelector('.site-header .btn-primary'), hero = document.querySelector('.hero .btn-primary'), bar = document.querySelector('.action-bar .btn-primary');
    const ctas = { header: hdr ? cs(hdr).backgroundColor : null, hero: hero ? cs(hero).backgroundColor : null, bar: bar ? cs(bar).backgroundColor : null };
    const others = all('.btn-primary').map((e) => cs(e).backgroundColor);
    const display = all('.display-accent').map((e) => ({ c: cs(e).color, inHero: !!e.closest('.hero') }));
    const heroEl = document.querySelector('.hero');
    const blob = { token: cs(heroEl).getPropertyValue('--color-decor-soft').trim(), photo: cs(document.querySelector('.hero__media .photo'), '::before').backgroundColor };
    const circles = all('.service-list > li .service-item__circle').map((e) => cs(e).backgroundColor);
    const icons = all('.service-list > li .service-item__circle').map((e) => cs(e).color);
    // text colour scan: every element with its own visible text
    const yellowText = [];
    for (const e of document.body.querySelectorAll('*')) {
      const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!own) continue;
      const col = cs(e).color;
      if (col === C.sun400 || col === C.sun200 || cs(e).webkitTextFillColor === C.sun400 || cs(e).webkitTextFillColor === C.sun200) yellowText.push(tag(e));
    }
    // sun-400 / sun-200 background scan (elements + ::before/::after)
    const allowed = (e, ps) => (ps === '::before' && e.matches('.heading-mark')) || (!ps && e.matches('.view-all-pill, .promo-badge'));
    const yellowBg = [];
    for (const e of document.body.querySelectorAll('*')) {
      for (const ps of [null, '::before', '::after']) {
        const s = cs(e, ps);
        if (ps && (s.content === 'none' || s.content === 'normal')) continue;
        if (s.backgroundColor !== C.sun400 && s.backgroundColor !== C.sun200) continue;
        if (allowed(e, ps) || (!ps && e.matches('#first-visit .step:first-child'))) continue;   // P2-A2 (brief D): the first step has the sun colour
        const q = ps ? { width: parseFloat(s.width) || 0, height: parseFloat(s.height) || 0 } : e.getBoundingClientRect();
        if (area(q) > badgeArea) yellowBg.push(`${tag(e)}${ps || ''} ${Math.round(q.width)}×${Math.round(q.height)}`);
      }
    }
    return { marks, stickers, pills, badges, badgeArea: Math.round(badgeArea), ctas, others, display, blob, circles, icons, yellowText, yellowBg };
  }, c);
  for (const [w, mobile] of [[390, true], [1440, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 8B-2`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE);
    await p.evaluate(() => document.fonts.ready);
    const m = await m82(p, C82);
    const eq = (arr, v) => arr.length > 0 && arr.every((x) => x === v);
    check(eq(m.marks, C82.sun400), `${label} heading-mark-yellow: ${m.marks.length} markers, fills ${[...new Set(m.marks)].join(' | ')} (want ${C82.sun400})`);
    check(m.stickers.length === 2 && m.stickers.every((s) => s.endsWith(C82.sun400)), `${label} sticker-yellow: ${m.stickers.join(', ')} (want 2 × ${C82.sun400})`);
    check(eq(m.pills, C82.sun400), `${label} view-all-pill-yellow: ${m.pills.length} pills, fills ${[...new Set(m.pills)].join(' | ')}`);
    check(eq(m.badges, C82.sun400), `${label} promo-badge-yellow: ${m.badges.length} badges, fills ${[...new Set(m.badges)].join(' | ')}`);
    check(m.ctas.header === C82.action && m.ctas.hero === C82.action && m.ctas.bar === C82.action, `${label} action-orange: header ${m.ctas.header}, hero ${m.ctas.hero}, action bar ${m.ctas.bar} (want all ${C82.action})`);
    check(m.ctas.header === m.ctas.hero && eq(m.others, m.ctas.hero), `${label} one-action-orange: header = hero, all ${m.others.length} .btn-primary the same (${[...new Set(m.others)].join(' | ')})`);
    check(m.display.length > 0 && m.display.every((d) => d.inHero && d.c === C82.display), `${label} hero-display-accent: ${m.display.map((d) => `${d.c}${d.inHero ? '' : ' (outside hero)'}`).join(', ')} (want ${C82.display}, hero only)`);
    check(/^#ffc197$/i.test(m.blob.token) && m.blob.photo === C82.blob, `${label} hero-blobs: --color-decor-soft in .hero = ${m.blob.token}, photo blob ${m.blob.photo} (want #FFC197)`);
    check(m.circles.length === 7 && m.circles.every((c, i) => c === C82.tints[i]) && new Set(m.circles).size === 7, `${label} service-tints: ${m.circles.join(' | ')} (want the 7 warm tints in order)`);
    check(m.icons.length === 7 && new Set(m.icons).size === 1, `${label} service-icons-unchanged: ${[...new Set(m.icons)].join(' | ')}`);
    check(m.yellowText.length === 0, `${label} no-yellow-text: ${m.yellowText.length} text elements in sun-200/sun-400 ${m.yellowText.slice(0, 6).join(', ')}`);
    check(m.yellowBg.length === 0, `${label} yellow-small-spots-only: ${m.yellowBg.length} unlisted sun backgrounds larger than a promotion badge (${m.badgeArea}px²) ${m.yellowBg.slice(0, 6).join(', ')}`);
    if (!mobile) {   // pill hover (hover: hover only on desktop) and booking-button hover
      const pill = p.locator('.view-all-pill').first(); await pill.scrollIntoViewIfNeeded(); await pill.hover();
      const ph = await pill.evaluate((e) => getComputedStyle(e).backgroundColor);
      check(ph === C82.sun200, `${label} pill-hover: ${ph} (want ${C82.sun200})`);
      const btn = p.locator('.hero .btn-primary').first(); await btn.scrollIntoViewIfNeeded(); await btn.hover();
      const bh = await btn.evaluate((e) => getComputedStyle(e).backgroundColor);
      check(bh === C82.hover, `${label} action-hover: hero button hover ${bh} (want ${C82.hover})`);
    }
    await ctx.close();
  }

  // ---------- Task 8C: hand-drawn dotted journey path linking the First visit steps (MASTER v1.15 §5.2.2, Pao plan B T5) ----------
  // One inline SVG (.steps__path) in the First visit body, one <path>: from circle 1 past circle 2 to an open arrow head
  // next to circle 3; horizontal when the cards sit side by side, vertical (in the circle column) when stacked. Samples
  // the path every 2px in page px (getPointAtLength × getScreenCTM). Not an R1 decoration spot (no [data-decor]).
  const lum8c = (rgb) => { const v = rgb.match(/[\d.]+/g).slice(0, 3).map((x) => +x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const cr8c = (a, b) => { const x = lum8c(a), y = lum8c(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const m8c = (p) => p.evaluate(() => {
    const sec = document.querySelector('#first-visit');
    const shown = (e) => { const s = getComputedStyle(e); const q = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && q.width > 0 && q.height > 0; };
    const svgs = [...sec.querySelectorAll('svg.steps__path')];
    const visible = svgs.filter(shown);
    const svg = visible[0];
    const out = { svgs: svgs.length, visible: visible.length };
    if (!svg) return out;
    const paths = [...svg.querySelectorAll('path')].filter((e) => !e.closest('marker, defs') && (e.getAttribute('d') || '').trim());
    out.paths = paths.length;
    out.aria = svg.getAttribute('aria-hidden');
    out.focusable = svg.getAttribute('focusable');
    out.tabIndex = svg.tabIndex;
    out.pe = getComputedStyle(svg).pointerEvents;
    out.inDecor = !!svg.closest('[data-decor]') || svg.hasAttribute('data-decor');
    const path = paths[0];
    if (!path) return out;
    const ps = getComputedStyle(path);
    out.stroke = ps.stroke; out.cap = ps.strokeLinecap; out.dash = ps.strokeDasharray; out.sw = parseFloat(ps.strokeWidth);
    out.anim = ps.animationName; out.marker = ps.markerEnd;
    // painted band colour: first non-transparent background from the section up (the section itself may be transparent)
    for (let e = sec; e && !out.bg; e = e.parentElement) { const b = getComputedStyle(e).backgroundColor; if (!/^rgba\(.*, 0\)$|^transparent$/.test(b)) out.bg = b; }
    out.card = getComputedStyle(document.querySelector('#first-visit .step')).backgroundColor;
    const m = path.getScreenCTM();
    const len = path.getTotalLength();
    const pt = (l) => { const q = path.getPointAtLength(l); return { x: m.a * q.x + m.c * q.y + m.e, y: m.b * q.x + m.d * q.y + m.f }; };
    const pts = []; for (let l = 0; l < len; l += 2) pts.push(pt(l)); pts.push(pt(len));
    const circles = [...sec.querySelectorAll('.step__art')].map((e) => { const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, r: q.width / 2 }; });
    const edge = (q, c) => Math.hypot(q.x - c.x, q.y - c.y) - c.r;
    out.len = Math.round(len);
    out.startTo1 = +edge(pts[0], circles[0]).toFixed(1);
    out.endTo3 = +edge(pts[pts.length - 1], circles[2]).toFixed(1);
    out.near2 = +Math.min(...pts.map((q) => edge(q, circles[1]))).toFixed(1);
    out.minCircle = +Math.min(...circles.flatMap((c) => pts.map((q) => edge(q, c)))).toFixed(1);
    // text boxes: every element in the section with its own visible text
    const texts = [...sec.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && shown(e)).map((e) => ({ n: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, q: e.getBoundingClientRect() }));
    const pad = out.sw / 2 + 1;
    out.textHits = [...new Set(texts.filter((t) => pts.some((q) => q.x > t.q.left - pad && q.x < t.q.right + pad && q.y > t.q.top - pad && q.y < t.q.bottom + pad)).map((t) => t.n))];
    const side = Math.abs(circles[0].y - circles[1].y) < 1;
    out.layout = side ? 'side' : 'stacked';
    out.offAxis = +Math.max(...pts.map((q) => (side ? Math.abs(q.y - circles[0].y) : Math.abs(q.x - circles[0].x)))).toFixed(1);
    out.ordered = side ? pts[0].x < pts[pts.length - 1].x : pts[0].y < pts[pts.length - 1].y;
    return out;
  });
  for (const [w, mobile] of [[320, true], [390, true], [768, false], [1024, false], [1440, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 8C`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE);
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const m = await m8c(p);
    check(m.svgs === 1 && m.visible === 1 && m.paths === 1, `${label} one-path: ${m.svgs} svg.steps__path, ${m.visible} visible, ${m.paths ?? 0} drawn <path>`);
    if (!m.paths) { await ctx.close(); continue; }
    check(m.aria === 'true' && m.focusable === 'false' && m.tabIndex < 0 && m.pe === 'none' && !m.inDecor, `${label} decorative: aria-hidden ${m.aria}, focusable ${m.focusable}, tabIndex ${m.tabIndex}, pointer-events ${m.pe}, not [data-decor] ${!m.inDecor}`);
    check(m.cap === 'round' && m.dash !== 'none' && /url\(/.test(m.marker) && m.anim === 'none', `${label} dotted-arrow: cap ${m.cap}, dasharray ${m.dash}, marker-end ${m.marker}, animation ${m.anim}`);
    check(m.startTo1 > 0 && m.startTo1 <= 12, `${label} start-at-1: start ${m.startTo1}px from circle 1 (0 < d ≤ 12)`);
    check(m.near2 > 0 && m.near2 <= 12, `${label} passes-2: nearest point ${m.near2}px from circle 2 (0 < d ≤ 12)`);
    check(m.endTo3 > 0 && m.endTo3 <= 12, `${label} arrow-at-3: arrow end ${m.endTo3}px from circle 3 (0 < d ≤ 12)`);
    check(m.minCircle >= m.sw / 2 + 1, `${label} clear-of-circles: closest ${m.minCircle}px from any circle edge (≥ ${m.sw / 2 + 1})`);
    check(m.textHits.length === 0, `${label} clear-of-text: ${m.textHits.length} text boxes touched ${m.textHits.join(', ')}`);
    const wantSide = w >= 1024;
    check(m.layout === (wantSide ? 'side' : 'stacked') && m.ordered && m.offAxis <= 6, `${label} direction: ${m.layout}, ${wantSide ? 'horizontal' : 'vertical'} 1→3 ${m.ordered}, ≤ ${m.offAxis}px off the circle ${wantSide ? 'row' : 'column'} (≤ 6)`);
    const cBg = cr8c(m.stroke, m.bg), cCard = cr8c(m.stroke, m.card);
    check(cBg >= 3 && cCard >= 3 && !['rgb(255, 229, 143)', 'rgb(255, 218, 92)'].includes(m.stroke) /* sun-200, sun-400 */, `${label} colour: ${m.stroke} ${cBg.toFixed(2)}:1 on the section ${m.bg}, ${cCard.toFixed(2)}:1 on the cards (≥ 3), not yellow`);
    // Task 8D-A (Pao 2026-12-01, option b; MASTER v1.16 §5.2.2): warm brown --color-path (brown-500 #9A6B47) instead of
    // the grey stone-500, and dots at least 0.5px thicker than the 8C 3px.
    // P2-A2: brown-600 (was brown-500): the cards are coloured now, 2.9:1 would be too little on the third one.
    check(m.stroke === 'rgb(107, 78, 58)' && m.sw >= 3.5, `${label} 8D-A warm-bolder: stroke ${m.stroke} (want brown-600 rgb(107, 78, 58)), dots ${m.sw}px (want ≥ 3.5)`);
    await ctx.close();
  }
  for (const mode of ['forced', 'print']) {
    for (const [w, mobile] of [[390, true], [1440, false]]) {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.emulateMedia(mode === 'forced' ? { forcedColors: 'active' } : { media: 'print' }); await p.goto(BASE);
      await p.evaluate(() => document.fonts.ready);
      const r = await p.evaluate(() => [...document.querySelectorAll('#first-visit svg.steps__path')].map((e) => ({ d: getComputedStyle(e).display })));
      check(r.length === 1 && r[0].d === 'none', `${w}${mobile ? ' mobile' : ''} 8C ${mode}: journey path ${r.map((x) => `display ${x.d}`).join(', ') || 'missing'} (want hidden)`);
      await ctx.close();
    }
  }

  // ---------- Task 8D-Reviews: asymmetric reviews, gentle tilt, washi tape (MASTER v1.16 §6.2.7 rule 7, §5.2.2, plan B T2/T3/T11) ----------
  // ≥ 1024: card 1 left (≈ 5/12), as tall as cards 2 + 3 + gap; 2 and 3 stacked right; no arrows. Below 1024 the carousel
  // stays (Pao 2026-12-01): one row in DOM order, scrolls sideways. Tilts −1 / +1 / −0.5° from 768, 0° below. Layout boxes
  // come from the untransformed <li>s; rotated boxes (getBoundingClientRect) are used for clipping and covering.
  const lum8d = (rgb) => { const v = rgb.match(/[\d.]+/g).slice(0, 3).map((x) => +x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const cr8d = (a, b) => { const x = lum8d(a), y = lum8d(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const m8dr = (p) => p.evaluate(() => {
    const sec = document.querySelector('#reviews');
    const track = sec.querySelector('.carousel__track');
    const lis = [...track.children];
    const cards = lis.map((li) => li.querySelector('.review-card'));
    const R = (q) => ({ l: q.left, t: q.top, r: q.right, b: q.bottom, w: q.width, h: q.height });
    const shown = (e) => { const s = getComputedStyle(e); const q = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && q.width > 0 && q.height > 0; };
    const ang = (e) => { const t = getComputedStyle(e).transform; if (!t || t === 'none') return 0; const v = t.match(/matrix\(([^)]+)\)/); if (!v) return NaN; const [a, b] = v[1].split(',').map(Number); return +(Math.atan2(b, a) * 180 / Math.PI).toFixed(2); };
    const hit = (a, b, pad = 0) => a.l < b.r + pad && a.r > b.l - pad && a.t < b.b + pad && a.b > b.t - pad;
    const inside = (a, b, tol = 0.5) => a.l >= b.l - tol && a.r <= b.r + tol && a.t >= b.t - tol && a.b <= b.b + tol;
    const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const tr = R(track.getBoundingClientRect());
    const out = { n: cards.length, li: lis.map((li) => R(li.getBoundingClientRect())), oh: cards.map((c) => c.offsetHeight), ow: cards.map((c) => c.offsetWidth) };
    out.angles = cards.map(ang);
    out.scrolls = track.scrollWidth - track.clientWidth;
    out.arrowsHidden = [...sec.querySelectorAll('.carousel__controls button')].every((b) => b.hidden);
    // clipping: every text box of a card stays inside the track's clip box (a card scrolled out of view sideways is
    // judged on the block axis only: the sideways cut there is scrolling, not clipping)
    const inView = (i) => out.li[i].l >= tr.l - 0.5 && out.li[i].r <= tr.r + 0.5;
    const within = (q, i) => (inView(i) ? inside(q, tr) : q.t >= tr.t - 0.5 && q.b <= tr.b + 0.5);
    out.clipped = [];
    cards.forEach((c, i) => {
      for (const e of [c, ...c.querySelectorAll('*')]) {
        if (e !== c && !(own(e) && shown(e))) continue;
        const q = R(e.getBoundingClientRect());
        if (!within(q, i)) out.clipped.push(`card ${i + 1} ${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`);
      }
    });
    // tape
    const tapes = [...sec.querySelectorAll('.card-tape')];
    out.tapes = tapes.map((t) => {
      const s = getComputedStyle(t);
      const card = t.closest('.review-card');
      return { card: cards.indexOf(card) + 1, shown: shown(t), aria: t.getAttribute('aria-hidden'), pe: s.pointerEvents, decor: t.hasAttribute('data-decor') || !!t.closest('[data-decor]'), q: R(t.getBoundingClientRect()), anim: s.animationName };
    });
    const texts = [...sec.querySelectorAll('*')].filter((e) => own(e) && shown(e) && !e.classList.contains('card-tape') && !e.closest('.card-tape')).map((e) => ({ n: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, q: R(e.getBoundingClientRect()) }));
    const ctrls = [...sec.querySelectorAll('a, button')].filter(shown).map((e) => ({ n: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, q: R(e.getBoundingClientRect()) }));
    const orange = [...document.querySelectorAll('.btn-primary, a[href*="line.me"]')].filter(shown).map((e) => R(e.getBoundingClientRect()));
    out.tapeHits = []; out.tapeNear = []; out.tapeClip = [];
    for (const t of out.tapes.filter((x) => x.shown)) {
      for (const x of [...texts, ...ctrls]) if (hit(t.q, x.q)) out.tapeHits.push(`tape on card ${t.card} × ${x.n}`);
      for (const o of orange) if (hit(t.q, o, 48)) out.tapeNear.push(`tape on card ${t.card}`);
      if (!within(t.q, t.card - 1)) out.tapeClip.push(`tape on card ${t.card}`);
    }
    // card recipe: compare with a probe that uses the tokens directly
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;box-shadow:var(--shadow-card);border:1px solid var(--color-card-border);border-radius:var(--radius-lg);background:var(--color-surface)';
    document.body.append(probe);
    const ps = getComputedStyle(probe);
    const want = { sh: ps.boxShadow, bc: ps.borderTopColor, bw: ps.borderTopWidth, rad: ps.borderTopLeftRadius, bg: ps.backgroundColor };   // 1px snaps to device px
    probe.remove();
    out.recipe = cards.map((c, i) => { const s = getComputedStyle(c); const ok = s.boxShadow === want.sh && s.borderTopColor === want.bc && s.borderTopWidth === want.bw && s.borderTopLeftRadius === want.rad && s.backgroundColor === want.bg; return ok ? '' : `card ${i + 1}: ${s.boxShadow} / ${s.borderTopWidth} ${s.borderTopColor} / ${s.borderTopLeftRadius} / ${s.backgroundColor}`; }).filter(Boolean);
    // view-all link and the note: text unchanged, below/beside the cards, nothing paints over their centre
    const link = sec.querySelector('.section-head .view-all');
    const note = sec.querySelector('.reviews__note');
    const top = (e) => { e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); const hitEl = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !!hitEl && (hitEl === e || e.contains(hitEl)); };
    out.link = { text: link.textContent.trim(), top: top(link) };
    out.note = { text: note.textContent.trim(), top: top(note) };
    window.scrollTo(0, 0);
    // pull quote (Pao 2026-12-01, option a): card 1's quote at --text-h3 from 1024, cards 2/3 at body size; inside the card
    const h3probe = document.createElement('p'); h3probe.style.fontSize = 'var(--text-h3)'; document.body.append(h3probe);
    const h3px = parseFloat(getComputedStyle(h3probe).fontSize); h3probe.remove();
    out.quotes = cards.map((c) => { const q = c.querySelector('.review-card__quote p'); const s = getComputedStyle(q); const cq = c.getBoundingClientRect(), qq = q.getBoundingClientRect(); return { fs: parseFloat(s.fontSize), color: s.color, bg: getComputedStyle(c).backgroundColor, inCard: qq.left >= cq.left - 0.5 && qq.right <= cq.right + 0.5 && qq.top >= cq.top - 0.5 && qq.bottom <= cq.bottom + 0.5 }; });
    out.h3px = h3px;
    const nq = R(note.getBoundingClientRect());
    out.noteBelow = cards.every((c) => c.getBoundingClientRect().bottom <= nq.t + 0.5);
    return out;
  });
  for (const [w, mobile] of [[320, true], [390, true], [768, false], [1024, false], [1440, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 8D-Reviews`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE);
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const m = await m8dr(p);
    const [a, b, c] = m.li;
    if (w >= 1024) {
      const span = c.b - b.t;
      const ratio = a.w / (b.r - a.l);
      check(m.n === 3 && a.l < b.l && Math.abs(b.l - c.l) < 0.5 && c.t >= b.b - 0.5 && Math.abs(a.t - b.t) < 0.5, `${label} asymmetric-grid: card 1 left at ${a.l.toFixed(1)}, cards 2/3 right at ${b.l.toFixed(1)}/${c.l.toFixed(1)}, 3 below 2 (${b.b.toFixed(1)} → ${c.t.toFixed(1)})`);
      check(Math.abs(m.oh[0] - span) <= 2, `${label} card1-height: card 1 ${m.oh[0]}px vs cards 2 + 3 + gap ${span.toFixed(1)}px (±2)`);
      check(ratio >= 0.38 && ratio <= 0.45, `${label} card1-width: ${(ratio * 12).toFixed(2)}/12 of the row (want about 5/12)`);
      check(m.scrolls <= 1 && m.arrowsHidden, `${label} no-scroll: overflow ${m.scrolls}px, arrows hidden ${m.arrowsHidden}`);
      const [q1, q2, q3] = m.quotes, crq = cr8d(q1.color, q1.bg);
      check(Math.abs(q1.fs - m.h3px) < 0.1 && q2.fs < m.h3px && q3.fs < m.h3px && q1.inCard && crq >= 4.5, `${label} pull-quote: card 1 quote ${q1.fs}px (want --text-h3 ${m.h3px}px; cards 2/3 ${q2.fs}/${q3.fs}px), inside the card ${q1.inCard}, ${crq.toFixed(2)}:1 (≥ 4.5)`);
    } else {
      check(m.n === 3 && Math.abs(a.t - b.t) < 0.5 && Math.abs(b.t - c.t) < 0.5 && a.l < b.l && b.l < c.l && m.scrolls > 1, `${label} carousel-kept: one row in DOM order (${m.li.map((q) => q.l.toFixed(0)).join(' < ')}), scrolls ${m.scrolls}px`);
    }
    const wantAng = w >= 768 ? [-1, 1, -0.5] : [0, 0, 0];
    check(m.angles.every((v, i) => Math.abs(v - wantAng[i]) < 0.01), `${label} tilt: ${m.angles.join(' / ')}° (want ${wantAng.join(' / ')})`);
    check(m.clipped.length === 0, `${label} no-clipped-text: ${m.clipped.length} text boxes outside the track ${m.clipped.slice(0, 4).join(', ')}`);
    const shownTapes = m.tapes.filter((t) => t.shown).map((t) => t.card);
    // Task 8H (MASTER v1.19): the tape shows at every width (it was hidden on phones until 8H), so these rows run on phones too
    {
      check(m.tapes.length === 2 && shownTapes.join() === '1,3', `${label} tape-cards: ${m.tapes.length} tapes, shown on cards ${shownTapes.join(', ') || 'none'} (want 1, 3)`);
      check(m.tapes.every((t) => t.aria === 'true' && t.pe === 'none' && !t.decor && t.anim === 'none'), `${label} tape-decorative: ${m.tapes.map((t) => `aria-hidden ${t.aria}, pe ${t.pe}, data-decor ${t.decor}`).join(' | ')}`);
      check(m.tapeHits.length === 0, `${label} tape-clear-of-text: ${m.tapeHits.join(', ') || 'no overlap'}`);
      check(m.tapeNear.length === 0, `${label} tape-48px-from-CTA/LINE: ${m.tapeNear.join(', ') || 'clear'}`);
      check(m.tapeClip.length === 0, `${label} tape-not-clipped: ${m.tapeClip.join(', ') || 'inside the track'}`);
    }
    check(m.recipe.length === 0, `${label} card-recipe: ${m.recipe.join(' | ') || 'all 3 cards: --shadow-card, 1px card border, --radius-lg, white'}`);
    check(m.link.text === 'ดูรีวิวทั้งหมด' && m.link.top && m.note.text === 'รีวิวเป็นประสบการณ์เฉพาะบุคคล' && m.note.top && m.noteBelow, `${label} link-and-note: "${m.link.text}" uncovered ${m.link.top}; "${m.note.text}" uncovered ${m.note.top}, below the cards ${m.noteBelow}`);
    await ctx.close();
  }
  for (const mode of ['forced', 'print']) {
    for (const [w, mobile] of [[390, true], [1440, false]]) {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.emulateMedia(mode === 'forced' ? { forcedColors: 'active' } : { media: 'print' }); await p.goto(BASE);
      await p.evaluate(() => document.fonts.ready);
      const r = await p.evaluate(() => [...document.querySelectorAll('#reviews .card-tape')].map((e) => getComputedStyle(e).display));
      check(r.length === 2 && r.every((d) => d === 'none'), `${w}${mobile ? ' mobile' : ''} 8D-Reviews ${mode}: ${r.length} tapes, display ${r.join(', ') || 'missing'} (want 2, hidden)`);
      await ctx.close();
    }
  }

  // ---------- Task 8D-Promotions: one featured promotion with a ribbon, tilted badges (MASTER v1.16 §6.2.6 rules 7–8, plan B T4) ----------
  // Pao 2026-12-01: the carousel stays; the featured card (card 1) takes 2 slots + the gap from 768 (horizontal anatomy:
  // photo left, text right), 1 slot on phones. No card narrower than at 8C (Step 0 baseline widths below). Raised recipe
  // on every card. The "โปรเด่น" ribbon: featured card only, never over text / price / controls / the photo, ≥ 4.5:1,
  // aria-hidden, with visually hidden "โปรเด่น" in the title. Badges tilt −1 / +1 / −0.5 / +0.5°, text not clipped.
  // Controls ≥ 44 × 44 and the Tab order unchanged.
  const PROMO_MIN_W = { 320: 230.1, 390: 290.8, 768: 326.6, 1024: 214.4, 1440: 286 };   // 8C state (task8d-baseline.json)
  // (cr8d is defined in the 8D-Reviews block above; run this block with `lc-block.mjs 8D-Reviews`, which includes it)
  const m8dp = (p) => p.evaluate(() => {
    const sec = document.querySelector('#promotions');
    const track = sec.querySelector('.carousel__track');
    const lis = [...track.children];
    const cards = lis.map((li) => li.querySelector('.promo-card'));
    const R = (q) => ({ l: q.left, t: q.top, r: q.right, b: q.bottom, w: q.width, h: q.height });
    const shown = (e) => { const s = getComputedStyle(e); const q = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && q.width > 0 && q.height > 0; };
    const ang = (e) => { const t = getComputedStyle(e).transform; if (!t || t === 'none') return 0; const v = t.match(/matrix\(([^)]+)\)/); if (!v) return NaN; const [a, b] = v[1].split(',').map(Number); return +(Math.atan2(b, a) * 180 / Math.PI).toFixed(2); };
    const hit = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
    const inside = (a, b, tol = 0.5) => a.l >= b.l - tol && a.r <= b.r + tol && a.t >= b.t - tol && a.b <= b.b + tol;
    const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const nm = (e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`;
    const tr = R(track.getBoundingClientRect());
    const out = { n: cards.length, li: lis.map((li) => R(li.getBoundingClientRect())) };
    out.featured = cards.map((c, i) => (c.classList.contains('promo-card--featured') ? i + 1 : 0)).filter(Boolean);
    const f = cards[0];
    const img = f.querySelector('.promo-card__img'), body = f.querySelector('.promo-card__body');
    out.fImg = R(img.getBoundingClientRect()); out.fBody = R(body.getBoundingClientRect()); out.fCard = R(f.getBoundingClientRect());
    out.scrolls = track.scrollWidth - track.clientWidth;
    out.arrowsShown = [...sec.querySelectorAll('.carousel__controls button')].every((b) => !b.hidden);
    // recipe probe
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;box-shadow:var(--shadow-raised);border-radius:var(--radius-lg);background:var(--color-surface)';
    document.body.append(probe);
    const ps = getComputedStyle(probe);
    const want = { sh: ps.boxShadow, rad: ps.borderTopLeftRadius, bg: ps.backgroundColor };
    probe.remove();
    out.recipe = cards.map((c, i) => { const s = getComputedStyle(c); return s.boxShadow === want.sh && s.borderTopStyle === 'none' && s.borderTopLeftRadius === want.rad && s.backgroundColor === want.bg ? '' : `card ${i + 1}: ${s.boxShadow} / border ${s.borderTopStyle} / ${s.borderTopLeftRadius} / ${s.backgroundColor}`; }).filter(Boolean);
    // ribbon
    const ribbons = [...sec.querySelectorAll('.promo-ribbon')];
    out.ribbons = ribbons.map((e) => {
      const s = getComputedStyle(e);
      return { card: cards.indexOf(e.closest('.promo-card')) + 1, shown: shown(e), aria: e.getAttribute('aria-hidden'), pe: s.pointerEvents, text: e.textContent.trim(), color: s.color, bg: s.backgroundColor, fs: parseFloat(s.fontSize), q: R(e.getBoundingClientRect()), anim: s.animationName };
    });
    out.ribbonHits = [];
    const rb = out.ribbons.find((x) => x.shown);
    if (rb) {
      const others = [...f.querySelectorAll('*')].filter((e) => shown(e) && !e.closest('.promo-ribbon') && (own(e) || e.matches('a, button, .promo-card__price, .promo-card__price-block, .promo-badge, .promo-card__img')));
      for (const e of others) if (hit(rb.q, R(e.getBoundingClientRect()))) out.ribbonHits.push(nm(e));
      out.ribbonInTrack = rb.q.t >= tr.t - 0.5 && rb.q.b <= tr.b + 0.5 && (out.li[0].l < tr.l - 0.5 || out.li[0].r > tr.r + 0.5 || (rb.q.l >= tr.l - 0.5 && rb.q.r <= tr.r + 0.5));
    }
    // the card's name (aria-labelledby, in id order) = visually hidden "โปรเด่น" + the unchanged title
    const vh = f.querySelector('.visually-hidden');
    out.srFeatured = { vh: vh ? vh.textContent.trim() : null, title: f.querySelector('.promo-card__title').textContent.trim(), labelled: (f.getAttribute('aria-labelledby') || '').split(/\s+/).map((id) => document.getElementById(id)?.textContent.trim() ?? '').join(' ') };
    // badges
    out.badgeAng = cards.map((c) => ang(c.querySelector('.promo-badge')));
    out.badgeClip = [];
    cards.forEach((c, i) => {
      const bq = R(c.querySelector('.promo-badge span').getBoundingClientRect());
      const cq = R(c.getBoundingClientRect());
      if (!(bq.l >= cq.l && bq.r <= cq.r && bq.t >= cq.t && bq.b <= cq.b)) out.badgeClip.push(`card ${i + 1} outside its card`);
      if (bq.t < tr.t - 0.5 || bq.b > tr.b + 0.5) out.badgeClip.push(`card ${i + 1} outside the track`);
    });
    // targets and order
    out.small = [...sec.querySelectorAll('.promo-card a, .promo-card button')].filter((e) => e.offsetWidth < 44 || e.offsetHeight < 44).map((e) => `${e.getAttribute('aria-label') || e.textContent.trim()} ${e.offsetWidth}×${e.offsetHeight}`);
    out.tabindex = [...sec.querySelectorAll('[tabindex]')].filter((e) => e.tabIndex > 0).length;
    return out;
  });
  const PROMO_TITLES = ['รากฟันเทียม', 'โปรแกรมฟันเด็ก', 'จัดฟัน', 'ฟอกสีฟัน'];
  const PROMO_ORDER = ['ดูโปรโมชันทั้งหมด', ...PROMO_TITLES.map((t) => `ดูเงื่อนไข ${t}`)];   // P1-A12 (Task 6): one link per card (was a text link + a button to the same place)
  for (const [w, mobile] of [[320, true], [390, true], [768, false], [1024, false], [1440, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 8D-Promotions`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE);
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const m = await m8dp(p);
    const [a, b, c, d] = m.li;
    const gap = c.l - b.r;
    check(m.n === 4 && m.featured.join() === '1', `${label} one-featured: featured cards ${m.featured.join(', ') || 'none'} (want exactly card 1)`);
    check(a.l < b.l && b.l < c.l && c.l < d.l && Math.abs(a.t - b.t) < 0.5, `${label} featured-first: one row, featured first (${m.li.map((q) => q.l.toFixed(0)).join(' < ')})`);
    if (w >= 768) {
      check(Math.abs(a.w - (2 * b.w + gap)) <= 1, `${label} featured-2-slots: ${a.w.toFixed(1)}px vs 2 × ${b.w.toFixed(1)} + gap ${gap.toFixed(1)} = ${(2 * b.w + gap).toFixed(1)} (±1)`);
      const share = m.fImg.w / m.fCard.w;
      check(m.fImg.r <= m.fBody.l + 0.5 && Math.abs(m.fImg.t - m.fCard.t) < 1 && Math.abs(m.fImg.b - m.fCard.b) < 1 && share >= 0.4 && share <= 0.5, `${label} featured-horizontal: photo ${m.fImg.w.toFixed(0)}px (${(share * 100).toFixed(0)} % of the card, want 40–50) left of the text, full card height`);
    } else {
      check(Math.abs(a.w - b.w) < 0.5, `${label} featured-one-slot: ${a.w.toFixed(1)}px = the other cards ${b.w.toFixed(1)}px (phones)`);
    }
    const minW = PROMO_MIN_W[w];
    check([a, b, c, d].every((q) => q.w >= minW - 0.1), `${label} not-narrower: ${[a, b, c, d].map((q) => q.w.toFixed(1)).join(' / ')} (each ≥ ${minW}, the 8C width)`);
    if (w >= 1024) check(m.scrolls > 1 && m.arrowsShown, `${label} arrows: the 5-slot row overflows by ${m.scrolls}px, arrows shown ${m.arrowsShown}`);
    check(m.recipe.length === 0, `${label} raised-recipe: ${m.recipe.join(' | ') || 'all 4 cards: --shadow-raised, no border, --radius-lg, white'}`);
    const rs = m.ribbons.filter((x) => x.shown);
    check(m.ribbons.length === 1 && rs.length === 1 && rs[0].card === 1 && rs[0].text === 'โปรเด่น', `${label} ribbon-featured-only: ${m.ribbons.length} ribbons, shown on card ${rs.map((x) => x.card).join(', ') || 'none'}, text "${rs[0]?.text ?? ''}"`);
    if (rs[0]) {
      const cr = cr8d(rs[0].color, rs[0].bg);
      check(cr >= 4.5 && rs[0].fs >= 15, `${label} ribbon-contrast: ${rs[0].color} on ${rs[0].bg} = ${cr.toFixed(2)}:1 (≥ 4.5), ${rs[0].fs}px (≥ 15)`);
      check(rs[0].aria === 'true' && rs[0].pe === 'none' && rs[0].anim === 'none', `${label} ribbon-decorative: aria-hidden ${rs[0].aria}, pointer-events ${rs[0].pe}, animation ${rs[0].anim}`);
      check(m.ribbonHits.length === 0 && m.ribbonInTrack, `${label} ribbon-clear: covers ${m.ribbonHits.join(', ') || 'nothing (text, price, badge, controls, photo)'}; inside the track ${m.ribbonInTrack}`);
    }
    check(m.srFeatured.vh === 'โปรเด่น' && m.srFeatured.labelled === 'โปรเด่น รากฟันเทียม' && m.srFeatured.title === 'รากฟันเทียม', `${label} featured-for-screen-readers: hidden "${m.srFeatured.vh}", card name "${m.srFeatured.labelled}", title "${m.srFeatured.title}"`);
    const wantB = [-1, 1, -0.5, 0.5];
    check(m.badgeAng.every((v, i) => Math.abs(v - wantB[i]) < 0.01) && m.badgeAng.every((v) => Math.abs(v) <= 1), `${label} badge-tilt: ${m.badgeAng.join(' / ')}° (want ${wantB.join(' / ')}, all within ±1)`);
    check(m.badgeClip.length === 0, `${label} badge-not-clipped: ${m.badgeClip.join(', ') || 'all badge text inside card and track'}`);
    check(m.small.length === 0 && m.tabindex === 0, `${label} targets: ${m.small.length} controls under 44×44 ${m.small.join(', ')}; positive tabindex ${m.tabindex}`);
    // keyboard: Tab from the "view all" link walks the cards in the old order
    await p.locator('#promotions .view-all').focus();
    const seq = [await p.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.textContent.trim())];
    for (let i = 0; i < PROMO_ORDER.length - 1; i++) { await p.keyboard.press('Tab'); seq.push(await p.evaluate(() => document.activeElement.getAttribute('aria-label') || document.activeElement.textContent.trim())); }
    check(seq.join('|') === PROMO_ORDER.join('|'), `${label} tab-order: ${seq.join(' → ')}`);
    await ctx.close();
  }
  for (const mode of ['forced', 'print']) {
    for (const [w, mobile] of [[390, true], [1440, false]]) {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.emulateMedia(mode === 'forced' ? { forcedColors: 'active' } : { media: 'print' }); await p.goto(BASE);
      await p.evaluate(() => document.fonts.ready);
      const r = await p.evaluate(() => [...document.querySelectorAll('#promotions .promo-ribbon')].map((e) => getComputedStyle(e).display));
      check(r.length === 1 && r[0] === 'none', `${w}${mobile ? ' mobile' : ''} 8D-Promotions ${mode}: ribbon display ${r.join(', ') || 'missing'} (want hidden)`);
      await ctx.close();
    }
  }

  // ---------- Task 8E: fuller featured review, thin warm carousel scrollbar, section edge shapes, footer touch (MASTER v1.17) ----------
  // Part A (Pao 2026-12-01): card 1 holds the longest of the three sample reviews (same texts, reordered; DOM order =
  // visual order), shows up to 6 lines at ≥ 1024 and gets a large faint quote mark (aria-hidden, ≥ 24px clear of text and
  // controls, inside the card). Below 1024 the carousel only changes order. Part B: the Promotions track's scrollbar at
  // ≥ 1024 is thin (4–8px) and warm (thumb --color-border-strong on a --color-surface-soft track, ≥ 3:1), sampled from
  // the screenshot; arrows unchanged; phones keep the overlay bar.
  const lum8e = (c) => c.slice(0, 3).map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const cr8e = (a, b) => { const x = lum8e(a), y = lum8e(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const rgb8e = (s) => s.match(/[\d.]+/g).slice(0, 3).map(Number);
  const near8e = (a, b, t = 4) => a.every((v, i) => Math.abs(v - b[i]) <= t);
  const tok8e = (p, name, prop = 'backgroundColor') => p.evaluate(([n, pr]) => { const d = document.createElement('div'); d.style[pr] = `var(${n})`; document.body.append(d); const c = getComputedStyle(d)[pr]; d.remove(); return c; }, [name, prop]);
  // P1-A12 (Task 6): the three home reviews of content/reviews.json, word for word (were three invented samples)
  const REVIEW_TEXTS = ['พาลูกสาวอายุขวบกว่าๆไป โดยนัดคุณหมอล่วงหน้า และไปถึงตามเวลาที่นัดคุณหมอไว้ ลูกสาวก็ได้รับดูแลจากคุณหมออย่างดี ให้คำแนะนำที่ดี มีของขวัญเล็กๆน้อยๆให้ลูกสาวด้วย พร้อมกับนัดมาพบอย่างต่อเนื่อง เพื่อให้เด็กมีความเคยชินกับการมาหาหมอฟัน แนะนำครับที่นี่เลยครับ', 'หมอน่ารักมากถอนฟันมือเบามาก ชวนคุย แนะนำนู้นนี้ตลอด แนะนำคะ', 'เคลือบฟลูออไรด์เด็ก ราคามิตรภาพค่ะ คุณหมอและเจ้าหน้าที่ใจดีมาก ดูแลบริการเป็นอย่างดี'];
  const m8ea = (p) => p.evaluate(() => {
    const sec = document.querySelector('#reviews');
    const lis = [...sec.querySelectorAll('.carousel__track > li')];
    const cards = lis.map((li) => li.querySelector('.review-card'));
    const R = (q) => ({ l: q.left, t: q.top, r: q.right, b: q.bottom, w: q.width, h: q.height });
    const shown = (e) => { const s = getComputedStyle(e); const q = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && q.width > 0 && q.height > 0; };
    const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const quotes = cards.map((c) => c.querySelector('.review-card__quote p'));
    const out = { texts: quotes.map((q) => q.textContent.trim()), li: lis.map((li) => R(li.getBoundingClientRect())), oh: cards.map((c) => c.offsetHeight) };
    const q1 = quotes[0], s1 = getComputedStyle(q1);
    out.clamp = quotes.map((q) => getComputedStyle(q).webkitLineClamp);
    out.lines1 = Math.round(q1.getBoundingClientRect().height / parseFloat(s1.lineHeight));
    out.full1 = q1.scrollHeight <= q1.clientHeight + 1;   // the whole text fits in the clamp
    out.labels = cards.map((c) => c.getAttribute('aria-label'));
    const marks = [...sec.querySelectorAll('.review-card__bigmark')];
    out.marks = marks.map((e) => ({ card: cards.indexOf(e.closest('.review-card')) + 1, shown: shown(e), aria: e.getAttribute('aria-hidden'), pe: getComputedStyle(e).pointerEvents, fill: getComputedStyle(e).fill, color: getComputedStyle(e).color, q: R(e.getBoundingClientRect()), decor: e.hasAttribute('data-decor'), anim: getComputedStyle(e).animationName }));
    const mk = marks.find(shown);
    out.markNear = [];
    if (mk) {
      const mq = mk.getBoundingClientRect();
      const c1 = cards[0];
      const cq = c1.getBoundingClientRect();
      out.markInCard = mq.left >= cq.left - 0.5 && mq.right <= cq.right + 0.5 && mq.top >= cq.top - 0.5 && mq.bottom <= cq.bottom + 0.5;
      const others = [...c1.querySelectorAll('*')].filter((e) => shown(e) && !e.closest('.review-card__bigmark') && !e.closest('.card-tape') && (own(e) || e.matches('a, button, .stars, .review-card__avatar, .review-card__mark, .sample-badge')));
      for (const e of others) { const q = e.getBoundingClientRect(); const dx = Math.max(q.left - mq.right, mq.left - q.right, 0), dy = Math.max(q.top - mq.bottom, mq.top - q.bottom, 0); const d = Math.hypot(dx, dy); if (d < 24) out.markNear.push(`${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${d.toFixed(1)}px`); }
      out.markBg = getComputedStyle(c1).backgroundColor;
    }
    return out;
  });
  for (const [w, mobile] of [[320, true], [390, true], [768, false], [1024, false], [1440, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 8E-A`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE);
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const m = await m8ea(p);
    const longest = REVIEW_TEXTS.reduce((a, b) => (b.length > a.length ? b : a));
    check(m.texts[0] === longest && [...m.texts].sort().join('|') === [...REVIEW_TEXTS].sort().join('|'), `${label} longest-first: card 1 "${m.texts[0].slice(0, 24)}…" (want the longest sample); same 3 texts ${[...m.texts].sort().join('|') === [...REVIEW_TEXTS].sort().join('|')}`);
    const [a, b, c] = m.li;
    const visualOrder = w >= 1024 ? a.l < b.l && b.t < c.t - 0.5 : a.l < b.l && b.l < c.l;
    check(visualOrder && m.labels.every((x) => /^รีวิวจาก คุณ .\.$/.test(x)), `${label} dom-order-is-visual: ${visualOrder} (${m.labels.join(' → ')})`);
    if (w >= 1024) {
      check(m.clamp[0] === '6' && m.clamp[1] === '3' && m.clamp[2] === '3' && m.lines1 <= 6 && m.lines1 > 3, `${label} card1-6-lines: clamp ${m.clamp.join('/')} (want 6/3/3), card 1 shows ${m.lines1} lines (> 3, ≤ 6), whole text ${m.full1}`);
      check(Math.abs(m.oh[0] - (c.b - b.t)) <= 2, `${label} card1-height: ${m.oh[0]}px vs cards 2 + 3 + gap ${(c.b - b.t).toFixed(1)}px (±2)`);
      const sm = m.marks.filter((x) => x.shown);
      check(m.marks.length === 1 && sm.length === 1 && sm[0].card === 1 && sm[0].q.w >= 64 && sm[0].q.h >= 48, `${label} bigmark-card1: ${m.marks.length} marks, shown on card ${sm.map((x) => x.card).join(', ') || 'none'}, ${sm[0] ? `${sm[0].q.w.toFixed(0)}×${sm[0].q.h.toFixed(0)}px` : '–'} (want one, card 1, ≥ 64×48)`);
      if (sm[0]) {
        const soft = await tok8e(p, '--color-decor-soft', 'color');
        check(sm[0].aria === 'true' && sm[0].pe === 'none' && !sm[0].decor && sm[0].anim === 'none' && near8e(rgb8e(sm[0].fill === 'none' ? sm[0].color : sm[0].fill), rgb8e(soft), 1), `${label} bigmark-decorative: aria-hidden ${sm[0].aria}, pe ${sm[0].pe}, not [data-decor] ${!sm[0].decor}, fill ${sm[0].fill} (want --color-decor-soft ${soft})`);
        check(m.markNear.length === 0 && m.markInCard, `${label} bigmark-24px-clear: ${m.markNear.join(', ') || 'every text box, control, star row and badge ≥ 24px away'}; inside card 1 ${m.markInCard}`);
      }
    } else {
      check(m.clamp.every((x) => x === '3'), `${label} carousel-clamp-3: clamp ${m.clamp.join('/')} (below 1024 unchanged)`);
      check(m.marks.every((x) => !x.shown), `${label} bigmark-hidden: ${m.marks.filter((x) => x.shown).length} shown below 1024`);
    }
    // Part B: the Promotions scrollbar
    const labelB = label.replace('8E-A', '8E-B');
    const sb = await p.evaluate(() => {
      const t = document.querySelector('#promotions .carousel__track');
      const s = getComputedStyle(t);
      const q = t.getBoundingClientRect();
      t.scrollIntoView({ block: 'center' }); t.scrollLeft = 0;
      const q2 = t.getBoundingClientRect();
      const arrows = [...document.querySelectorAll('#promotions .carousel__controls button')].map((b) => ({ hidden: b.hidden, w: b.offsetWidth, h: b.offsetHeight, l: b.getBoundingClientRect().left }));
      return { bar: t.offsetHeight - t.clientHeight - parseFloat(s.borderTopWidth) - parseFloat(s.borderBottomWidth), l: q2.left, r: q2.right, b: q2.bottom, cw: t.clientWidth, sw: t.scrollWidth, arrows, sw2: s.scrollbarWidth };
    });
    if (w >= 1024) {
      check(sb.bar >= 4 && sb.bar <= 8, `${labelB} scrollbar-thin: ${sb.bar}px (want 4–8, about 6; was the default 15px)`);
      check(sb.arrows.length === 2 && sb.arrows.every((x) => !x.hidden && x.w >= 44 && x.h >= 44), `${labelB} arrows-unchanged: ${sb.arrows.map((x) => `${x.w}×${x.h} hidden ${x.hidden}`).join(', ')}`);
      if (sb.bar > 0) {
        await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        const y = Math.floor(sb.b - sb.bar / 2);
        const shot = (await p.screenshot({ clip: { x: Math.ceil(sb.l), y, width: Math.floor(sb.r - sb.l), height: 1 } })).toString('base64');
        // thumb: 10 % in (scrollLeft 0); track: halfway between the thumb's end (clientWidth / scrollWidth) and the first
        // arrow, whose top overlaps the bar's right end (the controls sit in the track's bottom padding, unchanged since 7F)
        const trackF = ((sb.cw / sb.sw) + (Math.min(...sb.arrows.map((x) => x.l)) - sb.l) / (sb.r - sb.l)) / 2;
        const px = await p.evaluate(async ([src, tf]) => { const im = new Image(); im.src = 'data:image/png;base64,' + src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, 1).data; const at = (f) => { const i = Math.floor(c.width * f) * 4; return [d[i], d[i + 1], d[i + 2]]; }; return { thumb: at(0.1), track: at(tf) }; }, [shot, trackF]);
        const want = { thumb: rgb8e(await tok8e(p, '--color-border-strong')), track: rgb8e(await tok8e(p, '--color-surface-soft')) };
        const ratio = cr8e(px.thumb, px.track);
        check(near8e(px.thumb, want.thumb) && near8e(px.track, want.track), `${labelB} scrollbar-warm: thumb rgb(${px.thumb}) (want --color-border-strong ${want.thumb}), track rgb(${px.track}) (want --color-surface-soft ${want.track})`);
        check(ratio >= 3, `${labelB} scrollbar-thumb-contrast: ${ratio.toFixed(2)}:1 against the track (≥ 3)`);
      }
    } else if (mobile) {
      check(sb.bar === 0, `${labelB} scrollbar-phone-unchanged: ${sb.bar}px reserved (overlay bar, as before)`);
    }
    await ctx.close();
  }
  for (const mode of ['forced', 'print']) {
    for (const [w, mobile] of [[390, true], [1440, false]]) {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.emulateMedia(mode === 'forced' ? { forcedColors: 'active' } : { media: 'print' }); await p.goto(BASE);
      await p.evaluate(() => document.fonts.ready);
      const r = await p.evaluate(() => [...document.querySelectorAll('#reviews .review-card__bigmark')].map((e) => getComputedStyle(e).display));
      check(r.length === 1 && r[0] === 'none', `${w}${mobile ? ' mobile' : ''} 8E-A ${mode}: big quote mark display ${r.join(', ') || 'missing'} (want 1, hidden)`);
      await ctx.close();
    }
  }

  // Part C (R3, MASTER v1.17 §5.2.2): section edge shapes. Shapes = masked, absolutely positioned pseudo-elements of a
  // band (main > *, the footer) as wide as the page that touch the band's top or bottom edge. Wanted: Services → Reviews
  // (.services::after, the scallop mirrored: Reviews' colour rises into Services; no ::before shapes on the 7E hosts) and
  // Articles + Contact → footer (.site-footer::before, the hero's wave); the hero wave
  // stays. ≤ 2 different mask images on the page; the footer's equals the hero's. Per new boundary: the shape shows
  // (both band colours inside its box and an edge that is not straight), every pixel of the strip is one of the two
  // band colours or a blend of them (no white seam), ≥ 24px from every text box, covers no control. 320m–1440 + 1440 at
  // 200% zoom (720 CSS px, DPR 2). Forced colours: hidden (display none); print: hidden.
  // anchor: the shape's box starts at the line ('top' of the band below) or ends at it ('bottom' of the band above);
  // paint: which neighbour's colour the shape carries. The scallop is .services::after (no ::before shapes on the 7E hosts).
  const EDGES_8E = [{ name: 'services→reviews', host: '#services', pseudo: '::after', anchor: 'bottom', paint: 'below', above: '#services', below: '#reviews' }, { name: 'info→footer', host: '.site-footer', pseudo: '::before', anchor: 'top', paint: 'above', above: 'main > .info', below: '.site-footer' }];
  const m8ec = (p) => p.evaluate((EDGES) => {
    const cw = document.documentElement.clientWidth;
    const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const shown = (e) => { const s = getComputedStyle(e); const q = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && q.width > 0 && q.height > 0; };
    const pbox = (host, ps) => {   // a positioned pseudo's box from its resolved insets (px) and the host's padding box
      const s = getComputedStyle(host, ps);
      if (s.content === 'none' || s.display === 'none' || s.position !== 'absolute') return null;
      const hq = host.getBoundingClientRect(), hs = getComputedStyle(host);
      const ox = hq.left + parseFloat(hs.borderLeftWidth), oy = hq.top + parseFloat(hs.borderTopWidth) + scrollY;
      const w = parseFloat(s.width), h = parseFloat(s.height);
      const top = s.top !== 'auto' ? oy + parseFloat(s.top) : oy + host.clientHeight - parseFloat(s.bottom) - h;
      const left = s.left !== 'auto' ? ox + parseFloat(s.left) : ox + host.clientWidth - parseFloat(s.right) - w;
      return { l: left, r: left + w, t: top, b: top + h, w, h, mask: s.maskImage || s.webkitMaskImage || 'none', bg: s.backgroundColor, pe: s.pointerEvents, tf: s.transform };
    };
    const hosts = [...document.querySelectorAll('main > *, .site-footer')];
    const shapes = [];
    for (const host of hosts) for (const ps of ['::before', '::after']) {
      const b = pbox(host, ps);
      if (!b || b.mask === 'none' || b.w < cw * 0.95) continue;
      const hq = host.getBoundingClientRect(), ht = hq.top + scrollY, hb = hq.bottom + scrollY;
      if (Math.abs(b.t - ht) < 3.01 || Math.abs(b.b - hb) < 3.01) shapes.push(   /* P1-A14: 1.01 + the 2px overlap */{ host: host.id || [...host.classList].pop(), ps, ...b });
    }
    const texts = [...document.querySelectorAll('body *')].filter((e) => own(e) && shown(e) && !e.closest('.action-bar, .site-header')).map((e) => { const q = e.getBoundingClientRect(); return { n: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, l: q.left, r: q.right, t: q.top + scrollY, b: q.bottom + scrollY }; });
    const ctrls = [...document.querySelectorAll('main a, main button, main input, .site-footer a, .site-footer button')].filter(shown).map((e) => { const q = e.getBoundingClientRect(); return { n: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, l: q.left, r: q.right, t: q.top + scrollY, b: q.bottom + scrollY }; });
    const bg = (sel) => { for (let n = document.querySelector(sel); n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/rgba\(\d+, \d+, \d+, 0\)/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
    const edges = EDGES.map((E) => {
      const host = document.querySelector(E.host);
      const line = document.querySelector(E.below).getBoundingClientRect().top + scrollY;
      const b = pbox(host, E.pseudo);
      const out = { name: E.name, anchor: E.anchor, paint: E.paint, line, above: bg(E.above), below: bg(E.below), box: b };
      if (b && b.mask !== 'none') {
        const gap = (x) => Math.hypot(Math.max(x.l - b.r, b.l - x.r, 0), Math.max(x.t - b.b, b.t - x.b, 0));
        out.near = texts.filter((x) => gap(x) < 24).map((x) => `${x.n} ${gap(x).toFixed(1)}px`);
        out.minText = Math.min(...texts.map(gap));
        out.covers = ctrls.filter((x) => x.l < b.r && x.r > b.l && x.t < b.b && x.b > b.t).map((x) => x.n);
      }
      return out;
    });
    return { cw, shapes, edges };
  }, EDGES_8E);
  // classify the strip [line − 3, box bottom + 3] at device pixels: A (above colour), B (below colour), blend, or bad.
  // Viewport screenshot after scrolling the line to mid-screen (a fullPage shot resizes the viewport, and the page's
  // layout depends on its height, so the line would move); y0 is in page coordinates, the clip in viewport ones.
  const strip8e = async (p, e, cw) => {
    const y0 = Math.floor(Math.min(e.line, e.box.t) - 3), y1 = Math.ceil(Math.max(e.line, e.box.b) + 3);
    const sy = await p.evaluate((y) => { window.scrollTo(0, Math.max(0, y - innerHeight / 2)); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(scrollY)))); }, y0);
    const shot = (await p.screenshot({ clip: { x: 0, y: y0 - sy, width: Math.floor(cw), height: y1 - y0 } })).toString('base64');
    return p.evaluate(async ({ shot, A, B, boxT, boxB, y0, skipRight }) => {
      const im = new Image(); im.src = 'data:image/png;base64,' + shot; await im.decode();
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      const dpr = c.width / Math.floor(document.documentElement.clientWidth);
      let bad = 0, firstBad = null, nA = 0, nB = 0;
      const lo = A.map((v, i) => Math.min(v, B[i]) - 2), hi = A.map((v, i) => Math.max(v, B[i]) + 2);
      // here A = the shape's colour, B = the other band (the caller orders them)
      const depthA = [];   // per column, how many device rows inside the box are nearer A (the shape's depth there)
      const rT = Math.max(0, Math.round((boxT - y0) * dpr)), rB = Math.min(c.height, Math.round((boxB - y0) * dpr));
      // on phones (mobile emulation) the overlay scrollbar paints a grey bar in the last ~6px after a scroll; it is not
      // page paint (the same 8px skip as the 7I strayPaint check)
      const xEnd = c.width - (skipRight * dpr);
      for (let x = 0; x < xEnd; x++) {
        let da = 0;
        for (let y = 0; y < c.height; y++) {
          const i = (y * c.width + x) * 4, px = [d[i], d[i + 1], d[i + 2]];
          if (!px.every((v, j) => v >= lo[j] && v <= hi[j])) { bad++; if (!firstBad) firstBad = `x${(x / dpr).toFixed(1)} y${(y0 + y / dpr).toFixed(1)} rgb(${px})`; }
          if (y >= rT && y < rB) {
            const dA = px.reduce((s, v, j) => s + Math.abs(v - A[j]), 0), dB = px.reduce((s, v, j) => s + Math.abs(v - B[j]), 0);
            if (dA < dB) { nA++; da++; } else nB++;
          }
        }
        depthA.push(da);
      }
      const span = (Math.max(...depthA) - Math.min(...depthA)) / dpr;
      const inBox = Math.max(1, (rB - rT) * xEnd);
      return { bad, firstBad, shareA: nA / inBox, shareB: nB / inBox, span };
    }, { shot, A: e.paint === 'above' ? e.aboveRgb : e.belowRgb, B: e.paint === 'above' ? e.belowRgb : e.aboveRgb, boxT: e.box.t, boxB: e.box.b, y0, skipRight: e.mobile ? 8 : 0 });
  };
  for (const [w, mobile, zoom] of [[320, true], [390, true], [768, false], [1024, false], [1440, false], [1440, false, 2]]) {
    const label = `${w}${mobile ? ' mobile' : ''}${zoom ? ' @200%' : ''} 8E-C`;
    const ctx = zoom ? await browser.newContext({ viewport: { width: w / zoom, height: 900 / zoom }, deviceScaleFactor: zoom }) : await hCtx(w, mobile);
    const p = await ctx.newPage(); await p.goto(BASE);
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const m = await m8ec(p);
    const masks = [...new Set(m.shapes.map((s) => s.mask))];
    const heroWave = m.shapes.find((s) => s.host === 'hero' && s.ps === '::after');
    check(masks.length <= 2 && !!heroWave, `${label} max-2-shapes: ${m.shapes.length} edge shapes (${m.shapes.map((s) => `${s.host}${s.ps}`).join(', ')}), ${masks.length} different (≤ 2); hero wave kept ${!!heroWave}`);
    for (const e of m.edges) {
      const has = !!(e.box && e.box.mask !== 'none');
      const edgeY = has ? (e.anchor === 'top' ? e.box.t : e.box.b) : NaN;
      // P1-A14: 2px past the line (was: at the line); the tolerance is unchanged
      check(has && Math.abs((e.anchor === 'top' ? e.line - edgeY : edgeY - e.line) - 2) < 1.01, `${label} ${e.name} shape-present: ${has ? `${e.box.w.toFixed(0)}×${e.box.h.toFixed(1)}px, its ${e.anchor} 2px past the line (${edgeY.toFixed(1)} vs ${e.line.toFixed(1)})` : 'no masked edge'}`);
      if (!has) continue;
      if (e.name === 'info→footer') check(!!heroWave && e.box.mask === heroWave.mask && /scaleY\(-1\)|matrix\(1, 0, 0, -1/.test(e.box.tf), `${label} ${e.name} same-wave-as-hero: mask equal ${!!heroWave && e.box.mask === heroWave.mask}, mirrored ${e.box.tf}`);
      if (e.name === 'services→reviews') check(!!heroWave && e.box.mask !== heroWave.mask, `${label} ${e.name} scallop-not-wave: a second, different shape`);
      check(near8e(rgb8e(e.box.bg), rgb8e(e[e.paint]), 0) && e.box.pe === 'none', `${label} ${e.name} colour: shape ${e.box.bg} = the band ${e.paint} ${e[e.paint]}; pointer-events ${e.box.pe}`);
      check(e.near.length === 0, `${label} ${e.name} text-24px: nearest text ${e.minText.toFixed(1)}px ${e.near.slice(0, 3).join(', ')}`);
      check(e.covers.length === 0, `${label} ${e.name} no-control-covered: ${e.covers.join(', ') || 'none'}`);
      const px = await strip8e(p, { ...e, aboveRgb: rgb8e(e.above), belowRgb: rgb8e(e.below), mobile }, m.cw);
      check(px.bad === 0, `${label} ${e.name} no-seam: ${px.bad} pixels outside the two band colours ${px.firstBad || ''}`);
      check(px.shareA > 0.15 && px.shareB > 0.15 && px.span >= 4, `${label} ${e.name} shape-visible: inside the box ${(px.shareA * 100).toFixed(0)} % shape colour (band ${e.paint}) / ${(px.shareB * 100).toFixed(0)} % the other band, edge varies ${px.span.toFixed(1)}px (≥ 4)`);
    }
    await ctx.close();
  }
  // P1-A14 (Task 7b): the three shapes run 2px past the section line. Ending exactly on it left the last pixel row of the
  // section's own colour visible between two equal areas whenever the line fell on a fraction of a device pixel. Measured
  // boxes, no sideways or bottom scroll, and the real pixels: no single device row (or two) of another colour between equal
  // rows, over ≥ 20 % of the width, 8px above to 8px below the line. Home and one inner page; there the footer's wave must
  // carry the page colour.
  for (const [w, scale, url] of [[360, 1.5, ''], [390, 1.1, ''], [768, 1.25, ''], [1229, 1.25, ''], [1440, 1, ''], [1536, 1.25, ''], [1745, 1.1, ''], [390, 1.1, 'services/index.html'], [1536, 1.25, 'services/index.html']]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, deviceScaleFactor: scale }); const p = await ctx.newPage(); await p.goto(BASE + url);
    await p.addStyleTag({ content: '.action-bar, .site-header { visibility: hidden !important; }' });
    await p.evaluate(async () => { await document.fonts.ready; for (const i of document.images) { i.loading = 'eager'; await i.decode().catch(() => {}); } });
    const joins = await p.evaluate(() => [['.hero', '::after', 'bottom'], ['.services', '::after', 'bottom'], ['.site-footer', '::before', 'top']].filter(([s]) => document.querySelector(s)).map(([s, ps, side]) => {
      const host = document.querySelector(s), q = host.getBoundingClientRect(), st = getComputedStyle(host, ps);
      const other = side === 'top' ? document.querySelector('main').lastElementChild : host.nextElementSibling;
      const bg = (n) => { for (; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (c !== 'rgba(0, 0, 0, 0)') return c; } return ''; };
      return { s: s + ps, past: -parseFloat(st[side]), line: (side === 'top' ? q.top : q.bottom) + scrollY, paint: st.backgroundColor, other: bg(other) };
    }));
    const scroll = await p.evaluate(() => { const e = document.documentElement, f = document.querySelector('.site-footer').getBoundingClientRect(); return { side: e.scrollWidth - e.clientWidth, under: e.scrollHeight - (f.bottom + scrollY) - parseFloat(getComputedStyle(document.body).paddingBottom) }; });
    const label = `${w} ×${scale} 8E-C ${url || 'home'}`;
    check(scroll.side <= 0 && scroll.under <= 1, `${label} overlap adds no scroll: sideways ${scroll.side}, under the footer ${scroll.under.toFixed(1)}px`);
    for (const j of joins) {
      const top = await p.evaluate((y) => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, y - 400); return y - scrollY; }, j.line);
      const shot = (await p.screenshot({ clip: { x: 0, y: Math.floor(top) - 8, width: w, height: 17 } })).toString('base64');
      const share = await p.evaluate(async (b64) => {
        const im = new Image(); im.src = `data:image/png;base64,${b64}`; await im.decode();
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data, W = c.width;
        const diff = (x, a, b) => Math.max(...[0, 1, 2].map((k) => Math.abs(d[(a * W + x) * 4 + k] - d[(b * W + x) * 4 + k])));
        let best = 0;
        for (const thick of [1, 2]) for (let y = 1; y + thick < c.height; y++) {
          let n = 0;
          for (let x = 0; x < W; x++) if (diff(x, y - 1, y + thick) <= 1 && diff(x, y - 1, y) >= 2 && diff(x, y + thick, y + thick - 1) >= 2) n++;
          best = Math.max(best, n / W);
        }
        return best;
      }, shot);
      check(Math.abs(j.past - 2) < 0.01 && share < 0.2 && j.paint === j.other, `${label} ${j.s} overlap: ${j.past}px past the line (want 2), a thin line over ${(share * 100).toFixed(0)} % of the width (< 20), colour ${j.paint} = the other band ${j.other}`);
    }
    await ctx.close();
  }
  for (const mode of ['forced', 'print']) {
    for (const [w, mobile] of [[390, true], [1440, false]]) {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.emulateMedia(mode === 'forced' ? { forcedColors: 'active' } : { media: 'print' }); await p.goto(BASE);
      await p.evaluate(() => document.fonts.ready);
      const r = await p.evaluate(() => [['#services', '::after'], ['.site-footer', '::before']].map(([s, ps]) => { const st = getComputedStyle(document.querySelector(s), ps); return `${s}${ps} ${st.display}/${(st.maskImage || 'none').slice(0, 12)}`; }));
      check(r.every((x) => / none\//.test(x)), `${w}${mobile ? ' mobile' : ''} 8E-C ${mode}: ${r.join(', ')} (want display none)`);
      await ctx.close();
    }
  }

  // Part D (MASTER v1.17 §5.2.2 "Footer underline"): one hand-drawn underline (svg.site-footer__doodle) inside the clinic
  // name, below its text line, on no text (text line boxes via Range), stroke --color-chip-apricot; aria-hidden,
  // focusable false, no pointer events, not [data-decor], no animation; ≥ 48px from the LINE link/button and any orange CTA
  // (in page coordinates, and with the name scrolled to mid-screen so the fixed action bar counts too). Footer links:
  // same texts, same order, each ≥ 44px tall. Forced colours and print: hidden.
  // P1-A5: + 'English', the Phase 1 language switcher in the footer bottom row (Pao 2026-12-14), checked like the rest
  // (order, ≥ 44px tall) now that the check runs on the built page.
  const FOOTER_LINKS = ['091 824 2256', '@dente', 'คลินิกทันตกรรมเดนเต้' /* P1-A16: was "Dente Clinic" */,'หน้าแรก', 'เกี่ยวกับเรา', 'บริการของเรา', 'โปรโมชัน', 'บทความ', 'รีวิวจากผู้ใช้บริการ', 'คำถามที่พบบ่อย' /* P1-A13 */, 'ติดต่อเรา', 'ทันตแพทย์' /* Task 4a */, 'นโยบายความเป็นส่วนตัว', 'English'];
  const m8ed = (p, scrolled) => p.evaluate((scrolled) => {
    const f = document.querySelector('.site-footer');
    if (scrolled) { const n = f.querySelector('.site-footer__name'); window.scrollTo(0, n.getBoundingClientRect().top + scrollY - innerHeight / 2); }
    const sy = scrolled ? 0 : scrollY;   // scrolled: viewport coordinates (fixed bar included); else page coordinates
    const R = (q) => ({ l: q.left, r: q.right, t: q.top + sy, b: q.bottom + sy });
    const shown = (e) => { const s = getComputedStyle(e); const q = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && q.width > 0 && q.height > 0; };
    const ds = [...f.querySelectorAll('.site-footer__doodle')];
    const d = ds[0];
    const out = { n: ds.length, links: [...f.querySelectorAll('a')].map((a) => ({ t: a.textContent.trim(), h: a.offsetHeight })) };   // offsetHeight: a 44px box reads 43.998 as a rect
    if (!d) return out;
    const s = getComputedStyle(d);
    const path = d.querySelector('path');
    out.d = { shown: shown(d), inName: !!d.closest('.site-footer__name'), aria: d.getAttribute('aria-hidden'), focusable: d.getAttribute('focusable'), pe: s.pointerEvents, decor: d.hasAttribute('data-decor') || !!d.closest('[data-decor]'), anim: s.animationName, stroke: path ? getComputedStyle(path).stroke : 'none', q: R(d.getBoundingClientRect()) };
    // text line boxes of every footer text node
    const lines = [];
    const walk = document.createTreeWalker(f, NodeFilter.SHOW_TEXT, { acceptNode: (t) => (t.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
    for (let t = walk.nextNode(); t; t = walk.nextNode()) { const rg = document.createRange(); rg.selectNodeContents(t); for (const q of rg.getClientRects()) lines.push({ n: t.textContent.trim().slice(0, 16), ...R(q) }); }
    const q = out.d.q;
    out.hits = lines.filter((x) => x.l < q.r && x.r > q.l && x.t < q.b && x.b > q.t).map((x) => x.n);
    const nameText = [...d.closest('.site-footer__name').childNodes].find((t) => t.nodeType === 3 && t.textContent.trim());   // the text node only, not the svg
    const nameRg = document.createRange(); if (nameText) nameRg.selectNodeContents(nameText); const nb = nameText ? [...nameRg.getClientRects()].filter((x) => x.height > 0 && x.width > 0) : [];
    out.belowName = nb.length > 0 && nb.every((x) => q.t >= x.bottom + sy - 0.5);
    const orange = [...document.querySelectorAll('.btn-primary, a[href*="line.me"]')].filter(shown).map((e) => R(e.getBoundingClientRect()));
    out.near = orange.map((o) => Math.hypot(Math.max(o.l - q.r, q.l - o.r, 0), Math.max(o.t - q.b, q.t - o.b, 0))).filter((g) => g < 48).map((g) => g.toFixed(1));
    return out;
  }, scrolled);
  for (const [w, mobile] of [[320, true], [390, true], [768, false], [1024, false], [1440, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 8E-D`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE);
    await p.evaluate(() => document.fonts.ready);
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const m = await m8ed(p, false);
    check(m.links.map((x) => x.t).join('|') === FOOTER_LINKS.join('|') && m.links.every((x) => x.h >= 44), `${label} footer-links-unchanged: ${m.links.length} links, order ${m.links.map((x) => x.t).join('|') === FOOTER_LINKS.join('|')}, under 44px tall: ${m.links.filter((x) => x.h < 44).map((x) => x.t).join(', ') || 'none'}`);
    check(m.n === 1 && !!m.d && m.d.shown && m.d.inName, `${label} doodle-present: ${m.n} footer doodles, shown ${m.d?.shown}, inside the clinic name ${m.d?.inName}`);
    if (m.d) {
      const tok = await tok8e(p, '--color-chip-apricot', 'color');
      check(m.d.aria === 'true' && m.d.focusable === 'false' && m.d.pe === 'none' && !m.d.decor && m.d.anim === 'none' && near8e(rgb8e(m.d.stroke === 'none' ? 'rgb(0,0,0)' : m.d.stroke), rgb8e(tok), 1), `${label} doodle-decorative: aria-hidden ${m.d.aria}, focusable ${m.d.focusable}, pe ${m.d.pe}, not [data-decor] ${!m.d.decor}, stroke ${m.d.stroke} (want --color-chip-apricot ${tok})`);
      check(m.hits.length === 0 && m.belowName, `${label} doodle-off-text: on text ${m.hits.join(', ') || 'none'}; below the name's line ${m.belowName}`);
      const ms = await m8ed(p, true);
      check(m.near.length === 0 && ms.near.length === 0, `${label} doodle-48px-from-LINE/CTA: page ${m.near.join(', ') || 'clear'}; on screen with the action bar ${ms.near.join(', ') || 'clear'}`);
    }
    await ctx.close();
  }
  for (const mode of ['forced', 'print']) {
    for (const [w, mobile] of [[390, true], [1440, false]]) {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.emulateMedia(mode === 'forced' ? { forcedColors: 'active' } : { media: 'print' }); await p.goto(BASE);
      await p.evaluate(() => document.fonts.ready);
      const r = await p.evaluate(() => [...document.querySelectorAll('.site-footer__doodle')].map((e) => getComputedStyle(e).display));
      check(r.length === 1 && r[0] === 'none', `${w}${mobile ? ' mobile' : ''} 8E-D ${mode}: footer doodle display ${r.join(', ') || 'missing'} (want 1, hidden)`);
      await ctx.close();
    }
  }

  // ---------- Task 8F-0: warmer Services band, thin warm carousel bar from 768, arrow spacing (Pao 2026-12-01, MASTER v1.18) ----------
  // Part S: Services' background is --color-surface-soft (peach-100), so the scallop into Reviews (cream-50) reads as a
  // shape: the two rendered band colours differ by ≥ 1.1:1 (cream-100/cream-50 was 1.03). Every text in Services keeps
  // ≥ 4.5:1 (large ≥ 3:1) and every icon ≥ 3:1 against its own rendered background (band or service tint). The apricot
  // Why band never touches peach-100. (No white seam: 8E-C no-seam.) Part B: from 768 the Promotions and Reviews tracks,
  // where they scroll, show the thin (4–8px) warm bar (thumb --color-border-strong on --color-surface-soft, ≥ 3:1), and
  // every arrow button is ≥ 8px (and ≤ 16px, "about 8") clear of the bar; phones keep the overlay bar (0px reserved).
  const lum8f = (c) => c.slice(0, 3).map((x) => x / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const cr8f = (a, b) => { const x = lum8f(a), y = lum8f(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const rgb8f = (s) => s.match(/[\d.]+/g).slice(0, 3).map(Number);
  const near8f = (a, b, t = 4) => a.every((v, i) => Math.abs(v - b[i]) <= t);
  const tok8f = (p, name, prop = 'backgroundColor') => p.evaluate(([n, pr]) => { const d = document.createElement('div'); d.style[pr] = `var(${n})`; document.body.append(d); const c = getComputedStyle(d)[pr]; d.remove(); return c; }, [name, prop]);
  const ready8f = async (p) => { await p.evaluate(() => document.fonts.ready); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); };
  // pixel row sampler: viewport screenshot of one CSS row (y in page coords) after scrolling it to mid-screen
  const row8f = async (p, y, x0, x1) => {
    const sy = await p.evaluate((yy) => { window.scrollTo(0, Math.max(0, yy - innerHeight / 2)); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(scrollY)))); }, y);
    const shot = (await p.screenshot({ clip: { x: Math.ceil(x0), y: Math.floor(y - sy), width: Math.floor(x1 - x0), height: 1 } })).toString('base64');
    return p.evaluate(async (src) => { const im = new Image(); im.src = 'data:image/png;base64,' + src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, 1).data; const out = []; for (let i = 0; i < c.width; i++) out.push([d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]); return out; }, shot);
  };
  const m8fs = (p) => p.evaluate(() => {
    const sec = document.querySelector('#services');
    const shown = (e) => { const s = getComputedStyle(e); const q = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && q.width > 1 && q.height > 1; };
    const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const effBg = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
    const texts = [...sec.querySelectorAll('*')].filter((e) => own(e) && shown(e) && !e.closest('.visually-hidden')).map((e) => { const s = getComputedStyle(e); return { n: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} "${e.textContent.trim().slice(0, 14)}"`, fg: s.color, bg: effBg(e), px: parseFloat(s.fontSize), wt: parseInt(s.fontWeight, 10) }; });
    const icons = [...sec.querySelectorAll('svg')].filter((e) => shown(e) && !e.closest('[data-decor]') && !e.matches('.decor-sticker')).map((e) => { const s = getComputedStyle(e); const c = s.stroke !== 'none' ? s.stroke : s.fill; return { n: `svg.${[...e.classList].join('.')}`, fg: /url|none/.test(c) ? s.color : c, bg: effBg(e) }; });
    const q = sec.getBoundingClientRect();
    const rv = document.querySelector('#reviews').getBoundingClientRect();
    return { bg: getComputedStyle(sec).backgroundColor, texts, icons, line: rv.top + scrollY, top: q.top + scrollY, cw: document.documentElement.clientWidth, reviewsBg: effBg(document.querySelector('#reviews')) };
  });
  for (const [w, mobile] of [[320, true], [390, true], [768, false], [1024, false], [1440, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 8F-0`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE); await ready8f(p);
    const soft = await tok8f(p, '--color-surface-soft');
    const m = await m8fs(p);
    check(m.bg === soft, `${label} services-peach-100: Services background ${m.bg} (want --color-surface-soft ${soft})`);
    const lowT = m.texts.filter((t) => { const large = t.px >= 24 || (t.px >= 18.66 && t.wt >= 700); return cr8f(rgb8f(t.fg), rgb8f(t.bg)) < (large ? 3 : 4.5); });
    check(m.texts.length > 10 && lowT.length === 0, `${label} services-text-contrast: ${m.texts.length} texts, below 4.5:1 (3:1 large) ${lowT.map((t) => `${t.n} ${cr8f(rgb8f(t.fg), rgb8f(t.bg)).toFixed(2)}`).join(', ') || 'none'}; lowest ${Math.min(...m.texts.map((t) => cr8f(rgb8f(t.fg), rgb8f(t.bg)))).toFixed(2)}:1`);
    const lowI = m.icons.filter((t) => cr8f(rgb8f(t.fg), rgb8f(t.bg)) < 3);
    check(m.icons.length >= 7 && lowI.length === 0, `${label} services-icon-contrast: ${m.icons.length} icons, below 3:1 ${lowI.map((t) => `${t.n} ${cr8f(rgb8f(t.fg), rgb8f(t.bg)).toFixed(2)}`).join(', ') || 'none'}; lowest ${Math.min(...m.icons.map((t) => cr8f(rgb8f(t.fg), rgb8f(t.bg)))).toFixed(2)}:1`);
    // rendered colour step at the scallop: a row 32px above the line is all Services colour; the row 2px above the line
    // (inside the 16px scallop) is mostly the Reviews colour; the two differ by ≥ 1.1:1
    const above = await row8f(p, m.line - 32, 0, m.cw - (mobile ? 8 : 0));
    const inShape = await row8f(p, m.line - 2, 0, m.cw - (mobile ? 8 : 0));
    const sv = rgb8f(m.bg), rvw = rgb8f(m.reviewsBg);
    const allS = above.every((c) => near8f(c, sv, 3));
    const shareR = inShape.filter((c) => near8f(c, rvw, 3)).length / inShape.length;
    check(allS && shareR > 0.5 && cr8f(sv, rvw) >= 1.1, `${label} scallop-colour-step: row above all Services colour ${allS}, ${(shareR * 100).toFixed(0)} % Reviews colour inside the scallop (> 50 %), step ${cr8f(sv, rvw).toFixed(3)}:1 (≥ 1.1; cream-100 was 1.027)`);
    // the Why band's neighbours (7H) are never peach-100
    const why = await p.evaluate(() => { const effBg = (el) => { for (let n = el; n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; if (!/rgba\(\d+, \d+, \d+, 0\)|transparent/.test(c)) return c; } return 'rgb(255, 255, 255)'; }; const w = document.querySelector('#why'); return [effBg(w.previousElementSibling), effBg(w.nextElementSibling)]; });
    check(why.every((c) => c !== soft), `${label} why-never-peach-100: above ${why[0]}, below ${why[1]}`);
    // Part B
    for (const sel of ['#promotions', '#reviews']) {
      const lb = `${label} ${sel.slice(1)}`;
      const sb = await p.evaluate((s) => {
        const t = document.querySelector(`${s} .carousel__track`);
        t.scrollIntoView({ block: 'center' }); t.scrollLeft = 0;
        const st = getComputedStyle(t); const q = t.getBoundingClientRect();
        const bar = t.offsetHeight - t.clientHeight - parseFloat(st.borderTopWidth) - parseFloat(st.borderBottomWidth);
        const arrows = [...document.querySelectorAll(`${s} .carousel__controls button`)].filter((b) => !b.hidden && b.offsetWidth > 0).map((b) => { const r = b.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; });
        return { bar, scrolls: t.scrollWidth > t.clientWidth + 1, l: q.left, r: q.right, b: q.bottom - parseFloat(st.borderBottomWidth), cw: t.clientWidth, sw: t.scrollWidth, arrows };
      }, sel);
      if (mobile) { check(sb.bar === 0, `${lb} bar-phone-unchanged: ${sb.bar}px reserved (overlay bar)`); continue; }
      if (!sb.scrolls) { check(sb.bar === 0 && sb.arrows.length === 0, `${lb} no-overflow: nothing scrolls, bar ${sb.bar}px, arrows shown ${sb.arrows.length}`); continue; }
      check(sb.bar >= 4 && sb.bar <= 8, `${lb} bar-thin: ${sb.bar}px (want 4–8, about 6)`);
      const barR = { l: sb.l, r: sb.r, t: sb.b - sb.bar, b: sb.b };
      // rounded to 0.1px (box-diff precision): rects carry layout-unit noise, an exact 8px gap reads 7.9985
      const gaps = sb.arrows.map((a) => Math.round(Math.hypot(Math.max(a.l - barR.r, barR.l - a.r, 0), Math.max(a.t - barR.b, barR.t - a.b, 0)) * 10) / 10);
      check(sb.arrows.length === 2 && gaps.every((g) => g >= 8 && g <= 16), `${lb} arrows-8px-from-bar: ${gaps.map((g) => g.toFixed(1)).join(', ') || 'no arrows'}px (want 8–16, no overlap)`);
      if (sb.bar > 0) {
        await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        const y = Math.floor(sb.b - sb.bar / 2);
        const shot = (await p.screenshot({ clip: { x: Math.ceil(sb.l), y, width: Math.floor(sb.r - sb.l), height: 1 } })).toString('base64');
        const tf = ((sb.cw / sb.sw) + 1) / 2;   // halfway between the thumb's end and the bar's end
        const px = await p.evaluate(async ([src, f]) => { const im = new Image(); im.src = 'data:image/png;base64,' + src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, 1).data; const at = (x) => { const i = Math.floor(c.width * x) * 4; return [d[i], d[i + 1], d[i + 2]]; }; return { thumb: at(0.1), track: at(f) }; }, [shot, tf]);
        const want = { thumb: rgb8f(await tok8f(p, '--color-border-strong')), track: rgb8f(soft) };
        check(near8f(px.thumb, want.thumb) && near8f(px.track, want.track) && cr8f(px.thumb, px.track) >= 3, `${lb} bar-warm: thumb rgb(${px.thumb}) (want ${want.thumb}), track rgb(${px.track}) (want ${want.track}), ${cr8f(px.thumb, px.track).toFixed(2)}:1 (≥ 3)`);
      }
    }
    await ctx.close();
  }

  // ---------- Task 8F-Articles: polaroid frames for the article images (MASTER v1.18 §5.2.2, §6.2.9, plan B T8) ----------
  // Each .article-card__img is the frame: cream fill (--color-surface-warm), ≥ 1px border, --shadow-card, the bottom
  // border (padding) thicker than the top and the sides; it tilts 0.25–1° and alternates direction card to card. The image
  // inside keeps the baseline: a 4:3 box showing the whole 4:3 file (object-fit cover, nothing cropped). Title and the
  // "ตัวอย่าง" badges are not covered (hit-test at their centres), the frame stays inside its card, the card recipe is
  // unchanged and untilted, the links (texts, hrefs, order) are unchanged and ≥ 44px. Forced colours: a plain system
  // border, no tilt, no shadow; print: no frame (no padding, border, shadow or tilt).
  // link text = textContent: the photo's aria-hidden "ตัวอย่าง" badge comes first inside each card link
  // P1-A13 (Task 7): the links lead to the real pages (before: "#")
  const ART_LINKS = [['ดูบทความทั้งหมด', 'articles/index.html'], ['ตัวอย่าง แปรงฟันอย่างไร ให้สะอาดทุกซี่', 'articles/how-to-brush/index.html'], ['ตัวอย่าง ฟอกสีฟัน ควรรู้อะไรก่อนทำ', 'articles/before-whitening/index.html'], ['ตัวอย่าง ดูแลฟันน้ำนมของลูกอย่างไร', 'articles/baby-teeth-care/index.html']];
  const m8fa = (p) => p.evaluate(async () => {
    const sec = document.querySelector('#articles');
    for (const i of sec.querySelectorAll('img')) i.loading = 'eager';
    await Promise.all([...sec.querySelectorAll('img')].map((i) => (i.complete ? 1 : new Promise((r) => { i.onload = r; i.onerror = r; setTimeout(r, 4000); }))));
    sec.scrollIntoView({ block: 'center' });
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const angle = (t) => { if (!t || t === 'none') return 0; const m = t.match(/matrix\(([^)]+)\)/); if (!m) return NaN; const [a, b] = m[1].split(',').map(Number); return Math.atan2(b, a) * 180 / Math.PI; };
    const R = (q) => ({ l: q.left, r: q.right, t: q.top, b: q.bottom });
    const cards = [...sec.querySelectorAll('.article-card')];
    const probe = (prop, tok) => { const d = document.createElement('div'); d.style[prop] = `var(${tok})`; document.body.append(d); const c = getComputedStyle(d)[prop]; d.remove(); return c; };
    const want = { warm: probe('backgroundColor', '--color-surface-warm'), shadow: probe('boxShadow', '--shadow-card'), white: probe('backgroundColor', '--color-surface'), border: probe('borderTopColor', '--color-card-border'), radius: probe('borderTopLeftRadius', '--radius-lg') };
    const hit = (e) => { const q = e.getBoundingClientRect(); const x = (q.left + q.right) / 2, y = (q.top + q.bottom) / 2; const h = document.elementFromPoint(x, y); return !!h && (h === e || e.contains(h)); };
    const frames = cards.map((c) => {
      const f = c.querySelector('.article-card__img'); const s = getComputedStyle(f); const img = f.querySelector('img'); const iq = img.getBoundingClientRect();
      // the rendered crop: fraction of the file shown by object-fit (cover) in the img box (pre-transform sizes)
      const W = img.clientWidth, H = img.clientHeight, sc = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const badge = f.querySelector('.sample-badge'); const title = c.querySelector('.article-card__title');
      const fq = f.getBoundingClientRect(), cq = c.getBoundingClientRect();
      return {
        pad: [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(parseFloat), bw: parseFloat(s.borderTopWidth), bs: s.borderTopStyle, bg: s.backgroundColor, shadow: s.boxShadow, ang: angle(s.transform),
        ratio: W / H, cropW: W / sc / img.naturalWidth, cropH: H / sc / img.naturalHeight, fit: getComputedStyle(img).objectFit, loaded: img.naturalWidth > 0,
        badgeHit: badge ? hit(badge) : false, badgeIn: badge ? (() => { const b = badge.getBoundingClientRect(); return b.left >= iq.left - 0.5 && b.right <= iq.right + 0.5 && b.top >= iq.top - 0.5 && b.bottom <= iq.bottom + 0.5; })() : false,
        titleHit: hit(title), titleClear: (() => { const t = title.getBoundingClientRect(); const rg = document.createRange(); rg.selectNodeContents(title); return [...rg.getClientRects()].every((x) => x.right <= fq.left || x.left >= fq.right || x.bottom <= fq.top || x.top >= fq.bottom); })(),
        inCard: fq.left >= cq.left - 0.5 && fq.right <= cq.right + 0.5 && fq.top >= cq.top - 0.5 && fq.bottom <= cq.bottom + 0.5,
      };
    });
    const card = cards.map((c) => { const s = getComputedStyle(c); return { bg: s.backgroundColor, bw: s.borderTopWidth, bc: s.borderTopColor, shadow: s.boxShadow, radius: s.borderTopLeftRadius, tf: s.transform }; });
    const links = [...sec.querySelectorAll('a')].map((a) => ({ t: a.textContent.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href'), h: a.offsetHeight }));
    const secBadge = sec.querySelector('.articles__body > .sample-badge');
    return { want, frames, card, links, secBadgeHit: secBadge ? hit(secBadge) : false };
  });
  for (const [w, mobile] of [[320, true], [390, true], [768, false], [1024, false], [1440, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 8F-Articles`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE); await ready8f(p);
    const m = await m8fa(p);
    const F = m.frames;
    // border widths: a 1px border computes as 0.79px here (device-pixel snapping), so "present" = > 0 and ≤ 1
    check(F.length === 3 && F.every((f) => f.bg === m.want.warm && f.bw > 0 && f.bw <= 1 && f.bs === 'solid' && f.shadow === m.want.shadow && f.pad[0] > 0 && f.pad[1] > 0 && f.pad[3] > 0), `${label} frame-present: ${F.map((f) => `bg ${f.bg === m.want.warm ? 'cream' : f.bg} border ${f.bw}px ${f.bs} shadow ${f.shadow === m.want.shadow ? 'card' : 'other'} pad ${f.pad.join('/')}`).join('; ')}`);
    check(F.every((f) => f.pad[2] >= 1.5 * Math.max(f.pad[0], f.pad[1], f.pad[3]) && f.pad[0] > 0), `${label} frame-bottom-thicker: ${F.map((f) => `${f.pad[0]}/${f.pad[1]}/${f.pad[2]}/${f.pad[3]}`).join(', ')} (bottom ≥ 1.5 × top and sides)`);
    const ang = F.map((f) => f.ang);
    check(ang.every((a) => Math.abs(a) >= 0.25 && Math.abs(a) <= 1.0001) && ang.every((a, i) => i === 0 || a * ang[i - 1] < 0), `${label} frame-tilt-alternating: ${ang.map((a) => a.toFixed(2)).join(' / ')}° (each 0.25–1°, signs alternate)`);
    check(F.every((f) => f.loaded && f.fit === 'cover' && Math.abs(f.ratio - 4 / 3) <= 0.01 && Math.abs(f.cropW - 1) <= 0.01 && Math.abs(f.cropH - 1) <= 0.01), `${label} image-crop-unchanged: ${F.map((f) => `${f.ratio.toFixed(3)} shows ${(f.cropW * 100).toFixed(1)}×${(f.cropH * 100).toFixed(1)} %`).join(', ')} (baseline: 4:3, the whole file)`);
    check(F.every((f) => f.titleHit && f.titleClear && f.badgeHit && f.badgeIn) && m.secBadgeHit, `${label} nothing-covered: titles ${F.map((f) => f.titleHit && f.titleClear).join('/')}, photo badges ${F.map((f) => f.badgeHit && f.badgeIn).join('/')}, section badge ${m.secBadgeHit}`);
    check(F.every((f) => f.inCard), `${label} frame-inside-card: ${F.map((f) => f.inCard).join('/')}`);
    check(m.card.every((c) => c.bg === m.want.white && parseFloat(c.bw) > 0 && parseFloat(c.bw) <= 1 && c.bc === m.want.border && c.shadow === m.want.shadow && c.radius === m.want.radius && c.tf === 'none'), `${label} card-recipe-unchanged: ${m.card.map((c) => `${c.bg === m.want.white ? 'white' : c.bg} ${c.bw} ${c.bc === m.want.border ? 'card-border' : c.bc} ${c.shadow === m.want.shadow ? 'shadow-card' : 'other'} r${c.radius} ${c.tf}`).join('; ')}`);
    check(m.links.map((l) => `${l.t}|${l.href}`).join('¦') === ART_LINKS.map((l) => l.join('|')).join('¦') && m.links.every((l) => l.h >= 44), `${label} links-unchanged: ${m.links.map((l) => `${l.t.slice(0, 12)} ${l.h}px`).join(', ')}`);
    await ctx.close();
  }
  for (const mode of ['forced', 'print']) {
    for (const [w, mobile] of [[390, true], [1440, false]]) {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.emulateMedia(mode === 'forced' ? { forcedColors: 'active' } : { media: 'print' }); await p.goto(BASE); await ready8f(p);
      const r = await p.evaluate(() => [...document.querySelectorAll('.article-card__img')].map((f) => { const s = getComputedStyle(f); return { bw: parseFloat(s.borderTopWidth), bs: s.borderTopStyle, pad: parseFloat(s.paddingTop) + parseFloat(s.paddingBottom), sh: s.boxShadow, tf: s.transform }; }));
      const ok = mode === 'forced' ? r.every((x) => x.bw > 0 && x.bs === 'solid' && x.sh === 'none' && x.tf === 'none') : r.every((x) => x.bw === 0 && x.pad === 0 && x.sh === 'none' && x.tf === 'none');
      check(r.length === 3 && ok, `${w}${mobile ? ' mobile' : ''} 8F-Articles ${mode}: ${r.map((x) => `border ${x.bw}px ${x.bs}, pad ${x.pad}, shadow ${x.sh.slice(0, 10)}, ${x.tf}`).join('; ')} (want ${mode === 'forced' ? 'a plain system border, no shadow, no tilt' : 'no frame'})`);
      await ctx.close();
    }
  }

  // ---------- Task 8F-Contact: no empty boxes (rewritten by P1-A15, Task 8, Pao 2026-12-25; MASTER v1.29 §6.2.10) ----------
  // The map card with its tape and the QR panel are gone (before: exactly one .map-card with one tape around the placeholder,
  // and a 210px pill under it). Contact holds no .ph-img, .map-card, .contact-map or .contact-qr. The Google Maps link is one
  // full button in the map's place: below the rows, one line, ≥ 48px high, a visible border. The rows use the whole
  // width of the block, and never less than the width measured before 8F. Forced colours: solid border; print: shown.
  const LIST_W_8F = { 320: 288.6, 390: 358.4, 768: 328.5, 1024: 432.7, 1440: 290.9 };
  const m8fc = (p) => p.evaluate(() => {
    const sec = document.querySelector('#contact'), list = sec.querySelector('.contact-list'), R = (e) => e.getBoundingClientRect();
    const links = [...sec.querySelectorAll('a')].filter((a) => a.textContent.replace(/\s+/g, ' ').trim() === 'ดูเส้นทางใน Google Maps'), link = links[0];
    const out = { boxes: [...sec.querySelectorAll('.ph-img, .map-card, .contact-map, .contact-qr')].map((e) => e.className), n: links.length, list: R(list).width, sec: R(sec).width };
    if (link) {
      const rg = document.createRange(); rg.selectNodeContents(link.querySelector('span')); const rs = [...rg.getClientRects()], s = getComputedStyle(link);
      out.link = { href: link.getAttribute('href'), h: R(link).height, w: R(link).width, lines: rs.filter((x) => x.top >= rs[0].bottom - 4).length + 1, below: R(link).top >= R(list).bottom - 0.5, bw: parseFloat(s.borderTopWidth), bs: s.borderTopStyle };
    }
    return out;
  });
  for (const [w, mobile] of [[320, true], [390, true], [768, false], [1024, false], [1440, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 8F-Contact`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE); await ready8f(p);
    const m = await m8fc(p), k = m.link;
    check(m.boxes.length === 0, `${label} no-empty-box: map, QR or placeholder panels: ${m.boxes.join(', ') || 'none'}`);
    check(m.n === 1 && k.href === 'https://maps.app.goo.gl/BXjr3trpoaer4Pxg9' && k.below && k.lines === 1 && k.h >= 48 - 0.01 && k.bw >= 1 && k.bs === 'solid', `${label} maps-button: ${m.n} link(s)${k ? `, below the rows ${k.below}, ${k.lines} line, ${k.w.toFixed(1)} × ${k.h.toFixed(1)}px, border ${k.bw}px ${k.bs}` : ''}`);
    check(m.list >= LIST_W_8F[w] - 0.1 && Math.abs(m.list - m.sec) <= 1, `${label} contact-list-width: ${m.list.toFixed(1)}px of ${m.sec.toFixed(1)}px (baseline ${LIST_W_8F[w]})`);
    await ctx.close();
  }
  for (const mode of ['forced', 'print']) {
    for (const [w, mobile] of [[390, true], [1440, false]]) {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.emulateMedia(mode === 'forced' ? { forcedColors: 'active' } : { media: 'print' }); await p.goto(BASE); await ready8f(p);
      const k = (await m8fc(p)).link;
      check(!!k && k.w > 0 && k.h > 0 && (mode === 'print' || (k.bw > 0 && k.bs === 'solid')), `${w}${mobile ? ' mobile' : ''} 8F-Contact ${mode}: maps button ${k ? `${k.w.toFixed(0)} × ${k.h.toFixed(0)}px, border ${k.bw}px ${k.bs}` : 'missing'}`);
      await ctx.close();
    }
  }

  // ---------- Task 8H-0: 8F follow-ups — service circle edge, Contact map pin sticker (Pao 2026-12-01, MASTER v1.19) ----------
  // (1) Every service circle carries a thin peach-200 edge (--color-border-subtle): an inset ring ≥ 1px (box-shadow spread
  // or border), computed colour = the token, a colour step ≥ 1.05:1 against its own tint (coral-100 is the closest, 1.052),
  // and visible when rendered (a 1px column across the circle's top shows a pixel near the edge colour, then the tint).
  // Circle size unchanged (96px phones, 120px 768–1023, 120–140px ≥ 1024, round), icon size and colour unchanged, the
  // seven names unchanged. (2) The Contact heading sticker is a code-drawn map pin (data-decor="pin"), not tape: exactly
  // one [data-decor] in Contact, taller than wide (a pin, h/w 1.1–1.5), 32–36px tall from 768 like the other header
  // stickers, sun-400 fill with the --color-text-accent outline, ≤ 6 decoration spots below the hero, ≤ 1 per section.
  // P1-A7 (Task 3a): the 7 featured services from services.json (Pao 2026-12-15).
  const NAMES_8H = ['ทันตกรรมทั่วไป', 'ทันตกรรมสำหรับเด็ก', 'จัดฟัน', 'รากฟันเทียม', 'ฟอกสีฟัน', 'ฟันปลอม', 'รักษารากฟัน'];
  for (const [w, mobile] of [[320, true], [390, true], [768, false], [1024, false], [1440, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 8H-0`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.emulateMedia({ reducedMotion: 'reduce' }); await p.goto(BASE);   // P2-A2: on touch a circle jumps when it comes into view, so the still version is measured
    await ready8f(p);
    const edgeTok = await tok8f(p, '--color-border-subtle');
    const accent = await tok8f(p, '--color-text-accent', 'color');
    const spot = await tok8f(p, '--color-accent-spot');
    const m = await p.evaluate(() => {
      const circles = [...document.querySelectorAll('.service-list > li .service-item__circle')];
      return circles.map((c) => {
        const s = getComputedStyle(c); const q = c.getBoundingClientRect(); const ic = c.querySelector('.service-item__icon');
        const sh = s.boxShadow; const ring = /inset/.test(sh) ? sh.match(/rgba?\([^)]*\)\s+0px 0px 0px ([\d.]+)px inset|inset\s+0px 0px 0px ([\d.]+)px\s+rgba?\([^)]*\)/) : null;
        const ringCol = ring ? sh.match(/rgba?\([^)]*\)/)[0] : null;
        const ringW = ring ? parseFloat(ring[1] || ring[2]) : 0;
        const bw = parseFloat(s.borderTopWidth);
        return { tint: s.backgroundColor, edge: ringW >= bw ? ringCol : s.borderTopColor, w: Math.max(ringW, s.borderTopStyle === 'solid' ? bw : 0), cw: q.width, ch: q.height, top: q.top + scrollY, cx: q.left + q.width / 2, icon: ic ? [ic.getBoundingClientRect().width, getComputedStyle(c).color] : null, name: c.closest('a').querySelector('.service-item__name').textContent.replace(/\s+/g, '').trim() };
      });
    });
    check(m.length === 7, `${label} circles: ${m.length} service circles (want 7)`);
    const badEdge = m.filter((c) => !c.edge || c.w < 1 || c.edge !== edgeTok || cr8f(rgb8f(c.edge), rgb8f(c.tint)) < 1.05);
    check(m.length === 7 && badEdge.length === 0, `${label} circle-edge: ${m.map((c, i) => `${i + 1} ${c.edge || 'none'} ${c.w}px ${c.edge ? cr8f(rgb8f(c.edge), rgb8f(c.tint)).toFixed(3) : '-'}:1`).join(' | ')} (want --color-border-subtle ${edgeTok}, ≥ 1px, ≥ 1.05:1 on the tint)`);
    const want = mobile ? [96, 96] : w < 1024 ? [120, 120] : [120, 140];
    const badSize = m.filter((c) => Math.abs(c.cw - c.ch) > 0.5 || c.cw < want[0] - 0.5 || c.cw > want[1] + 0.5);
    check(m.length === 7 && badSize.length === 0, `${label} circle-size-unchanged: ${[...new Set(m.map((c) => `${c.cw.toFixed(1)}×${c.ch.toFixed(1)}`))].join(', ')} (want ${want[0]}${want[1] !== want[0] ? `–${want[1]}` : ''}px, round)`);
    const iw = mobile ? 60 : 76;   // P2-A2: the new drawings (was 40 / 48)
    check(m.every((c) => c.icon && Math.abs(c.icon[0] - iw) <= 0.5 && c.icon[1] === accent) && m.map((c) => c.name).join() === NAMES_8H.map((n) => n.replace(/\s+/g, '')).join(), `${label} icons-and-names-unchanged: icons ${[...new Set(m.map((c) => c.icon && `${c.icon[0]}px ${c.icon[1]}`))].join(', ')} (want ${iw}px ${accent}); names ${m.map((c) => c.name).join(', ')}`);
    // rendered: a 1px column from 2px above each circle's top to 6px inside it (CSS pixels)
    const vis = [];
    for (const [i, c] of m.entries()) {
      // phones: the list is a swipe row, so bring each circle into view on both axes (viewport coordinates)
      const v = await p.evaluate(async (k) => { const el = document.querySelectorAll('.service-list > li .service-item__circle')[k]; el.scrollIntoView({ block: 'center', inline: 'center' }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        // P1-A19: the circle is first moved onto a whole pixel row (< 1px): split exactly in half, the ring is 7 from the tint in both rows (limit unchanged: 8)
        const f = el.getBoundingClientRect().top % 1; el.style.position = 'relative'; el.style.top = `${-f}px`; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const q = el.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top }; }, i);
      const shot = (await p.screenshot({ scale: 'css', clip: { x: Math.floor(v.x), y: Math.round(v.y) - 2, width: 1, height: 8 } })).toString('base64');
      const col = await p.evaluate(async (src) => { const im = new Image(); im.src = 'data:image/png;base64,' + src; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, 1, cv.height).data; const o = []; for (let k = 0; k < cv.height; k++) o.push([d[k * 4], d[k * 4 + 1], d[k * 4 + 2]]); return o; }, shot);
      // peach-200 is darker than every tint and the band; at a fractional circle top the 1px ring is split over two pixel
      // rows (any split), so the darkest pixel must be darker than both the tint and the band and differ from each by ≥ 8
      // in some channel (no ring: the column goes band → tint with no such pixel)
      const t = rgb8f(c.tint), band = col[0];
      // P1-A14 (Task 7b): same limits, but one pixel row that meets them all is the proof, not only the darkest row: with the
      // ring split over two rows, the darkest can be the one that is mostly tint (768, circle 5: 7 from the tint, the row above
      // it 17). Without a ring no row can pass: a blend of band and tint is never darker than both.
      const ok = col.some((px) => lum8f(px) < lum8f(t) && lum8f(px) < lum8f(band) && !near8f(px, t, 7) && !near8f(px, band, 7)) && near8f(col[col.length - 1], t, 3);
      if (!ok) vis.push(`${i + 1}: ${col.map((px) => px.join('.')).join(' ')}`);
    }
    check(vis.length === 0, `${label} circle-edge-rendered: ${vis.join(' | ') || 'edge pixel then tint on all 7'}`);
    // (2) map pin
    const pin = await p.evaluate(() => {
      const sec = document.querySelector('#contact'); const hero = document.querySelector('.hero');
      const d = [...sec.querySelectorAll('[data-decor]')];
      const below = [...document.querySelectorAll('[data-decor]')].filter((e) => !hero.contains(e));
      const per = {}; for (const e of below) { const id = e.closest('section') ? e.closest('section').id : 'none'; per[id] = (per[id] || 0) + 1; }
      const s = d[0] ? d[0].querySelector('svg') || d[0] : null; const cs = d[0] ? getComputedStyle(d[0]) : null;
      return { kinds: d.map((e) => e.getAttribute('data-decor')), inH2: d.every((e) => e.parentElement && e.parentElement.matches('h2')), svg: d.every((e) => e.tagName.toLowerCase() === 'svg' && e.classList.contains('decor-sticker')), w: cs ? parseFloat(cs.width) : 0, h: cs ? parseFloat(cs.height) : 0, disp: cs ? cs.display : 'none', fill: cs ? cs.fill : '', stroke: cs ? cs.stroke : '', aria: d[0] ? d[0].getAttribute('aria-hidden') : null, total: below.length, maxPer: Math.max(0, ...Object.values(per)), s: !!s };
    });
    check(pin.kinds.length === 1 && pin.kinds[0] === 'pin' && pin.inH2 && pin.svg && pin.aria === 'true', `${label} contact-pin: Contact decorations [${pin.kinds.join(', ')}] (want exactly one "pin", an inline svg.decor-sticker in the h2, aria-hidden ${pin.aria})`);
    check(pin.total <= 6 && pin.maxPer <= 1, `${label} contact-pin-R1-caps: ${pin.total} spots below the hero (≤ 6), max ${pin.maxPer} per section (≤ 1)`);
    if (!mobile) {
      check(pin.disp !== 'none' && pin.h >= 32 && pin.h <= 36 && pin.h / pin.w >= 1.1 && pin.h / pin.w <= 1.5, `${label} contact-pin-size: ${pin.w.toFixed(1)}×${pin.h.toFixed(1)}px, h/w ${(pin.h / (pin.w || 1)).toFixed(2)} (want 32–36px tall, h/w 1.1–1.5, not a tape strip)`);
      check(pin.fill === spot && pin.stroke === accent, `${label} contact-pin-palette: fill ${pin.fill} (want ${spot}), outline ${pin.stroke} (want ${accent})`);
    }
    await ctx.close();
  }

  // ---------- Task 8H-Phone: header stickers and card tape on phones (MASTER v1.19 §5.2.2 Hearts / sparkles, Card washi tape) ----------
  // At 320 / 360 / 390 / 430 (mobile emulation, 740px tall): the five header stickers that show on desktop (star, bubble, pin,
  // sparkle, heart) show, 24–28px tall (laid-out size, before rotation); the review card tape shows on cards 1 and 3, in
  // proportion (14–18px tall, length 3.3–3.9 × its height, 72 × 20 on desktop), not clipped by the track (inside its box
  // on the block axis). Max 3 decorations per viewport (hero hearts + header stickers + card tape + map card tape), judged in
  // viewport-height steps down the page and in a window starting at every decoration. None is < 4px from text (the heading
  // included), a "ดู…ทั้งหมด" link or any button; none is < 48px from an orange CTA or the LINE button in the page flow;
  // none reaches outside the screen (horizontal: not judged for the tape on a card scrolled out of the carousel) and
  // scrollWidth ≤ clientWidth. Bottom-bar rule: with each decorated section's heading scrolled to the top of the screen
  // (just below the sticky header), no decoration of that section is in the bottom 88px of the viewport. Forced colours and
  // print: all of them hidden.
  const D8H = '[data-decor], .card-tape, .map-card__tape';
  const m8hp = (p) => p.evaluate((SEL) => {
    window.scrollTo(0, 0);
    const shown = (e) => { const s = getComputedStyle(e); const q = e.getBoundingClientRect(); return s.display !== 'none' && s.visibility !== 'hidden' && q.width > 0 && q.height > 0; };
    const R = (e) => { const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top + scrollY, b: q.bottom + scrollY }; };
    const gap = (a, b) => Math.hypot(Math.max(a.l - b.r, b.l - a.r, 0), Math.max(a.t - b.b, b.t - a.b, 0));
    const name = (e) => (e.getAttribute('data-decor') || [...e.classList].pop());
    const hero = document.querySelector('.hero');
    const all = [...document.querySelectorAll(SEL)];
    const vis = all.filter(shown);
    const below = vis.filter((e) => !hero.contains(e));
    const cw = document.documentElement.clientWidth;
    const scroller = (e) => { for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) { if (['auto', 'scroll'].includes(getComputedStyle(n).overflowX)) return n; } return null; };
    // P1-A13: a closed <details> keeps a layout box for its answer, over what follows it, but paints nothing
    const inClosed = (e) => !!e.closest('details:not([open]) > :not(summary)');
    const texts = []; const wk = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? 1 : 2) });
    for (let n = wk.nextNode(); n; n = wk.nextNode()) { const el = n.parentElement; if (el.closest('[hidden], .visually-hidden') || !shown(el) || inClosed(el)) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (q.width > 1 && q.height > 1) texts.push({ q: { l: q.left, r: q.right, t: q.top + scrollY, b: q.bottom + scrollY }, n: el.className && typeof el.className === 'string' ? el.className.split(' ')[0] : el.tagName.toLowerCase() }); }
    const ctrls = [...document.querySelectorAll('main a, main button')].filter((e) => shown(e) && !inClosed(e) && getComputedStyle(e).position !== 'fixed').map((e) => ({ q: R(e), n: e.matches('.view-all') ? 'view-all' : e.tagName.toLowerCase() }));
    const orange = [...document.querySelectorAll('.btn-primary, .btn-line, a[href*="line.me"]')].filter((e) => shown(e) && !e.closest('.action-bar, .site-header')).map(R);
    const out = { kinds: below.filter((e) => e.hasAttribute('data-decor')).map(name).sort(), total: all.filter((e) => e.hasAttribute('data-decor') && !hero.contains(e)).length, sizes: [], tapes: [], near: [], cta: [], outside: [], sw: [document.documentElement.scrollWidth, document.body.scrollWidth, cw] };
    for (const e of below) {
      const s = getComputedStyle(e); const q = R(e);
      if (e.hasAttribute('data-decor')) out.sizes.push({ k: name(e), w: +parseFloat(s.width).toFixed(1), h: +parseFloat(s.height).toFixed(1) });
      for (const t of texts) if (gap(q, t.q) < 4) out.near.push(`${name(e)}×${t.n}`);
      for (const c of ctrls) if (gap(q, c.q) < 4) out.near.push(`${name(e)}×${c.n}`);
      // the heading's whole box (not only its glyphs): a decoration never sits inside an h2 box (7A rule, element boxes)
      for (const h of document.querySelectorAll('main h2')) { const b = R(h); if (Math.min(q.r, b.r) - Math.max(q.l, b.l) > 0.5 && Math.min(q.b, b.b) - Math.max(q.t, b.t) > 0.5) out.near.push(`${name(e)}×h2-box`); }
      for (const o of orange) if (gap(q, o) < 48) out.cta.push(name(e));
      const sc = scroller(e);
      if (sc) { const b = R(sc); if (q.t < b.t - 0.5 || q.b > b.b + 0.5) out.outside.push(`${name(e)} clipped by the track (block axis)`); }
      else if (q.l < -0.5 || q.r > cw + 0.5) out.outside.push(`${name(e)} ${q.l.toFixed(1)}–${q.r.toFixed(1)} of ${cw}`);
    }
    for (const t of document.querySelectorAll('#reviews .card-tape')) {
      const s = getComputedStyle(t); const cards = [...document.querySelectorAll('#reviews .review-card')];
      out.tapes.push({ card: cards.indexOf(t.closest('.review-card')) + 1, shown: shown(t), w: parseFloat(s.width), h: parseFloat(s.height) });
    }
    // max 3 per viewport: viewport-height steps, and a window starting at every decoration's top. A decoration inside a
    // carousel counts only while it is in the track's visible box (a tape on a card scrolled out of view is not on the
    // screen); judged with the Reviews carousel at its start and scrolled to its end (card 3 in view).
    const H = innerHeight; const docH = document.documentElement.scrollHeight;
    let maxStep = 0; let stepAt = ''; let maxSlide = 0; let slideAt = '';
    const track = document.querySelector('#reviews .carousel__track');
    for (const [state, left] of [['start', 0], ['end', track.scrollWidth]]) {
      track.scrollLeft = left;
      const onScreen = vis.filter((e) => { const sc = scroller(e); if (!sc) return true; const a = e.getBoundingClientRect(), b = sc.getBoundingClientRect(); return a.right > b.left + 0.5 && a.left < b.right - 0.5; });
      const tops = onScreen.map((e) => ({ n: name(e), t: R(e).t, b: R(e).b }));
      for (let y = 0; y < docH; y += H) { const n = tops.filter((x) => x.b > y && x.t < y + H).length; if (n > maxStep) { maxStep = n; stepAt = `${y}px, carousel ${state}`; } }
      for (const a of tops) { const inW = tops.filter((x) => x.t >= a.t && x.t < a.t + H); if (inW.length > maxSlide) { maxSlide = inW.length; slideAt = `${inW.map((x) => x.n).join('+')}, carousel ${state}`; } }
    }
    track.scrollLeft = 0;
    Object.assign(out, { maxStep, stepAt, maxSlide, slideAt });
    out.secs = [...new Set(below.map((e) => e.closest('section')).filter(Boolean))].map((s) => s.id);
    return out;
  }, D8H);
  // bottom-bar rule: heading of each decorated section scrolled to just below the sticky header
  const bar8h = (p, id) => p.evaluate(async ([sid, SEL]) => {
    const sec = document.getElementById(sid); const h2 = sec.querySelector('h2');
    const hdr = document.querySelector('.site-header').getBoundingClientRect().height;
    window.scrollTo(0, h2.getBoundingClientRect().top + scrollY - hdr);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const bar = document.querySelector('.action-bar').getBoundingClientRect();
    const zone = innerHeight - 88;
    const ds = [...sec.querySelectorAll(SEL)].filter((e) => getComputedStyle(e).display !== 'none' && e.closest('section') === sec);
    return { h2Top: +h2.getBoundingClientRect().top.toFixed(1), hdr: +hdr.toFixed(1), barTop: +bar.top.toFixed(1), zone, hits: ds.filter((e) => { const q = e.getBoundingClientRect(); return q.bottom > zone && q.top < innerHeight; }).map((e) => `${e.getAttribute('data-decor') || [...e.classList].pop()} ${e.getBoundingClientRect().top.toFixed(0)}–${e.getBoundingClientRect().bottom.toFixed(0)}`), n: ds.length };
  }, [id, D8H]);
  for (const w of [320, 360, 390, 430]) {
    const label = `${w} mobile 8H-Phone`;
    const ctx = await hCtx(w, true); const p = await ctx.newPage(); await p.goto(BASE); await ready8f(p);
    await p.evaluate(async () => { for (const i of document.querySelectorAll('img')) i.loading = 'eager'; for (const i of document.querySelectorAll('img')) await i.decode().catch(() => {}); });
    const m = await m8hp(p);
    // P1-A14 (Task 7b): 2 header stickers are left (were 5: + star, sparkle, heart)
    check(m.kinds.join() === 'bubble,pin' && m.total === 2, `${label} stickers-shown: [${m.kinds.join(', ')}] of ${m.total} (want the 2 desktop header stickers: bubble, pin)`);
    check(m.sizes.length === 2 && m.sizes.every((s) => s.h >= 24 && s.h <= 28), `${label} sticker-size-24-28: ${m.sizes.map((s) => `${s.k} ${s.w}×${s.h}`).join(', ') || 'none shown'}`);
    const sh = m.tapes.filter((t) => t.shown);
    check(m.tapes.length === 2 && sh.map((t) => t.card).join() === '1,3', `${label} tape-shown: ${m.tapes.length} tapes, shown on cards ${sh.map((t) => t.card).join(', ') || 'none'} (want 1, 3)`);
    check(sh.length === 2 && sh.every((t) => t.h >= 14 && t.h <= 18 && t.w / t.h >= 3.3 && t.w / t.h <= 3.9), `${label} tape-in-proportion: ${sh.map((t) => `${t.w}×${t.h}`).join(', ') || 'none'} (want 14–18px tall, 3.3–3.9 × as long)`);
    check(m.maxStep <= 3 && m.maxSlide <= 3, `${label} max-3-per-viewport: ${m.maxStep} in the busiest viewport step (at ${m.stepAt}), ${m.maxSlide} in the busiest window (${m.slideAt})`);
    check(m.near.length === 0, `${label} clear-of-text-heading-links-buttons: ${[...new Set(m.near)].join(', ') || '≥ 4px from all'}`);
    check(m.cta.length === 0, `${label} 48px-from-CTA/LINE-in-flow: ${[...new Set(m.cta)].join(', ') || 'clear'}`);
    check(m.outside.length === 0 && m.sw[0] <= m.sw[2] && m.sw[1] <= m.sw[2], `${label} no-clip-no-hscroll: ${m.outside.join(', ') || 'all inside'}; scrollWidth html ${m.sw[0]} / body ${m.sw[1]} ≤ clientWidth ${m.sw[2]}`);
    const bars = [];
    for (const id of m.secs) { const b = await bar8h(p, id); bars.push(`${id}: h2 at ${b.h2Top} (header ${b.hdr}), ${b.n} decor, ${b.hits.length ? `in the bottom 88px: ${b.hits.join(', ')}` : 'clear'}`); if (b.hits.length) bars.push('!'); }
    check(['first-visit', 'reviews', 'contact'].every((s) => m.secs.includes(s)) && !bars.includes('!'), `${label} bottom-bar-rule: ${bars.filter((x) => x !== '!').join(' | ') || 'no decorated section'}`);
    await ctx.close();
  }
  for (const mode of ['forced', 'print']) {
    for (const w of [320, 390]) {
      const ctx = await hCtx(w, true); const p = await ctx.newPage(); await p.emulateMedia(mode === 'forced' ? { forcedColors: 'active' } : { media: 'print' }); await p.goto(BASE); await ready8f(p);
      const r = await p.evaluate((SEL) => { const hero = document.querySelector('.hero'); const a = [...document.querySelectorAll(SEL)].filter((e) => !hero.contains(e)); return { n: a.length, shown: a.filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.getAttribute('data-decor') || [...e.classList].pop()) }; }, D8H);
      check(r.n >= 4 /* P1-A15: 2 stickers + 2 review tapes, the map card's tape went with the map; was 5 */ && r.shown.length === 0, `${w} mobile 8H-Phone ${mode}: ${r.n} decorations below the hero, shown ${r.shown.join(', ') || 'none'} (want all hidden)`);
      await ctx.close();
    }
  }

  // ---------- Task 8G: hero hearts in print, Reviews heart beside its title on phones (Pao 2026-12-01) ----------
  // print (320m / 390m / 1440): every paper accent (.decor-accent: the 2 hero hearts, the hero sparkle, the Services and
  // Reviews header accents) is display: none, like every other decoration. Phones (320 / 360 / 390 / 430, mobile
  // emulation): the Reviews heart starts 6–10px past the end of the Reviews h2 (laid-out boxes, before rotation; the
  // Why star, First visit bubble and Contact pin sit 8px past theirs, measured the same way) and its top is 0–6px below
  // the h2 top (the stickers: 2px). The 8H-Phone block keeps judging the R1 / 8H rules (size, clear of text and the h2
  // box, 48px, inside the screen, bottom bar).
  for (const [w, mobile] of [[320, true], [390, true], [1440, false]]) {
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.emulateMedia({ media: 'print' }); await p.goto(BASE); await ready8f(p);
    const r = await p.evaluate(() => { const a = [...document.querySelectorAll('.decor-accent')]; return { n: a.length, hero: a.filter((e) => e.closest('.hero')).length, shown: a.filter((e) => getComputedStyle(e).display !== 'none').map((e) => [...e.classList].pop()) }; });
    // P1-A14 (Task 7b): one paper accent is left, the hero heart (were 5, 3 of them in the hero)
    check(r.n === 1 && r.hero === 1 && r.shown.length === 0, `${w}${mobile ? ' mobile' : ''} 8G print-accents: ${r.n} paper accents (${r.hero} in the hero), shown in print: ${r.shown.join(', ') || 'none'} (want all hidden)`);
    await ctx.close();
  }
  for (const w of [320, 360, 390, 430]) {
    const ctx = await hCtx(w, true); const p = await ctx.newPage(); await p.goto(BASE); await ready8f(p);
    const r = await p.evaluate(() => {
      // laid-out box before rotation: the rotated box keeps its centre, so centre ± half the CSS size (works for <img> and <svg>)
      const box = (e) => { const q = e.getBoundingClientRect(), s = getComputedStyle(e), w = parseFloat(s.width), h = parseFloat(s.height); const cx = (q.left + q.right) / 2, cy = (q.top + q.bottom) / 2; return { l: cx - w / 2, t: cy - h / 2 + scrollY, r: cx + w / 2 }; };
      const pair = (h2, d) => { const a = box(h2), b = box(d); return { gap: +(b.l - a.r).toFixed(1), top: +(b.t - a.t).toFixed(1) }; };
      // P1-A14 (Task 7b): the Reviews heart is gone; the same limits now judge the two stickers that are left
      const out = {};
      for (const k of ['bubble', 'pin']) { const s = document.querySelector(`.decor-sticker--${k}`); out[k] = pair(s.closest('h2'), s); }
      return out;
    });
    check(Object.values(r).every((x) => x.gap >= 6 && x.gap <= 10 && x.top >= 0 && x.top <= 6), `${w} mobile 8G sticker-beside-title: px past the h2 end / below its top (want 6–10 / 0–6): bubble ${r.bubble.gap}/${r.bubble.top}, pin ${r.pin.gap}/${r.pin.top}`);
    await ctx.close();
  }

  // ---------- Task 8Z: hero at text-only 200 % on phones (QA 8G N1, Pao 2026-12-11) ----------
  // 320 / 360 / 390 (mobile emulation), root font-size 200 % (text-only zoom, as Android's font-size setting scales web
  // text): every hero text run (each text node's line boxes, the accent phrase included), the two hours lines, the
  // booking button, the SSO badge, the "ตัวอย่าง" badges and the trust chips stay inside the viewport (left ≥ 0,
  // right ≤ clientWidth, 0.5px tolerance), and the page has no horizontal scroll (scrollWidth ≤ clientWidth).
  for (const w of [320, 360, 390]) {
    const ctx = await hCtx(w, true); const p = await ctx.newPage(); await p.goto(BASE);
    await p.addStyleTag({ content: 'html{font-size:200% !important}' }); await ready8f(p);
    const r = await p.evaluate((vw) => {
      const cw = Math.min(document.documentElement.clientWidth, vw), hero = document.querySelector('.hero');   // a page wider than the phone widens the layout viewport: judge against the phone's own width
      const bad = [];
      const test = (label, rects) => { for (const q of rects) { if (q.width > 0 && (q.right > cw + 0.5 || q.left < -0.5)) { bad.push(`${label} ${Math.round(q.left)}–${Math.round(q.right)}`); return; } } };
      const tw = document.createTreeWalker(hero, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
      for (let n = tw.nextNode(); n; n = tw.nextNode()) { const g = document.createRange(); g.selectNodeContents(n); test(`"${n.textContent.trim().slice(0, 14)}"`, [...g.getClientRects()]); }
      const named = [['.hero__hours-line', 'hours line'], ['.hero .btn-primary', 'booking button'], ['.sso-badge', 'SSO badge'], ['.hero .sample-badge', 'ตัวอย่าง badge'], ['.hero .chip', 'chip']];
      for (const [sel, label] of named) for (const e of document.querySelectorAll(sel)) test(label, [e.getBoundingClientRect()]);
      // scrollWidth vs clientWidth as Chromium reports them (its 320 mobile emulation gives a 321px layout viewport at 100 % text too)
      return { cw, sw: document.documentElement.scrollWidth, ccw: document.documentElement.clientWidth, bad, n: named.map(([s]) => document.querySelectorAll(s).length).join('/') };
    }, w);
    check(r.bad.length === 0 && r.sw <= r.ccw, `${w} mobile 8Z hero-text200: past the ${r.cw}px viewport: ${r.bad.slice(0, 6).join('; ') || 'nothing'}${r.bad.length > 6 ? ` (+${r.bad.length - 6})` : ''}; scrollWidth ${r.sw} ≤ clientWidth ${r.ccw} (hours/button/badge/sample/chips ${r.n})`);
    await ctx.close();
  }

  // ---------- Task 9A: no text past its box at text-only 200 % (P1-A1; QA 8G F7, F8/N3, F10, Why tiles; WCAG 1.4.4) ----------
  // 320 / 360 / 390 (mobile emulation), 768 / 1024 / 1440 (desktop), root font-size 200 % (the 8G / 8Z text-only zoom
  // method). Every visible text node in <body> (each line box, from a Range; .visually-hidden and the unfocused skip link
  // excluded; the site header is in since P1-A2) is measured, not scrollWidth (html/body use overflow-x: clip, which hides overflow). Each line box must lie
  // (0.5px tolerance):
  //   (1) inside its nearest box ancestor's content box (horizontally; inline / contents ancestors skipped);
  //   (2) inside the border box of every box ancestor up to its stop: the card (the scroller's child) when it sits in a
  //       horizontal scroller (carousel tracks are exempt as scrollers), else the nearest .container, else <body>;
  //   (3) inside the padding box of every ancestor that clips (overflow hidden / clip; sideways by edges, vertically by
  //       whole lines: a line whose middle is outside is hidden), html/body excepted; the review quote's designed 3-line
  //       excerpt clamp is not counted vertically (Pao 2026-12-11; every other clamp is, e.g. article titles);
  //   (4) inside the viewport (0 … clientWidth, capped at the emulated width), unless it sits in a horizontal scroller.
  // Rules (3) and (4) are what the visitor sees, so they use the painted boxes (rotations included). Rules (1) and (2)
  // compare layout boxes, so they are measured in a second pass with transforms off (a transform never moves layout; a
  // ≤ 6° tilt only widens the bounding box, e.g. the −4° accent phrase by 1px at 100 % text).
  // A row per width lists each failing element once (tag.class of the text's parent, the rule, the largest px past).
  for (const [w, mobile] of [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false]]) {
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE);
    await p.addStyleTag({ content: 'html{font-size:200% !important}' }); await ready8f(p);
    const scan = (pass) => p.evaluate(([vw, pass]) => {
      const cw = Math.min(document.documentElement.clientWidth, vw), T = 0.5;
      const st = (e) => getComputedStyle(e);
      const isBox = (e) => !['inline', 'contents'].includes(st(e).display);
      const name = (e) => `${e.tagName.toLowerCase()}${e.classList.length ? '.' + [...e.classList].join('.') : ''}`;
      const where = (e) => { const c = e.closest('[class]'); const up = c && c.parentElement && c.parentElement.closest('[class]'); return `${up ? name(up) + ' > ' : ''}${c ? name(c) : name(e)}`; };
      const px = (v) => parseFloat(v) || 0;
      const content = (e) => { const q = e.getBoundingClientRect(), s = st(e); return { l: q.left + px(s.borderLeftWidth) + px(s.paddingLeft), r: q.right - px(s.borderRightWidth) - px(s.paddingRight) }; };
      const padding = (e) => { const q = e.getBoundingClientRect(), s = st(e); return { l: q.left + px(s.borderLeftWidth), r: q.right - px(s.borderRightWidth), t: q.top + px(s.borderTopWidth), b: q.bottom - px(s.borderBottomWidth) }; };
      const fails = new Map();
      const fail = (node, rule, by) => { const k = `${where(node)} [${rule}]`; const o = fails.get(k); if (!o || by > o.by) fails.set(k, { by, text: node.textContent.trim().slice(0, 16) }); };
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
      let n = 0;
      for (let t = tw.nextNode(); t; t = tw.nextNode()) {
        const el = t.parentElement;
        // .site-header was left out until P1-A2 (QA 8G N2; Pao 2026-12-11); P1-A2 put it back and added the header rows below
        if (!el || el.closest('script, style, noscript, template, .visually-hidden, [hidden]') || (el.closest('.skip-link') && !el.closest('.skip-link:focus'))) continue;
        if (!el.checkVisibility({ visibilityProperty: true })) continue;
        const g = document.createRange(); g.selectNodeContents(t);
        const rects = [...g.getClientRects()].filter((q) => q.width > 0.5 && q.height > 0.5);
        if (!rects.length) continue;
        n++;
        const L = Math.min(...rects.map((q) => q.left)), R = Math.max(...rects.map((q) => q.right));
        const past = (l, r) => Math.max(l - L, R - r);
        // stop: card in a horizontal scroller, else .container, else body
        let scroller = null, card = null;
        for (let a = el; a && a !== document.body; a = a.parentElement) { const pa = a.parentElement; if (pa && pa !== document.body && pa !== document.documentElement && ['auto', 'scroll'].includes(st(pa).overflowX)) { scroller = pa; card = a; break; } }
        let box = el; while (box && !isBox(box)) box = box.parentElement;
        if (pass === 'layout') {
          // (1) nearest box ancestor's content box
          if (box && box !== document.body) { const c = content(box), by = past(c.l, c.r); if (by > T) fail(el, `content box of ${name(box)}`, by); }
          const stop = card || el.closest('.container') || document.body;
          // (2) border box of every box ancestor up to the stop
          for (let a = box ? box.parentElement : null, last = box === stop; a && !last; a = a.parentElement) {
            last = a === stop || a === document.body;
            if (!isBox(a)) continue;
            const q = a.getBoundingClientRect(), by = past(q.left, q.right);
            if (by > T) fail(el, `box of ${name(a)}`, by);
          }
          continue;
        }
        // (3) clipping ancestors (html/body are judged as the viewport)
        for (let a = el; a && a !== document.body; a = a.parentElement) {
          const s = st(a), cx = ['hidden', 'clip'].includes(s.overflowX), cy = ['hidden', 'clip'].includes(s.overflowY);
          if (!cx && !cy) continue;
          const q = padding(a);
          // sideways: only lines that are painted (middle inside the box vertically). A line hidden by a clamp is not
          // painted; under a ±1° card tilt it sits up to 7px sideways of the box only because it is far below it
          const shown = cy ? rects.filter((g) => (g.top + g.bottom) / 2 >= q.t && (g.top + g.bottom) / 2 <= q.b) : rects;
          const by = cx && shown.length ? Math.max(q.l - Math.min(...shown.map((g) => g.left)), Math.max(...shown.map((g) => g.right)) - q.r) : 0;
          if (by > T) fail(el, `clipped by ${name(a)}`, by);
          // vertically, a line is hidden when its middle is outside the box (a Thai font's content area is taller than
          // its line box, so edges would flag 1–3px of metric spill on lines that are fully shown)
          // the review quote's 3-line excerpt clamp is MASTER's designed truncation (§ "Truncation rule", full text on
          // /reviews/; Pao 2026-12-11, P1-A1 option A): its hidden lines are not counted, its sideways fit still is
          const hid = cy && !a.matches('.review-card__quote p') ? rects.filter((g) => (g.top + g.bottom) / 2 < q.t || (g.top + g.bottom) / 2 > q.b).length : 0;
          if (hid) fail(el, `lines hidden by ${name(a)}`, hid);
        }
        // (4) the viewport, unless inside a horizontal scroller
        if (!scroller) { const by = Math.max(-L, R - cw); if (by > T) fail(el, `viewport ${cw}px`, by); }
      }
      return { n, cw, bad: [...fails.entries()].map(([k, v]) => `${k} "${v.text}" ${k.includes('[lines hidden') ? `${v.by} line(s)` : `+${Math.round(v.by)}px`}`) };
    }, [w, pass]);
    // thai-words: the no-wrap units now wrap at large text, so check no line break falls INSIDE a Thai word anywhere on
    // the page (MASTER §4.2.3). The list holds the words on this page that are compounds of shorter dictionary words
    // (the kind Chrome's dictionary has split before: "ทันตกรรมความ / งาม" F4, "ทุกขั้น / ตอน" F1) plus the words in
    // every no-wrap unit. Two-word phrases (ทุก|ครั้ง, ทุก|เมื่อ, หรือ|โทร) are not listed: a break between words is
    // legal. A line index per character comes from its own box (middle y), as in the 7J/7M phrase checks.
    // hours-unit: every time range ("17.00–20.00 น.") sits on one line, hero and Contact (8Z: "น." ended up alone).
    // chip-icon: in each trust chip the icon sits on the label's first line (8Z: it ended up above the label).
    await p.addStyleTag({ content: '.slip, .print { rotate: none !important; }' });   // P2-A2b: tilted paper: read the lines level
    const words = await p.evaluate(() => {
      const WORDS = ['ผู้ใหญ่', 'ความงาม', 'ทันตกรรม', 'ทันตแพทย์', 'วันหยุด', 'นักขัตฤกษ์', 'มือถือ', 'คลินิก', 'อุปกรณ์', 'ค่าใช้จ่าย', 'รายละเอียด', 'สถานพยาบาล', 'ใบอนุญาต', 'ประกันสังคม', 'หินปูน', 'ขั้นตอน', 'โปรโมชัน', 'บทความ', 'อาทิตย์', 'จันทร์', 'ศุกร์', 'เสาร์', 'สอบถาม', 'นัดหมาย', 'ตัวอย่าง', 'รักษา', 'เริ่ม', 'อธิบาย', 'เพื่อ', 'กล้า', 'ประเมิน', 'เดนเต้', 'บริการ', 'เส้นทาง', 'สะอาด', 'ฟันน้ำนม', 'คุ้นเคย'];
      const cut = new Map(); let n = 0;
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (x) => (x.textContent.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
      for (let t = tw.nextNode(); t; t = tw.nextNode()) {
        const el = t.parentElement;
        if (!el || el.closest('script, style, noscript, template, .visually-hidden, [hidden], .skip-link') || !el.checkVisibility({ visibilityProperty: true })) continue;
        const s = t.data;
        const hits = WORDS.flatMap((wd) => { const o = []; for (let i = s.indexOf(wd); i >= 0; i = s.indexOf(wd, i + 1)) o.push([wd, i]); return o; });
        if (!hits.length) continue;
        const ys = []; for (let i = 0; i < s.length; i++) { const g = document.createRange(); g.setStart(t, i); g.setEnd(t, i + 1); const q = [...g.getClientRects()].find((r) => r.width > 0); ys.push(q ? (q.top + q.bottom) / 2 : null); }
        for (const [wd, i] of hits) {
          n++;
          const yy = ys.slice(i, i + wd.length).filter((y) => y !== null);
          if (yy.length && Math.max(...yy) - Math.min(...yy) > 4) cut.set(wd, `${wd} (${el.className || el.tagName.toLowerCase()})`);
        }
      }
      // time ranges: one line each (the unit's own line boxes)
      const unit = [...document.querySelectorAll('.hero__hours-line, .hours td')].map((e) => { const g = document.createRange(); const tn = [...e.childNodes].flatMap((c) => (c.nodeType === 3 ? [c] : [...c.childNodes].filter((d) => d.nodeType === 3))).find((x) => /\d\d\.\d\d–/.test(x.data)); if (!tn) return 'no range'; const k = tn.data.search(/\d\d\.\d\d–/); g.setStart(tn, k); g.setEnd(tn, tn.data.length); const ys = [...new Set([...g.getClientRects()].filter((r) => r.width > 0.5).map((r) => Math.round((r.top + r.bottom) / 2)))]; return ys.length === 1 ? '' : `"${tn.data.slice(k).trim()}" on ${ys.length} lines`; }).filter(Boolean);
      // chip icons: the icon's middle within the label's first line
      const chips = [...document.querySelectorAll('.hero .chip')].map((c) => { const ic = c.querySelector('.icon').getBoundingClientRect(), lab = c.querySelector(':scope > span:not(.sample-badge)'); const g = document.createRange(); g.selectNodeContents(lab); const r1 = [...g.getClientRects()].filter((r) => r.width > 0.5).sort((a, b) => a.top - b.top)[0]; const mid = (ic.top + ic.bottom) / 2; return mid >= r1.top - 0.5 && mid <= r1.bottom + 0.5 && ic.right <= r1.left + 0.5 ? '' : `"${lab.textContent.trim()}" icon ${Math.round(ic.top)}–${Math.round(ic.bottom)}, label line ${Math.round(r1.top)}–${Math.round(r1.bottom)}`; }).filter(Boolean);
      return { n, cut: [...cut.values()], unit, chips };
    });
    check(words.cut.length === 0, `${w}${mobile ? ' mobile' : ''} 9A thai-words: ${words.n} listed words checked at root 200 %; broken inside: ${words.cut.join(', ') || 'none'}`);
    check(words.unit.length === 0 && words.chips.length === 0, `${w}${mobile ? ' mobile' : ''} 9A hours-unit + chip-icon at root 200 %: time ranges split: ${words.unit.join('; ') || 'none'}; chip icon off its label's first line: ${words.chips.join('; ') || 'none'}`);
    // Task 11 (P1-A19): small parts at 130 % and 200 %: a rating star never shrinks to a dot (≥ 14px) and its "5 จาก 5" stays on one
    // line; the ribbon "โปรเด่น" and the badge "โปรโมชัน" never touch; the pen link's wavy line runs under its label, not through it.
    for (const pct of [130, 200]) {
      await p.addStyleTag({ content: `html{font-size:${pct}% !important}` }); await ready8f(p);
      const parts = await p.evaluate(() => {
        const out = [], q = (e) => e.getBoundingClientRect(), shown = (e) => e.checkVisibility({ visibilityProperty: true });
        const stars = [...document.querySelectorAll('.star')].filter(shown), small = stars.filter((e) => q(e).width < 14);
        if (small.length) out.push(`${small.length}/${stars.length} stars narrower than 14px (${Math.min(...small.map((e) => q(e).width)).toFixed(1)}px)`);
        for (const e of [...document.querySelectorAll('.stars__text')].filter(shown)) { const g = document.createRange(); g.selectNodeContents(e); const n = new Set([...g.getClientRects()].map((r) => Math.round(r.top / 8))).size; if (n > 1) out.push(`"${e.textContent.trim()}" on ${n} lines`); }
        for (const e of [...document.querySelectorAll('.promo-ribbon')].filter(shown)) { const a = q(e), b = q(e.parentElement.querySelector('.promo-badge')); if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0) out.push(`ribbon over the badge by ${(Math.min(a.right, b.right) - Math.max(a.left, b.left)).toFixed(0)}px`); }
        for (const e of [...document.querySelectorAll('.view-all-pen')].filter(shown)) { const g = document.createRange(); g.selectNode([...e.childNodes].find((n) => n.nodeType === 3 && n.data.trim())); const t = [...g.getClientRects()].at(-1), s = getComputedStyle(e, '::after'), line = q(e).bottom - parseFloat(s.bottom) - parseFloat(s.height); if (line < t.bottom - 1) out.push(`the line of "${e.textContent.trim()}" ${(t.bottom - line).toFixed(0)}px up in the label`); }
        return { n: stars.length, out };
      });
      check(parts.n > 0 && parts.out.length === 0, `${w}${mobile ? ' mobile' : ''} 9A small-parts at root ${pct} %: ${parts.n} stars, ribbon, wavy lines: ${parts.out.join('; ') || 'all whole'}`);
    }
    await p.addStyleTag({ content: 'html{font-size:200% !important}' }); await ready8f(p);
    const seen = await scan('paint');
    await p.addStyleTag({ content: '*, *::before, *::after { transform: none !important; rotate: none !important; translate: none !important; scale: none !important; }' });
    await ready8f(p);
    const lay = await scan('layout');
    const bad = [...seen.bad, ...lay.bad];
    check(bad.length === 0, `${w}${mobile ? ' mobile' : ''} 9A text200-no-overflow: ${seen.n} text nodes at root 200 %; past their box: ${bad.length ? bad.join('; ') : 'nothing'}`);
    await ctx.close();
  }

  // 9A header + bottom bar rows (P1-A2; QA 8G N2; WCAG 1.4.4, 1.4.10, 2.4.11). Same root-200 % method and widths, plus a
  // 600px phone for the bar (wider than 480px the bar keeps one row). Z9 = 100 only in scratch calibration copies.
  //   header-fit: every visible link, button, image, icon and span of the site header inside the screen and inside the
  //     header's .container (0.5px; its text is in text200-no-overflow above).
  //   header-cta-logo: the logo link (≥ 44 × 44) with its image (≥ 40 × 40, its phone size: never shrunk to a dot) and the
  //     main booking button (the header's "จองคิว" where it shows, else the bottom bar's, ≥ 44 × 44) fully on screen.
  //     Sizes ≥ 44 allow 0.5px (a 44px box can measure 43.99).
  //   header-height: scrolled to mid-page the header is still stuck at the top and ≤ 20 % of the screen height.
  //   nav-or-menu: either the inline nav fits (one row, every link on one line) or the menu button shows and behaves as the
  //     7M phone menu: Enter opens it (aria-expanded true, focus on link 1), each Tab lands on the next link fully on
  //     screen and on top, Tab past link 7 closes it with the next focus on top, Shift+Tab from link 1 to the button keeps
  //     it open, Esc closes it and focus returns to the button (aria-expanded false).
  //   header-touch: every visible link / button in the header, the bar and the open menu ≥ 44 × 44 (7M touch-targets).
  //   focus-tab: Tab through the whole page from the top: no focused element outside the header and bar overlaps the
  //     sticky header or the bottom bar (SC 2.4.11, stricter: not even partly). An element taller than the free space
  //     between them (a whole service item or article card at 200 % on phones) cannot: it must take up at least half of
  //     that space (still well above 2.4.11 AA's "not entirely hidden").
  //   anchor-jumps: after each menu link the target heading's text starts ≥ 8px under the header and ends above the bar
  //     (7M anchor-glyphs at 200 %). Below 1024 #why starts with its photo: there only "under the header" (Pao 2026-12-12).
  //   bottom-bar: scrolled to the end, the footer's last text line ends above the bar and its last link is not covered
  //     (also at root 250 % at 600 / 768, bottom-bar-250 below).
  //   review-clamp: no review excerpt line is hidden at 200 % (the 3-line clamp lifts at large text, P1-A2); counted
  //     only where the excerpt clips (overflow hidden / clip).
  //   header-nojs (1024, 1440, JavaScript off): the header is ≤ 20 % of the screen and every nav link, reached by Tab
  //     from the logo, is fully inside the nav's box and the screen, and on top.
  const Z9 = 200;
  const zoom9 = (p) => (Z9 === 100 ? Promise.resolve() : p.addStyleTag({ content: `html{font-size:${Z9}% !important}` }));
  for (const [w, mobile] of [[320, true], [360, true], [390, true], [600, true], [768, false], [1024, false], [1440, false]]) {
    const lab = `${w}${mobile ? ' mobile' : ''} 9A`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE); await zoom9(p); await ready8f(p);
    p.setDefaultTimeout(5000);   // a menu link that cannot be scrolled into view would make click() wait forever: fail the row instead
    const onTop = () => p.evaluate(() => { const e = document.activeElement; const q = e.getBoundingClientRect(); const cw = document.documentElement.clientWidth; const x = q.left + q.width / 2, y = q.top + q.height / 2; const t = x >= 0 && x < cw && y >= 0 && y < innerHeight ? document.elementFromPoint(x, y) : null; return { name: (e.getAttribute('aria-label') || e.textContent).replace(/\s+/g, ' ').trim().slice(0, 20), full: q.left >= -0.5 && q.right <= cw + 0.5 && q.top >= -0.5 && q.bottom <= innerHeight + 0.5, top: !!t && (t === e || e.contains(t)), open: document.querySelector('.menu-toggle').getAttribute('aria-expanded') === 'true', toggle: e.classList.contains('menu-toggle'), href: e.getAttribute('href') }; });
    if (w !== 600) {
      const h = await p.evaluate((vw) => {
        const cw = Math.min(document.documentElement.clientWidth, vw), R = (e) => e.getBoundingClientRect();
        const nm = (e) => `${e.tagName.toLowerCase()}${typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).join('.') : ''}`;
        const shown = (e) => { const q = R(e); return q.width > 0 && q.height > 0 && e.checkVisibility({ visibilityProperty: true }); };
        const head = document.querySelector('.site-header'), ib = R(head.querySelector('.site-header__inner'));
        const fit = [];
        for (const e of head.querySelectorAll('a, button, img, svg, span')) {
          if (!shown(e)) continue;
          const q = R(e);
          if (q.left < -0.5 || q.right > cw + 0.5) fit.push(`${nm(e)} past the screen ${Math.round(q.left)}–${Math.round(q.right)}`);
          else if (q.left < ib.left - 0.5 || q.right > ib.right + 0.5) fit.push(`${nm(e)} past its container ${Math.round(q.left)}–${Math.round(q.right)} (${Math.round(ib.left)}–${Math.round(ib.right)})`);
        }
        const full = (e) => { const q = R(e); return shown(e) && q.left >= -0.5 && q.right <= cw + 0.5 && q.top >= -0.5 && q.bottom <= innerHeight + 0.5; };
        const size = (e) => `${Math.round(R(e).width)}×${Math.round(R(e).height)}`;
        // the logo link is the 44px target; its image must stay at least its phone size (40px wide), never a dot
        const logo = head.querySelector('.site-logo'), img = logo.querySelector('img');
        const hc = head.querySelector('.btn-primary'), cta = hc && shown(hc) ? hc : document.querySelector('.action-bar .btn-primary');
        const t44 = (e) => R(e).width >= 43.5 && R(e).height >= 43.5;   // 0.5px tolerance: a 44px box can measure 43.99
        const small = [...document.querySelectorAll('.site-header a, .site-header button, .action-bar a, .action-bar button')].filter((e) => shown(e) && !e.closest('#site-nav') && !t44(e)).map((e) => `${(e.getAttribute('aria-label') || e.textContent).trim().slice(0, 16)} ${size(e)}`);
        return { fit, logo: { ok: full(logo) && t44(logo) && full(img) && R(img).width >= 39.5 && R(img).height >= 39.5, s: `link ${size(logo)}, image ${size(img)}` }, cta: { ok: full(cta) && t44(cta), s: size(cta), where: cta === hc ? 'header' : 'bar' }, small };
      }, w);
      check(h.fit.length === 0, `${lab} header-fit: header parts past the screen or the container: ${h.fit.slice(0, 6).join('; ') || 'none'}`);
      check(h.logo.ok && h.cta.ok, `${lab} header-cta-logo: logo ${h.logo.s} ${h.logo.ok ? 'ok' : 'NOT fully shown / < 44'}; booking button (${h.cta.where}) ${h.cta.s} ${h.cta.ok ? 'ok' : 'NOT fully shown / < 44'}`);
      const hh = await p.evaluate(async () => { window.scrollTo(0, document.documentElement.scrollHeight / 2); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const q = document.querySelector('.site-header').getBoundingClientRect(); const o = { top: +q.top.toFixed(1), h: +q.height.toFixed(1), vh: innerHeight }; window.scrollTo(0, 0); return o; });
      check(Math.abs(hh.top) <= 0.5 && hh.h <= 0.2 * hh.vh + 0.05, `${lab} header-height: mid-page the header sits at ${hh.top}px and is ${hh.h}px = ${(100 * hh.h / hh.vh).toFixed(1)} % of ${hh.vh}px (≤ 20 %)`);
      // nav-or-menu + the open menu's touch sizes
      const menuSmall = [];
      if (!(await p.isVisible('.menu-toggle'))) {
        // rows / lines clustered by the box middle with 4px tolerance (a fallback-font run can sit a pixel off)
        const f = await p.evaluate(() => { const as = [...document.querySelectorAll('#site-nav a')].filter((a) => !a.closest('.site-nav__menu-only, .site-nav__lang') || a.getBoundingClientRect().width > 0) /* P1-A13, P1-A18: the two panel-only links are not part of the one-line menu */; const shownN = as.filter((a) => a.getBoundingClientRect().width > 0).length; const spread = (ys) => (ys.length ? Math.max(...ys) - Math.min(...ys) : 0); const rows = spread(as.map((a) => { const q = a.getBoundingClientRect(); return (q.top + q.bottom) / 2; })) > 4 ? 2 : 1; const multi = as.filter((a) => { const g = document.createRange(); g.selectNodeContents(a); return spread([...g.getClientRects()].filter((r) => r.width > 0.5).map((r) => (r.top + r.bottom) / 2)) > 4; }).map((a) => a.textContent.trim()); return { shownN, rows, multi }; });
        check(f.shownN === 7 && f.rows === 1 && f.multi.length === 0, `${lab} nav-or-menu: no menu button, so the inline nav must fit: ${f.shownN}/7 links shown, ${f.rows} row(s), links on 2+ lines: ${f.multi.join(', ') || 'none'}`);
      } else {
        await p.focus('.menu-toggle'); await p.keyboard.press('Enter');
        const seq = [];
        let ok = true;
        // P1-A19 (Task 11): with the menu open the language link shows exactly once: in the row, or first in the panel where the row
        // has no room for it. So the panel has 8 or 9 links (P1-A18: always 9, "EN" twice).
        const lang = await p.evaluate(() => [...document.querySelectorAll('.site-header .lang-link')].filter((a) => a.getBoundingClientRect().width > 0).map((a) => (a.closest('nav') ? 'panel' : 'row')));
        check(lang.length === 1, `${lab} lang-once: with the menu open the language link shows in: ${lang.join(' and ') || 'nowhere'}`);
        const links = lang.includes('panel') ? 9 : 8;
        for (let i = 0; i < links; i++) {
          const s = await onTop();
          if (i === 0 && !s.open) ok = false;
          if (!s.full || !s.top || !s.href) { ok = false; seq.push(`link ${i + 1} "${s.name}" full ${s.full} on top ${s.top}`); }
          const sz = await p.evaluate(() => { const q = document.activeElement.getBoundingClientRect(); return q.width >= 43.5 && q.height >= 43.5 ? '' : `${document.activeElement.textContent.trim()} ${Math.round(q.width)}×${Math.round(q.height)}`; });
          if (sz) menuSmall.push(sz);
          await p.keyboard.press('Tab');
        }
        const a = await onTop();
        await p.keyboard.press('Escape'); await p.evaluate(() => window.scrollTo(0, 0)); await p.focus('.menu-toggle'); await p.keyboard.press('Enter'); await p.keyboard.press('Shift+Tab');
        const b = await onTop();
        await p.keyboard.press('Tab'); await p.keyboard.press('Escape');
        const c = await onTop();
        check(ok && !a.open && a.top && b.open && b.toggle && !c.open && c.toggle, `${lab} nav-or-menu: menu button: ${links} links fully on screen and on top (${seq.join('; ') || 'yes'}); Tab past link ${links} closes (open ${a.open}) and "${a.name}" is on top (${a.top}); Shift+Tab keeps it open on the button (${b.open}, ${b.toggle}); Esc closes, focus back on the button (open ${c.open}, on button ${c.toggle})`);
      }
      check(h.small.length === 0 && menuSmall.length === 0, `${lab} header-touch: header / bar / open-menu links and buttons < 44 × 44: ${[...h.small, ...menuSmall].join(', ') || 'none'}`);
      // focus-tab
      await p.evaluate(() => { window.scrollTo(0, 0); if (document.activeElement) document.activeElement.blur(); });
      const hid = []; let tabs = 0;
      for (; tabs < 160; tabs++) {
        await p.keyboard.press('Tab');
        const r = await p.evaluate(() => {
          const e = document.activeElement;
          if (!e || e === document.body) return { end: true };
          if (e.dataset.t9) return { end: true };
          e.dataset.t9 = '1';
          if (e.closest('.site-header, .action-bar, .skip-link')) return {};
          const q = e.getBoundingClientRect();
          if (!q.width || !q.height) return {};
          const hd = document.querySelector('.site-header').getBoundingClientRect();
          const bar = document.querySelector('.action-bar'), bt = getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().top : innerHeight;
          // an element taller than the free space between header and bar cannot avoid both, and Chrome aligns either its
          // start (at the 4.5rem scroll padding) or its end: there it must take up at least half the free space (WCAG
          // 2.4.11 AA asks only "not entirely hidden")
          const free = bt - hd.bottom, tall = q.height > free;
          const seen = Math.min(q.bottom, bt) - Math.max(q.top, hd.bottom);
          if (tall) return seen >= free / 2 ? {} : { bad: `tall "${(e.getAttribute('aria-label') || e.textContent).replace(/\s+/g, ' ').trim().slice(0, 18)}" ${Math.round(q.top)}–${Math.round(q.bottom)} shows ${Math.round(seen)} of ${Math.round(free)}px free` };
          const under = q.top < hd.bottom - 0.5 && q.bottom > hd.top + 0.5, behind = q.bottom > bt + 0.5 && q.top < innerHeight;
          return under || behind ? { bad: `"${(e.getAttribute('aria-label') || e.textContent).replace(/\s+/g, ' ').trim().slice(0, 18)}" ${Math.round(q.top)}–${Math.round(q.bottom)} (${under ? `header ends ${Math.round(hd.bottom)}` : `bar starts ${Math.round(bt)}`})` } : {};
        });
        if (r.end) break;
        if (r.bad) hid.push(r.bad);
      }
      check(hid.length === 0, `${lab} focus-tab: ${tabs} Tab stops; focus under the sticky header or the bar: ${hid.slice(0, 5).join('; ') || 'none'}${hid.length > 5 ? ` (+${hid.length - 5})` : ''}`);
      // anchor-jumps
      // P1-A7 (Task 3a): the menu's "บริการของเรา" now opens the services page, so #services is reached by the hero
      // button "ดูบริการของเรา" (still #services): the 6 in-page targets and their limits stay the same.
      const hrefs = await p.evaluate(() => [...document.querySelectorAll('#site-nav a[href^="#"]')].map((a) => a.getAttribute('href')));
      // P1-A10 (Task 4b): "เกี่ยวกับเรา" opens the about page; #why (its target while that page is not built) is reached by
      // its URL, so the 6 targets and their limits stay the same.
      if (!hrefs.includes('#why')) hrefs.splice(1, 0, '#why');
      if (!hrefs.includes('#services')) hrefs.splice(2, 0, '#services');
      // P1-A11 (Task 5): "โปรโมชัน" opens the promotions page; #promotions (same limits) is reached by its URL too.
      if (!hrefs.includes('#promotions')) hrefs.unshift('#promotions');
      if (!hrefs.includes('#reviews')) hrefs.push('#reviews');   // P1-A12 (Task 6): the menu opens the reviews page; same limits, by URL
      if (!hrefs.includes('#faq')) hrefs.push('#faq');   // P1-A16 (Task 8b): the menu opens /faq/; same limits, by URL
      if (!hrefs.includes('#articles')) hrefs.push('#articles');   // P1-A13 (Task 7): the same; and #faq is new: 7 targets (before: 6)
      if (!hrefs.includes('#contact')) hrefs.push('#contact');   // P1-A15 (Task 8): the menu opens the contact page; same limits, by URL
      const res = [];
      for (const href of hrefs) {
        await p.evaluate(() => window.scrollTo(0, 0));
        const viaHero = href === '#services' && !(await p.$('#site-nav a[href="#services"]'));
        if (['#why', '#promotions', '#reviews', '#faq', '#articles', '#contact'].includes(href) && !(await p.$(`#site-nav a[href="${href}"]`))) {
          await p.evaluate((h) => { location.hash = h; }, href);
        } else if (viaHero) {
          try { await p.click('.hero .btn-secondary[href="#services"]'); } catch (e) { res.push({ href, gap: 'hero button not clickable', ok: false }); continue; }
        } else {
        if (await p.isVisible('.menu-toggle')) await p.click('.menu-toggle');
        try { await p.click(`#site-nav a[href="${href}"]`); } catch (e) { res.push({ href, gap: 'link not clickable (off screen)', ok: false }); await p.keyboard.press('Escape'); continue; }
        }
        await p.waitForTimeout(80);
        res.push(await p.evaluate((href) => {
          const hd =document.querySelector(`${href} h2`) || document.querySelector(href);
          const rg = document.createRange(); rg.selectNodeContents(hd); const g = rg.getBoundingClientRect();
          const hb = document.querySelector('.site-header').getBoundingClientRect().bottom;
          const bar = document.querySelector('.action-bar'); const bt = getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().top : innerHeight;
          // Pao 2026-12-12 (P1-A2): below 1024 the Why section starts with its photo, so at 200 % its heading lands below
          // the photo, behind the 2-row bar (one swipe away). Known large-text limit: for #why there, only "not under the
          // header" is required; every other target and #why from 1024 must also end above the bar.
          const photoFirst = href === '#why' && innerWidth < 1024;
          return { href, gap: +(g.top - hb).toFixed(1), ok: g.top >= hb + 8 && (photoFirst || g.bottom <= bt), note: photoFirst && g.bottom > bt ? ' (photo first: limit)' : '' };
        }, href));
      }
      check(res.length === 7 && res.every((r) => r.ok), `${lab} anchor-jumps: each menu target's heading text ≥ 8px under the header and above the bar (${res.map((r) => `${r.href} ${r.gap}${r.ok ? '' : ' ✗'}${r.note || ''}`).join(', ')})`);
      // review-clamp
      // hidden only where the box clips (a lifted clamp is overflow: visible; then a few px of Thai glyph spill is not hidden)
      const rc = await p.evaluate(() => [...document.querySelectorAll('.review-card__quote p')].map((e) => (['hidden', 'clip'].includes(getComputedStyle(e).overflowY) ? e.scrollHeight - e.clientHeight : 0)));
      check(rc.every((d) => d <= 1), `${lab} review-clamp: review excerpts with hidden lines: ${rc.filter((d) => d > 1).length}/${rc.length} (hidden px ${rc.join(', ')})`);
    }
    // bottom-bar
    const fe = await p.evaluate(async () => {
      document.activeElement && document.activeElement.blur();
      window.scrollTo(0, document.documentElement.scrollHeight);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const bar = document.querySelector('.action-bar'), shownBar = getComputedStyle(bar).display !== 'none';
      const barTop = shownBar ? bar.getBoundingClientRect().top : innerHeight;
      const footer = document.querySelector('.site-footer');
      const leaves = [...footer.querySelectorAll('*')].filter((e) => !e.children.length && e.textContent.trim() && e.getBoundingClientRect().height > 0);
      const last = leaves.reduce((a, b) => (b.getBoundingClientRect().bottom > a.getBoundingClientRect().bottom ? b : a));
      const links = [...footer.querySelectorAll('a')], ll = links[links.length - 1];
      ll.focus(); await new Promise((r) => requestAnimationFrame(r));
      const lr = ll.getBoundingClientRect();
      return { bar: shownBar ? Math.round(bar.getBoundingClientRect().height) : 0, lastBottom: Math.round(last.getBoundingClientRect().bottom), barTop: Math.round(barTop), text: last.textContent.trim().slice(0, 16), link: lr.top >= 0 && lr.bottom <= barTop + 0.5 };
    });
    check(fe.lastBottom <= fe.barTop && fe.link, `${lab} bottom-bar: bar ${fe.bar}px; footer's last line "${fe.text}" ends at ${fe.lastBottom} ≤ bar top ${fe.barTop}; last footer link focused and clear of the bar: ${fe.link}`);
    await ctx.close();
  }
  // bottom-bar-250: the same footer-end test at root 250 % at 600 (phone) and 768, where the bar keeps one row (its width
  // ≥ 15em). At 200 % the old fixed 64px reserve passed there only because the footer's own 2rem bottom padding happened to
  // equal the 64px the bar then covered; at 250 % it would not. Proves the reserve follows the text size.
  if (Z9 === 200) for (const [w, mobile] of [[600, true], [768, false]]) {
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE);
    await p.addStyleTag({ content: 'html{font-size:250% !important}' }); await ready8f(p);
    const fe = await p.evaluate(async () => {
      window.scrollTo(0, document.documentElement.scrollHeight);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const bar = document.querySelector('.action-bar'), barTop = bar.getBoundingClientRect().top;
      const leaves = [...document.querySelectorAll('.site-footer *')].filter((e) => !e.children.length && e.textContent.trim() && e.getBoundingClientRect().height > 0);
      const last = leaves.reduce((a, b) => (b.getBoundingClientRect().bottom > a.getBoundingClientRect().bottom ? b : a));
      return { bar: Math.round(bar.getBoundingClientRect().height), barW: +(bar.getBoundingClientRect().width / parseFloat(getComputedStyle(bar).fontSize)).toFixed(1), lastBottom: Math.round(last.getBoundingClientRect().bottom), barTop: Math.round(barTop), text: last.textContent.trim().slice(0, 16) };
    });
    check(fe.lastBottom <= fe.barTop, `${w}${mobile ? ' mobile' : ''} 9A bottom-bar-250: bar ${fe.bar}px (${fe.barW}em wide); footer's last line "${fe.text}" ends at ${fe.lastBottom} ≤ bar top ${fe.barTop}`);
    await ctx.close();
  }
  for (const w of [1024, 1440]) {
    const lab = `${w} 9A header-nojs`;
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, javaScriptEnabled: false });
    // With JavaScript off, addStyleTag waits for a load event that never comes and ready8f's requestAnimationFrame never
    // fires: the zoom is injected by evaluate (it still runs) and the page settles on fonts + a short wait
    const p = await ctx.newPage(); await p.goto(BASE);
    if (Z9 !== 100) await p.evaluate((z) => { const s = document.createElement('style'); s.textContent = `html{font-size:${z}% !important}`; document.head.append(s); }, Z9);
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
    const hh = await p.evaluate(() => Math.round(document.querySelector('.site-header').getBoundingClientRect().height));
    const bad = [];
    // real Tab from the logo, as a visitor moves (the nav may scroll sideways; each link must then be fully inside the
    // nav's box, the screen, and on top)
    await p.focus('.site-logo');
    for (let i = 1; i <= 7; i++) {
      await p.keyboard.press('Tab'); await p.waitForTimeout(40);
      const s = await p.evaluate(() => { const e = document.activeElement; const q = e.getBoundingClientRect(), n = document.getElementById('site-nav').getBoundingClientRect(); const cw = document.documentElement.clientWidth; const x = q.left + q.width / 2, y = q.top + q.height / 2; const t = x >= 0 && x < cw && y >= 0 && y < innerHeight ? document.elementFromPoint(x, y) : null; return { n: e.textContent.trim(), ok: !!e.closest('#site-nav') && q.left >= Math.max(-0.5, n.left - 0.5) && q.right <= Math.min(cw, n.right) + 0.5 && q.top >= -0.5 && q.bottom <= innerHeight + 0.5 && !!t && (t === e || e.contains(t)) }; });
      if (!s.ok) bad.push(s.n);
    }
    check(hh <= 180 && bad.length === 0, `${lab}: header ${hh}px (≤ 20 % of 900 = 180); nav links not fully on screen / on top when focused: ${bad.join(', ') || 'none'}`);
    await ctx.close();
  }

  // ---------- Task 9B: P1-A3 clean-ups (menu state on a layout switch, review clamp 600–767, print, review date) ----------
  //   menu-switch (1440, JS on): from 1024 the header shows the menu button only while it is narrower than 63.5rem, so a
  //     text-size or window change can switch between the inline nav and the button without crossing the 1024px media
  //     query. Open the menu where the button shows, switch to the inline nav, then back: after each switch the menu must
  //     be closed (no data-menu on <html>) and the button must not say aria-expanded="true". Text: root 200 % → 100 % →
  //     200 %. Window (root 150 %: 1440 = 60rem, 1920 = 80rem): 1440 → 1920 → 1440. Plus the start in the inline nav
  //     (1920 at 150 %) → 1440: the button shows closed.
  //   review-clamp-gap: the 9A review-clamp row at 200 % from 620 to 767px windows (phone and desktop), where the
  //     < 768 10em threshold did not reach (P1-A2 known gap): no excerpt line hidden.
  //   print (A4, print emulation, 718px = A4 inside Chrome's default margins, and 794px = A4 with no margins): the
  //     phone action bar, the menu button, the carousel arrows and the carousel scrollbars are not printed; every
  //     promotion and review card lies fully inside its track and the page; the paper decorations stay hidden; no
  //     shown element sticks out past the page's left or right edge (0.5px).
  //   review-date (320 phone, 100 %): the meta date "· ส.ค. 2569" of each review card sits on one line (QA 8G F14);
  //     at 200 % 9A's text rule covers it.
  {
    const lab = '1440 9B menu-switch';
    const state = (p) => p.evaluate(() => { const t = document.querySelector('.menu-toggle'); const shown = t.getBoundingClientRect().width > 0 && t.checkVisibility(); return { shown, exp: t.getAttribute('aria-expanded'), menu: document.documentElement.dataset.menu || '' }; });
    const closed = (s) => !s.menu && (!s.shown || s.exp === 'false');
    const fmt = (s) => `button ${s.shown ? 'shown' : 'hidden'}, aria-expanded ${s.exp}, data-menu "${s.menu}"`;
    const setZoom = (p, z) => p.evaluate((z) => { let s = document.getElementById('z9b'); if (!s) { s = document.createElement('style'); s.id = 'z9b'; document.head.append(s); } s.textContent = z === 100 ? '' : `html{font-size:${z}% !important}`; }, z);
    const settle = (p) => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    // text size
    let ctx = await hCtx(1440, false); let p = await ctx.newPage(); await p.goto(BASE); await ready8f(p);
    await setZoom(p, 200); await settle(p);
    await p.click('.menu-toggle'); const t0 = await state(p);
    await setZoom(p, 100); await settle(p); const t1 = await state(p);
    await setZoom(p, 200); await settle(p); const t2 = await state(p);
    check(t0.exp === 'true' && closed(t1) && closed(t2) && t2.shown, `${lab} text: open at 200 % (${fmt(t0)}); text 100 %, inline nav: ${fmt(t1)}; back to 200 %: ${fmt(t2)} (want closed after each switch)`);
    await ctx.close();
    // window width
    ctx = await hCtx(1440, false); p = await ctx.newPage(); await p.goto(BASE); await ready8f(p);
    await setZoom(p, 150); await settle(p);
    await p.click('.menu-toggle'); const w0 = await state(p);
    await p.setViewportSize({ width: 1920, height: 900 }); await settle(p); const w1 = await state(p);
    await p.setViewportSize({ width: 1440, height: 900 }); await settle(p); const w2 = await state(p);
    check(w0.exp === 'true' && closed(w1) && closed(w2) && w2.shown, `${lab} width: open at 1440 + 150 % (${fmt(w0)}); 1920, inline nav: ${fmt(w1)}; back to 1440: ${fmt(w2)} (want closed after each switch)`);
    await ctx.close();
    // the reverse start: inline nav first, then the button
    ctx = await hCtx(1920, false); p = await ctx.newPage(); await p.goto(BASE); await ready8f(p);
    await setZoom(p, 150); await settle(p); const r0 = await state(p);
    await p.setViewportSize({ width: 1440, height: 900 }); await settle(p); const r1 = await state(p);
    check(!r0.shown && closed(r1) && r1.shown, `${lab} reverse: 1920 + 150 % inline nav (${fmt(r0)}); 1440: ${fmt(r1)} (want the button shown, closed)`);
    await ctx.close();
  }
  for (const [w, mobile] of [[620, true], [640, true], [700, true], [767, true], [640, false], [700, false], [767, false]]) {
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE);
    await p.addStyleTag({ content: 'html{font-size:200% !important}' }); await ready8f(p);
    const rc = await p.evaluate(() => [...document.querySelectorAll('.review-card__quote p')].map((e) => (['hidden', 'clip'].includes(getComputedStyle(e).overflowY) ? e.scrollHeight - e.clientHeight : 0)));
    check(rc.every((d) => d <= 1), `${w}${mobile ? ' mobile' : ''} 9B review-clamp-gap: review excerpts with hidden lines at 200 %: ${rc.filter((d) => d > 1).length}/${rc.length} (hidden px ${rc.join(', ')})`);
    await ctx.close();
  }
  for (const w of [718, 794]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 1123 } });
    const p = await ctx.newPage(); await p.emulateMedia({ media: 'print' }); await p.goto(BASE); await ready8f(p);
    const r = await p.evaluate(() => {
      const cw = document.documentElement.clientWidth;
      const shown = (e) => { const q = e.getBoundingClientRect(); return q.width > 0 && q.height > 0 && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }); };
      const nm = (e) => `${e.tagName.toLowerCase()}${typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).join('.') : ''}`;
      const printed = [...document.querySelectorAll('.action-bar, .menu-toggle, .carousel__prev, .carousel__next')].filter(shown).map(nm);
      const bars = [...document.querySelectorAll('.carousel__track')].filter((t) => { const s = getComputedStyle(t); return t.offsetHeight - t.clientHeight - parseFloat(s.borderTopWidth) - parseFloat(s.borderBottomWidth) > 0.5; }).map((t) => `${t.closest('.carousel').className.split(' ').pop()} bar ${t.offsetHeight - t.clientHeight}px`);
      const cards = [];
      for (const t of document.querySelectorAll('.carousel__track')) {
        const tb = t.getBoundingClientRect();
        for (const li of t.children) { const q = li.getBoundingClientRect(); if (!(q.width > 0) || q.left < tb.left - 0.5 || q.right > tb.right + 0.5 || q.left < -0.5 || q.right > cw + 0.5) cards.push(`${t.closest('.carousel').className.split(' ').pop()} card ${[...t.children].indexOf(li) + 1} ${Math.round(q.left)}–${Math.round(q.right)} (track ${Math.round(tb.left)}–${Math.round(tb.right)})`); }
      }
      const decor = [...document.querySelectorAll('[data-decor], .card-tape, .map-card__tape, .decor-accent, .inside__back, .paper-seam, .journey-path, .review-card__bigmark')].filter(shown).map(nm);
      const edge = [...document.body.querySelectorAll('*')].filter((e) => shown(e) && !e.closest('.visually-hidden, .skip-link')).filter((e) => { const q = e.getBoundingClientRect(); return q.left < -0.5 || q.right > cw + 0.5; }).map((e) => { const q = e.getBoundingClientRect(); return `${nm(e)} ${Math.round(q.left)}–${Math.round(q.right)}`; });
      const nCards = [...document.querySelectorAll('.carousel__track > li')].length;
      return { cw, printed, bars, cards, nCards, decor, edge };
    });
    check(r.printed.length === 0 && r.bars.length === 0, `${w} 9B print-controls: printed bar / menu button / arrows: ${r.printed.join(', ') || 'none'}; carousel scrollbars: ${r.bars.join(', ') || 'none'}`);
    check(r.cards.length === 0, `${w} 9B print-cards: ${r.nCards} carousel cards; not fully inside their track and the page (${r.cw}px): ${r.cards.slice(0, 6).join('; ') || 'none'}${r.cards.length > 6 ? ` (+${r.cards.length - 6})` : ''}`);
    check(r.decor.length === 0 && r.edge.length === 0, `${w} 9B print-edges: decorations printed: ${r.decor.join(', ') || 'none'}; shown elements past the page edge (0–${r.cw}): ${r.edge.slice(0, 6).join('; ') || 'none'}${r.edge.length > 6 ? ` (+${r.edge.length - 6})` : ''}`);
    await ctx.close();
  }
  {
    const ctx = await hCtx(320, true); const p = await ctx.newPage(); await p.goto(BASE); await ready8f(p);
    const d = await p.evaluate(() => [...document.querySelectorAll('.review-card__meta')].map((m) => {
      const tw = document.createTreeWalker(m, NodeFilter.SHOW_TEXT); let t; for (t = tw.nextNode(); t && !t.textContent.includes('·'); t = tw.nextNode());
      if (!t) return null;   // P1-A12 (Task 6): the date is optional; of the three home reviews only the Facebook one has it
      const g = document.createRange(); g.setStart(t, t.textContent.indexOf('·')); g.setEnd(m, m.childNodes.length);
      const ys = [...g.getClientRects()].filter((q) => q.width > 0.5).map((q) => (q.top + q.bottom) / 2);
      return `"${g.toString().trim()}" ${Math.max(...ys) - Math.min(...ys) > 4 ? '2+ lines' : '1 line'}`;
    }));
    check(d.length === 3 && d.filter(Boolean).join() === '"· มีนาคม 2563" 1 line' && d[1] !== null, `320 mobile 9B review-date: ${d.map((s) => s ?? 'no date').join(', ')} (want only card 2, "· มีนาคม 2563", on one line)`);
    await ctx.close();
  }
  // info-layout (QA 8G F11, Pao 2026-12-14 option C): below 1280 the Articles + Contact band stays stacked (contact
  //   first, both the full band width; P1-A15: the contact rows in two columns with the Maps button under them, before: details |
  //   map side by side); from 1280 6/12 + 6/12, articles left.
  // footer-layout (QA 8G F12, Pao 2026-12-14 option B): at 768–1023 the clinic name + licence span the footer grid on
  //   row 1, contact and menu side by side on row 2; from 1024 three columns on one row (unchanged).
  for (const w of [768, 900, 1024, 1200, 1279, 1280, 1440]) {
    const ctx = await hCtx(w, false); const p = await ctx.newPage(); await p.goto(BASE); await ready8f(p);
    const r = await p.evaluate(() => {
      const R = (s) => document.querySelector(s).getBoundingClientRect(), near = (a, b) => Math.abs(a - b) <= 1;
      const g = R('.info__grid'), a = R('.info__grid > .articles'), c = R('.info__grid > .contact-block'), d = R('.contact-block .contact-list'), m = R('.contact-maps');
      const rows = [...document.querySelectorAll('.contact-block .contact-row')].map((e) => e.getBoundingClientRect());
      const stacked = c.bottom <= a.top && near(a.width, g.width) && near(c.width, g.width), twoCols = near(rows[0].top, rows[1].top) && rows[1].left >= rows[0].right && near(rows[2].top, rows[3].top) && m.top >= d.bottom - 0.5;
      const side = near(a.top, c.top) && a.right <= c.left && near(a.width, c.width);
      const fg = R('.site-footer__grid'), fb = R('.site-footer__brand'), fc = R('.site-footer__contact'), fn = R('.site-footer__nav');
      const brandRow = near(fb.width, fg.width) && fc.top >= fb.bottom && near(fc.top, fn.top) && fc.right <= fn.left;
      const three = near(fb.top, fc.top) && near(fc.top, fn.top) && fb.right <= fc.left && fc.right <= fn.left;
      return { stacked, twoCols, side, brandRow, three, s: `contact ${Math.round(c.width)}×${Math.round(c.height)} at y ${Math.round(c.top - g.top)}, articles ${Math.round(a.width)}×${Math.round(a.height)} at x ${Math.round(a.left - g.left)} y ${Math.round(a.top - g.top)}, rows in two columns ${twoCols}, maps button ${Math.round(m.width)}×${Math.round(m.height)}`, f: `brand ${Math.round(fb.width)} wide at y ${Math.round(fb.top - fg.top)}, contact x ${Math.round(fc.left - fg.left)} y ${Math.round(fc.top - fg.top)}, menu x ${Math.round(fn.left - fg.left)} y ${Math.round(fn.top - fg.top)}` };
    });
    if (w >= 1024) check((w < 1280 ? r.stacked : r.side) && r.twoCols, `${w} 9B info-layout: want ${w < 1280 ? 'stacked, contact first' : 'side by side, articles left'}, contact rows in two columns, the Maps button under them: ${r.s}`);
    if (w <= 1024) check(w < 1024 ? r.brandRow : r.three, `${w} 9B footer-layout: want ${w < 1024 ? 'brand row on top, contact | menu below' : 'three columns on one row'}: ${r.f}`);
    await ctx.close();
  }

  // ---------- Task 9C: "หรือโทร <phone>" under the hero LINE button (P1-A6, Phase 1 Task 2b; MASTER §6.2, Pao 2026-12-14) ----------
  // The client books by phone first; LINE stays the one orange button. At 320 / 360 / 390 / 430 (mobile) and 768 / 1024 /
  // 1440 / 1920:
  //   call-target: p.hero__call is the next element after the LINE button inside .hero__primary, reads "หรือโทร 091 824 2256",
  //     its link is tel:+66918242256, ≥ 44 × 44px, text ≥ 17px (Thai body, MASTER §4.2.2);
  //   call-no-overflow: the line and its link inside the screen, the number on one line, scrollWidth ≤ clientWidth;
  //   call-text-link: no fill (transparent background), the same colour as the contact-block phone link (no new colour),
  //     contrast with the hero background ≥ 4.5:1, and in the first view only LINE links carry the LINE button's orange fill.
  // first-view (360×740, 390×844): the LINE CTA ends inside the first view (MASTER §6.2: cut image height, never the CTA).
  // Text-only 200 % (320 / 360 / 390 / 768 / 1024 / 1440): the line inside the screen and its own box, link ≥ 44px tall.
  // Forced colours and print (360, 1440): the line is shown, the link keeps its 44px target (forced) / the number prints.
  const m9c = (p) => p.evaluate(() => {
    const cw = document.documentElement.clientWidth, R = (e) => e.getBoundingClientRect();
    const call = document.querySelector('.hero__call'), a = call && call.querySelector('a'), line = document.querySelector('.hero__primary .btn-primary');
    if (!call || !a) return { missing: true };
    const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
    const lum = (c) => { const v = rgb(c).slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const bgOf = (e) => { for (let n = e; n; n = n.parentElement) { const b = getComputedStyle(n).backgroundColor; const v = rgb(b); if (v.length === 3 || (v.length === 4 && v[3] > 0)) return b; } return 'rgb(255, 255, 255)'; };
    const ratio = (f, b) => { const [x, y] = [lum(f), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
    const q = R(call), r = R(a), s = getComputedStyle(a);
    const fill = getComputedStyle(line).backgroundColor;
    const orange = [...document.querySelectorAll('body *')].filter((e) => { const b = R(e), st = getComputedStyle(e); return b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight && st.visibility !== 'hidden' && st.backgroundColor === fill; });
    const contactPhone = document.querySelector('.contact-row__value a[href^="tel:"]');
    return {
      next: line.nextElementSibling === call && call.parentElement.matches('.hero__primary'),
      text: call.textContent.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href'),
      w: +r.width.toFixed(1), h: +r.height.toFixed(1), fs: parseFloat(s.fontSize),
      inside: q.left >= -0.5 && q.right <= cw + 0.5 && r.left >= -0.5 && r.right <= cw + 0.5, lines: a.getClientRects().length,
      sw: [document.documentElement.scrollWidth, cw], ownBox: call.scrollWidth <= call.clientWidth + 0.5,
      bg: getComputedStyle(a).backgroundColor, callBg: getComputedStyle(call).backgroundColor, color: s.color, contactColor: contactPhone ? getComputedStyle(contactPhone).color : 'none',
      contrast: +ratio(s.color, bgOf(call)).toFixed(2), behind: bgOf(call),
      orange: orange.map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}${(e.getAttribute('href') || '').includes('line.me') ? '' : ' (NOT LINE)'}`),
      ctaBottom: +R(line).bottom.toFixed(1), callBottom: +q.bottom.toFixed(1), vh: innerHeight, display: getComputedStyle(call).display,
    };
  });
  for (const [w, mobile] of [[320, true], [360, true], [390, true], [430, true], [768, false], [1024, false], [1440, false], [1920, false]]) {
    const label = `${w}${mobile ? ' mobile' : ''} 9C`;
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE); await ready8f(p);
    const m = await m9c(p);
    if (m.missing) { for (const k of ['call-target', 'call-no-overflow', 'call-text-link']) check(false, `${label} ${k}: no p.hero__call with a link in the hero`); await ctx.close(); continue; }
    check(m.next && m.text === 'หรือโทร 091 824 2256' && m.href === 'tel:+66918242256' && m.w >= 44 && m.h >= 44 && m.fs >= 17, `${label} call-target: next after the LINE button ${m.next}, "${m.text}", ${m.href}, link ${m.w}×${m.h} (≥ 44×44), text ${m.fs}px (≥ 17)`);
    check(m.inside && m.lines === 1 && m.sw[0] <= m.sw[1] && m.ownBox, `${label} call-no-overflow: inside the screen ${m.inside}, number on ${m.lines} line(s), scrollWidth ${m.sw[0]} ≤ ${m.sw[1]}, inside its own box ${m.ownBox}`);
    const noFill = (c) => /rgba\(0, 0, 0, 0\)|transparent/.test(c);
    check(noFill(m.bg) && noFill(m.callBg) && m.color === m.contactColor && m.contrast >= 4.5 && m.orange.every((o) => !o.includes('NOT LINE')), `${label} call-text-link: fill ${m.bg} / ${m.callBg} (want none), colour ${m.color} = contact phone link ${m.contactColor}, contrast ${m.contrast}:1 on ${m.behind} (≥ 4.5), orange fills in the first view: ${m.orange.join(', ')}`);
    await ctx.close();
  }
  for (const [w, h] of [[360, 740], [390, 844]]) {
    const ctx = await hCtx(w, true, h); const p = await ctx.newPage(); await p.goto(BASE); await ready8f(p);
    const m = await m9c(p);
    check(!m.missing && m.ctaBottom <= m.vh, `${w}×${h} mobile 9C first-view: LINE CTA bottom ${m.ctaBottom} ≤ ${m.vh} (phone line bottom ${m.callBottom ?? 'none'})`);
    await ctx.close();
  }
  for (const [w, mobile] of [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false]]) {
    const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE);
    await p.addStyleTag({ content: 'html{font-size:200% !important}' }); await ready8f(p);
    const m = await m9c(p);
    check(!m.missing && m.inside && m.ownBox && m.h >= 44 && m.sw[0] <= m.sw[1], `${w}${mobile ? ' mobile' : ''} text 200% 9C call-200: ${m.missing ? 'no phone line' : `inside the screen ${m.inside}, inside its own box ${m.ownBox}, link ${m.w}×${m.h}, number on ${m.lines} line(s), scrollWidth ${m.sw[0]} ≤ ${m.sw[1]}`}`);
    await ctx.close();
  }
  for (const mode of ['forced', 'print']) {
    for (const [w, mobile] of [[360, true], [1440, false]]) {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.emulateMedia(mode === 'forced' ? { forcedColors: 'active' } : { media: 'print' }); await p.goto(BASE); await ready8f(p);
      const m = await m9c(p);
      const ok = !m.missing && m.display !== 'none' && m.text === 'หรือโทร 091 824 2256' && (mode === 'print' || m.h >= 44);
      check(ok, `${w}${mobile ? ' mobile' : ''} 9C ${mode}: ${m.missing ? 'no phone line' : `shown (${m.display}), "${m.text}", link ${m.w}×${m.h}${mode === 'forced' ? ' (≥ 44 tall)' : ''}, colour ${m.color}`}`);
      await ctx.close();
    }
  }

  // ---------- Task 9D: services list and service pages (P1-A7, Phase 1 Task 3a; Pao 2026-12-15 / 12-22) ----------
  // Pages: services/index.html (all 11 services) and three service pages (general-dentistry, braces, flexible-dentures).
  // At 320 / 360 / 390 (mobile) and 768 / 1024 / 1440 / 1920:
  //   no-overflow: nothing past the screen (elements outside scroll/clip boxes, fixed bar excluded), scrollWidth ≤ clientWidth;
  //   targets: every visible link and button in the header, main and the action bar ≥ 44 × 44 (0.5px, MASTER §6.2);
  //   headings: exactly one h1, it is the first heading in main, no heading level skipped (MASTER §15.2.2 / WCAG 1.3.1);
  //   contrast: every text node in main ≥ 4.5:1 on its painted background (≥ 3:1 at ≥ 24px or ≥ 18.66px bold).
  // services list: 11 circles, 2 per row below 768 and 4 per row from 768 (4 + 4 + 3), last row centred, the list wraps
  //   (no sideways scroller: overflow-x visible), full Thai names, each link goes to services/<id>/index.html.
  // service page: h1 = the full Thai name; LINE button prefilled "สนใจนัดหมาย: <name>"; "หรือโทร 091 824 2256" tel link;
  //   the §8.2 disclaimer is the last text in main.
  // Text-only 200 % (320 / 360 / 390 / 768 / 1440): no-overflow + every text node inside its own box and the screen.
  // Forced colours and print (360, 1440): h1 and main shown, no overflow; forced: targets still ≥ 44; print: the LINE
  //   button text and the phone number print.
  // Sweep: all 11 service pages at 320 / 360 / 768 / 1440, no-overflow only.
  const P9D = { list: 'services/index.html', pages: ['general-dentistry', 'braces', 'flexible-dentures'] };
  // the page uses the full name (the short label "ทันตกรรมทั่วไป" is for the home circle only)
  const NAMES_9D = { 'general-dentistry': 'ทันตกรรมทั่วไป (ขูดหินปูน อุดฟัน ถอนฟัน)', braces: 'จัดฟัน', 'flexible-dentures': 'ฟันยาง' };   // = content/services.json names (th)
  const ready9d = async (p) => { await p.evaluate(() => document.fonts.ready); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); };
  const m9d = (p) => p.evaluate(() => {
    const cw = document.documentElement.clientWidth, R = (e) => e.getBoundingClientRect();
    const shown = (e) => { const b = R(e), s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const inClip = (el) => { for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) { if (['auto', 'scroll', 'hidden', 'clip'].includes(getComputedStyle(n).overflowX)) return true; } return false; };
    const fixedUp = (el) => { for (let n = el; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).position === 'fixed') return true; return false; };
    // 1px, as the home no-overflow method (measure): a full-width box beside a classic scrollbar measures cw + 0.5
    const over = [...document.body.querySelectorAll('*')].filter((e) => { const b = R(e); return b.width > 0 && (b.right > cw + 1 || b.left < -1) && !inClip(e) && !e.closest('.skip-link, .visually-hidden') && !fixedUp(e); })
      .map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${Math.round(R(e).left)}–${Math.round(R(e).right)}`);
    // a closed mobile menu's links measure 0 × 0 (display none), so shown() leaves them out
    const targets = [...document.querySelectorAll('.site-header a, .site-header button, main a, main button, .action-bar a')]
      .filter((e) => shown(e)).map((e) => ({ t: (e.getAttribute('aria-label') || e.textContent).replace(/\s+/g, ' ').trim().slice(0, 20), w: R(e).width, h: R(e).height }))
      .filter((x) => x.w < 43.5 || x.h < 43.5).map((x) => `"${x.t}" ${x.w.toFixed(1)}×${x.h.toFixed(1)}`);
    const hs = [...document.querySelectorAll('main h1, main h2, main h3, main h4, main h5, main h6')].map((h) => +h.tagName[1]);
    const skips = hs.filter((l, i) => i > 0 && l > hs[i - 1] + 1).length;
    const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
    const lum = (c) => { const v = rgb(c).slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const bgOf = (e) => { for (let n = e; n; n = n.parentElement) { const v = rgb(getComputedStyle(n).backgroundColor); if (v.length === 3 || (v.length === 4 && v[3] > 0.99)) return getComputedStyle(n).backgroundColor; if (v.length === 4 && v[3] > 0) return null; } return 'rgb(255, 255, 255)'; };
    const ratio = (f, b) => { const [x, y] = [lum(f), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
    const lowC = [], walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
    let textNodes = 0;
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (!t.textContent.trim()) continue;
      const el = t.parentElement; if (!shown(el)) continue;
      textNodes++;
      const s = getComputedStyle(el), bg = bgOf(el), fs = parseFloat(s.fontSize), bold = +s.fontWeight >= 700;
      if (!bg) { lowC.push(`"${t.textContent.trim().slice(0, 14)}" on a translucent fill`); continue; }
      const need = fs >= 24 || (bold && fs >= 18.66) ? 3 : 4.5, r = ratio(s.color, bg);
      if (r < need) lowC.push(`"${t.textContent.trim().slice(0, 14)}" ${r.toFixed(2)}:1 < ${need}`);
    }
    const outBox = [];
    for (const el of document.querySelectorAll('main *')) {
      if (!shown(el) || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const rg = document.createRange(); rg.selectNodeContents(el); const g = rg.getBoundingClientRect(), b = R(el);
      if (g.right > b.right + 1 || g.left < b.left - 1 || g.right > cw + 0.5) outBox.push(`${el.tagName.toLowerCase()}.${el.className} "${el.textContent.trim().slice(0, 12)}"`);
    }
    const h1 = document.querySelector('main h1');
    return { over, sw: [document.documentElement.scrollWidth, cw], targets, h1s: document.querySelectorAll('h1').length, h1First: hs[0] === 1, skips, h1: h1 ? h1.textContent.trim() : null, h1Shown: !!h1 && shown(h1), mainShown: shown(document.querySelector('main')), lowC, textNodes, outBox };
  });
  const urls9d = [[P9D.list, 'list'], ...P9D.pages.map((id) => [`services/${id}/index.html`, id])];
  for (const [url, name] of urls9d) {
    for (const [w, mobile] of [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false], [1920, false]]) {
      const label = `${w}${mobile ? ' mobile' : ''} 9D ${name}`;
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE + url); await ready9d(p);
      const m = await m9d(p);
      check(m.over.length === 0 && m.sw[0] <= m.sw[1], `${label} no-overflow: scroll ${m.sw[0]}/${m.sw[1]}; past the screen: ${m.over.slice(0, 4).join(', ') || 'nothing'}`);
      check(m.targets.length === 0, `${label} targets: links and buttons under 44 × 44: ${m.targets.slice(0, 4).join(', ') || 'none'}`);
      check(m.h1s === 1 && m.h1First && m.skips === 0, `${label} headings: ${m.h1s} h1, first heading in main is h1 ${m.h1First}, ${m.skips} level skips`);
      check(m.textNodes > 0 && m.lowC.length === 0, `${label} contrast: ${m.textNodes} text nodes in main; below the limit: ${m.lowC.slice(0, 4).join(', ') || 'none'}`);
      if (name === 'list') {
        const g = await p.evaluate(() => {
          const ul = document.querySelector('main .service-list-grid'), lis = [...ul.children];
          const rows = []; for (const li of lis) { const t = Math.round(li.getBoundingClientRect().top); const r = rows.find((x) => Math.abs(x.t - t) <= 2); if (r) r.n.push(li); else rows.push({ t, n: [li] }); }
          const u = ul.getBoundingClientRect(), last = rows[rows.length - 1].n, l = last[0].getBoundingClientRect(), r = last[last.length - 1].getBoundingClientRect();
          return { count: lis.length, perRow: rows.map((x) => x.n.length), ox: getComputedStyle(ul).overflowX, centred: Math.abs((l.left - u.left) - (u.right - r.right)) <= 1.5,
            names: lis.map((li) => li.querySelector('.service-item__name').textContent.trim()), hrefs: lis.map((li) => li.querySelector('a').getAttribute('href')) };
        });
        const want = w < 768 ? [2, 2, 2, 2, 2, 1] : [4, 4, 3];
        check(g.count === 11 && JSON.stringify(g.perRow) === JSON.stringify(want) && g.ox === 'visible' && g.centred, `${label} grid: ${g.count} circles, rows ${g.perRow.join('+')} (want ${want.join('+')}), overflow-x ${g.ox}, last row centred ${g.centred}`);
        check(g.names.includes('ทันตกรรมสำหรับเด็ก') && g.hrefs.every((h) => /^[a-z-]+\/index\.html$/.test(h)), `${label} names-links: full names (${g.names.slice(0, 2).join(', ')}…), links ${g.hrefs[0]}…`);
      } else {
        const s = await p.evaluate(() => {
          const line = document.querySelector('main .service-cta .btn-primary'), tel = document.querySelector('main .service-cta__call a');
          const texts = [...document.querySelectorAll('main p, main h1, main a')].filter((e) => e.textContent.trim());
          return { line: line && decodeURIComponent(line.getAttribute('href').split('?')[1] || ''), call: tel && tel.parentElement.textContent.replace(/\s+/g, ' ').trim(), tel: tel && tel.getAttribute('href'), lastIsDisclaimer: texts[texts.length - 1].matches('.service-disclaimer') };
        });
        check(m.h1 === NAMES_9D[name] && s.line === `สนใจนัดหมาย: ${NAMES_9D[name]}` && s.call === 'หรือโทร 091 824 2256' && s.tel === 'tel:+66918242256' && s.lastIsDisclaimer, `${label} page: h1 "${m.h1}", LINE text "${s.line}", "${s.call}" → ${s.tel}, disclaimer last ${s.lastIsDisclaimer}`);
      }
      await ctx.close();
    }
    for (const [w, mobile] of [[320, true], [360, true], [390, true], [768, false], [1440, false]]) {
      const label = `${w}${mobile ? ' mobile' : ''} text 200% 9D ${name}`;
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE + url);
      await p.addStyleTag({ content: 'html{font-size:200% !important}' }); await ready9d(p);
      const m = await m9d(p);
      check(m.over.length === 0 && m.sw[0] <= m.sw[1] && m.outBox.length === 0, `${label}: scroll ${m.sw[0]}/${m.sw[1]}; past the screen: ${m.over.slice(0, 3).join(', ') || 'nothing'}; text past its box: ${m.outBox.slice(0, 3).join(', ') || 'none'}`);
      await ctx.close();
    }
    for (const mode of ['forced', 'print']) {
      for (const [w, mobile] of [[360, true], [1440, false]]) {
        const label = `${w}${mobile ? ' mobile' : ''} 9D ${name} ${mode}`;
        const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.emulateMedia(mode === 'forced' ? { forcedColors: 'active' } : { media: 'print' }); await p.goto(BASE + url); await ready9d(p);
        const m = await m9d(p);
        let extra = true, note = '';
        if (mode === 'print' && name !== 'list') {
          const pr = await p.evaluate(() => { const l = document.querySelector('main .service-cta .btn-primary'), t = document.querySelector('main .service-cta__call'); const on = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0; return { line: on(l), call: on(t) && t.textContent.includes('091 824 2256') }; });
          extra = pr.line && pr.call; note = `, LINE button ${pr.line}, phone ${pr.call}`;
        }
        if (mode === 'forced') { extra = m.targets.length === 0; note = `, targets under 44: ${m.targets.slice(0, 3).join(', ') || 'none'}`; }
        check(m.h1Shown && m.mainShown && m.over.length === 0 && extra, `${label}: h1 shown ${m.h1Shown}, main shown ${m.mainShown}, past the screen ${m.over.slice(0, 3).join(', ') || 'nothing'}${note}`);
        await ctx.close();
      }
    }
  }
  {
    const ctx0 = await hCtx(1440, false); const p0 = await ctx0.newPage(); await p0.goto(BASE + P9D.list);
    const all = await p0.evaluate(() => [...document.querySelectorAll('main .service-list-grid a')].map((a) => a.getAttribute('href')));
    await ctx0.close();
    for (const [w, mobile] of [[320, true], [360, true], [768, false], [1440, false]]) {
      const bad = [];
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage();
      for (const h of all) { await p.goto(BASE + 'services/' + h); await ready9d(p); const m = await m9d(p); if (m.over.length || m.sw[0] > m.sw[1]) bad.push(`${h.split('/')[0]} (${m.sw.join('/')}, ${m.over[0] || ''})`); }
      await ctx.close();
      check(all.length === 11 && bad.length === 0, `${w}${mobile ? ' mobile' : ''} 9D sweep: ${all.length} service pages, overflow on: ${bad.join('; ') || 'none'}`);
    }
    // P1-A8 (Task 3b): text-only 200 % on all 11 pages, now that each has its own copy (same limits as the 200 % row above)
    for (const [w, mobile] of [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false]]) {
      const bad = [];
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage();
      for (const h of all) { await p.goto(BASE + 'services/' + h); await p.addStyleTag({ content: 'html{font-size:200% !important}' }); await ready9d(p); const m = await m9d(p); if (m.over.length || m.sw[0] > m.sw[1] || m.outBox.length) bad.push(`${h.split('/')[0]} (${m.sw.join('/')}, ${m.over[0] || m.outBox[0] || ''})`); }
      await ctx.close();
      check(all.length === 11 && bad.length === 0, `${w}${mobile ? ' mobile' : ''} text 200% 9D sweep: ${all.length} service pages, overflow or text past its box on: ${bad.join('; ') || 'none'}`);
    }
  }

  // ---------- Task 9E: full service pages (P1-A8, Phase 1 Task 3b; brief 2026-12-23) ----------
  // braces, general-dentistry, flexible-dentures at 320 / 360 / 390 (mobile), 768 / 1024 / 1440 / 1920 (overflow, targets,
  // headings, contrast, text 200 %, forced colours and print of these pages: 9D). Rows per page and width:
  //   order: h2s in the brief's order, each section below the one before, the disclaimer under all of them;
  //   header: badge once; subtitle under the h1 at the page's left edge, not beside the badge; the LINE button and phone
  //     under it; the visual's place shown from 768 (right of the text, no overlap), hidden below; braces (P2-A1): its model, always;
  //   h1-words: no h1 line starts or ends inside a word (checked: "ขูดหินปูน" stays on one line);
  //   rows: from 1024 heading left and text right on one left edge (1px), heading and text on the same first line
  //     (baseline ±2px); below 1024 the text under its heading;
  //   steps: numbers 1…n, each on the first line of its text (centres ±2px), circles in one column, text clear of them;
  //   type: text in main ≥ 15px, body text ≥ 17px, no text line over 68ch; no last line of one short word (< 3em) in "feel";
  //   cost: the neutral line, no digit.
  // First view (MASTER §1.2.5): at 360 × 640 mobile the h1, subtitle and the whole LINE button are above the action bar, on all 11 pages.
  const H2_9E = ['เหมาะกับใคร', 'ขั้นตอน', 'รู้สึกอย่างไร', 'การดูแลหลังทำ', 'ค่าใช้จ่ายและเวลา'];
  const ready9e = async (p) => { await p.evaluate(() => document.fonts.ready); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); };
  for (const id of ['braces', 'general-dentistry', 'flexible-dentures']) {
    for (const [w, mobile] of [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false], [1920, false]]) {
      const label = `${w}${mobile ? ' mobile' : ''} 9E ${id}`;
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(`${BASE}services/${id}/index.html`); await ready9e(p);
      const m = await p.evaluate(() => {
        const $ = (s) => document.querySelector(`main ${s}`), $$ = (s) => [...document.querySelectorAll(`main ${s}`)];
        const R = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
        const lineRects = (e) => { const rg = document.createRange(); rg.selectNodeContents(e); const out = []; for (const q of rg.getClientRects()) { if (!q.width) continue; const s = out.find((o) => Math.abs((o.t + o.b) / 2 - (q.top + q.bottom) / 2) < 6); if (s) { s.l = Math.min(s.l, q.left); s.r = Math.max(s.r, q.right); } else out.push({ l: q.left, r: q.right, t: q.top, b: q.bottom }); } return out; };
        const baseline = (e) => { const s = document.createElement('span'); s.style.cssText = 'display:inline-block;width:0;height:0'; e.prepend(s); const y = s.getBoundingClientRect().bottom; s.remove(); return y; };
        const wordLines = (e, word) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); for (let t = w.nextNode(); t; t = w.nextNode()) { const i = t.data.indexOf(word); if (i < 0) continue; const rg = document.createRange(); rg.setStart(t, i); rg.setEnd(t, i + word.length); return new Set([...rg.getClientRects()].filter((q) => q.width).map((q) => Math.round(q.top))).size; } return 0; };
        const rows = $$('.info-row').map((s) => { const h = s.querySelector('h2'), c = s.children[1], first = c.matches('p') ? c : c.querySelector('summary > span') /* P1-A16: the questions row */ || c.querySelector('.care-steps__text') || c.querySelector('li, p');
          return { h: h.textContent.trim(), s: R(s), hb: R(h), cb: R(c), dy: baseline(first) - baseline(h.querySelector('span') || h) }; });
        const steps = $$('.care-steps > li').map((li) => { const n = li.querySelector('.step__num'), t = li.querySelector('.care-steps__text'), nb = R(n), l = lineRects(t)[0]; return { n: n.textContent.trim(), x: nb.l, dy: (l.t + l.b) / 2 - (nb.t + nb.b) / 2, gap: l.l - nb.r }; });
        const vis = $('.service-head__visual') || $('.braces') /* P2-A1 */, vs = getComputedStyle(vis).display !== 'none';
        const small = [], wide = [];
        for (const e of $$('p, li, h1, h2, span')) {
          if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
          const fs = parseFloat(getComputedStyle(e).fontSize), body = e.closest('.service-info, .page-header__sub, .service-disclaimer');
          if (fs < 15 || (body && fs < 17)) small.push(`${e.textContent.trim().slice(0, 12)} ${fs}`);
          const probe = document.createElement('span'); probe.style.cssText = 'position:absolute;visibility:hidden;width:68ch'; e.append(probe); const max = probe.getBoundingClientRect().width; probe.remove();
          if (body && lineRects(e).some((l) => l.r - l.l > max + 1)) wide.push(e.textContent.trim().slice(0, 12));
        }
        const feel = $('.info-row--feel p'), fl = lineRects(feel), last = fl[fl.length - 1];
        return { rows, steps, small, wide, badges: $$('.sample-badge').length, badge: R($('.sample-badge')), h1: R($('h1')), h1Word: $('h1').textContent.includes('ขูดหินปูน') ? wordLines($('h1'), 'ขูดหินปูน') : 1, sub: { ...R($('.page-header__sub')), l: lineRects($('.page-header__sub'))[0].l }, cta: R($('.service-cta .btn')), call: R($('.service-cta__call')), text: R($('.service-head__text')), vis: vs ? R(vis) : null,
          disc: R($('.service-disclaimer')), cost: $$('.info-row:not(.info-row--faq)').at(-1).children[1].textContent.replace(/\s+/g, ' ').trim(), feelLines: fl.length, feelLast: (last.r - last.l) / parseFloat(getComputedStyle(feel).fontSize) };
      });
      const below = m.rows.every((r, i) => i === 0 || r.s.t >= m.rows[i - 1].s.b - 0.5) && m.disc.t >= m.rows.at(-1).s.b + 32 - 0.5;
      // P1-A16 (Task 8b): the questions row comes last on a page whose service has questions (flexible-dentures has none)
      const want9e = id === 'flexible-dentures' ? H2_9E : [...H2_9E, 'คำถามที่พบบ่อย'];
      check(JSON.stringify(m.rows.map((r) => r.h)) === JSON.stringify(want9e) && below, `${label} order: ${m.rows.map((r) => r.h).join(' > ')}; one under the other, disclaimer ≥ 32px under the last: ${below}`);
      const headOk = m.badges === 1 && Math.abs(m.sub.l - m.h1.l) <= 1 && m.sub.t >= m.h1.b - 0.5 && (m.badge.b <= m.sub.t + 1) && m.cta.t >= m.sub.b && m.call.t >= m.cta.b;
      // P2-A1: the braces model shows at every width: under the phone line below 1024, right of the text from there
      const visOk = id === 'braces' ? !!m.vis && m.vis.r <= w + 1 && (w < 1024 ? m.vis.t >= m.call.b : m.vis.l >= m.text.r - 0.5)
        : w < 768 ? m.vis === null : !!m.vis && m.vis.l >= m.text.r - 0.5 && m.vis.r <= w;
      check(headOk && visOk, `${label} header: ${m.badges} badge; subtitle x ${m.sub.l.toFixed(1)} (h1 ${m.h1.l.toFixed(1)}), badge bottom ${m.badge.b.toFixed(1)} ≤ subtitle top ${m.sub.t.toFixed(1)}; LINE then phone under it; visual ${m.vis ? `${m.vis.l.toFixed(0)}–${m.vis.r.toFixed(0)}, text to ${m.text.r.toFixed(0)}` : 'hidden'}`);
      check(m.h1Word === 1, `${label} h1-words: "ขูดหินปูน" on ${m.h1Word} line(s)`);
      const x0 = m.rows[0].cb.l, rowOk = m.rows.every((r) => w >= 1024 ? r.cb.l >= r.hb.r && Math.abs(r.cb.l - x0) <= 1 && Math.abs(r.dy) <= 2 : r.cb.t >= r.hb.b - 0.5);
      check(rowOk, `${label} rows: ${w >= 1024 ? 'text x / baseline offset' : 'text under heading'} ${m.rows.map((r) => w >= 1024 ? `${r.cb.l.toFixed(1)}/${r.dy.toFixed(1)}` : (r.cb.t - r.hb.b).toFixed(1)).join(', ')}`);
      check(m.steps.length >= 3 && m.steps.every((s, i) => s.n === String(i + 1) && Math.abs(s.x - m.steps[0].x) <= 0.5 && Math.abs(s.dy) <= 2 && s.gap >= 8), `${label} steps: ${m.steps.map((s) => `${s.n} (dy ${s.dy.toFixed(1)}, gap ${s.gap.toFixed(0)})`).join(', ')}`);
      check(m.small.length === 0 && m.wide.length === 0 && (m.feelLines === 1 || m.feelLast >= 3), `${label} type: too small ${m.small.join(', ') || 'none'}; over 68ch ${m.wide.join(', ') || 'none'}; "feel" ${m.feelLines} line(s), last ${m.feelLast.toFixed(1)}em`);
      check(m.cost === 'สอบถามค่าใช้จ่ายและเวลาได้ทาง LINE หรือโทร' && !/[0-9๐-๙]/.test(m.cost), `${label} cost: "${m.cost}"`);
      await ctx.close();
    }
  }
  {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }); const p = await ctx.newPage();
    await p.goto(`${BASE}services/index.html`);
    const all = await p.evaluate(() => [...document.querySelectorAll('main .service-list-grid a')].map((a) => a.getAttribute('href')));
    const bad = []; let low = 0;
    for (const h of all) {
      await p.goto(`${BASE}services/${h}`); await ready9e(p);
      const f = await p.evaluate(() => { const b = (s) => document.querySelector(s).getBoundingClientRect(); return { h1: b('main h1').top, cta: b('main .service-cta .btn').bottom, bar: b('.action-bar').top }; });
      low = Math.max(low, f.cta); if (!(f.h1 >= 0 && f.cta <= f.bar)) bad.push(`${h.split('/')[0]} (button to ${f.cta.toFixed(0)}, bar ${f.bar.toFixed(0)})`);
    }
    await ctx.close();
    {   // P2-A1: the braces model. Which hosts the page talks to, what it asks for before and after it has loaded, and the hands: finger, keys.
      const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' }), q = await c.newPage(), asked = [];
      let loaded = false; q.on('load', () => { loaded = true; }); q.on('request', (r) => asked.push([new URL(r.url(), 'http://x').host, r.url().split('/').at(-1), loaded]));
      await q.goto(`${BASE}services/braces/index.html`); await q.waitForSelector('.braces.is-live', { timeout: 20000 });
      const hosts = [...new Set(asked.map((a) => a[0]).filter(Boolean))], heavy = asked.filter((a) => /^(three\.min|teeth)/.test(a[1]));
      check(hosts.length === 1 && heavy.length === 4 && heavy.every((a) => a[2]), `9E braces model: hosts ${hosts.join(', ')}; ${heavy.length} model scripts, all asked for after the page had loaded: ${heavy.every((a) => a[2])}`);
      const cdp = await c.newCDPSession(q), box = await q.locator('.braces__view').boundingBox(), x = box.x + box.width / 2, y = box.y + 60;
      const swipe = async (dx, dy) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 1; i <= 10; i += 1) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 10, y: y + dy * i / 10 }] }); await q.waitForTimeout(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await q.waitForTimeout(1500); };
      const now = () => q.evaluate(() => { const r = document.querySelector('.braces').braces.now; return { yaw: r.yaw, t: r.t, y: scrollY }; });
      const a = await now(); await swipe(-110, 5); const b = await now(); await swipe(5, -120); const d = await now();
      check(Math.abs(b.yaw - a.yaw) > 30 && b.y === a.y && d.y > b.y + 60 && Math.abs(d.yaw - b.yaw) < 5, `9E braces model by finger: sideways turns ${(b.yaw - a.yaw).toFixed(0)}° and scrolls ${b.y - a.y}px; up scrolls ${d.y - b.y}px and turns ${(d.yaw - b.yaw).toFixed(0)}°`);
      await q.focus('.braces__view'); await q.keyboard.press('ArrowRight'); await q.waitForTimeout(1500); const e = await now(); await q.focus('#braces-range'); await q.keyboard.press('End'); await q.waitForTimeout(1800); const f = await now(); await c.close();
      check(Math.abs(e.yaw - d.yaw) > 10 && f.t > 0.99, `9E braces model by keyboard: arrow turns ${(e.yaw - d.yaw).toFixed(0)}°, End on the slider sets the teeth to ${f.t.toFixed(2)}`);
      const nc = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false }), n = await nc.newPage(); await n.goto(`${BASE}services/braces/index.html`);
      const still = [await n.locator('.braces__still:visible').count(), await n.locator('.braces__note:visible').count(), await n.locator('.braces button:visible, .braces input:visible').count()]; await nc.close();
      check(still.join() === '1,1,0', `9E braces model without JavaScript: picture ${still[0]}, note ${still[1]}, dead controls ${still[2]}`);
    }
    check(all.length === 11 && bad.length === 0, `360x640 mobile 9E first view: ${all.length} pages, lowest LINE button edge ${low.toFixed(0)}px; under the action bar on: ${bad.join('; ') || 'none'}`);
  }

  // ---------- Task 9F: dentists page (P1-A9, Phase 1 Task 4a; the stage since P2-A2, 2026-12-28) ----------
  // Needs a build with content-private/ (real data). PRIVACY: rows print counts and card numbers, never a text of the page.
  // A. The plain list (class is-plain: what shows without JavaScript or when the stage did not start). At 320 / 360 / 390
  //   (mobile), 768 / 1024 / 1440 / 1920: no-overflow, targets, headings, contrast (the 9D measures), and
  //   grid: 7 cards, one per row below 768, two at 768–1023 (P1-A11), 4 + 3 from 1024, the last row centred; every portrait the same size, 3:4 (P1-A10,
  //     MASTER v1.24; was 4:5) and uncropped;
  //   cards: photo loaded, alt = the visible name; name on ≤ 2 lines broken only at its space; licence label and number each whole, on one line (two at 320 and 768); text
  //     beside the photo below 1024, under it from 1024 (P1-A11; was 768); body text ≥ 17px; no text over the tilted frame;
  //   page: one badge; only the h1 and the badge above the cards; LINE button (general prefill) and phone after them;
  //   footer: "ทันตแพทย์" is the last footer link and current; the header has no dentists link.
  //   Text-only 200 % (320 / 360 / 390 / 768 / 1024 / 1440): no-overflow, every text inside its box, no word broken inside
  //   a name. Forced colours and print (360, 1440): h1 and all portraits shown, no overflow, no tilt.
  // B. The stage, at 320 … 1920 and upright tablets, with reduced motion, every dentist in turn: every strip inside the stage,
  //   buttons and portraits (≥ 44px) in one place for all, the stage inside the window; also with 200 % text.
  // C. The stage's behaviour: change under 1 s, quick clicks end at the last one, arrow keys, swipe, a vertical swipe or the
  //   wheel only scrolls, drawing stops off screen, reduced motion changes at once, script missing or JavaScript off → list.
  {
    const f9 = async (w, mobile, prep) => {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage();
      if (prep && prep.media) await p.emulateMedia(prep.media);
      await p.goto(`${BASE}dentists/index.html`);
      await p.evaluate(() => document.querySelector('.dentists').classList.add('is-plain'));
      if (prep && prep.css) await p.addStyleTag({ content: prep.css });
      await ready9d(p);
      await p.evaluate(async () => { for (const i of document.querySelectorAll('.dentist-card img')) { i.loading = 'eager'; await i.decode().catch(() => {}); } });
      const base = await m9d(p);
      const m = await p.evaluate(() => {
        const R = (e) => e.getBoundingClientRect(), $$ = (s, r = document) => [...r.querySelectorAll(s)];
        // the lines of an element: rects of its text nodes only (a range over elements also returns their boxes), 6px apart
        const tops = (n) => { const out = [], tw = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); for (let t = tw.nextNode(); t; t = tw.nextNode()) { if (!t.data.trim()) continue; const g = document.createRange(); g.selectNodeContents(t); for (const q of g.getClientRects()) if (q.width > 0 && !out.some((y) => Math.abs(y - q.top) < 6)) out.push(q.top); } return out; };
        const ul = document.querySelector('main .dentist-list'), cards = $$('.dentist-card', ul), rows = [];
        for (const c of cards) { const t = R(c).top, r = rows.find((x) => Math.abs(x.t - t) <= 2); if (r) r.n.push(c); else rows.push({ t, n: [c] }); }
        const u = R(ul), last = rows[rows.length - 1].n, footer = $$('.site-footer__nav a');
        return {
          rows: rows.map((r) => r.n.length), centred: Math.abs((R(last[0]).left - u.left) - (u.right - R(last[last.length - 1]).right)) <= 1.5,
          cards: cards.map((c) => { const i = c.querySelector('img'), h = c.querySelector('h2'), ph = c.querySelector('.dentist-card__photo'), tx = c.querySelector('.dentist-card__text'), lic = c.querySelector('.dentist-card__licence'), a = R(ph), b = R(tx);
            return { loaded: !!i && i.complete && i.naturalWidth > 0, alt: !!i && i.alt !== '' && i.alt === h.textContent.trim(), w: i ? i.offsetWidth : 0, h: i ? i.offsetHeight : 0, fw: ph.offsetWidth, tilt: getComputedStyle(ph).transform,
              nameLines: tops(h).length, unitLines: Math.max(...$$('.nowrap', h).map((n) => tops(n).length)), licLines: tops(lic).length, licParts: $$('.nowrap', lic).map((n) => tops(n).length).join(), beside: b.left >= a.right - 0.5, under: b.top >= a.bottom - 0.5, minBody: Math.min(...$$('p', c).map((e) => parseFloat(getComputedStyle(e).fontSize))), qual: $$('p', c).length === 2 }; }),
          badges: $$('main .sample-badge').length, header: document.querySelector('main .page-header').textContent.replace(/\s+/g, ' ').trim(),
          cta: (() => { const l = document.querySelector('main .service-cta .btn-primary'), t = document.querySelector('main .service-cta__call'); return { after: R(l).top >= u.bottom && R(t).top >= R(l).bottom - 0.5, line: decodeURIComponent(l.getAttribute('href').split('?')[1] || ''), call: t.textContent.replace(/\s+/g, ' ').trim() }; })(),
          foot: footer.length && footer[footer.length - 1].textContent.trim() === 'ทันตแพทย์' && footer[footer.length - 1].getAttribute('aria-current') === 'page', head: $$('.site-header a').filter((a) => /dentists/.test(a.getAttribute('href'))).length,
        };
      });
      await ctx.close();
      return { base, m };
    };
    const nums = (cards, bad) => cards.map((c, i) => (bad(c) ? i + 1 : 0)).filter(Boolean).join(', ') || 'none';
    for (const [w, mobile] of [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false], [1920, false]]) {
      // P1-A11 (Task 5, Pao's brief A): 768–1023 has two per row (2 + 2 + 2 + 1) with the portrait beside the text; 4 + 3 from 1024.
      const label = `${w}${mobile ? ' mobile' : ''} 9F dentists`, wide = w >= 1024;
      // P1-A10 (Task 4b): "เลขที่ใบอนุญาต ท.xxxxx" is about 175px wide at 17px; the text column is 136px at 320 and, two cards per
      // row (P1-A11), 181px at 768 with a desktop scrollbar (188px on a tablet: one line), so there (only) it may take 2 lines,
      // broken between label and number (accepted in Pao's Task 5 brief).
      const licMax = w === 320 || w === 768 ? 2 : 1;
      const { base, m } = await f9(w, mobile);
      check(base.over.length === 0 && base.sw[0] <= base.sw[1], `${label} no-overflow: scroll ${base.sw.join('/')}, ${base.over.length} elements past the screen`);
      check(base.targets.length === 0, `${label} targets: ${base.targets.length} links or buttons under 44 × 44`);
      check(base.h1s === 1 && base.h1First && base.skips === 0, `${label} headings: ${base.h1s} h1, first in main ${base.h1First}, ${base.skips} level skips`);
      check(base.textNodes > 0 && base.lowC.length === 0, `${label} contrast: ${base.textNodes} text nodes in main, ${base.lowC.length} below the limit`);
      const want = wide ? [4, 3] : w >= 768 ? [2, 2, 2, 1] : [1, 1, 1, 1, 1, 1, 1], c0 = m.cards[0];
      const same = m.cards.every((c) => c.w === c0.w && c.h === c0.h && c.fw === c0.fw) && Math.abs(c0.w / c0.h - 0.75) <= 0.01;
      check(JSON.stringify(m.rows) === JSON.stringify(want) && m.centred && same, `${label} grid: rows ${m.rows.join('+')} (want ${want.join('+')}), last row centred ${m.centred}, portraits all ${c0.w}×${c0.h}: ${same}`);
      const bad = (c) => !(c.loaded && c.alt && c.qual && c.nameLines <= 2 && c.unitLines === 1 && c.licParts === '1,1' && c.licLines <= licMax && c.minBody >= 17 && (wide ? c.under : c.beside));
      check(m.cards.length === 7 && !m.cards.some(bad), `${label} cards: photo, alt, name ≤ 2 lines, licence label and number whole on ≤ ${licMax} line(s), text ${wide ? 'under' : 'beside'} the photo; wrong on card(s): ${nums(m.cards, bad)}`);
      check(m.badges === 1 && m.header === 'ทันตแพทย์ของเรา ตัวอย่าง' && m.cta.after && m.cta.line === 'สวัสดีค่ะ/ครับ ต้องการนัดหมาย' && m.cta.call === 'หรือโทร 091 824 2256', `${label} page: ${m.badges} badge, no lead text ${m.header === 'ทันตแพทย์ของเรา ตัวอย่าง'}, LINE then phone after the cards ${m.cta.after}`);
      check(m.foot && m.head === 0, `${label} footer: "ทันตแพทย์" last and current ${m.foot}; dentists links in the header: ${m.head}`);
    }
    for (const [w, mobile] of [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false]]) {
      const { base, m } = await f9(w, mobile, { css: 'html{font-size:200% !important}' });
      const bad = (c) => c.unitLines !== 1 || c.licParts !== '1,1';
      check(base.over.length === 0 && base.sw[0] <= base.sw[1] && base.outBox.length === 0 && !m.cards.some(bad), `${w}${mobile ? ' mobile' : ''} text 200% 9F dentists: scroll ${base.sw.join('/')}, ${base.over.length} past the screen, ${base.outBox.length} texts past their box, name part or licence broken on card(s): ${nums(m.cards, bad)}; rows ${m.rows.join('+')}`);
    }
    for (const [mode, media] of [['forced', { forcedColors: 'active' }], ['print', { media: 'print' }]]) {
      for (const [w, mobile] of [[360, true], [1440, false]]) {
        const { base, m } = await f9(w, mobile, { media });
        const bad = (c) => !(c.loaded && c.w > 0 && c.tilt === 'none');
        check(base.h1Shown && base.over.length === 0 && m.cards.length === 7 && !m.cards.some(bad) && (mode === 'print' || base.targets.length === 0), `${w}${mobile ? ' mobile' : ''} 9F dentists ${mode}: h1 shown ${base.h1Shown}, ${base.over.length} past the screen, portrait missing or tilted on card(s): ${nums(m.cards, bad)}`);
      }
    }

    // B. the stage
    const URL9F = `${BASE}dentists/index.html`;
    const stage9f = async (w, h, { mobile = false, big = false } = {}) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', isMobile: mobile, hasTouch: mobile });
      const p = await ctx.newPage();
      if (big) await p.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%'; }));
      await p.goto(URL9F); await p.waitForSelector('.dentists.is-ready'); await ready9d(p);
      const m = await p.evaluate(async () => {
        const R = (e) => e.getBoundingClientRect(), $$ = (q) => [...document.querySelectorAll(q)], S = R(document.querySelector('.dentist-stage')), cw = document.documentElement.clientWidth, places = new Set(), out = [];
        let top = 1e9, low = 1e9;                  // P2-A2b: clear room above the highest paper and under the small portraits
        const btns = $$('.stage-pick button'), bar = document.querySelector('.action-bar'), label = R(document.querySelector('.page-header__title'));
        for (let i = 0; i < btns.length; i++) {
          btns[i].click(); await new Promise((r) => requestAnimationFrame(r));
          places.add([R(document.querySelector('.stage-pick')), R(document.querySelector('.stage-steps'))].map((q) => [q.left, q.top].map(Math.round).join()).join(' '));
          const strips = $$('.stage-bar'), row = Math.min(...btns.map((b) => R(b).top));
          const ok = strips.length >= 3 && strips.every((b) => R(b).left >= -1 && R(b).right <= cw - 4 && R(b).top >= S.top && R(b).bottom <= row + 2) && btns.filter((b) => b.getAttribute('aria-pressed') === 'true').length === 1 && btns[i].getAttribute('aria-pressed') === 'true'
            && !!document.querySelector('.stage-move image, .stage-fig__nobody') && strips.every((b) => parseFloat(getComputedStyle(b).fontSize) >= 17) && document.querySelector('.stage-name').textContent.replace(/\s/g, '') === $$('.dentist-card__name')[i].textContent.replace(/\s/g, '');
          if (!ok) out.push(i + 1);
          top = Math.min(top, ...$$('.stage-bar, .stage-bar__title').map((b) => R(b).top - S.top)); low = Math.min(low, ...btns.map((b) => S.bottom - R(b).bottom));
        }
        const small = $$('.stage-pick button, .stage-steps button').filter((b) => b.offsetWidth < 44 || b.offsetHeight < 44).length, gone = $$('.stage-pick button, .stage-steps button').filter((b) => R(b).left < -1 || R(b).right > cw + 1).length;
        return { top: Math.round(top), low: Math.round(low), sun: Math.round(R(document.querySelector('.stage-sun')).top - S.top), n: btns.length, out, places: places.size, small, gone, sw: document.documentElement.scrollWidth <= cw, h: Math.round(S.bottom), window: innerHeight - (bar && getComputedStyle(bar).display !== 'none' ? R(bar).height : 0), list: getComputedStyle(document.querySelector('.dentist-list')).display, h1: label.left >= -2 && label.right <= cw, hs: $$('main h1').length };
      });
      await ctx.close();
      return m;
    };
    for (const [w, h, mobile] of [[320, 640, true], [360, 780, true], [390, 844, true], [768, 1024, true], [820, 1180, true], [1024, 1366, true], [1024, 768], [1280, 720], [1440, 900], [1920, 1080]]) {
      const m = await stage9f(w, h, { mobile });
      check(m.n === 7 && !m.out.length && m.places === 1 && !m.small && !m.gone && m.sw && m.list === 'none' && m.h1 && m.hs === 1, `${w}×${h} 9F stage: ${m.n} dentists; strips off the stage or wrong on: ${m.out.join(', ') || 'none'}; places of buttons and portraits: ${m.places}; under 44px ${m.small}, off screen ${m.gone}; no overflow ${m.sw}`);
      if (h >= 720 && w >= 360) check(m.h <= m.window + 1.5, `${w}×${h} 9F stage fits the window: ends at ${m.h} of ${Math.round(m.window)}`);
    }
    // P2-A2b (Pao): in a low, wide window nothing touches the header or the lower edge
    for (const [w, h] of [[1024, 640], [1280, 640], [1536, 730], [1900, 820], [1920, 1080]]) {
      const m = await stage9f(w, h);
      check(m.n === 7 && !m.out.length && m.top >= 32 && m.low >= 32 && m.sun >= 8, `${w}×${h} 9F stage clear room: ${m.top}px over the title tag, ${m.low}px under the portraits (want ≥ 32), ${m.sun}px over the sun's rays (want ≥ 8); wrong on: ${m.out.join(', ') || 'none'}`);
    }
    for (const [w, h, mobile] of [[320, 640, true], [390, 844, true], [820, 1180, true], [1440, 900]]) {
      const m = await stage9f(w, h, { mobile, big: true });
      check(m.n === 7 && !m.out.length && m.places === 1 && !m.gone && m.sw, `${w}×${h} text 200% 9F stage: strips off the stage or wrong on: ${m.out.join(', ') || 'none'}; portraits or buttons off screen ${m.gone}; no overflow ${m.sw}`);
    }
    // C. behaviour
    {
      const at = (p) => p.evaluate(() => [...document.querySelectorAll('.stage-pick button')].findIndex((b) => b.getAttribute('aria-pressed') === 'true') + 1);
      const nameAt = (p) => p.evaluate(() => { const t = document.querySelector('.stage-name').textContent.replace(/\s/g, ''); return [...document.querySelectorAll('.dentist-card__name')].findIndex((h) => h.textContent.replace(/\s/g, '') === t) + 1; });
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage();
      await p.addInitScript(() => { const q = window.requestAnimationFrame.bind(window); window.__f = 0; window.requestAnimationFrame = (k) => { window.__f += 1; return q(k); }; });
      await p.goto(URL9F); await p.waitForSelector('.dentists.is-ready'); await p.waitForTimeout(900);
      // "over" = the strips stand still and the wave's canvas is empty again (transparent in its middle)
      const ms = await p.evaluate(() => new Promise((done) => { const t = performance.now(), c = document.querySelector('.stage-wave'), g = c.getContext('2d'); let up = false; document.querySelector('[data-step="1"]').click();
        const look = () => { const a = [0.1, 0.5, 0.9].some((x) => [0.1, 0.5, 0.9].some((y) => g.getImageData(c.width * x, c.height * y, 1, 1).data[3] > 0)); up = up || a; if (up && !a && !document.querySelector('.stage-info').getAnimations({ subtree: true }).some((k) => k.playState === 'running')) done(Math.round(performance.now() - t)); else if (performance.now() - t > 3000) done(-1); else setTimeout(look, 16); }; look(); }));
      check(ms > 0 && ms < 1100 && (await nameAt(p)) === 2, `9F stage change: over after ${ms} ms, the next dentist shows`);
      for (let k = 0; k < 3; k++) { await p.click('[data-step="1"]'); await p.waitForTimeout(90); }
      await p.waitForTimeout(1000);
      const quick = [await at(p), await nameAt(p)];
      await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(900); const left = await nameAt(p);
      await p.focus('.stage-pick button:nth-child(7)'); await p.keyboard.press('Enter'); await p.waitForTimeout(900); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(900);
      const round = [await nameAt(p), await p.evaluate(() => [...document.querySelectorAll('.stage-pick button')].indexOf(document.activeElement) + 1)];
      check(quick.join() === '5,5' && left === 4 && round.join() === '1,1', `9F stage input: three quick clicks end at ${quick[1]} (want 5), arrow left ${left} (want 4), from the 7th arrow right to ${round[0]} with the focus on ${round[1]}`);
      await p.mouse.move(400, 500); const before = await at(p); await p.mouse.wheel(0, 300); await p.waitForTimeout(400);
      const wheel = [await p.evaluate(() => scrollY > 100), (await at(p)) === before];
      await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(500);
      const still = await p.evaluate(async () => { const a = window.__f; await new Promise((r) => setTimeout(r, 500)); return window.__f - a; }), off = await p.evaluate(() => document.querySelector('.dentist-stage').getBoundingClientRect().bottom <= 0);
      check(wheel[0] && wheel[1] && (!off || still === 0), `9F stage wheel only scrolls ${wheel.join('/')}; drawn frames in 0.5 s once off screen: ${off ? still : 'not off screen at this size'}`);
      await ctx.close();
      const tctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), t = await tctx.newPage(); await t.goto(URL9F); await t.waitForSelector('.dentists.is-ready'); await t.waitForTimeout(700);
      const cdp = await tctx.newCDPSession(t), swipe = async (x0, y0, x1, y1) => { const pt = (x, y) => [{ x, y }]; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x0, y0) }); for (let k = 1; k <= 8; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x0 + (x1 - x0) * k / 8, y0 + (y1 - y0) * k / 8) }); await t.waitForTimeout(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await t.waitForTimeout(950); };
      await swipe(300, 250, 80, 262); const s1 = await nameAt(t); await swipe(80, 250, 300, 240); await swipe(80, 250, 300, 240); const s2 = await nameAt(t); await swipe(200, 600, 205, 200);
      const v = [await nameAt(t), await t.evaluate(() => Math.round(scrollY))];
      check(s1 === 2 && s2 === 7 && v[0] === 7 && v[1] > 100, `9F stage swipe: left → ${s1} (want 2), twice right → ${s2} (want 7); up only scrolls: dentist ${v[0]}, page at ${v[1]}`);
      await tctx.close();
      const rctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }), r = await rctx.newPage(); await r.goto(URL9F); await r.waitForSelector('.dentists.is-ready'); await r.click('[data-step="1"]');
      const calm = [await nameAt(r), await r.evaluate(() => document.getAnimations().length)]; check(calm.join() === '2,0', `9F stage reduced motion: the next dentist at once (${calm[0]}), running animations ${calm[1]}`);
      await rctx.close();
      // 2026-12-29: animations really run. A browser drops @keyframes that stand inside a style rule and says nothing: the name stays, nothing moves.
      const actx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' }), a = await actx.newPage();
      for (const path of ['', 'services/', 'services/braces/', 'about/', 'dentists/']) {
        await a.goto(`${BASE}${path}index.html`); await a.waitForTimeout(600);
        const names = await a.evaluate(() => {
          const known = new Set(), walk = (rules) => { for (const r of rules) { if (r instanceof CSSKeyframesRule) known.add(r.name); else if (r.cssRules) walk(r.cssRules); } };
          for (const s of document.styleSheets) walk(s.cssRules);
          const used = new Set([...document.querySelectorAll('*')].flatMap((e) => getComputedStyle(e).animationName.split(', ')).filter((x) => x !== 'none'));
          return { used: [...used], lost: [...used].filter((x) => !known.has(x)) };
        });
        check(!names.lost.length, `9F animations of /${path}: ${names.used.join(', ') || 'none in use'}; without keyframes in the browser: ${names.lost.join(', ') || 'none'}`);
      }
      await a.waitForSelector('.dentists.is-ready');
      const place = () => a.evaluate(() => ['.stage-sun__rays', '.stage-star'].map((q) => getComputedStyle(document.querySelector(q)).transform));
      const p1 = await place(); await a.waitForTimeout(700); const p2 = await place(); await actx.close();
      const angle = (m) => { const v = m.match(/-?[\d.e-]+/g); return v ? Math.atan2(v[1], v[0]) * 180 / Math.PI : NaN; }, turned = (angle(p2[0]) - angle(p1[0]) + 360) % 360;
      check(turned > 5 && turned < 40 && p1[1] !== p2[1], `9F stage moves: the sun turned ${turned.toFixed(1)}° in 0.7 s (24 s a round, about 10.5), stars twinkle ${p1[1] !== p2[1]}`);
      const bctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), b = await bctx.newPage(); await b.route('**/js/dentists.js', (q) => q.abort()); await b.goto(URL9F); await b.waitForTimeout(4600);
      const fallback = await b.evaluate(() => [getComputedStyle(document.querySelector('.dentist-list')).display !== 'none', getComputedStyle(document.querySelector('.dentist-stage')).display === 'none']); await bctx.close();
      const nctx = await browser.newContext({ viewport: { width: 390, height: 844 }, javaScriptEnabled: false }), n = await nctx.newPage(); await n.goto(URL9F);
      const nojs = [await n.locator('.dentist-card__name:visible').count(), await n.locator('.dentist-stage:visible').count()]; await nctx.close();
      check(fallback.every(Boolean) && nojs.join() === '7,0', `9F list instead of the stage: script missing ${fallback.join('/')}; JavaScript off: ${nojs[0]} names shown, stage ${nojs[1]}`);
    }
  }

  // ---------- Task 9G: about page (P1-A10, Phase 1 Task 4b; brief 2026-12-23) ----------
  // Needs a build with content-private/ (the dentists section links to /dentists/). At 320 / 360 / 390 (mobile), 768 / 1024 /
  // 1440 / 1920: no-overflow, targets, headings, contrast (the 9D measures), and
  //   order: h2s as in the brief, one badge, "เกี่ยวกับเรา" current in both menus, LINE button and phone last;
  //   photo (P2-A3: small, the kids corner is the picture of the section): loaded, 3:4, 160–232px wide; below 768 under the corner, from 768
  //     beside the text, from 1024 under it; kids corner: picture loaded, button there and clear of it (the hint is a 15px label, not body text);
  //     P2-A3b: 3:4 is the picture itself (the print has a broader lower edge); toy blocks: tower and castle inside the section, clear of the words,
  //     the photo and the button (their standing places; the moving ones: p2-a3b-moves.playwright.js), title in three lines from one left edge;
  //   steps: 4 circles; one column below 1024, 4 across from 1024; the dotted path is drawn, clear of every step text;
  //     body text ≥ 17px;
  //   place: address and hours side by side from 768, stacked below; no Thai compound of keep_together split.
  // Text-only 200 % (320 / 360 / 390 / 768 / 1024 / 1440): no-overflow, every text inside its box, path clear of the text.
  // Forced colours and print (360, 1440): h1 and photo shown, no overflow, no path.
  {
    const f9g = async (w, mobile, prep) => {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage();
      if (prep && prep.media) await p.emulateMedia(prep.media);
      await p.goto(`${BASE}about/index.html`);
      if (prep && prep.css) await p.addStyleTag({ content: prep.css });
      await p.addStyleTag({ content: '.toys .toy, .toys .toy-floor { transform: none !important; visibility: visible !important; opacity: 1 !important }' });   // the blocks where they stand, not in the air
      await ready9d(p);
      await p.evaluate(async () => { for (const i of document.querySelectorAll('main img')) { if (!i.offsetParent) continue; i.loading = 'eager'; await i.decode().catch(() => {}); } await new Promise((r) => setTimeout(r, 200)); });
      const base = await m9d(p);
      const m = await p.evaluate(() => {
        const R = (e) => e.getBoundingClientRect(), $ = (s) => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
        const img = $('.about-kids__photo img'), still = $('.kids__still'), kv = R($('.kids__view')), go = $('.kids__go'), gr = R(go), ph = R($('.about-kids__photo')), tx = R($('.about-kids__text')), steps = $$('.about-step'), svg = $('.steps__path'), line = $('.steps__path-line');
        const pathShown = getComputedStyle(svg).display !== 'none' && (line.getAttribute('d') || '').length > 0;
        // the path's own points (3px dots) against every line of step text
        let hits = 0;
        if (pathShown) {
          const o = R(svg), len = line.getTotalLength(), boxes = $$('.about-step h3, .about-step p').flatMap((e) => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()]; });
          for (let i = 0; i <= 200; i++) { const q = line.getPointAtLength((len * i) / 200), x = o.left + q.x, y = o.top + q.y; if (boxes.some((b) => x > b.left - 2 && x < b.right + 2 && y > b.top - 2 && y < b.bottom + 2)) hits++; }
        }
        const rows = $$('.about-place .contact-row').map(R), cta = R($('main .service-cta .btn-primary')), call = R($('main .service-cta__call'));
        const cur = (s) => $$(`${s} a[aria-current="page"]`).map((a) => a.textContent.trim()).join();
        return {
          h2: $$('main h2').map((h) => h.textContent.trim()), badges: $$('main .sample-badge').length, head: cur('.site-header nav'), foot: cur('.site-footer nav'),
          photo: { loaded: img.complete && img.naturalWidth > 0, ratio: img.offsetWidth / img.offsetHeight, w: $('.about-kids__photo').offsetWidth,   // the frame is tilted: its own size, not the box round it
            beside: ph.left >= tx.right - 0.5, under: ph.top >= tx.bottom - 0.5, last: ph.top >= Math.max(kv.bottom, gr.bottom) - 0.5 },
          kids: { loaded: still.complete && still.naturalWidth > 0, w: Math.round(kv.width), under: kv.top >= tx.bottom - 0.5, beside: kv.left >= tx.right - 0.5, clear: go.offsetParent === null || gr.top >= kv.bottom - 0.5, live: $('.kids').classList.contains('is-live'), go: go.offsetParent !== null },
          toys: (() => {
            const lines = (e) => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()]; }, words = [...$$('.about-corner h2'), $('.about-kids__text p')].flatMap(lines).concat([ph, go.offsetParent ? gr : ph]), sec = R($('.about-corner'));
            // the front of a block stands 0.09 of its size inside its picture
            const boxes = $$('.toys .toy').filter((e) => e.offsetParent && getComputedStyle(e).visibility === 'visible').map((e) => { const r = R(e.firstElementChild), d = r.width * 0.07; return { n: e.dataset.toy, l: r.left + d, r: r.right - d, t: r.top + d, b: r.bottom - d }; });
            return { n: boxes.length, on: boxes.filter((q) => words.some((x) => q.l < x.right && q.r > x.left && q.t < x.bottom && q.b > x.top)).map((q) => q.n), out: boxes.filter((q) => q.t < sec.top - 1 || q.b > sec.bottom + 1).map((q) => q.n), title: $$('.kids-title__lead, .kids-title__big > span').map((e) => { const [q] = lines(e); return [Math.round(q.left), Math.round(q.top)]; }) };
          })(),
          steps: steps.length, tops: new Set(steps.map((e) => Math.round(R(e).top))).size, pathShown, hits,
          minBody: Math.min(...$$('main p, main address, main td').filter((e) => !e.closest('.sample-badge, .kids__hint')).map((e) => parseFloat(getComputedStyle(e).fontSize))),
          place: { beside: Math.abs(rows[0].top - rows[1].top) < 1, stacked: rows[1].top >= rows[0].bottom },
          last: cta.top >= rows[1].bottom && call.top >= cta.bottom - 0.5,
          split: $$('main .nobreak').filter((e) => e.getClientRects().length > 1).map((e) => e.textContent),
        };
      });
      await ctx.close();
      return { base, m };
    };
    // P2-A3b: the pages of this group do not depend on each other: four side by side, the lines in the same order as before
    const W9G = [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false], [1920, false]], MEDIA9G = [['forced', { forcedColors: 'active' }], ['print', { media: 'print' }]], got9g = new Map();
    const todo9g = [...W9G.map(([w, mobile]) => [`${w}`, w, mobile]), ...W9G.filter(([w]) => w < 1920).map(([w, mobile]) => [`${w} 200`, w, mobile, { css: 'html{font-size:200% !important}' }]),
      ...MEDIA9G.flatMap(([mode, media]) => [[360, true], [1440, false]].map(([w, mobile]) => [`${w} ${mode}`, w, mobile, { media }]))];
    await Promise.all(Array.from({ length: 4 }, async () => { for (let t = todo9g.shift(); t; t = todo9g.shift()) got9g.set(t[0], await f9g(t[1], t[2], t[3])); }));
    const H2_9G = ['ระหว่างรอ มีมุมให้เด็กเล่น', 'มาครั้งแรก ทำอะไรบ้าง', 'ทันตแพทย์ 7 ท่าน', 'เวลาเปิดและที่ตั้ง'];
    for (const [w, mobile] of W9G) {
      const label = `${w}${mobile ? ' mobile' : ''} 9G about`, wide = w >= 768;
      const { base, m } = got9g.get(`${w}`);
      check(base.over.length === 0 && base.sw[0] <= base.sw[1], `${label} no-overflow: scroll ${base.sw.join('/')}, past the screen: ${base.over.slice(0, 4).join('; ') || 'none'}`);
      check(base.targets.length === 0, `${label} targets: under 44 × 44: ${base.targets.join(', ') || 'none'}`);
      check(base.h1s === 1 && base.h1First && base.skips === 0, `${label} headings: ${base.h1s} h1, first in main ${base.h1First}, ${base.skips} level skips`);
      check(base.textNodes > 0 && base.lowC.length === 0, `${label} contrast: ${base.textNodes} text nodes in main, below the limit: ${base.lowC.join('; ') || 'none'}`);
      check(JSON.stringify(m.h2) === JSON.stringify(H2_9G) && m.badges === 1 && m.head === 'เกี่ยวกับเรา' && m.foot === 'เกี่ยวกับเรา' && m.last, `${label} order: ${m.h2.join(' > ')}; ${m.badges} badge; current "${m.head}" / "${m.foot}"; LINE then phone last ${m.last}`);
      check(m.photo.loaded && Math.abs(m.photo.ratio - 0.75) <= 0.01 && m.photo.w >= 160 && m.photo.w <= 232 && (w >= 1024 ? m.photo.under : wide ? m.photo.beside : m.photo.last), `${label} photo: loaded ${m.photo.loaded}, ${m.photo.w}px wide, ratio ${m.photo.ratio.toFixed(3)}, ${w >= 1024 ? `under the text ${m.photo.under}` : wide ? `beside the text ${m.photo.beside}` : `after the corner ${m.photo.last}`}`);
      check(m.kids.loaded && m.kids.clear && m.kids.go && m.kids.w >= (w >= 1024 ? w * 0.45 > 740 ? 700 : w * 0.45 : Math.min(w, 760) * 0.9) && (w >= 1024 ? m.kids.beside : m.kids.under), `${label} kids corner: picture loaded ${m.kids.loaded}, ${m.kids.w}px wide, ${w >= 1024 ? `beside the text ${m.kids.beside}` : `under the text ${m.kids.under}`}, button clear of it ${m.kids.clear}, button shown ${m.kids.go}, live ${m.kids.live}`);
      check(m.toys.n === (wide ? 17 : 14) && !m.toys.on.length && !m.toys.out.length && m.toys.title.length === 3 && m.toys.title.every((q, i, a) => Math.abs(q[0] - a[0][0]) <= 1 && (!i || q[1] > a[i - 1][1])), `${label} toy blocks: ${m.toys.n} stand, on words, photo or button: ${m.toys.on.join(', ') || 'none'}, outside the section: ${m.toys.out.join(', ') || 'none'}; title lines at ${m.toys.title.map((q) => q.join('/')).join(', ')}`);
      check(m.steps === 4 && m.tops === (w >= 1024 ? 1 : 4) && m.pathShown && m.hits === 0 && m.minBody >= 17, `${label} steps: ${m.steps} in ${m.tops} row(s), path drawn ${m.pathShown}, path points on text ${m.hits}, smallest body text ${m.minBody}px`);
      check((wide ? m.place.beside : m.place.stacked) && m.split.length === 0, `${label} place: address and hours ${wide ? `side by side ${m.place.beside}` : `stacked ${m.place.stacked}`}; words split over two lines: ${m.split.join(', ') || 'none'}`);
    }
    for (const [w, mobile] of W9G.filter(([w]) => w < 1920)) {
      const { base, m } = got9g.get(`${w} 200`);
      base.outBox = base.outBox.filter((t) => !t.startsWith('caption.visually-hidden'));   // a 1px box on purpose, never seen
      check(base.over.length === 0 && base.sw[0] <= base.sw[1] && base.outBox.length === 0 && m.hits === 0, `${w}${mobile ? ' mobile' : ''} text 200% 9G about: scroll ${base.sw.join('/')}, past the screen: ${base.over.slice(0, 4).join('; ') || 'none'}; text past its box: ${base.outBox.slice(0, 4).join('; ') || 'none'}; path points on text ${m.hits}`);
    }
    for (const [mode] of MEDIA9G) {
      for (const [w, mobile] of [[360, true], [1440, false]]) {
        const { base, m } = got9g.get(`${w} ${mode}`);
        check(base.h1Shown && base.over.length === 0 && m.photo.loaded && m.photo.w > 0 && !m.pathShown && (mode === 'print' || base.targets.length === 0), `${w}${mobile ? ' mobile' : ''} 9G about ${mode}: h1 shown ${base.h1Shown}, ${base.over.length} past the screen, photo ${m.photo.w}px, path hidden ${!m.pathShown}`);
      }
    }
  }

  // ---------- Task 9H: promotions page, home section with 0 / 1 / 4, expiry (P1-A11, Phase 1 Task 5; brief 2026-12-23) ----------
  // Needs dist/ (site data) and the fixture sites of promo-fixtures.mjs in for-claude/scratch/ (promo-0, -1, -1b, -4).
  // /promotions/ with site data, 4 and 0 promotions at 320 / 360 / 390 (mobile), 768 / 1024 / 1440 / 1920: no-overflow, targets,
  //   headings, contrast (the 9D measures); blocks: photo loaded, 16:9, above the text below 1024 and left of it from 1024; the LINE
  //   button after the terms; body text ≥ 15px; the empty state shown only with 0.
  // Home section at the same widths: 0 = no section and the hero wave in the colour of the next band; 1 = one card as wide as the
  //   container, no carousel, photo ≥ half the card beside the text from 768, above it below; 4 = the carousel. Nothing past the screen.
  // Text-only 200 %, forced colours and print: no overflow, every text inside its box.
  // Expiry in the browser (main.js), fixture ends 28–31 Dec 2099, the browser clock set around Bangkok midnight.
  {
    const FX = 'for-claude/scratch/', ALL9H = [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false], [1920, false]];
    const f9h = async (url, w, mobile, prep = {}) => {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage();
      if (prep.media) await p.emulateMedia(prep.media);
      if (prep.now) await p.clock.setFixedTime(new Date(prep.now));
      await p.goto(`${BASE}${url}`);
      if (prep.css) await p.addStyleTag({ content: prep.css });
      if (prep.bare) await p.evaluate(() => document.querySelectorAll('.promo-card__img').forEach((e) => e.remove()));
      await ready9d(p);
      await p.evaluate(async () => { for (const i of document.querySelectorAll('.photo img')) { i.loading = 'eager'; await i.decode().catch(() => {}); } });
      const base = await m9d(p);
      const m = await p.evaluate(() => {
        const R = (e) => e.getBoundingClientRect(), $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
        const shown = (e) => !!e && getComputedStyle(e).display !== 'none' && R(e).height > 0;
        const sec = $('#promotions'), cont = sec && R($('.container', sec)), hero = $('.hero');
        const pic = (im, bd) => { if (!im) return null; const a = R(im), b = R(bd), i = $('img', im); return { loaded: i.complete && i.naturalWidth > 0, ratio: a.width / a.height, beside: b.left >= a.right - 0.5, under: b.top >= a.bottom - 0.5, w: a.width }; };
        return {
          blocks: $$('.promo-block').map((b) => ({ id: b.id, share: $('.promo-block__img', b) ? R($('.promo-block__img', b)).width / R(b).width : 0, badge: !!$('.photo__badge', b), pic: pic($('.promo-block__img', b), $('.promo-block__body', b)), order: R($('.btn-primary', b)).top >= R($('.promo-facts', b)).bottom, text: $('.promo-facts', b).textContent.replace(/\s+/g, ' '), minFs: Math.min(...$$('dt, dd, dd *', b).map((e) => parseFloat(getComputedStyle(e).fontSize))) })),
          empty: shown($('[data-promo-empty]')),
          home: !!hero,
          sec: sec && { carousel: !!$('[data-carousel]', sec), solo: !!$('.promo-solo', sec), arrows: $$('.carousel__controls button', sec).filter((b) => !b.hidden).length, contW: cont.width,
            over: $$('*', sec).filter((e) => !e.closest('.carousel__track, .visually-hidden') && R(e).width > 0 && (R(e).right > document.documentElement.clientWidth + 1 || R(e).left < -1)).map((e) => `${e.tagName} ${e.getAttribute('class')}`),
            cards: $$('.promo-card', sec).map((c) => ({ title: $('.promo-card__title', c).textContent, featured: c.classList.contains('promo-card--featured'), ribbons: $$('.promo-ribbon', c).length, name: c.getAttribute('aria-labelledby').split(' ').map((id) => document.getElementById(id)?.textContent.trim() ?? `#${id} missing`).join(' '), links: $$('a', c).map((a) => a.textContent.trim()).join(), w: R(c).width, h: R(c).height, text: $$('.promo-badge, .promo-card__title, .promo-card__price-block, a', c).map((e) => e.textContent.replace(/\s+/g, ' ').trim()).join(' '), band: R($('.promo-card__price-block', c)).left >= R($('.promo-card__title', c)).right && R($('a', c)).left >= R($('.promo-card__price-block', c)).right, pic: pic($('.promo-card__img', c), $('.promo-card__body', c)),
              cut: $$('p, h3, a', c).filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').length, out: R($('.promo-card__body', c)).right > R(c).right + 0.5 })) },
          wave: hero && getComputedStyle(hero, '::after').backgroundColor, next: hero && getComputedStyle(hero.nextElementSibling).backgroundColor, body: getComputedStyle(document.body).backgroundColor,
        };
      });
      await ctx.close();
      return { base, m };
    };
    const picOk = (c, side) => c.loaded && (side ? c.beside : c.under);
    // the page
    for (const [url, name, n] of [['promotions/index.html', 'site data', 1], [`${FX}promo-4/promotions/index.html`, 'four', 4], [`${FX}promo-0/promotions/index.html`, 'none', 0]]) {
      for (const [w, mobile] of ALL9H) {
        const label = `${w}${mobile ? ' mobile' : ''} 9H page ${name}`, { base, m } = await f9h(url, w, mobile);
        check(base.over.length === 0 && base.sw[0] <= base.sw[1] && base.outBox.length === 0, `${label} no-overflow: scroll ${base.sw.join('/')}, past the screen: ${base.over.slice(0, 4).join('; ') || 'none'}; text past its box: ${base.outBox.slice(0, 3).join('; ') || 'none'}`);
        check(base.targets.length === 0, `${label} targets: under 44 × 44: ${base.targets.join(', ') || 'none'}`);
        check(base.h1s === 1 && base.h1First && base.skips === 0 && base.h1 === 'โปรโมชัน', `${label} headings: ${base.h1s} h1 "${base.h1}", first in main ${base.h1First}, ${base.skips} level skips`);
        check(base.textNodes > 0 && base.lowC.length === 0, `${label} contrast: ${base.textNodes} text nodes in main, below the limit: ${base.lowC.join('; ') || 'none'}`);
        // P2-A2: the site data has its (AI) picture again, with the badge; from 1024px it fills the free side: ≥ 52 % of the block
        if (name === 'site data') check(m.blocks.length === 1 && !m.empty && picOk(m.blocks[0].pic, w >= 1024) && Math.abs(m.blocks[0].pic.ratio - 16 / 9) < 0.02 && m.blocks[0].share >= (w >= 1024 ? 0.52 : 0.99) && m.blocks[0].badge && m.blocks[0].order && m.blocks[0].minFs >= 15 && /X,XXX บาท ตัวอย่าง/.test(m.blocks[0].text), `${label} blocks: ${m.blocks.length}, picture ${w >= 1024 ? 'beside' : 'above'} its text, ${(m.blocks[0].share * 100).toFixed(0)} % of the width, badge ${m.blocks[0].badge}, LINE after the terms, text ≥ 15px, "X,XXX บาท ตัวอย่าง" in "${m.blocks[0].text.slice(0, 60)}"`);
        else check(m.blocks.length === n && m.empty === (n === 0) && m.blocks.every((b) => picOk(b.pic, w >= 1024) && Math.abs(b.pic.ratio - 16 / 9) < 0.02 && b.order && b.minFs >= 15), `${label} blocks: ${m.blocks.length} (want ${n}), empty state ${m.empty}, photo ${w >= 1024 ? 'beside' : 'above'} its text at 16:9, LINE after the terms, text ≥ 15px: ${m.blocks.every((b) => picOk(b.pic, w >= 1024) && b.order && b.minFs >= 15)}`);
      }
    }
    // the home section
    for (const [url, name, n] of [['index.html', 'site data', 1], ['index.html', 'no picture', 1], [`${FX}promo-1/index.html`, 'one', 1], [`${FX}promo-4/index.html`, 'four', 4], [`${FX}promo-0/index.html`, 'none', 0]]) {
      for (const [w, mobile] of ALL9H) {
        const label = `${w}${mobile ? ' mobile' : ''} 9H home ${name}`, { base, m } = await f9h(url, w, mobile, { bare: name === 'no picture' }), s = m.sec;   // P2-A2: the card without a picture = the site data with it taken out
        check(base.over.length === 0 && base.sw[0] <= base.sw[1], `${label} no-overflow: scroll ${base.sw.join('/')}, past the screen: ${base.over.slice(0, 4).join('; ') || 'none'}`);
        const next = m.next === 'rgba(0, 0, 0, 0)' ? m.body : m.next;
        check(m.wave === next, `${label} hero wave: ${m.wave} = the next band ${next}`);
        if (n === 0) { check(!s, `${label}: no promotions section`); continue; }
        check(!!s && s.cards.length === n && s.cards.filter((c) => c.featured).length === 1 && s.cards[0].featured && s.cards.every((c) => (name === 'no picture' ? c.pic === null : c.pic.loaded) && c.cut === 0 && !c.out), `${label} cards: ${s?.cards.length} (want ${n}), first one featured, ${name === 'no picture' ? 'no photo' : 'photos loaded'}, no text cut`);
        // P1-A12 (Task 6, Pao 2026-12-23): "โปรเด่น" only with 2 or more promotions; one link per card, the button "ดูเงื่อนไข"
        const c0 = s.cards[0], wantName = n > 1 ? `โปรเด่น ${c0.title}` : c0.title;
        check(c0.ribbons === (n > 1 ? 1 : 0) && c0.name === wantName && s.cards.every((c) => c.links === 'ดูเงื่อนไข'), `${label} ribbon and link: ${c0.ribbons} ribbon(s) on card 1 (want ${n > 1 ? 1 : 0}), its name "${c0.name}", links per card ${s.cards.map((c) => c.links).join(' / ')}`);
        // P1-A14 (Task 7b): without a photo the one card is a low band from 768px: title | price | button in one row, ≤ 160px;
        // below that the parts stand under each other, ≤ 260px. (With a photo: as before, next branch.)
        if (name === 'no picture') {
          const c = s.cards[0];
          check(!s.carousel && s.solo && Math.abs(c.w - s.contW) <= 1 && c.h <= (w >= 768 ? 160 : 260) && c.band === (w >= 768) && c.text === 'โปรโมชัน ฟอกสีฟันรับปีใหม่ X,XXX บาท ตัวอย่าง ดูเงื่อนไข', `${label} band: card ${c.w.toFixed(0)} × ${c.h.toFixed(0)}px of ${s.contW.toFixed(0)}, one row ${c.band} (want ${w >= 768}), text "${c.text}"`);
        } else if (n === 1) {
          const c = s.cards[0], share = c.pic.w / c.w;
          check(!s.carousel && s.solo && Math.abs(c.w - s.contW) <= 1 && picOk(c.pic, w >= 768) && (w < 768 || (share >= 0.5 && share <= 0.6)), `${label} solo: carousel ${s.carousel}, card ${c.w.toFixed(0)}px of ${s.contW.toFixed(0)}, photo ${(share * 100).toFixed(0)} % ${w >= 768 ? 'beside' : 'above'} the text`);
        } else check(s.carousel && !s.solo, `${label} carousel: ${s.carousel}`);
      }
    }
    // text-only 200 %, forced colours, print
    for (const [url, name] of [['promotions/index.html', 'page'], [`${FX}promo-4/promotions/index.html`, 'page four'], [`${FX}promo-0/promotions/index.html`, 'page none'], ['index.html', 'home'], [`${FX}promo-1/index.html`, 'home one']]) {
      for (const [w, mobile] of [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false]]) {
        const { base, m } = await f9h(url, w, mobile, { css: 'html{font-size:200% !important}' });
        const cut = (m.sec?.cards ?? []).filter((c) => c.cut || c.out).length, out = m.home ? [] : base.outBox;
        // the home row looks at the promotions section only: decoration stickers of other sections pass the edge at 200 % (clipped, in the build before Task 5 too)
        if (m.home) base.over = m.sec.over;
        check(base.over.length === 0 && base.sw[0] <= base.sw[1] && out.length === 0 && cut === 0, `${w}${mobile ? ' mobile' : ''} text 200% 9H ${name}: scroll ${base.sw.join('/')}, past the screen: ${base.over.slice(0, 4).join('; ') || 'none'}; text past its box: ${out.slice(0, 4).join('; ') || 'none'}; cards with cut text ${cut}`);
      }
      for (const [mode, media] of [['forced', { forcedColors: 'active' }], ['print', { media: 'print' }]]) {
        for (const [w, mobile] of [[360, true], [1440, false]]) {
          const { base, m } = await f9h(url, w, mobile, { media });
          check(base.h1Shown && base.over.length === 0 && (m.home ? m.sec.cards.every((c) => c.pic.loaded && !c.cut) : m.blocks.every((b) => b.pic.loaded && b.pic.w > 0)), `${w}${mobile ? ' mobile' : ''} 9H ${name} ${mode}: h1 shown ${base.h1Shown}, ${base.over.length} past the screen, photos shown`);
        }
      }
    }
    // expiry in the browser
    const TITLES = ['รากฟันเทียม', 'โปรแกรมฟันเด็ก', 'จัดฟัน', 'ฟอกสีฟัน'], IDS9H = ['fx-implant', 'fx-kids', 'fx-braces', 'fx-whitening'];
    for (const [now, what, left] of [['2099-12-28T16:59:59Z', 'last day of the first, 23:59 Bangkok', 4], ['2099-12-28T17:00:00Z', 'the day after, 00:00 Bangkok', 3], ['2099-12-30T17:00:00Z', 'three ended', 1], ['2099-12-31T17:00:00Z', 'all ended', 0]]) {
      for (const [w, mobile] of [[360, true], [1440, false]]) {
        const label = `${w}${mobile ? ' mobile' : ''} 9H expiry, ${what}`;
        const pg = await f9h(`${FX}promo-4/promotions/index.html`, w, mobile, { now });
        check(pg.m.blocks.map((b) => b.id).join() === IDS9H.slice(4 - left).join() && pg.m.empty === (left === 0) && pg.base.over.length === 0, `${label}, page: ${pg.m.blocks.map((b) => b.id).join(', ') || 'no promotion'} (want ${left}); empty state ${pg.m.empty}`);
        const { base, m } = await f9h(`${FX}promo-4/index.html`, w, mobile, { now }), s = m.sec;
        const next = m.next === 'rgba(0, 0, 0, 0)' ? m.body : m.next;
        const cards = (s?.cards ?? []).map((c) => c.title).join();
        const shape = left === 0 ? !s : !!s && s.cards[0].featured && s.cards.filter((c) => c.featured).length === 1 && s.carousel === (left > 1) && s.solo === (left === 1) && (left > 1 || (s.arrows === 0 && Math.abs(s.cards[0].w - s.contW) <= 1));
        check(cards === TITLES.slice(4 - left).join() && shape && m.wave === next && base.over.length === 0, `${label}, home: ${cards || 'no section'} (want ${left}); carousel ${s?.carousel}, solo ${s?.solo}, first featured ${s?.cards[0]?.featured}, wave = next band ${m.wave === next}`);
      }
    }
    // P1-A12: the featured one outlives the other: the solo card has no ribbon and no hidden "โปรเด่น" either
    for (const [now, left] of [['2099-12-29T16:59:59Z', 2], ['2099-12-29T17:00:00Z', 1]]) {
      const { m } = await f9h(`${FX}promo-2/index.html`, 1440, false, { now }), c = m.sec.cards[0];
      check(m.sec.cards.length === left && c.ribbons === left - 1 && c.name === (left > 1 ? 'โปรเด่น รากฟันเทียม' : 'รากฟันเทียม') && m.sec.solo === (left === 1), `9H expiry, featured one with ${left - 1} other left: ${c.ribbons} ribbon(s), card name "${c.name}", solo ${m.sec.solo}`);
    }
    {
      const one = await f9h(`${FX}promo-1b/index.html`, 1440, false, { now: '2099-12-31T17:00:00Z' });
      check(!one.m.sec, `9H expiry, the only one ended, home: section gone ${!one.m.sec}`);
      const open = await f9h('promotions/index.html', 1440, false, { now: '2099-12-31T17:00:00Z' });
      check(open.m.blocks.length === 1 && !open.m.empty, `9H expiry, no end date yet (preview): ${open.m.blocks.length} block stays`);
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false }); const p = await ctx.newPage();
      await p.goto(`${BASE}${FX}promo-4/promotions/index.html`);
      const n = await p.locator('.promo-block').count(), dates = await p.getByText('ถึง 29 ธันวาคม 2642').isVisible(), empty = await p.locator('[data-promo-empty]').isVisible();
      await ctx.close();
      check(n === 4 && dates && !empty, `9H without JavaScript: ${n} promotions, end date visible ${dates}, empty state ${empty}`);
    }
  }

  // ---------- Task 9I: reviews on /reviews/ and in the home section (P1-A12, Phase 1 Task 6) ----------
  // Needs dist/ (site data) and the fixture sites of review-fixtures.mjs in for-claude/scratch/ (reviews-0, -1, -2, -6, -fit).
  // /reviews/ with site data, 1, 2 and 6 reviews at 320 / 360 / 390 (mobile), 768 / 1024 / 1440 / 1920: no-overflow, targets,
  //   headings, contrast (the 9D measures); every text whole (no clamp); the cards at their natural height, never stretched to
  //   one another; no card broken over two columns; two columns from 768; the note above the first card; Google link, LINE,
  //   phone in this order below the last card; a review link lands on its card below the sticky header.
  // Home section at the same widths, 0 / 1 / 2 / 6: none = no section, and the scallop in the colour of the next band;
  //   1–2 = the plain row, 3 slots = the carousel. A text that is cut has its "อ่านต่อ"; a text without one shows whole.
  // Text-only 200 %, forced colours and print: no overflow, every text inside its box.
  {
    const FX = 'for-claude/scratch/', ALL9I = [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false], [1920, false]];
    const f9i = async (url, w, mobile, prep = {}) => {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage();
      if (prep.media) await p.emulateMedia(prep.media);
      await p.goto(`${BASE}${url}`);
      if (prep.css) await p.addStyleTag({ content: prep.css });
      await ready9d(p);
      const base = await m9d(p);
      const m = await p.evaluate(() => {
        const R = (e) => e.getBoundingClientRect(), $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
        const cw = document.documentElement.clientWidth, root = $('#reviews') ?? $('.review-list')?.closest('main');
        const card = (c) => {
          const q = $('.review-card__quote p', c), foot = $('.review-card__footer', c), pad = parseFloat(getComputedStyle(c).paddingBottom) + parseFloat(getComputedStyle(c).borderBottomWidth), b = R(c);
          return { id: c.id, l: b.left, t: b.top, b: b.bottom, w: b.width, slack: b.bottom - pad - R(foot).bottom, boxes: c.getClientRects().length,
            // hidden whole lines: Thai glyph boxes stand a few px above and below the line box, which is not a cut line
            cut: ['hidden', 'clip'].includes(getComputedStyle(q).overflowY) ? Math.round((q.scrollHeight - q.clientHeight) / parseFloat(getComputedStyle(q).lineHeight)) : 0, em: q.clientWidth / parseFloat(getComputedStyle(q).fontSize), more: !!$('.review-card__more', c),
            side: $$('*', c).filter((e) => !e.closest('svg, .card-tape') && R(e).width > 0 && (R(e).right > b.right + 0.5 || R(e).left < b.left - 0.5)).length };
        };
        const y = (s) => { const e = $(s); return e ? [R(e).top, R(e).bottom] : null; };
        const sv = $('#services');
        return {
          cards: root ? $$('.review-card', root).map(card) : [], sec: !!$('#reviews'), carousel: !!$('#reviews [data-carousel]'), row: !!$('#reviews .review-row'),
          over: $('#reviews') ? $$('#reviews *').filter((e) => !e.closest('.carousel__track') && R(e).width > 0 && (R(e).right > cw + 1 || R(e).left < -1)).map((e) => `${e.tagName} ${e.getAttribute('class')}`) : [],
          note: y('.review-lead'), google: y('.review-cta > .btn'), line: y('.review-cta .service-cta .btn-primary'), tel: y('.review-cta a[href^="tel:"]'),
          scallop: sv && getComputedStyle(sv, '::after').backgroundColor, next: sv && getComputedStyle(sv.nextElementSibling).backgroundColor, body: getComputedStyle(document.body).backgroundColor,
        };
      });
      await ctx.close();
      return { base, m };
    };
    // the page
    for (const [url, name, n] of [['reviews/index.html', 'site data', 6], [`${FX}reviews-1/reviews/index.html`, 'one', 1], [`${FX}reviews-2/reviews/index.html`, 'two', 2], [`${FX}reviews-6/reviews/index.html`, 'six', 6]]) {
      for (const [w, mobile] of ALL9I) {
        const label = `${w}${mobile ? ' mobile' : ''} 9I page ${name}`, { base, m } = await f9i(url, w, mobile), c = m.cards;
        check(base.over.length === 0 && base.sw[0] <= base.sw[1] && base.outBox.length === 0, `${label} no-overflow: scroll ${base.sw.join('/')}, past the screen: ${base.over.slice(0, 4).join('; ') || 'none'}; text past its box: ${base.outBox.slice(0, 3).join('; ') || 'none'}`);
        check(base.targets.length === 0, `${label} targets: under 44 × 44: ${base.targets.join(', ') || 'none'}`);
        check(base.h1s === 1 && base.h1First && base.skips === 0 && base.h1 === 'รีวิวจากผู้ใช้บริการ', `${label} headings: ${base.h1s} h1 "${base.h1}", first in main ${base.h1First}, ${base.skips} level skips`);
        check(base.textNodes > 0 && base.lowC.length === 0, `${label} contrast: ${base.textNodes} text nodes in main, below the limit: ${base.lowC.join('; ') || 'none'}`);
        check(c.length === n && c.every((x) => x.cut === 0 && x.side === 0), `${label} whole texts: ${c.length} cards (want ${n}), cut ${c.filter((x) => x.cut).map((x) => x.id).join(', ') || 'none'}`);
        check(c.every((x) => x.boxes === 1 && Math.abs(x.slack) <= 1), `${label} natural heights: empty space under the text ${c.map((x) => x.slack.toFixed(0)).join('/')}px, cards in one piece ${c.every((x) => x.boxes === 1)}`);
        const cols = new Set(c.map((x) => Math.round(x.l))).size;
        check(cols === (w >= 768 && n > 1 ? 2 : 1), `${label} columns: ${cols}`);
        const last = Math.max(...c.map((x) => x.b));
        check(m.note[1] <= Math.min(...c.map((x) => x.t)) && m.google[0] >= last && m.line[0] >= m.google[1] && m.tel[0] >= m.google[1], `${label} order: note above the cards, then Google, LINE and phone below them`);
      }
    }
    // a link to one review lands on it, below the sticky header
    for (const [w, mobile] of [[360, true], [768, false], [1440, false]]) {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage(); await p.goto(BASE); await ready9d(p);
      const a = p.locator('#reviews .review-card__more').first(), href = await a.getAttribute('href');
      await Promise.all([p.waitForURL((u) => u.pathname.endsWith('/reviews/index.html')), a.click()]); await ready9d(p);
      const d = await p.evaluate(() => { const c = document.getElementById(location.hash.slice(1)), h = document.querySelector('.site-header').getBoundingClientRect(); return c && { top: c.getBoundingClientRect().top, head: h.bottom, tag: c.className }; });
      check(!!d && d.tag === 'review-card' && d.top >= d.head - 0.5 && d.top < 600, `${w}${mobile ? ' mobile' : ''} 9I read-more ${href}: card top ${d?.top.toFixed(0)}, header bottom ${d?.head.toFixed(0)}`);
      await ctx.close();
    }
    // the home section
    for (const [url, name, n] of [['index.html', 'site data', 3], [`${FX}reviews-0/index.html`, 'none', 0], [`${FX}reviews-1/index.html`, 'one', 1], [`${FX}reviews-2/index.html`, 'two', 2], [`${FX}reviews-6/index.html`, 'six', 3], [`${FX}reviews-fit/index.html`, 'longest text without a link', 3], [`${FX}reviews-fit2/index.html`, 'longest text without a link, two', 2]]) {
      for (const [w, mobile] of ALL9I) {
        const label = `${w}${mobile ? ' mobile' : ''} 9I home ${name}`, { base, m } = await f9i(url, w, mobile), c = m.cards;
        check(base.over.length === 0 && base.sw[0] <= base.sw[1] && base.targets.length === 0, `${label} no-overflow: scroll ${base.sw.join('/')}, past the screen: ${base.over.slice(0, 4).join('; ') || 'none'}; targets under 44 × 44: ${base.targets.join(', ') || 'none'}`);
        const next = m.next === 'rgba(0, 0, 0, 0)' ? m.body : m.next;
        check(m.scallop === next, `${label} services scallop: ${m.scallop} = the next band ${next}`);
        if (n === 0) { check(!m.sec, `${label}: no reviews section`); continue; }
        check(m.sec && c.length === n && m.carousel === (n === 3) && m.row === (n < 3), `${label} layout: ${c.length} cards (want ${n}), carousel ${m.carousel}, row ${m.row}`);
        // P1-A13 (Pao): every home card has "ดูในหน้ารีวิว" (before: only a cut text had "อ่านต่อ"). A text of 50 characters is
        // still never cut; from 1024px a card is no higher than its text needs (natural heights, no spare lines).
        check(c.every((x) => x.more) && (!name.startsWith('longest') || c.every((x) => x.cut === 0)), `${label} read-more: hidden lines ${c.map((x) => `${x.cut}${x.more ? ' + link' : ' NO LINK'} at ${x.em.toFixed(1)}em`).join(', ')} (every card has its link)`);
        if (n === 3 && w >= 1024) check(c.every((x) => Math.abs(x.slack) <= 1), `${label} heights by text: empty space under the content ${c.map((x) => x.slack.toFixed(0)).join('/')}px`);
      }
    }
    // text-only 200 %, forced colours, print
    for (const [url, name] of [['reviews/index.html', 'page'], [`${FX}reviews-6/reviews/index.html`, 'page six'], ['index.html', 'home'], [`${FX}reviews-1/index.html`, 'home one'], [`${FX}reviews-2/index.html`, 'home two']]) {
      const home = name.startsWith('home');
      for (const [w, mobile] of [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false]]) {
        const { base, m } = await f9i(url, w, mobile, { css: 'html{font-size:200% !important}' });
        const over = home ? m.over : base.over, out = home ? [] : base.outBox;   // home: this section only, as in 9H
        check(over.length === 0 && base.sw[0] <= base.sw[1] && out.length === 0 && m.cards.length > 0 && m.cards.every((x) => (x.cut === 0 || (m.row && x.more && x.em >= 12)) && x.side === 0), `${w}${mobile ? ' mobile' : ''} text 200% 9I ${name}: scroll ${base.sw.join('/')}, past the screen: ${over.slice(0, 4).join('; ') || 'none'}; text past its box: ${out.slice(0, 4).join('; ') || 'none'}; hidden lines ${m.cards.map((x) => `${x.cut} at ${x.em.toFixed(1)}em`).join(' / ')} (the plain row keeps its excerpt + link while a line is ≥ 12em, as at normal size on a 320px phone)`);
      }
      for (const [mode, media] of [['forced', { forcedColors: 'active' }], ['print', { media: 'print' }]]) {
        for (const [w, mobile] of [[360, true], [1440, false]]) {
          const { base, m } = await f9i(url, w, mobile, { media });
          check(base.h1Shown && base.over.length === 0 && m.cards.length > 0 && m.cards.every((x) => x.side === 0 && (home || x.cut === 0)), `${w}${mobile ? ' mobile' : ''} 9I ${name} ${mode}: h1 shown ${base.h1Shown}, ${base.over.length} past the screen, ${m.cards.length} cards`);
        }
      }
    }
  }

  // ---------- Task 9J: articles and questions (P1-A13, Phase 1 Task 7) ----------
  // Needs dist/ (site data) and the fixture sites of article-fixtures.mjs in for-claude/scratch/ (articles-0, -2, -3, -q0, -bare).
  // /articles/ and one article page at 320 / 360 / 390 (mobile), 768 / 1024 / 1440 / 1920: no-overflow, targets, headings,
  //   contrast (the 9D measures); the cards of a row equally high, 1 or 3 across; the article in one column of at most about 65
  //   characters a line; the LINE button only at the end; the breadcrumb.
  // Home questions at the same widths, closed and open: all closed at first, rows ≥ 44px, a plus or a minus, the answer whole
  //   inside its box; keyboard; without JS. 0 questions = no section and no menu item. Fewer than three articles = no articles
  //   section, and Contact fills the band. Text-only 200 %, forced colours, print.
  {
    const FX = 'for-claude/scratch/', ALL9J = [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false], [1920, false]];
    const ZOOM = 'html{font-size:200% !important}';
    const f9j = async (url, w, mobile, prep = {}) => {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage();
      if (prep.media) await p.emulateMedia(prep.media);
      await p.goto(`${BASE}${url}`);
      if (prep.css) await p.addStyleTag({ content: prep.css });
      await ready9d(p);
      if (prep.open) await p.evaluate(() => document.querySelectorAll('#faq details').forEach((d) => { d.open = true; }));
      const base = await m9d(p);
      const m = await p.evaluate(() => {
        const R = (e) => e.getBoundingClientRect(), $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
        const box = (e) => { if (!e) return null; const q = R(e); return { l: q.left, r: q.right, t: q.top + scrollY, b: q.bottom + scrollY, w: q.width, h: q.height }; };
        const cw = document.documentElement.clientWidth;
        // characters a line: base characters only (Thai marks above and below take no width)
        const perLine = $$('.article-section > p, .article-lead').flatMap((e) => {
          const t = e.firstChild, g = document.createRange(), out = []; let n = 0, y = null;
          for (let i = 0; i < t.length; i++) { g.setStart(t, i); g.setEnd(t, i + 1); const q = g.getClientRects()[0]; if (!q || !q.width) continue; if (y !== null && q.top - y > 12) { out.push(n); n = 0; y = q.top; } if (y === null) y = q.top; if (!/[ัิ-ฺ็-๎]/.test(t.data[i])) n++; }
          return [...out, n];
        });
        const faq = $('#faq'), info = $('main > .info'), sv = $('#services'), bg = (e) => { const c = getComputedStyle(e).backgroundColor; return c === 'rgba(0, 0, 0, 0)' ? getComputedStyle(document.body).backgroundColor : c; };
        return {
          cards: $$('.article-card').map(box), pics: $$('.article-card__img').map(box), titles: $$('.article-card__title').map(box),
          col: box($('.article-body')), head: box($('.article-head')), perLine, cta: box($('.article-cta .btn-primary')), ctas: $$('main .btn-primary').length, review: box($('.article-review')), crumbs: $$('.breadcrumb li').length,
          // the heading stickers are left out: at 200 % some stand past the screen edge, clipped, no sideways scroll (known since
          // P1-A11, older than this block; a decoration, never text)
          faq: !!faq, over: $$('#faq *, .info *').filter((e) => !e.closest('.decor-sticker') && R(e).width > 0 && (R(e).right > cw + 1 || R(e).left < -1)).map((e) => `${e.tagName} ${e.getAttribute('class')}`),
          items: $$('#faq details').map((d) => { const s = $('summary', d), a = $('.faq-item__answer', d), v = $('.faq-item__plus', d); return { open: d.open, h: R(s).height, sign: R($('.faq-item__sign', d)).width, plus: getComputedStyle(v).display !== 'none', side: $$('*', d).filter((e) => R(e).width > 0 /* not the hidden line of the plus */ && a.checkVisibility({ contentVisibilityAuto: true }) && (R(e).right > R(d).right + 1 || R(e).left < R(d).left - 1)).length, answer: a.checkVisibility() && R(a).height > 0, cut: a.scrollWidth - a.clientWidth > 1 }; }),
          nav: $$('.site-header nav a, .site-footer nav a').filter((a) => a.textContent.trim() === 'คำถามที่พบบ่อย').length,
          articles: !!$('#articles'), contact: box($('.contact-block')), list: box($('.contact-block .contact-list')), maps: box($('.contact-block .contact-maps')), rows: $$('.contact-block .contact-row').map(box), grid: box($('.info__grid')),
          bands: [...$$('main > *'), $('.site-footer')].map(bg), scallop: sv && getComputedStyle(sv, '::after').backgroundColor, next: sv && bg(sv.nextElementSibling),
        };
      });
      await ctx.close();
      return { base, m };
    };
    const basics = (label, base, h1) => {
      check(base.over.length === 0 && base.sw[0] <= base.sw[1] && base.outBox.length === 0, `${label} no-overflow: scroll ${base.sw.join('/')}, past the screen: ${base.over.slice(0, 4).join('; ') || 'none'}; text past its box: ${base.outBox.slice(0, 3).join('; ') || 'none'}`);
      check(base.targets.length === 0, `${label} targets: under 44 × 44: ${base.targets.join(', ') || 'none'}`);
      check(base.h1s === 1 && base.h1First && base.skips === 0 && (!h1 || base.h1 === h1), `${label} headings: ${base.h1s} h1 "${base.h1}", first in main ${base.h1First}, ${base.skips} level skips`);
      check(base.textNodes > 0 && base.lowC.length === 0, `${label} contrast: ${base.textNodes} text nodes in main, below the limit: ${base.lowC.join('; ') || 'none'}`);
    };
    // the list
    for (const [url, name, n] of [['articles/index.html', 'site data', 3], [`${FX}articles-2/articles/index.html`, 'two', 2], [`${FX}articles-3/articles/index.html`, 'three', 3]]) {
      for (const [w, mobile] of ALL9J) {
        const label = `${w}${mobile ? ' mobile' : ''} 9J list ${name}`, { base, m } = await f9j(url, w, mobile), c = m.cards;
        basics(label, base, 'บทความน่ารู้');
        const cols = new Set(c.map((x) => Math.round(x.l))).size, rowsOk = w < 768 || c.every((x) => Math.abs(x.h - c[0].h) <= 1);
        check(c.length === n && cols === (w >= 768 ? n : 1) && rowsOk, `${label} grid: ${c.length} cards (want ${n}) in ${cols} column(s), equally high in a row ${rowsOk}`);
        check(m.titles.every((t, i) => t.b <= c[i].b + 0.5 && t.r <= c[i].r + 0.5 && (t.t >= m.pics[i].b - 0.5 || t.l >= m.pics[i].r - 0.5)), `${label} titles beside or under their picture, inside the card`);
      }
    }
    // an article page: waiting for a dentist (site data), and reviewed by the invented one
    for (const [url, name] of [['articles/before-whitening/index.html', 'site data'], [`${FX}articles-3/articles/fx-one/index.html`, 'with a reviewer']]) {
      for (const [w, mobile] of ALL9J) {
        const label = `${w}${mobile ? ' mobile' : ''} 9J article ${name}`, { base, m } = await f9j(url, w, mobile), mid = (m.col.l + m.col.r) / 2;
        basics(label, base);
        check(Math.max(...m.perLine) <= 70 && m.col.w <= 640.5 && Math.abs(m.col.l - m.head.l) <= 1 && Math.abs(mid - base.sw[1] / 2) <= 1, `${label} reading-width: longest line ${Math.max(...m.perLine)} characters (≤ 70, about 65 wanted), column ${m.col.w.toFixed(0)}px, centred, header on the same edge`);
        check(m.ctas === 1 && m.cta.t >= m.review.b && m.crumbs === 3, `${label} order: one LINE button, below the review line; ${m.crumbs} breadcrumb steps`);
      }
    }
    // the home questions, closed and open
    for (const open of [false, true]) {
      for (const [w, mobile] of ALL9J) {
        const label = `${w}${mobile ? ' mobile' : ''} 9J faq ${open ? 'open' : 'closed'}`, { base, m } = await f9j('index.html', w, mobile, { open }), q = m.items;
        check(m.over.length === 0 && base.sw[0] <= base.sw[1] && q.every((x) => x.side === 0 && !x.cut), `${label} no-overflow: scroll ${base.sw.join('/')}, past the screen: ${m.over.slice(0, 4).join('; ') || 'none'}`);
        check(q.length === 8 /* P1-A16: was 7 */ && q.every((x) => x.open === open && x.answer === open && x.plus === !open && x.sign >= 23.5), `${label} state: ${q.length} questions, open ${q.filter((x) => x.open).length}, answers shown ${q.filter((x) => x.answer).length}, plus signs ${q.filter((x) => x.plus).length}`);
        check(q.every((x) => x.h >= 44) && base.targets.length === 0 && base.lowC.length === 0, `${label} rows ${Math.min(...q.map((x) => x.h)).toFixed(0)}px or more (≥ 44); links under 44 × 44: ${base.targets.join(', ') || 'none'}; contrast below the limit: ${base.lowC.join('; ') || 'none'}`);
      }
    }
    // keyboard, and without JS
    for (const js of [true, false]) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: js }); const p = await ctx.newPage(); await p.goto(BASE);
      const s = p.locator('#faq summary').first(), a = p.locator('#faq .faq-item__answer').first(), was = await a.isVisible();
      if (js) { await s.focus(); await p.keyboard.press('Enter'); } else await s.click();
      const on = await a.isVisible(); if (js) await p.keyboard.press('Space'); else await s.click();
      check(!was && on && !(await a.isVisible()), `1440 9J faq ${js ? 'keyboard: Enter opens, Space closes' : 'without JS: a click opens and closes'}`);
      await ctx.close();
    }
    // what is left out, and Contact alone; no two neighbouring bands alike, the scallop in the colour of the next band
    for (const [url, name, faq, articles] of [['index.html', 'site data', true, true], [`${FX}articles-0/index.html`, 'no article', true, false], [`${FX}articles-2/index.html`, 'two articles', true, false], [`${FX}articles-3/index.html`, 'three articles', true, true], [`${FX}articles-q0/index.html`, 'no question', false, true], [`${FX}articles-bare/index.html`, 'no article, question or review', false, false]]) {
      for (const [w, mobile] of ALL9J) {
        const label = `${w}${mobile ? ' mobile' : ''} 9J home ${name}`, { base, m } = await f9j(url, w, mobile);
        check(m.over.length === 0 && base.sw[0] <= base.sw[1] && m.faq === faq && m.articles === articles && m.nav === (faq ? 2 : 0), `${label}: questions ${m.faq}, articles ${m.articles}, menu and footer links to the questions ${m.nav}, past the screen: ${m.over.slice(0, 3).join('; ') || 'none'}`);
        check(m.bands.every((b, i) => i === 0 || b !== m.bands[i - 1]) && m.scallop === m.next, `${label} bands: neighbours differ, scallop ${m.scallop} = next band ${m.next}`);
        // P1-A15 (Task 8): the rows take the whole width, 1 / 2 / 4 columns, the Maps button under them (before: details | map card)
        const cols = new Set(m.rows.map((x) => Math.round(x.l))).size, wantCols = w < 768 ? 1 : w < 1440 ? 2 : 4;
        if (!articles) check(Math.abs(m.contact.w - m.grid.w) <= 1 && Math.abs(m.list.w - m.grid.w) <= 1 && cols === wantCols && m.maps.t >= m.list.b - 0.5, `${label} contact alone: ${m.contact.w.toFixed(0)} of ${m.grid.w.toFixed(0)}px, rows in ${cols} column(s) (want ${wantCols}), Maps button under them ${m.maps.t >= m.list.b - 0.5}`);
      }
    }
    // text-only 200 %, forced colours, print (paper cannot open an answer: all are printed)
    for (const [url, name] of [['articles/index.html', 'list'], ['articles/baby-teeth-care/index.html', 'article'], [`${FX}articles-3/articles/fx-one/index.html`, 'article with a reviewer'], ['index.html', 'home'], [`${FX}articles-0/index.html`, 'home, contact alone']]) {
      const home = name.startsWith('home');
      for (const [w, mobile] of ALL9J) {
        const { base, m } = await f9j(url, w, mobile, { css: ZOOM, open: home }), over = home ? m.over : base.over;
        check(over.length === 0 && base.sw[0] <= base.sw[1] && (home || base.outBox.length === 0) && m.items.every((x) => x.side === 0 && !x.cut), `${w}${mobile ? ' mobile' : ''} text 200% 9J ${name}: scroll ${base.sw.join('/')}, past the screen: ${over.slice(0, 4).join('; ') || 'none'}; text past its box: ${home ? '-' : base.outBox.slice(0, 4).join('; ') || 'none'}`);
      }
      for (const [mode, media] of [['forced', { forcedColors: 'active' }], ['print', { media: 'print' }]]) {
        for (const [w, mobile] of [[360, true], [1440, false]]) {
          const { base, m } = await f9j(url, w, mobile, { media });
          check(base.h1Shown && (home ? m.over : base.over).length === 0 && (mode === 'forced' || m.items.every((x) => x.answer)), `${w}${mobile ? ' mobile' : ''} 9J ${name} ${mode}: h1 shown ${base.h1Shown}, ${(home ? m.over : base.over).length} past the screen, answers shown ${m.items.filter((x) => x.answer).length}/${m.items.length}`);
        }
      }
    }
  }

  // ---------- Task 9K: contact, privacy, 404 (P1-A15, Phase 1 Task 8; brief 2026-12-25) ----------
  // On dist/. 404.html is opened at a deep unknown path (serve.mjs answers it with status 404).
  // At 320 / 360 / 390 (mobile), 768 / 1024 / 1440 / 1920: no-overflow, targets, headings, contrast (the 9D measures), and
  //   contact: hours, phone, LINE, Facebook, the queue line, address, Maps, licence from top to bottom on phones; from 1024px
  //     two columns that start level; the ways to book ≥ 56px high and equally wide, one orange button; the photo whole;
  //   privacy: one centred reading column (≤ 640px, ≤ 70 characters a line); every row's label beside or above its text;
  //   404: the h1 with its line, three links, LINE and phone in the first screen; styled (band colour, logo).
  // Text-only 200 %, forced colours, print.
  {
    const ALL9K = [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false], [1920, false]];
    const PAGES_9K = [['contact/index.html', 'contact', 'ติดต่อและเส้นทาง'], ['privacy/index.html', 'privacy', 'นโยบายความเป็นส่วนตัว'], ['services/x/y/', '404', 'ไม่พบหน้านี้']];
    const f9k = async (url, w, mobile, prep = {}) => {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage();
      if (prep.media) await p.emulateMedia(prep.media);
      const status = (await p.goto(`${BASE}${url}`)).status();
      if (prep.css) await p.addStyleTag({ content: prep.css });
      await p.evaluate(async () => { for (const i of document.querySelectorAll('main img')) await i.decode().catch(() => {}); });
      await ready9d(p);
      const base = await m9d(p);
      base.outBox = base.outBox.filter((t) => !t.startsWith('caption.visually-hidden'));   // as in 9G: a 1px box on purpose, never seen
      const m = await p.evaluate(() => {
        const $ = (s) => document.querySelector(`main ${s}`), $$ = (s) => [...document.querySelectorAll(`main ${s}`)];
        const box = (e) => { if (!e) return null; const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top + scrollY, b: q.bottom + scrollY, w: q.width, h: q.height }; };
        // characters a line: base characters only, line by line, as in 9J (Thai marks above and below take no width)
        const perLine = $$('.privacy-body p, .privacy-body li').flatMap((e) => {
          const t = e.firstChild, g = document.createRange(), out = []; let n = 0, y = null;
          for (let i = 0; i < t.length; i++) { g.setStart(t, i); g.setEnd(t, i + 1); const q = g.getClientRects()[0]; if (!q || !q.width) continue; if (y !== null && q.top - y > 12) { out.push(n); n = 0; y = q.top; } if (y === null) y = q.top; if (!/[ัิ-ฺ็-๎]/.test(t.data[i])) n++; }
          return [...out, n];
        });
        const img = $('.contact-page__photo img');
        return {
          parts: ['.hours', '.contact-channels', '.contact-note', 'address', '.contact-maps', '.contact-page__photo', '.contact-page__licence'].map((s) => box($(s))),
          ways: $$('.contact-channels .btn').map((e) => ({ ...box(e), cls: e.className })), orange: $$('.btn-primary').length, reach: box($('.contact-page__reach')), place: box($('.contact-page__place')),
          img: img && { loaded: img.naturalWidth > 0, shown: img.getBoundingClientRect().width / img.getBoundingClientRect().height, file: img.naturalWidth / img.naturalHeight },
          col: box($('.privacy-body')), head: box($('.privacy-head')), perLine,
          rows: $$('.privacy-facts__row').map((e) => { const a = box(e.children[0]), b = box(e.children[1]); return a.b <= b.t + 1 || a.r <= b.l; }), waiting: $$('.privacy-facts [data-ph="privacy-field"] .sample-badge').length,
          links: $$('.not-found__links a').map(box), last: box($('.service-cta__call')), band: getComputedStyle($('.page-header')).backgroundColor, logo: document.querySelector('.site-logo img').naturalWidth, bar: box(document.querySelector('.action-bar')), vh: innerHeight,
        };
      });
      await ctx.close();
      return { base, m, status };
    };
    for (const [url, name, h1] of PAGES_9K) {
      for (const [w, mobile] of ALL9K) {
        const label = `${w}${mobile ? ' mobile' : ''} 9K ${name}`, { base, m, status } = await f9k(url, w, mobile);
        check(base.over.length === 0 && base.sw[0] <= base.sw[1] && base.outBox.length === 0, `${label} no-overflow: scroll ${base.sw.join('/')}, past the screen: ${base.over.slice(0, 4).join('; ') || 'none'}; text past its box: ${base.outBox.slice(0, 3).join('; ') || 'none'}`);
        check(base.targets.length === 0, `${label} targets: under 44 × 44: ${base.targets.join(', ') || 'none'}`);
        check(base.h1s === 1 && base.h1First && base.skips === 0 && base.h1 === h1, `${label} headings: ${base.h1s} h1 "${base.h1}", first in main ${base.h1First}, ${base.skips} level skips`);
        check(base.textNodes > 0 && base.lowC.length === 0, `${label} contrast: ${base.textNodes} text nodes in main, below the limit: ${base.lowC.join('; ') || 'none'}`);
        check(status === (name === '404' ? 404 : 200) && m.band !== 'rgba(0, 0, 0, 0)' && m.logo > 0, `${label} styled: status ${status}, header band ${m.band}, logo ${m.logo}px`);
        if (name === 'contact') {
          const down = m.parts.every((x, i) => x && (i === 0 || x.t >= m.parts[i - 1].b - 0.5));
          check(w < 1024 ? down : Math.abs(m.reach.t - m.place.t) <= 1 && m.reach.r <= m.place.l && m.parts[6].t >= Math.max(m.reach.b, m.place.b), `${label} order: ${w < 1024 ? `hours, ways to book, line, address, Maps, photo, licence under each other ${down}` : `two columns, level at the top, licence under both`}`);
          check(m.ways.length === 3 && m.ways.every((x) => x.h >= 56 - 0.02 /* a border on whole device pixels: 55.99 */ && Math.abs(x.w - m.ways[0].w) <= 0.5) && m.orange === 1, `${label} ways to book: ${m.ways.map((x) => `${x.w.toFixed(0)}×${x.h.toFixed(0)}`).join(', ')} (≥ 56px high, equally wide), ${m.orange} orange button`);
          check(m.img.loaded && Math.abs(m.img.shown - m.img.file) <= 0.01, `${label} photo not cropped (shown ${m.img.shown.toFixed(3)}, file ${m.img.file.toFixed(3)})`);
        }
        if (name === 'privacy') {
          check(m.col.w <= 640.5 && Math.max(...m.perLine) <= 70 && Math.abs(m.col.l - m.head.l) <= 1 && Math.abs((m.col.l + m.col.r) / 2 - base.sw[1] / 2) <= 1, `${label} reading-width: column ${m.col.w.toFixed(0)}px, centred, longest line ${Math.max(...m.perLine)} characters (≤ 70)`);
          check(m.rows.length === 8 && m.rows.every(Boolean) && m.waiting === 3 /* P2-A2b: the controller is filled in; was 4 */, `${label} rows: ${m.rows.length} (controller, 3 open fields, phone, LINE, Facebook, address), label beside or above its text ${m.rows.every(Boolean)}, ${m.waiting} waiting with the badge`);
        }
        if (name === '404') {
          const fold = m.bar && m.bar.h > 0 ? m.bar.t : m.vh;
          check(m.links.length === 3 && m.orange === 1 && m.last.b <= fold, `${label} first screen: ${m.links.length} links, ${m.orange} LINE button, the phone line ends at ${m.last.b.toFixed(0)} of ${fold.toFixed(0)}px`);
        }
      }
      for (const [w, mobile] of ALL9K) {
        const { base } = await f9k(url, w, mobile, { css: 'html{font-size:200% !important}' });
        check(base.over.length === 0 && base.sw[0] <= base.sw[1] && base.outBox.length === 0, `${w}${mobile ? ' mobile' : ''} text 200% 9K ${name}: scroll ${base.sw.join('/')}, past the screen: ${base.over.slice(0, 4).join('; ') || 'none'}; text past its box: ${base.outBox.slice(0, 4).join('; ') || 'none'}`);
      }
      for (const [mode, media] of [['forced', { forcedColors: 'active' }], ['print', { media: 'print' }]]) {
        for (const [w, mobile] of [[360, true], [1440, false]]) {
          const { base } = await f9k(url, w, mobile, { media });
          check(base.h1Shown && base.mainShown && base.over.length === 0 && (mode === 'print' || base.targets.length === 0), `${w}${mobile ? ' mobile' : ''} 9K ${name} ${mode}: h1 shown ${base.h1Shown}, ${base.over.length} past the screen, targets under 44 × 44: ${base.targets.length}`);
        }
      }
    }
  }

  // ---------- Task 9L: the questions page and the questions of the service pages (P1-A16, Phase 1 Task 8b; brief 2026-12-25) ----------
  // On dist/ and the fixture sites faq-9, faq-dated, articles-q0 (article-fixtures.mjs). /faq/ closed, with one category open and
  // with all open, at 320 / 360 / 390 (mobile), 768 / 1024 / 1440 / 1920: no-overflow, targets, headings, contrast (the 9D
  // measures), and
  //   topics: one link per category, all on the screen, no two over each other, one line of text each;
  //   groups: heading above its questions, from 1024px beside them, every question list on one left edge and equally wide;
  //   state: open exactly what was opened; rows ≥ 44px; a plus or a minus; the answer inside its box, ≥ 17px, ≤ 68ch;
  //   emergency: the phone above its questions, there only; end: review lines, then the question with three ways to ask;
  //   words: no name of a category or ".nobreak" unit split where it fits.
  // Service pages: the row closed and open. Text-only 200 %, forced colours, print (all answers printed).
  {
    const FX = 'for-claude/scratch/', ALL9L = [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false], [1920, false]];
    const f9l = async (url, w, mobile, prep = {}) => {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage();
      if (prep.media) await p.emulateMedia(prep.media);
      await p.goto(`${BASE}${url}`);
      if (prep.css) await p.addStyleTag({ content: prep.css });
      if (prep.open) await p.evaluate((s) => document.querySelectorAll(`${s} details`).forEach((d) => { d.open = true; }), prep.open);
      await ready9d(p);
      const base = await m9d(p);
      const m = await p.evaluate(() => {
        const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
        const box = (e) => { if (!e) return null; const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: q.top + scrollY, b: q.bottom + scrollY, w: q.width, h: q.height }; };
        const textLines = (e) => { const g = document.createRange(); g.selectNodeContents(e); return new Set([...g.getClientRects()].filter((q) => q.width).map((q) => Math.round(q.top / 6))).size; };
        const items = $$('main details').map((d) => {
          const a = $('.faq-item__answer', d), shown = a.checkVisibility({ contentVisibilityAuto: true }) && a.getBoundingClientRect().height > 0, D = d.getBoundingClientRect();
          const probe = document.createElement('span'); probe.style.cssText = 'position:absolute;visibility:hidden;width:68ch'; a.append(probe); const max = probe.getBoundingClientRect().width; probe.remove();
          return { group: d.closest('section').id, open: d.open, shown, row: $('summary', d).getBoundingClientRect().height, plus: getComputedStyle($('.faq-item__plus', d)).display !== 'none', type: parseFloat(getComputedStyle(a).fontSize), wide: shown && a.getBoundingClientRect().width > max + 1,
            out: $$('*', d).filter((e) => { const q = e.getBoundingClientRect(); return shown && q.width > 0 && (q.right > D.right + 1 || q.left < D.left - 1); }).length };
        });
        return {
          items, topics: $$('.faq-topics a').map((a) => ({ ...box(a), to: a.getAttribute('href').slice(1), lines: textLines(a) })),
          groups: $$('.faq-group').map((g) => ({ id: g.id, h: box($('h2', g)), list: box($('.faq-list', g)), tels: $$('a[href^="tel:"]', g).map(box) })),
          review: box($('.faq-review')), more: box($('.faq-more h2')), ways: $$('.faq-more .btn').map(box), split: $$('main .nobreak').filter((e) => textLines(e) > 1).map((e) => e.textContent),
          row: $$('.info-row--faq').length, all: box($('.info-row--faq .btn-pill-link')),
        };
      });
      await ctx.close();
      return { base, m };
    };
    const basics = (label, base) => {
      check(base.over.length === 0 && base.sw[0] <= base.sw[1] && base.outBox.length === 0, `${label} no-overflow: scroll ${base.sw.join('/')}, past the screen: ${base.over.slice(0, 4).join('; ') || 'none'}; text past its box: ${base.outBox.slice(0, 3).join('; ') || 'none'}`);
      check(base.targets.length === 0, `${label} targets: under 44 × 44: ${base.targets.join(', ') || 'none'}`);
      check(base.h1s === 1 && base.h1First && base.skips === 0, `${label} headings: ${base.h1s} h1 "${base.h1}", first in main ${base.h1First}, ${base.skips} level skips`);
      check(base.textNodes > 0 && base.lowC.length === 0, `${label} contrast: ${base.textNodes} text nodes in main, below the limit: ${base.lowC.join('; ') || 'none'}`);
    };
    const state = (label, m, isOpen) => check(m.items.every((x) => x.open === isOpen(x) && x.shown === x.open && x.plus === !x.open && x.row >= 44 && x.out === 0 && x.type >= 17 && !x.wide),
      `${label} state: ${m.items.length} questions, ${m.items.filter((x) => x.open).length} open, ${m.items.filter((x) => x.shown).length} answers shown, rows from ${Math.min(...m.items.map((x) => x.row)).toFixed(0)}px, answers past their box ${m.items.filter((x) => x.out || x.wide).length}, from ${Math.min(...m.items.map((x) => x.type))}px type`);
    const page = (label, w, m, groups, questions) => {
      const t = m.topics, apart = t.every((a, i) => t.every((b, j) => i >= j || a.r <= b.l + 0.5 || b.r <= a.l + 0.5 || a.b <= b.t + 0.5 || b.b <= a.t + 0.5));
      check(t.length === groups && t.map((x) => x.to).join() === m.groups.map((x) => x.id).join() && apart && t.every((x) => x.lines === 1 && x.l >= 0 && x.r <= w), `${label} topics: ${t.length} links (want ${groups}) in the order of the categories, apart ${apart}, over one line: ${t.filter((x) => x.lines > 1).map((x) => x.to).join() || 'none'}`);
      const g = m.groups, edge = g.every((x) => Math.abs(x.list.l - g[0].list.l) <= 1 && Math.abs(x.list.w - g[0].list.w) <= 1);
      check(m.items.length === questions && edge && g.every((x, i) => (w >= 1024 ? x.h.r <= x.list.l : x.h.b <= x.list.t) && (i === 0 || Math.min(x.h.t, x.list.t) >= g[i - 1].list.b + 32)), `${label} groups: ${m.items.length} questions (want ${questions}) in ${g.length}, heading ${w >= 1024 ? 'beside' : 'above'} its list, lists on one edge ${edge}, ≥ 32px between the groups`);
      const e = g.find((x) => x.id === 'emergency');
      check(g.every((x) => x.tels.length === (x === e ? 1 : 0)) && e.tels[0].b <= e.list.t, `${label} emergency: the phone above its questions, there only`);
      check(m.review.t >= g.at(-1).list.b && m.more.t >= m.review.b && m.ways.length === 3 && m.ways.every((x) => x.h >= 56 - 0.02 && Math.abs(x.w - m.ways[0].w) <= 0.5) && m.split.length === 0, `${label} end: review, then the closing question with ${m.ways.length} ways (${m.ways.map((x) => `${x.w.toFixed(0)}×${x.h.toFixed(0)}`).join(', ')}); words split: ${m.split.join(', ') || 'none'}`);
    };
    for (const [name, open, isOpen] of [['closed', null, () => false], ['one category open', '#visit', (x) => x.group === 'visit'], ['all open', 'main', () => true]]) {
      for (const [w, mobile] of ALL9L) {
        const label = `${w}${mobile ? ' mobile' : ''} 9L faq ${name}`, { base, m } = await f9l('faq/index.html', w, mobile, { open });
        basics(label, base); state(label, m, isOpen); page(label, w, m, 10, 52);
      }
    }
    for (const fx of ['faq-9', 'faq-dated']) {
      for (const [w, mobile] of ALL9L) { const label = `${w}${mobile ? ' mobile' : ''} 9L ${fx}`, { base, m } = await f9l(`${FX}${fx}/faq/index.html`, w, mobile); basics(label, base); page(label, w, m, 2, 9); }
    }
    // the service pages: the row closed and open; one question; none
    for (const [url, name, n] of [['services/braces/index.html', 'braces', 3], ['services/general-dentistry/index.html', 'general-dentistry', 3], [`${FX}faq-9/services/whitening/index.html`, 'one question', 1], [`${FX}faq-9/services/crowns/index.html`, 'no question', 0]]) {
      for (const open of n ? [false, true] : [false]) {
        for (const [w, mobile] of ALL9L) {
          const label = `${w}${mobile ? ' mobile' : ''} 9L service ${name} ${open ? 'open' : 'closed'}`, { base, m } = await f9l(url, w, mobile, { open: open && 'main' });
          basics(label, base);
          if (n) state(label, m, () => open);
          check(m.items.length === n && m.row === (n ? 1 : 0) && (!n || m.all.h >= 44 - 0.02 /* min-height 44px; Chrome gives 43.998 with a 1.5px border, as in 9K */), `${label}: ${m.items.length} questions (want ${n}), ${m.row} row, link to the category ${n ? `${m.all.w.toFixed(0)}×${m.all.h.toFixed(0)}` : '-'}`);
        }
      }
    }
    for (const [url, name] of [['faq/index.html', 'faq'], [`${FX}faq-dated/faq/index.html`, 'faq-dated'], ['services/braces/index.html', 'service']]) {
      for (const [w, mobile] of ALL9L) {
        const { base, m } = await f9l(url, w, mobile, { css: 'html{font-size:200% !important}', open: 'main' });
        check(base.over.length === 0 && base.sw[0] <= base.sw[1] && base.outBox.length === 0 && m.items.every((x) => x.out === 0), `${w}${mobile ? ' mobile' : ''} text 200% 9L ${name}, all open: scroll ${base.sw.join('/')}, past the screen: ${base.over.slice(0, 4).join('; ') || 'none'}; text past its box: ${base.outBox.slice(0, 4).join('; ') || 'none'}`);
      }
      for (const [mode, media] of [['forced', { forcedColors: 'active' }], ['print', { media: 'print' }]]) {
        for (const [w, mobile] of [[360, true], [1440, false]]) {
          const { base, m } = await f9l(url, w, mobile, { media });
          check(base.h1Shown && base.mainShown && base.over.length === 0 && (mode === 'print' ? m.items.every((x) => x.shown) : base.targets.length === 0), `${w}${mobile ? ' mobile' : ''} 9L ${name} ${mode}: h1 shown ${base.h1Shown}, ${base.over.length} past the screen, answers shown ${m.items.filter((x) => x.shown).length}/${m.items.length}`);
        }
      }
    }
    // with no published question the page is not built and nothing leads to it
    {
      const ctx = await hCtx(1440, false); const p = await ctx.newPage();
      const status = (await p.goto(`${BASE}${FX}articles-q0/faq/index.html`)).status(); await p.goto(`${BASE}${FX}articles-q0/index.html`);
      const links = await p.evaluate(() => [...document.querySelectorAll('a')].filter((a) => a.href.includes('/faq/')).length);
      check(status === 404 && links === 0, `9L no question: /faq/ answers ${status}, ${links} links to it on the home`);
      await ctx.close();
    }
  }

  // ---------- Task 9M: the English pages (P1-A17, Phase 1 Task 9; brief 2026-12-25) ----------
  // On dist/: /en/ (all questions open), /en/services/, /en/services/braces/, /en/services/general-dentistry/ (the longest name) and
  // /en/contact/, at 320 / 360 / 390 (mobile), 768 / 1024 / 1440 / 1920: no-overflow, targets, headings, contrast (the 9D
  // measures), and
  //   lang: the page is English, Thai letters only inside lang="th";
  //   header: logo, menu and buttons on the screen, none over another; the open one-line menu keeps every item on one line;
  //   words: no word over two lines, no ".nobreak" / ".nowrap" unit split where it fits; type: nothing under 15px;
  //   buttons: the text of every button inside it, in at most two lines.
  // The same pages with text-only 200 %; forced colours and print on the home and a service page.
  {
    const ALL9M = [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false], [1920, false]];
    const PAGES9M = [['en/index.html', 'home'], ['en/services/index.html', 'services'], ['en/services/braces/index.html', 'braces'], ['en/services/general-dentistry/index.html', 'general-dentistry'], ['en/contact/index.html', 'contact']];
    const f9m = async (url, w, mobile, prep = {}) => {
      const ctx = await hCtx(w, mobile); const p = await ctx.newPage();
      if (prep.media) await p.emulateMedia(prep.media);
      await p.goto(`${BASE}${url}`);
      if (prep.css) await p.addStyleTag({ content: prep.css });
      await p.evaluate(() => document.querySelectorAll('main details').forEach((d) => { d.open = true; }));
      await ready9d(p);
      const base = await m9d(p);
      const m = await p.evaluate(() => {
        const $$ = (s, r = document) => [...r.querySelectorAll(s)], cw = document.documentElement.clientWidth;
        const seen = (e) => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width > 1;
        // lines: a rect that starts below the middle of the line before it is on a new one
        const rows = (g) => { let n = 0, mid = -Infinity; for (const q of [...g.getClientRects()].filter((x) => x.width > 0.5).sort((a, b) => a.top - b.top)) if (q.top > mid) { n++; mid = q.top + q.height / 2; } return n; };
        const all = (e) => { const g = document.createRange(); g.selectNodeContents(e); return rows(g); };
        // a word may break only where its block is narrower than the word (overflow-wrap)
        const fits = (el, word) => { let n = el; while (getComputedStyle(n).display.startsWith('inline') && n.parentElement) n = n.parentElement; const c = getComputedStyle(n), room = n.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); const s = document.createElement('span'); s.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap'; s.textContent = word; el.append(s); const w = s.getBoundingClientRect().width; s.remove(); return w <= room; };
        const inScroller = (e) => { for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) if (['auto', 'scroll'].includes(getComputedStyle(n).overflowX)) return true; return false; };
        // text past its own box, or past the screen outside a sideways list; texts only screen readers get are left out
        const past = $$('main *').filter((e) => seen(e) && !e.closest('.visually-hidden') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).filter((e) => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(), b = e.getBoundingClientRect(); return q.right > b.right + 1 || q.left < b.left - 1 || (q.right > cw + 0.5 && !inScroller(e)); }).map((e) => `${e.tagName.toLowerCase()}.${e.className} "${e.textContent.trim().slice(0, 14)}"`);
        const thai = [], split = [], small = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let t = walker.nextNode(); t; t = walker.nextNode()) {
          const el = t.parentElement, text = t.textContent;
          if (!text.trim() || ['SCRIPT', 'STYLE'].includes(el.tagName)) continue;
          if (/[\u0E00-\u0E7F]/.test(text) && el.closest('[lang]').lang !== 'th') thai.push(text.trim().slice(0, 20));
          if (!seen(el) || el.closest('.visually-hidden, .skip-link')) continue;
          if (parseFloat(getComputedStyle(el).fontSize) < 15) small.push(`"${text.trim().slice(0, 16)}" ${getComputedStyle(el).fontSize}`);
          for (const word of text.matchAll(/[A-Za-z0-9’']+/g)) { const g = document.createRange(); g.setStart(t, word.index); g.setEnd(t, word.index + word[0].length); if (rows(g) > 1 && fits(el, word[0])) split.push(word[0]); }
        }
        const units = $$('.nobreak, .nowrap').filter((e) => seen(e) && all(e) > 1 && fits(e.parentElement, e.textContent.trim())).map((e) => e.textContent);
        const btns = $$('.btn').filter(seen).map((e) => { const b = e.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(); return { t: e.textContent.replace(/\s+/g, ' ').trim(), lines: Math.max(...[...e.querySelectorAll('span'), e].map(all)), out: q.left < b.left - 0.5 || q.right > b.right + 0.5 || q.top < b.top - 0.5 || q.bottom > b.bottom + 0.5 }; });
        const bar = $$('.site-header a, .site-header button').filter(seen).map((e) => { const q = e.getBoundingClientRect(); return { t: (e.textContent.trim() || 'icon').slice(0, 14), l: q.left, r: q.right, y: q.top, b: q.bottom, lines: e.closest('.site-nav') ? all(e) : 1 }; });
        const clash = bar.flatMap((a, i) => bar.slice(i + 1).filter((b) => a.r > b.l + 0.5 && b.r > a.l + 0.5 && a.b > b.y + 0.5 && b.b > a.y + 0.5).map((b) => `${a.t} / ${b.t}`));
        return { lang: document.documentElement.lang, past, thai, split, small, units, btns, bar, clash, cw };
      });
      await ctx.close();
      return { base, m };
    };
    // at 200 % the heading stickers (decoration, aria-hidden) are cut at the screen edge on phones, exactly as on the Thai home
    const flow = (label, base, m, big) => { const over = big ? base.over.filter((x) => !x.startsWith('svg.decor-sticker')) : base.over; check(over.length === 0 && base.sw[0] <= base.sw[1] && m.past.length === 0, `${label} no-overflow: scroll ${base.sw.join('/')}, past the screen: ${over.slice(0, 4).join('; ') || 'none'}; text past its box: ${m.past.slice(0, 4).join('; ') || 'none'}`); };
    const buttons = (label, m) => check(m.btns.length > 0 && m.btns.every((x) => !x.out && x.lines <= 2), `${label} buttons: ${m.btns.length}, text past its button or over two lines: ${m.btns.filter((x) => x.out || x.lines > 2).map((x) => `"${x.t}" (${x.lines} lines)`).join(', ') || 'none'}`);
    // the header: logo and menu button; from 1024px the two booking buttons too; with room (1440px, normal text) the three menu
    // items instead of the menu button
    // P1-A18: plus the language link, where the header is at least 16rem wide (from 1024px: 32rem); before: never
    const langIn = (label, w, m) => (m.cw / (label.includes('200%') ? 32 : 16) >= (w < 1024 ? 16 : 32) ? 1 : 0);
    const header = (label, w, m) => check(m.bar.length === (w < 1024 ? 2 : w < 1440 || label.includes('200%') ? 4 : 6) + langIn(label, w, m) && m.clash.length === 0 && m.bar.every((x) => x.l >= -0.5 && x.r <= m.cw + 0.5 && x.lines === 1), `${label} header: ${m.bar.length} links and buttons, language link ${langIn(label, w, m) ? 'in the row' : 'not in the row (no room)'} (${m.bar.map((x) => x.t).join(', ')}); over each other: ${m.clash.join(', ') || 'none'}; off the screen or over two lines: ${m.bar.filter((x) => x.l < -0.5 || x.r > m.cw + 0.5 || x.lines > 1).map((x) => x.t).join(', ') || 'none'}`);
    for (const [url, name] of PAGES9M) {
      for (const [w, mobile] of ALL9M) {
        const label = `${w}${mobile ? ' mobile' : ''} 9M ${name}`, { base, m } = await f9m(url, w, mobile);
        flow(label, base, m, false);
        check(base.targets.length === 0, `${label} targets: under 44 × 44: ${base.targets.join(', ') || 'none'}`);
        check(base.h1s === 1 && base.h1First && base.skips === 0, `${label} headings: ${base.h1s} h1 "${base.h1}", first in main ${base.h1First}, ${base.skips} level skips`);
        check(base.textNodes > 0 && base.lowC.length === 0, `${label} contrast: ${base.textNodes} text nodes in main, below the limit: ${base.lowC.join('; ') || 'none'}`);
        check(m.lang === 'en' && m.thai.length === 0, `${label} lang: page "${m.lang}", Thai not marked: ${m.thai.join(', ') || 'none'}`);
        header(label, w, m); buttons(label, m);
        check(m.split.length === 0 && m.units.length === 0 && m.small.length === 0, `${label} words: split ${[...m.split, ...m.units].join(', ') || 'none'}; type under 15px: ${m.small.join(', ') || 'none'}`);
      }
    }
    for (const [url, name] of PAGES9M) {
      for (const [w, mobile] of ALL9M) {
        const label = `${w}${mobile ? ' mobile' : ''} text 200% 9M ${name}`, { base, m } = await f9m(url, w, mobile, { css: 'html{font-size:200% !important}' });
        flow(label, base, m, true); header(label, w, m);
        check(m.split.length === 0 && m.btns.every((x) => !x.out), `${label} words: split ${m.split.join(', ') || 'none'}; text past its button: ${m.btns.filter((x) => x.out).map((x) => `"${x.t}"`).join(', ') || 'none'}`);
      }
    }
    for (const [url, name] of [PAGES9M[0], PAGES9M[2]]) {
      for (const [mode, media] of [['forced', { forcedColors: 'active' }], ['print', { media: 'print' }]]) {
        for (const [w, mobile] of [[360, true], [1440, false]]) {
          const { base } = await f9m(url, w, mobile, { media });
          check(base.h1Shown && base.mainShown && base.over.length === 0, `${w}${mobile ? ' mobile' : ''} 9M ${name} ${mode}: h1 shown ${base.h1Shown}, ${base.over.length} past the screen`);
        }
      }
    }
  }

  lines.push(failures ? `RESULT: FAIL (${failures})` : 'RESULT: PASS');
  return lines.join('\n');
}
