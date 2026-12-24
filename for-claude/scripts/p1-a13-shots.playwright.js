// Task P1-A13: screenshots (site data, dist/ on 8123) at 360 and 1440 into for-claude/screenshots/: /articles/, one article page,
// the home reviews, questions (closed; the second and last open) and articles + contact, and the header at 1024. The fixture
// sites (article-fixtures.mjs: Contact alone, an article with the invented reviewer) go into for-claude/scratch/.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a13-shots.playwright.js" }
async (page) => {
  const ROOT = 'C:/Users/hp/Desktop/dente web/for-claude';
  const FX = 'for-claude/scratch/';
  const JOBS = [
    ['articles/index.html', 'screenshots', 'articles', null, [360, 1440]],
    ['articles/before-whitening/index.html', 'screenshots', 'article', null, [360, 1440]],
    ['index.html', 'screenshots', 'home-reviews', '#reviews', [360, 1440]],
    ['index.html', 'screenshots', 'home-faq', '#faq', [360, 1440]],
    ['index.html', 'screenshots', 'home-faq-open', '#faq', [360, 1440]],
    ['index.html', 'screenshots', 'home-articles-contact', '.info', [360, 1440]],
    ['index.html', 'screenshots', 'header', 'top', [1024]],
    [`${FX}articles-0/index.html`, 'scratch', 'fx0-contact-alone', '.info', [360, 768, 1024, 1440]],
    [`${FX}articles-3/articles/fx-one/index.html`, 'scratch', 'fx3-article-reviewed', null, [360, 1440]],
  ];
  const browser = page.context().browser(), out = [];
  for (const [url, dir, name, sel, widths] of JOBS) {
    for (const w of widths) {
      const ctx = await browser.newContext({ viewport: { width: w, height: w === 360 ? 740 : 900 }, ...(w === 360 ? { isMobile: true, hasTouch: true } : {}) });
      const p = await ctx.newPage();
      await p.goto(`http://127.0.0.1:8123/${url}`);
      await p.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('main img')) { i.loading = 'eager'; await i.decode().catch(() => {}); } await new Promise((r) => setTimeout(r, 300)); });
      if (name === 'home-faq-open') await p.evaluate(() => { const d = document.querySelectorAll('#faq details'); d[1].open = true; d[d.length - 1].open = true; });
      // the sticky header and the bottom bar would cover the middle of a tall image
      await p.addStyleTag({ content: `.action-bar{display:none !important}${sel && sel !== 'top' ? '.site-header{visibility:hidden !important}' : ''}` });
      const path = `${ROOT}/${dir}/p1-a13-${name}-${w}.png`;
      if (sel === 'top') await p.screenshot({ path, clip: { x: 0, y: 0, width: w, height: 320 } });
      else if (sel) await p.locator(sel).screenshot({ path });
      else await p.screenshot({ path, fullPage: true });
      out.push(path.slice(ROOT.length + 1));
      await ctx.close();
    }
  }
  return out.join('\n');
}
