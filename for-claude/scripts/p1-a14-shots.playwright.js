// Task P1-A14: screenshots (site data, dist/ on 8123): the full home page and /promotions/ at 360, 1440 and 1536 with
// deviceScaleFactor 1.25 into for-claude/screenshots/, and the changed home sections alone into for-claude/scratch/.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a14-shots.playwright.js" }
async (page) => {
  const ROOT = 'C:/Users/hp/Desktop/dente web/for-claude';
  const browser = page.context().browser(), out = [];
  for (const [w, scale] of [[360, 2], [768, 1], [1024, 1], [1440, 1], [1536, 1.25]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w === 360 ? 740 : 900 }, deviceScaleFactor: scale, ...(w === 360 ? { isMobile: true, hasTouch: true } : {}) });
    const p = await ctx.newPage();
    for (const [url, name] of [['index.html', 'home'], ['promotions/index.html', 'promotions']]) {
      await p.goto(`http://127.0.0.1:8123/${url}`);
      await p.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('main img')) { i.loading = 'eager'; await i.decode().catch(() => {}); } await new Promise((r) => setTimeout(r, 300)); });
      const kept = [360, 1440, 1536].includes(w), path = `${ROOT}/${kept ? 'screenshots' : 'scratch'}/p1-a14-${name}-${w}${scale === 1.25 ? 'x1.25' : ''}.png`;
      // the bottom bar and the sticky header would cover the middle of a tall image
      await p.addStyleTag({ content: '.action-bar{display:none !important}.site-header{position:static !important}' });
      await p.screenshot({ path, fullPage: true });
      out.push(path.slice(ROOT.length + 1));
      if (name === 'home') for (const id of ['promotions', 'why']) await p.locator(`#${id}`).screenshot({ path: `${ROOT}/scratch/p1-a14-sec-${id}-${w}.png` });
    }
    await ctx.close();
  }
  return out.join('\n');
}
