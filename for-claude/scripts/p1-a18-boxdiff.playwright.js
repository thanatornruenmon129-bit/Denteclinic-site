// Task P1-A18 (Task 10): what moved on the pages, Thai and English.
//   old = the build before the task, for-claude/scratch/t10-before/ (fonts from Google); new = dist/. Both served on 8123.
// Every element, absolute boxes (0.1px), colours, font size, leaf text: the two homes at 7 widths, all other pages at 360 and 1440.
// The new language link itself is left out on the new side, so that the rest can be compared one to one.
// Differences are grouped: inside the header, the English review section and below it, the privacy text, anything else.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a18-boxdiff.playwright.js" }
async (page) => {
  const NEW = 'http://127.0.0.1:8123/', OLD = `${NEW}for-claude/scratch/t10-before/`;
  const browser = page.context().browser();
  const dump = async (p, url) => {
    const r = await p.goto(url); if (!r.ok()) throw new Error(`${r.status()} ${url}`);
    return p.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((ok) => setTimeout(ok, 300));   // main.js redraws the First visit path after the fonts load
      const f = (v) => Math.round(v * 10) / 10;
      return [...document.body.querySelectorAll('*')].filter((e) => !e.closest('.lang-link, .site-nav__lang')).map((e) => {
        const q = e.getBoundingClientRect(), s = getComputedStyle(e);
        return { header: !!e.closest('.site-header'), key: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${[f(q.left + scrollX), f(q.top + scrollY), f(q.width), f(q.height)].join(',')} ${s.color} ${s.backgroundColor} ${s.fontSize} ${e.children.length === 0 ? e.textContent.trim() : ''}` };
      });
    });
  };
  const jobs = [];
  for (const [w, mobile] of [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false], [1920, false]]) jobs.push([w, mobile, 'index.html'], [w, mobile, 'en/index.html']);
  const p0 = await browser.newPage();
  const inner = async (list) => {
    await p0.goto(`${OLD}${list}/index.html`);
    return p0.evaluate((d) => [...new Set([...document.querySelectorAll('main a')].map((a) => a.getAttribute('href')).filter((h) => /^[a-z0-9-]+\/index\.html$/.test(h)))].map((h) => `${d}/${h}`), list);
  };
  const others = ['404.html', ...['promotions', 'about', 'dentists', 'services', 'reviews', 'articles', 'faq', 'contact', 'privacy', 'en/services', 'en/contact'].map((x) => `${x}/index.html`), ...await inner('services'), ...await inner('articles'), ...await inner('en/services')];
  await p0.close();
  for (const u of others) jobs.push([360, true, u], [1440, false, u]);
  const count = jobs.length, out = [], sum = { header: 0, 'English home below the header': 0, 'privacy text': 0, other: 0 }; let elements = 0;
  const lane = async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const [w, mobile, u] = j, ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
      const p = await ctx.newPage(), a = await dump(p, OLD + u), b = await dump(p, NEW + u), diffs = {};
      elements += b.length;
      if (a.length !== b.length) (diffs[u === 'en/index.html' ? 'English home below the header' : 'other'] ??= []).push(`elements ${a.length} → ${b.length}`);
      for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i].key !== b[i].key) (diffs[b[i].header ? 'header' : u === 'en/index.html' ? 'English home below the header' : u === 'privacy/index.html' ? 'privacy text' : 'other'] ??= []).push(`${a[i].key} → ${b[i].key}`);
      for (const [k, d] of Object.entries(diffs)) { sum[k] += d.length; out.push(`${u} ${w} ${k}: ${d.length}\n   ${d.slice(0, k === 'other' ? 4 : 1).map((x) => x.slice(0, 260)).join('\n   ')}`); }
      await ctx.close();
    }
  };
  await Promise.all([1, 2, 3, 4].map(lane));
  return `${out.sort().join('\n')}\nTOTAL: ${count} page views, ${elements} elements; differences ${JSON.stringify(sum)}`;
}
