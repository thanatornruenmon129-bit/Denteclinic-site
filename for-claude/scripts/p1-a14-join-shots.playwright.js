// Task P1-A14: the section joins at 1536 with deviceScaleFactor 1.25, enlarged 6 times without smoothing (true colours),
// opened from disk (file://, as Pao opens the page): "before" = for-claude/scratch/p1-a14-before, "after" = dist.
// Writes for-claude/screenshots/p1-a14-join-{hero,services,footer}-{before,after}-1536x1.25.png, and for the inner pages
// p1-a14-join-inner-footer-{before,after}-1536x1.25.png. A missing folder is skipped.
// A second set at 1280 with scale 1.1, where all three home lines showed, with the contrast raised so the line is easy to see
// (colours not true there): …-1280x1.1-contrast.png.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a14-join-shots.playwright.js" }
async (page) => {
  const ROOT = 'C:/Users/hp/Desktop/dente web';
  const browser = page.context().browser(), out = [];
  for (const [W, S, tag, filter] of [[1536, 1.25, '1536x1.25', 'none'], [1280, 1.1, '1280x1.1-contrast', 'brightness(.51) contrast(10)']])
  for (const [when, dir] of [['before', 'for-claude/scratch/p1-a14-before'], ['after', 'dist']]) {
    const ctx = await browser.newContext({ viewport: { width: W, height: 800 }, deviceScaleFactor: S });
    const p = await ctx.newPage();
    for (const [name, file, sel, side] of [['hero', 'index.html', '.hero', 'bottom'], ['services', 'index.html', '.services', 'bottom'], ['footer', 'index.html', '.site-footer', 'top'], ['inner-footer', 'services/index.html', '.site-footer', 'top']]) {
      await p.goto(encodeURI(`file:///${ROOT}/${dir}/${file}`));
      await p.addStyleTag({ content: '.action-bar,.site-header{visibility:hidden !important} html{scroll-behavior:auto !important}' });
      await p.evaluate(async () => { await document.fonts.ready; for (const i of document.images) { i.loading = 'eager'; await i.decode().catch(() => {}); } });
      const y = await p.evaluate(([s, k]) => { const at = () => document.querySelector(s).getBoundingClientRect()[k]; scrollTo(0, at() + scrollY - 400); return at(); }, [sel, side]);
      const b64 = (await p.screenshot({ clip: { x: 300, y: Math.floor(y) - (side === 'top' ? 8 : 22), width: 160, height: 48 } })).toString('base64');
      const t = await browser.newPage({ viewport: { width: 1200, height: 360 } });
      await t.setContent(`<body style="margin:0;overflow:hidden"><img style="display:block;width:1200px;image-rendering:pixelated;filter:${filter}" src="data:image/png;base64,${b64}">`);
      const path = `for-claude/screenshots/p1-a14-join-${name}-${when}-${tag}.png`;
      await t.screenshot({ path: `${ROOT}/${path}` });
      await t.close();
      out.push(`${path} (edge at ${y.toFixed(3)} CSS px, ${(y * S).toFixed(2)} device px)`);
    }
    await ctx.close();
  }
  return out.join('\n');
}
