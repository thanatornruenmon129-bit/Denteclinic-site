async (page) => {
  // P2-A3: four minutes of play, stepped as fast as it goes: do the children keep apart from the boy with the car, does everyone get where they go? Server 8123.
  const c = await page.context().browser().newContext({ viewport: { width: 1000, height: 900 }, reducedMotion: 'no-preference' }), p = await c.newPage(), err = [];
  p.on('pageerror', (e) => err.push(e.message));
  await p.goto('http://127.0.0.1:8123/about/index.html?still'); await p.evaluate(() => document.querySelector('.kids__view').scrollIntoView({ block: 'center' })); await p.waitForSelector('.kids.is-live', { timeout: 30000 });
  const r = await p.evaluate(() => {
    const k = document.querySelector('[data-kids]').kids, play = k.play, inside = {}, stay = {}, still = {}; let near = 9, longest = 0;
    play.begin();
    for (let i = 0; i < 60 * 240; i += 1) {
      if (i % 1500 === 700) play.send();
      play.step(1 / 60, k.camera);
      const m = play.by.dungarees;
      for (const x of play.kids) {
        stay[x.name] = x.mode === still[x.name] && x.mode === 'walk' ? (stay[x.name] || 0) + 1 : 0; still[x.name] = x.mode; longest = Math.max(longest, stay[x.name]);
        if (x === m || m.mode !== 'crawl' || x.y > 0.3 || x.mode === 'ride') continue;
        const d = Math.hypot(x.x - m.x, x.z - m.z); near = Math.min(near, d); if (d < 0.3) inside[`${x.name} ${x.mode}`] = (inside[`${x.name} ${x.mode}`] || 0) + 1;
      }
    }
    return { near, inside, longest: longest / 60, slides: play.kids.map((x) => `${x.name} ${x.slides || 0}`).join(', ') };
  });
  await c.close();
  const frames = Object.values(r.inside).reduce((a, v) => a + v, 0);
  return `${frames < 60 && r.longest < 12 && !err.length ? 'PASS' : 'FAIL'} 240 s: closest to the boy ${r.near.toFixed(2)}, under 0.30 in ${frames} of 14400 pictures ${JSON.stringify(r.inside)}; longest walk ${r.longest.toFixed(1)} s; slides ${r.slides} ${err.join()}`;
}
