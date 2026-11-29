// Task 7G diagnostics (not a check): reproduce the 7C-2 blob-girl hero capture and log the state at every shot.
// Run with Playwright MCP: browser_run_code_unsafe { filename: "for-claude/scripts/7g-blob-girl-debug.playwright.js" }
// Needs the local server on http://127.0.0.1:8123/. Writes PNGs to for-claude/screenshots/7g-debug/.
async (page) => {
  const BASE = 'http://127.0.0.1:8123/';
  const OUT = 'C:/Users/hp/Desktop/dente web/for-claude/screenshots/7g-debug/';
  const RUN = Date.now().toString(36);
  const browser = page.context().browser();
  const log = [];
  const TEXT_OFF = '.hero, .hero * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; } .hero svg { visibility: hidden !important; } .site-header, .action-bar { visibility: hidden !important; }';
  const BLOBS_OFF = '.hero::before, .hero__inner::after, .hero__media::before, .hero__media .photo::before { display: none !important; }';

  const state = (p) => p.evaluate(async () => {
    const img = document.querySelector('.hero .photo img:not([data-decor])');
    let decoded = 'pending';
    await Promise.race([img.decode().then(() => { decoded = 'resolved'; }, (e) => { decoded = 'rejected ' + e.name; }), new Promise((r) => setTimeout(r, 300))]);
    const r = img.getBoundingClientRect();
    return {
      currentSrc: img.currentSrc.split('/').pop(), naturalWidth: img.naturalWidth, complete: img.complete, decoded,
      box: [r.left, r.top, r.width, r.height].map((v) => +v.toFixed(2)).join(','),
      dpr: devicePixelRatio, scrollY, innerW: innerWidth, innerH: innerHeight,
      vv: visualViewport ? `${visualViewport.width}x${visualViewport.height}@${visualViewport.scale}` : '-',
      heroH: +document.querySelector('.hero').getBoundingClientRect().height.toFixed(2),
      docH: document.documentElement.scrollHeight,
      res: performance.getEntriesByType('resource').filter((e) => /\.(webp|png|jpe?g|woff2?|ttf)(\?|$)/.test(e.name) || /fonts\./.test(e.name)).map((e) => e.name.split('/').pop() + '@' + Math.round(e.responseEnd)),
      now: Math.round(performance.now()),
    };
  });

  const diffPair = (p, a, b, girl, heroW) => p.evaluate(async ({ a, b, girl, heroW }) => {
    const load = async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data }; };
    const A = await load(a), B = await load(b), k = A.w / heroW;
    const out = document.createElement('canvas'); out.width = A.w; out.height = A.h; const og = out.getContext('2d'); const od = og.createImageData(A.w, A.h);
    let total = 0, inGirl = 0;
    const gx0 = girl.x * k, gy0 = girl.y * k, gx1 = (girl.x + girl.w) * k, gy1 = (girl.y + girl.h) * k;
    for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) {
      const i = (y * A.w + x) * 4; const d = Math.abs(A.d[i] - B.d[i]) + Math.abs(A.d[i + 1] - B.d[i + 1]) + Math.abs(A.d[i + 2] - B.d[i + 2]);
      const hit = d > 6; if (hit) { total++; if (x >= gx0 && x < gx1 && y >= gy0 && y < gy1) inGirl++; }
      od.data[i] = hit ? 255 : A.d[i] * 0.3 + 178; od.data[i + 1] = hit ? 0 : A.d[i + 1] * 0.3 + 178; od.data[i + 2] = hit ? 0 : A.d[i + 2] * 0.3 + 178; od.data[i + 3] = 255;
    }
    og.putImageData(od, 0, 0);
    return { sameSize: A.w === B.w && A.h === B.h, size: `${A.w}x${A.h} vs ${B.w}x${B.h}`, total, inGirl, png: out.toDataURL('image/png').split(',')[1] };
  }, { a, b, girl, heroW });

  const saveB64 = async (b64, name) => {
    const c = await browser.newContext({ viewport: { width: 800, height: 600 } });
    const q = await c.newPage();
    await q.setContent(`<html><body style="margin:0"><img id="i" src="data:image/png;base64,${b64}"></body></html>`);
    await q.evaluate(() => document.getElementById('i').decode());
    await q.locator('#i').screenshot({ path: OUT + name });
    await c.close();
  };

  for (const [w, hgt] of [[740, 360], [390, 740], [360, 740]]) {
    const tag = `${w}x${hgt}`;
    const ctx = await browser.newContext({ viewport: { width: w, height: hgt }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    const t0 = Date.now(); const reqs = [];
    p.on('requestfinished', (r) => { const u = r.url(); if (/\.(webp|png|jpe?g|woff2?|ttf|css)(\?|$)/.test(u) || /fonts\./.test(u)) reqs.push({ u: u.split('/').pop().slice(0, 60), t: Date.now() - t0 }); });
    await p.goto(BASE);
    await p.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('.hero img')) await i.decode().catch(() => {}); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 400)))); });
    const t = await p.evaluate(() => { const hb = document.querySelector('.hero').getBoundingClientRect(); const r = document.querySelector('.hero .photo img:not([data-decor])').getBoundingClientRect(); return { girl: { x: r.left - hb.left, y: r.top - hb.top, w: r.width, h: r.height }, heroW: hb.width }; });
    await p.addStyleTag({ content: TEXT_OFF }); await p.waitForTimeout(50);
    const shots = {};
    // same heroShot as the check (stable loop), plus the full state before and after every screenshot call
    const heroShot = async (name) => {
      const b = await p.evaluate(() => { window.scrollTo(0, 0); const r = document.querySelector('.hero').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, tall: r.bottom > innerHeight }; });
      let prev = null, tries = 0; const per = [];
      for (let i = 0; i < 6; i++) {
        const before = await state(p); const tb = Date.now() - t0;
        const cur = (await p.screenshot({ clip: { x: b.x, y: b.y, width: b.w, height: b.h }, fullPage: b.tall })).toString('base64');
        const after = await state(p); tries++;
        per.push({ try: i + 1, tBefore: tb, tAfter: Date.now() - t0, before, after, sameAsPrev: cur === prev, len: cur.length });
        if (cur === prev) break;
        prev = cur;
      }
      shots[name] = prev;
      log.push({ size: tag, shot: name, clip: b, tries, per });
      await saveB64(prev, `${RUN}-${tag}-${name}.png`);
    };
    await heroShot('on');
    await p.addStyleTag({ content: '.hero__media .photo::before { display: none !important; }' }); await p.waitForTimeout(50);
    await heroShot('mainoff');
    await p.addStyleTag({ content: BLOBS_OFF }); await p.waitForTimeout(50);
    await heroShot('off');
    for (const [a, b] of [['on', 'mainoff'], ['mainoff', 'off']]) {
      const d = await diffPair(p, shots[a], shots[b], t.girl, t.heroW);
      await saveB64(d.png, `${RUN}-${tag}-diff-${a}-vs-${b}.png`);
      log.push({ size: tag, diff: `${a} vs ${b}`, sameSize: d.sameSize, dims: d.size, diffPx: d.total, diffPxInGirlBox: d.inGirl });
    }
    log.push({ size: tag, requestsFinished: reqs });
    await ctx.close();
  }
  return JSON.stringify({ run: RUN, log }, null, 1);
}
