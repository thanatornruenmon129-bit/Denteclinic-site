// Task 7J screenshots → for-claude/screenshots/task7j-*.png (plain clips in a tall viewport, no full-page capture, per 7G).
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/7j-shots.playwright.js" } (local server on :8123)
async (page) => {
  const DIR = 'C:/Users/hp/Desktop/dente web/for-claude/screenshots/';
  const HTTP = 'http://127.0.0.1:8123/', FILE = 'file:///C:/Users/hp/Desktop/dente%20web/dist/index.html';   // P1-A5: built page; HTTP = serve.mjs (dist/)
  const browser = page.context().browser();
  const settle = (p) => p.evaluate(async () => { for (const i of document.querySelectorAll('img')) i.loading = 'eager'; await document.fonts.ready; for (const i of document.querySelectorAll('img')) await i.decode().catch(() => {}); });
  const done = [];
  // [name, url, width, mobile, dpr, mode]: 'hump' = close-up of the hump (Promotions bottom + Why top), 'why' = whole Why section
  const SHOTS = [
    ['task7j-hump-1440', HTTP, 1440, false, 2, 'hump'],
    ['task7j-hump-1920', HTTP, 1920, false, 2, 'hump'],
    ['task7j-hump-1024', HTTP, 1024, false, 2, 'hump'],
    ['task7j-why-1024', HTTP, 1024, false, 1, 'why'],
    ['task7j-why-1440', HTTP, 1440, false, 1, 'why'],
    ['task7j-file-1440', FILE, 1440, false, 1, 'why'],
    ['task7j-tiles-360', HTTP, 360, true, 2, 'tiles'],
  ];
  for (const [name, url, w, mobile, dpr, mode] of SHOTS) {
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 1400 }, isMobile: true, hasTouch: true, deviceScaleFactor: dpr } : { viewport: { width: w, height: 1400 }, deviceScaleFactor: dpr });
    const p = await ctx.newPage(); await p.goto(url); await settle(p);
    await p.addStyleTag({ content: '.site-header, .action-bar { visibility: hidden !important; }' });
    await p.evaluate(async () => { window.scrollTo(0, document.querySelector('.why').getBoundingClientRect().top + scrollY - 300); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150)))); });
    const r = await p.evaluate(() => { const s = document.querySelector('.why').getBoundingClientRect(), ph = document.querySelector('.why .photo').getBoundingClientRect(), t = document.querySelector('.why .feature-list').getBoundingClientRect(); return { top: s.top, h: s.height, pw: ph.width, tTop: t.top, tH: t.height, cw: document.documentElement.clientWidth }; });
    const clip = mode === 'hump' ? { x: 0, y: r.top - 140, width: Math.min(r.cw, Math.round(r.pw + 160)), height: 260 }
      : mode === 'tiles' ? { x: 0, y: r.tTop - 16, width: r.cw, height: r.tH + 32 }
      : { x: 0, y: r.top - 120, width: r.cw, height: r.h + 140 };
    await p.screenshot({ clip, path: `${DIR}${name}.png` });
    done.push(`${name}.png ${clip.width}×${clip.height}@${dpr}x`);
    await ctx.close();
  }
  return done.join('\n');
}
