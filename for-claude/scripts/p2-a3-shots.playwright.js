async (page) => {
  // P2-A3: the pictures in for-claude/screenshots/p2-a3-*.png. Servers: serve.mjs 8126 . (children alone) and serve.mjs 8123 (the built page).
  const b = page.context().browser(), out = [], to = (n) => `for-claude/screenshots/p2-a3-${n}.png`;
  const alone = async () => {
    const c = await b.newContext({ deviceScaleFactor: 1 }), p = await c.newPage(); p.on('pageerror', (e) => out.push('ERROR ' + e.message));
    await p.goto('http://127.0.0.1:8126/for-claude/scripts/p2-a3-look.html');
    const shot = async (n, w, h, o) => { await p.setViewportSize({ width: w * o.who.length * o.views.length, height: h }); await p.evaluate((o) => window.look(o), Object.assign({ w, h }, o)); await p.screenshot({ path: to(n) }); };
    for (const who of ['bow', 'dungarees', 'stripes', 'hat']) await shot(`child-${who}`, 480, 600, { who: [who], views: [0, 90, 180] });
    await shot('faces-60px', 60, 60, { who: ['bow', 'dungarees', 'stripes', 'hat'], views: [0, 30], at: 0.66, tall: 0.78 });
    await c.close();
  };
  const scene = async (w, h, mobile) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1, reducedMotion: 'no-preference' }), p = await c.newPage(); p.on('pageerror', (e) => out.push('ERROR ' + e.message));
    await p.goto('http://127.0.0.1:8123/about/index.html');
    await p.evaluate(() => document.querySelector('.kids__view').scrollIntoView({ block: 'center' })); await p.waitForSelector('.kids.is-live', { timeout: 30000 }); await p.evaluate(() => document.querySelector('[data-kids]').kids.play.begin()); await p.waitForTimeout(450);
    await p.screenshot({ path: to(`scene-${w}`) });
    const spot = (x, y, z) => p.evaluate(([x, y, z]) => { const k = document.querySelector('[data-kids]').kids, v = new THREE.Vector3(x, y, z).project(k.camera), r = document.querySelector('.kids__view').getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }, [x, y, z]);
    if (w === 1440) {
      const at = await p.evaluate(() => { const k = document.querySelector('[data-kids]').kids.play.by.bow; return [k.x, k.y + 0.85, k.z]; }), a = await spot(...at), g = await spot(1.35, 1.75, 0.55);
      await p.mouse.move(...a); await p.mouse.down(); for (let i = 1; i <= 12; i += 1) { await p.mouse.move(a[0] + (g[0] - a[0]) * i / 12, a[1] + (g[1] - a[1]) * i / 12); await p.waitForTimeout(16); } await p.waitForTimeout(450); await p.screenshot({ path: to('held-1440') });
      const s = await spot(-0.32, 1.5, -0.55); for (let i = 1; i <= 12; i += 1) { await p.mouse.move(g[0] + (s[0] - g[0]) * i / 12, g[1] + (s[1] - g[1]) * i / 12); await p.waitForTimeout(16); } await p.waitForTimeout(300); await p.mouse.up();
      await p.waitForFunction(() => { const k = document.querySelector('[data-kids]').kids.play.by.bow; return k.mode === 'slide' && k.z > 0; }, null, { timeout: 4000 }); await p.screenshot({ path: to('slide-1440') });
      await p.waitForTimeout(2500); const f = await spot(1.5, 0.1, 1.35); await p.mouse.move(...f); await p.mouse.down(); for (let i = 1; i <= 14; i += 1) { await p.mouse.move(f[0] - i * 14, f[1]); await p.waitForTimeout(16); } await p.waitForTimeout(400); await p.screenshot({ path: to('turned-1440') }); await p.mouse.up();
    }
    await c.close();
  };
  await Promise.all([alone(), scene(390, 844, true), scene(820, 1180, false)]);
  await scene(1440, 900, false);
  return out.join('\n') || 'no errors';
}
