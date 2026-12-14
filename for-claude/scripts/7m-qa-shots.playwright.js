// Task 7M — final Phase 0 QA: full-page screenshots at every QA width (http and file://) plus a text scan:
// horizontal overflow, text sticking out of its box, and short last lines (Thai orphan / split word candidates).
// Usage: browser_run_code_unsafe { filename: "for-claude/scripts/7m-qa-shots.playwright.js" } (local server on :8123)
// Set MODE below: 'shots' (screenshots + scan), 'scan' (scan only, extra widths).
async (page) => {
  const MODE = 'shots';
  const ROOT = 'C:/Users/hp/Desktop/dente web/for-claude/screenshots/qa-final/';
  const HTTP = 'http://127.0.0.1:8123/index.html';
  const FILE = 'file:///C:/Users/hp/Desktop/dente%20web/dist/index.html';   // P1-A5: the built page; HTTP = serve.mjs (dist/)
  const browser = page.context().browser();
  const VIEWS = MODE === 'shots'
    ? [[320, 640, true], [360, 640, true], [390, 844, true], [768, 1024], [1024, 768], [1440, 900], [1920, 1080], [740, 360, true, 'landscape-740x360']]
    : [[320, 640, true], [340, 640, true], [360, 640, true], [375, 667, true], [390, 844, true], [412, 915, true], [430, 932, true], [600, 900], [640, 800], [700, 900], [768, 1024], [820, 1180], [900, 900], [1000, 800], [1023, 800], [1024, 768], [1100, 800], [1180, 800], [1280, 800], [1366, 768], [1440, 900], [1600, 900], [1920, 1080]];
  const scan = (p) => p.evaluate(() => {
    const out = [];
    const de = document.documentElement;
    const wide = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > de.clientWidth + 0.5 || r.left < -0.5) && !e.closest('.carousel__track') && getComputedStyle(e).position !== 'fixed'; });
    const wideReal = wide.filter((e) => !e.closest('.why__media') && !e.matches('.skip-link, .visually-hidden') && !e.closest('.visually-hidden'));
    if (de.scrollWidth > de.clientWidth || wideReal.length) out.push(`OVERFLOW scrollWidth ${de.scrollWidth}/${de.clientWidth}; ${wideReal.slice(0, 6).map((e) => e.className || e.tagName).join(', ')}`);
    const sel = 'h1, h2, h3, p, .feature-tile > span, .service-item__name, .service-item__desc, .chip > span, .btn, .site-nav a, .contact-row__value, .contact-row__label, th, td, .review-card__name, .review-card__meta, .stars__text, address';
    for (const el of document.querySelectorAll(sel)) {
      if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
      if (el.closest('.visually-hidden, [aria-hidden="true"]')) continue;
      // per-character line grouping
      const lines = []; let lastTop = null;
      const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        if (n.parentElement.closest('.sample-badge, svg')) continue;
        for (let i = 0; i < n.length; i++) {
          const ch = n.data[i]; const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1);
          const b = r.getClientRects()[0]; if (!b || !b.width) { if (lines.length && ch === ' ') lines[lines.length - 1].t += ' '; continue; }
          if (lastTop === null || Math.abs(b.top - lastTop) > b.height * 0.6) { lines.push({ t: '', top: b.top, l: b.left, r: b.right }); lastTop = b.top; }
          const L = lines[lines.length - 1]; L.t += ch; L.l = Math.min(L.l, b.left); L.r = Math.max(L.r, b.right);
        }
      }
      const clean = lines.map((l) => ({ ...l, t: l.t.trim() })).filter((l) => l.t);
      const box = el.getBoundingClientRect();
      const stick = clean.find((l) => l.r > box.right + 1 || l.l < box.left - 1);
      const name = `${el.tagName.toLowerCase()}.${(el.className && typeof el.className === 'string' ? el.className.split(' ')[0] : '') || el.parentElement.className.split(' ')[0]}`;
      if (stick) out.push(`STICKOUT ${name} "${stick.t}" ${Math.round(stick.l)}–${Math.round(stick.r)} vs box ${Math.round(box.left)}–${Math.round(box.right)}`);
      if (clean.length > 1) {
        const last = clean[clean.length - 1].t; const thaiLen = [...last].filter((c) => /[\u0E01-\u0E2E\u0E30\u0E32\u0E33\u0E40-\u0E44A-Za-z0-9]/.test(c)).length;
        if (thaiLen <= 4) out.push(`SHORTLAST ${name}: ${clean.map((l) => l.t).join(' ⏎ ')}`);
      }
    }
    return out;
  });
  const res = [];
  const urls = MODE === 'shots' ? [['http', HTTP], ['file', FILE]] : [['http', HTTP]];
  for (const [kind, url] of urls) {
    for (const [w, h, mobile, label] of VIEWS) {
      if (kind === 'file' && ![360, 1440].includes(w)) continue;
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, ...(mobile ? { isMobile: true, hasTouch: true } : {}) });
      const p = await ctx.newPage(); const errs = [];
      p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 140)); });
      p.on('pageerror', (e) => errs.push(String(e).slice(0, 140)));
      await p.goto(url);
      await p.evaluate(async () => { for (const i of document.querySelectorAll('img')) i.loading = 'eager'; await document.fonts.ready; for (const i of document.querySelectorAll('img')) await i.decode().catch(() => {}); });
      const s = await scan(p);
      const lab = label || String(w);
      if (MODE === 'shots') await p.screenshot({ path: `${ROOT}qa-${kind === 'file' ? 'file-' : ''}${lab}.png`, fullPage: true });
      res.push(`== ${kind} ${lab} (${w}x${h}${mobile ? ' mobile' : ''}) ${s.length ? '' : 'clean'}${errs.length ? ' ERR: ' + errs.join(' | ') : ''}`, ...s);
      await ctx.close();
    }
  }
  return res.join('\n');
}
