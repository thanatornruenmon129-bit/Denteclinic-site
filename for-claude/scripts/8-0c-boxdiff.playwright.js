// Task 8-0b: box of every element in <body> (7J/7K method: paired by DOM order of tag+class, page coordinates, 0.1px)
// at 9 widths. MODE 'save' writes the dump to SAVE_TO (via a browser download, the MCP sandbox has no fs);
// MODE 'diff' compares the live page against the saved baseline served at BASE_URL (tolerance 0 = exact match).
// Also SHOTS: element screenshots of #why at the listed widths to SHOT_DIR/<prefix>-<width>.png.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/8-0c-boxdiff.playwright.js" } after setting MODE.
// (8-0c/8-0d copy of 8-0b-boxdiff with the #why screenshots; moved here from for-claude/scratch/ in 8A-1.)
// P1-A5: URL is whatever `node for-claude/scripts/serve.mjs` serves at / (dist/ by default; `serve.mjs 8123 .` = the
// frozen Phase 0 root page); BASE_URL loads from /for-claude/. The P1-A5 parity diff is p1-a5-boxdiff.playwright.js.
async (page) => {
  const MODE = 'diff';                       // 'save' | 'diff'
  const SHOT_PREFIX = 'task8-0-after-why';              // null = no screenshots
  const ROOT = 'C:/Users/hp/Desktop/dente web/for-claude';
  const SAVE_TO = `${ROOT}/scratch/task8-0-baseline.json`;
  const BASE_URL = 'http://127.0.0.1:8123/for-claude/scratch/task8-0-baseline.json';
  const SHOT_DIR = `${ROOT}/screenshots`;
  const SHOT_WIDTHS = [1024, 1100, 1250, 1440];
  const URL = 'http://127.0.0.1:8123/';
  const WIDTHS = [[320, true], [360, true], [390, true], [768, false], [1024, false], [1100, false], [1250, false], [1440, false], [1920, false]];
  const browser = page.context().browser();
  const ctxFor = (w, mobile) => browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
  const dump = async (w, mobile) => {
    const ctx = await ctxFor(w, mobile);
    const p = await ctx.newPage(); await p.goto(URL);
    const r = await p.evaluate(async () => {
      await document.fonts.ready;
      const f = (v) => Math.round(v * 10) / 10;
      return [...document.body.querySelectorAll('*')].map((e) => { const q = e.getBoundingClientRect(); return { k: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, b: [f(q.left + scrollX), f(q.top + scrollY), f(q.width), f(q.height)] }; });
    });
    if (SHOT_PREFIX && !mobile && SHOT_WIDTHS.includes(w)) {
      // 8-0d: lazy images — scroll #why into view, then wait until every img in it has loaded.
      await p.locator('#why').scrollIntoViewIfNeeded();
      await p.waitForFunction(() => [...document.querySelectorAll('#why img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 15000 });
      await p.locator('#why').screenshot({ path: `${SHOT_DIR}/${SHOT_PREFIX}-${w}.png` });
    }
    await ctx.close(); return r;
  };
  const data = {};
  for (const [w, mobile] of WIDTHS) data[`${w}${mobile ? 'm' : ''}`] = await dump(w, mobile);
  const out = [];
  if (MODE === 'save') {
    const json = JSON.stringify({ url: URL, widths: WIDTHS, data });
    await page.setContent('<a id="d">d</a>');
    await page.evaluate((s) => { const a = document.getElementById('d'); a.href = URL.createObjectURL(new Blob([s], { type: 'application/json' })); a.download = 'b.json'; }, json);
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#d')]);
    await dl.saveAs(SAVE_TO);
    for (const k of Object.keys(data)) out.push(`${k}: ${data[k].length} elements saved`);
    out.push(`saved ${json.length} bytes to ${SAVE_TO}`);
  } else {
    const base = (await (await page.request.get(`${BASE_URL}?t=${Date.now()}`)).json()).data;
    for (const k of Object.keys(data)) {
      const a = base[k], b = data[k], diffs = [];
      if (a.length !== b.length) diffs.push(`element count ${a.length} → ${b.length}`);
      for (let i = 0; i < Math.min(a.length, b.length); i++) {
        if (a[i].k !== b[i].k) { diffs.push(`#${i} ${a[i].k} ≠ ${b[i].k}`); continue; }
        if (a[i].b.some((v, j) => v !== b[i].b[j])) diffs.push(`${a[i].k}: ${a[i].b.join(',')} → ${b[i].b.join(',')}`);
      }
      out.push(`${k}: ${a.length} elements, ${diffs.length} differ${diffs.length ? '\n   ' + diffs.slice(0, 400).join('\n   ') : ''}`);
    }
  }
  return out.join('\n');
}
