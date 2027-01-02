async (page) => {
  // P2-A10: writes the pictures of /services/crowns/: the still picture of the model at the top (?still, 1360 and 780 wide) and the six pictures below the
  // header (p2-a10-toys.html). Run it after every change of toy-shapes.js, toy-look.js or the first position in toy-stage.js, then build again.
  // First node build.mjs --preview; server: serve.mjs 8123 (dist/). One name in for-claude/scratch/p2-a10/pictures.txt makes that one only.
  const ctx = await page.context().browser().newContext({ viewport: { width: 1440, height: 1000 } }), p = await ctx.newPage(), out = [];
  p.on('pageerror', (e) => out.push('ERROR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') out.push('console ' + m.text()); });
  const save = async (data, name) => { const wait = p.waitForEvent('download'); await p.evaluate(([d, n]) => { const a = document.createElement('a'); a.href = d; a.download = n; document.body.append(a); a.click(); }, [data, name]); await (await wait).saveAs(`assets/img/${name}`); return `${name} ${Math.round(data.length * 0.75 / 1024)} KB`; };
  const PICTURES = {
    'crowns-broken': { w: 900, h: 500, high: 16.2, cy: 3.5, line: 0.17, teeth: [{ m: 'broken', x: -6.9, ry: -18, rz: 3 }, { m: 'broken', x: 6.9, ry: 152, rz: -3 }] },
    'crowns-prepared': { w: 900, h: 500, high: 15.4, cy: 3.1, line: 0.17, teeth: [{ m: 'stump', x: -6.6, ry: -14, gleam: false }, { m: 'crown', x: 6.5, y: -2.6, ry: 16, rz: -9 }] },
    'crowns-step-1': { w: 640, h: 560, high: 19.6, cy: 3.3, line: 0.19, teeth: [{ m: 'broken', x: -3.9, ry: -18 }, { m: 'crown', s: 0.52, x: 5.9, y: 5.1, ry: -14, tint: '#FFDD9C' }, { m: 'crown', s: 0.52, x: 6.5, y: 0.3, ry: -14, tint: '#FFEFD0' }, { m: 'crown', s: 0.52, x: 5.9, y: -4.5, ry: -14 }] },
    'crowns-step-2': { w: 640, h: 560, high: 21.8, cy: 2.3, line: 0.21, teeth: [{ m: 'stump', x: -5.9, ry: -14, gleam: false }, { m: 'stump', x: 6, ry: 14, tint: '#FFAE62', gleam: false }] },
    'crowns-step-3': { w: 640, h: 560, high: 22.4, cy: 5.3, line: 0.21, teeth: [{ m: 'stump', y: -1.9, ry: -14, gleam: false }, { m: 'crown', y: 4.9, ry: -14 }] },
    'crowns-feel': { w: 1040, h: 600, high: 16.8, cy: 3.4, line: 0.17, teeth: [{ m: 'stump', ry: -14, gleam: false }, { m: 'crown', ry: -14 }] },
  };
  await p.goto('http://127.0.0.1:8123/for-claude/scripts/p2-a10-toys.html'); const only = (await p.evaluate(async () => { const r = await fetch('/for-claude/scratch/p2-a10/pictures.txt'); return r.ok ? r.text() : ''; }).catch(() => '')).trim();
  await p.evaluate(() => boot());
  for (const [name, o] of Object.entries(PICTURES)) { if (only && !name.includes(only)) continue; const r = await p.evaluate((q) => picture(q), o); out.push(`${await save(r.data, `${name}.webp`)}, teeth fill ${r.box[2] - r.box[0]} x ${r.box[3] - r.box[1]} % (from ${r.box[0]}, ${r.box[1]})`); }
  if (!only || only === 'model') {
    await p.goto('http://127.0.0.1:8123/services/crowns/index.html?still'); await p.waitForSelector('.toy.is-live', { timeout: 30000 });
    for (const w of [1360, 780]) out.push(await save(await p.evaluate((w) => {
      const t = document.querySelector('.toy').toy, big = document.createElement('canvas'); Object.assign(t.now, { yaw: -0.35, tip: 0, side: 0 });
      t.pen.setPixelRatio(1); t.pen.setSize(w * 2, w * 1.5, false); t.camera.aspect = 4 / 3; t.camera.updateProjectionMatrix(); t.draw();
      big.width = w; big.height = w * 0.75; const c = big.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(t.pen.domElement, 0, 0, w, w * 0.75); return big.toDataURL('image/webp', 0.88);   // drawn at twice the size, then made smaller: clean edges
    }, w), `crowns-model-${w}.webp`));
  }
  await ctx.close(); return out.join('\n');
}
