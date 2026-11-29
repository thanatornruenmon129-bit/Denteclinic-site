// Task 7G diagnostics, part 2 (not a check). Hypothesis: a full-page capture re-lays the page out in a different
// viewport, the hero <img> re-selects its srcset candidate, and a shot can paint the girl from another file.
// Method: same CSS state, N repeated full-page captures per size; an in-page log records every window resize,
// DPR change and hero img load (currentSrc) during each capture; the girl box of every shot is compared with shot 1.
// Run with Playwright MCP: browser_run_code_unsafe { filename: "for-claude/scripts/7g-blob-girl-debug2.playwright.js" }
async (page) => {
  const BASE = 'http://127.0.0.1:8123/';
  const OUT = 'C:/Users/hp/Desktop/dente web/for-claude/screenshots/7g-debug/';
  const RUN = Date.now().toString(36);
  const N = 8;
  const browser = page.context().browser();
  const TEXT_OFF = '.hero, .hero * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; } .hero svg { visibility: hidden !important; } .site-header, .action-bar { visibility: hidden !important; }';
  const out = [];
  for (const [w, hgt] of [[740, 360], [390, 740], [360, 740]]) {
    const tag = `${w}x${hgt}`;
    const ctx = await browser.newContext({ viewport: { width: w, height: hgt }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    const net = []; p.on('request', (r) => { if (/hero-\d+\.webp/.test(r.url())) net.push(r.url().split('/').pop()); });
    await p.goto(BASE);
    await p.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('.hero img')) await i.decode().catch(() => {}); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 400)))); });
    await p.evaluate(() => {
      window.__ev = [];
      const img = document.querySelector('.hero .photo img:not([data-decor])');
      img.addEventListener('load', () => window.__ev.push(`img-load ${img.currentSrc.split('/').pop()} nw=${img.naturalWidth}`));
      addEventListener('resize', () => window.__ev.push(`resize ${innerWidth}x${innerHeight} dpr=${devicePixelRatio} src=${img.currentSrc.split('/').pop()}`));
    });
    await p.addStyleTag({ content: TEXT_OFF }); await p.waitForTimeout(50);
    const b = await p.evaluate(() => { const r = document.querySelector('.hero').getBoundingClientRect(); const g = document.querySelector('.hero .photo img:not([data-decor])').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, tall: r.bottom > innerHeight, girl: { x: g.left - r.left, y: g.top - r.top, w: g.width, h: g.height } }; });
    const shots = [];
    for (let i = 0; i < N; i++) {
      const n0 = net.length;
      await p.evaluate(() => { window.__ev.length = 0; });
      const buf = await p.screenshot({ clip: { x: b.x, y: b.y, width: b.w, height: b.h }, fullPage: b.tall });
      const ev = await p.evaluate(() => window.__ev.slice());
      await p.waitForTimeout(300);
      const evLate = await p.evaluate(() => window.__ev.slice());
      shots.push({ b64: buf.toString('base64'), ev, evLate: evLate.slice(ev.length), net: net.slice(n0) });
    }
    // girl-box pixel difference of every shot against shot 1 (same CSS state: any difference is the capture itself)
    const diffs = await p.evaluate(async ({ list, girl, heroW }) => {
      const load = async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data }; };
      const imgs = []; for (const s of list) imgs.push(await load(s));
      const A = imgs[0], k = A.w / heroW;
      const x0 = Math.floor(girl.x * k), y0 = Math.floor(girl.y * k), x1 = Math.ceil((girl.x + girl.w) * k), y1 = Math.min(A.h, Math.ceil((girl.y + girl.h) * k));
      return imgs.map((B) => { let n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * A.w + x) * 4; if (Math.abs(A.d[i] - B.d[i]) + Math.abs(A.d[i + 1] - B.d[i + 1]) + Math.abs(A.d[i + 2] - B.d[i + 2]) > 6) n++; } return n; });
    }, { list: shots.map((s) => s.b64), girl: b.girl, heroW: b.w });
    let saved = false;
    shots.forEach((s, i) => {
      out.push(`${tag} shot ${i + 1}: girl-box px differing from shot 1 = ${diffs[i]} | hero requests during: [${s.net.join(', ')}] | in-page events during capture: [${s.ev.join(' ; ')}] | within 300ms after: [${s.evLate.join(' ; ')}]`);
    });
    // save the first shot that differs, next to shot 1, for the record
    const bad = diffs.findIndex((d) => d > 0);
    if (bad > 0) {
      for (const [idx, name] of [[0, 'shot1'], [bad, `shot${bad + 1}-differs`]]) {
        const c = await browser.newContext({ viewport: { width: 800, height: 600 } }); const q = await c.newPage();
        await q.setContent(`<html><body style="margin:0"><img id="i" src="data:image/png;base64,${shots[idx].b64}"></body></html>`);
        await q.evaluate(() => document.getElementById('i').decode()); await q.locator('#i').screenshot({ path: `${OUT}${RUN}-repeat-${tag}-${name}.png` }); await c.close();
      }
      saved = true;
    }
    out.push(`${tag}: ${saved ? 'saved shot1 + first differing shot' : 'all shots identical in the girl box'}`);
    await ctx.close();
  }
  return `run ${RUN}\n` + out.join('\n');
}
