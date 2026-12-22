// Task P1-A7: screenshots of dist/ (served on 8123) at 360 (mobile, 740 tall) and 1440 (900 tall), DPR 1.
// TAG 'before': home full page + the services section. TAG 'after': the same, plus /services/ and /services/braces/
// full pages (preview build: index.html links).
// Usage: set TAG, then browser_run_code_unsafe { filename: "for-claude/scripts/p1-a7-shots.playwright.js" }
//   → for-claude/screenshots/p1-a7-<TAG>-<name>-<width>.png
async (page) => {
  const TAG = 'before';
  const DIR = 'C:/Users/hp/Desktop/dente web/for-claude/screenshots';
  const BASE = 'http://127.0.0.1:8123/';
  const SIZES = [[360, 740, true], [1440, 900, false]];
  const PAGES = TAG === 'before'
    ? [['home', 'index.html']]
    : [['home', 'index.html'], ['services', 'services/index.html'], ['braces', 'services/braces/index.html']];
  const browser = page.context().browser();
  const out = [];
  for (const [w, h, mobile] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
    for (const [name, path] of PAGES) {
      const p = await ctx.newPage();
      await p.goto(BASE + path);
      await p.evaluate(async () => { await document.fonts.ready; for (const img of document.images) { img.loading = 'eager'; if (!img.complete) await new Promise((r) => { img.onload = img.onerror = r; }); } });
      await p.screenshot({ path: `${DIR}/p1-a7-${TAG}-${name}-full-${w}.png`, fullPage: true });
      out.push(`${name} ${w}: full page ${await p.evaluate(() => document.documentElement.scrollHeight)}px`);
      if (name === 'home') {
        await p.locator('section#services').screenshot({ path: `${DIR}/p1-a7-${TAG}-home-services-${w}.png` });
      }
      await p.close();
    }
    await ctx.close();
  }
  return out.join('\n');
}
