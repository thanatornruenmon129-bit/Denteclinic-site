async (page) => {
  // P2-A3: /about/ as a visitor sees it, several sizes, into for-claude/scratch/p2a3/page-*.png. Server: serve.mjs 8123 (dist/).
  const b = page.context().browser(), out = [];
  const one = async (name, w, h, o = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: o.dpr || 1, isMobile: !!o.mobile, hasTouch: !!o.mobile, reducedMotion: o.calm ? 'reduce' : 'no-preference', javaScriptEnabled: !o.nojs });
    const p = await c.newPage();
    p.on('pageerror', (e) => out.push(name + ' ERROR ' + e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) out.push(name + ' ' + m.text().slice(0, 300)); });
    await p.goto('http://127.0.0.1:8123/about/index.html');
    await p.locator('.about-corner').evaluate((e, m) => (m ? document.querySelector('.kids') : e).scrollIntoView({ block: 'center' }), !!o.mobile).catch(() => {});
    if (!o.calm && !o.nojs) await p.waitForSelector('.kids.is-live', { timeout: 30000 });
    await p.waitForTimeout(1500);
    if (o.act) await o.act(p);
    if (o.section) await p.locator('.about-corner').screenshot({ path: `for-claude/scratch/p2a3/page-${name}.png` }); else await p.screenshot({ path: `for-claude/scratch/p2a3/page-${name}.png` });
    await c.close();
  };
  await one('1440', 1440, 900); await one('390', 390, 844, { mobile: true, dpr: 2, section: true }); await one('820', 820, 1180);
  await one('1024', 1024, 768); await one('1440-calm', 1440, 900, { calm: true }); await one('390-nojs', 390, 844, { mobile: true, dpr: 2, nojs: true, section: true });
  return out.join('\n') || 'no errors';
}
