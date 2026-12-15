// Task P1-A6 (Phase 1 Task 2b): the 8-0c box-dump method (every element in <body>, paired by DOM order of tag+class,
// page coordinates, 0.1px) at 9 widths, as p1-a5-boxdiff. MODE 'save' writes the dump to SAVE_TO (browser download:
// the MCP sandbox has no fs); MODE 'diff' compares the live page with the saved baseline (tolerance 0 = exact match).
// Elements inside .hero__call (the new "หรือโทร <phone>" line, P1-A6) are flagged `nw` and left out of the pairing;
// their boxes are printed apart. Every difference inside section.hero is labelled [hero]; the summary counts the
// differences outside the hero (must be 0).
// The page under test is whatever the server on 8123 serves at / (dist/, serve.mjs).
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a6-boxdiff.playwright.js" } after setting MODE.
async (page) => {
  const MODE = 'diff';               // 'save' | 'diff'
  const ROOT = 'C:/Users/hp/Desktop/dente web/for-claude';
  const SAVE_TO = `${ROOT}/scratch/p1-a6-before-boxes.json`;
  const BASE_URL = 'http://127.0.0.1:8123/for-claude/scratch/p1-a6-before-boxes.json';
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
        if (e.closest('.hero__call')) o.nw = 1;
        if (e.closest('section.hero')) o.h = 1;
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
      const a = base[k].filter((e) => !e.nw), b = data[k].filter((e) => !e.nw), diffs = [];
      const added = data[k].filter((e) => e.nw);
      if (a.length !== b.length) diffs.push(`element count ${a.length} → ${b.length}`);
      // Elements that start below the hero in the baseline may move down by exactly the hero's growth (a pure shift):
      // counted apart as "shifted"; any other change outside the hero is a real difference.
      const heroA = a.find((e) => e.k === 'section.hero'), heroB = b.find((e) => e.k === 'section.hero');
      const grow = Math.round((heroB.b[3] - heroA.b[3]) * 10) / 10, heroEnd = heroA.b[1] + heroA.b[3];
      let shifted = 0;
      for (let i = 0; i < Math.min(a.length, b.length); i++) {
        if (a[i].k !== b[i].k) { diffs.push(`#${i} ${a[i].k} ≠ ${b[i].k}`); continue; }
        if (a[i].b.some((v, j) => v !== b[i].b[j])) {
          const d = a[i].b.map((v, j) => Math.round((b[i].b[j] - v) * 10) / 10);
          // 0.15: both boxes are rounded to 0.1px, so a 52px shift can read 51.9 (float noise on top)
          if (!b[i].h && a[i].b[1] >= heroEnd - 0.05 && d[0] === 0 && d[2] === 0 && d[3] === 0 && Math.abs(d[1] - grow) <= 0.15) { shifted++; continue; }
          // <main> holds the hero: growing by exactly the hero's growth is that growth, nothing else
          if (a[i].k === 'main.' && d[0] === 0 && d[1] === 0 && d[2] === 0 && Math.abs(d[3] - grow) <= 0.15) { shifted++; continue; }
          diffs.push(`${b[i].h ? '[hero] ' : ''}${a[i].k}: ${a[i].b.join(',')} → ${b[i].b.join(',')} (Δx ${d[0]}, Δy ${d[1]}, Δw ${d[2]}, Δh ${d[3]})`);
        }
      }
      const out1 = diffs.filter((d) => !d.startsWith('[hero]')).length;
      total += diffs.length; outside += out1;
      // Compact: hero rows as one line each (key Δ…); full boxes only for rows outside the hero.
      const show = diffs.map((d) => d.startsWith('[hero]') ? d.replace(/: [\d.,-]+ → [\d.,-]+ /, ' ') : d);
      out.push(`${k}: ${a.length} elements (+${added.length} new in .hero__call), hero ${heroA.b[3]} → ${heroB.b[3]} (Δh ${grow}), ${shifted} below the hero only shifted by Δh (incl. main), ${diffs.length} other differences, ${out1} outside the hero${show.length ? '\n   ' + show.slice(0, 200).join('\n   ') : ''}`);
      if (added.length) out.push(`   new: ${added.map((e) => `${e.k} ${e.b.join(',')}`).join(' | ')}`);
    }
    out.push(`TOTAL: ${total} differences, ${outside} outside the hero`);
  }
  return out.join('\n');
}
