async (page) => {
  // P2-A1: does the model slow the first view? /services/braces/ before (8127, an older build) and after (8123), phone, slow line (1.6 Mbit/s, 150 ms) and a
  // processor four times slower, 11 loads each in turn. Also the bytes before and after the load event.
  const b = page.context().browser(), got = { before: [], after: [] };
  const run = async (name, port) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), p = await c.newPage(), cdp = await c.newCDPSession(p);
    await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.addInitScript(() => { window.lcp = 0; window.shift = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.shift += e.value; })).observe({ type: 'layout-shift', buffered: true }); });
    await p.goto(`http://127.0.0.1:${port}/services/braces/index.html`); await p.waitForTimeout(400);
    got[name].push(await p.evaluate(() => [performance.getEntriesByName('first-contentful-paint')[0].startTime, window.lcp, window.shift, performance.timing.loadEventEnd - performance.timing.navigationStart])); await c.close();
  };
  for (let i = 0; i < 11; i += 1) { await run('before', 8127); await run('after', 8123); }
  const mid = (list, k) => list.map((x) => x[k]).sort((a, z) => a - z)[5];
  return Object.entries(got).map(([n, l]) => `${n}: first paint ${Math.round(mid(l, 0))} ms, largest paint ${Math.round(mid(l, 1))} ms, layout shift ${mid(l, 2).toFixed(3)}, load event ${Math.round(mid(l, 3))} ms`).join('\n');
}
