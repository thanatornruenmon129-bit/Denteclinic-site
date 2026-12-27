// Task P1-A17 (Task 9): the Thai pages must not have moved.
//   old = the build before the task, for-claude/scratch/t9-base/; new = dist/. Both served on 8123.
// Every element of every Thai page, absolute boxes: home at 7 widths, all other pages at 360 and 1440.
// Compared: box (0.1px), colours, font size, leaf text. The English pages are new and are left out.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a17-boxdiff.playwright.js" }
async (page) => {
  const NEW = 'http://127.0.0.1:8123/', OLD = `${NEW}for-claude/scratch/t9-base/`;
  const browser = page.context().browser();
  const dump = async (p, url) => {
    const r = await p.goto(url); if (!r.ok()) throw new Error(`${r.status()} ${url}`);
    return p.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((ok) => setTimeout(ok, 300));   // main.js redraws the First visit path after the fonts load
      const f = (v) => Math.round(v * 10) / 10;
      return [...document.body.querySelectorAll('*')].map((e) => {
        const q = e.getBoundingClientRect(), s = getComputedStyle(e);
        return `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${[f(q.left + scrollX), f(q.top + scrollY), f(q.width), f(q.height)].join(',')} ${s.color} ${s.backgroundColor} ${s.fontSize} ${e.children.length === 0 ? e.textContent.trim() : ''}`;
      });
    });
  };
  const inner = async (p, list) => {
    await p.goto(`${OLD}${list}/index.html`);
    return p.evaluate((d) => [...new Set([...document.querySelectorAll('main a')].map((a) => a.getAttribute('href')).filter((h) => /^[a-z0-9-]+\/index\.html$/.test(h)))].map((h) => `${d}/${h}`), list);
  };
  const out = []; let total = 0, elements = 0;
  for (const [w, mobile] of [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false], [1920, false]]) {
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
    const p = await ctx.newPage(), urls = ['index.html'];
    if (w === 360 || w === 1440) urls.push('404.html', ...['promotions', 'about', 'dentists', 'services', 'reviews', 'articles', 'faq', 'contact', 'privacy'].map((x) => `${x}/index.html`), ...await inner(p, 'services'), ...await inner(p, 'articles'));
    for (const u of urls) {
      const a = await dump(p, OLD + u), b = await dump(p, NEW + u), diffs = [];
      if (a.length !== b.length) diffs.push(`elements ${a.length} → ${b.length}`);
      for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) diffs.push(`${a[i]} → ${b[i]}`);
      total += diffs.length; elements += b.length;
      if (diffs.length) out.push(`${u} ${w}: ${diffs.length} of ${b.length}\n   ${diffs.slice(0, 3).join('\n   ')}`);
    }
    out.push(`${w}: ${urls.length} pages`);
    await ctx.close();
  }
  out.push(`TOTAL: ${total} differences in ${elements} elements`);
  return out.join('\n');
}
