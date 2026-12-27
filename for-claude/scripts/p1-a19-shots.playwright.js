// Task P1-A19: whole-page pictures of the fixture releases, to look at every page at 360 and 1440 (four pages at a time).
// Needs: p1-a19-release.mjs, then serve.mjs 8131 rel-full, 8132 rel-least, 8133 rel-rect, 8123 dist.
// Output: for-claude/scratch/shots/<name>-<width>.png. Tall pages are cut in parts of 2400 CSS px: -a, -b, -c ...
// To take only some: set globalThis is not possible here, so edit JOBS or call it with the default list.
async (page) => {
  const FULL = 'http://127.0.0.1:8131/', LEAST = 'http://127.0.0.1:8132/', RECT = 'http://127.0.0.1:8133/', PREVIEW = 'http://127.0.0.1:8123/';
  const JOBS = [['full-home', FULL], ['least-home', LEAST], ['rect-home', RECT], ['preview-home', PREVIEW],
    ['least-contact', `${LEAST}contact/`], ['preview-contact', `${PREVIEW}contact/`]].flatMap(([n, u]) => [360, 1440].map((w) => [n, u, w]));
  const browser = page.context().browser(), done = [];
  const work = async () => {
    for (let job; (job = JOBS.shift());) {
      const [name, url, width] = job;
      const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 1 });
      const p = await ctx.newPage();
      await p.goto(url); await p.evaluate(() => document.fonts.ready);
      await p.evaluate(async () => { for (const i of document.images) i.loading = 'eager'; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
      await p.addStyleTag({ content: '.action-bar, .site-header { position: static !important; }' });
      const h = await p.evaluate(() => document.documentElement.scrollHeight), part = 2400;
      for (let y = 0, i = 0; y < h; y += part, i++) {
        await p.screenshot({ path: `for-claude/scratch/shots/${name}-${width}-${'abcdefgh'[i]}.png`, fullPage: true, clip: { x: 0, y, width, height: Math.min(part, h - y) } });
      }
      done.push(`${name}-${width}: ${h}px`);
      await ctx.close();
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  return done.join('\n');
}
