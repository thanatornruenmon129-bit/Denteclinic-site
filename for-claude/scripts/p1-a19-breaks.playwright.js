// Task P1-A19 section E: every place where a Thai line ends without a space, on every Thai page of rel-full, at 320, 360, 390 and 1440
// (answers opened). The browser breaks between dictionary words, but some compounds must not split; this lists each different break
// once ("…before|after…", how often, widths), to be judged by eye.
// Usage: serve rel-full on 8131, then browser_run_code_unsafe with this filename.
async (page) => {
  const BASE = 'http://127.0.0.1:8131', browser = page.context().browser(), all = new Map();
  const xml = await (await page.request.get(`${BASE}/sitemap.xml`)).text();
  const jobs = [...[...xml.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]).filter((p) => !p.startsWith('/en/')), '/404.html'];
  const work = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage();
    for (let path; (path = jobs.shift());) {
      await p.goto(BASE + path);
      await p.evaluate(async () => { for (const d of document.querySelectorAll('details')) d.open = true; await document.fonts.ready; });
      for (const w of [320, 360, 390, 1440]) {
        await p.setViewportSize({ width: w, height: 900 });
        const list = await p.evaluate(() => {
          const out = [], walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange(), TH = /[\u0e00-\u0e7f]/;
          let prev = null, block = null;                       // the last visible letter before this one, and its block
          for (let n; (n = walker.nextNode());) {
            const e = n.parentElement; if (e.closest('script, style, noscript, svg, .visually-hidden') || !e.checkVisibility()) continue;
            const own = (() => { let a = e; while (getComputedStyle(a).display.startsWith('inline') && getComputedStyle(a).display === 'inline') a = a.parentElement; return a; })();
            if (own !== block) { prev = null; block = own; }
            const text = n.data;
            for (let i = 0; i < text.length; i++) {
              if (/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/.test(text[i])) { if (prev) prev.before += text[i]; continue; }   // marks sit on the letter before
              if (/\s/.test(text[i])) { if (prev) prev.space = true; continue; }
              range.setStart(n, i); range.setEnd(n, i + 1);
              const r = range.getBoundingClientRect(); if (!r.width) continue;
              if (prev && r.left < prev.x - 1 && r.top > prev.y + 6 && !prev.space && TH.test(text[i]) && TH.test(prev.before.at(-1))) out.push(`${prev.before.slice(-14)}|${text.slice(i, i + 14).split(/\s/)[0]}`);
              prev = { x: r.left, y: r.top, before: ((prev && !prev.space ? prev.before : '') + text[i]).slice(-30), space: false };
            }
          }
          return out;
        });
        for (const b of list) { if (!all.has(b)) all.set(b, { n: 0, w: new Set(), at: new Set() }); const x = all.get(b); x.n += 1; x.w.add(w); x.at.add(path); }
      }
    }
    await ctx.close();
  };
  await Promise.all(Array.from({ length: 6 }, work));
  const units = await (await page.request.get('http://127.0.0.1:8123/for-claude/scratch/keep-words.json')).json().catch(() => []);   // optional: only the breaks inside these words
  const inside = (k) => { const [a, b] = k.split('|'); return units.some((w) => { for (let i = 1; i < w.length; i++) if (a.endsWith(w.slice(0, i)) && b.startsWith(w.slice(i))) return true; return false; }); };
  if (units.length) for (const k of [...all.keys()]) if (!inside(k)) { all.delete(k); all.other = (all.other ?? 0) + 1; }
  return `${all.size} different breaks${units.length ? ` inside a listed word (${all.other} between words)` : ''}\n` + [...all].sort((a, b) => a[0].split('|')[1].localeCompare(b[0].split('|')[1], 'th')).map(([k, v]) => `${k}  ${v.n}x ${[...v.w].join('/')} ${[...v.at][0]}`).join('\n');
}
