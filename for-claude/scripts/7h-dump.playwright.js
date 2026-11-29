// Task 7H: before/after dump of every main section (id/class, text hash, href list hash) + both navs.
// Run with Playwright MCP: browser_run_code_unsafe { filename: "for-claude/scripts/7h-dump.playwright.js" }
// Fresh context each run (the MCP's own page caches index.html).
async (page) => {
  const ctx = await page.context().browser().newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); await p.goto('http://127.0.0.1:8123/');
  const out = await p.evaluate(() => {
    const h = (s) => { let x = 5381; for (const c of s) x = ((x * 33) ^ c.codePointAt(0)) >>> 0; return x.toString(16); };
    const secs = [...document.querySelectorAll('main > section, main > div.section')].map((s) => ({
      key: s.id || s.className,
      ids: [...s.querySelectorAll('[id]')].map((e) => e.id).join(','),
      text: h(s.textContent.replace(/\s+/g, ' ').trim()),
      hrefs: h([...s.querySelectorAll('a')].map((a) => a.getAttribute('href')).join('|')),
      links: s.querySelectorAll('a').length,
      html: h(s.outerHTML.replace(/\s+/g, ' ')),
    }));
    const navs = [...document.querySelectorAll('nav')].map((n) => `${n.getAttribute('aria-label')}: ${[...n.querySelectorAll('a')].map((a) => a.textContent.trim().slice(0, 12) + '→' + a.getAttribute('href').slice(0, 20)).join(' ; ')}`);
    return JSON.stringify({ order: secs.map((s) => s.key), secs, navs, skip: document.querySelector('.skip-link').getAttribute('href') }, null, 0);
  });
  await ctx.close();
  return out;
}
