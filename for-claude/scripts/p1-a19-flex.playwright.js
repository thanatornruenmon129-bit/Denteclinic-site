// Task P1-A19: (1) no kept word (.nobreak) may be a direct part of a flex or grid box (it would get the box's gap around it), on every
// page of rel-full (8131), and (2) a control for p1-a19-audit.playwright.js: planted faults must be seen by the same measurements.
async (page) => {
  const BASE = 'http://127.0.0.1:8131', ctx = await page.context().browser().newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), out = [];
  const xml = await (await page.request.get(`${BASE}/sitemap.xml`)).text(), paths = [...[...xml.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]), '/404.html'];
  let words = 0;
  for (const path of paths) {
    await p.goto(BASE + path);
    const r = await p.evaluate(() => { const all = [...document.querySelectorAll('.nobreak')]; return { n: all.length, bad: all.filter((e) => /flex|grid/.test(getComputedStyle(e.parentElement).display) && e.parentElement.childNodes.length > 1).map((e) => `${e.parentElement.tagName}.${e.parentElement.className}: ${e.parentElement.textContent.trim().slice(0, 40)}`) }; });
    words += r.n; for (const b of r.bad) out.push(`${path} ${b}`);
  }
  await ctx.close();
  return `${paths.length} pages, ${words} kept pieces, ${out.length} directly in a flex or grid box\n${out.join('\n')}`;
}
