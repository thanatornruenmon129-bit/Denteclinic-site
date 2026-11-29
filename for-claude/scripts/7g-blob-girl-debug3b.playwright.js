// Task 7G diagnostics, part 3b (not a check): as part 3, but the forced img also gets the sizes a 6x6 viewport gives (calc(100vw - 32px) < 0), i.e. the state seen mid-capture (img-load hero-480 nw=0).
// observed blob-girl failures (740x360 ~633k px, 390x740 ~157k px, 360x740 ~130k px)?
// Two shots, same CSS, text hidden: A = page as settled; B = the same img forced to hero-480.webp (srcset pinned in
// the test page only). Counted exactly as the check counts girlHits (every px in the girl box, opaque-mask, diff > 6).
async (page) => {
  const BASE = 'http://127.0.0.1:8123/';
  const OUT = 'C:/Users/hp/Desktop/dente web/for-claude/screenshots/7g-debug/';
  const browser = page.context().browser();
  const TEXT_OFF = '.hero, .hero * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; } .hero svg { visibility: hidden !important; } .site-header, .action-bar { visibility: hidden !important; }';
  const res = [];
  for (const [w, hgt] of [[740, 360], [390, 740], [360, 740]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: hgt }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage(); await p.goto(BASE);
    await p.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('.hero img')) await i.decode().catch(() => {}); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 400)))); });
    await p.addStyleTag({ content: TEXT_OFF }); await p.waitForTimeout(50);
    // viewport tall enough for the whole hero: a plain clip, no full-page capture (no 6x6 resize, no srcset swap)
    const b0 = await p.evaluate(() => { const r = document.querySelector('.hero').getBoundingClientRect(); return { y: r.top, h: r.height }; });
    await p.setViewportSize({ width: w, height: Math.ceil(b0.y + b0.h) + 1 });
    await p.waitForTimeout(300);
    const geo = () => p.evaluate(() => { const r = document.querySelector('.hero').getBoundingClientRect(); const img = document.querySelector('.hero .photo img:not([data-decor])'); const g = img.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, src: img.currentSrc.split('/').pop(), girl: { x: g.left - r.left, y: g.top - r.top, w: g.width, h: g.height } }; });
    const b = await geo();
    const A = (await p.screenshot({ clip: { x: b.x, y: b.y, width: b.w, height: b.h } })).toString('base64');
    await p.evaluate(async () => { const img = document.querySelector('.hero .photo img:not([data-decor])'); img.sizes = 'calc(6px - 32px)'; img.srcset = 'assets/img/hero-480.webp 480w'; await new Promise((r) => (img.complete ? r() : img.addEventListener('load', r, { once: true }))); window.__nw = img.naturalWidth; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); });
    const b2 = await geo();
    const B = (await p.screenshot({ clip: { x: b.x, y: b.y, width: b.w, height: b.h } })).toString('base64');
    await p.evaluate(async () => { const img = document.querySelector('.hero .photo img:not([data-decor])'); img.removeAttribute('sizes'); img.sizes = '(min-width: 1296px) 584px, (min-width: 1024px) calc(50vw - 64px), (min-width: 768px) calc(50vw - 44px), calc(100vw - 32px)'; img.srcset = 'assets/img/hero-480.webp 480w, assets/img/hero-768.webp 768w, assets/img/hero-1024.webp 1024w, assets/img/hero-1440.webp 1440w'; await new Promise((r) => setTimeout(r, 300)); await img.decode(); });
    const r = await p.evaluate(async ({ A, B, t }) => {
      const load = async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data }; };
      const P = await load(A), Q = await load(B), k = P.w / t.w;
      const img = document.querySelector('.hero .photo img:not([data-decor])'); const gc = document.createElement('canvas'); gc.width = img.naturalWidth; gc.height = img.naturalHeight;
      const gg = gc.getContext('2d'); gg.drawImage(img, 0, 0); const gd = gg.getImageData(0, 0, gc.width, gc.height).data, gk = gc.width / t.girl.w;
      const opaque = (ix, iy) => [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5], [4, 4], [-4, 4], [4, -4], [-4, -4]].every(([dx, dy]) => { const a = ix + dx, b = iy + dy; return a >= 0 && b >= 0 && a < gc.width && b < gc.height && gd[(b * gc.width + a) * 4 + 3] >= 250; });
      let hits = 0; const g = t.girl;
      const x0 = Math.max(0, Math.floor(g.x * k)), y0 = Math.max(0, Math.floor(g.y * k)), x1 = Math.min(P.w, Math.ceil((g.x + g.w) * k)), y1 = Math.min(P.h, Math.ceil((g.y + g.h) * k));
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * P.w + x) * 4; const ix = Math.floor((x / k - g.x) * gk), iy = Math.floor((y / k - g.y) * gk); if (opaque(ix, iy) && Math.abs(P.d[i] - Q.d[i]) + Math.abs(P.d[i + 1] - Q.d[i + 1]) + Math.abs(P.d[i + 2] - Q.d[i + 2]) > 6) hits++; }
      return { hits, src: img.currentSrc.split('/').pop() };
    }, { A, B, t: b });
    res.push(`${w}x${hgt}: settled file ${b.src} vs forced ${b2.src} with sizes of a 6px viewport -> girlHits-equivalent ${r.hits} px (box unchanged: ${JSON.stringify(b.girl) === JSON.stringify(b2.girl)}; forced naturalWidth ${await p.evaluate(() => window.__nw)})`);
    for (const [b64, name] of [[A, `${b.src}`], [B, 'forced-hero-480-sizes-6px']]) {
      const c = await browser.newContext({ viewport: { width: 800, height: 600 } }); const q = await c.newPage();
      await q.setContent(`<html><body style="margin:0"><img id="i" src="data:image/png;base64,${b64}"></body></html>`);
      await q.evaluate(() => document.getElementById('i').decode()); await q.locator('#i').screenshot({ path: `${OUT}part3-${w}x${hgt}-${name}.png` }); await c.close();
    }
    await ctx.close();
  }
  return res.join('\n');
}
