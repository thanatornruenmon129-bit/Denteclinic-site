// Task P1-A8 (Phase 1 Task 3b): home and /services/ must not change. The 8-0c box-dump method (every element in <body>,
// DOM order of tag+class, page coordinates, 0.1px) plus the text of every leaf and the main computed colours, on both
// pages at 9 widths. MODE 'save' POSTs the dump to lc-sink.mjs (port 8125 → for-claude/scratch/p1-a8-before-boxes.txt);
// MODE 'diff' compares the live pages with it (tolerance 0).
// The pages under test are whatever the server on 8123 serves (dist/, serve.mjs).
// Usage: set MODE, then browser_run_code_unsafe { filename: "for-claude/scripts/p1-a8-boxdiff.playwright.js" }
async (page) => {
  const MODE = 'diff';        // 'save' | 'diff'
  const NAME = 'p1-a8-before-boxes';
  // 'save' reads the build of commit 3ab7c0c (before this task), made in scratch/p1-a8-old/ with git archive + build.mjs --preview
  const BASE = MODE === 'save' ? 'http://127.0.0.1:8123/for-claude/scratch/p1-a8-old/dist/' : 'http://127.0.0.1:8123/';
  const PAGES = ['index.html', 'services/index.html'];
  const WIDTHS = [[320, true], [360, true], [390, true], [768, false], [1024, false], [1100, false], [1250, false], [1440, false], [1920, false]];
  const browser = page.context().browser();
  const data = {};
  for (const url of PAGES) {
    for (const [w, mobile] of WIDTHS) {
      const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
      const p = await ctx.newPage(); await p.goto(BASE + url);
      data[`${url} ${w}${mobile ? 'm' : ''}`] = await p.evaluate(async () => {
        await document.fonts.ready;
        // main.js redraws the First visit path (ResizeObserver) after the fonts change the text height: on a cold cache the
        // first page was read before that redraw (path 338.5px instead of 310.5px on the same build), so let it settle.
        await new Promise((r) => setTimeout(r, 300));
        const f = (v) => Math.round(v * 10) / 10;
        return [...document.body.querySelectorAll('*')].map((e) => {
          const q = e.getBoundingClientRect(), s = getComputedStyle(e);
          return `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${[f(q.left + scrollX), f(q.top + scrollY), f(q.width), f(q.height)].join(',')} ${s.color} ${s.backgroundColor} ${s.fontSize} ${e.children.length === 0 ? e.textContent.trim() : ''}`;
        });
      });
      await ctx.close();
    }
  }
  if (MODE === 'save') {
    const saved = await page.request.post(`http://127.0.0.1:8125/${NAME}`, { data: JSON.stringify(data), headers: { 'content-type': 'text/plain; charset=utf-8' } });
    if (!saved.ok()) throw new Error(`lc-sink did not save: ${saved.status()}`);
    return Object.entries(data).map(([k, v]) => `${k}: ${v.length} elements saved`).join('\n');
  }
  const base = await (await page.request.get(`${BASE}for-claude/scratch/${NAME}.txt?t=${Date.now()}`)).json();
  const out = []; let total = 0;
  for (const k of Object.keys(data)) {
    const a = base[k], b = data[k], diffs = [];
    if (a.length !== b.length) diffs.push(`element count ${a.length} → ${b.length}`);
    for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) diffs.push(`#${i} ${a[i]} → ${b[i]}`);
    total += diffs.length;
    out.push(`${k}: ${b.length} elements, ${diffs.length} differences${diffs.length ? `\n   ${diffs.slice(0, 15).join('\n   ')}` : ''}`);
  }
  out.push(`TOTAL: ${total} differences on home and /services/`);
  return out.join('\n');
}
