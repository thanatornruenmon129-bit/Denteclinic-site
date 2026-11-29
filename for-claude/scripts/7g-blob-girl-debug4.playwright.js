// Task 7G diagnostics, part 4 (not a check): try to catch a real bad frame. Fresh context per round, the check's own
// settle + TEXT_OFF + 3 full-page shots (no-op style tags between them, so the CSS state never changes). Any girl-box
// difference between the shots comes from the capture itself. Events and hero requests are logged per shot; the first
// bad frame per size is saved with its reference.
async (page) => {
  const BASE = 'http://127.0.0.1:8123/';
  const OUT = 'C:/Users/hp/Desktop/dente web/for-claude/screenshots/7g-debug/';
  const ROUNDS = 10;
  const browser = page.context().browser();
  const TEXT_OFF = '.hero, .hero * { color: transparent !important; -webkit-text-fill-color: transparent !important; text-shadow: none !important; } .hero svg { visibility: hidden !important; } .site-header, .action-bar { visibility: hidden !important; }';
  const out = [];
  const save = async (b64, name) => { const c = await browser.newContext({ viewport: { width: 800, height: 600 } }); const q = await c.newPage(); await q.setContent(`<html><body style="margin:0"><img id="i" src="data:image/png;base64,${b64}"></body></html>`); await q.evaluate(() => document.getElementById('i').decode()); await q.locator('#i').screenshot({ path: OUT + name }); await c.close(); };
  for (const [w, hgt] of [[740, 360], [390, 740]]) {
    let bad = 0, savedOne = false;
    for (let round = 1; round <= ROUNDS; round++) {
      const ctx = await browser.newContext({ viewport: { width: w, height: hgt }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
      const p = await ctx.newPage();
      await p.goto(BASE);
      await p.evaluate(async () => { await document.fonts.ready; for (const i of document.querySelectorAll('.hero img')) await i.decode().catch(() => {}); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 400)))); });
      await p.evaluate(() => { window.__ev = []; const img = document.querySelector('.hero .photo img:not([data-decor])'); img.addEventListener('load', () => window.__ev.push(`load:${img.currentSrc.split('/').pop()}`)); addEventListener('resize', () => window.__ev.push(`resize:${innerWidth}x${innerHeight}`)); });
      await p.addStyleTag({ content: TEXT_OFF }); await p.waitForTimeout(50);
      const b = await p.evaluate(() => { window.scrollTo(0, 0); const r = document.querySelector('.hero').getBoundingClientRect(); const g = document.querySelector('.hero .photo img:not([data-decor])').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, tall: r.bottom > innerHeight, girl: { x: g.left - r.left, y: g.top - r.top, w: g.width, h: g.height } }; });
      const shots = [];
      for (let i = 0; i < 3; i++) {
        await p.evaluate(() => { window.__ev.length = 0; });
        const buf = await p.screenshot({ clip: { x: b.x, y: b.y, width: b.w, height: b.h }, fullPage: b.tall });
        shots.push({ b64: buf.toString('base64'), ev: await p.evaluate(() => window.__ev.join(' ')) });
        await p.addStyleTag({ content: '.__noop7g { color: inherit; }' }); await p.waitForTimeout(50);
      }
      const d = await p.evaluate(async ({ list, girl, heroW }) => {
        const load = async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data }; };
        const I = []; for (const s of list) I.push(await load(s));
        const k = I[0].w / heroW, x0 = Math.floor(girl.x * k), y0 = Math.floor(girl.y * k), x1 = Math.ceil((girl.x + girl.w) * k), y1 = Math.min(I[0].h, Math.ceil((girl.y + girl.h) * k));
        const cmp = (A, B) => { let n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * A.w + x) * 4; if (Math.abs(A.d[i] - B.d[i]) + Math.abs(A.d[i + 1] - B.d[i + 1]) + Math.abs(A.d[i + 2] - B.d[i + 2]) > 6) n++; } return n; };
        return [cmp(I[0], I[1]), cmp(I[1], I[2]), cmp(I[0], I[2])];
      }, { list: shots.map((s) => s.b64), girl: b.girl, heroW: b.w });
      const isBad = d.some((n) => n > 0);
      if (isBad) bad++;
      out.push(`${w}x${hgt} round ${round}: girl-box diffs s1/s2 ${d[0]}, s2/s3 ${d[1]}, s1/s3 ${d[2]} | events: ${shots.map((s, i) => `s${i + 1}[${s.ev}]`).join(' ')}`);
      if (isBad && !savedOne) {
        for (let i = 0; i < 3; i++) await save(shots[i].b64, `part4-${w}x${hgt}-round${round}-s${i + 1}.png`);
        savedOne = true;
      }
      await ctx.close();
    }
    out.push(`${w}x${hgt}: ${bad}/${ROUNDS} rounds had a girl-box difference between identical-CSS full-page shots`);
  }
  return out.join('\n');
}
