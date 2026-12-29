async (page) => {
  // P2-A3b: the toy blocks on the BUILT page opened by double-click (file://), measured in the browser. Needs node build.mjs --preview; no server.
  // The parts do not depend on each other and run side by side. The room and the children: p2-a3-moves.playwright.js.
  const URL = 'file:///C:/Users/hp/Desktop/dente%20web/dist/about/index.html', b = page.context().browser(), out = [];
  const say = (ok, text) => out.push((ok ? 'PASS ' : 'FAIL ') + text);
  const open = async (o) => {
    const c = await b.newContext(Object.assign({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' }, o)), p = await c.newPage();
    p.on('pageerror', (e) => out.push('ERROR ' + e.message)); await p.goto(URL); return { c, p };
  };
  const shown = (p) => p.evaluate(() => { document.querySelector('.about-corner').scrollIntoView({ block: 'end' }); });
  const settled = (p) => p.waitForFunction(() => [...document.querySelectorAll('[data-toys]')].filter((r) => r.offsetParent).every((r) => { const s = r.toys.state(); return s.come && !s.moving; }), null, { timeout: 20000 });
  // the middle of the front of a block, where a hand would touch it
  const front = (p, id) => p.evaluate((n) => { const r = document.querySelector(`[data-toy="${n}"]`).getBoundingClientRect(); return [r.left + r.width * (n === 'arch' ? 0.62 : 0.4), r.top + r.height * (n === 'arch' ? 0.42 : 0.6)]; }, id);
  const watch = (p, group, ms) => p.evaluate(async ([g, ms2]) => { const T = document.querySelector(`[data-toys="${g}"]`).toys, o = {}, t0 = performance.now(), modes = new Set(); let n = 0; while (performance.now() - t0 < ms2) { await new Promise((r) => requestAnimationFrame(r)); n += 1; modes.add(T.state().busy || 'none'); for (const [id, t] of Object.entries(T.by)) { const q = o[id] = o[id] || { turn: 0, way: 0 }; q.turn = Math.max(q.turn, Math.abs(t.r) * 57.3); q.way = Math.max(q.way, Math.hypot(t.x - t.x0, t.y - t.y0)); } } return { o, modes: [...modes].join(' > '), fps: Math.round(n / ms2 * 1000) }; }, [group, ms]);

  const mouse = async () => {
    const { c, p } = await open();
    await p.evaluate(() => scrollTo(0, 0));
    await shown(p);
    await settled(p); await shown(p);
    // step by step, so that a slow picture does not hide a landing
    const order = await p.evaluate(() => { const o = {}; for (const g of ['tower', 'loose', 'castle']) { const T = document.querySelector(`[data-toys="${g}"]`).toys; T.again(); o[g] = []; for (let n = 1; n < 400; n += 1) { T.step(1 / 120); for (const [id, t] of Object.entries(T.by)) if (t.mode !== 'wait' && t.gap < 0.02 && !o[g].some((x) => x[0] === id)) o[g].push([id, Math.round(n / 0.12)]); } } return o; });
    const want = { tower: 'arch,E2,T,N,E1,D', loose: 'star,half,ball', castle: 'plank,heart,tooth,bridge,towerL,mint,towerR,roof' };
    say(Object.keys(want).every((g) => order[g].map((x) => x[0]).join() === want[g]), `drop in, one after another, each on one that already lies there: ${Object.values(order).map((l) => l.map(([n, t]) => `${n} ${t}`).join(', ')).join(' | ')} ms`);
    await settled(p);
    await p.evaluate(() => { document.querySelector('.about-corner').scrollIntoView({ block: 'end' }); }); await p.waitForTimeout(300);
    let q = await front(p, 'N'); await p.mouse.move(q[0], q[1], { steps: 3 }); let w = await watch(p, 'tower', 700); const n = (id) => w.o[id].turn;
    say(n('N') > 1.5 && n('E1') > 1 && n('D') > 1 && n('T') === 0 && n('E2') === 0 && n('arch') === 0, `mouse over N: turns up to ${['arch', 'E2', 'T', 'N', 'E1', 'D'].map((i) => `${i} ${n(i).toFixed(1)}°`).join(', ')}`);
    await p.mouse.move(700, 20); await settled(p);
    for (const [group, low] of [['tower', 'arch'], ['castle', 'plank']]) {
      q = await front(p, low); if (low === 'plank') { const r = await p.evaluate(() => { const e = document.querySelector('[data-toy="plank"]').getBoundingClientRect(); return [e.left + 24, e.top + e.height * 0.62]; }); q = r; }
      await p.mouse.move(q[0], q[1]); await p.waitForTimeout(50); await p.mouse.click(...q); w = await watch(p, group, 2300); await p.screenshot({ path: `for-claude/scratch/a3b/heap-${group}.png` });
      const others = Object.entries(w.o).filter(([i]) => i !== low); await settled(p); const home = await p.evaluate((g) => Math.max(...document.querySelector(`[data-toys="${g}"]`).toys.toys.map((t) => Math.hypot(t.x - t.x0, t.y - t.y0) + Math.abs(t.r))), group);
      say(others.every(([, v]) => v.way > 0.3) && w.o[low].way < 0.2 && home < 0.001, `${low} clicked: ${w.modes}; way of each block ${others.map(([i, v]) => `${i} ${v.way.toFixed(1)}`).join(', ')}; afterwards everything is back in its place (${home.toFixed(4)}); ${w.fps} pictures a second`);
    }
    q = await front(p, 'ball'); await p.mouse.click(...q); w = await watch(p, 'loose', 600); say(w.o.ball.way > 0.3, `ball clicked: hops ${w.o.ball.way.toFixed(2)}`);
    await settled(p); const quiet = await p.evaluate(async () => { let n2 = 0; const m = new MutationObserver((l) => { n2 += l.length; }); document.querySelectorAll('.toys').forEach((e) => m.observe(e, { attributes: true, subtree: true })); await new Promise((r) => setTimeout(r, 800)); return n2; }); say(quiet === 0, `at rest nothing is drawn (${quiet} changes in 0.8 s)`);
    // away in the middle of a fall, and back
    q = await front(p, 'arch'); await p.mouse.click(...q); await p.waitForTimeout(900); await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(400); const away = await p.evaluate(() => { const T = document.querySelector('[data-toys="tower"]').toys; return [T.state().moving, T.toys.every((t) => t.mode === 'up' && !t.el.style.transform && !t.el.style.visibility)]; }); say(!away[0] && away[1], 'scrolled away while the tower falls: it stops and stands again');
    await c.close();
  };
  const phone = async () => {
    const { c, p } = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), cdp = await c.newCDPSession(p);
    await p.evaluate(() => { document.querySelectorAll('.about-corner img').forEach((i) => { i.loading = 'eager'; }); }); await p.waitForTimeout(600);
    const mid = () => p.evaluate(() => scrollBy({ top: document.querySelector('.about-corner').getBoundingClientRect().bottom - 640, behavior: 'instant' })); await mid(); await p.waitForSelector('.kids.is-live'); await mid(); await p.waitForTimeout(500); await settled(p); await p.screenshot({ path: 'for-claude/scratch/a3b/phone.png' });
    let q = await front(p, 'E2'); await p.touchscreen.tap(...q); let w = await watch(p, 'tower', 600); say(w.o.D.turn > 1.5 && w.o.arch.turn === 0, `phone, tap on the lowest E: it turns ${w.o.E2.turn.toFixed(1)}°, D on top ${w.o.D.turn.toFixed(1)}°, the arch ${w.o.arch.turn.toFixed(1)}°`);
    await settled(p); await p.waitForTimeout(300); q = await front(p, 'arch'); await p.touchscreen.tap(...q); w = await watch(p, 'tower', 1900); await p.screenshot({ path: 'for-claude/scratch/a3b/phone-heap.png' }); say(w.modes.includes('fall') && w.o.D.way > 2, `phone, tap on the arch: ${w.modes}, D falls ${w.o.D.way.toFixed(1)}`); await settled(p);
    q = await front(p, 'N'); const s0 = await p.evaluate(() => scrollY), t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await t('touchStart', ...q); for (let i = 1; i <= 8; i += 1) { await t('touchMove', q[0], q[1] + i * 25); await p.waitForTimeout(16); } await t('touchEnd'); await p.waitForTimeout(300); const s1 = await p.evaluate(() => scrollY);
    say(Math.abs(s1 - s0) > 100, `phone, finger moved down on a block: the page scrolls ${Math.round(s0 - s1)}px`);
    await c.close();
  };
  // the castle: plank, heart and tooth topple it, the blocks above only wobble; a mouse that only passes over never topples it
  const castle = async (w, h, touch) => {
    const { c, p } = await open(Object.assign({ viewport: { width: w, height: h } }, touch ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {})), LOW = ['plank', 'heart', 'tooth'], how = touch ? 'tap' : 'click';
    const mid = () => p.evaluate(() => scrollBy({ top: document.querySelector('[data-toy="bridge"]').getBoundingClientRect().top - innerHeight / 2, behavior: 'instant' }));
    await p.evaluate(() => { document.querySelectorAll('.about-corner img').forEach((i) => { i.loading = 'eager'; }); }); await mid(); await p.waitForSelector('.kids.is-live', { timeout: 30000 }); await mid(); await settled(p); await mid(); await p.waitForTimeout(300);
    const AT = { 'middle of the plank': ['plank', 0.5, 0.5], plank: ['plank', 0.08, 0.7], heart: ['heart', 0.4, 0.6], tooth: ['tooth', 0.4, 0.6], bridge: ['bridge', 0.12, 0.6], towerL: ['towerL', 0.4, 0.5], mint: ['mint', 0.4, 0.6], towerR: ['towerR', 0.4, 0.5], roof: ['roof', 0.7, 0.6] };   // the roof on its right: at 820 the room covers its left
    for (const [name, [id, fx, fy]] of Object.entries(AT)) {
      const [x, y, hit] = await p.evaluate(([i, a, d]) => { const r = document.querySelector(`[data-toy="${i}"]`).getBoundingClientRect(), X = r.left + r.width * a, Y = r.top + r.height * d, e = document.elementFromPoint(X, Y), t = e && e.closest('[data-toy]'); return [X, Y, t ? t.dataset.toy : String(e && e.className)]; }, [id, fx, fy]);
      const falls = LOW.includes(id), right = name.startsWith('middle') ? LOW.includes(hit) : hit === id; let over = '', calm = true;
      if (!touch) { await p.mouse.move(x, y); const v = await watch(p, 'castle', 800); calm = v.modes === 'none' && v.o[hit] && v.o[hit].turn > 0.5; over = `mouse over it: ${v.modes}, turns ${v.o[hit] ? v.o[hit].turn.toFixed(1) : '-'}°; `; }
      if (touch) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y);
      const v = await watch(p, 'castle', 1100), fell = v.modes.includes('fall') && v.o.roof.way > 0.3, wob = v.modes === 'none' && v.o[hit] && v.o[hit].turn > 0.5;
      if (!touch) await p.mouse.move(5, 5);
      await settled(p); const home = await p.evaluate(() => Math.max(...document.querySelector('[data-toys="castle"]').toys.toys.map((t) => Math.hypot(t.x - t.x0, t.y - t.y0) + Math.abs(t.r))));
      say(right && calm && (falls ? fell : wob) && home < 0.001, `${w}, ${name} (hits ${hit}): ${over}${how}: ${v.modes}, ${falls ? 'must topple' : 'must only wobble'}; back in place ${home.toFixed(4)}`);
    }
    await c.close();
  };
  // every place a block passes, against the words, the button and the area of the room; the blocks are moved step by step, so none is missed
  const clear = async (w, h) => {
    const { c, p } = await open({ viewport: { width: w, height: h } });
    await p.evaluate(() => document.querySelectorAll('.about-corner img').forEach((i) => { i.loading = 'eager'; })); await shown(p); await p.waitForSelector('.kids.is-live', { timeout: 30000 }); await shown(p); await settled(p);
    const r = await p.evaluate(async () => {
      const R = (e) => e.getBoundingClientRect(), lines = (e) => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()]; };
      const words = [...document.querySelectorAll('.about-corner h2, .about-kids__text p')].flatMap(lines), go = [R(document.querySelector('.kids__go'))], bad = {}, view = document.querySelector('.kids__view'), v = R(view);
      const hit = (t, k, o, boxes) => { const cx = o.x + t.x * k, cy = o.y - t.y * k, a = t.w / 2 - 0.09, b2 = t.h / 2 - 0.09, cs = Math.cos(t.r), sn = Math.sin(t.r); return boxes.some((q) => { for (let i = 0; i <= 12; i += 1) for (let j = 0; j <= 4; j += 1) { const X = (q.left + q.width * i / 12 - cx) / k, Y = (cy - (q.top + q.height * j / 4)) / k; if (Math.abs(X * cs + Y * sn) < a && Math.abs(-X * sn + Y * cs) < b2) return true; } return false; }); };
      let seen = 0;
      for (const root of [...document.querySelectorAll('[data-toys]')].filter((e) => getComputedStyle(e).display !== 'none')) {
        const T = root.toys, k = T.toys[0].cut.offsetWidth / T.toys[0].w, o = { x: R(root).left, y: R(root).bottom }, run = (name, start, secs) => { start(); for (let n = 0; n < secs * 60 || (T.state().busy && n < 1200); n += 1) { T.step(1 / 120); T.step(1 / 120); for (const t of T.toys) { if (t.mode === 'wait' || t.seen < 0.05) continue; seen += 1; if (hit(t, k, o, words)) bad[`${name} ${t.el.dataset.toy}: words, ${t.lift.toFixed(1)} up`] = 1; if (hit(t, k, o, go)) bad[`${name} ${t.el.dataset.toy}: button, ${t.lift.toFixed(1)} up`] = 1; } } };
        const press = (t) => () => { const q = R(t.el); t.el.dispatchEvent(new MouseEvent('click', { clientX: q.left + 3, clientY: q.top + 3 })); };
        run('drop', T.again, 3); for (const t of T.toys.slice(1)) run('wobble', press(t), 1.6); if (root.dataset.toys !== 'loose') run('topple', press(T.toys[0]), 8); T.toys.forEach(T.draw);
      }
      const over = []; for (let i = 1; i < 24; i += 1) for (let j = 1; j < 20; j += 1) { const x = v.left + v.width * i / 24, y = v.top + v.height * j / 20; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue; const e = document.elementFromPoint(x, y); if (e && e.closest('.toys')) over.push(e.className); }
      return { bad, seen, over: over.length, wide: document.documentElement.scrollWidth <= innerWidth, focus: document.querySelectorAll('.toys a, .toys button, .toys [tabindex]').length, hidden: [...document.querySelectorAll('.toys')].every((e) => e.getAttribute('aria-hidden') === 'true') };
    });
    say(!Object.keys(r.bad).length && r.over === 0 && r.wide && !r.focus && r.hidden, `${w}: ${r.seen} places of moving blocks, on the words or the button: ${Object.entries(r.bad).map((x) => x.join(' ')).join('; ') || 'none'}; blocks over the area of the room: ${r.over}; no sideways scroll ${r.wide}; not in the tab order, not read out ${!r.focus && r.hidden}`);
    // the title: no white over a letter
    await p.addStyleTag({ content: '.toys, .site-header, .kids, [class*="mobile"] { visibility: hidden !important }' });
    const title = p.locator('.kids-title__big'), one = await title.screenshot(); await p.addStyleTag({ content: '.kids-title__big { -webkit-text-stroke-width: 0 !important; filter: none !important }' }); const two = await title.screenshot();
    const t = await p.evaluate(async ([x, y]) => { const read = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const g = k.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, k.width, k.height).data; }, a = await read(x), d = await read(y); let all = 0, lost = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 200 && d[i + 2] < 40) { all += 1; if (a[i] > 215 && a[i + 2] > 80) lost += 1; } const s = [...document.querySelectorAll('.kids-title__big > span, .kids-title__lead')].map((e) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect().left; }); return { all, lost, left: Math.max(...s) - Math.min(...s) }; }, [one.toString('base64'), two.toString('base64')]);
    say(t.all > 500 && t.lost === 0 && t.left < 0.6, `${w}: title: ${t.lost} of ${t.all} points of the letters under a white edge; left edges ${t.left.toFixed(2)}px apart`);
    await c.close();
  };
  const still = async (o, name) => {                     // evaluate works without JavaScript on the page too: it runs apart from it
    const { c, p } = await open(o); await p.locator('[data-toy="arch"]').scrollIntoViewIfNeeded(); await p.waitForTimeout(800); const q = await p.locator('[data-toy="arch"]').boundingBox(); await p.mouse.click(q.x + q.width * 0.7, q.y + 30); await p.waitForTimeout(400);
    const box = await p.locator('[data-toy="D"]').evaluate((e) => [getComputedStyle(e).visibility, getComputedStyle(e).transform, e.querySelector('img').naturalWidth > 0]); say(box.join() === 'visible,none,true', `${name}: the blocks stand (${box.join(', ')})`); await c.close();
  };
  await mouse();                                         // alone: its times are real ones
  await castle(1440, 900, false);
  await Promise.all([castle(390, 844, true), castle(820, 1180, true)]);
  await Promise.all([phone(), clear(1920, 1080), clear(1440, 900), clear(1280, 800)]);
  await Promise.all([clear(1024, 768), clear(820, 1180), clear(390, 844), clear(320, 640), still({ reducedMotion: 'reduce' }, 'reduced motion'), still({ javaScriptEnabled: false }, 'without JavaScript')]);
  return out.join('\n');
}
