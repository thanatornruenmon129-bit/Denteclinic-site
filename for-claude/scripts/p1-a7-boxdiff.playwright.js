// Task P1-A7 (Phase 1 Task 3a): the 8-0c box-dump method (every element in <body>, paired by DOM order of tag+class,
// page coordinates, 0.1px) at 9 widths, as p1-a6-boxdiff. MODE 'save' writes the dump to SAVE_TO (browser download:
// the MCP sandbox has no fs); MODE 'diff' compares the live page with the saved baseline (tolerance 0 = exact match).
// Elements inside section#services (rebuilt from data in 3a) are flagged `s` and left out of the pairing; the section's
// own box and its inner elements are listed apart (before → after). Elements that start below the services section in
// the baseline may only move down by exactly the section's height change (a pure shift); <main> may grow by exactly it.
// Every other difference (header, hero, promotions, why, first visit, footer...) is counted as "outside" (must be 0).
// The page under test is whatever the server on 8123 serves at / (dist/, serve.mjs).
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a7-boxdiff.playwright.js" } after setting MODE.
async (page) => {
  const MODE = 'diff';         // 'save' | 'diff'
  const ROOT = 'C:/Users/hp/Desktop/dente web/for-claude';
  const SAVE_TO = `${ROOT}/scratch/p1-a7-before-boxes.json`;
  const BASE_URL = 'http://127.0.0.1:8123/for-claude/scratch/p1-a7-before-boxes.json';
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
        if (e.closest('section#services') && e.id !== 'services') o.s = 1;
        if (e.id === 'services') o.sec = 1;
        const t = e.children.length === 0 ? e.textContent.trim().slice(0, 24) : '';
        if (o.s && t) o.t = t;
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
      const a = base[k].filter((e) => !e.s), b = data[k].filter((e) => !e.s), diffs = [];
      const inA = base[k].filter((e) => e.s), inB = data[k].filter((e) => e.s);
      if (a.length !== b.length) diffs.push(`element count outside services ${a.length} → ${b.length}`);
      const secA = a.find((e) => e.sec), secB = b.find((e) => e.sec);
      const grow = Math.round((secB.b[3] - secA.b[3]) * 10) / 10, secEnd = secA.b[1] + secA.b[3];
      let shifted = 0;
      for (let i = 0; i < Math.min(a.length, b.length); i++) {
        if (a[i].k !== b[i].k) { diffs.push(`#${i} ${a[i].k} ≠ ${b[i].k}`); continue; }
        if (a[i].b.some((v, j) => v !== b[i].b[j])) {
          const d = a[i].b.map((v, j) => Math.round((b[i].b[j] - v) * 10) / 10);
          if (a[i].sec) { continue; }   // the section's own box: reported below
          // 0.15: both boxes are rounded to 0.1px, so a shift can read ±0.1 off (float noise on top)
          // "below": starts at or after the section's bottom edge, both rounded to 0.1px (the next band starts exactly there)
          if (a[i].b[1] >= secEnd - 0.15 && d[0] === 0 && d[2] === 0 && d[3] === 0 && Math.abs(d[1] - grow) <= 0.15) { shifted++; continue; }
          if (a[i].k === 'main.' && d[0] === 0 && d[1] === 0 && d[2] === 0 && Math.abs(d[3] - grow) <= 0.15) { shifted++; continue; }
          diffs.push(`${a[i].k}: ${a[i].b.join(',')} → ${b[i].b.join(',')} (Δx ${d[0]}, Δy ${d[1]}, Δw ${d[2]}, Δh ${d[3]})`);
        }
      }
      total += diffs.length; outside += diffs.length;
      out.push(`${k}: ${a.length} elements outside services; section#services ${secA.b.join(',')} → ${secB.b.join(',')} (Δh ${grow}); ${shifted} below it only shifted by Δh (incl. main); ${diffs.length} differences outside the services section${diffs.length ? '\n   ' + diffs.slice(0, 200).join('\n   ') : ''}`);
      const fmt = (e) => `${e.k}${e.t ? ` "${e.t}"` : ''} ${e.b.join(',')}`;
      out.push(`   inside services: ${inA.length} → ${inB.length} elements`);
      // Pair inside elements by tag+class in order, per key, to list each moved/resized element (before → after).
      // SVG shapes (path, rect, circle) follow their <svg>, which is listed: left out to keep the list readable.
      const byKey = (list) => list.filter((e) => !/^(path|rect|circle)\./.test(e.k)).reduce((m, e) => ((m[e.k] ??= []).push(e), m), {});
      const ka = byKey(inA), kb = byKey(inB);
      for (const key of new Set([...Object.keys(ka), ...Object.keys(kb)])) {
        const xa = ka[key] ?? [], xb = kb[key] ?? [];
        for (let i = 0; i < Math.max(xa.length, xb.length); i++) {
          const ea = xa[i], eb = xb[i];
          if (ea && eb) {
            const d = ea.b.map((v, j) => Math.round((eb.b[j] - v) * 10) / 10);
            if (d.some((v) => v !== 0)) out.push(`     ${key}[${i}]${eb.t ? ` "${eb.t}"` : ''}: ${ea.b.join(',')} → ${eb.b.join(',')} (Δx ${d[0]}, Δy ${d[1]}, Δw ${d[2]}, Δh ${d[3]})`);
          } else if (ea) out.push(`     removed ${fmt(ea)}`);
          else out.push(`     added ${fmt(eb)}`);
        }
      }
    }
    out.push(`TOTAL: ${total} differences outside the services section (header, hero, promotions, why, first visit, footer, action bar; pure shifts below it excluded)`);
  }
  return out.join('\n');
}
