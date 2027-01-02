async (page) => {
  // P2-A10: /services/braces/ and /services/crowns/ at the sizes of the brief, both languages: whole pages into for-claude/scratch/p2-a10/shots/, and
  // what the eye may miss: sideways scroll, text past its box, targets under 44px, a control under the action bar's edge. Server: serve.mjs 8123 (dist/).
  // Only one page: put its name into for-claude/scratch/p2-a10/only.txt (braces or crowns).
  const BASE = 'http://127.0.0.1:8123/', browser = page.context().browser(), out = [], DIR = 'for-claude/scratch/p2-a10/shots/';
  const only = await (await page.context().request.get(`${BASE}for-claude/scratch/p2-a10/only.txt`)).text().catch(() => ''), ids = ['braces', 'crowns'].filter((i) => !/^(braces|crowns)\s*$/.test(only) || i === only.trim());
  const SIZES = [[320, 640, 2], [390, 844, 2], [820, 1180, 1], [1024, 768, 1], [1366, 768, 1], [1920, 1080, 1], [844, 390, 1]];
  const one = async (path, w, h, scale, name, css) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, isMobile: w < 500, hasTouch: w < 900 }), p = await ctx.newPage(); p.on('pageerror', (e) => out.push(`FAIL ${name} ${e.message}`)); p.on('console', (m) => { if (/error|warning/.test(m.type()) && !/GPU stall|GL Driver/.test(m.text())) out.push(`FAIL ${name} console: ${m.text().slice(0, 160)}`); });
    await p.goto(BASE + path); if (css) await p.addStyleTag({ content: css });
    await p.waitForSelector('.is-live', { timeout: path.startsWith('en/') ? 1500 : 20000 }).catch(() => { if (!path.startsWith('en/') /* no English words for the models yet */) out.push(`FAIL ${name}: no model`); });
    await p.evaluate(async () => { window.dispatchEvent(new Event('scroll')); document.querySelectorAll('.paper-body img').forEach((i) => { i.loading = 'eager'; }); await document.fonts.ready; await Promise.all([...document.images].filter((i) => !i.hidden).map((i) => i.decode().catch(() => 0))); await new Promise((r) => setTimeout(r, 900)); });
    await p.screenshot({ path: `${DIR}${name}-first.png` });
    const m = await p.evaluate(() => {
      const de = document.documentElement, seen = (e) => e.checkVisibility();
      const past = [...document.querySelectorAll('main :is(p, h1, h2, li, span, a, summary, label, button)')].filter((e) => { if (!seen(e) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) return false; const t = e.closest('li, .paper-slip'), was = t?.style.rotate; if (t) t.style.rotate = 'none'; const r = document.createRange(); r.selectNodeContents(e); const b = (getComputedStyle(e).display === 'inline' ? e.parentElement : e).getBoundingClientRect(), bad = [...r.getClientRects()].some((q) => q.width && (q.right > b.right + 1.5 || q.left < b.left - 1.5 || q.right > de.clientWidth)); if (t) t.style.rotate = was; return bad; }).map((e) => e.textContent.trim().slice(0, 18));
      const small = [...document.querySelectorAll('main :is(button, input, summary)')].filter(seen).map((e) => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width < 43.9 || r.height < 43.9).map(([e, r]) => `${(e.ariaLabel || e.textContent || e.type).trim().slice(0, 14)} ${r.width.toFixed(0)}x${r.height.toFixed(0)}`);
      return { wide: de.scrollWidth - de.clientWidth, past, small };
    });
    out.push(`${m.wide > 0 || m.past.length || m.small.length ? 'FAIL' : 'PASS'} ${name}: sideways ${m.wide}, text past its box: ${m.past.join(' | ') || 'none'}, small targets: ${m.small.join(', ') || 'none'}`);
    await p.addStyleTag({ content: '.action-bar{visibility:hidden}.site-header{position:static!important}' });
    await p.screenshot({ path: `${DIR}${name}.png`, fullPage: true }); await ctx.close();
  };
  const jobs = ids.flatMap((id) => [...SIZES.map(([w, h, s]) => [`services/${id}/index.html`, w, h, s, `${id}-${w}x${h}`]), [`en/services/${id}/index.html`, 1366, 768, 1, `${id}-en-1366`], [`en/services/${id}/index.html`, 390, 844, 2, `${id}-en-390`], ...[320, 390, 820, 1366].map((w) => [`services/${id}/index.html`, w, 800, 1, `${id}-big-${w}`, 'html{font-size:200% !important}'])]);
  const lane = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await one(...j); };
  await Promise.all([lane(), lane(), lane()]);
  return out.sort().join('\n');
}
