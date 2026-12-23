// Task P1-A10: which boxes changed between the old build and the new one (every element: box to 0.1px, colours, font size,
// leaf text; tolerance 0), as p1-a9-boxdiff. Old and new live side by side:
//   old = commit 89060e2 built with --preview into for-claude/scratch/p1-a10-old/dist/; new = dist/. Both served on 8123.
// Home: the new Why link is taken out; everything above #why must be equal, everything after the section may only move down
//   by exactly the section's extra height, and inside #why only positions may change (the photo box also grows on desktop).
// /services/ and the 11 service pages: 0 differences. PRIVACY: /dentists/ is not compared (it changed on purpose).
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a10-boxdiff.playwright.js" }
async (page) => {
  const NEW = 'http://127.0.0.1:8123/', OLD = `${NEW}for-claude/scratch/p1-a10-old/dist/`;
  const IDS = ['braces', 'general-dentistry', 'pediatric-dentistry', 'root-canal', 'crowns', 'dentures', 'dental-implants', 'flexible-dentures', 'night-guard', 'gap-bonding', 'whitening'];
  const JOBS = [
    [['index.html', 'services/index.html'], [[320, true], [360, true], [390, true], [768, false], [1024, false], [1100, false], [1250, false], [1440, false], [1920, false]]],
    [IDS.map((id) => `services/${id}/index.html`), [[360, true], [1440, false]]],
  ];
  const browser = page.context().browser();
  const dump = async (p, url) => {
    await p.goto(url);
    return p.evaluate(async () => {
      for (const i of document.querySelectorAll('img')) i.loading = 'eager';
      await document.fonts.ready;
      await new Promise((r) => setTimeout(r, 300));   // main.js redraws the First visit path after the fonts load
      const f = (v) => Math.round(v * 10) / 10;
      const why = document.querySelector('#why'), link = why && [...why.querySelectorAll('a')].find((a) => a.textContent.trim() === 'รู้จักเดนเต้เพิ่ม');
      const fixed = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).position === 'fixed') return true; return false; };
      const els = [...document.body.querySelectorAll('*')].filter((e) => e !== link);
      return {
        link: !!link, whyH: why ? f(why.getBoundingClientRect().height) : 0,
        els: els.map((e) => {
          const q = e.getBoundingClientRect(), s = getComputedStyle(e);
          const part = !why || fixed(e) ? 'same' : e === why || why.contains(e) ? 'why' : e.contains(why) ? 'parent' : why.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING ? 'after' : 'same';
          return { part, tag: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, x: f(q.left + scrollX), y: f(q.top + scrollY), w: f(q.width), h: f(q.height), style: `${s.color} ${s.backgroundColor} ${s.fontSize} ${e.children.length === 0 ? e.textContent.trim() : ''}` };
        }),
      };
    });
  };
  const out = []; let total = 0;
  for (const [urls, widths] of JOBS) {
    for (const [w, mobile] of widths) {
      const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
      const p = await ctx.newPage();
      for (const url of urls) {
        const a = await dump(p, OLD + url), b = await dump(p, NEW + url), diffs = [], home = url === 'index.html';
        const grow = Math.round((b.whyH - a.whyH) * 10) / 10;
        if (a.els.length !== b.els.length || a.link || b.link !== home) diffs.push(`elements ${a.els.length} → ${b.els.length}, link ${a.link} → ${b.link}`);
        const eq = (m, n) => Math.abs(m - n) <= 0.11;   // two values rounded to 0.1px
        for (let i = 0; i < Math.min(a.els.length, b.els.length); i++) {
          const o = a.els[i], n = b.els[i];
          let ok = o.tag === n.tag && o.style === n.style;
          const hidden = [o, n].every((e) => e.x === 0 && e.y === 0 && e.w === 0 && e.h === 0);   // not rendered: it has no place to move from
          if (n.part === 'same' || hidden) ok = ok && o.x === n.x && o.y === n.y && o.w === n.w && o.h === n.h;
          else if (n.part === 'after') ok = ok && o.x === n.x && eq(n.y - o.y, grow) && o.w === n.w && o.h === n.h;
          else if (n.part === 'parent') ok = ok && o.x === n.x && o.y === n.y && o.w === n.w && eq(n.h - o.h, grow);
          else if (!/why|photo|img|section|div\.container/.test(n.tag)) ok = ok && o.x === n.x && o.w === n.w && o.h === n.h;
          if (!ok) diffs.push(`#${i} ${n.part} ${JSON.stringify(o)} → ${JSON.stringify(n)}`);
        }
        total += diffs.length;
        if (diffs.length || urls.length === 2) out.push(`${url} ${w}${mobile ? 'm' : ''}: ${b.els.length} elements, ${home ? `#why +${grow}px, ` : ''}${diffs.length} differences${diffs.length ? `\n   ${diffs.slice(0, 4).join('\n   ')}` : ''}`);
      }
      await ctx.close();
    }
  }
  out.push(`TOTAL: ${total} differences apart from the new link and the height it adds`);
  return out.join('\n');
}
