// Task P1-A16: screenshots at 360 and 1440. /faq/ names the reviewer at its end, so every picture of it goes to
// for-claude/scratch/ (gitignored); the home questions and the braces page (questions row) go to for-claude/screenshots/.
// Usage (dist/ on 8123): browser_run_code_unsafe { filename: "for-claude/scripts/p1-a16-shots.playwright.js" }
async (page) => {
  const ROOT = 'C:/Users/hp/Desktop/dente web/for-claude', PRIVATE = `${ROOT}/scratch`, PUBLIC = `${ROOT}/screenshots`;
  const browser = page.context().browser(), out = [];
  for (const w of [360, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w === 360 ? 740 : 900 }, ...(w === 360 ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {}) });
    const p = await ctx.newPage();
    const open = async (url, bars = false) => {
      await p.goto('about:blank');               // only a new #address would keep the old page and its hidden bars
      await p.goto(`http://127.0.0.1:8123/${url}`);
      await p.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('main img')) { i.loading = 'eager'; await i.decode().catch(() => {}); } });
      // the bottom bar and the sticky header would cover the middle of a tall image
      if (!bars) await p.addStyleTag({ content: '.action-bar{display:none !important}.site-header{position:static !important}' });
      await p.waitForTimeout(100);
    };
    const shot = async (dir, name, sel) => {
      const path = `${dir}/p1-a16-${name}-${w}.png`;
      if (sel === 'full') await p.screenshot({ path, fullPage: true }); else if (sel) await p.locator(sel).screenshot({ path }); else await p.screenshot({ path });
      out.push(path.slice(ROOT.length + 1));
    };
    await open('faq/index.html', true);
    await shot(PRIVATE, 'faq-top');
    await shot(PRIVATE, 'faq-full', 'full');
    await open('faq/index.html');
    await shot(PRIVATE, 'faq-emergency', '#emergency');
    await shot(PRIVATE, 'faq-review', '.faq-review');
    await shot(PRIVATE, 'faq-more', '.faq-more');
    await p.evaluate(() => document.querySelectorAll('#emergency details').forEach((d) => { d.open = true; }));
    await shot(PRIVATE, 'faq-emergency-open', '#emergency');
    await open('faq/index.html#first-visit', true);
    await shot(PRIVATE, 'faq-address');
    await open('index.html');
    await shot(PUBLIC, 'home-faq', '#faq');
    await open('services/braces/index.html');
    await shot(PUBLIC, 'service-braces', 'main');
    await ctx.close();
  }
  return out.join('\n');
}
