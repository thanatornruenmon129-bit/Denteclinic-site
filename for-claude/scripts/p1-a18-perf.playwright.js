// Task P1-A18: speed of a site in for-claude/scratch/, phone size, slow 4G (Lighthouse's values: 562.5 ms, 1474.56 / 675 kbit/s),
// 4x slower CPU, empty cache, 3 runs. First visit = until the network has been quiet for 2 s; "scrolled" = after going down the
// whole page, so that the late images count too.
// Usage (p1-a18-serve.mjs on 8130): browser_run_code_unsafe with filename; the sites and pages are read from
//   for-claude/scratch/p1-a18-perf.json = { "sites": ["t10-before-release"], "pages": ["", "faq/"], "runs": 3, "scales": [2, 3] }
async (page) => {
  const BASE = 'http://127.0.0.1:8130/';
  const cfg = await (await page.request.get(`${BASE}p1-a18-perf.json`)).json();
  const browser = page.context().browser(), out = [];
  const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  for (const site of cfg.sites) for (const path of cfg.pages) for (const scale of cfg.scales) {
    const runs = [];
    let list = [];
    for (let n = 0; n < cfg.runs; n++) {
      const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: scale, isMobile: true, hasTouch: true });
      const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
      const reqs = new Map(); let last = Date.now();
      cdp.on('Network.requestWillBeSent', (e) => { if (!e.request.url.startsWith('data:')) { reqs.set(e.requestId, { url: e.request.url, bytes: 0 }); last = Date.now(); } });
      cdp.on('Network.loadingFinished', (e) => { const r = reqs.get(e.requestId); if (r) r.bytes = e.encodedDataLength; last = Date.now(); });
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 562.5, downloadThroughput: 1474.56 * 1024 / 8, uploadThroughput: 675 * 1024 / 8 });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await p.addInitScript(() => {
        window.__m = { lcp: 0, what: '', cls: 0, fcp: 0 };
        new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__m.lcp = e.startTime; window.__m.what = e.element ? `${e.element.tagName.toLowerCase()}.${e.element.className}` : e.url; } }).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__m.fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
      });
      await p.goto(`${BASE}${site}/${path}`, { waitUntil: 'load', timeout: 120000 });
      while (Date.now() - last < 2000) await p.waitForTimeout(200);
      const m = await p.evaluate(() => window.__m);
      const total = () => [...reqs.values()].reduce((s, r) => s + r.bytes, 0) / 1024;
      const first = { kb: total(), n: reqs.size };
      list = [...reqs.values()].map((r) => `${(r.bytes / 1024).toFixed(1).padStart(6)} ${r.url.replace(BASE, '')}`);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      const h = await p.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < h; y += 500) { await p.evaluate((t) => scrollTo(0, t), y); await p.waitForTimeout(60); }
      while (Date.now() - last < 1500) await p.waitForTimeout(200);
      const cls = await p.evaluate(() => window.__m.cls);
      runs.push({ ...m, ...first, allKb: total(), allN: reqs.size, clsAll: cls });
      await ctx.close();
    }
    const f = (k, d = 0) => runs.map((r) => r[k].toFixed(d)).join(' / ');
    out.push(`${site}/${path} @${scale}: LCP ms ${f('lcp')} (median ${median(runs.map((r) => r.lcp)).toFixed(0)}, ${runs[0].what}); FCP ${f('fcp')}; shift ${f('cls', 4)}; first visit ${f('kb')} KB, ${f('n')} requests; scrolled ${f('allKb')} KB, ${f('allN')} requests, shift ${f('clsAll', 4)}`);
    if (cfg.list) out.push(...list);
  }
  return out.join('\n');
}
