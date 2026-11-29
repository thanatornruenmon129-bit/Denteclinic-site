// Task 7M — final Phase 0 QA, Parts 2–4: keyboard walk + focus ring + obscured focus, mobile menu by keyboard,
// in-page anchors under the sticky header, touch targets, JS disabled, zoom 200 % / 400 % and text-only 200 %.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/7m-qa-a11y.playwright.js" } (local server on :8123)
async (page) => {
  const URL = 'http://127.0.0.1:8123/index.html';
  const SHOTS = 'C:/Users/hp/Desktop/dente web/for-claude/screenshots/qa-final/';
  const browser = page.context().browser();
  const out = [];
  const ready = (p) => p.evaluate(async () => { await document.fonts.ready; });
  const mk = async (w, h, mobile, extra = {}) => { const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(mobile ? { isMobile: true, hasTouch: true } : {}), ...extra }); const p = await ctx.newPage(); await p.goto(URL); await ready(p); return { ctx, p }; };

  // ---------- Part 2a: Tab walk ----------
  const focusInfo = (p) => p.evaluate(() => {
    const e = document.activeElement; if (!e || e === document.body) return null;
    const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
    const hdr = document.querySelector('.site-header').getBoundingClientRect();
    const bar = document.querySelector('.action-bar'); const br = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect() : null;
    const inFixed = e.closest('.site-header, .action-bar');
    const coveredTop = !inFixed && r.top < hdr.bottom - 1;
    const coveredBot = !inFixed && br && r.bottom > br.top + 1;
    const ring = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 ? `outline ${cs.outlineWidth} ${cs.outlineColor}` : (cs.boxShadow !== 'none' ? 'box-shadow' : 'NONE');
    const name = (e.getAttribute('aria-label') || e.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 28);
    const hidden = r.width < 1 || r.height < 1 || cs.visibility === 'hidden' || cs.opacity === '0' || r.right < 0 || r.left > innerWidth;
    return { key: e.tagName + '|' + name + '|' + (e.getAttribute('href') || '') + '|' + Math.round(r.top + scrollY), name, tag: e.tagName.toLowerCase(), ring, coveredTop, coveredBot, hidden, w: Math.round(r.width), h: Math.round(r.height) };
  });
  for (const [w, h, mobile] of [[390, 844, true], [1440, 900, false]]) {
    const { ctx, p } = await mk(w, h, mobile);
    const seen = []; let prob = [];
    for (let i = 0; i < 120; i++) {
      await p.keyboard.press('Tab');
      const f = await focusInfo(p); if (!f) { seen.push('(body)'); break; }
      if (seen.includes(f.key)) break;
      seen.push(f.key);
      if (f.ring === 'NONE') prob.push(`no ring: ${f.name}`);
      if (f.coveredTop || f.coveredBot) prob.push(`obscured (${f.coveredTop ? 'header' : 'action bar'}): ${f.name}`);
      if (f.hidden) prob.push(`hidden but focusable: ${f.tag} ${f.name}`);
    }
    out.push(`[P2 tab ${w}] ${seen.length} stops; ${prob.length ? 'PROBLEMS: ' + prob.join(' | ') : 'every stop has a ring, none obscured, none hidden'}`);
    out.push(`   order: ${seen.map((k) => k.split('|')[1] || k.split('|')[0]).join(' › ')}`);
    // shift+tab back one step works (no trap)
    await p.keyboard.press('Shift+Tab'); const back = await focusInfo(p);
    out.push(`   shift+tab after the end → ${back ? back.name : 'body'}`);
    await ctx.close();
  }
  // focus ring screenshot + contrast of the ring colour against the band behind it (sample)
  {
    const { ctx, p } = await mk(390, 844, true);
    await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
    await p.screenshot({ path: `${SHOTS}qa-focus-390-logo.png` });
    for (let i = 0; i < 3; i++) await p.keyboard.press('Tab');
    await p.screenshot({ path: `${SHOTS}qa-focus-390-hero-cta.png` });
    await ctx.close();
  }

  // ---------- Part 2b: mobile menu by keyboard ----------
  for (const [w, h, mobile] of [[390, 844, true], [768, 1024, false]]) {
    const { ctx, p } = await mk(w, h, mobile);
    await p.focus('.menu-toggle'); await p.keyboard.press('Enter');
    const st = await p.evaluate(() => ({ exp: document.querySelector('.menu-toggle').getAttribute('aria-expanded'), act: document.activeElement.textContent.trim(), visible: getComputedStyle(document.getElementById('site-nav')).display !== 'none' && document.getElementById('site-nav').getBoundingClientRect().height > 0 }));
    const items = [st.act];
    for (let i = 0; i < 6; i++) { await p.keyboard.press('Tab'); items.push(await p.evaluate(() => document.activeElement.textContent.trim())); }
    const allVisible = await p.evaluate(() => [...document.querySelectorAll('#site-nav a')].every((a) => { const r = a.getBoundingClientRect(); return r.height >= 44 && r.top >= 0 && r.bottom <= innerHeight; }));
    if (w === 390) await p.screenshot({ path: `${SHOTS}qa-menu-open-390.png` });
    await p.keyboard.press('Tab'); const after = await p.evaluate(() => (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent).trim().slice(0, 30));
    await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Escape');
    const st2 = await p.evaluate(() => ({ exp: document.querySelector('.menu-toggle').getAttribute('aria-expanded'), focusOnToggle: document.activeElement === document.querySelector('.menu-toggle'), navH: document.getElementById('site-nav').getBoundingClientRect().height }));
    out.push(`[P2 menu ${w}] Enter opens: expanded=${st.exp}, nav visible=${st.visible}, focus on "${st.act}"; items by Tab: ${items.join(' › ')} (${new Set(items).size}/7); all ≥44px and on screen: ${allVisible}; Tab after last → "${after}"; Esc: expanded=${st2.exp}, focus back on toggle=${st2.focusOnToggle}, nav height after close=${Math.round(st2.navH)}`);
    await ctx.close();
  }

  // ---------- Part 2c: in-page links land below the sticky header ----------
  for (const [w, h, mobile] of [[390, 844, true], [1440, 900, false]]) {
    const { ctx, p } = await mk(w, h, mobile); const res = [];
    const hrefs = await p.evaluate(() => [...document.querySelectorAll('#site-nav a[href^="#"]')].map((a) => a.getAttribute('href')));
    for (const href of hrefs) {
      await p.evaluate(() => window.scrollTo(0, 0));
      if (mobile) { await p.click('.menu-toggle'); }
      await p.click(`#site-nav a[href="${href}"]`);
      await p.waitForTimeout(100);
      const r = await p.evaluate((href) => { const s = document.querySelector(href); const hd = s.querySelector('h2') || s; const t = hd.getBoundingClientRect(); const hb = document.querySelector('.site-header').getBoundingClientRect().bottom; const bar = document.querySelector('.action-bar'); const bt = bar && getComputedStyle(bar).display !== 'none' ? bar.getBoundingClientRect().top : innerHeight; return { gap: Math.round(t.top - hb), below: t.top >= hb, above: t.bottom <= bt }; }, href);
      res.push(`${href} ${r.below && r.above ? 'ok' : 'HIDDEN'} (+${r.gap}px)`);
    }
    out.push(`[P2 anchors ${w}] ${res.join(', ')}`);
    await ctx.close();
  }

  // ---------- Part 2d: touch targets on mobile ----------
  {
    const { ctx, p } = await mk(390, 844, true);
    const small = await p.evaluate(() => [...document.querySelectorAll('a[href], button, [tabindex]')].filter((e) => { const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && !e.hidden && !e.closest('#site-nav') && !e.matches('.skip-link'); }).map((e) => { const r = e.getBoundingClientRect(); const inline = getComputedStyle(e).display === 'inline'; return { n: (e.getAttribute('aria-label') || e.textContent).replace(/\s+/g, ' ').trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height), inline, where: (e.closest('section, footer, header, nav') || {}).className }; }).filter((x) => x.w < 44 || x.h < 44));
    out.push(`[P2 targets 390] ${small.length} interactive elements under 44×44: ${small.map((s) => `${s.n} ${s.w}×${s.h}${s.inline ? ' (inline text link)' : ''} [${String(s.where).split(' ')[0]}]`).join(' | ') || 'none'}`);
    await ctx.close();
  }

  // ---------- Part 3: JS disabled ----------
  for (const [w, h, mobile] of [[360, 640, true], [1440, 900, false]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, javaScriptEnabled: false, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
    const p = await ctx.newPage(); await p.goto(URL); await ready(p);
    const r = await p.evaluate(() => {
      const de = document.documentElement;
      const invisible = [...document.querySelectorAll('main *, footer *, header *')].filter((e) => e.textContent.trim() && !e.children.length && !e.closest('[aria-hidden="true"], .visually-hidden, [hidden], .carousel__controls')).filter((e) => { const cs = getComputedStyle(e); const rr = e.getBoundingClientRect(); return cs.visibility === 'hidden' || cs.opacity === '0' || rr.height === 0; }).map((e) => e.textContent.trim().slice(0, 20));
      const nav = document.getElementById('site-nav'); const nr = nav.getBoundingClientRect();
      const toggle = document.querySelector('.menu-toggle');
      const arrows = [...document.querySelectorAll('.carousel__prev, .carousel__next')].filter((b) => getComputedStyle(b).display !== 'none').length;
      const tracks = [...document.querySelectorAll('.carousel__track')].map((t) => `${getComputedStyle(t).overflowX}:${t.scrollWidth > t.clientWidth ? 'scrolls' : 'fits'}`);
      return { jsClass: de.classList.contains('js'), invisible, navVisible: nr.height > 0 && getComputedStyle(nav).display !== 'none', navLinks: nav.querySelectorAll('a').length, toggleShown: getComputedStyle(toggle).display !== 'none', arrows, tracks, sw: de.scrollWidth, cw: de.clientWidth, h: de.scrollHeight };
    });
    // anchors without JS
    await p.click('#site-nav a[href="#contact"]'); await p.waitForTimeout(100);
    const land = await p.evaluate(() => ({ hash: location.hash, top: Math.round(document.querySelector('#contact h2').getBoundingClientRect().top), hb: Math.round(document.querySelector('.site-header').getBoundingClientRect().bottom) }));
    await p.evaluate(() => window.scrollTo(0, 0));
    await p.screenshot({ path: `${SHOTS}qa-nojs-${w}.png`, fullPage: true });
    out.push(`[P3 no-JS ${w}] html.js=${r.jsClass}; nav visible=${r.navVisible} (${r.navLinks} links); menu button shown=${r.toggleShown}; carousel arrows shown=${r.arrows}; tracks ${r.tracks.join(', ')}; text hidden: ${r.invisible.length ? r.invisible.join(', ') : 'none'}; overflow ${r.sw}/${r.cw}; #contact click → ${land.hash}, heading top ${land.top} vs header bottom ${land.hb}`);
    await ctx.close();
  }

  // ---------- Part 4: zoom (CSS viewport 640 and 320, desktop) and text-only 200 % ----------
  const layoutScan = (p) => p.evaluate(() => {
    const de = document.documentElement; const out = [];
    if (de.scrollWidth > de.clientWidth + 1) out.push(`h-scroll ${de.scrollWidth}/${de.clientWidth}`);
    const vis = (e) => { const cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && e.getBoundingClientRect().width > 0; };
    // text sticking out of its own box or clipped by an overflow:hidden ancestor
    const leaves = [...document.querySelectorAll('h1, h2, h3, p, li, a, button, th, td, dt, dd, span, address')].filter((e) => vis(e) && !e.closest('[aria-hidden="true"], .visually-hidden, .carousel__track, .service-list, .skip-link') && [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()));
    for (const e of leaves) {
      const rg = document.createRange(); rg.selectNodeContents(e); const tr = rg.getBoundingClientRect(); const br = e.getBoundingClientRect();
      if (tr.right > de.clientWidth + 1 || tr.left < -1) out.push(`off-screen text: ${e.textContent.trim().slice(0, 24)}`);
      for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (/(hidden|clip)/.test(cs.overflowX + cs.overflowY)) { const ar = a.getBoundingClientRect(); if (tr.right > ar.right + 1 || tr.bottom > ar.bottom + 1 || tr.left < ar.left - 1) out.push(`clipped text: "${e.textContent.trim().slice(0, 24)}" by .${String(a.className).split(' ')[0]}`); break; } }
    }
    // overlapping text boxes (different leaves, not nested)
    const boxes = leaves.map((e) => { const rg = document.createRange(); rg.selectNodeContents(e); return [e, [...rg.getClientRects()].filter((r) => r.width > 2 && r.height > 2)]; });
    let n = 0;
    for (let i = 0; i < boxes.length && n < 8; i++) for (let j = i + 1; j < boxes.length && n < 8; j++) {
      const [a, ra] = boxes[i], [b, rb] = boxes[j]; if (a.contains(b) || b.contains(a)) continue;
      if (getComputedStyle(a).position === 'fixed' || getComputedStyle(b).position === 'fixed' || a.closest('.site-header, .action-bar') || b.closest('.site-header, .action-bar')) continue;
      const hit = ra.some((x) => rb.some((y) => Math.min(x.right, y.right) - Math.max(x.left, y.left) > 3 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 3));
      if (hit) { out.push(`overlap: "${a.textContent.trim().slice(0, 18)}" × "${b.textContent.trim().slice(0, 18)}"`); n++; }
    }
    const btns = [...document.querySelectorAll('.btn, .menu-toggle, .btn-line')].filter(vis).filter((b) => { const r = b.getBoundingClientRect(); return r.right > de.clientWidth + 1 || r.left < -1; }).map((b) => b.textContent.trim().slice(0, 20));
    if (btns.length) out.push(`buttons cut: ${btns.join(', ')}`);
    return [...new Set(out)];
  });
  for (const [label, w, h, css] of [['zoom200 (1280→640)', 640, 400, null], ['zoom400 (1280→320)', 320, 200, null], ['text200 390', 390, 844, 'html{font-size:200% !important}'], ['text200 1440', 1440, 900, 'html{font-size:200% !important}'], ['normal 390', 390, 844, null], ['normal 1024', 1024, 768, null], ['normal 1440', 1440, 900, null]]) {
    const { ctx, p } = await mk(w, h, false);
    if (css) { await p.addStyleTag({ content: css }); await p.waitForTimeout(100); }
    const r = await layoutScan(p);
    const file = label.replace(/[^a-z0-9]+/gi, '-').replace(/-$/, '');
    if (!label.startsWith('normal')) await p.screenshot({ path: `${SHOTS}qa-${file}.png`, fullPage: true });
    out.push(`[P4 ${label}] ${r.length ? r.join(' | ') : 'no h-scroll, no clipped/overlapping text, no lost buttons'}`);
    await ctx.close();
  }
  return out.join('\n');
}
