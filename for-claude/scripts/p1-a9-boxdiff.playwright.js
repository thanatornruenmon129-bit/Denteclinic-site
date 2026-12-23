// Task P1-A9: home, /services/ and the 11 service pages may change only by the footer link "ทันตแพทย์" (and
// general-dentistry by its copy fix). The P1-A8 dump method (every element: box to 0.1px, colours, font size, leaf text),
// old build and new build live side by side, so nothing is saved:
//   old = commit dda6051 built with --preview into for-claude/scratch/p1-a9-old/dist/; new = dist/. Both served on 8123.
// The new link's own <li> and <a> are taken out first; every other element must be equal (tolerance 0).
// PART: 'home' (home + /services/, 9 widths) or 'service' (11 service pages, 360 and 1440).
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a9-boxdiff.playwright.js" }
async (page) => {
  const NEW = 'http://127.0.0.1:8123/', OLD = `${NEW}for-claude/scratch/p1-a9-old/dist/`;
  const IDS = ['braces', 'general-dentistry', 'pediatric-dentistry', 'root-canal', 'crowns', 'dentures', 'dental-implants', 'flexible-dentures', 'night-guard', 'gap-bonding', 'whitening'];
  const JOBS = [
    [['index.html', 'services/index.html'], [[320, true], [360, true], [390, true], [768, false], [1024, false], [1100, false], [1250, false], [1440, false], [1920, false]]],
    [IDS.map((id) => `services/${id}/index.html`), [[360, true], [1440, false]]],
  ];
  const browser = page.context().browser();
  const dump = async (p, url) => {
    await p.goto(url);
    return p.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((r) => setTimeout(r, 300));   // main.js redraws the First visit path after the fonts load
      const f = (v) => Math.round(v * 10) / 10;
      const link = [...document.querySelectorAll('.site-footer__nav a')].find((a) => a.textContent.trim() === 'ทันตแพทย์');
      const added = new Set(link ? [link, link.parentElement] : []);
      return { added: added.size, els: [...document.body.querySelectorAll('*')].filter((e) => !added.has(e)).map((e) => {
        const q = e.getBoundingClientRect(), s = getComputedStyle(e);
        return `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${[f(q.left + scrollX), f(q.top + scrollY), f(q.width), f(q.height)].join(',')} ${s.color} ${s.backgroundColor} ${s.fontSize} ${e.children.length === 0 ? e.textContent.trim() : ''}`;
      }) };
    });
  };
  const out = []; let total = 0;
  for (const [urls, widths] of JOBS) {
    for (const [w, mobile] of widths) {
      const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
      const p = await ctx.newPage();
      for (const url of urls) {
        const a = await dump(p, OLD + url), b = await dump(p, NEW + url), diffs = [];
        if (a.els.length !== b.els.length || a.added !== 0 || b.added !== 2) diffs.push(`elements ${a.els.length} → ${b.els.length}, link elements ${a.added} → ${b.added}`);
        for (let i = 0; i < Math.min(a.els.length, b.els.length); i++) if (a.els[i] !== b.els[i]) diffs.push(`#${i} ${a.els[i]} → ${b.els[i]}`);
        const copyFix = url.includes('general-dentistry');
        if (!copyFix) total += diffs.length;
        if (diffs.length || urls.length === 2) out.push(`${url} ${w}${mobile ? 'm' : ''}: ${b.els.length} elements, ${diffs.length} differences${copyFix ? ' (copy fix, expected)' : ''}${diffs.length ? `\n   ${diffs.slice(0, 4).join('\n   ')}` : ''}`);
      }
      await ctx.close();
    }
  }
  out.push(`TOTAL: ${total} differences apart from the footer link (general-dentistry listed, not counted)`);
  return out.join('\n');
}
