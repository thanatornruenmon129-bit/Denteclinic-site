async (page) => {
  // P2-A8: speed. 1. first view of the page before and after on a phone (slow 4G as in p1-a18-perf, processor 4x slower, 5 runs each, in turn);
  // 2. pictures per second of the girl at 390 with the processor 4x slower, in every pose. Servers: serve.mjs 8123 (dist/) and p1-a18-serve.mjs on 8130 (compresses as a real host does)
  // with copies of the site before and after in for-claude/scratch/p2-a8-before/ and p2-a8-after/.
  const browser = page.context().browser(), out = [], med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, got = {};
  const first = async (name, base) => {
    const ctx = await browser.newContext(phone), p = await ctx.newPage(), c = await ctx.newCDPSession(p); let kb = 0; await c.send('Network.enable'); c.on('Network.loadingFinished', (e) => { kb += e.encodedDataLength / 1024; });
    await c.send('Network.emulateNetworkConditions', { offline: false, latency: 562.5, downloadThroughput: 1474.56 * 128, uploadThroughput: 675 * 128 }); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.addInitScript(() => { window.__m = { lcp: 0, fcp: 0, cls: 0, what: '' }; new PerformanceObserver((l) => l.getEntries().forEach((e) => { __m.lcp = e.startTime; __m.what = (e.element?.className?.baseVal ?? e.element?.className) || e.element?.tagName; })).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.name === 'first-contentful-paint') __m.fcp = e.startTime; })).observe({ type: 'paint', buffered: true }); new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) __m.cls += e.value; })).observe({ type: 'layout-shift', buffered: true }); });
    await p.goto(`${base}services/pediatric-dentistry/index.html`, { waitUntil: 'load', timeout: 60000 }); const load = await p.evaluate(() => performance.timing.loadEventStart - performance.timing.navigationStart); const at = Math.round(kb);
    await p.waitForTimeout(700); const still = await p.evaluate(() => { const i = document.querySelector('.kid__still'); return i ? Math.round(performance.getEntriesByName(i.currentSrc)[0]?.responseEnd ?? 0) : null; });
    (got[name] ??= []).push({ ...(await p.evaluate(() => __m)), load, kb: at, still }); await ctx.close();
  };
  for (let i = 0; i < 5; i += 1) { await first('before', 'http://127.0.0.1:8130/p2-a8-before/'); await first('after', 'http://127.0.0.1:8130/p2-a8-after/'); }
  for (const [n, l] of Object.entries(got)) out.push(`${n}: first paint ${med(l.map((x) => x.fcp)).toFixed(0)} ms, largest ${med(l.map((x) => x.lcp)).toFixed(0)} ms (${l[0].what}), loaded ${med(l.map((x) => x.load))} ms, ${l[0].kb} KB, shift ${Math.max(...l.map((x) => x.cls)).toFixed(4)}${l[0].still ? `, picture of the girl there at ${med(l.map((x) => x.still))} ms` : ''}`);
  for (const [w, h, s, m, rate] of [[390, 844, 3, true, 4], [1522, 860, 1, false, 4]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: s, isMobile: m, hasTouch: m }), p = await ctx.newPage(), c = await ctx.newCDPSession(p);
    await p.goto('http://127.0.0.1:8123/services/pediatric-dentistry/index.html'); await p.waitForSelector('.kid.is-live', { timeout: 60000 }); await c.send('Emulation.setCPUThrottlingRate', { rate }); await p.waitForTimeout(800);
    const r = []; for (let i = 0; i < 6; i += 1) r.push(await p.evaluate(async () => { document.querySelector('.kid__press').click(); const f = document.querySelector('.kid').friend, a = f.frames(), t = performance.now(); let worst = 0, last = t; const e = t + 2000; await new Promise((q) => { const k = (n) => { worst = Math.max(worst, n - last); last = n; if (n < e) requestAnimationFrame(k); else q(); }; requestAnimationFrame(k); }); return `${f.girl.mode()} ${((f.frames() - a) / (performance.now() - t) * 1000).toFixed(0)} (longest gap ${worst.toFixed(0)} ms)`; }));
    out.push(`${w} at ${rate}x: ${r.join(', ')}; ratio ${await p.evaluate(() => document.querySelector('.kid').friend.ratio().toFixed(2))}; visible ${await p.evaluate(() => document.visibilityState)}`); await ctx.close();
  }
  return out.join('\n');
}
