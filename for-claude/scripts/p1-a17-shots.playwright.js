// Task P1-A17: screenshots at 360 and 1440 into for-claude/screenshots/: /en/, /en/services/, /en/services/braces/, /en/contact/,
// and the first A4 page of the review sheet. No dentist is on any of them.
// Usage (dist/ on 8123): browser_run_code_unsafe { filename: "for-claude/scripts/p1-a17-shots.playwright.js" }
async (page) => {
  const DIR = 'C:/Users/hp/Desktop/dente web/for-claude/screenshots', out = [];
  const browser = page.context().browser();
  for (const w of [360, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w === 360 ? 740 : 900 }, ...(w === 360 ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {}) });
    const p = await ctx.newPage();
    for (const [url, name] of [['en/index.html', 'en-home'], ['en/services/index.html', 'en-services'], ['en/services/braces/index.html', 'en-service-braces'], ['en/contact/index.html', 'en-contact']]) {
      await p.goto(`http://127.0.0.1:8123/${url}`);
      await p.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('img')) { i.loading = 'eager'; await i.decode().catch(() => {}); } });
      await p.waitForTimeout(100);
      if (name === 'en-home') { await p.screenshot({ path: `${DIR}/p1-a17-${name}-top-${w}.png` }); out.push(`p1-a17-${name}-top-${w}.png`); }
      // the bottom bar and the sticky header would cover the middle of a tall image
      await p.addStyleTag({ content: '.action-bar{display:none !important}.site-header{position:static !important}' });
      await p.screenshot({ path: `${DIR}/p1-a17-${name}-${w}.png`, fullPage: true }); out.push(`p1-a17-${name}-${w}.png`);
    }
    await ctx.close();
  }
  // A4 at 96 dpi is 794 × 1123; the print margins of the sheet are 12 mm and 14 mm
  const ctx = await browser.newContext({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage(); await p.emulateMedia({ media: 'print' });
  await p.goto('http://127.0.0.1:8123/for-claude/review-sheets/th-en-review.html');
  await p.addStyleTag({ content: 'body{padding:14mm 0 0 !important}' });
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: `${DIR}/p1-a17-review-sheet-page1.png` }); out.push('p1-a17-review-sheet-page1.png');
  await ctx.close();
  return out.join('\n');
}
