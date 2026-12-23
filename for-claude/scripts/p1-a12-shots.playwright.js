// Task P1-A12: screenshots of /reviews/, the home reviews and the home promotions (site data, dist/ on 8123) at 360 and 1440
// into for-claude/screenshots/, and of the fixture sites (review-fixtures.mjs, promo-fixtures.mjs) into for-claude/scratch/.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a12-shots.playwright.js" }
async (page) => {
  const ROOT = 'C:/Users/hp/Desktop/dente web/for-claude';
  const FX = 'for-claude/scratch/';
  const JOBS = [
    ['reviews/index.html', 'screenshots', 'reviews', null, [360, 1440]],
    ['index.html', 'screenshots', 'home-reviews', '#reviews', [360, 1440]],
    ['index.html', 'screenshots', 'home-promotions', '#promotions', [360, 1440]],
    [`${FX}reviews-0/index.html`, 'scratch', 'fx0-home-gap', 'gap', [360, 1440]],
    [`${FX}reviews-1/index.html`, 'scratch', 'fx1-home', '#reviews', [360, 1440]],
    [`${FX}reviews-1/reviews/index.html`, 'scratch', 'fx1-page', null, [1440]],
    [`${FX}reviews-2/index.html`, 'scratch', 'fx2-home', '#reviews', [360, 1440]],
    [`${FX}promo-4/index.html`, 'scratch', 'fx-promo4-home', '#promotions', [1440]],
  ];
  const browser = page.context().browser(), out = [];
  for (const [url, dir, name, sel, widths] of JOBS) {
    for (const w of widths) {
      const ctx = await browser.newContext({ viewport: { width: w, height: w === 360 ? 740 : 900 }, ...(w === 360 ? { isMobile: true, hasTouch: true } : {}) });
      const p = await ctx.newPage();
      await p.goto(`http://127.0.0.1:8123/${url}`);
      await p.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('main img')) { i.loading = 'eager'; await i.decode().catch(() => {}); } await new Promise((r) => setTimeout(r, 300)); });
      // the sticky header and the bottom bar would cover the middle of a tall image
      await p.addStyleTag({ content: `.action-bar{display:none !important}${sel ? '.site-header{visibility:hidden !important}' : ''}` });
      const path = `${ROOT}/${dir}/p1-a12-${name}-${w}.png`;
      if (sel === 'gap') { await p.evaluate(() => window.scrollTo({ top: document.querySelector('main > .info').getBoundingClientRect().top + scrollY - 450, behavior: 'instant' })); await p.screenshot({ path }); }
      else if (sel) await p.locator(sel).screenshot({ path });
      else await p.screenshot({ path, fullPage: true });
      out.push(path.slice(ROOT.length + 1));
      await ctx.close();
    }
  }
  return out.join('\n');
}
