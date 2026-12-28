async (page) => {
  // P2-A3: draws the still picture of the kids corner on /about/ from the scene itself: first position, transparent ground, 1360 and 780 wide.
  // Run it after every change of the children or the room, then build again. Server: serve.mjs 8123 (dist/).
  // Usage: node build.mjs --preview, then browser_run_code_unsafe { filename: this file }; it writes assets/img/kids-corner-*.webp
  const ctx = await page.context().browser().newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2, reducedMotion: 'no-preference' }), p = await ctx.newPage(), out = [];
  p.on('pageerror', (e) => out.push('ERROR ' + e.message)); p.on('console', (m) => { if (m.type() !== 'log') out.push(m.type() + ' ' + m.text().slice(0, 300)); });
  await p.goto('http://127.0.0.1:8123/about/index.html?still');
  await p.evaluate(() => document.querySelector('[data-kids]').scrollIntoView({ block: 'center' }));
  await p.waitForSelector('.kids.is-live', { timeout: 30000 });
  await p.waitForTimeout(600);                        // the font of the sign
  for (const w of [1360, 780]) {
    const data = await p.evaluate((w) => {
      const k = document.querySelector('[data-kids]').kids, big = document.createElement('canvas'), h = Math.round(w * 0.85);
      k.pen.setPixelRatio(1); k.pen.setSize(w * 2, h * 2, false); k.camera.aspect = w / h; k.camera.updateProjectionMatrix(); k.now.yaw = 45; k.place(); k.play.pen.fit(k.camera, h, 0.9);
      if (w === 1360) { k.play.begin(); for (let i = 0; i < 24; i += 1) k.play.step(1 / 60, k.camera); k.play.kids.forEach((c) => c.model.express({ eyes: 1, mouth: 'open' })); }
      k.pen.render(k.play.scene, k.camera);
      big.width = w; big.height = h;                   // drawn at twice the size, then made smaller: clean edges
      const c = big.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(k.pen.domElement, 0, 0, w, h);
      return big.toDataURL('image/webp', w === 780 ? 0.5 : 0.86);
    }, w);
    const wait = p.waitForEvent('download');
    await p.evaluate(([d, n]) => { const a = document.createElement('a'); a.href = d; a.download = n; document.body.append(a); a.click(); }, [data, `kids-corner-${w}.webp`]);
    await (await wait).saveAs(`assets/img/kids-corner-${w}.webp`);
    out.push(`${w}: ${Math.round(data.length * 0.75 / 1024)} KB`);
  }
  await ctx.close();
  return out.join('\n');
}
