async (page) => {
  // P2-A8: pictures of the page at every size of the brief, and what a machine can measure there: page errors, sideways scroll, a drawing that
  // meets a word or a picture's child, text outside its box, small targets. Server: serve.mjs 8123.
  // for-claude/scratch/p2-a8/pages.json: { "tag": "r1", "sizes": [[w, h, touch]], "langs": ["", "en/"], "zoom": 100, "base": "http://127.0.0.1:8128/v4/" }; or { "runs": [several of these] }
  const all = await (await page.request.get('http://127.0.0.1:8123/for-claude/scratch/p2-a8/pages.json')).json(), browser = page.context().browser(), out = [];
  const one = async (cfg, [w, h, touch], lang) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: touch ? 2 : 1, isMobile: !!touch, hasTouch: !!touch }), p = await ctx.newPage(), errs = [];
    p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 160)); });
    await p.goto(`${cfg.base || 'http://127.0.0.1:8123/'}${lang}services/pediatric-dentistry/index.html`);
    if (cfg.zoom && cfg.zoom !== 100) await p.addStyleTag({ content: `html{font-size:${cfg.zoom}% !important}` });
    await p.waitForSelector('.kid.is-live', { timeout: 20000 }).catch(() => errs.push('not live'));
    await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } scrollTo(0, 0); await Promise.all([...document.images].map((i) => i.decode().catch(() => 0))); await new Promise((r) => setTimeout(r, 300)); });
    const tag = `${cfg.tag}-${w}${lang ? '-en' : ''}${cfg.zoom && cfg.zoom !== 100 ? '-' + cfg.zoom : ''}`;
    await p.screenshot({ path: `for-claude/scratch/p2-a8/${tag}-first.png` });
    await p.screenshot({ path: `for-claude/scratch/p2-a8/${tag}.png`, fullPage: true, animations: 'disabled' });
    const m = await p.evaluate(() => {
      const bad = [], R = (e) => e.getBoundingClientRect(), shown = (e) => { const b = R(e), s = getComputedStyle(e); return b.width > 0 && s.visibility !== 'hidden' && +s.opacity > 0; };
      const words = []; const tw = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
      for (let t = tw.nextNode(); t; t = tw.nextNode()) if (t.textContent.trim() && !t.parentElement.closest('.visually-hidden, .sample-badge') && shown(t.parentElement)) { const r = document.createRange(); r.selectNodeContents(t); for (const b of r.getClientRects()) if (b.width > 1) words.push([b, t.textContent.trim().slice(0, 14)]); }
      const boxes = [...document.querySelectorAll('main .btn, .faq-item, .care-who__arch, .care-road__art, .care-feel__say, .care-feel__kid, .care-note, .care-tag')].filter(shown).map((e) => [R(e), e.className]);
      const M = 5;                                 // a drawing floats half a rem up
      for (const d of document.querySelectorAll('.care-bit')) { if (!shown(d)) continue; const a = R(d); for (const [b, n] of [...words, ...(d.closest('.care-clean') ? [] : boxes)]) if (a.left < b.right + 2 && a.right > b.left - 2 && a.top - M < b.bottom && a.bottom > b.top) bad.push(`${d.className.baseVal} (${Math.round(a.left)},${Math.round(a.top + scrollY)}) meets ${n}`); }
      const cw = document.documentElement.clientWidth;
      for (const [b, n] of words) if (b.right > cw + 0.5 || b.left < -0.5) bad.push('text past the screen: ' + n);
      const text = (s) => { const e = document.querySelector(s); if (!e) return; const box = R(e); for (const [b, n] of words) if (b.top < box.bottom && b.bottom > box.top && b.left < box.right && b.right > box.left && (b.left < box.left - 1 || b.right > box.right + 1)) bad.push(`text past ${s}: ${n}`); };
      ['.care-note', '.care-tag', '.care-feel__say'].forEach(text);
      for (const e of document.querySelectorAll('main a, main button, main summary')) { const b = R(e); if (shown(e) && (b.width < 43.5 || b.height < 43.5)) bad.push(`small target ${e.textContent.trim().slice(0, 16)} ${b.width.toFixed(0)}x${b.height.toFixed(0)}`); }
      const call = document.querySelector('.service-cta__call a'), bar = document.querySelector('.action-bar'), low = bar && getComputedStyle(bar).display !== 'none' ? R(bar).top : innerHeight;
      return { bad: [...new Set(bad)], sw: document.documentElement.scrollWidth - cw, high: Math.round(document.documentElement.scrollHeight), phone: [Math.round(R(call).bottom), Math.round(low)], ratio: document.querySelector('.kid').friend?.ratio() };
    });
    out.push(`${tag}: sideways ${m.sw}, height ${m.high}, phone line ends ${m.phone[0]} of ${m.phone[1]}, errors ${errs.join(' | ') || 'none'}; ${m.bad.length ? '\n   ' + m.bad.join('\n   ') : 'nothing meets anything'}`);
    await ctx.close();
  };
  const jobs = (all.runs || [all]).flatMap((cfg) => cfg.langs.flatMap((l) => cfg.sizes.map((s) => [cfg, s, l])));
  await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) { const j = jobs.shift(); await one(...j).catch((e) => out.push(`${j.slice(1)}: ${e.message.slice(0, 300)}`)); } }));
  return out.sort().join('\n');
}
