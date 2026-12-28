async (page) => {
  // P2-A1: /services/braces/ as a visitor sees it, several sizes side by side, into for-claude/scratch/p2a1/page-*.png. Server: serve.mjs 8123.
  const b = page.context().browser(), out = [];
  const one = async (name, w, h, o = {}) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: o.dpr || 1, isMobile: !!o.mobile, hasTouch: !!o.mobile, reducedMotion: o.calm ? 'reduce' : 'no-preference', javaScriptEnabled: !o.nojs });
    const p = await c.newPage();
    p.on('pageerror', (e) => out.push(name + ' ERROR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') out.push(name + ' ' + m.text().slice(0, 200)); });
    await p.goto('http://127.0.0.1:8123/services/braces/index.html');
    if (!o.calm && !o.nojs) { if (o.mobile) await p.evaluate(() => document.querySelector('.braces').scrollIntoView({ block: 'center' })); await p.waitForSelector('.braces.is-live', { timeout: 20000 }); }
    await p.waitForTimeout(900);
    if (o.act) await o.act(p);
    await p.screenshot({ path: `for-claude/scratch/p2a1/page-${name}.png`, fullPage: !!o.full });
    await c.close();
  };
  const slide = (v) => async (p) => { await p.evaluate((v) => { const r = document.querySelector('#braces-range'); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); }, v); await p.waitForTimeout(1500); };
  const look = (n) => async (p) => { await p.click(`[data-look="${n}"]`); await p.waitForTimeout(2500); };
  await Promise.all([one('1440', 1440, 900), one('1440-end', 1440, 900, { act: slide(100) }), one('390', 390, 844, { mobile: true, dpr: 2 })]);
  await Promise.all([one('820', 820, 1180), one('1024', 1024, 768, { act: look('upper') }), one('390-lower', 390, 844, { mobile: true, dpr: 2, act: look('lower') })]);
  await Promise.all([one('1440-calm', 1440, 900, { calm: true }), one('390-nojs', 390, 844, { mobile: true, dpr: 2, nojs: true, full: true }), one('1920-bite', 1920, 1080, { act: look('bite') })]);
  return out.join('\n') || 'no errors';
}
