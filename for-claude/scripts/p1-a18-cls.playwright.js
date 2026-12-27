// Task P1-A18: layout shift while a page loads, at 740x360 and 360x640, on a fast and a slow network, empty cache, 6 runs each.
// Names what moved. Reads for-claude/scratch/p1-a18-cls.json = { "sites": ["t10-before-release"], "pages": [""], "runs": 6,
//   "sizes": [[740, 360], [360, 640]] }. "delay" (ms, optional): the web fonts are held back that long, so the swap is certain.
// Usage (p1-a18-serve.mjs on 8130): browser_run_code_unsafe { filename: "for-claude/scripts/p1-a18-cls.playwright.js" }
async (page) => {
  const BASE = 'http://127.0.0.1:8130/';
  const cfg = await (await page.request.get(`${BASE}p1-a18-cls.json`)).json();
  const browser = page.context().browser(), out = [];
  for (const site of cfg.sites) for (const path of cfg.pages) for (const [w, h] of cfg.sizes) for (const net of ['fast', 'slow']) {
    const values = [], moved = new Map(); let swaps = 0;
    for (let n = 0; n < cfg.runs; n++) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
      const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
      await cdp.send('Network.enable');
      if (net === 'slow') await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 562.5, downloadThroughput: 1474.56 * 1024 / 8, uploadThroughput: 675 * 1024 / 8 });
      if (cfg.delay) await p.route(/\.woff2/, async (r) => { await new Promise((ok) => setTimeout(ok, cfg.delay)); await r.continue(); });
      await p.addInitScript(() => {
        window.__s = []; window.__fcp = 0; window.__fonts = 0;
        const name = (x) => { const e = x?.nodeType === 3 ? x.parentElement : x; return e ? `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ')[0]}` : '?'; };
        new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__s.push([e.value, e.sources.map((s) => `${name(s.node)} ${Math.round(s.previousRect.x)},${Math.round(s.previousRect.y)} ${Math.round(s.previousRect.width)}x${Math.round(s.previousRect.height)} > ${Math.round(s.currentRect.x)},${Math.round(s.currentRect.y)} ${Math.round(s.currentRect.width)}x${Math.round(s.currentRect.height)}`)]); }).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
        document.fonts.addEventListener('loadingdone', () => { window.__fonts = performance.now(); });
      });
      await p.goto(`${BASE}${site}/${path}`, { waitUntil: 'load', timeout: 120000 });
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(net === 'slow' || cfg.delay ? 1500 : 600);
      const r = await p.evaluate(() => ({ s: window.__s, fcp: window.__fcp, fonts: window.__fonts }));
      values.push(r.s.reduce((sum, [v]) => sum + v, 0));
      if (r.fonts > r.fcp) swaps++;                 // the fonts came after the first paint, so the text really changed fonts
      for (const [, src] of r.s) for (const x of src) moved.set(x, (moved.get(x) ?? 0) + 1);
      await ctx.close();
    }
    out.push(`${site}/${path} ${w}x${h} ${net}: ${values.map((v) => v.toFixed(4)).join(' / ')}  (fonts after the first paint in ${swaps} of ${cfg.runs})`);
    for (const [x, n] of [...moved].slice(0, 8)) out.push(`    ${n}x ${x}`);
  }
  return out.join('\n');
}
