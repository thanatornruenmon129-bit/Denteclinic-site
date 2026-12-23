// Task P1-A11: screenshots of /promotions/ and the home promotions section (site data, dist/ on 8123) at 360 and 1440, and of
// the fixture sites (promo-fixtures.mjs: none, one complete, four). PRIVACY: /dentists/ holds real people, so its image, like
// the fixture images, goes only to for-claude/scratch/ (gitignored).
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a11-shots.playwright.js" }
async (page) => {
  const ROOT = 'C:/Users/hp/Desktop/dente web/for-claude';
  const FX = 'for-claude/scratch/';
  const JOBS = [
    ['promotions/index.html', 'screenshots', 'promotions', null, [360, 1440]],
    ['index.html', 'screenshots', 'home-promotions', '#promotions', [360, 1440]],
    [`${FX}promo-0/promotions/index.html`, 'scratch', 'fx0-page', null, [360, 1440]],
    [`${FX}promo-0/index.html`, 'scratch', 'fx0-home-top', 'viewport', [1440]],
    [`${FX}promo-1/index.html`, 'scratch', 'fx1-home', '#promotions', [360, 768, 1440]],
    [`${FX}promo-4/promotions/index.html`, 'scratch', 'fx4-page', null, [360, 1440]],
    [`${FX}promo-4/index.html`, 'scratch', 'fx4-home', '#promotions', [360, 768, 1440]],
    ['dentists/index.html', 'scratch', 'dentists', null, [768]],
  ];
  const browser = page.context().browser(), out = [];
  for (const [url, dir, name, sel, widths] of JOBS) {
    for (const w of widths) {
      const ctx = await browser.newContext({ viewport: { width: w, height: w === 360 ? 740 : sel === 'viewport' ? 1500 : 900 }, ...(w === 360 ? { isMobile: true, hasTouch: true } : {}) });
      const p = await ctx.newPage();
      await p.goto(`http://127.0.0.1:8123/${url}`);
      await p.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('main img')) { i.loading = 'eager'; await i.decode().catch(() => {}); } await new Promise((r) => setTimeout(r, 300)); });
      // the sticky header and the bottom bar would cover the middle of a tall image
      if (sel !== 'viewport') await p.addStyleTag({ content: `.action-bar{display:none !important}${sel ? '.site-header{visibility:hidden !important}' : ''}` });
      const path = `${ROOT}/${dir}/p1-a11-${name}-${w}.png`;
      if (sel === 'viewport') await p.screenshot({ path });
      else if (sel) await p.locator(sel).screenshot({ path });
      else await p.screenshot({ path, fullPage: true });
      out.push(path.slice(ROOT.length + 1));
      await ctx.close();
    }
  }
  return out.join('\n');
}
