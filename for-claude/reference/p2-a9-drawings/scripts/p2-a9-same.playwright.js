async (page) => {
  // P2-A9: the header of /services/braces/ and whole other pages, before and after, as pictures, compared point by point in the page itself.
  // Every page is taken twice as it was before: what already differs between those two (a lazy picture, the clock) is named, not counted.
  // Server and copies of the site as in p2-a9-speed.playwright.js.
  const browser = page.context().browser(), B = 'http://127.0.0.1:8130/p2-a9/';
  const ctx0 = await browser.newContext(), tool = await ctx0.newPage(); await tool.goto(`${B}after/404.html`);
  const differ = (a, b) => tool.evaluate(async ([x, y]) => { const load = async (s) => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0); return [i.width, i.height, g.getImageData(0, 0, i.width, i.height).data]; }; const [p, q] = [await load(x), await load(y)]; if (p[0] !== q[0] || p[1] !== q[1]) return `size ${p[0]}x${p[1]} / ${q[0]}x${q[1]}`; let n = 0; for (let i = 0; i < p[2].length; i += 4) if (Math.abs(p[2][i] - q[2][i]) + Math.abs(p[2][i + 1] - q[2][i + 1]) + Math.abs(p[2][i + 2] - q[2][i + 2]) > 6) n += 1; return n; }, [a.toString('base64'), b.toString('base64')]);
  const shot = async (site, url, w, h, part) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }), p = await ctx.newPage(); await p.goto(`${B}${site}/${url}`); await p.addStyleTag({ content: '.action-bar{visibility:hidden}canvas{visibility:hidden!important}' });
    await p.evaluate(async () => { document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }); await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => 0))); await new Promise((r) => setTimeout(r, 700)); });
    const b = part ? await p.evaluate(() => Math.floor(document.querySelector('main > .braces-head, main > *').getBoundingClientRect().bottom)) : 0, s = await p.screenshot({ fullPage: true, ...(part ? { clip: { x: 0, y: 0, width: w, height: b } } : {}) }); await ctx.close(); return s;
  };
  const JOBS = [...[[390, 844], [820, 1180], [1366, 768], [1920, 1080]].map(([w, h]) => ['services/braces/index.html', w, h, true]), ['en/services/braces/index.html', 1366, 768, true], ...['index.html', 'services/index.html', 'services/pediatric-dentistry/index.html', 'services/general-dentistry/index.html', 'about/index.html', 'faq/index.html', 'en/index.html'].flatMap((u) => [[u, 1366, 768], [u, 390, 844]])];
  const out = [];
  const lane = async () => { for (let j = JOBS.shift(); j; j = JOBS.shift()) { const [a, a2, b] = [await shot('before', ...j), await shot('before', ...j), await shot('after', ...j)], own = await differ(a, a2), d = await differ(a, b); out.push(`${d === 0 || (own !== 0 && d <= own * 1.5) ? 'PASS' : 'FAIL'} ${j[3] ? 'header of ' : ''}${j[0]} ${j[1]}: ${d} points differ${own ? ` (before against itself: ${own})` : ''}`); } };
  await Promise.all([lane(), lane(), lane()]); await ctx0.close();
  return out.sort().join('\n');
}
