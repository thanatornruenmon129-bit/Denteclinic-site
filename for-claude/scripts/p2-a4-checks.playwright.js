async (page) => {
  // P2-A4: what the bot of p2-a4-play does not look at, on the built page opened as a file (node build.mjs --preview first), five windows at a time:
  //   keys: each game to the end with the keyboard alone at 390, and on the way: a pause, scrolled away and back, the phone turned
  //   finger: a real finger scrolls the page before the start, while pausing and after the end, and not while playing
  //   calm: reduced motion; failed: a file that does not come, then the retry; bare: no WebGL; leave: out of the game and in again
  // Run: browser_run_code_unsafe { filename: this file }; about a minute and a half.
  const PAGES = { brushing: 'how-to-brush', whitening: 'before-whitening', toothpaste: 'baby-teeth-care' }, HOME = 'file:///C:/Users/hp/Desktop/dente%20web/dist/articles/', out = [];
  const check = (ok, text) => out.push((ok ? 'PASS ' : 'FAIL ') + text);
  const catchGame = () => { const all = {}; Object.defineProperty(window, 'DenteGames', { get: () => new Proxy(all, { set: (t, k, make) => { t[k] = (...a) => (window.G = make(...a)); return true; } }), set: () => {} }); };
  const open = async (kind, o = {}, before) => {
    const c = await page.context().browser().newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, ...o }), p = await c.newPage(), bad = [];
    p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/font|preload|ERR_FAILED/.test(m.text())) bad.push(m.text().slice(0, 160)); });
    await p.addInitScript(catchGame);
    if (before) await before(p);
    await p.goto(`${HOME}${PAGES[kind]}/index.html`); await p.waitForTimeout(300);
    return { c, p, bad };
  };
  const start = async (p) => { await p.locator('[data-start]').click(); await p.waitForFunction(() => window.G && document.querySelector('.is-playing'), null, { timeout: 20000 }); await p.waitForTimeout(700); };
  const state = (p) => p.evaluate(() => { const b = document.querySelector('[data-frame]').getBoundingClientRect(), bar = document.querySelector('.action-bar').getBoundingClientRect(), head = document.querySelector('.site-header').getBoundingClientRect(); return { mode: G.kit.mode, stage: G.stage, paused: G.kit.look.isPaused(), drawing: G.kit.look.isDrawing(), frames: G.kit.look.frames(), y: Math.round(scrollY), fits: b.top >= Math.max(0, head.bottom) - 1 && b.bottom <= (bar.height ? bar.top : innerHeight) + 1, w: Math.round(G.world.W), h: Math.round(G.world.H), box: [Math.round(b.width), Math.round(b.height)], takes: getComputedStyle(G.kit.canvas).touchAction }; });

  // one move of a player who has only keys; true when there is nothing left to do
  const MOVES = {
    brushing: async (p, held) => {
      const a = await p.evaluate(() => {
        const g = G, o = { mode: g.kit.mode, keys: [] };
        if (o.mode === 'paste') { o.keys = g.squeeze.p.x < -8 && !window.right ? ['ArrowRight'] : g.squeeze.p.x > 9 ? ['ArrowLeft'] : ['ArrowRight']; if (g.squeeze.p.x > 9) window.right = 1; if (window.right && g.squeeze.p.x < -8.5) window.right = 0; if (window.right) o.keys = ['ArrowLeft']; if (g.squeeze.p.y > 7.5) o.keys.push('ArrowDown'); }
        if (o.mode === 'brush') {
          const row = g.mouth.now, t = g.mouth.active.find((q) => !q.ok && row.some((k) => k.t === q)), ks = row.filter((k) => k.t === t);
          if (ks.length) { const n = Math.floor(g.kit.time * 1.3) % (ks.length * 2), k = ks[n % ks.length], q = g.world.at(k.A.clone().lerp(k.B, [0.25, 0.75][Math.floor(n / ks.length)])), dx = q.x - g.hand.x, dy = q.y - g.hand.y; if (Math.abs(dx) > 5) o.keys.push(dx > 0 ? 'ArrowRight' : 'ArrowLeft'); if (Math.abs(dy) > 5) o.keys.push(dy > 0 ? 'ArrowDown' : 'ArrowUp'); if (!o.keys.length) o.keys.push(Math.floor(g.kit.time * 6) % 2 ? 'ArrowRight' : 'ArrowLeft'); }
        }
        return o;
      });
      for (const k of [...held]) if (!a.keys.includes(k)) { await p.keyboard.up(k); held.delete(k); }
      for (const k of a.keys) if (!held.has(k)) { await p.keyboard.down(k); held.add(k); }
      await p.waitForTimeout(20);
      return a.mode === 'ask';
    },
    whitening: async (p, held) => {
      const a = await p.evaluate(() => ({ mode: G.kit.mode, stage: G.stage, want: G.cast.map((t, i) => (t.kind !== 'natural' && !G.marks.has(t) ? i : -1)).filter((i) => i >= 0) }));
      if (a.mode === 'pick') {
        if (held.stage !== a.stage) { held.stage = a.stage; held.at = -1; }
        if (a.want.length) { while (held.at < a.want[0]) { await p.keyboard.press('ArrowRight'); held.at += 1; } await p.keyboard.press(' '); } else await p.keyboard.press('Enter');
      } else if (a.mode === 'show') { await p.locator('[data-act]').focus(); await p.keyboard.press('Enter'); }
      await p.waitForTimeout(150);
      return a.mode === 'end';
    },
    toothpaste: async (p) => {
      const mode = await p.evaluate(() => G.kit.mode);
      if (mode === 'squeeze') { await p.keyboard.down(' '); await p.waitForFunction(() => G.paste >= G.want().ideal - 0.4, null, { timeout: 9000, polling: 'raf' }).catch(() => {}); await p.keyboard.up(' '); }
      await p.waitForTimeout(120);
      return mode === 'ask';
    },
  };
  const keys = async (kind) => {
    const { c, p, bad } = await open(kind), held = new Set(), name = `keys ${kind}: `;
    const before = await p.evaluate(() => { const b = document.querySelector('[data-frame]').getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; });
    await p.locator('[data-start]').focus(); await p.keyboard.press('Enter');
    await p.waitForFunction(() => window.G && document.querySelector('.is-playing'), null, { timeout: 20000 }); await p.waitForTimeout(700);
    const s0 = await state(p);
    check(s0.fits && s0.box.join() === before.join(), `${name}started with Enter; whole frame between header and bar ${s0.fits}; frame ${before.join('×')} before, ${s0.box.join('×')} after`);
    // into the middle of a stage
    const mid = Date.now() + 9000;
    while (Date.now() < mid && !(await MOVES[kind](p, held)) && (await p.evaluate(() => G.stage)) < 1);
    for (const k of [...held]) if (typeof k === 'string') { await p.keyboard.up(k); held.delete(k); }
    await p.waitForFunction(() => !['card', 'show', 'whiten', 'good', 'wipe'].includes(G.kit.mode), null, { timeout: 9000 }).catch(() => {});
    await p.locator('.game__canvas').focus(); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    const a = await state(p); await p.waitForTimeout(400); const b = await state(p);
    check(a.paused && a.frames === b.frames && !b.drawing && a.takes === 'auto' && await p.evaluate(() => document.activeElement.matches('[data-resume]')), `${name}Escape pauses: nothing is drawn (${a.frames}, ${b.frames}), a finger scrolls (${a.takes}), the focus is on "go on"`);
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    const d = await state(p);
    check(!d.paused && d.stage === a.stage, `${name}goes on at stage ${d.stage + 1}`);
    await p.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await p.waitForTimeout(400);
    const e = await state(p); await p.waitForTimeout(400); const f = await state(p);
    check(e.paused && e.frames === f.frames, `${name}scrolled away: paused ${e.paused}, pictures ${e.frames}, ${f.frames}`);
    await p.evaluate(() => document.querySelector('[data-frame]').scrollIntoView({ block: 'center', behavior: 'instant' })); await p.waitForTimeout(300);
    await p.locator('[data-resume]').click(); await p.waitForTimeout(600);
    const at = await state(p);
    await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(1100);
    if ((await state(p)).paused) await p.locator('[data-resume]').click();
    await p.waitForTimeout(900);
    const g = await state(p);
    check(g.stage === at.stage && !g.paused && g.w > g.h && Math.abs(g.w - g.box[0]) <= 12 && g.fits, `${name}turned on its side: stage ${g.stage + 1} kept, picture ${g.w}×${g.h} in ${g.box.join('×')}, whole frame between header and bar ${g.fits}`);
    if (kind !== 'whitening') { await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(1100); if ((await state(p)).paused) await p.locator('[data-resume]').click(); await p.waitForTimeout(500); }
    await p.locator('.game__canvas').focus();
    const last = Date.now() + 100000;
    while (Date.now() < last && !(await MOVES[kind](p, held)));
    for (const k of [...held]) if (typeof k === 'string') await p.keyboard.up(k);
    if (kind !== 'whitening') { await p.waitForTimeout(200); await p.locator('[data-answer="yes"]').focus(); await p.keyboard.press('Enter'); }
    await p.waitForFunction(() => G.kit.mode === 'end', null, { timeout: 9000 }).catch(() => {});
    const z = await p.evaluate(() => ({ mode: G.kit.mode, stage: G.stage, stars: [...document.querySelectorAll('[data-star]')].map((x) => +x.classList.contains('is-ok')).join(''), live: document.querySelector('[data-live]').textContent, focus: document.activeElement.matches('[data-again]') }));
    check(z.mode === 'end' && z.stars === '111' && z.focus && z.live.length > 5, `${name}finished with keys alone: ${z.mode}, stage ${z.stage + 1}, stars ${z.stars}, said "${z.live}", focus on "again" ${z.focus}`);
    check(bad.length === 0, `${name}errors: ${[...new Set(bad)].join(' | ') || 'none'}`);
    await c.close();
  };
  const finger = async () => {
    const { c, p } = await open('whitening'), cdp = await c.newCDPSession(p);
    const swipe = async () => { const b = await p.evaluate(() => { const q = document.querySelector('[data-frame]').getBoundingClientRect(); return { x: q.left + q.width * 0.12, y: q.top + q.height * 0.62, was: scrollY }; }); const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: b.x, y }] }); await touch('touchStart', b.y); for (let i = 1; i <= 12; i += 1) { await touch('touchMove', b.y - i * 14); await p.waitForTimeout(16); } await touch('touchEnd'); await p.waitForTimeout(500); return Math.round(await p.evaluate(() => scrollY) - b.was); };
    const before = await swipe();
    await start(p); await p.waitForFunction(() => G.kit.mode === 'pick', null, { timeout: 9000 });
    const playing = await swipe();
    await p.locator('[data-pause]').click(); await p.waitForTimeout(200); const paused = await swipe();
    await p.evaluate(() => document.querySelector('[data-frame]').scrollIntoView({ block: 'center', behavior: 'instant' })); await p.locator('[data-resume]').click(); await p.waitForTimeout(500);
    await p.evaluate(() => { for (let r = 0; r < 3; r += 1) { for (let i = 0; i < 900 && G.kit.mode !== 'pick'; i += 1) G.kit.look.step(1); const kb = (key) => G.kit.canvas.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); for (let i = 0; i < G.cast.length; i += 1) { kb('ArrowRight'); if (G.cast[i].kind !== 'natural') kb(' '); } document.querySelector('[data-act]').click(); for (let i = 0; i < 900 && G.kit.mode !== 'show'; i += 1) G.kit.look.step(1); document.querySelector('[data-act]').click(); } });
    await p.waitForTimeout(400); const mode = (await state(p)).mode, end = await swipe();
    check(before > 80 && Math.abs(playing) < 5 && paused > 80 && end > 80 && mode === 'end', `finger: scrolls ${before}px before the start, ${playing}px while playing, ${paused}px while pausing, ${end}px after the end (${mode})`);
    await c.close();
  };
  const calm = async () => {
    for (const kind of Object.keys(PAGES)) {
      const { c, p, bad } = await open(kind, { reducedMotion: 'reduce' });
      await start(p);
      await p.waitForFunction(() => G.kit.mode !== 'card', null, { timeout: 9000 });
      const r = await p.evaluate(() => { G.kit.shake(20); const moving = document.getAnimations().filter((a) => a.playState === 'running').length; return { calm: G.kit.calm, moving, mode: G.kit.mode }; });
      check(r.calm && r.moving === 0 && bad.length === 0, `calm ${kind}: playable (${r.mode}), ${r.moving} CSS animations running, errors ${bad.join(' | ') || 'none'}`);
      await c.close();
    }
  };
  const failed = async () => {
    let stop = true;
    const { c, p } = await open('toothpaste', {}, (q) => q.route('**/game-kit.js', (r) => (stop ? r.abort() : r.continue())));
    await p.locator('[data-start]').click();
    const loading = await p.locator('[data-state]').textContent();
    await p.waitForFunction(() => !document.querySelector('.is-loading'), null, { timeout: 15000 });
    const said = await p.locator('[data-state]').textContent(), label = await p.locator('[data-start]').textContent();
    stop = false;
    await start(p);
    check(said.length > 5 && loading !== said && (await state(p)).mode !== 'still', `failed: "${loading}", then "${said}" with the button "${label}"; the second try plays`);
    await c.close();
  };
  const bare = async () => {
    const { c, p, bad } = await open('brushing', {}, (q) => q.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (n, ...a) { return /webgl/.test(n) ? null : get.call(this, n, ...a); }; }));
    await p.locator('[data-start]').click(); await p.waitForFunction(() => document.querySelector('.is-off'), null, { timeout: 15000 });
    const r = await p.evaluate(() => ({ line: getComputedStyle(document.querySelector('.game__shows')).display !== 'none', panel: getComputedStyle(document.querySelector('[data-panel="start"]')).display, pic: document.querySelector('.game__still img').naturalWidth }));
    check(r.line && r.panel === 'none' && r.pic > 0 && bad.length === 0, `bare: without WebGL the picture (${r.pic}px) and the line stay, no button; errors ${bad.join(' | ') || 'none'}`);
    await c.close();
  };
  const leave = async () => {
    const { c, p, bad } = await open('brushing'); const seen = [];
    for (let i = 0; i < 3; i += 1) {
      await start(p); await p.locator('[data-pause]').click(); await p.locator('[data-panel="pause"] [data-leave]').click(); await p.waitForTimeout(200);
      seen.push(await p.evaluate(() => ({ canvases: document.querySelectorAll('[data-frame] canvas').length, still: getComputedStyle(document.querySelector('.game__still')).visibility, focus: document.activeElement.matches('[data-start]'), lost: G.world.renderer.getContext().isContextLost() })));
    }
    check(seen.every((s) => s.canvases === 0 && s.still === 'visible' && s.focus && s.lost) && bad.length === 0, `leave: three times in and out, picture back, focus on the start button, graphics memory given back (${seen.map((s) => s.lost).join('/')}); errors ${bad.join(' | ') || 'none'}`);
    await c.close();
  };
  const safe = (name, fn) => fn().catch((e) => out.push(`FAIL ${name} stopped: ${e.message.split('\n')[0]}`));
  await Promise.all([safe('keys brushing', () => keys('brushing')), safe('keys whitening', () => keys('whitening')), safe('keys toothpaste', () => keys('toothpaste')), (async () => { await safe('finger', finger); await safe('calm', calm); await safe('failed', failed); await safe('bare', bare); await safe('leave', leave); })()]);
  return out.join('\n');
}
