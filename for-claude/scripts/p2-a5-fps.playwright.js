// P2-A5: pictures per second while scrolling over the water, the promotions and the questions: phone 390 x 844, density 2, processor slowed 4 times.
// Needs `node for-claude/scripts/serve.mjs 8123` on a preview build. A real finger scroll (CDP), forwards and back.
async (page) => {
  const c = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await c.newPage(), out = [];
  const cdp = await c.newCDPSession(p);
  await p.goto('http://127.0.0.1:8123/index.html'); await p.evaluate(() => document.fonts.ready);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const run = async (name, from, distance) => {
    await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), Math.max(0, from)); await p.waitForTimeout(900);
    await p.evaluate(() => { window.__t = []; window.__go = true; const f = (n) => { window.__t.push(n); if (window.__go) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await cdp.send('Input.synthesizeScrollGesture', { x: 195, y: 420, yDistance: -distance, speed: 650, gestureSourceType: 'touch', preventFling: true });
    const t = await p.evaluate(() => { window.__go = false; const g = []; for (let i = 1; i < window.__t.length; i++) g.push(window.__t[i] - window.__t[i - 1]); g.sort((a, b) => a - b); return { fps: +(1000 * g.length / g.reduce((a, b) => a + b, 0)).toFixed(1), slow5: Math.round(g[Math.floor(g.length * 0.95)]), worst: Math.round(g[g.length - 1]) }; });
    out.push(name + ': ' + t.fps + ' fps, 95% of the pictures within ' + t.slow5 + ' ms, slowest ' + t.worst + ' ms');
  };
  await run('water down', 0, 760); await run('water up', 760, -760);
  await run('promotions', 900, 500); await run('questions', await p.evaluate(() => document.getElementById('faq').getBoundingClientRect().top + scrollY - 300), 700);
  await c.close(); return out.join('\n');
}
