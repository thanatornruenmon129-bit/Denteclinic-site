// P2-A5: the home page scrolls like any other page (Pao, 2026-12-29: no section stays in place or is covered). Needs `node build.mjs --preview`
// and `node for-claude/scripts/serve.mjs 8123`. Whole page down and up at every size: every section keeps its place, no gap, no jump, no layout
// shift. The water moves, covers the lower edge of the hero, touches no text and has the colour of what follows. Links to sections, Tab,
// reduced motion, no JavaScript, print. Prints PASS or FAIL for each; about a minute.
async (page) => {
  const browser = page.context().browser(), HOST = 'http://127.0.0.1:8123/', out = [];
  const ok = (name, good, more) => out.push((good ? 'PASS ' : 'FAIL ') + name + (more ? '  ' + more : ''));
  const phone = { isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
  const SIZES = [['390', 390, 844, phone], ['820', 820, 1180, { isMobile: true, hasTouch: true }], ['844', 844, 390, phone], ['1024', 1024, 768], ['1366', 1366, 680], ['1440', 1440, 860], ['1920', 1920, 1000], ['en 390', 390, 844, phone, 'en/'], ['en 1440', 1440, 860, {}, 'en/']];
  const open = async (w, h, more, path, hash) => {
    const c = await browser.newContext({ viewport: { width: w, height: h }, ...more }), p = await c.newPage();
    p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message));
    await p.addInitScript(() => { window.__shift = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__shift += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    await p.goto(HOST + (path || '') + 'index.html' + (hash || '')); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
    return [c, p];
  };
  // where a section starts under the header, and whether its heading can really be seen
  const seen = (p, id) => p.evaluate((id) => {
    const s = document.getElementById(id), t = s.querySelector('h2'), r = t.getBoundingClientRect(), h = document.querySelector('.site-header').getBoundingClientRect().bottom, e = document.elementFromPoint(r.left + 20, r.top + r.height / 2);
    return { top: Math.round(s.getBoundingClientRect().top - h), gap: Math.round(r.top - h), hit: !!e && (t.contains(e) || e.contains(t)) };
  }, id);
  // on phones the photo of the clinic stands above the heading of #why
  const right = (s, id, w) => s.top > -3 && s.top < 40 && (s.hit || (id === 'why' && w < 1024));

  const water = (p) => p.evaluate(async () => {
    scrollTo({ top: document.querySelector('.hero').getBoundingClientRect().bottom - innerHeight * 0.6, behavior: 'instant' }); await new Promise((d) => setTimeout(d, 500));      // on a phone it lies below the first screen
    const tide = document.querySelector('.tide'), c = tide.querySelector('canvas'), hero = document.querySelector('.hero').getBoundingClientRect(), b = c.getBoundingClientRect(), pen = c.getContext('2d');
    const next = [...document.querySelectorAll('main > *')].filter((e) => !e.matches('.tide, link, .hero'))[0], r = c.height / b.height;
    const copy = () => pen.getImageData(0, 0, c.width, c.height).data, one = copy(); await new Promise((d) => setTimeout(d, 1500)); const two = copy();
    let moved = 0, holes = 0, top = c.height; for (let i = 3; i < one.length; i += 4) { if (Math.abs(one[i] - two[i]) > 8 || Math.abs(one[i - 1] - two[i - 1]) > 8) moved++; if (two[i] > 8) top = Math.min(top, Math.floor(i / 4 / c.width)); }
    const row = Math.round((hero.bottom - b.top) * r) - 1; for (let x = 0; x < c.width; x++) if (two[(row * c.width + x) * 4 + 3] < 250) holes++;
    const at = (row * c.width + 40) * 4, front = 'rgb(' + two[at] + ', ' + two[at + 1] + ', ' + two[at + 2] + ')', highest = b.top + top / r;
    const texts = [...document.querySelectorAll('.hero h1, .hero p, .hero li, .hero a')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().bottom > highest).map((e) => e.textContent.trim().slice(0, 20));
    const bg = (e) => { const v = getComputedStyle(e).backgroundColor; return v === 'rgba(0, 0, 0, 0)' ? bg(e.parentElement) : v; };
    return { moved, holes, front, next: bg(next), texts, on: c.classList.contains('is-on') };
  });

  await Promise.all(SIZES.map(async ([n, w, h, more, path]) => {
    const [c, p] = await open(w, h, more, path);
    const a = await water(p);
    ok(n + ' water moves, covers the edge of the hero, touches no text, runs into the next section', a.on && a.moved > 200 && !a.holes && a.front === a.next && !a.texts.length, a.on && a.moved > 200 && !a.holes && a.front === a.next && !a.texts.length ? '' : JSON.stringify(a));
    const v = await p.evaluate(async () => {
      const bands = [...document.querySelectorAll('main > *:not(.tide, link), .site-footer')], place = () => bands.map((e) => Math.round((e.getBoundingClientRect().top + scrollY) * 2) / 2).concat(document.documentElement.scrollHeight).join(' ');
      const end = document.documentElement.scrollHeight - innerHeight, first = place(), bad = [];
      const go = async (y) => { scrollTo({ top: y, behavior: 'instant' }); await new Promise((d) => setTimeout(d, 30)); if (Math.abs(scrollY - y) > 1) bad.push('stuck at ' + y); const now = place().split(' '); if (first.split(' ').some((v, i) => Math.abs(v - now[i]) >= 1) /* half a pixel is rounding */) bad.push('places at ' + Math.round(y) + ': ' + place() + ' | ' + first); };
      for (let y = 0; y < end; y += 110) await go(y);
      for (let y = end; y > 0; y -= 160) await go(Math.floor(y));
      const boxes = bands.map((e) => e.getBoundingClientRect()), gaps = boxes.slice(1).map((b, i) => b.top - boxes[i].bottom).filter((g) => Math.abs(g) > 0.6);
      const held = [...document.querySelectorAll('main, main *')].filter((e) => /sticky|fixed/.test(getComputedStyle(e).position)).map((e) => e.className);
      return { bad: bad.slice(0, 3), gaps, held, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, shift: +window.__shift.toFixed(4) };
    });
    ok(n + ' whole page down and up: every section keeps its place, no gap, nothing held', !v.bad.length && !v.gaps.length && !v.held.length && v.wide <= 0, v.bad.length || v.gaps.length || v.held.length || v.wide > 0 ? JSON.stringify(v) : '');
    ok(n + ' no layout shift', v.shift < 0.005, String(v.shift));
    const wrong = [];
    for (const from of [0, 0.4, 1]) for (const id of ['why', 'first-visit', 'services']) {
      await p.evaluate(([k, id]) => { history.replaceState(null, '', location.pathname); scrollTo({ top: k * document.documentElement.scrollHeight, behavior: 'instant' }); const a = document.createElement('a'); a.href = '#' + id; document.body.append(a); a.click(); a.remove(); }, [from, id]);
      await p.waitForTimeout(900); const s = await seen(p, id); if (!right(s, id, w)) wrong.push(id + ' from ' + from + ' ' + JSON.stringify(s));
    }
    ok(n + ' links to #why, #first-visit, #services', !wrong.length, wrong.join(' ; '));
    await p.evaluate(() => { document.activeElement.blur(); getSelection().removeAllRanges(); history.replaceState(null, '', location.pathname); scrollTo({ top: 0, behavior: 'instant' }); }); await p.mouse.click(2, h / 2);
    const lost = [];
    for (let i = 0; i < 45; i++) {
      await p.keyboard.press('Tab'); await p.waitForTimeout(90);
      const s = await p.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return ''; const r = e.getBoundingClientRect(); return [[.5, .5], [.2, .5], [.8, .5], [.5, .2]].some(([a, b]) => { const t = document.elementFromPoint(r.left + r.width * a, r.top + r.height * b); return t && (e.contains(t) || t.contains(e)); }) ? '' : (e.className || e.tagName) + ' ' + Math.round(r.top); });
      if (s) lost.push(s);
    }
    ok(n + ' every Tab stop is visible', !lost.length, lost.slice(0, 4).join(' ; '));
    ok(n + ' no script error', !p.errors.length, p.errors.join(' | '));
    await c.close();
    const direct = [];
    await Promise.all(['why', 'first-visit', 'services'].map(async (id) => { const [c2, p2] = await open(w, h, more, path, '#' + id); await p2.waitForTimeout(500); const s = await seen(p2, id); if (!right(s, id, w)) direct.push(id + JSON.stringify(s)); await c2.close(); }));
    ok(n + ' opened at a section', !direct.length, direct.join(' ; '));
  }));

  // finished without movement and without the script
  for (const [n, more] of [['reduced motion', { reducedMotion: 'reduce' }], ['no JavaScript', { javaScriptEnabled: false }]]) for (const w of [390, 1440]) {
    const c = await browser.newContext({ viewport: { width: w, height: 844 }, ...more }), p = await c.newPage(); await p.goto(HOST + 'index.html'); await p.waitForTimeout(500);
    const parts = ['.sso-card__title', '.tide__still', '.fact--hours .slip >> nth=0', '.fact--dentists .btn', '.why__quote', '#first-visit h2', '#services h2', '#faq h2'], hidden = [];
    for (const s of parts) if (!(await p.locator(s).first().isVisible())) hidden.push(s);
    ok(n + ' ' + w + ': everything is there', !hidden.length, hidden.join(' ')); await c.close();
  }
  { const [c, p] = await open(1000, 800); await p.emulateMedia({ media: 'print' }); ok('print: the facts are there, the water is not', await p.locator('.why__quote').isVisible() && !(await p.locator('.tide').isVisible())); await c.close(); }
  out.sort(); return out.filter((l) => l.startsWith('FAIL')).length + ' FAIL of ' + out.length + '\n' + out.filter((l) => l.startsWith('FAIL') || /shift/.test(l)).join('\n');
}
