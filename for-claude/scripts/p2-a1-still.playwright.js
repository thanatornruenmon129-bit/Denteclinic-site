async (page) => {
  // P2-A1: draws the still picture of /services/braces/ from the model itself: first position, slider at 0, transparent ground, 1360 and 780 wide.
  // Run it after every change of the model, then build again. Servers: serve.mjs 8123 (dist/).
  // Usage: node build.mjs --preview, then browser_run_code_unsafe { filename: this file }; it writes assets/img/braces-model-*.webp
  const ctx = await page.context().browser().newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 }), p = await ctx.newPage(), out = [];
  p.on('pageerror', (e) => out.push('ERROR ' + e.message));
  await p.goto('http://127.0.0.1:8123/services/braces/index.html?still');
  await p.waitForSelector('.braces.is-live', { timeout: 20000 });
  for (const w of [1360, 780]) {
    const data = await p.evaluate((w) => {
      const b = document.querySelector('.braces').braces, big = document.createElement('canvas'), pen = b.pen;
      b.touch();
      Object.assign(b.now, { yaw: -26, pitch: 10, open: 5.5, t: 0, up: 0, down: 0 });
      pen.setPixelRatio(1); pen.setSize(w * 2, w * 1.6, false); b.camera.aspect = 1.25; b.camera.updateProjectionMatrix();
      b.place(); pen.render(b.scene.scene, b.camera);
      big.width = w; big.height = w * 0.8;                 // drawn at twice the size, then made smaller: clean edges
      const c = big.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(pen.domElement, 0, 0, w, w * 0.8);
      return big.toDataURL('image/webp', 0.86);
    }, w);
    const wait = p.waitForEvent('download');
    await p.evaluate(([d, n]) => { const a = document.createElement('a'); a.href = d; a.download = n; document.body.append(a); a.click(); }, [data, `braces-model-${w}.webp`]);
    await (await wait).saveAs(`assets/img/braces-model-${w}.webp`);
    out.push(`${w}: ${Math.round(data.length * 0.75 / 1024)} KB`);
  }
  await ctx.close();
  return out.join('\n');
}
