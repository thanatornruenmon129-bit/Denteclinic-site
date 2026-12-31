async (page) => {
  // P2-A8: 1. pages that share kids-model.js, before and after (kids corner on /about/, the toothpaste game): still pictures and pages, point by point;
  // 2. contrast of every text on the page of the children's dentistry against the paper under it; 3. the page on file://;
  // 4. the tracked screenshots. Servers: serve.mjs 8123 (dist/), 8127 (the site before).
  const browser = page.context().browser(), out = [], P = 'services/pediatric-dentistry/index.html', S = 'for-claude/screenshots/p2-a8-';
  const same = async () => {
    const list = await (await page.request.get('http://127.0.0.1:8123/articles/index.html')).text(), hrefs = [...new Set([...list.matchAll(/href="([\w-]+)\/index\.html"/g)].map((m) => m[1]))]; let game = null;
    for (const h of hrefs) if ((await (await page.request.get(`http://127.0.0.1:8123/articles/${h}/index.html`)).text()).includes('data-game="toothpaste"')) game = `articles/${h}/index.html`;
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
    for (const [name, path] of [['about', 'about/index.html'], ['game', game]]) {
      // now and then one shot has other soft edges than all the rest, on the old site too: up to four tries for a pair that is the same, point by point
      let equal = 0; for (let t = 1; t <= 4 && !equal; t += 1) {
        const [a, b] = await Promise.all([[8127, 'before'], [8123, 'after']].map(async ([port, tag]) => { const p = await ctx.newPage(); await p.goto(`http://127.0.0.1:${port}/${path}`, { waitUntil: 'networkidle' }); await p.evaluate(async () => { document.querySelectorAll('img').forEach((m) => { m.loading = 'eager'; }); await Promise.all([...document.images].map((m) => m.decode().catch(() => 0))); await document.fonts.ready; }); await p.waitForTimeout(500); const s = await p.screenshot({ fullPage: true, path: `for-claude/scratch/p2-a8/same-${name}-${tag}.png` }); await p.close(); return s; }));
        if (a.equals(b)) equal = t;
      }
      out.push(`${equal ? 'PASS' : 'FAIL'} ${path}: before and after are the same picture, point by point${equal ? ` (try ${equal})` : ''}`);
    }
    await ctx.close();
  };
  const contrast = async () => {
    for (const [w, u] of [[1522, P], [390, P], [1522, 'en/' + P], [390, 'en/' + P]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 860 }, isMobile: w < 900, reducedMotion: 'reduce' }), p = await ctx.newPage(); await p.goto('http://127.0.0.1:8123/' + u); await p.waitForTimeout(500);
      const spots = await p.evaluate(() => { const l = []; const t = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT); while (t.nextNode()) { const n = t.currentNode, e = n.parentElement; if (!n.data.trim() || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || e.closest('.visually-hidden,.sample-badge,style')) continue; const r = document.createRange(); r.selectNodeContents(n); const b = r.getClientRects()[0]; if (!b || b.width < 3) continue; const s = getComputedStyle(e); l.push([n.data.trim().slice(0, 20), s.color, parseFloat(s.fontSize), +s.fontWeight, b.x + scrollX, b.y + scrollY, b.width, b.height]); } return l; });
      await p.addStyleTag({ content: '.action-bar{display:none !important}main *{color:transparent !important;-webkit-text-fill-color:transparent !important}' }); const shot = (await p.screenshot({ fullPage: true })).toString('base64');
      const res = await p.evaluate(async ([src, spots]) => { const i = new Image(); i.src = 'data:image/png;base64,' + src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, L = (r) => 0.2126 * lin(r[0]) + 0.7152 * lin(r[1]) + 0.0722 * lin(r[2]); const one = document.createElement('canvas').getContext('2d');
        return spots.map(([t, col, size, wt, x, y, w, h]) => { one.fillStyle = col; one.fillRect(0, 0, 1, 1); const f = L(one.getImageData(0, 0, 1, 1).data), d = g.getImageData(Math.max(0, x | 0), Math.max(0, y | 0), Math.max(1, w | 0), Math.max(1, h | 0)).data; let low = 99; const seen = {}; for (let k = 0; k < d.length; k += 4) { const key = (d[k] >> 3) + ',' + (d[k + 1] >> 3) + ',' + (d[k + 2] >> 3); (seen[key] ??= [0, d[k], d[k + 1], d[k + 2]])[0] += 1; } for (const s of Object.values(seen)) if (s[0] > d.length / 4 * 0.02) { const b = L(s.slice(1)); low = Math.min(low, (Math.max(f, b) + 0.05) / (Math.min(f, b) + 0.05)); } return [low, t, size, wt]; }).sort((a, b) => a[0] - b[0]); }, [shot, spots]);
      const bad = res.filter(([c, , size, wt]) => c < (size >= 24 || (size >= 18.66 && wt >= 700) ? 3 : 4.5)); out.push(`${bad.length ? 'FAIL' : 'PASS'} contrast ${w} ${u.slice(0, 2)}: ${res.length} texts, lowest ${res[0][0].toFixed(2)} (${res[0][1]})${bad.length ? ' ' + JSON.stringify(bad) : ''}`); await ctx.close();
    }
  };
  const shots = async () => {
    for (const [name, w, h, u, dpr] of [['1522', 1522, 860, P, 1], ['1522-en', 1522, 860, 'en/' + P, 1], ['820', 820, 1180, P, 1], ['390', 390, 844, P, 2], ['844x390', 844, 390, P, 1]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: w < 900, hasTouch: w < 900 }), p = await ctx.newPage(); await p.goto('http://127.0.0.1:8123/' + u); await p.waitForSelector('.kid.is-live', { timeout: 40000 });
      await p.evaluate(async () => { document.querySelectorAll('img').forEach((m) => { m.loading = 'eager'; }); await Promise.all([...document.images].map((m) => m.decode().catch(() => 0))); }); await p.waitForTimeout(500); await p.screenshot({ path: `${S}${name}.png`, fullPage: true });
      if (name === '1522') { const k = await p.locator('.care-hero').boundingBox(); for (const n of ['cheer', 'brush', 'star', 'sit', 'shy', 'wave']) { await p.evaluate(() => { document.querySelector('.kid__press').click(); }); await p.waitForTimeout(n === 'cheer' ? 330 : 1500); await p.screenshot({ path: n === 'cheer' || n === 'brush' ? `${S}pose-${n}.png` : `for-claude/scratch/p2-a8/pose-${n}.png`, clip: { x: w / 2, y: k.y, width: w / 2, height: k.height } }); } }
      await ctx.close();
    }
    out.push('screenshots taken');
  };
  await Promise.all([same, contrast, shots].map((f) => f().catch((e) => out.push(`FAIL ${f.name}: ${e.message.slice(0, 300)}`))));
  return out.join('\n');
}
