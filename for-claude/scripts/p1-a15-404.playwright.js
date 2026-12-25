// Task P1-A15: 404.html at deep unknown paths, as a host serves it (serve.mjs: status 404). Styles, script, logo and fonts load
// from the site root, and every link of the page opens a real page.
// Usage: node build.mjs --preview, node for-claude/scripts/serve.mjs, then
//   browser_run_code_unsafe { filename: "for-claude/scripts/p1-a15-404.playwright.js" }
async (page) => {
  const HOST = 'http://127.0.0.1:8123', out = [], browser = page.context().browser();
  for (const [w, mobile] of [[360, true], [1440, false]]) {
    for (const path of ['/services/x/y/', '/a/b/c/d.html', '/en/nothing/', '/nothing']) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, isMobile: mobile, hasTouch: mobile }), p = await ctx.newPage(), bad = [];
      p.on('response', (r) => { if (r.url().startsWith(HOST) && r.status() !== 200 && r.url() !== HOST + path) bad.push(`${r.status()} ${r.url()}`); });
      const res = await p.goto(HOST + path); await p.evaluate(() => document.fonts.ready);
      const m = await p.evaluate(() => ({
        h1: document.querySelector('h1').textContent, band: getComputedStyle(document.querySelector('.page-header')).backgroundColor, font: getComputedStyle(document.querySelector('h1')).fontFamily.split(',')[0],
        kanit: document.fonts.check('600 40px Kanit'), logo: document.querySelector('.site-logo img').naturalWidth, robots: document.querySelector('meta[name=robots]')?.content, sw: [document.documentElement.scrollWidth, document.documentElement.clientWidth],
        links: [...new Set([...document.querySelectorAll('a[href]')].map((a) => a.href).filter((h) => h.startsWith(location.origin)))],
      }));
      let menu = 'not on this width';
      if (mobile) { await p.locator('.menu-toggle').click(); menu = (await p.locator('.site-nav a').first().isVisible()) ? 'opens' : 'DOES NOT OPEN'; }
      const dead = [];
      for (const l of m.links) { const u = l.split('#')[0]; if (u === HOST + path) continue; const r = await p.request.get(u); if (r.status() !== 200) dead.push(`${r.status()} ${l}`); }
      const ok = res.status() === 404 && m.h1 === 'ไม่พบหน้านี้' && m.band !== 'rgba(0, 0, 0, 0)' && m.kanit && m.logo > 0 && m.robots === 'noindex' && m.sw[0] <= m.sw[1] && !bad.length && !dead.length && menu !== 'DOES NOT OPEN';
      out.push(`${ok ? 'PASS' : 'FAIL'} ${w} ${path}: status ${res.status()}, h1 "${m.h1}", band ${m.band}, ${m.font} loaded ${m.kanit}, logo ${m.logo}px, robots ${m.robots}, scroll ${m.sw.join('/')}, menu ${menu}, ${m.links.length} own links, dead: ${dead.join(', ') || 'none'}; failed files: ${bad.join(', ') || 'none'}`);
      await ctx.close();
    }
  }
  return out.join('\n');
}
