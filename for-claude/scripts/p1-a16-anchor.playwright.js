// Task P1-A16: /faq/#<id> in a real browser, on dist/ at http://127.0.0.1:8123/ (node for-claude/scripts/serve.mjs), 360 and 1440,
// with and without JavaScript. With JS the question is open and in view; without JS it is closed and in view.
//   open    = a fresh page on /faq/#<id>          (the first question of every category and the very last one)
//   other   = from a service page, by a link      (the same questions)
//   on page = the address changes on /faq/ itself (all 52)
//   links   = the category links of /faq/ and of every service page that has one
//   odd     = an unknown id, an empty hash and a broken one: nothing opens, no script error
// "In view" = the top of the question is under the sticky header, and the whole question line above the phone's action bar.
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/p1-a16-anchor.playwright.js" }
async (page) => {
  const base = 'http://127.0.0.1:8123';
  const browser = page.context().browser();
  const lines = [];
  let failures = 0;
  const row = (ok, name, detail) => { if (!ok) failures++; lines.push(`${ok ? 'PASS' : 'FAIL'} ${name} | ${detail}`); };

  // Runs in Playwright's own world, so it also works on a page whose scripts are off.
  const look = (p, id) => p.evaluate(async (qid) => {
    await document.fonts.ready;
    const box = (e) => e && e.getBoundingClientRect();
    const el = document.getElementById(qid);
    const line = el.matches('details') ? el.querySelector('summary') : el.querySelector('h2');
    const bar = box(document.querySelector('.action-bar'));
    const floor = bar && bar.height ? bar.top : window.innerHeight;
    // without JS the phone header is not sticky: once it has scrolled away, the window's top edge counts
    const top = box(line).top - Math.max(0, box(document.querySelector('.site-header')).bottom);
    return {
      open: [...document.querySelectorAll('details[open]')].map((d) => d.id),
      top: Math.round(top), free: Math.round(floor - box(line).bottom),
    };
  }, id);
  const settle = (p) => p.waitForTimeout(80);
  const judge = (name, results, wantOpen) => {
    const bad = results.filter((x) => x.top < -0.5 || x.top > 200 || x.free < 0 || x.open.join() !== (wantOpen ? x.id : ''));
    const tops = results.map((x) => x.top);
    row(results.length > 0 && !bad.length, name, bad.length
      ? `${bad.length} of ${results.length} wrong, first: ${JSON.stringify(bad[0])}`
      : `${results.length} of ${results.length}; distance under the header ${Math.min(...tops)} to ${Math.max(...tops)}px`);
  };

  for (const width of [360, 1440]) {
    for (const js of [true, false]) {
      const tag = `${width} ${js ? 'JS' : 'no JS'}`;
      const ctx = await browser.newContext({ viewport: { width, height: width === 360 ? 740 : 900 }, javaScriptEnabled: js });
      const p = await ctx.newPage();
      const errors = [];
      p.on('pageerror', (e) => errors.push(String(e)));
      await p.goto(`${base}/faq/index.html`);
      const groups = await p.evaluate(() => [...document.querySelectorAll('.faq-group')].map((g) => ({ id: g.id, q: [...g.querySelectorAll('details')].map((d) => d.id) })));
      const all = groups.flatMap((g) => g.q);
      const some = [...new Set([...groups.map((g) => g.q[0]), all[all.length - 1]])];
      row(all.length === 52 && groups.length > 0, `${tag} questions on the page`, `${all.length} in ${groups.length} categories`);

      const fresh = [];
      for (const id of some) {
        const q = await ctx.newPage();
        q.on('pageerror', (e) => errors.push(String(e)));
        await q.goto(`${base}/faq/index.html#${id}`);
        await settle(q);
        fresh.push({ id, ...(await look(q, id)) });
        await q.close();
      }
      judge(`${tag} open`, fresh, js);

      const other = [];
      for (const id of some) {
        await p.goto(`${base}/services/braces/index.html`);
        await p.evaluate((qid) => { document.querySelector('.site-logo').href = `../../faq/index.html#${qid}`; }, id);
        await p.click('.site-logo');
        await p.waitForURL(`**/faq/index.html#${id}`);
        await settle(p);
        other.push({ id, ...(await look(p, id)) });
      }
      judge(`${tag} other`, other, js);

      const onPage = [];
      for (const id of all) {
        // a new visit each time, so only this question can be open
        await p.goto(`${base}/faq/index.html`);
        await p.evaluate((qid) => { location.hash = qid; }, id);
        await settle(p);
        onPage.push({ id, ...(await look(p, id)) });
      }
      judge(`${tag} on page`, onPage, js);

      const cats = [];
      for (const g of groups) {
        await p.goto(`${base}/faq/index.html`);
        await p.click(`.faq-topics a[href="#${g.id}"]`);
        await settle(p);
        cats.push({ id: g.id, ...(await look(p, g.id)) });
      }
      judge(`${tag} links: categories`, cats, false);

      const services = [];
      await p.goto(`${base}/services/index.html`);
      const urls = await p.evaluate(() => [...document.querySelectorAll('a.service-item')].map((a) => a.href));
      for (const url of urls) {
        await p.goto(url);
        const link = p.locator('.info-row--faq .btn-pill-link');
        if (!(await link.count())) continue;
        const id = (await link.getAttribute('href')).split('#')[1];
        await link.click();
        await p.waitForURL(`**/faq/index.html#${id}`);
        await settle(p);
        services.push({ id, ...(await look(p, id)) });
      }
      judge(`${tag} links: service pages`, services, false);

      const odd = [];
      for (const hash of ['#no-such-question', '#', '#%E0%A4%A', '#main']) {
        const q = await ctx.newPage();
        q.on('pageerror', (e) => errors.push(`${hash}: ${e}`));
        await q.goto(`${base}/faq/index.html${hash}`);
        await settle(q);
        odd.push(await q.evaluate(() => document.querySelectorAll('details[open]').length));
        await q.close();
      }
      row(odd.every((n) => n === 0), `${tag} odd addresses`, `open questions: ${odd.join(', ')}`);
      row(!errors.length, `${tag} script errors`, errors.length ? errors.slice(0, 3).join(' | ') : 'none');
      await ctx.close();
    }
  }
  lines.push(failures ? `RESULT: ${failures} FAIL` : 'RESULT: all PASS');
  return lines.join('\n');
}
