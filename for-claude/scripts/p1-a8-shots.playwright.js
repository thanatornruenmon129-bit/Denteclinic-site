// Task P1-A8: full-page screenshots of three service pages from dist/ (served on 8123) at 360 (mobile, 740 tall) and
// 1440 (900 tall), DPR 1. Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a8-shots.playwright.js" }
//   → for-claude/screenshots/p1-a8-<service>-<width>.png
async (page) => {
  const DIR = 'C:/Users/hp/Desktop/dente web/for-claude/screenshots';
  const browser = page.context().browser();
  const out = [];
  for (const [w, h, mobile] of [[360, 740, true], [1440, 900, false]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
    for (const id of ['braces', 'general-dentistry', 'flexible-dentures']) {
      const p = await ctx.newPage();
      await p.goto(`http://127.0.0.1:8123/services/${id}/index.html`);
      await p.evaluate(() => document.fonts.ready);
      await p.screenshot({ path: `${DIR}/p1-a8-${id}-${w}.png`, fullPage: true });
      out.push(`${id} ${w}: ${await p.evaluate(() => document.documentElement.scrollHeight)}px`);
      await p.close();
    }
    await ctx.close();
  }
  return out.join('\n');
}
