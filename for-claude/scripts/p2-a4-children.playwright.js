async (page) => {
  // P2-A4: the four children of the toothpaste game alone: from the front, three-quarter, side and back, and each in the three moods. Needs no server.
  const p = await page.context().newPage(), out = [], D = 'for-claude/screenshots/p2-a4-child-';
  p.on('pageerror', (e) => out.push('ERROR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') out.push(m.text().slice(0, 300)); });
  await p.setViewportSize({ width: 1900, height: 1240 });
  await p.goto('file:///C:/Users/hp/Desktop/dente%20web/for-claude/scripts/p2-a4-look.html');
  const shot = async (name, o) => { out.push(name + ' ' + await p.evaluate((q) => look(q), o)); await p.locator('#c').screenshot({ path: D + name + '.png' }); };
  for (const who of [1, 2, 3, 4]) {
    await shot(who + '-turn', { who: [who], views: [0, 38, 90, 180], w: 460, h: 600 });
    await shot(who + '-moods', { who: [who], moods: ['wait', 'good', 'much'], views: [0], w: 460, h: 600, at: 0.52, time: 0.62, state: who < 3 ? { look: [-14, -8], near: 0.5 } : { look: [-14, -8], near: 0.5 } });
  }
  await shot('all', { who: [1, 2, 3, 4], w: 460, h: 600 });
  await p.close(); return out.join('\n');
}
