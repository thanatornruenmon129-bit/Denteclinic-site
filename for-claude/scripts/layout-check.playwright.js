// Layout assertions that need a real browser (the Node checks cannot measure layout).
// Run with Playwright MCP: browser_run_code_unsafe { filename: "for-claude/scripts/layout-check.playwright.js" }
// Needs the local server on http://127.0.0.1:8123/. Returns a PASS/FAIL report string.
// Phone widths run twice: mobile emulation (overlay scrollbars, like real phones) and desktop
// Chromium (a 15px classic scrollbar narrows the layout); the H1 rule is enforced on the phone run.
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
    return {
      vw: innerWidth,
      h1Lines: lineCount(h1),
      h1Px: +parseFloat(getComputedStyle(h1).fontSize).toFixed(1),
      scrollOk: document.documentElement.scrollWidth <= innerWidth,
      headerH: +document.querySelector('.site-header').getBoundingClientRect().height.toFixed(1),
      barH: barVisible ? +bar.getBoundingClientRect().height.toFixed(1) : null,
      titleLines: [...document.querySelectorAll('.section-head__title > span')].map(lineCount),
      whyRatio: +(whyImg.width / whyImg.height).toFixed(2),
    };
  });

  const assertAll = (m, label, { enforceH1 = true } = {}) => {
    if (enforceH1) check(m.h1Lines === 2, `${label}: H1 is 2 lines (got ${m.h1Lines}, ${m.h1Px}px)`);
    else lines.push(`INFO  ${label}: H1 ${m.h1Lines} lines at ${m.h1Px}px (desktop scrollbar narrows the column)`);
    check(m.scrollOk, `${label}: no horizontal page scroll`);
    const maxHeader = m.vw >= 1024 ? 72 : 60;
    check(m.headerH <= maxHeader + 0.1, `${label}: header ${m.headerH}px ≤ ${maxHeader}px`);
    if (m.barH !== null) check(m.barH <= 64.1, `${label}: action bar ${m.barH}px ≤ 64px`);
    check(m.titleLines.every((n) => n === 1), `${label}: section titles 1 line each (${m.titleLines.join(',')})`);
    const wantRatio = m.vw >= 768 && m.vw < 1024 ? 1.78 : 1.33;
    check(Math.abs(m.whyRatio - wantRatio) < 0.02, `${label}: Why photo ratio ${m.whyRatio} (want ${wantRatio})`);
  };

  // Phones: mobile emulation (realistic) — rules enforced.
  const browser = page.context().browser();
  for (const w of [320, 360, 390]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    await p.goto(BASE);
    await p.evaluate(() => document.fonts.ready);
    assertAll(await measure(p), `${w} mobile`);
    await ctx.close();
  }
  // Desktop Chromium at every width (phones: H1 reported, not enforced).
  for (const w of [320, 360, 390, 768, 820, 1024, 1440]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(BASE);
    await page.evaluate(() => document.fonts.ready);
    assertAll(await measure(page), `${w} desktop`, { enforceH1: w >= 768 });
  }

  lines.push(failures ? `RESULT: FAIL (${failures})` : 'RESULT: PASS');
  return lines.join('\n');
}
