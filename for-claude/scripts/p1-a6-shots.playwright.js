// Task P1-A6: full-page and hero-only screenshots of dist/ (served on 8123) at 360, 390, 768, 1024, 1440.
// Phones (360, 390) as mobile 740 / 844 tall, DPR 1 (the files stay small); desktop widths 900 tall.
// Usage: set TAG ('before' | 'after'), then browser_run_code_unsafe { filename: "for-claude/scripts/p1-a6-shots.playwright.js" }
//   → for-claude/screenshots/p1-a6-<TAG>-<width>-{full,hero}.png
async (page) => {
  const TAG = 'after';
  const DIR = 'C:/Users/hp/Desktop/dente web/for-claude/screenshots';
  const SIZES = [[360, 740, true], [390, 844, true], [768, 900, false], [1024, 900, false], [1440, 900, false]];
  const browser = page.context().browser();
  const out = [];
  for (const [w, h, mobile] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
    const p = await ctx.newPage();
    await p.goto('http://127.0.0.1:8123/');
    await p.evaluate(async () => { await document.fonts.ready; for (const img of document.images) { img.loading = 'eager'; if (!img.complete) await new Promise((r) => { img.onload = img.onerror = r; }); } });
    await p.screenshot({ path: `${DIR}/p1-a6-${TAG}-${w}-full.png`, fullPage: true });
    await p.locator('section.hero').screenshot({ path: `${DIR}/p1-a6-${TAG}-${w}-hero.png` });
    // The primary LINE CTA in the first view (no scrolling), and the orange fills in the first view.
    const r = await p.evaluate(() => {
      const cta = document.querySelector('.hero__primary .btn-primary').getBoundingClientRect();
      const call = document.querySelector('.hero__call')?.getBoundingClientRect();
      const fill = getComputedStyle(document.querySelector('.hero__primary .btn-primary')).backgroundColor;
      const orange = [...document.querySelectorAll('body *')].filter((e) => {
        const q = e.getBoundingClientRect(), s = getComputedStyle(e);
        return q.width > 0 && q.height > 0 && q.bottom > 0 && q.top < innerHeight && s.visibility !== 'hidden' && s.backgroundColor === fill;
      }).map((e) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')}`);
      return { cta: `${Math.round(cta.top)}–${Math.round(cta.bottom)}`, inView: cta.bottom <= innerHeight, call: call ? `${Math.round(call.top)}–${Math.round(call.bottom)}` : 'none', orange };
    });
    out.push(`${w}×${h}: LINE CTA y ${r.cta} in first view ${r.inView}; phone line y ${r.call}; orange fills in view: ${r.orange.join(', ')}`);
    await ctx.close();
  }
  return out.join('\n');
}
