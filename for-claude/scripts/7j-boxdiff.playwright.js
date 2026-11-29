// Task 7J: box diff of every visible element against the site of commit a6e491c, exported to
// for-claude/scratch/base-a6e491c/ (git archive a6e491c index.html assets | tar -x -C for-claude/scratch/base-a6e491c).
// Elements are paired by DOM order of (tag, class); rects are page coordinates, rounded to 0.1px.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/7j-boxdiff.playwright.js" }
async (page) => {
  const NEW = 'http://127.0.0.1:8123/', OLD = 'http://127.0.0.1:8123/for-claude/scratch/base-a6e491c/';
  const WIDTHS = [[320, true], [360, true], [768, false], [900, false], [1023, false], [1024, false], [1440, false], [1920, false]];
  const browser = page.context().browser();
  const dump = async (url, w, mobile) => {
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
    const p = await ctx.newPage(); await p.goto(url);
    const r = await p.evaluate(async () => {
      await document.fonts.ready;
      return [...document.body.querySelectorAll('*')].map((e) => { const q = e.getBoundingClientRect(); const f = (v) => Math.round(v * 10) / 10; return { k: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, b: [f(q.left + scrollX), f(q.top + scrollY), f(q.width), f(q.height)] }; });
    });
    await ctx.close(); return r;
  };
  const out = [];
  for (const [w, mobile] of WIDTHS) {
    const a = await dump(OLD, w, mobile), b = await dump(NEW, w, mobile);
    const diffs = [];
    if (a.length !== b.length) diffs.push(`element count ${a.length} → ${b.length}`);
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      if (a[i].k !== b[i].k) { diffs.push(`#${i} ${a[i].k} ≠ ${b[i].k}`); continue; }
      if (a[i].b.some((v, j) => Math.abs(v - b[i].b[j]) > 0.15)) diffs.push(`${a[i].k}: ${a[i].b.join(',')} → ${b[i].b.join(',')}`);
    }
    out.push(`${w}${mobile ? ' mobile' : ''}: ${a.length} elements, ${diffs.length} differ${diffs.length ? '\n   ' + diffs.slice(0, 12).join('\n   ') : ''}`);
  }
  return out.join('\n');
}
