async (page) => {
  // P2-A8: does the page of the children's dentistry behave? Server: serve.mjs 8123 (dist/). Output: one line per check, PASS or FAIL.
  const browser = page.context().browser(), URL1 = 'http://127.0.0.1:8123/services/pediatric-dentistry/index.html', EN = URL1.replace('/services', '/en/services'), out = [];
  const check = (ok, what) => out.push(`${ok ? 'PASS' : 'FAIL'} ${what}`), ORDER = ['cheer', 'brush', 'star', 'sit', 'shy', 'wave'];
  const open = async (o = {}, url = URL1, before = null) => { const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, ...o }), p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); if (before) await p.addInitScript(before); await p.goto(url); return { ctx, p, errs }; };
  const live = (p) => p.waitForSelector('.kid.is-live', { timeout: 30000 }), mode = (p) => p.evaluate(() => document.querySelector('.kid').friend.girl.mode()), wait = (p, t) => p.waitForTimeout(t);
  const A = async () => {                              // mouse, keyboard, order, label, screen edge, tab
    const { ctx, p, errs } = await open(); await live(p);
    check(await p.isVisible('.kid__say'), 'the label is there before the first press');
    const got = []; for (let i = 0; i < 7; i += 1) { await p.click('.kid__press'); got.push(await mode(p)); await wait(p, 180); }
    check(got.join() === [...ORDER, ORDER[0]].join(), `presses give the poses in order: ${got.join(' ')}`);
    await wait(p, 400); check(!(await p.isVisible('.kid__say')), 'the label is gone after the first press');
    await p.keyboard.press('Tab'); await p.focus('.kid__press'); await p.keyboard.press('Enter'); const a = await mode(p); await p.keyboard.press('Space'); const b = await mode(p);
    check(a === 'brush' && b === 'star', `Enter and Space press her: ${a}, ${b}`);
    const f = await p.evaluate(() => { const s = getComputedStyle(document.activeElement); return [document.activeElement.className, s.outlineStyle, s.outlineWidth]; });
    check(f[0] === 'kid__press' && f[1] === 'solid' && parseFloat(f[2]) >= 2, `the focus is visible: ${f.join(' ')}`);
    const t0 = Date.now(); for (let i = 0; i < 40; i += 1) { await p.mouse.move(600 + i * 15, 300); await p.evaluate(() => document.querySelector('.kid__press').click()); await wait(p, 20 + (i * 37) % 90); }
    const ok = await p.evaluate(() => { const g = document.querySelector('.kid').friend.girl; let bad = 0; g.kid.root.traverse((o) => { if (![o.position.x, o.position.y, o.position.z, o.quaternion.x, o.scale.y].every(Number.isFinite)) bad += 1; }); return bad; });
    check(ok === 0 && Date.now() - t0 < 20000, `40 quick presses: ${ok} broken joints`);
    const frames = () => p.evaluate(() => { const f = document.querySelector('.kid').friend; return [f.frames(), f.drawing()]; });
    const look = async (x, y) => { await p.mouse.move(x, y); const from = (await frames())[0]; for (let i = 0; i < 40 && (await frames())[0] < from + 60; i += 1) await wait(p, 100); return p.evaluate(() => { const l = document.querySelector('.kid').friend.girl.parts.look; return [Math.round(l.hx + l.bx), Math.round(l.hy), l.near.toFixed(1)]; }); };
    const box = await p.locator('.kid').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height * 0.3;
    for (let i = 0; i < 6 && (await mode(p)) !== 'sit'; i += 1) await p.click('.kid__press');
    const [l, r, u] = [await look(cx - 320, cy), await look(cx + 230, cy), await look(cx, 90)];
    check(l[0] < -12 && r[0] > 10 && Math.abs(u[0]) < 8 && u[1] < 0, `she looks where the mouse is: left ${l}, right ${r}, above ${u}`);
    const away = await look(20, 700); check(+away[2] < 0.2, `far away she looks about by herself (near ${away[2]})`);
    await p.evaluate(() => scrollTo(0, 2200)); await wait(p, 400); const f1 = await frames(); await wait(p, 600); const f2 = await frames();
    check(f1[0] === f2[0] && !f2[1], `off the screen nothing is drawn (${f1[0]} = ${f2[0]})`);
    const rest = await p.evaluate(() => [...document.querySelectorAll('.care-hero .care-bit')].every((e) => getComputedStyle(e).animationPlayState === 'paused')); check(rest, 'off the screen the small drawings rest');
    await p.evaluate(() => scrollTo(0, 0)); await wait(p, 500); const f3 = await frames(); check(f3[0] > f2[0] && f3[1], 'back on the screen she moves again');
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await wait(p, 200); const h1 = await frames(); await wait(p, 400); const h2 = await frames(); check(h1[0] === h2[0], 'in a hidden tab nothing is drawn');
    await p.evaluate(() => { const c = document.querySelector('.kid__canvas'), g = c.getContext('webgl2'); g.getExtension('WEBGL_lose_context').loseContext(); }); await wait(p, 300);
    const lost = await p.evaluate(() => [document.querySelector('.kid').classList.contains('is-live'), getComputedStyle(document.querySelector('.kid__still')).opacity]); check(!lost[0] && lost[1] === '1', 'when the graphics are lost the picture is back');
    await p.click('.kid__press'); await wait(p, 300); check(/kids-care-cheer/.test(await p.getAttribute('.kid__still', 'src')), 'and a press changes the picture');
    check(!errs.length, `no page errors: ${errs.join(' | ') || 'none'}`); await ctx.close();
  };
  const B = async () => {                              // finger
    const { ctx, p, errs } = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await live(p);
    const box = await p.locator('.kid__press').boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
    await p.touchscreen.tap(x, y); check(await mode(p) === 'cheer', 'a tap gives the next pose');
    await wait(p, 100); const n = await p.evaluate(() => document.querySelector('.kid').friend.girl.parts.look.near); await wait(p, 2600); const n2 = await p.evaluate(() => document.querySelector('.kid').friend.girl.parts.look.near);
    check(n > 0.2 && n2 < 0.1, `she looks at the finger for a moment (${n.toFixed(2)} → ${n2.toFixed(2)})`);
    const c = await ctx.newCDPSession(p); const mid = await mode(p); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 1; i <= 14; i += 1) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 18 }] }); await wait(p, 16); } await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(p, 300);
    const at = await p.evaluate(() => scrollY); check(at > 150 && await mode(p) === mid, `a finger moving over her scrolls the page (${Math.round(at)} px) and does not press`);
    check(!errs.length, `phone, no page errors: ${errs.join(' | ') || 'none'}`); await ctx.close();
  };
  const C = async () => {                              // still versions
    let { ctx, p, errs } = await open({ reducedMotion: 'reduce' }); const asks = []; p.on('request', (r) => asks.push(r.url())); await wait(p, 1500);
    const got = []; for (let i = 0; i < 7; i += 1) { await p.click('.kid__press'); await wait(p, 160); got.push(/kids-care-(\w+)/.exec(await p.getAttribute('.kid__still', 'src'))[1]); }
    check(got.join() === [...ORDER, ORDER[0]].join() && !asks.some((u) => /three/.test(u)), `reduced motion: a press changes the picture (${got.join(' ')}), no engine asked for`);
    check(await p.evaluate(() => document.getAnimations().length) === 0, 'reduced motion: nothing moves'); check(!errs.length, 'reduced motion: no page errors'); await ctx.close();
    ({ ctx, p, errs } = await open({ javaScriptEnabled: false }));
    check(await p.isVisible('.kid__still') && !(await p.isVisible('.kid__press')) && !(await p.isVisible('.kid__say')), 'without JavaScript: the picture, no button, no label'); await p.screenshot({ path: 'for-claude/scratch/p2-a8/nojs.png' }); await ctx.close();
    ({ ctx, p, errs } = await open({}, URL1, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; }));
    await wait(p, 2500); await p.click('.kid__press'); await wait(p, 300); check(/kids-care-cheer/.test(await p.getAttribute('.kid__still', 'src')) && !errs.length, `without WebGL: the picture stays and a press changes it; errors ${errs.join(' | ') || 'none'}`); await ctx.close();
    ({ ctx, p } = await open()); await live(p); await p.emulateMedia({ media: 'print' }); await wait(p, 200);
    const pr = await p.evaluate(() => [getComputedStyle(document.querySelector('.kid__still')).opacity, getComputedStyle(document.querySelector('.kid__canvas')).display, getComputedStyle(document.querySelector('.kid__say')).display]); check(pr.join() === '1,none,none', `on paper: the picture (${pr})`);
    await p.screenshot({ path: 'for-claude/scratch/p2-a8/print.png', fullPage: true }); await ctx.close();
    ({ ctx, p } = await open({ forcedColors: 'active' })); await live(p); await p.screenshot({ path: 'for-claude/scratch/p2-a8/forced.png', fullPage: true }); await ctx.close();
    ({ ctx, p, errs } = await open({}, EN)); await live(p); const nm = await p.evaluate(() => [document.querySelector('.kid__press').ariaLabel, document.querySelector('.kid__press').lang]); await p.click('.kid__press'); check(await mode(p) === 'cheer' && !errs.length, `English page: she is there too; the button's name is "${nm[0]}" (lang ${nm[1]})`); await ctx.close();
  };
  const D = async () => {                              // the still picture and the first picture of the model are the same
    const { ctx, p } = await open({ viewport: { width: 1522, height: 860 } }); await p.addStyleTag({ content: '.kid__arch,.kid__say,.kid__cloud{visibility:hidden}' }); await live(p);
    const d = await p.evaluate(async () => {
      const k = document.querySelector('.kid'), g = k.friend.girl, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), w = c.width = 400, h = c.height = 366, img = k.querySelector('img');
      g.settle('wave', 1); g.draw(); x.drawImage(g.paper.domElement, 0, 0, w, h); const a = x.getImageData(0, 0, w, h).data; x.clearRect(0, 0, w, h); await img.decode(); x.drawImage(img, 0, 0, w, h); const b = x.getImageData(0, 0, w, h).data;
      let far = 0, all = 0; for (let i = 0; i < a.length; i += 4) { if (a[i + 3] > 200 || b[i + 3] > 200) { all += 1; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]) > 160) far += 1; } } return far / all;
    }); check(d < 0.05, `picture and model stand in the same place: ${(d * 100).toFixed(1)} % of the points differ`); await ctx.close();
  };
  await D().catch((e) => out.push(`FAIL D: ${e.message.slice(0, 400)}`));
  for (const two of [[A], [B, C]]) await Promise.all(two.map((f) => f().catch((e) => out.push(`FAIL ${f.name}: ${e.message.slice(0, 400)}`))));
  return `${out.filter((l) => l.startsWith('FAIL')).length} of ${out.length} failed\n` + out.join('\n');
}
