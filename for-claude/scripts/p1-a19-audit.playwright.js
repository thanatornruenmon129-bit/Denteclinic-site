// Task P1-A19 section E: every page of the two fixture releases in the browser. Per page: widths 320 to 1920 (tablet both ways), 400 %
// zoom (1280 → 320), 200 % text, print, no JavaScript, forced colours; text off the page, clipped or on other text, text under 15px,
// targets under 44px on touch, contrast of text on flat colour, any animation, requests to other hosts, failed requests, console errors;
// the keyboard walk at 360 and 1440 (every stop has a ring, none hidden or covered, none left out); the menu and the answers by keyboard.
// Usage: serve rel-full on 8131 and rel-least on 8132, then browser_run_code_unsafe with this filename. Prints findings only, grouped.
async (page) => {
  const SITES = [['full', 'http://127.0.0.1:8131'], ['least', 'http://127.0.0.1:8132']], LANES = 6;
  const browser = page.context().browser(), found = new Map(), numbers = { pages: 0, scans: 0, stops: 0 }, jobs = [];
  const say = (what, where) => { if (!found.has(what)) found.set(what, new Set()); found.get(what).add(where); };
  // control: with for-claude/scratch/audit-sites.json (p1-a19-planted.mjs writes it), other sites are read instead
  const other = await page.request.get('http://127.0.0.1:8123/for-claude/scratch/audit-sites.json').then((r) => (r.ok() ? r.json() : null)).catch(() => null);
  for (const [site, base] of other ?? SITES) {
    // (Small parts at large text, aria-hidden ones too: layout check 9A "small-parts".)
    const xml = await (await page.request.get(`${base}/sitemap.xml`)).text();
    for (const path of [...[...xml.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]), '/404.html']) jobs.push([site, base, path]);
  }
  const scan = (touch) => {
    const de = document.documentElement, out = [], short = (e) => e.textContent.replace(/\s+/g, ' ').trim().slice(0, 26);
    if (de.scrollWidth > de.clientWidth + 1) out.push(`page scrolls sideways ${de.scrollWidth}/${de.clientWidth}`);
    const vis = (e) => e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true, contentVisibilityAuto: true }) && e.getBoundingClientRect().width > 0;
    const own = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    const leaves = [...document.querySelectorAll('body *')].filter((e) => !(e instanceof SVGElement) && own(e) && vis(e) && !e.closest('.visually-hidden, .skip-link, script, noscript'));
    const rgb = (s) => { const n = (s.match(/[\d.]+/g) || []).map(Number); return s.startsWith('color(') ? [...n.slice(0, 3).map((x) => x * 255), n[3] ?? 1] : [n[0], n[1], n[2], n[3] ?? 1]; };
    const lum = (c) => c.slice(0, 3).map((x) => x / 255).map((x) => (x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)).reduce((s, x, i) => s + x * [.2126, .7152, .0722][i], 0);
    const boxes = [];
    for (const e of leaves) {
      const cs = getComputedStyle(e), size = parseFloat(cs.fontSize), rects = [];
      for (const n of e.childNodes) if (n.nodeType === 3 && n.data.trim()) { const r = document.createRange(); r.selectNodeContents(n); rects.push(...[...r.getClientRects()].filter((x) => x.width > 2 && x.height > 2)); }
      if (!rects.length) continue;
      const decor = e.closest('[aria-hidden="true"]'), track = e.closest('.carousel__track, .service-list--row, .service-list');
      if (size < 14.95 && !decor) out.push(`text ${size}px: ${short(e)}`);
      if (!track && rects.some((r) => r.right > de.clientWidth + 1 || r.left < -1)) out.push(`text off the page: ${short(e)}`);
      for (let a = e.parentElement; a && a !== document.body && !track; a = a.parentElement) { const s = getComputedStyle(a); if (/(hidden|clip)/.test(s.overflowX + s.overflowY)) { const b = a.getBoundingClientRect(); if (rects.some((r) => r.right > b.right + 1 || r.left < b.left - 1 || r.bottom > b.bottom + 4)) out.push(`text cut: "${short(e)}" by .${String(a.className).split(' ')[0]}`); break; } }
      let bg = null;
      for (let a = e; a; a = a.parentElement) { const s = getComputedStyle(a); if (s.backgroundImage.includes('url(')) break; const c = rgb(s.backgroundColor); if (c[3] > .99) { bg = c; break; } if (c[3] > 0) break; }
      if (bg && !decor) { const a = lum(rgb(cs.color)), b = lum(bg), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), big = size >= 24 || (size >= 18.66 && cs.fontWeight >= 700); if (k < (big ? 3 : 4.5)) out.push(`contrast ${k.toFixed(2)}: ${short(e)}`); }
      if (!track && !e.closest('.site-header, .action-bar')) boxes.push([e, rects]);
    }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const [a, ra] = boxes[i], [b, rb] = boxes[j]; if (a.contains(b) || b.contains(a) || (a.closest('h1, h2') && a.closest('h1, h2') === b.closest('h1, h2'))) continue;   // lines of one heading
      if (ra.some((x) => rb.some((y) => Math.min(x.right, y.right) - Math.max(x.left, y.left) > 3 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 5))) out.push(`text on text: "${short(a)}" × "${short(b)}"`);
    }
    if (touch) for (const e of document.querySelectorAll('a[href], button, summary')) { if (!vis(e) || e.matches('.skip-link')) continue; const r = e.getBoundingClientRect(); if (r.height < 43.5 || r.width < 43.5) out.push(`target ${Math.round(r.width)}×${Math.round(r.height)}: ${e.getAttribute('aria-label') || short(e)}`); }
    for (const e of document.querySelectorAll('body *')) { const s = getComputedStyle(e); if (s.transitionDuration.split(',').some((t) => parseFloat(t) > 0) || (s.animationName !== 'none' && parseFloat(s.animationDuration) > 0)) { out.push(`moves: ${e.tagName}.${e.className}`); break; } }
    return [...new Set(out)];
  };
  const settle = (p) => p.evaluate(async () => { for (const i of document.images) i.loading = 'eager'; await document.fonts.ready; });
  const work = async () => {
    const mk = async (o) => { const c = await browser.newContext(o), p = await c.newPage(); return [c, p]; };
    const [c1, p] = await mk({ viewport: { width: 1440, height: 900 } }), [c2, t] = await mk({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
    const [c3, n] = await mk({ viewport: { width: 360, height: 740 }, javaScriptEnabled: false });
    for (let job; (job = jobs.shift());) {
      const [site, base, path] = job, at = `${site}${path}`;
      numbers.pages += 1;
      const watch = [];
      const onReq = (r) => { const u = r.url(); if (!u.startsWith(base) && !u.startsWith('data:')) watch.push(`asks another host: ${new URL(u).host}`); };
      const onRes = (r) => { if (r.status() >= 400) watch.push(`${r.status()}: ${r.url().replace(base, '')}`); };
      const onCon = (m) => { if (/error|warning/.test(m.type())) watch.push(`console: ${m.text().slice(0, 90)}`); };
      p.on('request', onReq); p.on('response', onRes); p.on('console', onCon);
      await p.goto(base + path, { waitUntil: 'load' }); await settle(p);
      const run = async (label, q = p, touch = false) => { numbers.scans += 1; for (const f of await q.evaluate(scan, touch)) say(f, `${at} ${label}`); };
      for (const [w, h] of [[768, 1024], [820, 1180], [1024, 768], [1024, 1366], [1180, 820], [1280, 800], [1440, 900], [1920, 1080]]) { await p.setViewportSize({ width: w, height: h }); await run(`${w}×${h}`); }
      await p.setViewportSize({ width: 320, height: 256 }); await run('zoom 400 %');
      await p.setViewportSize({ width: 640, height: 512 }); await run('zoom 200 %');
      const big = await p.addStyleTag({ content: 'html{font-size:200% !important}' });
      for (const w of [390, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await run(`text 200 % ${w}`); }
      await big.evaluate((e) => e.remove());
      await p.setViewportSize({ width: 1440, height: 900 });
      await p.emulateMedia({ forcedColors: 'active' }); await run('forced colours'); await p.emulateMedia({ forcedColors: 'none' });
      await p.setViewportSize({ width: 794, height: 1123 }); await p.emulateMedia({ media: 'print' }); await run('print'); await p.emulateMedia({ media: 'screen' });
      p.off('request', onReq); p.off('response', onRes); p.off('console', onCon);
      for (const f of new Set(watch)) say(f, at);
      await t.goto(base + path); await settle(t);
      for (const w of [320, 360, 390, 430]) { await t.setViewportSize({ width: w, height: 740 }); await run(String(w), t, true); }
      await n.goto(base + path);
      for (const w of [360, 1440]) { await n.setViewportSize({ width: w, height: 900 }); await run(`no JavaScript ${w}`, n);
        const lost = await n.evaluate(() => [...document.querySelectorAll('.js-only, .menu-toggle, .carousel__prev, .carousel__next')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().height > 0).map((e) => e.className));
        if (lost.length) say(`without JavaScript a button that does nothing: ${lost[0]}`, `${at} ${w}`);
        if (!(await n.evaluate(() => [...document.querySelectorAll('#site-nav a')].some((a) => a.getBoundingClientRect().height > 0)))) say('without JavaScript no menu', `${at} ${w}`); }
      // keyboard
      for (const [q, w, h] of [[t, 360, 740], [p, 1440, 900]]) {
        await q.setViewportSize({ width: w, height: h }); await q.goto(base + path);
        await q.evaluate(async () => { await document.fonts.ready; });
        const want = await q.evaluate(() => { let i = 0; for (const e of document.querySelectorAll('a[href], button, summary, [tabindex="0"]')) if (e.checkVisibility({ checkVisibilityCSS: true }) && e.getBoundingClientRect().width > 0) { e.dataset.stop = i++; } return i; });
        const got = new Set(); let last = -1, y = -1e9;
        for (let i = 0; i < want + 15; i++) {
          await q.keyboard.press('Tab');
          const f = await q.evaluate(() => {
            const e = document.activeElement; if (!e || e === document.body) return null;
            const r = e.getBoundingClientRect(), cs = getComputedStyle(e), hd = document.querySelector('.site-header').getBoundingClientRect(), bar = document.querySelector('.action-bar'), br = bar && bar.checkVisibility() ? bar.getBoundingClientRect() : null, fixed = e.closest('.site-header, .action-bar, .skip-link');
            return { stop: e.dataset.stop ?? `x${e.tagName}${e.className}`, name: (e.getAttribute('aria-label') || e.textContent || e.className).replace(/\s+/g, ' ').trim().slice(0, 26), ring: (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2), covered: !fixed && (r.top < hd.bottom - 1 || (br && r.bottom > br.top + 1 && r.height < innerHeight / 2) || r.bottom > innerHeight + 1), off: r.right < 0 || r.left > innerWidth - 4 || r.width < 1 };
          });
          if (!f || got.has(f.stop)) break;
          got.add(f.stop); numbers.stops += 1;
          if (!f.ring) say(`no focus ring: ${f.name}`, `${at} ${w}`);
          if (f.covered) say(`focus covered: ${f.name}`, `${at} ${w}`);
          if (f.off) say(`focus off the page: ${f.name}`, `${at} ${w}`);
          if (!isNaN(+f.stop)) { if (+f.stop < last) say(`focus goes back: ${f.name}`, `${at} ${w}`); last = +f.stop; }
        }
        for (let i = 0; i < want; i++) if (!got.has(String(i))) say(`never reached by Tab: ${await q.evaluate((k) => { const e = document.querySelector(`[data-stop="${k}"]`); return `${e.tagName}.${e.className} ${(e.getAttribute('aria-label') || e.textContent).trim().slice(0, 20)}`; }, i)}`, `${at} ${w}`);
        // an answer opens and closes by keyboard
        if (await q.locator('summary').count()) { await q.focus('summary'); await q.keyboard.press('Enter'); const o = await q.evaluate(() => document.querySelector('summary').parentElement.open); await q.keyboard.press('Space'); const c = await q.evaluate(() => document.querySelector('summary').parentElement.open); if (!o || c) say('an answer does not open and close by keyboard', `${at} ${w}`); }
        if (w === 360) {
          await q.focus('.menu-toggle'); await q.keyboard.press('Enter');
          const m = await q.evaluate(() => ({ open: document.querySelector('.menu-toggle').getAttribute('aria-expanded'), inNav: !!document.activeElement.closest('#site-nav'), seen: [...document.querySelectorAll('#site-nav a')].filter((a) => a.offsetWidth).every((a) => { const r = a.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.height >= 43.5; }) }));
          await q.keyboard.press('Escape');
          const c = await q.evaluate(() => [document.querySelector('.menu-toggle').getAttribute('aria-expanded'), document.activeElement === document.querySelector('.menu-toggle')].join());
          if (m.open !== 'true' || !m.inNav || !m.seen || c !== 'false,true') say(`menu by keyboard: ${JSON.stringify(m)} then ${c}`, at);
        }
      }
    }
    for (const c of [c1, c2, c3]) await c.close();
  };
  const t0 = Date.now();
  await Promise.all(Array.from({ length: LANES }, work));
  const lines = [...found].map(([k, s]) => `${s.size}x ${k}  [${[...s].slice(0, 3).join('; ')}${s.size > 3 ? '; …' : ''}]`).sort();
  return `${numbers.pages} pages, ${numbers.scans} scans, ${numbers.stops} keyboard stops, ${Math.round((Date.now() - t0) / 1000)} s, ${lines.length} different findings\n${lines.slice(0, 120).join('\n')}`;
}
