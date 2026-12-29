async (page) => {
  // P2-A4: draws the still pictures of the article games from the games themselves:
  //   assets/img/game-<kind>-wide.webp, -tall.webp   what stands in the frame before the game starts, and without JavaScript (transparent
  //                                                  ground: the stripes are the frame's own, game.css)
  //   assets/img/card-<kind>-320, -640, -960.webp    the picture of the article on its cards: one subject, no words, with the ground
  // Run it after every change of a shape, a material or a child, then build again. Before: node build.mjs --preview.
  // Usage: browser_run_code_unsafe { filename: this file }
  const PAGES = { brushing: 'how-to-brush', whitening: 'before-whitening', toothpaste: 'baby-teeth-care' };
  const HOME = 'file:///C:/Users/hp/Desktop/dente%20web/dist/articles/', out = [];
  const LOOKS = {
    wide: { view: [1440, 900], draw: [960, 557, 3], sizes: [1440], low: 0.2, quality: 0.86, name: (k) => `game-${k}-wide` },
    tall: { view: [390, 844], draw: [360, 540, 4], sizes: [720], low: 0.36, quality: 0.84, name: (k) => `game-${k}-tall` },
    card: { view: [1440, 900], draw: [360, 270, 6], sizes: [960, 640, 320], low: 0, quality: 0.86, name: (k, w) => `card-${k}-${w}` },
  };
  await Promise.all(Object.entries(PAGES).map(async ([kind, slug]) => {
    for (const [look, L] of Object.entries(LOOKS)) {
      const c = await page.context().browser().newContext({ viewport: { width: L.view[0], height: L.view[1] } }), p = await c.newPage();
      p.on('pageerror', (e) => out.push(`${kind} ${look} ERROR ${e.message}`));
      // the game is made, but not started
      await p.addInitScript(() => { const all = {}; Object.defineProperty(window, 'DenteGames', { get: () => new Proxy(all, { set: (t, k, make) => { t[k] = (...a) => { window.G = make(...a); return { start: () => {}, close: G.close }; }; return true; } }), set: () => {} }); });
      await p.goto(`${HOME}${slug}/index.html`);
      await p.locator('[data-start]').click();
      await p.waitForFunction(() => window.G && document.querySelector('.is-playing'), null, { timeout: 20000 });
      await p.waitForTimeout(400);
      const files = await p.evaluate(([kind, look, L]) => {
        const g = window.G, w = g.world, V = w.V, [W, H, r] = L.draw;
        w.size(W, H, r);
        Object.assign(w.room, { left: 0, right: 0, top: 0, bottom: H * L.low });
        g.view();
        if (look === 'card') {
          if (kind === 'brushing') {                  // the brush at work on the upper teeth: clean behind it, plaque before it
            g.mouth.set('gum'); g.mouth.lower.g.visible = false;
            const row = g.mouth.now, k = row[2], h = g.mouth.hold(k, 0.35), n = g.mouth.active.indexOf(k.t);
            g.mouth.active.forEach((t, i) => { if (i < n) g.mouth.rinse(t); });
            g.brush.root.visible = true; g.brush.root.position.copy(h.p); g.brush.root.quaternion.copy(h.q); g.brush.side = h.side; g.brush.bend(0.1, 0.6);
            w.frame(V(h.p.x + 6, h.p.y - 3, h.p.z - 2), V(0.35, 0.1, 1), 42, 31.5, true);
          } else if (kind === 'whitening') {          // one crown keeps its colour between white teeth
            g.mouth.teeth.forEach((t) => { t.paint.uniforms.uStain.value = t.kind === 'natural' ? 0 : 0.95; });
            g.mouth.lower.g.visible = false;
            const t = g.mouth.upper.teeth[0], m = V(0, 0, 0).applyMatrix4(t.o.matrixWorld);
            w.frame(V(m.x + 3, m.y - 4.2, m.z), V(0.1, 0.02, 1), 32, 24, true);
          } else {                                    // the youngest is glad about a grain of paste
            g.kids.forEach((q) => { q.root.visible = false; });
            const q = g.kids[0], b = g.brush.root.position;
            g.stand(q, b.x + 5, -17, 0, 60); q.at({ mood: 'good', desk: 0.05 }, 0.32);
            g.dish.visible = false;
            w.frame(V(b.x + 2, 6.5, 0), V(-0.04, 0.5, 1), 70, 52.5, true);
          }
        }
        w.render(1, true);
        const all = w.renderer.domElement, copy = document.createElement('canvas');
        copy.width = all.width; copy.height = all.height;
        const cc = copy.getContext('2d');
        if (look === 'card') {                        // the stripes of the frame
          const S = kind === 'toothpaste' ? ['#F0A63A', '#FFBF4D', '#FFCB68', '#FFBF4D', '#F0A63A'] : ['#127A72', '#17A398', '#1FB3A6', '#17A398', '#127A72'], at = [0, 0.18, 0.46, 0.63, 0.84, 1.3], X = copy.width, Y = copy.height, lean = Y * 0.4;
          S.forEach((colour, i) => { const a = at[i] * (X + lean) - (i ? 0 : 9999), b = at[i + 1] * (X + lean); cc.fillStyle = colour; cc.beginPath(); cc.moveTo(a, 0); cc.lineTo(b + 2, 0); cc.lineTo(b - lean + 2, Y); cc.lineTo(a - lean, Y); cc.fill(); });
        }
        cc.drawImage(all, 0, 0);
        return L.sizes.map((x) => { const s = document.createElement('canvas'); s.width = x; s.height = Math.round(x * H / W); const q = s.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(copy, 0, 0, s.width, s.height); return [x, s.toDataURL('image/webp', L.quality)]; });
      }, [kind, look, { draw: L.draw, low: L.low, sizes: L.sizes, quality: L.quality }]);
      for (const [x, data] of files) {
        const name = L.name(kind, x), wait = p.waitForEvent('download');
        await p.evaluate(([d, n]) => { const a = document.createElement('a'); a.href = d; a.download = n; document.body.append(a); a.click(); }, [data, `${name}.webp`]);
        await (await wait).saveAs(`assets/img/${name}.webp`);
        out.push(`${name}: ${Math.round(data.length * 0.75 / 1024)} KB`);
      }
      await c.close();
    }
  }));
  return out.sort().join('\n');
}
