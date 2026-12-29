async (page) => {
  // P2-A4: plays the article games to the end with a real pointer, on the built page opened as a file (node build.mjs --preview first).
  // Run: browser_run_code_unsafe, filename for-claude/scripts/p2-a4-play.playwright.js. It takes some minutes; the answer is also written to
  // window.__report of a page that stays open, because a call may end before the games do. What to play stands in PLAY.
  // Nothing of this ships: the page has no hook, the game is caught when it is made (addInitScript below).
  const PLAY = (await page.evaluate(() => window.__play || null).catch(() => null)) || { kinds: ['brushing', 'whitening', 'toothpaste'], sizes: { w1440: [1440, 900], w390: [390, 844] }, shots: 'for-claude/scratch/p2a4/p' };
  const PAGES = { brushing: 'how-to-brush', whitening: 'before-whitening', toothpaste: 'baby-teeth-care' };
  const HOME = 'file:///C:/Users/hp/Desktop/dente%20web/dist/articles/', report = [];
  const say = async (t) => { report.push(t); await page.evaluate((r) => { window.__report = r; }, report.join('\n')).catch(() => {}); };
  const wait = (p, ms) => p.waitForTimeout(ms);

  const catchGame = () => {
    const all = {};
    Object.defineProperty(window, 'DenteGames', { get: () => new Proxy(all, { set: (t, k, make) => { t[k] = (...a) => (window.G = make(...a)); return true; } }), set: () => {} });
  };
  const place = (p) => p.evaluate(() => { const b = G.kit.canvas.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, mode: G.kit.mode, stage: G.stage, time: G.kit.time, paused: G.kit.look.isPaused(), drawing: G.kit.look.isDrawing(), hidden: document.hidden, scroll: scrollY, seen: document.hasFocus() }; });

  const HANDS = {
    brushing: async (p, way, shot) => {
      let b = await place(p);
      await shot('paste');
      // the tube: press it, then along the bristles
      const spots = await p.evaluate(() => { const a = (x, y) => { const q = G.world.at(G.world.V(x, y, 0)); return [q.x, q.y]; }; return [[G.squeeze.p.x, G.squeeze.p.y + 5], [-8.6, 6 + 5], [9.4, 6 + 5]].map((q) => a(q[0], q[1])); });
      await p.mouse.move(b.x + spots[0][0], b.y + spots[0][1]); await p.mouse.down();
      for (let i = 1; i < 3; i += 1) await p.mouse.move(b.x + spots[i][0], b.y + spots[i][1], { steps: 14 });
      await p.mouse.up();
      let seen = -1, half = -1, x = 0, y = 0, down = false;
      const until = Date.now() + 170000;
      while (Date.now() < until) {
        const a = await p.evaluate(() => {
          const g = G, b = g.kit.canvas.getBoundingClientRect(), o = { mode: g.kit.mode, stage: g.stage, left: b.left, top: b.top, w: b.width, hx: g.hand.x, hy: g.hand.y, force: g.force, clean: g.mouth.active.filter((t) => t.ok).length / g.mouth.active.length };
          if (o.mode === 'brush') {
            const row = g.mouth.now, t = g.mouth.active.find((q) => !q.ok && row.some((k) => k.t === q)), ks = row.filter((k) => k.t === t);
            if (ks.length) { const n = Math.floor(g.kit.time * 1.6) % (ks.length * 3), k = ks[n % ks.length], s = [0.15, 0.5, 0.85][Math.floor(n / ks.length)], q = g.world.at(k.A.clone().lerp(k.B, s)); o.x = q.x; o.y = q.y; }
          }
          return o;
        });
        if (a.mode === 'ask' || a.mode === 'end') break;
        if (a.mode === 'card' && a.stage !== seen) { seen = a.stage; await wait(p, 500); await shot('card' + (seen + 1)); down = false; await p.mouse.up(); }
        if (a.mode !== 'brush') { if (down) { await p.mouse.up(); down = false; } await wait(p, 60); continue; }
        if (a.x === undefined) { await wait(p, 60); continue; }
        if (!down) { x = a.x; y = a.y; await p.mouse.move(a.left + x, a.top + y); await p.mouse.down(); down = true; }
        const gum = a.stage === 3, d = Math.hypot(a.x - x, a.y - y), most = gum && way !== 'hard' ? 7 : 60;
        if (gum && way === 'hard' && !(await p.evaluate(() => { window.rough = (window.rough || 0) + 1; return window.rough > 110; }))) { x = a.x + Math.sin(Date.now() / 80) * a.w * 0.35; y = a.y; } else if (d > 1) { const s = Math.min(1, most / d); x += (a.x - x) * s; y += (a.y - y) * s; }
        await p.mouse.move(a.left + x, a.top + y);
        if (a.clean > 0.4 && half !== a.stage) { half = a.stage; await shot('side' + (half + 1)); }
        await wait(p, 25);
      }
      if (down) await p.mouse.up();
      await wait(p, 400); await shot('ask');
      await p.locator(`[data-answer="${way === 'wrong' ? 'no' : 'yes'}"]`).click();
    },
  };
  HANDS.whitening = async (p, way, shot) => {
    for (let r = 0; r < 3; r += 1) {
      await p.waitForFunction((i) => G.stage === i && G.kit.mode === 'pick', r, { timeout: 12000 });
      await wait(p, 250); await shot('round' + (r + 1));
      const spots = await p.evaluate((bad) => { const b = G.kit.canvas.getBoundingClientRect(), made = G.cast.filter((t) => t.kind !== 'natural'); if (bad) made[0] = G.cast.find((t) => t.kind === 'natural'); return made.map((t) => { const a = G.middle(t); return [a.x + b.left, a.y + b.top]; }); }, way === 'bad' + (r + 1));
      for (const s of spots) { await p.mouse.click(s[0], s[1]); await wait(p, 60); }
      await p.locator('[data-act]').click();
      await p.waitForFunction(() => G.kit.mode === 'show', null, { timeout: 12000 });
      await wait(p, 700); await shot('answer' + (r + 1));
      await p.locator('[data-act]').click();
    }
  };
  HANDS.toothpaste = async (p, way, shot) => {
    for (let i = 0; i < 4; i += 1) {
      const ready = () => p.waitForFunction((n) => G.stage === n && G.kit.mode === 'squeeze', i, { timeout: 12000 });
      const squeeze = async (mm) => { const b = await place(p); await p.mouse.move(b.x + b.w * 0.5, b.y + b.h * 0.5); await p.mouse.down(); await p.waitForFunction((n) => G.paste >= n, mm, { timeout: 12000, polling: 'raf' }); await p.mouse.up(); };
      await ready(); await wait(p, 200); await shot('child' + (i + 1));
      if ((way === 'much-rice' && i === 2) || (way === 'much-pea' && i === 1)) { await squeeze(8.5); await wait(p, 300); await shot('much'); await ready(); }
      await squeeze(await p.evaluate(() => G.want().ideal - 0.4));
      await wait(p, 1200); await shot('good' + (i + 1));
    }
    await p.waitForFunction(() => G.kit.mode === 'ask', null, { timeout: 12000 });
    await wait(p, 200); await shot('ask');
    await p.locator(`[data-answer="${way === 'wrong' ? 'no' : 'yes'}"]`).click();
  };
  // which stars each way of playing must bring: exactly one is lost for each mistake
  const STARS = {
    brushing: { perfect: '111', hard: '101', wrong: '110' },
    whitening: { perfect: '111', bad1: '011', bad2: '101', bad3: '110' },
    toothpaste: { perfect: '111', 'much-rice': '011', 'much-pea': '101', wrong: '110' },
  };

  // two windows for each size: the long game in one, the two short ones after each other in the other; all still draw at full speed
  const LANES = [['brushing'], ['whitening', 'toothpaste']].map((l) => l.filter((k) => PLAY.kinds.includes(k))).filter((l) => l.length);
  await Promise.all(Object.entries(PLAY.sizes).flatMap(([name, [w, h]]) => LANES.map(async (lane) => { for (const kind of lane) {
    const ways = PLAY.ways || Object.keys(STARS[kind]), c = await page.context().browser().newContext({ viewport: { width: w, height: h }, hasTouch: w < 900, reducedMotion: PLAY.calm ? 'reduce' : 'no-preference' });
    const p = await c.newPage(), bad = [], asked = [];
    p.on('pageerror', (e) => bad.push(e.message + ' ' + (e.stack || '').slice(0, 200)));
    p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/font|preload|ERR_FAILED/.test(m.text())) bad.push(m.text().slice(0, 200)); });
    p.on('request', (r) => asked.push(r.url().split('/').pop()));
    await p.addInitScript(catchGame);
    await p.goto(HOME + PAGES[kind] + '/index.html');
    await wait(p, 500);
    const early = asked.filter((f) => /game-|three|toon|teeth|kids/.test(f) && /\.js/.test(f));
    await say(`${kind} ${name}: before the start button ${early.length ? 'FAIL ' + early.join(' ') : 'nothing of the game is fetched'}`);
    await p.locator('[data-start]').click();
    await p.waitForFunction(() => document.querySelector('.is-playing'), null, { timeout: 20000 });
    for (const way of ways) {                     // each way in the same page: played again without a reload
      const t = Date.now();
      const shot = async (n) => { if (PLAY.shots && way === ways[0]) await p.locator('[data-frame]').screenshot({ path: `${PLAY.shots}-${kind}-${name}-${n}.png` }); };
      await p.evaluate(() => { window.rough = 0; }); await wait(p, 300);
      try {
        await HANDS[kind](p, way, shot);
        await p.waitForFunction(() => G.kit.mode === 'end', null, { timeout: 15000 });
        await wait(p, 1500);
        const r = await p.evaluate(() => ({ stars: [...document.querySelectorAll('[data-star]')].map((e) => +e.classList.contains('is-ok')).join(''), rank: document.querySelector('[data-rank]').textContent, score: document.querySelector('[data-score]').textContent, geo: G.world.renderer.info.memory.geometries, tex: G.world.renderer.info.memory.textures }));
        await shot('end');
        await say(`${kind} ${name} ${way}: stars ${r.stars} rank ${r.rank} score ${r.score} in ${Math.round((Date.now() - t) / 1000)} s, memory ${r.geo}/${r.tex} ${r.stars === STARS[kind][way] ? 'PASS' : 'FAIL, should be ' + STARS[kind][way]}`);
        if (way !== ways[ways.length - 1]) await p.locator('[data-again]').click();
      } catch (e) { await say(`${kind} ${name} ${way}: FAIL ${e.message.slice(0, 200)} ${JSON.stringify(await place(p).catch(() => 0))}`); break; }
    }
    await say(`${kind} ${name}: ${bad.length ? 'errors ' + [...new Set(bad)].join(' | ') : 'no errors'}`);
    await c.close();
  } })));
  return report.join('\n');
}
