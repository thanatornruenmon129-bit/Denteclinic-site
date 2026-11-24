// Layout assertions that need a real browser (the Node checks cannot measure layout).
// Run with Playwright MCP: browser_run_code_unsafe { filename: "for-claude/scripts/layout-check.playwright.js" }
// Needs the local server on http://127.0.0.1:8123/. Returns a PASS/FAIL report string.
// Method (Pao, Task 5): every width below 768 runs in mobile emulation (isMobile + hasTouch,
// overlay scrollbars) so results match a real phone; 768 and up run in desktop Chromium.
async (page) => {
  const BASE = 'http://127.0.0.1:8123/';
  const lines = [];
  let failures = 0;
  const check = (ok, msg) => { lines.push(`${ok ? 'PASS' : 'FAIL'}  ${msg}`); if (!ok) failures++; };

  const measure = (p) => p.evaluate(() => {
    const lineCount = (el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
    const h1 = document.querySelector('h1');
    const bar = document.querySelector('.action-bar');
    const barVisible = getComputedStyle(bar).display !== 'none';
    const whyImg = document.querySelector('.why__media .ph-img').getBoundingClientRect();
    const containers = [...document.querySelectorAll('.container')].map((c) => c.getBoundingClientRect());
    const widest = Math.max(...containers.map((b) => b.width));
    // centre within the content width (desktop Chromium reserves a classic scrollbar inside innerWidth)
    const cw = document.documentElement.clientWidth;
    const centred = containers.every((b) => Math.abs(b.left - (cw - b.right)) <= 1);
    // html/body use overflow-x: clip (Task 6), so scrollWidth can no longer reveal overflow on its own:
    // find any element reaching past the content width that is not inside a scroll/clip container.
    const inScroller = (el) => { for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) { if (['auto', 'scroll', 'hidden', 'clip'].includes(getComputedStyle(n).overflowX)) return true; } return false; };
    const overflowing = [...document.body.querySelectorAll('*')].filter((e) => {
      const b = e.getBoundingClientRect();
      return b.width > 0 && (b.right > cw + 1 || b.left < -1) && !inScroller(e) && !e.closest('.skip-link, .visually-hidden') && getComputedStyle(e).position !== 'fixed';
    }).map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`);
    return {
      overflowing,
      vw: innerWidth,
      h1Lines: lineCount(h1),
      h1Px: +parseFloat(getComputedStyle(h1).fontSize).toFixed(1),
      scrollOk: document.documentElement.scrollWidth <= innerWidth,
      headerH: +document.querySelector('.site-header').getBoundingClientRect().height.toFixed(1),
      barH: barVisible ? +bar.getBoundingClientRect().height.toFixed(1) : null,
      titleLines: [...document.querySelectorAll('.section-head__title > span')].map(lineCount),
      articleTitleLines: [...document.querySelectorAll('.article-card h3')].map(lineCount),
      whyRatio: +(whyImg.width / whyImg.height).toFixed(2),
      containerMax: Math.round(widest),
      containersCentred: centred,
    };
  });

  // Scroll to the very bottom: the footer's last line must sit fully above the action bar,
  // and its last link must be focusable without being covered.
  const footerEnd = (p) => p.evaluate(async () => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const bar = document.querySelector('.action-bar');
    const barTop = getComputedStyle(bar).display === 'none' ? innerHeight : bar.getBoundingClientRect().top;
    const footer = document.querySelector('.site-footer');
    const leaves = [...footer.querySelectorAll('*')].filter((e) => !e.children.length && e.textContent.trim() && e.getBoundingClientRect().height > 0);
    const last = leaves.reduce((a, b) => (b.getBoundingClientRect().bottom > a.getBoundingClientRect().bottom ? b : a));
    const links = [...footer.querySelectorAll('a')];
    const lastLink = links[links.length - 1];
    lastLink.focus();
    const lr = lastLink.getBoundingClientRect();
    return { lastBottom: Math.round(last.getBoundingClientRect().bottom), barTop: Math.round(barTop), lastText: last.textContent.trim().slice(0, 20), linkVisible: lr.top >= 0 && lr.bottom <= barTop + 0.5, linkText: lastLink.textContent.trim() };
  });

  const assertAll = (m, label) => {
    check(m.h1Lines === 2, `${label}: H1 is 2 lines (got ${m.h1Lines}, ${m.h1Px}px)`);
    check(m.scrollOk, `${label}: no horizontal page scroll`);
    check(m.overflowing.length === 0, `${label}: no element overflows the viewport (${m.overflowing.slice(0, 3).join(', ') || 'none'})`);
    const maxHeader = m.vw >= 1024 ? 72 : 60;
    check(m.headerH <= maxHeader + 0.1, `${label}: header ${m.headerH}px ≤ ${maxHeader}px`);
    if (m.barH !== null) check(m.barH <= 64.1, `${label}: action bar ${m.barH}px ≤ 64px`);
    check(m.titleLines.every((n) => n === 1), `${label}: section titles 1 line each (${m.titleLines.join(',')})`);
    if (m.articleTitleLines.length) check(m.articleTitleLines.every((n) => n <= 2), `${label}: article titles ≤ 2 lines (${m.articleTitleLines.join(',')})`);
    const wantRatio = m.vw >= 768 && m.vw < 1024 ? 1.78 : 1.33;
    check(Math.abs(m.whyRatio - wantRatio) < 0.02, `${label}: Why photo ratio ${m.whyRatio} (want ${wantRatio})`);
    check(m.containerMax <= 1200 && m.containersCentred, `${label}: containers ≤ 1200px and centred (widest ${m.containerMax}px)`);
  };

  const browser = page.context().browser();
  for (const w of [320, 360, 390]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    await p.goto(BASE);
    await p.evaluate(() => document.fonts.ready);
    assertAll(await measure(p), `${w} mobile`);
    if (await p.$('.site-footer *')) {
      const f = await footerEnd(p);
      check(f.lastBottom <= f.barTop, `${w} mobile: footer last line ("${f.lastText}") bottom ${f.lastBottom} ≤ bar top ${f.barTop}`);
      check(f.linkVisible, `${w} mobile: last footer link "${f.linkText}" focusable and not covered`);
    }
    await ctx.close();
  }
  for (const w of [768, 820, 1024, 1440, 1920]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(BASE);
    await page.evaluate(() => document.fonts.ready);
    assertAll(await measure(page), `${w} desktop`);
  }

  lines.push(failures ? `RESULT: FAIL (${failures})` : 'RESULT: PASS');
  return lines.join('\n');
}
