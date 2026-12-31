async (page) => {
  // P2-A9: pressing the teeth of /services/braces/ on the built site. Server: serve.mjs 8123 (dist/).
  // Colours in order, by mouse, finger, Enter and Space; quick presses; the wire is one line at bracket height at every size, also while it swings;
  // rest at the end; reduced motion, without JavaScript, print, forced colours. Pictures: for-claude/scratch/p2-a9/shots/
  const browser = page.context().browser(), out = [], DIR = 'for-claude/scratch/p2-a9/shots/', URL = 'http://127.0.0.1:8123/services/braces/index.html';
  const say = (ok, t) => out.push(`${ok ? 'PASS' : 'FAIL'} ${t}`);
  const open = async (w, h, more = {}, url = URL) => { const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...more }), p = await ctx.newPage(); p.on('pageerror', (e) => say(false, `error ${e.message}`)); await p.goto(url); await p.waitForTimeout(300); return [ctx, p]; };
  const colours = (p) => p.evaluate(() => [...document.querySelectorAll('.tooth')].map((t) => t.className.match(/elastic-(\d)/)[1]).join(''));
  const atRest = (p) => p.evaluate(() => [...document.querySelectorAll('.tooth__wire path')].every((x) => /^M-20000 [\d.]+H20000$/.test(x.getAttribute('d'))) && [...document.querySelectorAll('.tooth__back, .tooth__over, .step__num')].every((x) => !x.style.transform));
  // 1. the wire at every size: from edge to edge, one row one wire, in the middle of every bracket, and covering no text
  for (const [w, h] of [[320, 640], [390, 844], [820, 1180], [1024, 768], [1366, 768], [1920, 1080], [2560, 1440], [844, 390]]) {
    const [ctx, p] = await open(w, h);
    const r = await p.evaluate(() => {
      const wires = [...document.querySelectorAll('.tooth__wire')].filter((s) => getComputedStyle(s).display !== 'none').map((s) => { const q = s.querySelector('path').getBoundingClientRect(), m = s.getScreenCTM(); return { y: m.f, left: q.left, right: q.right }; });
      const off = [...document.querySelectorAll('.tooth__back')].map((s) => { const m = s.getScreenCTM(), y = m.b * 184 + m.d * 166.5 + m.f; return Math.min(...wires.map((x) => Math.abs(x.y - y))); });
      return { n: wires.length, wide: wires.every((x) => x.left < -200 && x.right > innerWidth + 200), off: Math.max(...off) };
    });
    say(r.n === (w < 500 ? 2 : 1) && r.wide && r.off < 0.6, `wire ${w}x${h}: ${r.n} line(s), edge to edge ${r.wide}, furthest from the middle of a bracket ${r.off.toFixed(2)} px`); await ctx.close();
  }
  // 2. mouse: colours in order, the swing, rest
  { const [ctx, p] = await open(1366, 768), t = p.locator('.tooth__press'); await t.nth(1).scrollIntoViewIfNeeded(); let seen = await colours(p);
    for (let i = 0; i < 4; i += 1) { await t.nth(1).click(); seen += ' ' + await colours(p); } say(seen === '1212 1312 1412 1112 1212', `mouse: colours ${seen}`);
    await p.waitForTimeout(2500); say(await atRest(p), 'after the swing everything lies as before');
    const swing = await p.evaluate(async () => { const b = document.querySelectorAll('.tooth__press')[1], w = document.querySelector('.tooth__wire path'); b.click(); let most = 0, gap = 0, jump = 0; const t0 = performance.now(); while (performance.now() - t0 < 700) { await new Promise(requestAnimationFrame); const d = w.getAttribute('d'); if (!d.includes('L')) continue; const pts = d.slice(1).split('L').slice(1, -1).map((q) => q.split(' ').map(Number)); most = Math.max(most, ...pts.map((q) => Math.abs(q[1]))); jump = Math.max(jump, Math.abs(pts[0][1]), Math.abs(pts.at(-1)[1])); for (let i = 1; i < pts.length; i += 1) gap = Math.max(gap, Math.abs(pts[i][1] - pts[i - 1][1])); } return { most, gap, jump, scale: document.querySelector('.tooth').offsetWidth / 400 }; });
    say(swing.most > 3 && swing.most * swing.scale < 12 && swing.gap < 3 && swing.jump < 0.05, `swing: up to ${(swing.most * swing.scale).toFixed(1)} px, largest step between two points of the wire ${(swing.gap * swing.scale).toFixed(2)} px, at its ends ${swing.jump}`);
    await p.waitForTimeout(2500);
    const quick = await p.evaluate(async () => { const b = [...document.querySelectorAll('.tooth__press')]; let most = 0, turn = 0; for (let i = 0; i < 40; i += 1) { b[i % 3].click(); await new Promise((r) => setTimeout(r, 35)); document.querySelectorAll('.tooth__back').forEach((x) => { const m = x.style.transform.match(/translateY\((-?[\d.]+)px\) rotate\((-?[\d.]+)/); if (m) { most = Math.max(most, Math.abs(m[1])); turn = Math.max(turn, Math.abs(m[2])); } }); } return { most, turn }; });
    say(quick.most < 14 && quick.turn < 9, `40 quick presses: furthest ${quick.most.toFixed(1)} px, turn ${quick.turn.toFixed(1)} degrees`); await p.locator('.wire-band').screenshot({ path: `${DIR}swing.png` });
    await p.waitForTimeout(3000); say(await atRest(p), 'after 40 quick presses at rest again'); await ctx.close(); }
  // 3. keys
  { const [ctx, p] = await open(1366, 768); await p.locator('.tooth__press').first().focus(); await p.keyboard.press('Enter'); await p.keyboard.press('Tab'); await p.keyboard.press('Space'); const c = await colours(p);
    const a = await p.evaluate(() => { const e = document.activeElement, s = getComputedStyle(e); return { name: e.getAttribute('aria-label'), ring: `${s.outlineStyle} ${s.outlineWidth}`, w: e.offsetWidth, h: e.offsetHeight }; }); say(c === '2312' && a.name === 'ลองกดเปลี่ยนสียาง 2' && /^solid (2\.[3-9]|3)/.test(a.ring), `keys: Enter, Tab, Space ${c}; name "${a.name}"; ring ${a.ring}`); await p.waitForTimeout(400); await p.locator('.wire-band').screenshot({ path: `${DIR}focus.png` }); await ctx.close(); }
  // 4. finger, at the narrowest size: the button is large enough, the page does not scroll or zoom
  { const [ctx, p] = await open(320, 640, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), t = p.locator('.tooth__press').nth(2); await t.scrollIntoViewIfNeeded(); const y = await p.evaluate(() => scrollY); await t.tap(); const b = await t.boundingBox(); say(await colours(p) === '1222' && await p.evaluate(() => scrollY) === y && b.width >= 44 && b.height >= 44, `finger at 320: ${await colours(p)}, button ${b.width.toFixed(0)}x${b.height.toFixed(0)}`);
    const over = await p.evaluate(() => { const r = [...document.querySelectorAll('.tooth__press')].map((e) => e.getBoundingClientRect()); return r.some((a, i) => r.some((b, j) => i < j && a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)); }); say(!over, 'no button lies over another'); await ctx.close(); }
  // 5. reduced motion: colour only
  { const [ctx, p] = await open(1366, 768, { reducedMotion: 'reduce' }); await p.locator('.tooth__press').first().click(); await p.waitForTimeout(60); say(await colours(p) === '2212' && await atRest(p), 'reduced motion: the colour changes, nothing swings'); await ctx.close(); }
  // 6. without JavaScript: pictures, no label, no buttons
  { const [ctx, p] = await open(1366, 768, { javaScriptEnabled: false }); say(!(await p.locator('.tooth__press').first().isVisible()) && !(await p.locator('.wire-band__hint').isVisible()) && await p.locator('.tooth__back').first().isVisible(), 'without JavaScript: teeth, no label, no buttons'); await p.screenshot({ path: `${DIR}nojs.png`, fullPage: true }); await ctx.close(); }
  // 7. forced colours and print
  { const [ctx, p] = await open(1366, 768, { forcedColors: 'active' }); await p.evaluate(() => document.querySelectorAll('.paper-body img').forEach((i) => { i.loading = 'eager'; })); await p.waitForTimeout(400); await p.screenshot({ path: `${DIR}forced.png`, fullPage: true }); await ctx.close(); }
  { const [ctx, p] = await open(760, 1000); await p.emulateMedia({ media: 'print' }); await p.evaluate(() => document.querySelectorAll('.paper-body img').forEach((i) => { i.loading = 'eager'; })); await p.waitForTimeout(400); say(!(await p.locator('.wire-band__hint').isVisible()), 'print: no label'); await p.screenshot({ path: `${DIR}print.png`, fullPage: true }); await ctx.close(); }
  { const [ctx, p] = await open(390, 844); await p.waitForTimeout(2500); say(await p.locator('[data-waits]').count() === 0 && await p.evaluate(() => [...document.querySelectorAll('.paper-body > *')].every((e) => getComputedStyle(e).contentVisibility === 'visible')), 'after loading nothing waits any more'); await ctx.close(); }
  // 8. the English page: no Thai label, no toy
  { const [ctx, p] = await open(1366, 768, {}, 'http://127.0.0.1:8123/en/services/braces/index.html'); say(await p.locator('.tooth__press, .wire-band__hint, [data-elastics]').count() === 0 && await p.locator('.tooth').count() === 4, 'English page: four teeth, no label, no buttons'); await ctx.close(); }
  return `${out.filter((l) => l.startsWith('FAIL')).length} FAIL\n${out.join('\n')}`;
}
