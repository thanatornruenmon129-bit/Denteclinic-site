// Task P1-A14 (Task 7b): what the task did not mean to change must not have moved.
//   old = the build before the task, for-claude/scratch/p1-a14-before/; new = dist/. Both served on 8123.
// Home: every section except #promotions and #why (rebuilt), header and footer, boxes relative to the section's own top-left
// corner; left out: the h2 with its content and the badge beside it (the icon is gone, so the title starts 40px further left)
// and the removed decoration. Inner pages: every element of every page except /promotions/, absolute boxes.
// Compared: box (within 0.1px), colours, font size, leaf text.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a14-boxdiff.playwright.js" }
async (page) => {
  const NEW = 'http://127.0.0.1:8123/', OLD = `${NEW}for-claude/scratch/p1-a14-before/`;
  const browser = page.context().browser();
  const dump = async (p, url, home) => {
    await p.goto(url);
    return p.evaluate(async (home) => {
      await document.fonts.ready;
      await new Promise((r) => setTimeout(r, 300));   // main.js redraws the First visit path after the fonts load
      const f = (v) => Math.round(v * 10) / 10;
      const line = (e, o) => {
        const q = e.getBoundingClientRect(), s = getComputedStyle(e);
        return `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} ${[f(q.left - o.left), f(q.top - o.top), f(q.width), f(q.height)].join(',')} ${s.color} ${s.backgroundColor} ${s.fontSize} ${e.children.length === 0 ? e.textContent.trim() : ''}`;
      };
      if (!home) return { page: [...document.body.querySelectorAll('*')].map((e) => line(e, { left: -scrollX, top: -scrollY })) };
      const out = {};
      const skip = (e) => e.closest('h2, .section-head__title-row, .faq__head .sample-badge') || e.matches('.decor-accent');
      for (const root of [document.querySelector('.site-header'), ...document.querySelectorAll('main > .section, main > .hero'), document.querySelector('.site-footer')]) {
        const name = root.id || root.classList[0] === 'section' && root.classList[1] || root.classList[0];
        if (['promotions', 'why'].includes(name)) continue;
        const o = root.getBoundingClientRect(), head = name === 'services' ? root.querySelector('.section-head') : null;
        // left out too: elements without a box (hidden), and the wrapper and subtitle of a title (as wide as the title).
        // Services: the title is one line at 390 now (was two), so what follows it is measured from the header's bottom edge.
        out[name] = [...root.querySelectorAll('*')].filter((e) => !skip(e) && !e.matches('.section-head > div, .section-head__sub') && e.getBoundingClientRect().height > 0)
          .filter((e) => !head || !(head.contains(e) || e.contains(head))).map((e) => line(e, head ? { left: o.left, top: head.getBoundingClientRect().bottom } : o));
      }
      return out;
    }, home);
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
      else if (label.startsWith('home')) out.push(`${label} ${k}: ${y.length} elements equal`);
    }
  };
  for (const [w, mobile] of [[320, true], [360, true], [390, true], [768, false], [1024, false], [1440, false], [1920, false]]) {
    const ctx = await browser.newContext(mobile ? { viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: w, height: 900 } });
    const p = await ctx.newPage();
    compare(`home ${w}`, await dump(p, `${OLD}index.html`, true), await dump(p, `${NEW}index.html`, true));
    if (w === 360 || w === 1440) {
      await p.goto(`${NEW}services/index.html`);
      const ids = await p.evaluate(() => [...new Set([...document.querySelectorAll('main a')].map((a) => a.getAttribute('href')).filter((h) => /^[a-z-]+\/index\.html$/.test(h)))].map((h) => `services/${h}`));
      await p.goto(`${NEW}articles/index.html`);
      const arts = await p.evaluate(() => [...new Set([...document.querySelectorAll('main a')].map((a) => a.getAttribute('href')).filter((h) => /^[a-z0-9-]+\/index\.html$/.test(h)))].map((h) => `articles/${h}`));
      const urls = ['about/index.html', 'dentists/index.html', 'services/index.html', 'reviews/index.html', 'articles/index.html', 'en/index.html', ...ids, ...arts];
      let n = 0;
      for (const u of urls) { const r = await p.goto(`${OLD}${u}`); if (!r.ok()) { out.push(`${u}: not in the old build (${r.status()})`); continue; } n++; compare(`${u} ${w}`, await dump(p, `${OLD}${u}`, false), await dump(p, `${NEW}${u}`, false)); }
      out.push(`${w}: ${n} inner pages compared`);
    }
    await ctx.close();
  }
  out.push(`TOTAL: ${total} differences`);
  return out.join('\n');
}
