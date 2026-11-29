// Task 7H + 7I: page screenshots (360, 768, 1440, 1920) + Why close-ups (1440, 360) into for-claude/screenshots/.
// No full-page capture (Task 7G: in mobile emulation it resizes the window and srcset images re-pick their file);
// the viewport is made as tall as the page instead (same width → same files).
async (page) => {
  const browser = page.context().browser();
  const out = [];
  for (const [w, mobile] of [[360, true], [768, false], [1440, false], [1920, false]]) {
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
    const p = await ctx.newPage(); await p.goto('http://127.0.0.1:8123/');
    const settle = () => p.evaluate(async () => { for (const i of document.querySelectorAll('img')) i.loading = 'eager'; await document.fonts.ready; for (const i of document.querySelectorAll('img')) await i.decode().catch(() => {}); await new Promise((r) => setTimeout(r, 300)); });
    await settle();
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    await p.setViewportSize({ width: w, height: H }); await settle();
    await p.screenshot({ path: `for-claude/screenshots/task7h-${w}.png` });
    if (w === 360 || w === 1440) {
      const r = await p.evaluate(() => { const q = document.querySelector('.why').getBoundingClientRect(); return { y: q.top + scrollY, h: q.height, cw: document.documentElement.clientWidth }; });
      await p.screenshot({ path: `for-claude/screenshots/task7h-why-${w}.png`, clip: { x: 0, y: Math.max(0, r.y - 24), width: r.cw, height: r.h + 48 } });
    }
    out.push(`${w}: ${H}px`);
    await ctx.close();
  }
  return out.join(', ');
}
