// Task P1-A9: full-page screenshots of /dentists/ from dist/ (served on 8123) at 360 (mobile), 768 and 1440.
// PRIVACY: the page shows real names, licence numbers and portraits, so the images go to for-claude/scratch/ (gitignored),
// never to for-claude/screenshots/.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a9-shots.playwright.js" }
async (page) => {
  const DIR = 'C:/Users/hp/Desktop/dente web/for-claude/scratch';
  const browser = page.context().browser();
  const out = [];
  for (const [w, h, mobile] of [[360, 740, true], [768, 1024, false], [1440, 900, false]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
    const p = await ctx.newPage();
    await p.goto('http://127.0.0.1:8123/dentists/index.html');
    await p.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('main img')) { i.loading = 'eager'; await i.decode(); } });
    await p.screenshot({ path: `${DIR}/p1-a9-dentists-${w}.png`, fullPage: true });
    out.push(`${w}: ${await p.evaluate(() => document.documentElement.scrollHeight)}px`);
    await ctx.close();
  }
  return out.join('\n');
}
