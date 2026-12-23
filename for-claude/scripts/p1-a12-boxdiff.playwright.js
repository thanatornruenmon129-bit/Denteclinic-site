// Task P1-A12: which boxes changed between the old build and the new one (every element: box to 0.1px, colours, font size,
// leaf text), as p1-a11-boxdiff. Old and new live side by side:
//   old = the code before Task 6 built with --preview into for-claude/scratch/p1-a12-old/dist/; new = dist/. Both on 8123.
// Home: #promotions and #reviews themselves are left out (changed on purpose); everything else keeps its size and may only
//   move by exactly the change in height of the changed sections above it. The hero and services edge colours are compared.
// Every other page of the old build: 0 differences. PRIVACY: for /dentists/ only counts are printed, never a text or a tag.
// Links: the only href that may differ is the "รีวิวจากผู้ใช้บริการ" menu link (header and footer).
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a12-boxdiff.playwright.js" }
async (page) => {
  const NEW = 'http://127.0.0.1:8123/', OLD = `${NEW}for-claude/scratch/p1-a12-old/dist/`, MENU = 'รีวิวจากผู้ใช้บริการ';
  const IDS = ['braces', 'general-dentistry', 'pediatric-dentistry', 'root-canal', 'crowns', 'dentures', 'dental-implants', 'flexible-dentures', 'night-guard', 'gap-bonding', 'whitening'];
  const ALL = [[320, true], [360, true], [390, true], [768, false], [1024, false], [1100, false], [1250, false], [1440, false], [1920, false]];
  const JOBS = [
    [['index.html', 'services/index.html', 'about/index.html', 'promotions/index.html', 'dentists/index.html', 'en/index.html'], ALL],
    [IDS.map((id) => `services/${id}/index.html`), [[360, true], [1440, false]]],
  ];
  const browser = page.context().browser();
  const dump = async (p, base, url) => {
    const res = await p.goto(base + url);
    if (!res.ok()) throw new Error(`${url}: ${res.status()}`);
    return p.evaluate(async (base) => {
      for (const i of document.querySelectorAll('img')) i.loading = 'eager';
      await document.fonts.ready;
      await new Promise((r) => setTimeout(r, 300));   // main.js redraws the First visit path after the fonts load
      const f = (v) => Math.round(v * 10) / 10;
      const secs = [...document.querySelectorAll('#promotions, #reviews')];
      const fixed = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).position === 'fixed') return true; return false; };
      const inSec = (e) => secs.some((s) => s.contains(e));
      const edge = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e, '::after').backgroundColor : ''; };
      return {
        secH: secs.map((s) => f(s.getBoundingClientRect().height)), edges: `${edge('.hero')} ${edge('.services')}`,
        links: [...document.querySelectorAll('a[href]')].filter((a) => !inSec(a)).map((a) => [a.textContent.replace(/\s+/g, ' ').trim(), a.href.replace(base, '')]),
        els: [...document.body.querySelectorAll('*')].filter((e) => !inSec(e)).map((e) => {
          const q = e.getBoundingClientRect(), s = getComputedStyle(e);
          const above = fixed(e) ? [] : secs.map((x, i) => (x.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING ? i : -1)).filter((i) => i >= 0);
          const holds = secs.map((x, i) => (e.contains(x) ? i : -1)).filter((i) => i >= 0);
          return { above, holds, tag: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, x: f(q.left + scrollX), y: f(q.top + scrollY), w: f(q.width), h: f(q.height), style: `${s.color} ${s.backgroundColor} ${s.fontSize} ${e.children.length === 0 ? e.textContent.trim() : ''}` };
        }),
      };
    }, base);
  };
  const out = [], changedLinks = new Set(); let total = 0;
  for (const [urls, widths] of JOBS) {
    for (const [w, mobile] of widths) {
      const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
      const p = await ctx.newPage();
      for (const url of urls) {
        const a = await dump(p, OLD, url), b = await dump(p, NEW, url), diffs = [];
        const grow = b.secH.map((h, i) => h - a.secH[i]), eq = (m, n) => Math.abs(m - n) <= 0.21;   // sums of values rounded to 0.1px
        const sum = (ix) => ix.reduce((t, i) => t + grow[i], 0);
        if (a.els.length !== b.els.length) diffs.push(`elements ${a.els.length} → ${b.els.length}`);
        if (a.edges !== b.edges) diffs.push(`edge colours ${a.edges} → ${b.edges}`);
        if (a.links.length !== b.links.length) diffs.push(`links ${a.links.length} → ${b.links.length}`);
        a.links.forEach(([t, h], i) => { const n = b.links[i]; if (n && (n[0] !== t || n[1] !== h)) { if (t === MENU && n[0] === t) changedLinks.add(`${t}: → ${n[1]}`); else diffs.push(`link ${i} changed`); } });
        for (let i = 0; i < Math.min(a.els.length, b.els.length); i++) {
          const o = a.els[i], n = b.els[i];
          const hidden = [o, n].every((e) => e.x === 0 && e.y === 0 && e.w === 0 && e.h === 0);
          const dy = sum(n.above), dh = sum(n.holds);
          const ok = o.tag === n.tag && o.style === n.style && o.x === n.x && o.w === n.w && (hidden || ((n.above.length ? eq(n.y - o.y, dy) : o.y === n.y) && (n.holds.length ? eq(n.h - o.h, dh) : o.h === n.h)));
          if (!ok) diffs.push(url.startsWith('dentists') ? `#${i}` : `#${i} ${JSON.stringify(o)} → ${JSON.stringify(n)}`);
        }
        total += diffs.length;
        if (diffs.length || urls.length < 11) out.push(`${url} ${w}${mobile ? 'm' : ''}: ${b.els.length} elements, ${url === 'index.html' ? `#promotions ${grow[0].toFixed(1)}px, #reviews ${grow[1].toFixed(1)}px, ` : ''}${diffs.length} differences${diffs.length ? `\n   ${diffs.slice(0, 4).join('\n   ')}` : ''}`);
      }
      await ctx.close();
    }
  }
  out.push(`Links changed: ${[...changedLinks].join('; ') || 'none'}`);
  out.push(`TOTAL: ${total} differences outside the promotions section, the reviews section and the reviews menu link`);
  return out.join('\n');
}
