// Task 7L screenshots → for-claude/screenshots/task7l-*.png (plain clips in a tall viewport, per 7G), the same viewports
// of the a6e491c state (end of 7H/7I, exported to for-claude/scratch/base-a6e491c/) → for-claude/scratch/a6e491c-*.png,
// and a box diff of the Why pieces (section, media, photo, img, paper layer, droplets) now vs a6e491c.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/7l-shots.playwright.js" } (local server on :8123)
async (page) => {
  const ROOT = 'C:/Users/hp/Desktop/dente web/for-claude/';
  const HTTP = 'http://127.0.0.1:8123/', OLD = `${HTTP}for-claude/scratch/base-a6e491c/`;
  const FILE = 'file:///C:/Users/hp/Desktop/dente%20web/dist/index.html';   // P1-A5: the built page
  const browser = page.context().browser();
  const settle = (p) => p.evaluate(async () => { for (const i of document.querySelectorAll('img')) i.loading = 'eager'; await document.fonts.ready; for (const i of document.querySelectorAll('img')) await i.decode().catch(() => {}); });
  const open = async (url, w, mobile) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: 1400 }, deviceScaleFactor: mobile ? 2 : 1, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
    const p = await ctx.newPage(); await p.goto(url); await settle(p);
    await p.addStyleTag({ content: '.site-header, .action-bar { visibility: hidden !important; }' });
    await p.evaluate(async () => { window.scrollTo(0, document.querySelector('.why').getBoundingClientRect().top + scrollY - 300); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150)))); });
    return { ctx, p };
  };
  const shoot = async (p, path) => {
    const r = await p.evaluate(() => { const s = document.querySelector('.why').getBoundingClientRect(); return { top: s.top, h: s.height, cw: document.documentElement.clientWidth }; });
    const clip = { x: 0, y: r.top - 120, width: r.cw, height: r.h + 140 };   // 120px of Promotions above the section line
    await p.screenshot({ clip, path }); return `${clip.width}×${Math.round(clip.height)}`;
  };
  const boxes = (p) => p.evaluate(() => {
    const sec = document.querySelector('.why').getBoundingClientRect(); const f = (v) => Math.round(v * 10) / 10;
    return ['.why', '.why__media', '.why .photo', '.why .photo img', '.why__edge-back', '.why__drop'].flatMap((sel) => [...document.querySelectorAll(sel)].map((e, i) => { const q = e.getBoundingClientRect(); return [`${sel}${i ? '#' + i : ''}`, [f(q.left - sec.left), f(q.top - sec.top), f(q.width), f(q.height)].join(',')]; }));
  });
  const out = [];
  for (const [name, w, mobile] of [['why-1024', 1024], ['why-1440', 1440], ['why-1920', 1920], ['why-360', 360, true]]) {
    const now = await open(HTTP, w, mobile), old = await open(OLD, w, mobile);
    out.push(`task7l-${name}.png ${await shoot(now.p, `${ROOT}screenshots/task7l-${name}.png`)}; a6e491c-${name}.png ${await shoot(old.p, `${ROOT}scratch/a6e491c-${name}.png`)}`);
    const a = await boxes(old.p), b = await boxes(now.p);
    const diff = b.filter(([k, v], i) => !a[i] || a[i][0] !== k || a[i][1] !== v).map(([k, v]) => `${k} ${(a.find((x) => x[0] === k) || [, '-'])[1]} → ${v}`);
    out.push(`   Why boxes vs a6e491c at ${w}${mobile ? ' mobile' : ''}: ${b.length} pieces, ${diff.length} differ${diff.length ? ': ' + diff.join(' | ') : ''}`);
    await now.ctx.close(); await old.ctx.close();
  }
  const f = await open(FILE, 1440, false);
  out.push(`task7l-file-1440.png ${await shoot(f.p, `${ROOT}screenshots/task7l-file-1440.png`)} (file://)`);
  await f.ctx.close();
  return out.join('\n');
}
