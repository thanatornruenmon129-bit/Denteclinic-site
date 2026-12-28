// Task P1-A19 (Task 11): what moved on the pages. old = the build before the task (for-claude/scratch/t11-before), new = dist/, both on 8123.
// Every element, except the ตัวอย่าง badges (hidden on both sides: the new flags add some) and the spans around kept words. Boxes are taken
// inside the parent (0.1px), so that one taller paragraph is one difference and not also everything below it; plus colours, font, own text.
// Both homes at 7 widths, all other pages at 360 and 1440. Differences are grouped by what differs, with one example each.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a19-boxdiff.playwright.js" }
async (page) => {
  const NEW = 'http://127.0.0.1:8123/', OLD = `${NEW}for-claude/scratch/t11-before/`, browser = page.context().browser(), t0 = Date.now();
  const dump = async (p, url) => {
    const r = await p.goto(url); if (!r.ok()) throw new Error(`${r.status()} ${url}`);
    await p.addStyleTag({ content: '.sample-badge { display: none !important; }' });
    return p.evaluate(async () => {
      await document.fonts.ready; await new Promise((ok) => setTimeout(ok, 250));
      const f = (v) => Math.round(v * 10) / 10, kept = (e) => e.matches('.nobreak') && !e.children.length;
      const own = (e) => [...e.childNodes].map((n) => (n.nodeType === 3 ? n.data : n.nodeType === 1 && kept(n) ? n.textContent : '')).join('').replace(/\s+/g, ' ').trim();
      return [...document.body.querySelectorAll('*')].filter((e) => !kept(e) && !e.matches('.sample-badge, script')).map((e) => {
        const q = e.getBoundingClientRect(), o = e.parentElement.getBoundingClientRect(), s = getComputedStyle(e);
        return { name: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, text: own(e), box: [q.left - o.left, q.top - o.top, q.width, q.height].map(f), look: [s.color, s.backgroundColor, s.fontSize, s.fontWeight].join(' '), lines: Math.round(q.height / (parseFloat(s.lineHeight) || 1e9)), changed: false };
      });
    });
  };
  const jobs = [], xml = await (await page.request.get('http://127.0.0.1:8131/sitemap.xml')).text();
  for (const u of ['index.html', 'en/index.html']) for (const w of [320, 360, 390, 768, 1024, 1440, 1920]) jobs.push([w, u]);
  for (const u of [...[...xml.matchAll(/<loc>https?:\/\/[^/]+\/([^<]*)<\/loc>/g)].map((m) => m[1]).filter((x) => x && x !== 'en/').map((x) => `${x}index.html`), '404.html']) jobs.push([360, u], [1440, u]);
  const views = jobs.length, groups = new Map(); let elements = 0, same = 0;
  const note = (k, where, ex) => { const g = groups.get(k) ?? { n: 0, where: new Set(), ex }; g.n++; g.where.add(where); groups.set(k, g); };
  const lane = async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const [w, u] = j, m = w < 768, ctx = await browser.newContext({ viewport: { width: w, height: m ? 740 : 900 }, isMobile: m, hasTouch: m, deviceScaleFactor: m ? 2 : 1 }), p = await ctx.newPage();
      const a = await dump(p, OLD + u), b = await dump(p, NEW + u), where = `${u} ${w}`; elements += b.length;
      // walk both lists together: an element only on one side (same name and text not found within 6) is noted and skipped
      let i = 0, k = 0;
      while (i < a.length && k < b.length) {
        const x = a[i], y = b[k];
        if (x.name !== y.name) {
          const ny = b.slice(k, k + 7).findIndex((e) => e.name === x.name), nx = a.slice(i, i + 7).findIndex((e) => e.name === y.name);
          if (ny > 0 && (nx < 0 || ny <= nx)) { for (const e of b.slice(k, k + ny)) note(`new: ${e.name}`, where, e.text); k += ny; } else if (nx > 0) { for (const e of a.slice(i, i + nx)) note(`gone: ${e.name}`, where, e.text); i += nx; } else { note(`other: ${x.name} → ${y.name}`, where, y.text); i++; k++; }
          continue;
        }
        if (x.text !== y.text) note(`text: ${x.name}`, where, `"${x.text.slice(0, 60)}" → "${y.text.slice(0, 60)}"`);
        else if (x.look !== y.look) note(`look: ${x.name}`, where, `${x.look} → ${y.look}`);
        else if (x.box.join() !== y.box.join()) note(`${x.lines !== y.lines && y.text ? 'lines' : 'box'}: ${x.name}`, where, `${x.box} → ${y.box} ${y.text.slice(0, 50)}`);
        else same++;
        i++; k++;
      }
      await ctx.close();
    }
  };
  await Promise.all([1, 2, 3, 4].map(lane));
  return `${views} page views, ${elements} elements, ${same} the same, ${Math.round((Date.now() - t0) / 1000)} s\n` + [...groups].sort((a, b) => b[1].n - a[1].n).map(([k, g]) => `${g.n}× ${k}  [${[...g.where].slice(0, 3).join('; ')}${g.where.size > 3 ? ` +${g.where.size - 3}` : ''}]  ${g.ex.slice(0, 150)}`).join('\n');
}
