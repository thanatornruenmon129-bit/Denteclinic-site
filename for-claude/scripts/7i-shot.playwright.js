// Task 7I: screenshots of the Why section (normal rendering) at a few widths, into for-claude/scratch/.
// Run: browser_run_code_unsafe with code that fetches and evals this file (see progress.md, Task 7H + 7I tooling).
async (page) => {
  const browser = page.context().browser();
  const out = [];
  for (const [w, mobile] of [[1024, false], [1440, false], [1920, false], [360, true], [768, false]]) {
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
    const p = await ctx.newPage(); await p.goto('http://127.0.0.1:8123/');
    await p.evaluate(async () => { for (const i of document.querySelectorAll('img')) i.loading = 'eager'; await document.fonts.ready; for (const i of document.querySelectorAll('img')) await i.decode().catch(() => {}); });
    const h = await p.evaluate(() => document.querySelector('.why').getBoundingClientRect().height);
    await p.setViewportSize({ width: w, height: Math.max(740, Math.ceil(h) + 160) });
    await p.evaluate(() => { window.scrollTo(0, document.querySelector('.why').getBoundingClientRect().top + scrollY - 60); });
    await p.waitForTimeout(200);
    const r = await p.evaluate(() => { const q = document.querySelector('.why').getBoundingClientRect(); return { y: q.top, h: q.height, cw: document.documentElement.clientWidth }; });
    await p.screenshot({ path: `for-claude/scratch/7i-why-${w}.png`, clip: { x: 0, y: Math.max(0, r.y - 40), width: r.cw, height: r.h + 80 } });
    out.push(`${w}: ${r.h.toFixed(0)}px`);
    await ctx.close();
  }
  return out.join(', ');
}
