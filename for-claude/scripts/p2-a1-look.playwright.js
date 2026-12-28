async (page) => {
  // P2-A1: a set of large pictures of the model into for-claude/screenshots/p2-a1-*.png (serve.mjs 8123 "." must run at 8126)
  const dir = 'for-claude/screenshots/p2-a1-', out = [];
  await page.setViewportSize({ width: 1200, height: 900 });
  page.on('pageerror', (e) => out.push('ERROR ' + e.message)); page.on('console', (m) => { if (m.type() !== 'log') out.push(m.type() + ' ' + m.text().slice(0, 300)); });
  await page.goto('http://127.0.0.1:8126/for-claude/scripts/p2-a1-look.html');
  await page.waitForFunction(() => window.built);
  const set = {
    'front-0': { t: 0 }, 'front-50': { t: 0.5 }, 'front-100': { t: 1 }, 'side-left': { t: 0, yaw: 82, open: 4 }, 'side-right': { t: 0, yaw: -82, open: 4 },
    above: { t: 0, pitch: 62, hide: 'upper' }, below: { t: 0, pitch: -62, hide: 'lower' }, 'above-100': { t: 1, pitch: 62, hide: 'upper' }, 'below-100': { t: 1, pitch: -62, hide: 'lower' },
    'close-0': { t: 0, yaw: -20, open: 3, dist: 62, at: [2, 3, 0], pitch: 4 }, 'close-100': { t: 1, yaw: -20, open: 3, dist: 62, at: [2, 3, 0], pitch: 4 },
    'bite-100': { t: 1, open: 0, yaw: -14, pitch: 4 }, back: { t: 0, yaw: 158, pitch: 24 },
  };
  for (const [k, v] of Object.entries(set)) { const ms = await page.evaluate((o) => window.look && look(o), v); await page.screenshot({ path: dir + k + '.png' }); out.push(k + ' ' + ms + 'ms'); }
  out.push('built ' + await page.evaluate(() => window.built));
  return out.join('\n');
}
