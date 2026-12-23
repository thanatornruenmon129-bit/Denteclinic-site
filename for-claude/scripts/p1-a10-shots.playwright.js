// Task P1-A10: full-page screenshots of /about/ and /dentists/ and the home Why section, from dist/ (served on 8123).
// PRIVACY: /dentists/ shows real names, licence numbers and portraits, so its images go only to for-claude/scratch/
// (gitignored). /about/ and the home hold no names or portraits: for-claude/screenshots/.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a10-shots.playwright.js" }
async (page) => {
  const ROOT = 'C:/Users/hp/Desktop/dente web/for-claude';
  const browser = page.context().browser();
  const out = [];
  for (const [w, h, mobile] of [[360, 740, true], [768, 1024, false], [1440, 900, false]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
    const p = await ctx.newPage();
    for (const [url, dir, name, sel] of [['about/index.html', 'screenshots', 'about'], ['dentists/index.html', 'scratch', 'dentists'], ['index.html', 'screenshots', 'home-why', '#why']]) {
      await p.goto(`http://127.0.0.1:8123/${url}`);
      await p.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('main img')) { i.loading = 'eager'; await i.decode().catch(() => {}); } await new Promise((r) => setTimeout(r, 300)); });
      const path = `${ROOT}/${dir}/p1-a10-${name}-${w}.png`;
      if (sel) await p.locator(sel).screenshot({ path });
      else await p.screenshot({ path, fullPage: true });
      out.push(`${name} ${w}: ${await p.evaluate(() => document.documentElement.scrollHeight)}px`);
    }
    await ctx.close();
  }
  return out.join('\n');
}
