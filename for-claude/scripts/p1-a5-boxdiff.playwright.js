// Task P1-A5 (Phase 1 Task 2a): the 8-0c box-dump method (every element in <body>, paired by DOM order of tag+class,
// page coordinates, 0.1px) at 9 widths. MODE 'save' writes the dump to SAVE_TO (browser download: the MCP sandbox has
// no fs); MODE 'diff' compares the live page with the saved baseline (tolerance 0 = exact match).
// Elements inside .lang-switch (the Phase 1 footer language switcher, Pao 2026-12-14) are flagged `ls` and left out of
// the pairing; their boxes are printed apart, and every difference inside .site-footer__bottom is labelled [bottom-row].
// The page under test is whatever the server on 8123 serves at / (Phase 0 root before Task 2a, dist/ after it).
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a5-boxdiff.playwright.js" } after setting MODE.
async (page) => {
  const MODE = 'diff';                   // 'save' | 'diff'
  const ROOT = 'C:/Users/hp/Desktop/dente web/for-claude';
  const SAVE_TO = `${ROOT}/scratch/p1-a5-baseline.json`;
  const BASE_URL = 'http://127.0.0.1:8123/for-claude/scratch/p1-a5-baseline.json';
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
      return [...document.body.querySelectorAll('*')].map((e) => {
        const q = e.getBoundingClientRect();
        const o = { k: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, b: [f(q.left + scrollX), f(q.top + scrollY), f(q.width), f(q.height)] };
        if (e.closest('.lang-switch')) o.ls = 1;
        if (e.closest('.site-footer__bottom')) o.fb = 1;
        return o;
      });
    });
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
    let total = 0, outside = 0;
    for (const k of Object.keys(data)) {
      const a = base[k].filter((e) => !e.ls), b = data[k].filter((e) => !e.ls), diffs = [];
      const sw = data[k].filter((e) => e.ls);
      if (a.length !== b.length) diffs.push(`element count ${a.length} → ${b.length}`);
      for (let i = 0; i < Math.min(a.length, b.length); i++) {
        if (a[i].k !== b[i].k) { diffs.push(`#${i} ${a[i].k} ≠ ${b[i].k}`); continue; }
        if (a[i].b.some((v, j) => v !== b[i].b[j])) diffs.push(`${b[i].fb ? '[bottom-row] ' : ''}${a[i].k}: ${a[i].b.join(',')} → ${b[i].b.join(',')}`);
      }
      const out1 = diffs.filter((d) => !d.startsWith('[bottom-row]')).length;
      total += diffs.length; outside += out1;
      out.push(`${k}: ${a.length} elements (+${sw.length} in .lang-switch), ${diffs.length} differ, ${out1} outside the footer bottom row${diffs.length ? '\n   ' + diffs.slice(0, 200).join('\n   ') : ''}`);
      if (sw.length) out.push(`   switcher: ${sw.map((e) => `${e.k} ${e.b.join(',')}`).join(' | ')}`);
    }
    out.push(`TOTAL: ${total} differences, ${outside} outside the footer bottom row`);
  }
  return out.join('\n');
}
