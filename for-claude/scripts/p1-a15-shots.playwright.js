// Task P1-A15: screenshots at 360 and 1440 into for-claude/screenshots/: /contact/, /privacy/, 404 (at a deep path), and of the
// home the facts section and the contact block.
// Usage (dist/ on 8123): browser_run_code_unsafe { filename: "for-claude/scripts/p1-a15-shots.playwright.js" }
async (page) => {
  const DIR = 'C:/Users/hp/Desktop/dente web/for-claude/screenshots', browser = page.context().browser(), out = [];
  for (const w of [360, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w === 360 ? 740 : 900 }, ...(w === 360 ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {}) });
    const p = await ctx.newPage();
    for (const [url, shots] of [['contact/index.html', [['contact']]], ['privacy/index.html', [['privacy']]], ['services/x/y/', [['404']]], ['index.html', [['home-facts', '#why'], ['home-contact', w === 360 ? '#contact' : 'main > .info']]]]) {
      await p.goto(`http://127.0.0.1:8123/${url}`);
      await p.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('main img')) { i.loading = 'eager'; await i.decode().catch(() => {}); } });
      // the bottom bar and the sticky header would cover the middle of a tall image
      await p.addStyleTag({ content: '.action-bar{display:none !important}.site-header{position:static !important}' });
      for (const [name, sel] of shots) {
        const path = `${DIR}/p1-a15-${name}-${w}.png`;
        if (sel) await p.locator(sel).screenshot({ path }); else await p.screenshot({ path, fullPage: true });
        out.push(path.split('/').pop());
      }
    }
    await ctx.close();
  }
  return out.join('\n');
}
