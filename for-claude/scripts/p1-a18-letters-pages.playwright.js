// Task P1-A18: whole pages before (Google's fonts, for-claude/scratch/t10-before on 8130) and after (own fonts, dist/ on 8123):
// home, one service page and /faq/, at 360 and 1440px, twice as sharp. Header, footer and phone bar are left out, because the
// language link and the privacy text changed there. Prints how many pixels of <main> differ and where, and saves the pictures.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a18-letters-pages.playwright.js" }
async (page) => {
  const DIR = 'C:/Users/hp/Desktop/dente web/for-claude/screenshots', browser = page.context().browser(), out = [];
  const shot = async (base, path, w) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 }), p = await ctx.newPage();
    await p.goto(base + path);
    await p.addStyleTag({ content: '.site-header,.action-bar,.site-footer,.skip-link{display:none !important}' });
    await p.evaluate(async () => { document.querySelectorAll('details').forEach((d) => { d.open = true; }); for (const i of document.querySelectorAll('img')) { i.loading = 'eager'; await i.decode().catch(() => {}); } await document.fonts.ready; });
    await p.waitForTimeout(200);
    const fonts = await p.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded' && !/(Windows|Android|Apple)$/.test(f.family.replace(/"/g, ''))).length);
    const png = await p.locator('#main').screenshot(); await ctx.close();
    return { png, fonts };
  };
  const tool = await (await browser.newContext()).newPage();
  await Promise.all([['index.html', 'home'], ['services/braces/index.html', 'service'], ['faq/index.html', 'faq']].flatMap(([path, name]) => [360, 1440].map(async (w) => {
    const [a, b] = await Promise.all([shot('http://127.0.0.1:8130/t10-before/', path, w), shot('http://127.0.0.1:8123/', path, w)]);
    const r = await tool.evaluate(async ([x, y]) => {
      const load = async (s) => { const i = new Image(); i.src = `data:image/png;base64,${s}`; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return { w: i.width, h: i.height, d: g.getImageData(0, 0, i.width, i.height).data }; };
      const A = await load(x), B = await load(y); let n = 0; const rows = new Set();
      if (A.w === B.w && A.h === B.h) for (let i = 0; i < A.d.length; i += 4) if (Math.max(Math.abs(A.d[i] - B.d[i]), Math.abs(A.d[i + 1] - B.d[i + 1]), Math.abs(A.d[i + 2] - B.d[i + 2])) > 24) { n++; rows.add(Math.floor(i / 4 / A.w / 40) * 20); }
      return { size: `${A.w}x${A.h} / ${B.w}x${B.h}`, n, total: A.w * A.h, rows: [...rows].slice(0, 12) };
    }, [a.png.toString('base64'), b.png.toString('base64')]);
    out.push(`${name} ${w}: ${r.size}, different pixels ${r.n} of ${r.total}${r.n ? ` at y ${r.rows.join(', ')}` : ''}; web fonts loaded ${a.fonts} / ${b.fonts}`);  })));
  await tool.context().close();
  // one picture of each for the eye: the top of the page, before and after
  for (const [base, k] of [['http://127.0.0.1:8130/t10-before/', 'before'], ['http://127.0.0.1:8123/', 'after']]) for (const [path, name] of [['index.html', 'home'], ['services/braces/index.html', 'service'], ['faq/index.html', 'faq']]) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await ctx.newPage();
    await p.goto(base + path); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
    await p.screenshot({ path: `${DIR}/p1-a18-letters-${name}-${k}.png` }); await ctx.close();
  }
  return out.sort().join('\n');
}
