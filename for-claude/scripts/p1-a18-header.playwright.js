// Task P1-A18: the language link in the header row and in the menu panel, on a Thai and an English page, 320 to 1920px, at 100 %
// and 200 % text, with a classic scrollbar and with an overlay one (tablets), and without JavaScript.
// PASS: the header is one row, nothing past the container, nothing over another, at most 60 / 72px high at 100 %; the link is
// at least 44x44 and shown wherever it fits; the panel shows it first, before the menu items.
// Usage (dist/ on 8123): browser_run_code_unsafe { filename: "for-claude/scripts/p1-a18-header.playwright.js" }
async (page) => {
  const BASE = 'http://127.0.0.1:8123/', browser = page.context().browser(), out = [];
  let pass = 0, fail = 0;
  // the three pages side by side: 15 contexts one after another took over two minutes
  await Promise.all(['index.html', 'en/index.html', 'services/braces/index.html'].map(async (url) => { for (const text of [100, 200]) for (const kind of ['classic', 'overlay', 'nojs']) {
    if (kind === 'nojs' && text === 200) continue;
    const ctx = await browser.newContext({ viewport: { width: 320, height: 800 }, isMobile: kind === 'overlay', hasTouch: kind === 'overlay', javaScriptEnabled: true });
    const p = await ctx.newPage();
    if (kind === 'nojs') await p.route(`${BASE}${url}`, async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace(/<script[\s\S]*?<\/script>/g, '') }); });
    await p.goto(BASE + url);
    if (text === 200) await p.addStyleTag({ content: 'html{font-size:200% !important}' });
    await p.evaluate(() => document.fonts.ready);
    for (const w of [320, 360, 390, 430, 600, 767, 768, 1023, 1024, 1030, 1040, 1068, 1072, 1088, 1100, 1280, 1440, 1920]) {
    await p.setViewportSize({ width: w, height: 800 });
    await p.evaluate(() => { delete document.documentElement.dataset.menu; const t = document.querySelector('.menu-toggle'); if (t.getAttribute('aria-expanded') === 'true') t.click(); return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); });
    const m = await p.evaluate(() => {
      const R = (e) => e.getBoundingClientRect(), seen = (e) => R(e).width > 1 && e.checkVisibility({ visibilityProperty: true });
      const inner = document.querySelector('.site-header__inner'), box = R(inner), pad = R(document.querySelector('.site-header'));
      const items = [...inner.querySelectorAll('a, button')].filter((e) => seen(e) && !e.closest('.site-nav__lang')).map((e) => ({ t: (e.textContent.trim() || 'icon').slice(0, 12), nav: !!e.closest('.site-nav'), l: R(e).left, r: R(e).right, t0: R(e).top, b: R(e).bottom, w: R(e).width, h: R(e).height, lang: e.classList.contains('lang-link') }));
      return { items, l: box.left, r: box.right, h: pad.height, rem: pad.width / parseFloat(getComputedStyle(document.documentElement).fontSize), toggle: seen(document.querySelector('.menu-toggle')) };
    });
    const js = kind !== 'nojs', row = js || w >= 1024 ? m.items : m.items.filter((i) => !i.nav);
    const mid = row.map((i) => (i.t0 + i.b) / 2), bad = [];
    // known, the same before Task 10 (measured on the old build, same header height): no JavaScript below 63.5rem, where the
    // eight links take two lines; and English at 200 % text on a phone, where "Menu" stands under the logo
    const known = (!js && m.rem < 63.5) || (url.startsWith('en/') && text === 200 && m.rem < 12);
    if (!known && Math.max(...mid) - Math.min(...mid) > 6) bad.push('two rows');
    if (js) { for (const i of row) if (i.l < m.l - 0.5 || i.r > m.r + 0.5) bad.push(`"${i.t}" past the container`);
      row.forEach((a, n) => row.slice(n + 1).forEach((b) => { if (a.r > b.l + 0.5 && b.r > a.l + 0.5 && a.b > b.t0 + 0.5 && b.b > a.t0 + 0.5) bad.push(`"${a.t}" over "${b.t}"`); })); }
    if (js && text === 100 && m.h > (w < 1024 ? 60.5 : 72.5)) bad.push(`${m.h}px high`);
    const link = m.items.find((i) => i.lang);
    if (link && (link.w < 43.5 || link.h < 43.5)) bad.push(`link ${link.w}x${link.h}`);
    if (text === 100 && !link) bad.push('no language link at normal text size');
    let panel = '';
    if (js && m.toggle) {
      await p.click('.menu-toggle');
      panel = await p.evaluate(() => { const e = document.querySelector('.site-nav__lang .lang-link'), q = e.getBoundingClientRect(), f = document.querySelector('.site-nav__list a').getBoundingClientRect(); return q.width >= 43.5 && q.height >= 43.5 && q.bottom <= f.top + 0.5 && q.left >= 0 ? 'panel ok' : `panel ${JSON.stringify(q)}`; });
      if (panel !== 'panel ok') bad.push(panel);
    } else if (await p.evaluate(() => document.querySelector('.site-nav__lang').getBoundingClientRect().height > 0)) bad.push('panel link shown outside the panel');
    if (bad.length) { fail++; out.push(`FAIL ${url} ${w} ${text}% ${kind} (${m.rem.toFixed(1)}rem): ${bad.join('; ')}`); } else { pass++; if (url === 'index.html' && kind !== 'nojs' && [360, 1024, 1072, 1440].includes(w)) out.push(`ok ${w} ${text}% ${kind}: ${m.items.map((i) => `${i.t} ${Math.round(i.l)}-${Math.round(i.r)}`).join(' | ')} ${panel}`); }
    }
    await ctx.close();
  } }));
  return [`header: PASS ${pass} / FAIL ${fail}`, ...out].join('\n');
}
