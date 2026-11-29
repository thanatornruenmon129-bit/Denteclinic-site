// Task 7K: box diff of every element OUTSIDE the footer against a base site (paired by DOM order of tag+class; page
// coordinates, 0.1px), plus the footer's own box and its rows listed side by side. Bases are exported to for-claude/scratch/
// with git archive (base-a6e491c: before 7J, base-ab60671: before 7K):
//   git archive ab60671 index.html assets | tar -x -C for-claude/scratch/base-ab60671
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/7k-boxdiff.playwright.js" }
async (page) => {
  const NEW = 'http://127.0.0.1:8123/';
  const RUNS = [
    ['a6e491c', [[320, true], [360, true], [768, false], [900, false], [1023, false]]],
    ['ab60671', [[320, true], [360, true], [768, false], [1023, false], [1024, false], [1280, false], [1440, false], [1920, false]]],
  ];
  const browser = page.context().browser();
  const dump = async (url, w, mobile) => {
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
    const p = await ctx.newPage(); await p.goto(url);
    const r = await p.evaluate(async () => {
      await document.fonts.ready;
      const f = (v) => Math.round(v * 10) / 10;
      const box = (e) => { const q = e.getBoundingClientRect(); return [f(q.left + scrollX), f(q.top + scrollY), f(q.width), f(q.height)]; };
      const foot = document.querySelector('.site-footer');
      return {
        rest: [...document.body.querySelectorAll('*')].filter((e) => !foot.contains(e)).map((e) => ({ k: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, b: box(e) })),
        foot: box(foot),
        rows: [...foot.querySelectorAll('.site-footer__brand > p, .site-footer__contact > p')].map((e) => `${e.textContent.trim().slice(0, 14)} ${box(e).join(',')}`),
      };
    });
    await ctx.close(); return r;
  };
  const out = [];
  for (const [base, widths] of RUNS) {
    const OLD = `${NEW}for-claude/scratch/base-${base}/`;
    for (const [w, mobile] of widths) {
      const a = await dump(OLD, w, mobile), b = await dump(NEW, w, mobile);
      const diffs = [];
      if (a.rest.length !== b.rest.length) diffs.push(`element count outside the footer ${a.rest.length} → ${b.rest.length}`);
      for (let i = 0; i < Math.min(a.rest.length, b.rest.length); i++) {
        if (a.rest[i].k !== b.rest[i].k) { diffs.push(`#${i} ${a.rest[i].k} ≠ ${b.rest[i].k}`); continue; }
        if (a.rest[i].b.some((v, j) => Math.abs(v - b.rest[i].b[j]) > 0.15)) diffs.push(`${a.rest[i].k}: ${a.rest[i].b.join(',')} → ${b.rest[i].b.join(',')}`);
      }
      out.push(`vs ${base} ${w}${mobile ? ' mobile' : ''}: ${a.rest.length} elements outside the footer, ${diffs.length} differ${diffs.length ? '\n   ' + diffs.slice(0, 8).join('\n   ') : ''}`);
      if (base === 'ab60671' && (w === 360 || w === 1440)) out.push(`   footer ${a.foot.join(',')} → ${b.foot.join(',')}\n   rows before: ${a.rows.join(' | ')}\n   rows after:  ${b.rows.join(' | ')}`);
    }
  }
  return out.join('\n');
}
