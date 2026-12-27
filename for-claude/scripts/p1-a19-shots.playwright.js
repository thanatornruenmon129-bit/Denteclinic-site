// Task P1-A19: whole-page pictures of EVERY page of the two fixture releases (the pages of sitemap.xml and 404.html) at 360 and
// 1440, six at a time, for p1-a19-sheets.py. Needs p1-a19-release.mjs, then serve.mjs 8131 rel-full and 8132 rel-least.
// Output: for-claude/scratch/pages/<site>-<width>-<nn>-<page>.png; the header and the phone bar stand once, not over the content.
// "sync": a whole-page capture enlarges the window, and a picture still being decoded again would be missing (never in the window itself).
async (page) => {
  const SITES = [['full', 'http://127.0.0.1:8131'], ['least', 'http://127.0.0.1:8132']], jobs = [], done = [];
  for (const [site, base] of SITES) {
    const xml = await (await page.request.get(`${base}/sitemap.xml`)).text();
    const paths = [...xml.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]);
    [...paths, '/404.html'].forEach((path, i) => { for (const w of [360, 1440]) jobs.push([site, base, path, w, i]); });
  }
  const browser = page.context().browser();
  const work = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage();
    for (let job; (job = jobs.shift());) {
      const [site, base, path, width, i] = job;
      await p.setViewportSize({ width, height: 900 });
      await p.goto(base + path);
      await p.addStyleTag({ content: '.action-bar, .site-header { position: static !important; } ::-webkit-scrollbar { display: none; }' });
      await p.evaluate(async () => { for (const im of document.images) { im.loading = 'eager'; im.decoding = 'sync'; } await document.fonts.ready; await Promise.all([...document.images].map((im) => im.decode().catch(() => {}))); });
      await p.waitForTimeout(150);
      const name = path === '/' ? 'home' : path.replace(/^\/|\/$|\.html$/g, '').replace(/\//g, '_');
      await p.screenshot({ path: `for-claude/scratch/pages/${site}-${width}-${String(i).padStart(2, '0')}-${name}.png`, fullPage: true });
      done.push(1);
    }
    await ctx.close();
  };
  await Promise.all(Array.from({ length: 6 }, work));
  return `${done.length} pictures`;
}
