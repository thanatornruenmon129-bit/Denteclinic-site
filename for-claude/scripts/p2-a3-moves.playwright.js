async (page) => {
  // P2-A3: what really moves on the BUILT page opened by double-click (file://): measured in the browser, not read from the code. Pictures into
  // for-claude/scratch/p2a3/move-*.png. Needs node build.mjs --preview; no server.
  const URL = 'file:///C:/Users/hp/Desktop/dente%20web/dist/about/index.html', b = page.context().browser(), out = [], dir = 'for-claude/scratch/p2a3/move-';
  const say = (ok, text) => out.push((ok ? 'PASS ' : 'FAIL ') + text);
  const open = async (o) => {
    const c = await b.newContext(Object.assign({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'no-preference' }, o)), p = await c.newPage(), asked = [];
    p.on('pageerror', (e) => out.push('ERROR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/font|ERR_FAILED/.test(m.text())) out.push('console ' + m.text().slice(0, 200)); }); p.on('request', (r) => asked.push(r.url()));
    await p.goto(URL);
    return { c, p, asked };
  };
  const show = async (p) => { await p.evaluate(() => document.querySelector('.kids__view').scrollIntoView({ block: 'center' })); await p.waitForSelector('.kids.is-live', { timeout: 30000 }); await p.waitForTimeout(700); };
  const at = (p, name) => p.evaluate((n) => { const k = document.querySelector('[data-kids]').kids, c = k.play.by[n]; return [c.x, c.y, c.z, c.mode]; }, name);
  // a place in the room → where it is on the screen
  const spot = (p, x, y, z) => p.evaluate(([x, y, z]) => { const k = document.querySelector('[data-kids]').kids, v = new THREE.Vector3(x, y, z).project(k.camera), r = document.querySelector('.kids__view').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }, [x, y, z]);
  const other = async (p, one, two) => p.evaluate(async ([a, b]) => { const read = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; }; const [x, y] = [await read(a), await read(b)]; let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 40) n += 1; return n / (x.length / 4) * 100; }, [one.toString('base64'), two.toString('base64')]);

  // ---------- mouse and keyboard, 1440 ----------
  const mouse = async () => {
    const { c, p, asked } = await open();
    await p.waitForTimeout(1500);
    const early = asked.filter((u) => /three|toon|kids-(model|room|play)/.test(u)).length, box = await p.evaluate(() => Math.round(document.querySelector('.kids__view').getBoundingClientRect().top - innerHeight));
    out.push(`INFO on opening: ${early} heavy files asked for; the picture is ${box}px below the screen (loads from 200px on)`);
    await show(p);
    const view = p.locator('.kids__canvas'), one = await view.screenshot(), far = {};
    const path = await p.evaluate(async () => { const k = document.querySelector('[data-kids]').kids, o = {}, last = {}, f0 = k.frames(), t0 = performance.now(); const modes = {}; while (performance.now() - t0 < 6000) { await new Promise((r) => requestAnimationFrame(r)); for (const c of k.play.kids) { const h = new THREE.Vector3(); c.model.head.getWorldPosition(h); if (last[c.name]) o[c.name] = (o[c.name] || 0) + h.distanceTo(last[c.name]); last[c.name] = h; (modes[c.name] = modes[c.name] || new Set()).add(c.mode); } } return { o, modes: Object.fromEntries(Object.entries(modes).map(([n, s]) => [n, [...s].join('>')])), fps: Math.round((k.frames() - f0) / 6) }; });
    const two = await view.screenshot(), changed = await other(p, one, two);
    say(Object.values(path.o).every((d) => d > 0.3) && changed > 1, `by itself, 6 s: way of each head ${Object.entries(path.o).map(([n, d]) => `${n} ${d.toFixed(2)} (${path.modes[n]})`).join(', ')}; ${changed.toFixed(1)}% of the picture changed; ${path.fps} pictures a second`);
    // turn
    const yaw = () => p.evaluate(() => document.querySelector('[data-kids]').kids.now.yaw), y0 = await yaw(), f = await spot(p, 1.5, 0.1, 1.35);
    await p.mouse.move(...f); await p.mouse.down(); for (let i = 1; i <= 12; i += 1) { await p.mouse.move(f[0] + i * 14, f[1]); await p.waitForTimeout(16); } await p.waitForTimeout(150); const y1 = await yaw(); await p.screenshot({ path: dir + 'turned.png' });
    for (let i = 1; i <= 30; i += 1) { await p.mouse.move(f[0] + 168 + i * 14, f[1]); await p.waitForTimeout(8); } await p.mouse.up(); await p.waitForTimeout(1200); const y2 = await yaw();
    say(Math.abs(y1 - y0) > 12 && Math.abs(y2 - 45) <= 34.6, `floor dragged sideways: the room turns from ${y0.toFixed(1)}° to ${y1.toFixed(1)}°; pulled much further it rests at ${y2.toFixed(1)}° (45 ± 34)`);
    await p.locator('.kids__view').focus(); for (let i = 0; i < 4; i += 1) await p.keyboard.press(y2 < 45 ? 'ArrowLeft' : 'ArrowRight'); await p.waitForTimeout(900); const y3 = await yaw();
    say(Math.abs(y3 - y2) > 25, `four times an arrow key: ${y2.toFixed(1)}° to ${y3.toFixed(1)}°`);
    // carry a child to the slide
    const k0 = await at(p, 'bow'), from = await spot(p, k0[0], k0[1] + 0.85, k0[2]);
    await p.mouse.move(...from); await p.mouse.down(); await p.waitForTimeout(60);
    const goal = await spot(p, -0.32, 1.5, -0.55);
    for (let i = 1; i <= 20; i += 1) { await p.mouse.move(from[0] + (goal[0] - from[0]) * i / 20, from[1] + (goal[1] - from[1]) * i / 20); await p.waitForTimeout(16); }
    await p.waitForTimeout(500); const held = await at(p, 'bow'); await p.screenshot({ path: dir + 'held.png' });
    await p.mouse.up();
    const run = await p.evaluate(async () => { const c = document.querySelector('[data-kids]').kids.play.by.bow, o = [], t0 = performance.now(); while (performance.now() - t0 < 2600) { await new Promise((r) => requestAnimationFrame(r)); o.push([c.mode, c.y, c.z, c.x, c.model.root.parent.rotation.x]); } return o; });
    const down = run.filter((r) => r[0] === 'slide'), falls = down.every((r, i) => !i || r[1] <= down[i - 1][1] + 0.002);
    say(held[3] === 'held' && down.length > 10 && falls && down[0][1] - down[down.length - 1][1] > 0.35 && run.some((r) => r[0] === 'off'), `bow girl carried (${held[3]}, ${held[1].toFixed(2)} high) and let go over the slide: ${[...new Set(run.map((r) => r[0]))].join(' > ')}; ${down.length} pictures on the slide, height ${down.length ? down[0][1].toFixed(2) + ' to ' + down[down.length - 1][1].toFixed(2) + ', forward ' + down[0][2].toFixed(2) + ' to ' + down[down.length - 1][2].toFixed(2) : '-'}`);
    await p.screenshot({ path: dir + 'after.png' });
    await p.waitForFunction(() => document.querySelector('[data-kids]').kids.play.by.bow.mode === 'wave', null, { timeout: 15000 }); say(true, 'and she walks back and waves again');
    // carry to the floor
    const h0 = await at(p, 'hat'), hs = await spot(p, h0[0], h0[1] + 0.8, h0[2]), hg = await spot(p, 0.9, 0.9, -0.9);
    await p.mouse.move(...hs); await p.mouse.down(); for (let i = 1; i <= 14; i += 1) { await p.mouse.move(hs[0] + (hg[0] - hs[0]) * i / 14, hs[1] + (hg[1] - hs[1]) * i / 14); await p.waitForTimeout(16); } await p.waitForTimeout(300); await p.mouse.up(); await p.waitForTimeout(700); const h1 = await at(p, 'hat');
    await p.waitForFunction(() => document.querySelector('[data-kids]').kids.play.by.hat.mode === 'ride', null, { timeout: 15000 }); say(h0[3] === 'ride' && h1[3] !== 'ride', `hat boy taken off the caterpillar, put on the floor (${h1[3]}), goes back and rides again`);
    // taps
    const tap = await p.evaluate(() => { const k = document.querySelector('[data-kids]').kids, c = k.play.by.bow; return [c.x, c.y, c.z]; }), ts = await spot(p, tap[0], tap[1] + 0.85, tap[2]);
    await p.mouse.click(...ts); await p.waitForTimeout(150); const r1 = await p.evaluate(() => document.querySelector('[data-kids]').kids.play.by.bow.react); await p.screenshot({ path: dir + 'tap.png' });
    const ss = await spot(p, -1.65, 1.75, -0.5); await p.mouse.click(...ss); await p.waitForTimeout(100); const r2 = await p.evaluate(() => { const k = document.querySelector('[data-kids]').kids.play; return [k.sign.t, k.room.tooth.rotation.z]; });
    const cs = await spot(p, -0.93, 0.32, 1.33); await p.mouse.click(...cs); await p.waitForTimeout(400); const r3 = await p.evaluate(() => { const k = document.querySelector('[data-kids]').kids.play; return [k.crawler.poke, k.crawler.power]; });
    say(r1 >= 0 && r2[0] < 1 && Math.abs(r2[1]) > 0.005 && r3[0] > 0 && r3[1] > 1.2, `taps: child hops (${r1.toFixed(2)} s into it), sign rocks (${(r2[1] * 57.3).toFixed(1)}°), caterpillar jumps higher (${r3[1].toFixed(2)} times)`);
    // the button, by keyboard
    const n0 = await p.evaluate(() => document.querySelector('[data-kids]').kids.play.kids.map((k) => k.slides || 0)); await p.locator('.kids__go').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    const who = await p.evaluate(() => document.querySelector('[data-kids]').kids.play.kids.filter((k) => k.goal === 'slide' || ['wait', 'climb', 'top', 'slide'].includes(k.mode)).map((k) => k.name + ' ' + k.mode).join(', '));
    await p.waitForTimeout(9500); const n1 = await p.evaluate(() => document.querySelector('[data-kids]').kids.play.kids.map((k) => k.slides || 0));
    say(n1.reduce((a, v) => a + v, 0) > n0.reduce((a, v) => a + v, 0), `button with Enter: on the way ${who}; slides so far ${n0.join('/')} → ${n1.join('/')} (bow/dungarees/stripes/hat)`);
    // off the screen
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(500);
    const off = await p.evaluate(async () => { const k = document.querySelector('[data-kids]').kids, a = k.frames(); await new Promise((r) => setTimeout(r, 1000)); return [k.frames() - a, k.isDrawing(), document.querySelector('.kids__view').getBoundingClientRect().bottom]; });
    say(off[0] === 0 && !off[1] && off[2] < 0, `off the screen: ${off[0]} pictures in 1 s`);
    await show(p); const back = await p.evaluate(async () => { const k = document.querySelector('[data-kids]').kids, a = k.frames(); await new Promise((r) => setTimeout(r, 1000)); const n = k.frames() - a; Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); await new Promise((r) => setTimeout(r, 200)); const c = k.frames(); await new Promise((r) => setTimeout(r, 600)); const h = k.frames() - c; delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); await new Promise((r) => setTimeout(r, 400)); return [n, h, k.frames() - c - h]; });
    say(back[0] > 10 && back[1] === 0 && back[2] > 3, `back on the screen: ${back[0]} in 1 s; in a hidden tab ${back[1]}; in front again it goes on (${back[2]})`);
    await c.close();
  };
  // ---------- phone ----------
  const phone = async () => {
    const { c, p } = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), cdp = await c.newCDPSession(p);
    await show(p);
    const swipe = async (x0, y0, x1, y1, o = {}) => { const n = o.steps || 8, t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }); await t('touchStart', x0, y0); if (o.wait) await p.waitForTimeout(o.wait); for (let i = 1; i <= n; i += 1) { await t('touchMove', x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await p.waitForTimeout(16); } if (o.then) await o.then(); await t('touchEnd'); await p.waitForTimeout(700); };
    const y = () => p.evaluate(() => Math.round(scrollY)), yaw = () => p.evaluate(() => document.querySelector('[data-kids]').kids.now.yaw);
    await p.screenshot({ path: dir + 'phone.png' });
    let f = await spot(p, 1.5, 0.1, 1.35), s0 = await y(), t0 = await yaw(); await swipe(f[0], f[1], f[0] + 6, f[1] - 220); let s1 = await y();
    say(s1 - s0 > 100, `phone, finger up on the floor: page scrolls ${s1 - s0}px`);
    await show(p); f = await spot(p, 1.5, 0.1, 1.35); s0 = await y(); t0 = await yaw(); await swipe(f[0], f[1], f[0] - 150, f[1] + 8); const t1 = await yaw(); s1 = await y();
    say(Math.abs(t1 - t0) > 12 && Math.abs(s1 - s0) < 3, `phone, finger sideways on the floor: room turns ${(t1 - t0).toFixed(1)}°, page moves ${s1 - s0}px`);
    await show(p); let k = await at(p, 'bow'), a = await spot(p, k[0], k[1] + 0.85, k[2]); s0 = await y(); await swipe(a[0], a[1], a[0] + 4, a[1] - 260, { steps: 5 }); s1 = await y();
    say(s1 - s0 > 100, `phone, quick flick up that starts on a child: page scrolls ${s1 - s0}px`);
    await show(p); await p.waitForFunction(() => ['wave'].includes(document.querySelector('[data-kids]').kids.play.by.bow.mode), null, { timeout: 12000 }); k = await at(p, 'bow'); a = await spot(p, k[0], k[1] + 0.85, k[2]); const g = await spot(p, -0.32, 1.5, -0.5); let mode = ''; s0 = await y();
    await swipe(a[0], a[1], g[0], g[1], { wait: 200, steps: 16, then: async () => { await p.waitForTimeout(400); mode = (await at(p, 'bow'))[3]; await p.screenshot({ path: dir + 'phone-held.png' }); } }); const m = (await at(p, 'bow'))[3]; s1 = await y();
    say(mode === 'held' && ['slide', 'hop', 'off'].includes(m) && Math.abs(s1 - s0) < 3, `phone, child held and carried to the slide: ${mode} > ${m}, page moves ${s1 - s0}px`);
    await c.close();
  };
  // ---------- without motion ----------
  const calm = async () => {
    const { c, p, asked } = await open({ reducedMotion: 'reduce' }); await p.evaluate(() => document.querySelector('.kids__view').scrollIntoView({ block: 'center' })); await p.waitForTimeout(1500); await p.locator('.kids__view').click();
    const m = await p.evaluate(() => [document.querySelector('.kids__still').naturalWidth, !!document.querySelector('.kids__canvas'), getComputedStyle(document.querySelector('.kids__go')).display, document.getAnimations().length]);
    say(m[0] > 0 && !m[1] && m[2] === 'none' && !asked.some((u) => /three|toon/.test(u)), `reduced motion: picture ${m[0]}px, canvas ${m[1]}, button ${m[2]}, running animations ${m[3]}, library asked for ${asked.some((u) => /three/.test(u))}`);
    await c.close();
  };
  await Promise.all([mouse(), phone(), calm()]);        // P2-A3b: they do not depend on each other
  return out.join('\n');
}
