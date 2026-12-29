// P2-A5: questions that slide, and badges that are not drawn. Needs a preview build and `node for-claude/scripts/serve.mjs 8123`.
async (page) => {
  const browser = page.context().browser(), B = 'http://127.0.0.1:8123/', out = [], D = 'for-claude/scratch/p2a5/';
  const ok = (n, g, m) => out.push((g ? 'PASS ' : 'FAIL ') + n + (m ? '  ' + m : ''));
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), p = await c.newPage(); p.on('pageerror', (e) => ok('script error ' + e.message, false));
  for (const path of ['index.html', 'faq/index.html', 'services/braces/index.html']) {
    await p.goto(B + path); const item = p.locator('.faq-item').first(); if (!(await item.count())) { ok(path + ' has no questions', true); continue; }
    const h = () => item.evaluate((e) => Math.round(e.getBoundingClientRect().height)), q = item.locator('summary');
    await q.scrollIntoViewIfNeeded(); const shut = await h(); await q.click(); const way = []; for (let i = 0; i < 6; i++) { way.push(await h()); if (path === 'faq/index.html') await p.screenshot({ path: D + 'q-' + i + '.jpg', type: 'jpeg', quality: 80 }); await p.waitForTimeout(90); }
    await p.waitForTimeout(900); const full = await h(); ok(path + ' slides open', way.some((v) => v > shut + 3 && v < full - 3) && way.every((v, i) => !i || v >= way[i - 1] - 1), shut + ' > ' + way.join(' ') + ' > ' + full);
    await q.click(); await p.waitForTimeout(120); const a = await h(); await q.click(); await p.waitForTimeout(16); const b = await h(); ok(path + ' turned round goes on from where it is', Math.abs(a - b) < 26 && a < full, a + ' ' + b);
    for (let i = 0; i < 7; i++) { await q.click({ delay: 0 }); await p.waitForTimeout(40); }
    await p.waitForTimeout(1100); const end = await item.evaluate((e) => ({ open: e.open, cls: e.className, body: e.querySelector('.faq-item__body').className, n: e.getAnimations({ subtree: true }).length }));
    ok(path + ' pressed 7 times quickly: shut, nothing left over', !end.open && end.cls === 'faq-item' && end.body === 'faq-item__body' && !end.n && (await h()) === shut, JSON.stringify(end));
    await q.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(1100); ok(path + ' opens with the keyboard', await item.evaluate((e) => e.open) && (await h()) === full);
  }
  await p.goto(B + 'faq/index.html'); const id = await p.locator('.faq-item[id]').nth(4).getAttribute('id');
  await p.goto(B + 'index.html'); await p.goto(B + 'faq/index.html#' + id); await p.waitForTimeout(500);
  const s = await p.evaluate((id) => { const e = document.getElementById(id), h = document.querySelector('.site-header').getBoundingClientRect().bottom; return { open: e.open, others: document.querySelectorAll('.faq-item[open]').length, gap: Math.round(e.getBoundingClientRect().top - h) }; }, id);
  ok('/faq/#id opens the right one', s.open && s.others === 1 && s.gap >= 0 && s.gap < 60, JSON.stringify(s)); await c.close();
  const calm = await browser.newContext({ reducedMotion: 'reduce' }), r = await calm.newPage(); await r.goto(B + 'faq/index.html'); await r.locator('summary').first().click(); ok('reduced motion: open at once', await r.locator('.faq-item').first().evaluate((e) => e.open && !e.getAnimations({ subtree: true }).length)); await calm.close();
  // the badges, on every page of the site map of the preview
  const w = await browser.newContext(), t = await w.newPage(); await t.goto(B + 'index.html');
  const pages = new Set(['index.html', 'en/index.html', 'en/services/index.html', 'en/contact/index.html']), look = ['index.html'], done = new Set(); let marks = 0, drawn = 0, shown = 0;
  while (look.length) { const u = look.pop(); if (done.has(u)) continue; done.add(u); await t.goto(B + u); (await t.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.href.split('#')[0].split('?')[0]))).filter((h) => h.startsWith(B) && h.endsWith('index.html')).map((h) => h.slice(B.length)).forEach((h) => { if (!done.has(h)) { look.push(h); pages.add(h); } }); }
  const count = () => t.evaluate(() => { const b = [...document.querySelectorAll('.sample-badge')]; return [b.length, b.filter((e) => getComputedStyle(e).display !== 'none').length]; });
  for (const u of pages) { await t.goto(B + u); const [n, v] = await count(); marks += n; drawn += v; if (v) out.push('  drawn on ' + u); await t.goto(B + u + '?badges'); shown += (await count())[1]; }
  ok('badges on ' + pages.size + ' pages: marks ' + marks + ', drawn ' + drawn + ', with ?badges ' + shown, marks > 0 && drawn === 0 && shown === marks); await w.close();
  return out.join('\n');
}
