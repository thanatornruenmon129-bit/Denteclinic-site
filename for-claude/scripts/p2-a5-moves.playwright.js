// P2-A5: the home page keeps its places. Needs `node build.mjs --preview` and `node for-claude/scripts/serve.mjs 8123`.
// Links to the sections (clicked and opened directly), keyboard there and back, find in page, a turned phone in the middle of the tear,
// the wheel down and up, the booking button on top, reduced motion, no WebGL, no JavaScript, print. Prints PASS or FAIL for each.
async (page) => {
  const browser = page.context().browser(), URL = 'http://127.0.0.1:8123/index.html', out = [];
  const ok = (name, good, more) => out.push((good ? 'PASS ' : 'FAIL ') + name + (good && !more ? '' : '  ' + (more || '')));
  const SIZES = [['en 1440', { viewport: { width: 1440, height: 860 }, path: 'en/' }], ['en 390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, path: 'en/' }], ['820', { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true }], ['1440', { viewport: { width: 1440, height: 860 } }], ['1366', { viewport: { width: 1366, height: 680 } }], ['390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }], ['844', { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]];
  const open = async (all, hash) => { const { path = '', ...o } = all, c = await browser.newContext(o), p = await c.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); await p.goto(URL.replace('index', path + 'index') + (hash || '')); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500); return [c, p]; };
  const way = (p) => p.evaluate(() => { const r = document.querySelector('.rip'), w = r.querySelector('.inside'), h = document.querySelector('.site-header').offsetHeight, b = document.querySelector('.action-bar').offsetHeight, E = innerHeight - h - b + r.querySelector('.paper-seam').clientHeight * 0.66; return { zero: r.getBoundingClientRect().top + scrollY - (h + E - w.offsetHeight), E }; });
  const go = async (p, y, ms) => { await p.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(ms || 500); };
  // where a section starts under the header, and whether its heading can really be seen (nothing lies over it)
  const seen = (p, id) => p.evaluate((id) => {
    const s = document.getElementById(id), t = s.querySelector('h2'), r = t.getBoundingClientRect(), h = document.querySelector('.site-header').getBoundingClientRect().bottom;
    const e = document.elementFromPoint(r.left + 20, r.top + r.height / 2);
    return { gap: Math.round(r.top - h), top: Math.round(s.getBoundingClientRect().top - h), hit: !!e && (t.contains(e) || e.contains(t)) && getComputedStyle(s).visibility === 'visible' && !s.style.clipPath };
  }, id);
  // on phones the photo of the clinic stands above the heading of #why: there the section itself has to begin under the header
  const right = (s, id, o) => (id === 'why' && o.isMobile ? s.top >= 0 && s.top < 40 : s.hit && s.gap >= 0 && s.gap < 260);
  await Promise.all(SIZES.map(async ([n, o]) => {
    const [c, p] = await open(o), g = await way(p);
    // the same places with and without the paper
    const places = () => p.evaluate(() => ['services', 'reviews', 'faq'].map((i) => { const e = document.getElementById(i); return e ? Math.round(e.getBoundingClientRect().top + scrollY) : 0; }).concat(document.documentElement.scrollHeight).join(' '));
    await p.evaluate(() => window.dispatchEvent(new Event('blur'))); await p.waitForTimeout(60);   // the paper lets go: the places of the plain page
    const flat = await places(); await p.evaluate(() => window.dispatchEvent(new Event('wheel')));
    await go(p, g.zero + g.E + 2); const torn = await places();
    ok(n + ' same places when the paper is gone', flat.split(' ').every((v, i) => Math.abs(v - torn.split(' ')[i]) < 2), flat + ' | ' + torn);
    // links from the middle of the tear, from the top and from the end
    for (const from of [0, g.zero + g.E / 2, g.zero + g.E * 3]) for (const id of ['why', 'first-visit', 'services']) {
      await p.mouse.move(5, 5); await go(p, from, 200);
      await p.evaluate((id) => { const a = document.createElement('a'); a.href = '#' + id; document.body.append(a); a.click(); a.remove(); }, id);
      await p.waitForTimeout(1300);
      const s = await seen(p, id); if (!right(s, id, o)) ok(n + ' link #' + id + ' from ' + Math.round(from), false, JSON.stringify(s));
      await p.evaluate(() => history.replaceState(null, '', location.pathname));
    }
    ok(n + ' links tried', true);
    // the keyboard: into the paper in the middle of the tear, back up from the section below
    await p.evaluate(() => window.dispatchEvent(new Event('wheel'))); await go(p, g.zero - 60, 200); await go(p, g.zero + g.E * 0.5);
    ok(n + ' torn in the middle', await p.evaluate(() => document.querySelector('.rip').classList.contains('is-live') && document.querySelector('.inside').style.clipPath.length > 20));
    await p.evaluate(() => document.querySelector('.inside .btn-run').focus()); await p.waitForTimeout(500);
    const f = await p.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { hit: e.contains(t), clip: document.querySelector('.inside').style.clipPath, y: Math.round(r.top) }; });
    ok(n + ' focus in the paper brings it back whole', f.hit && !f.clip, JSON.stringify(f));
    await p.evaluate(() => window.dispatchEvent(new Event('wheel'))); await go(p, g.zero - 60, 200); await go(p, g.zero + g.E + 30);
    ok(n + ' rolled away: hidden', await p.waitForFunction(() => getComputedStyle(document.querySelector('.inside')).visibility === 'hidden', null, { timeout: 4000 }).then(() => true, () => false));
    await p.evaluate(() => document.querySelector('#services a').focus({ preventScroll: true })); await p.keyboard.press('Shift+Tab'); await p.waitForTimeout(600);
    const k = await p.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { in: !!e.closest('.inside'), hit: e.contains(t), text: e.textContent.trim().slice(0, 30) }; });
    ok(n + ' Shift+Tab goes back into the paper, visible', k.in && k.hit, JSON.stringify(k));
    // Tab through the whole page: every stop is visible and not covered
    await go(p, 0, 200); await p.evaluate(() => { document.activeElement.blur(); }); const bad = [];
    for (let i = 0; i < 70; i++) { await p.keyboard.press('Tab'); await p.waitForTimeout(60); const s = await p.evaluate(async () => { const e = document.activeElement; if (!e || e === document.body) return 'end'; await new Promise((d) => setTimeout(d, 60)); const r = e.getBoundingClientRect(); const pts = [[.5, .5], [.2, .5], [.8, .5], [.5, .2]]; const hit = pts.some(([a, b]) => { const t = document.elementFromPoint(r.left + r.width * a, r.top + r.height * b); return t && (e.contains(t) || t.contains(e)); }); return hit ? '' : (e.id || e.className || e.tagName) + ' ' + Math.round(r.top); }); if (s === 'end') break; if (s) bad.push(s); }
    ok(n + ' every Tab stop is visible', !bad.length, bad.slice(0, 5).join(' ; '));
    // find in page: Ctrl+F lets go, then the browser scrolls to the text
    await p.evaluate(() => window.dispatchEvent(new Event('wheel'))); await go(p, g.zero + g.E + 30); await p.keyboard.press('Control+f'); await p.waitForTimeout(100);
    const found = await p.evaluate(() => { getSelection().removeAllRanges(); const x = window.find(document.documentElement.lang === 'en' ? 'to be brave' : '17.00'); const r = getSelection().rangeCount && getSelection().getRangeAt(0).getBoundingClientRect(); return x + ' ' + document.querySelector('.rip').className + ' ' + (r ? Math.round(r.top) : ''); });
    ok(n + ' find in page', /^true rip /.test(found) && !/is-live/.test(found), found); await p.keyboard.press('Escape');
    // the wheel all the way down and up: always moves, lands where it should
    await p.evaluate(() => { document.activeElement.blur(); window.dispatchEvent(new Event('wheel')); }); await go(p, Math.max(0, g.zero - 200), 300);
    const step = async (dy, count) => { let last = await p.evaluate(() => scrollY), stuck = 0; for (let i = 0; i < count; i++) { await p.evaluate((dy) => scrollBy({ top: dy, behavior: 'instant' }), dy); await p.waitForTimeout(20); const y = await p.evaluate(() => scrollY); if (Math.abs(y - last - dy) > 2) stuck++; last = y; } return stuck; };
    const down = await step(60, 25), up = await step(-60, 25); ok(n + ' scrolling never sticks or jumps', !down && !up, down + ' ' + up);
    // the booking button is always on top
    await go(p, g.zero - 60, 200); await go(p, g.zero + g.E * 0.6); ok(n + ' booking button on top', await p.evaluate(() => [...document.querySelectorAll('.site-header a, .action-bar a')].filter((a) => a.getClientRects().length && getComputedStyle(a).visibility === 'visible').every((a) => { const r = a.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return a.contains(t); })));
    if (o.isMobile) { // turned in the middle of the tear
      const v = o.viewport; await p.setViewportSize({ width: v.height, height: v.width }); await p.waitForTimeout(700);
      const t = await p.evaluate(() => { const c = document.querySelector('.rip__fx'); return { w: document.documentElement.scrollWidth - innerWidth, c: Math.round(c.width / Math.min(2, devicePixelRatio)) - document.documentElement.clientWidth }; }); await p.screenshot({ path: 'for-claude/scratch/p2a5/turn-' + n + '.jpg', type: 'jpeg' });
      await p.setViewportSize(v); await p.waitForTimeout(500); ok(n + ' turned in the middle and back', t.w <= 0 && Math.abs(t.c) < 300, JSON.stringify(t));
    }
    ok(n + ' no script error', !p.errors.length, p.errors.join(' | ')); await c.close();
    for (const id of ['why', 'first-visit', 'services', 'faq']) { if (o.path && id === 'faq') continue; const [c2, p2] = await open(o, '#' + id); await p2.waitForTimeout(700); const s = await seen(p2, id); if (!right(s, id, o)) ok(n + ' opened at #' + id, false, JSON.stringify(s)); await c2.close(); }
    ok(n + ' direct links tried', true);
  }));
  for (const [n, o, init] of [['reduced motion', { reducedMotion: 'reduce' }], ['no JavaScript', { javaScriptEnabled: false }], ['no WebGL', {}, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; }]]) {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, ...o }), p = await c.newPage(); if (init) await p.addInitScript(init); await p.goto(URL); await p.waitForTimeout(600);
    if (o.javaScriptEnabled === false) { const r = await p.locator('.inside .slip').first().isVisible(), s = await p.locator('#services h2').isVisible(); await p.screenshot({ path: 'for-claude/scratch/p2a5/nojs.jpg', type: 'jpeg', quality: 70, fullPage: true }); ok(n, r && s); }
    else { const s = await p.evaluate(async () => { const y = document.querySelector('.rip').getBoundingClientRect().top + scrollY; let live = false; for (let i = 0; i < 12; i++) { scrollTo({ top: y + i * 200, behavior: 'instant' }); await new Promise((d) => setTimeout(d, 60)); live = live || document.querySelector('.rip').classList.contains('is-live'); } await new Promise((d) => setTimeout(d, 3400)); return { live, wait: document.querySelectorAll('.is-waiting').length, clip: document.querySelector('.inside').style.clipPath }; }); ok(n + ': no tearing, nothing hidden', !s.live && !s.wait && !s.clip, JSON.stringify(s)); }
    await c.close();
  }
  { const [c, p] = await open({ viewport: { width: 1000, height: 800 } }); await p.emulateMedia({ media: 'print' }); await p.waitForTimeout(200); ok('print shows everything', await p.evaluate(() => [...document.querySelectorAll('.is-waiting')].every((e) => getComputedStyle(e).opacity === '1'))); await c.close(); }
  // the browser's own count of jumps (layout shift, part of what search engines measure): the whole page down and up, nothing may count
  await Promise.all(SIZES.filter(([n]) => n !== '1366').map(async ([n, { path = '', ...o }]) => {
    const c = await browser.newContext(o), p = await c.newPage();
    await p.addInitScript(() => { window.__shift = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__shift += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    await p.goto(URL.replace('index', path + 'index')); await p.waitForTimeout(500);
    const v = await p.evaluate(async () => {
      const go = async (y) => { scrollTo({ top: y, behavior: 'instant' }); await new Promise((d) => setTimeout(d, 40)); }, end = document.documentElement.scrollHeight - innerHeight;
      for (let y = 0; y < end; y += 80) await go(y);
      for (let y = end; y > 0; y -= 130) await go(y);
      return [document.querySelectorAll('.rip').length, window.__shift];
    });
    ok(n + ' no layout shift, down and up', v[0] === 1 && v[1] < 0.005, v[1].toFixed(4)); await c.close();
  }));
  out.sort((a, b) => a.localeCompare(b)); return out.filter((l) => l.startsWith('FAIL')).length + ' FAIL of ' + out.length + '\n' + out.join('\n');
}
