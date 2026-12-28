// Task P1-A19: the pictures for the report, at 360 and 1440: home of both fixture releases (serve.mjs 8131, 8132), the hero with the drawn
// rectangular test picture (8133), and page 1 of the Thai review sheet (8123, up to its first page break). Output: for-claude/screenshots/p1-a19-*.png
async (page) => {
  const b = page.context().browser(), done = [];
  const shot = async (name, url, w, what) => {
    const phone = w < 768, c = await b.newContext({ viewport: { width: w, height: phone ? 740 : 900 }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone }), p = await c.newPage();
    const r = await p.goto(url); if (!r.ok()) throw new Error(`${r.status()} ${url}`);
    if (what === 'hero') await p.addStyleTag({ content: '.action-bar { display: none !important; }' });
    if (what === 'whole') await p.addStyleTag({ content: '.action-bar, .site-header { position: static !important; }' });
    await p.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; i.decoding = 'sync'; } await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => 0))); });
    await p.waitForTimeout(300);
    const path = `for-claude/screenshots/p1-a19-${name}-${w}.png`;
    if (what === 'whole') await p.screenshot({ path, fullPage: true });
    else if (what === 'sheet') { const h = await p.evaluate(() => { return document.querySelector('.questions').getBoundingClientRect().bottom + scrollY; }); await p.screenshot({ path, fullPage: true, clip: { x: 0, y: 0, width: w, height: Math.round(h) } }); } else await p.locator('.hero').screenshot({ path });
    done.push(path); await c.close();
  };
  const jobs = [];
  for (const w of [360, 1440]) jobs.push(['home-full', 'http://127.0.0.1:8131/', w, 'whole'], ['home-least', 'http://127.0.0.1:8132/', w, 'whole'], ['hero-rect', 'http://127.0.0.1:8133/', w, 'hero'], ['th-review-page1', 'http://127.0.0.1:8123/for-claude/review-sheets/th-review.html', w, 'sheet']);
  await Promise.all([1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) await shot(...j); }));
  return done.sort().join('\n');
}
