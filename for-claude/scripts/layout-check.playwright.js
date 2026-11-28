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
    const whyImg = document.querySelector('.why__media .photo, .why__media .ph-img').getBoundingClientRect();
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
      { kind: 'hero-blob', b: pseudo(document.querySelector('.hero__media .photo'), '::before') },
      { kind: 'why-blob', b: pseudo(document.querySelector('.why__media .photo'), '::before') },
      { kind: 'wave', b: pseudo(document.querySelector('.hero'), '::after') },
    ];
    // text boxes: headings, paragraphs, links, list items, buttons, chips, and any element with its own text.
    // Exemption: the placeholder label inside a photo slot (the blob sits behind the slot by design).
    const texts = [...document.querySelectorAll('body *')].filter((e) => {
      // the fixed action bar has no fixed page position (its relation to content is covered by the focus tests)
      if (e.closest('[data-decor], .ph-img, .visually-hidden, script, style, svg, .action-bar')) return false;
      const ownText = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      return (ownText || e.matches('h1, h2, h3, p, a, li, button, .chip')) && shown(e);
    }).map((e) => ({ name: `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''}`, inPhoto: !!e.closest('.photo'), ...box(e.getBoundingClientRect()) }));
    const meets = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
    const dist = (a, b) => Math.hypot(Math.max(0, a.left - b.right, b.left - a.right), Math.max(0, a.top - b.bottom, b.top - a.bottom));
    const decor = [...accentBoxes, ...blobs.filter((x) => x.b).map((x) => ({ kind: x.kind, ...x.b }))];
    const hits = [];
    // a blob sits behind its photo by design, so the photo's own ตัวอย่าง badge is exempt for blobs (never for hearts/sparkles)
    for (const d of decor) for (const t of texts) if (!(t.inPhoto && /blob/.test(d.kind)) && meets(d, t)) hits.push(`${d.kind}×${t.name}`);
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
    // Task 7C (spec): below 768 the 2 hero hearts show (sparkles hidden); 7A hid every accent there.
    if (d.vw < 768) check(d.accentsShown === 2, `${label}: below 768px only the 2 hero hearts show (shown ${d.accentsShown})`);
    else check(d.accentsShown === d.accentsTotal && d.accentsTotal === 4, `${label}: all 4 accents shown from 768px (shown ${d.accentsShown}/${d.accentsTotal})`);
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
      why = { real: whyBlock.dataset.real === 'photo', badges: whyBlock.querySelectorAll('.sample-badge').length, ratio: +(R.width / R.height).toFixed(3), objectPosition: op, counterVisible: +vis.toFixed(3), counterTopIn: c.top >= R.top };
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
    check(m.photos === 9, `${label}: 9 photos present (found ${m.photos})`);
    // Pao (Task 7B): total CLS must be 0.00 at 360 (phone) and 1440. Everywhere: no shift may come from an image.
    const detail = `first view ${m.clsFirstView}, after full scroll ${m.clsAfterScroll}${m.shifts.length ? '; ' + JSON.stringify(m.shifts) : ''}`;
    check(!m.clsError && m.imgShift === 0, `${label}: no layout shift caused by images (image CLS ${m.imgShift})`);
    if (label === '360 mobile' || label === '1440 desktop') check(!m.clsError && m.clsAfterScroll.toFixed(2) === '0.00', `${label}: total CLS 0.00 (${detail})`);
    else lines.push(`INFO  ${label}: total CLS ${m.clsAfterScroll.toFixed(4)} (${detail})`);
    check(m.imgs.length === 9 && m.imgs.every((i) => i.loaded), `${label}: all 9 images loaded after scrolling`);
    check(m.imgs.every((i) => i.enough), `${label}: srcset choice ≥ rendered width × DPR (${m.imgs.map((i) => `${i.kind} ${i.rendered}px→${i.chosen}w`).join('; ')})`);
    check(m.badgeClearOfFace === true, `${label}: hero ตัวอย่าง badge clear of the face`);
    const y = m.why || {};
    check(y.real === true && y.badges === 0, `${label}: Why photo is the real photo (data-real="photo") with no ตัวอย่าง badge (badges ${y.badges})`);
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
    if (wide) check(hearts.length === 2 && sparkles.length === 1, `${label}: accent set ≥768 = 2 hearts + 1 sparkle (shown ${hearts.length} + ${sparkles.length})`);
    else {
      check(hearts.length === 2 && sparkles.length === 0, `${label}: accent set <768 = 2 hearts, sparkle hidden (shown ${hearts.length} + ${sparkles.length})`);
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
      blobs: ['.hero__media .photo', '.why__media .photo'].filter((s) => getComputedStyle(document.querySelector(s), '::before').display !== 'none').length,
    }));
    check(f.accents === 0 && f.blobs === 0, `${w}×${hgt} forced colours: no accent and no blob visible (accents ${f.accents}, blobs ${f.blobs})`);
    await ctx.close();
  }

  lines.push(failures ? `RESULT: FAIL (${failures})` : 'RESULT: PASS');
  return lines.join('\n');
}
