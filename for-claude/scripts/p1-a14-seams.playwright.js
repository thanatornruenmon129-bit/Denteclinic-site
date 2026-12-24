// Task P1-A14: looks for thin lines at section joins, in the real pixels. For every full-width band edge on a page (top and
// bottom of each element as wide as the page) it photographs a strip of 8px above to 8px below the edge and counts the
// columns in which one device-pixel row (or two) has another colour than the equal rows directly above and below it.
// A line = at least 20 % of the columns. Also names the colours just above and below, so a plain colour step is seen too.
// SITE, PAGES, WIDTHS and SCALES are filled in by p1-a14-seams.mjs.
// Usage: node for-claude/scripts/p1-a14-seams.mjs <out-name> <site-url> <home|all> ; then
//   browser_run_code_unsafe { filename: "for-claude/scratch/p1-a14-seams.playwright.js" } → for-claude/scratch/<out-name>.txt
async (page) => {
  const SITE = '__SITE__', NAME = '__NAME__', PAGES = __PAGES__, WIDTHS = __WIDTHS__, SCALES = __SCALES__;
  const browser = page.context().browser();
  const tool = await browser.newPage();   // decodes the photos
  const rows = [], totals = {};
  for (const scale of SCALES) {
    for (const w of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, deviceScaleFactor: scale });
      const p = await ctx.newPage();
      for (const url of PAGES) {
        await p.goto(SITE + url);
        await p.addStyleTag({ content: '.action-bar,.site-header{visibility:hidden !important} html{scroll-behavior:auto !important}' });
        await p.evaluate(async () => { await document.fonts.ready; for (const i of document.images) { i.loading = 'eager'; await i.decode().catch(() => {}); } });
        const edges = await p.evaluate(() => {
          const full = document.documentElement.clientWidth, seen = new Map();
          const name = (e) => (e.id && `#${e.id}`) || `.${(e.getAttribute('class') || e.tagName).split(' ').filter((c) => c !== 'section').pop()}`;
          for (const e of document.querySelectorAll('main, main *, footer')) {
            const r = e.getBoundingClientRect();
            if (r.width < full - 1 || r.height < 24 || e.closest('svg')) continue;
            for (const [side, y] of [['top', r.top + scrollY], ['bottom', r.bottom + scrollY]]) {
              const key = Math.round(y * 4) / 4;
              if (key > 8 && key < document.documentElement.scrollHeight - 8) seen.set(key, [...(seen.get(key) ?? []), `${name(e)} ${side}`]);
            }
          }
          return [...seen].sort((a, b) => a[0] - b[0]).map(([y, who]) => ({ y, who: who.slice(0, 3).join(' = ') }));
        });
        for (const { y, who } of edges) {
          const top = await p.evaluate((t) => { scrollTo(0, t - 400); return t - scrollY; }, y);
          const png = (await p.screenshot({ clip: { x: 0, y: Math.floor(top) - 8, width: w, height: 17 } })).toString('base64');
          const r = await tool.evaluate(async (b64) => {
            const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${b64}`)).blob());
            const c = new OffscreenCanvas(img.width, img.height), g = c.getContext('2d');
            g.drawImage(img, 0, 0);
            const d = g.getImageData(0, 0, img.width, img.height).data, W = img.width, H = img.height;
            const diff = (x, a, b) => Math.max(...[0, 1, 2].map((k) => Math.abs(d[(a * W + x) * 4 + k] - d[(b * W + x) * 4 + k])));
            const hex = (x, yy) => '#' + [0, 1, 2].map((k) => d[(yy * W + x) * 4 + k].toString(16).padStart(2, '0')).join('');
            let best = { share: 0 };
            for (const thick of [1, 2]) {
              for (let yy = 1; yy + thick < H; yy++) {
                let n = 0, at = -1;
                for (let x = 0; x < W; x++) if (diff(x, yy - 1, yy + thick) <= 1 && diff(x, yy - 1, yy) >= 2 && diff(x, yy + thick, yy + thick - 1) >= 2) { n++; at = x; }
                if (n / W > best.share) best = { share: n / W, row: yy, thick, line: hex(at, yy), around: hex(at, yy - 1) };
              }
            }
            return { ...best, above: hex(3, 0), below: hex(3, H - 1) };
          }, png);
          const line = r.share >= 0.2, key = `${url}|${who}`;
          totals[key] ??= { n: 0, lines: 0, colours: new Set() };
          totals[key].n++; totals[key].lines += line; totals[key].colours.add(`${r.above}/${r.below}`);
          if (line) rows.push(`LINE ${url} ${who} @${w}×${scale}: ${Math.round(r.share * 100)}% of the width, ${r.thick}px row ${r.line} between ${r.around}`);
        }
      }
      await ctx.close();
    }
  }
  await tool.close();
  const sum = Object.entries(totals).map(([k, t]) => `${t.lines ? 'LINE' : 'ok  '} ${k}: ${t.lines} of ${t.n}; colours above/below at the left: ${[...t.colours].slice(0, 3).join(' ')}`);
  await page.request.post(`http://127.0.0.1:8125/${NAME}`, { data: [...sum, '', ...rows].join('\n') });
  return sum.join('\n').slice(0, 9000);
}
