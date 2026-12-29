async (page) => {
  // P2-A5 (one repair from P2-A4): the toothpaste game while the paste comes out. For all four children and several frames: how much of the
  // face the tube covers, how much of the head stands behind the signs at the top, sampled during the whole squeeze. Preview build first.
  // Run: browser_run_code_unsafe, filename. Pictures go to for-claude/scratch/p2a5/paste-*.jpg.
  const SIZES = { w1920: [1920, 1080], w1440: [1440, 900], w1366: [1366, 680], w1024: [1024, 768], w820: [820, 1100], w390: [390, 844], land: [844, 390] };
  const browser = page.context().browser(), out = [];
  let bad = 0;
  const one = async (n) => {
    const [w, h] = SIZES[n], ctx = await browser.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage();
    p.on('pageerror', (e) => out.push(n + ' ERR ' + e.message));
    await p.addInitScript(() => {
      const all = {};
      Object.defineProperty(window, 'DenteGames', { get: () => new Proxy(all, { set: (t, k, make) => { t[k] = (...a) => (window.G = make(...a)); return true; } }), set: () => {} });
    });
    await p.goto('file:///C:/Users/hp/Desktop/dente%20web/dist/articles/baby-teeth-care/index.html');
    await p.locator('[data-start]').click();
    await p.waitForFunction(() => window.G && G.kit.mode === 'squeeze', null, { timeout: 60000 });
    // boxes in CSS pixels of the canvas: from the corner points of the shapes, so a little generous
    await p.evaluate(() => {
      const T = window.THREE, v = new T.Vector3();
      const box = (root, take) => { const b = [1e9, 1e9, -1e9, -1e9]; root.updateWorldMatrix(true, true); root.traverse((m) => { if (!m.isMesh || !m.visible || (take && !take(m))) return; const g = m.geometry.attributes.position; for (let i = 0; i < g.count; i += 3) { v.fromBufferAttribute(g, i).applyMatrix4(m.matrixWorld); const q = G.world.at(v); b[0] = Math.min(b[0], q.x); b[1] = Math.min(b[1], q.y); b[2] = Math.max(b[2], q.x); b[3] = Math.max(b[3], q.y); } }); return b.map(Math.round); };
      window.probe = () => {
        const kid = G.kids[G.stage], c = G.kit.canvas.getBoundingClientRect(), at = (s) => { const e = document.querySelector(s); if (!e || !e.offsetWidth) return null; const r = e.getBoundingClientRect(); return [r.left - c.left, r.top - c.top, r.right - c.left, r.bottom - c.top].map(Math.round); };
        const cross = (a, b) => (!a || !b ? 0 : Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])));
        // the face: where the two eyes, the mouth and the cheeks are (a ball of 0.17 round the middle of the head)
        const head = box(kid.head), mid = [(head[0] + head[2]) / 2, (head[1] + head[3]) / 2], hw = head[2] - head[0], hh = head[3] - head[1], face = [mid[0] - hw * 0.31, mid[1] - hh * 0.2, mid[0] + hw * 0.31, mid[1] + hh * 0.42].map(Math.round);
        const tube = box(G.tube.root), signs = ['.game__meter', '.game__tools', '.game__steps', '.game__goal'].map(at), area = (a) => (a[2] - a[0]) * (a[3] - a[1]);
        return { age: kid.age, paste: +G.paste.toFixed(1), head: head, face: face, tube: tube, size: [Math.round(c.width), Math.round(c.height)], tubeOnFace: +(cross(tube, face) / area(face)).toFixed(3), tubeOnHead: +(cross(tube, head) / area(head)).toFixed(3), signsOnFace: +(signs.reduce((s, r) => s + cross(r, face), 0) / area(face)).toFixed(3), signsOnHead: +(signs.reduce((s, r) => s + cross(r, head), 0) / area(head)).toFixed(3), signsOnTube: +(signs.slice(0, 3).reduce((s, r) => s + cross(r, tube), 0) / area(tube)).toFixed(3), headUp: head[1] };
      };
    });
    const c = p.locator('.game canvas').first(), b = await c.boundingBox();
    for (let k = 0; k < 4; k += 1) {
      await p.waitForFunction((i) => G.stage === i && G.kit.mode === 'squeeze', k, { timeout: 30000 });
      await p.waitForTimeout(500);
      const worst = { tubeOnFace: 0, tubeOnHead: 0, signsOnHead: 0, signsOnTube: 0, headUp: 1e9, faceAfter: 0 };
      const see = async (after) => { const q = await p.evaluate(() => window.probe()); if (after) worst.faceAfter = Math.max(worst.faceAfter, q.tubeOnFace, q.signsOnFace); else for (const x of Object.keys(worst)) if (x !== 'faceAfter') worst[x] = x === 'headUp' ? Math.min(worst[x], q[x]) : Math.max(worst[x], q[x]); return q; };
      await see();
      await p.mouse.move(b.x + b.width / 2, b.y + b.height * 0.6); await p.mouse.down();
      let q; const end = Date.now() + 9000;
      do { q = await see(); } while (Date.now() < end && q.paste < (q.age < 3 ? 2.4 : 6));
      await p.screenshot({ path: `for-claude/scratch/p2a5/paste-${n}-${q.age}.jpg`, type: 'jpeg', quality: 80, clip: { x: b.x, y: Math.max(0, b.y), width: b.width, height: Math.min(b.height, h - Math.max(0, b.y)) } });
      await p.mouse.up();
      for (let i = 0; i < 6; i += 1) { await p.waitForTimeout(120); await see(true); }
      const ok = worst.tubeOnFace <= 0.02 && worst.signsOnHead <= 0.005 && worst.signsOnTube <= 0.02 && worst.headUp >= 0 && worst.faceAfter === 0;
      if (!ok) bad += 1;
      out.push(`${ok ? 'PASS' : 'FAIL'} ${n} age ${q.age} ${JSON.stringify(worst)}`);
    }
    await ctx.close();
  };
  // three sizes side by side: about a minute instead of three
  const todo = Object.keys(SIZES), lane = async () => { for (let n = todo.shift(); n; n = todo.shift()) await one(n).catch((e) => { bad += 1; out.push('FAIL ' + n + ' ' + e.message.split('\n')[0]); }); };
  await Promise.all([lane(), lane(), lane()]);
  out.sort((a, b) => (a.slice(5) < b.slice(5) ? -1 : 1));
  return out.join('\n') + '\n' + (bad ? bad + ' FAIL' : 'all PASS');
}
