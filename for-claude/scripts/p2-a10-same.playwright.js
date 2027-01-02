async (page) => {
  // P2-A10: every page except /services/braces/ and /services/crowns/, before and after, whole, as pictures, compared point by point in the page itself, and
  // the place of title, booking button and model on /services/braces/. A page that differs is taken once more as it was before: what already differs between
  // those two (a lazy picture, the clock) is named, not counted. Server: p1-a18-serve.mjs on 8130; copies of the built site in
  // for-claude/scratch/p2-a10/before/ and after/; the list of pages in for-claude/scratch/p2-a10/after/pages.json (p2-a10-copy.mjs).
  const browser = page.context().browser(), B = 'http://127.0.0.1:8130/p2-a10/', out = [];
  const ctx0 = await browser.newContext(), tool = await ctx0.newPage(); await tool.goto(`${B}after/404.html`);
  const PAGES = await tool.evaluate(async () => (await fetch('pages.json')).json());
  const differ = (a, b) => tool.evaluate(async ([x, y]) => { const load = async (s) => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return [i.width, i.height, g.getImageData(0, 0, i.width, i.height).data]; }; const [p, q] = [await load(x), await load(y)]; if (p[0] !== q[0] || p[1] !== q[1]) return 1e9; let n = 0; for (let i = 0; i < p[2].length; i += 4) if (Math.abs(p[2][i] - q[2][i]) + Math.abs(p[2][i + 1] - q[2][i + 1]) + Math.abs(p[2][i + 2] - q[2][i + 2]) > 6) n += 1; return n; }, [a.toString('base64'), b.toString('base64')]);
  const shot = async (site, url, w, h) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }), p = await ctx.newPage(); await p.goto(`${B}${site}/${url}`); await p.addStyleTag({ content: '.action-bar{visibility:hidden}canvas{visibility:hidden!important}' });
    await p.evaluate(async () => { document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }); await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => 0))); await new Promise((r) => setTimeout(r, 400)); });
    const s = await p.screenshot({ fullPage: true }); await ctx.close(); return s;
  };
  const jobs = PAGES.flatMap((u) => [[u, 1366, 768], [u, 390, 844]]), count = jobs.length; let same = 0;
  const lane = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) { const a = await shot('before', ...j), d = await differ(a, await shot('after', ...j)); if (d === 0) { same += 1; continue; } const own = await differ(a, await shot('before', ...j)); out.push(`${own !== 0 && d <= own * 1.5 ? 'PASS' : 'FAIL'} ${j[0]} ${j[1]}: ${d} points differ (before against itself: ${own})`); } };
  await Promise.all(Array.from({ length: 5 }, lane)); await ctx0.close();
  out.unshift(`PASS ${same} of ${count} pictures (${PAGES.length} pages, 1366 and 390) are the same point by point`);
  for (const [w, h] of [[320, 640], [390, 844], [820, 1180], [1024, 768], [1366, 768], [1920, 1080], [844, 390]]) {
    const got = [];
    for (const site of ['before', 'after']) { const ctx = await browser.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage(); await p.goto(`${B}${site}/services/braces/index.html`); got.push(await p.evaluate(async () => { await document.fonts.ready; return ['h1', '.page-header .btn, .braces-head .btn', '.braces__still'].map((s) => { const r = document.querySelector(`main ${s}`.replace(/, /g, ', main ')).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((n) => Math.round(n)).join(' '); }).join(' | '); })); await ctx.close(); }
    out.push(`${got[0] === got[1] ? 'PASS' : 'FAIL'} braces ${w}x${h}: title | button | model ${got[0] === got[1] ? 'where they stood' : `${got[0]}  ->  ${got[1]}`}`);
  }
  return out.join('\n');
}
