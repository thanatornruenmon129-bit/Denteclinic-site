// Task 7K screenshots → for-claude/screenshots/task7k-*.png (plain clips in a tall viewport, no full-page capture, per 7G).
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/7k-shots.playwright.js" } (local server on :8123)
// ONLY: null = all; 'footer' / 'join' = one group.
async (page) => {
  const ONLY = null;
  const DIR = 'C:/Users/hp/Desktop/dente web/for-claude/screenshots/';
  const HTTP = 'http://127.0.0.1:8123/';
  const browser = page.context().browser();
  const settle = (p) => p.evaluate(async () => { for (const i of document.querySelectorAll('img')) i.loading = 'eager'; await document.fonts.ready; for (const i of document.querySelectorAll('img')) await i.decode().catch(() => {}); });
  const done = [];
  // [name, width, mobile, dpr, mode]: 'footer' = the whole footer; 'join' = 4x close-up of where the hump's shoulder meets
  // the water edge at the section line (photo + paper layer), 'hump' = the whole hump at 2x for context
  const SHOTS = [
    ['task7k-footer-1440', 1440, false, 1, 'footer'],
    ['task7k-footer-360', 360, true, 2, 'footer'],
    ['task7k-footer-320', 320, true, 2, 'footer'],
    ['task7k-footer-768', 768, false, 1, 'footer'],
    ['task7k-footer-1024', 1024, false, 1, 'footer'],
    ['task7k-footer-1920', 1920, false, 1, 'footer'],
    ['task7k-join-1024', 1024, false, 4, 'join'],
    ['task7k-join-1440', 1440, false, 4, 'join'],
    ['task7k-join-1920', 1920, false, 4, 'join'],
    ['task7k-hump-1440', 1440, false, 2, 'hump'],
  ].filter((s) => !ONLY || (ONLY === 'join' ? s[4] !== 'footer' : s[4] === ONLY));
  for (const [name, w, mobile, dpr, mode] of SHOTS) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 1400 }, deviceScaleFactor: dpr, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
    const p = await ctx.newPage(); await p.goto(HTTP); await settle(p);
    await p.addStyleTag({ content: '.site-header, .action-bar { visibility: hidden !important; }' });
    const sel = mode === 'footer' ? '.site-footer' : '.why';
    await p.evaluate(async (sel) => { const el = document.querySelector(sel); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 300); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150)))); }, sel);
    const r = await p.evaluate((sel) => {
      const s = document.querySelector(sel).getBoundingClientRect();
      const ph = document.querySelector('.why .photo').getBoundingClientRect(), why = document.querySelector('.why').getBoundingClientRect();
      return { top: s.top, h: s.height, whyTop: why.top, pw: ph.width, cw: document.documentElement.clientWidth };
    }, sel);
    // the join sits at the section line, where the #top cap's shoulder (x ≈ 0.47 of the photo) turns into #side
    const jx = Math.round(r.pw * 0.47);
    const clip = mode === 'footer' ? { x: 0, y: r.top, width: r.cw, height: Math.min(r.h, 1400 - r.top) }
      : mode === 'join' ? { x: Math.max(0, jx - 90), y: r.whyTop - 70, width: 200, height: 150 }
      : { x: 0, y: r.whyTop - 140, width: Math.min(r.cw, Math.round(r.pw + 160)), height: 260 };
    await p.screenshot({ clip, path: `${DIR}${name}.png` });
    done.push(`${name}.png ${clip.width}×${Math.round(clip.height)}@${dpr}x`);
    await ctx.close();
  }
  return done.join('\n');
}
