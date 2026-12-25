// Task P1-A16 (Task 8b): what the task did not mean to change must not have moved.
//   old = the build before the task, for-claude/scratch/p1-a16-before/; new = dist/. Both served on 8123.
// Home: every section except #faq (new questions, new link), header and footer, boxes relative to the section's own corner.
// Service pages: header, page header, every info row except the new questions row, disclaimer, footer, each relative to itself.
// Every other old page: every element, absolute boxes.
// Left out everywhere: the Facebook link itself (its text is new).
// Compared: box (within 0.1px), colours, font size, leaf text.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a16-boxdiff.playwright.js" }
async (page) => {
  const NEW = 'http://127.0.0.1:8123/', OLD = `${NEW}for-claude/scratch/p1-a16-before/`;
  const browser = page.context().browser();
  const dump = async (p, url, kind) => {
    await p.goto(url);
    return p.evaluate(async (kind) => {
      await document.fonts.ready;
      await new Promise((r) => setTimeout(r, 300));   // main.js redraws the First visit path after the fonts load
      const f = (v) => Math.round(v * 10) / 10;
      const mine = (e) => !e.closest('a[href*="facebook.com"]');
      const line = (e, o) => {
        const q = e.getBoundingClientRect(), s = getComputedStyle(e);
        return `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${[f(q.left - o.left), f(q.top - o.top), f(q.width), f(q.height)].join(',')} ${s.color} ${s.backgroundColor} ${s.fontSize} ${e.children.length === 0 ? e.textContent.trim() : ''}`;
      };
      if (kind === 'page') return { page: [...document.body.querySelectorAll('*')].filter(mine).map((e) => line(e, { left: -scrollX, top: -scrollY })) };
      const roots = kind === 'home' ? '.site-header, main > .hero, main > .section:not(.info):not(#faq), main > .info, .site-footer'
        : '.site-header, main > .page-header, .info-row:not(.info-row--faq), .service-disclaimer, .site-footer';
      const out = {};
      document.querySelectorAll(roots).forEach((root, i) => {
        const o = root.getBoundingClientRect();
        // left out: elements without a box (hidden)
        out[`${i} ${root.id || root.classList[0]}`] = [root, ...root.querySelectorAll('*')].filter((e) => mine(e) && e.getBoundingClientRect().height > 0).map((e) => line(e, o));
      });
      return out;
    }, kind);
  };
  const out = []; let total = 0;
  // same text and colours, every box number within 0.1px: the section starts at another fraction of a pixel
  const near = (a, b) => { const re = /(-?[\d.]+,-?[\d.]+,-?[\d.]+,-?[\d.]+) rgb/, m = re.exec(a), n = re.exec(b); if (!m || !n || a.replace(m[1], '') !== b.replace(n[1], '')) return false; const u = n[1].split(','); return m[1].split(',').every((v, i) => Math.abs(v - u[i]) < 0.15); };
  const compare = (label, a, b) => {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const x = a[k] || [], y = b[k] || [], diffs = [];
      if (x.length !== y.length) diffs.push(`elements ${x.length} → ${y.length}`);
      for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i] && !near(x[i], y[i])) diffs.push(`${x[i]} → ${y[i]}`);
      total += diffs.length;
      if (diffs.length) out.push(`${label} ${k}: ${diffs.length} of ${y.length}\n   ${diffs.slice(0, 3).join('\n   ')}`);
    }
    if (label.startsWith('home')) out.push(`${label}: ${Object.keys(b).length} parts, ${Object.values(b).flat().length} elements compared`);
  };
  for (const [w, mobile] of [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false], [1920, false]]) {
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
    const p = await ctx.newPage();
    compare(`home ${w}`, await dump(p, `${OLD}index.html`, 'home'), await dump(p, `${NEW}index.html`, 'home'));
    if (w === 360 || w === 1440) {
      const links = async (from, dir) => {
        await p.goto(`${OLD}${from}`);
        return p.evaluate((d) => [...new Set([...document.querySelectorAll('main a')].map((a) => a.getAttribute('href')).filter((h) => /^[a-z0-9-]+\/index\.html$/.test(h)))].map((h) => `${d}/${h}`), dir);
      };
      const services = await links('services/index.html', 'services'), articles = await links('articles/index.html', 'articles');
      const urls = ['promotions/index.html', 'about/index.html', 'dentists/index.html', 'services/index.html', 'reviews/index.html', 'articles/index.html', 'contact/index.html', 'privacy/index.html', 'en/index.html', ...services, ...articles];
      for (const u of urls) { const kind = services.includes(u) ? 'service' : 'page'; compare(`${u} ${w}`, await dump(p, `${OLD}${u}`, kind), await dump(p, `${NEW}${u}`, kind)); }
      out.push(`${w}: ${urls.length} inner pages compared (${services.length} service pages)`);
    }
    await ctx.close();
  }
  out.push(`TOTAL: ${total} differences`);
  return out.join('\n');
}
