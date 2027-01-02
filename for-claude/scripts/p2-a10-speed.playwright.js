async (page) => {
  // P2-A10: the first view of /services/braces/ or /services/crowns/ (the name in for-claude/scratch/p2-a10/only.txt) before and after, on a phone (slow 4G as in p1-a18-perf, processor 4x slower), in turn, 5 runs each,
  // one after the other so they do not slow each other; the header and the other pages, point by point: p2-a10-same.playwright.js. Server: p1-a18-serve.mjs on 8130, with the site
  // before in for-claude/scratch/p2-a10/before/ and after in for-claude/scratch/p2-a10/after/.
  const browser = page.context().browser(), out = [], med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)], got = {}, B = 'http://127.0.0.1:8130/p2-a10/';
  const NAMES = ['before', 'after'], id = /crowns/.test(await (await page.context().request.get(`${B}only.txt`)).text()) ? 'crowns' : 'braces';
  for (let i = 0; i < 5; i += 1) for (const name of NAMES) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }), p = await ctx.newPage(), c = await ctx.newCDPSession(p);
    await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 562.5, downloadThroughput: 1474.56 * 128, uploadThroughput: 675 * 128 }); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.addInitScript(() => { window.__m = { fcp: 0, cls: 0 }; const on = (type, fn) => new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true }); on('paint', (e) => { if (e.name === 'first-contentful-paint') __m.fcp = e.startTime; }); on('layout-shift', (e) => { if (!e.hadRecentInput) __m.cls += e.value; }); });
    await p.goto(`${B}${name}/services/${id}/index.html`, { waitUntil: 'load', timeout: 60000 });
    // the still picture of the model is there; the model is asked for (after the page has loaded)
    if (id === 'crowns' && name === 'before') await p.waitForTimeout(500);   // it had no model
    else await p.waitForFunction((n) => performance.getEntriesByType('resource').some((e) => e.name.includes(`${n}-model`) && e.responseEnd) && performance.getEntriesByType('resource').some((e) => e.name.includes('three.min')), id, { timeout: 30000, polling: 100 });
    (got[name] ??= []).push(await p.evaluate((n) => { const r = performance.getEntriesByType('resource'); return { ...__m, load: performance.timing.loadEventStart - performance.timing.navigationStart, still: r.find((e) => e.name.includes(`${n}-model`))?.responseEnd ?? NaN, model: r.find((e) => e.name.includes('three.min'))?.startTime ?? NaN, files: r.filter((e) => e.startTime < performance.timing.loadEventStart - performance.timing.navigationStart).length }; }, id)); await ctx.close();
  }
  for (const [n, l] of Object.entries(got)) out.push(`${n}: first paint ${med(l.map((x) => x.fcp)).toFixed(0)} ms, still picture there ${med(l.map((x) => x.still)).toFixed(0)} ms, loaded ${med(l.map((x) => x.load))} ms, model asked for ${med(l.map((x) => x.model)).toFixed(0)} ms, ${l[0].files} files before that, shift ${Math.max(...l.map((x) => x.cls)).toFixed(4)}`);
  return out.join('\n');
}
