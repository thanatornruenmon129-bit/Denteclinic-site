// Task P1-A13: which boxes changed between the old build and the new one (every element: box to 0.1px, colours, font size,
// leaf text), as p1-a12-boxdiff. Old and new live side by side on 8123 (serve dist/):
//   old = the code before Task 7 built with --preview into for-claude/scratch/p1-a13-old/; new = dist/.
// Left out, changed on purpose: #reviews, #faq (new), #articles (links, one no-break word) and the two menus (one more item).
// Everything else keeps its size and may only move by exactly the change in height of the changed parts above it. The header
// may not grow at all; the footer only by its menu's extra row. PRIVACY: for /dentists/ only counts are printed.
// Pages of one width run three at a time. Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a13-boxdiff.playwright.js" }
async (page) => {
  const NEW = 'http://127.0.0.1:8123/', OLD = `${NEW}for-claude/scratch/p1-a13-old/`;
  const IDS = ['braces', 'general-dentistry', 'pediatric-dentistry', 'root-canal', 'crowns', 'dentures', 'dental-implants', 'flexible-dentures', 'night-guard', 'gap-bonding', 'whitening'];
  const ALL = [[320, true], [360, true], [390, true], [768, false], [1024, false], [1100, false], [1250, false], [1440, false], [1920, false]];
  const JOBS = [
    [['index.html', 'services/index.html', 'about/index.html', 'promotions/index.html', 'reviews/index.html', 'dentists/index.html', 'en/index.html'], ALL],
    [IDS.map((id) => `services/${id}/index.html`), [[360, true], [1440, false]]],
  ];
  const SECS = ['#reviews', '#faq', '#articles', '.site-footer nav', '#site-nav'];
  const browser = page.context().browser();
  const dump = async (p, base, url) => {
    const res = await p.goto(base + url);
    if (!res.ok()) throw new Error(`${url}: ${res.status()}`);
    return p.evaluate(async ({ base, SECS }) => {
      for (const i of document.querySelectorAll('img')) i.loading = 'eager';
      await document.fonts.ready;
      await new Promise((r) => setTimeout(r, 300));   // main.js redraws the First visit path after the fonts load
      const f = (v) => Math.round(v * 10) / 10;
      const secs = SECS.map((s) => document.querySelector(s)), foot = document.querySelector('.site-footer');
      const fixed = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).position === 'fixed') return true; return false; };
      const inSec = (e) => secs.some((s) => s && s.contains(e));
      const edge = (s) => { const e = document.querySelector(s); return e ? getComputedStyle(e, '::after').backgroundColor : ''; };
      const FLOW = [0, 1, 2];                          // the parts that push what follows; the footer menu counts through the footer
      return {
        secH: FLOW.map((i) => (secs[i] ? f(secs[i].getBoundingClientRect().height) : 0)), footH: f(foot.getBoundingClientRect().height), edges: `${edge('.hero')} ${edge('.services')}`,
        beside: innerWidth >= 1280,                    // articles stand beside Contact: they push nothing
        links: [...document.querySelectorAll('a[href]')].filter((a) => !inSec(a)).map((a) => [a.textContent.replace(/\s+/g, ' ').trim(), a.href.replace(base, '')]),
        els: [...document.body.querySelectorAll('*')].filter((e) => !inSec(e)).map((e) => {
          const q = e.getBoundingClientRect(), s = getComputedStyle(e), isFixed = fixed(e);
          // #faq is missing in the old build: "after it" = inside or after the band that follows it
          const marks = [secs[0], document.querySelector('#faq') ?? null, secs[2]];
          const next = document.querySelector('main > .info');
          const above = isFixed ? [] : marks.map((x, i) => { if (i === 1) return next && (next === e || next.contains(e) || next.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) ? 1 : -1; return x && x.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING ? i : -1; }).filter((i) => i >= 0);
          const holds = marks.map((x, i) => (i === 1 ? (next && next !== e && e.contains(next) ? 1 : -1) : x && e.contains(x) ? i : -1)).filter((i) => i >= 0);
          return { above, holds, inFoot: foot.contains(e) && e !== foot, afterMenu: !isFixed && !!(secs[3].compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING), holdsFoot: e.contains(foot), tag: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, x: f(q.left + scrollX), y: f(q.top + scrollY), w: f(q.width), h: f(q.height), holdsMenu: e.contains(secs[3]), style: `${s.color} ${s.backgroundColor} ${s.fontSize} ${e.children.length === 0 ? e.textContent.trim() : ''}` };
        }),
      };
    }, { base, SECS });
  };
  const out = []; let total = 0, pages = 0; const footGrow = new Set();
  const one = async (url, w, mobile, quiet) => {
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
    const p = await ctx.newPage(), a = await dump(p, OLD, url), b = await dump(p, NEW, url), diffs = [];
    await ctx.close();
    const grow = b.secH.map((h, i) => (i === 2 && b.beside ? 0 : h - a.secH[i])), foot = b.footH - a.footH, eq = (m, n) => Math.abs(m - n) <= 0.31;
    footGrow.add(`${w}: ${foot.toFixed(1)}`);
    const sum = (ix) => ix.reduce((t, i) => t + grow[i], 0);
    if (a.els.length !== b.els.length) diffs.push(`elements ${a.els.length} → ${b.els.length}`);
    if (a.edges !== b.edges) diffs.push(`edge colours ${a.edges} → ${b.edges}`);
    if (JSON.stringify(a.links) !== JSON.stringify(b.links)) diffs.push('links changed');
    for (let i = 0; i < Math.min(a.els.length, b.els.length); i++) {
      const o = a.els[i], n = b.els[i];
      const hidden = [o, n].every((e) => e.x === 0 && e.y === 0 && e.w === 0 && e.h === 0);
      const dy = sum(n.above) + (n.afterMenu ? foot : 0), dh = sum(n.holds) + (n.holdsMenu ? foot : 0);
      const ok = o.tag === n.tag && o.style === n.style && o.x === n.x && o.w === n.w && (hidden || (eq(n.y - o.y, dy) && (eq(n.h - o.h, dh)
        // the footer columns beside the menu are stretched to its height (a grid row): the same box, transparent, no content moves
        || (/site-footer__(brand|contact)$/.test(n.tag) && eq(n.h - o.h, foot)))));
      if (!ok) diffs.push(url.startsWith('dentists') ? `#${i}` : `#${i} ${JSON.stringify(o)} → ${JSON.stringify(n)}`);
    }
    total += diffs.length; pages++;
    if (diffs.length || !quiet) out.push(`${url} ${w}${mobile ? 'm' : ''}: ${b.els.length} elements, ${url === 'index.html' ? `#reviews ${grow[0].toFixed(1)}px, #faq ${grow[1].toFixed(1)}px, #articles ${grow[2].toFixed(1)}px, ` : ''}${diffs.length} differences${diffs.length ? `\n   ${diffs.slice(0, 3).join('\n   ')}` : ''}`);
  };
  const queue = JOBS.flatMap(([urls, widths]) => widths.flatMap(([w, m]) => urls.map((u) => [u, w, m, u !== 'index.html'])));
  await Promise.all([0, 1, 2].map(async () => { for (let j = queue.shift(); j; j = queue.shift()) await one(...j); }));
  out.push(`Footer height change by width: ${[...footGrow].sort().join(', ')}`);
  out.push(`TOTAL: ${total} differences on ${pages} page views outside the reviews, questions, articles and the two menus`);
  return out.join('\n');
}
