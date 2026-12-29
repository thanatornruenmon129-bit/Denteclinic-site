// P2-A5: pictures per second while scrolling through the wave and through the tear: phone 390 x 844, density 2, processor slowed 4 times.
// Needs `node for-claude/scripts/serve.mjs 8123` on a preview build. A real finger scroll (CDP), forwards and back.
async (page) => {
  const c = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage(), out = [];
  const cdp = await c.newCDPSession(p);
  await p.goto('http://127.0.0.1:8123/index.html'); await p.evaluate(() => document.fonts.ready);
  out.push('graphics: ' + await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl'), e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; }));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const zero = await p.evaluate(() => { const r = document.querySelector('.rip'), w = r.querySelector('.inside'), h = document.querySelector('.site-header').offsetHeight, b = document.querySelector('.action-bar').offsetHeight; return r.getBoundingClientRect().top + scrollY - (innerHeight - b - w.offsetHeight + 42); });
  const run = async (name, from, distance) => {
    await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.max(0, from)); await p.waitForTimeout(900);
    await p.evaluate(() => { window.__t = []; window.__go = true; const f = (n) => { window.__t.push(n); if (window.__go) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await cdp.send('Input.synthesizeScrollGesture', { x: 195, y: 420, yDistance: -distance, speed: 650, gestureSourceType: 'touch', preventFling: true });
    const t = await p.evaluate(() => { window.__go = false; const g = []; for (let i = 1; i < window.__t.length; i++) g.push(window.__t[i] - window.__t[i - 1]); g.sort((a, b) => a - b); return { fps: +(1000 * g.length / g.reduce((a, b) => a + b, 0)).toFixed(1), slow5: Math.round(g[Math.floor(g.length * 0.95)]), worst: Math.round(g[g.length - 1]) }; });
    out.push(name + ': ' + t.fps + ' fps, 95% of the pictures within ' + t.slow5 + ' ms, slowest ' + t.worst + ' ms');
  };
  await run('wave down', 0, 760); await run('wave up', 760, -760);
  await run('tear down', zero - 20, 760); await run('tear up', zero + 740, -760);
  await run('promotions', 900, 500); await run('questions', 5200, 700);
  await c.close(); return out.join('\n');
}
