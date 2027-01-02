async (page) => {
  // P2-A9: the lower part of /services/braces/ at the sizes of the brief: pictures into for-claude/scratch/p2-a9/shots/, and what the eye may miss:
  // sideways scroll, text past its box. Server: serve.mjs 8123 (dist/).
  const BASE = 'http://127.0.0.1:8123/', browser = page.context().browser(), out = [], DIR = 'for-claude/scratch/p2-a9/shots/';
  const SIZES = [[320, 640, 2], [390, 844, 2], [820, 1180, 1], [1024, 768, 1], [1366, 768, 1], [1920, 1080, 1], [2560, 1440, 1], [844, 390, 1]];
  const one = async (path, w, h, scale, name, css) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, isMobile: w < 500, hasTouch: w < 900 }), p = await ctx.newPage(); p.on('pageerror', (e) => out.push(`FAIL ${name} ${e.message}`));
    await p.goto(BASE + path); if (css) await p.addStyleTag({ content: css }); await p.evaluate(async () => { document.querySelectorAll('.paper-body img').forEach((i) => { i.loading = 'eager'; }); await document.fonts.ready; await new Promise((r) => setTimeout(r, 500)); });
    const m = await p.evaluate(() => { const de = document.documentElement, past = [...document.querySelectorAll('.paper-body :is(p, h2, li, span, a, summary)')].filter((e) => { if (!e.checkVisibility() || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) return false; const t = e.closest('li, .paper-slip'), was = t?.style.rotate; if (t) t.style.rotate = 'none'; const r = document.createRange(); r.selectNodeContents(e); const b = (getComputedStyle(e).display === 'inline' ? e.parentElement : e).getBoundingClientRect(), bad = [...r.getClientRects()].some((q) => q.width && (q.right > b.right + 1.5 || q.left < b.left - 1.5 || q.right > de.clientWidth)); if (t) t.style.rotate = was; return bad; }).map((e) => e.textContent.trim().slice(0, 18)); return { wide: de.scrollWidth - de.clientWidth, past }; });
    out.push(`${m.wide > 0 || m.past.length ? 'FAIL' : 'PASS'} ${name}: sideways ${m.wide}, text past its box: ${m.past.join(' | ') || 'none'}`);
    const clip = await p.evaluate(() => { const b = document.querySelector('.paper-body').getBoundingClientRect(); return { x: 0, y: b.top + scrollY - 60, width: innerWidth, height: b.height + 120 }; }); await p.addStyleTag({ content: '.action-bar,.site-header{visibility:hidden}' });
    await p.screenshot({ path: `${DIR}${name}.png`, clip, fullPage: true }); await ctx.close();
  };
  for (const [w, h, s] of SIZES) await one('services/braces/index.html', w, h, s, `th-${w}x${h}`);
  await one('en/services/braces/index.html', 1366, 768, 1, 'en-1366'); await one('en/services/braces/index.html', 390, 844, 2, 'en-390');
  for (const w of [320, 390, 820, 1366]) await one('services/braces/index.html', w, 800, 1, `big-${w}`, 'html{font-size:200% !important}');
  return out.join('\n');
}
