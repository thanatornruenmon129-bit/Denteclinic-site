async (page) => {
  // Server: serve.mjs 8123. 390 is taller than a phone: the room draws only while it is on the screen, and the section is higher than 844. A picture of the visible window, not of the element: that one lost the room.
  // P2-A3b: for-claude/screenshots/p2-a3b-<width>.png, the section as it stands, all widths side by side
  const b = page.context().browser(), out = [];
  await Promise.all([[390, 1100], [820, 1400], [1024, 768], [1280, 800], [1440, 900], [1520, 950], [1920, 1080]].map(async ([w, h]) => {
    const m = w === 390, c = await b.newContext({ viewport: { width: w, height: h }, isMobile: m, hasTouch: m, deviceScaleFactor: m ? 2 : 1, reducedMotion: 'no-preference' }), p = await c.newPage(); p.on('pageerror', (e) => out.push(w + ' ERROR ' + e.message));
    await p.goto('http://127.0.0.1:8123/about/index.html'); await p.evaluate(() => { document.querySelectorAll('.about-corner img').forEach((i) => { i.loading = 'eager'; }); document.querySelector('.about-corner').scrollIntoView({ block: 'end', behavior: 'instant' }); });
    await p.waitForSelector('.kids.is-live', { timeout: 40000 }); await p.evaluate(() => document.querySelector('.about-corner').scrollIntoView({ block: 'end', behavior: 'instant' }));
    await p.waitForFunction(() => [...document.querySelectorAll('[data-toys]')].filter((r) => getComputedStyle(r).display !== 'none').every((r) => r.toys.state().come && !r.toys.state().moving), null, { timeout: 30000 });
    await p.addStyleTag({ content: '.site-header { display: none !important } body > :is(nav, div):not(:has(main)) { visibility: hidden }' }); await p.evaluate(() => { [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed').forEach((e) => { e.style.visibility = 'hidden'; }); document.querySelector('[data-kids]').kids.play.begin(); });
    await p.waitForTimeout(600); const r = await p.evaluate(() => { document.querySelector('.about-corner').scrollIntoView({ block: 'end', behavior: 'instant' }); const q = document.querySelector('.about-corner').getBoundingClientRect(); return { x: 0, y: Math.max(0, q.top), width: document.documentElement.clientWidth, height: q.bottom - Math.max(0, q.top) }; });
    await p.waitForTimeout(300); await p.screenshot({ path: `for-claude/screenshots/p2-a3b-${w}.png`, clip: r }); await c.close();
  }));
  return out.join('\n') || 'ok';
}
