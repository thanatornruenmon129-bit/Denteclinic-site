// Task P1-A11: which boxes changed between the old build and the new one (every element: box to 0.1px, colours, font size,
// leaf text), as p1-a10-boxdiff. Old and new live side by side:
//   old = commit c9ab973 built with --preview into for-claude/scratch/p1-a11-old/dist/; new = dist/. Both served on 8123.
// Home: #promotions itself is left out (it changed on purpose); everything above it must be equal, everything after it may
//   only move by exactly the section's change in height. The hero's ::after colour is compared too.
// /en/, /about/, /services/ and the 11 service pages: 0 differences. /dentists/ below 768 and from 1024: 0 differences
//   (768–1023 changed on purpose). PRIVACY: for /dentists/ only counts are printed, never a text or a tag.
// Links: the only href that may differ is the "โปรโมชัน" menu link (header and footer).
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a11-boxdiff.playwright.js" }
async (page) => {
  const NEW = 'http://127.0.0.1:8123/', OLD = `${NEW}for-claude/scratch/p1-a11-old/dist/`;
  const IDS = ['braces', 'general-dentistry', 'pediatric-dentistry', 'root-canal', 'crowns', 'dentures', 'dental-implants', 'flexible-dentures', 'night-guard', 'gap-bonding', 'whitening'];
  const ALL = [[320, true], [360, true], [390, true], [768, false], [1024, false], [1100, false], [1250, false], [1440, false], [1920, false]];
  const JOBS = [
    [['index.html', 'services/index.html', 'about/index.html', 'en/index.html'], ALL],
    [['dentists/index.html'], ALL.filter(([w]) => w !== 768).concat([[767, true]])],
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
      const sec = document.querySelector('#promotions'), hero = document.querySelector('.hero');
      const fixed = (e) => { for (let n = e; n && n !== document.body; n = n.parentElement) if (getComputedStyle(n).position === 'fixed') return true; return false; };
      const els = [...document.body.querySelectorAll('*')].filter((e) => !sec || !sec.contains(e));
      return {
        secH: sec ? f(sec.getBoundingClientRect().height) : 0, wave: hero ? getComputedStyle(hero, '::after').backgroundColor : '',
        links: [...document.querySelectorAll('a[href]')].filter((a) => !sec || !sec.contains(a)).map((a) => [a.textContent.replace(/\s+/g, ' ').trim(), a.href.replace(base, '')]),
        els: els.map((e) => {
          const q = e.getBoundingClientRect(), s = getComputedStyle(e);
          const part = !sec || fixed(e) ? 'same' : e.contains(sec) ? 'parent' : sec.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING ? 'after' : 'same';
          return { part, tag: `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`, x: f(q.left + scrollX), y: f(q.top + scrollY), w: f(q.width), h: f(q.height), style: `${s.color} ${s.backgroundColor} ${s.fontSize} ${e.children.length === 0 ? e.textContent.trim() : ''}` };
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
        const grow = Math.round((b.secH - a.secH) * 10) / 10, eq = (m, n) => Math.abs(m - n) <= 0.11;   // two values rounded to 0.1px
        if (a.els.length !== b.els.length) diffs.push(`elements ${a.els.length} → ${b.els.length}`);
        if (a.wave !== b.wave) diffs.push(`hero wave ${a.wave} → ${b.wave}`);
        if (a.links.length !== b.links.length) diffs.push(`links ${a.links.length} → ${b.links.length}`);
        a.links.forEach(([t, h], i) => { const n = b.links[i]; if (n && (n[0] !== t || n[1] !== h)) { if (t === 'โปรโมชัน' && n[0] === t) changedLinks.add(`${t}: → ${n[1]}`); else diffs.push(`link ${i} changed`); } });
        for (let i = 0; i < Math.min(a.els.length, b.els.length); i++) {
          const o = a.els[i], n = b.els[i];
          let ok = o.tag === n.tag && o.style === n.style;
          const hidden = [o, n].every((e) => e.x === 0 && e.y === 0 && e.w === 0 && e.h === 0);
          if (n.part === 'same' || hidden) ok = ok && o.x === n.x && o.y === n.y && o.w === n.w && o.h === n.h;
          else if (n.part === 'after') ok = ok && o.x === n.x && eq(n.y - o.y, grow) && o.w === n.w && o.h === n.h;
          else ok = ok && o.x === n.x && o.y === n.y && o.w === n.w && eq(n.h - o.h, grow);
          if (!ok) diffs.push(url.startsWith('dentists') ? `#${i}` : `#${i} ${n.part} ${JSON.stringify(o)} → ${JSON.stringify(n)}`);
        }
        total += diffs.length;
        if (diffs.length || urls.length < 11) out.push(`${url} ${w}${mobile ? 'm' : ''}: ${b.els.length} elements, ${url === 'index.html' ? `#promotions ${grow}px, ` : ''}${diffs.length} differences${diffs.length ? `\n   ${diffs.slice(0, 4).join('\n   ')}` : ''}`);
      }
      await ctx.close();
    }
  }
  out.push(`Links changed: ${[...changedLinks].join('; ') || 'none'}`);
  out.push(`TOTAL: ${total} differences outside the promotions section, the menu link and /dentists/ 768–1023`);
  return out.join('\n');
}
