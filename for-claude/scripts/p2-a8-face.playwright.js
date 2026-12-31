async (page) => {
  // P2-A8: do arms, hands or the brush cover the girl's eyes or mouth? All six poses, the mouse at eight places round her (close and far) and
  // away. Every moment is drawn with and without arms and brush, with eyes and mouth as plain colours. Printed: the smallest gap between an arm
  // and her right eye, left eye, mouth, in % of her height (1 % is about 3 px on a wide screen); a minus and the share when something is covered.
  // On purpose before the mouth: the brush (pose brush, and her hand on its way down after it); after "shy" the hands start beside the mouth.
  // Longer than the longest round of a pose (6.4 s). The poses run side by side.  Server: serve.mjs 8126 .   Pictures: for-claude/scratch/p2-a8b/face-<pose>.png (eight places, the middle one: mouse away).
  const ctx = await page.context().browser().newContext(), out = [], ORDER = ['cheer', 'brush', 'star', 'sit', 'shy', 'wave'], NEED = (pose) => (pose === 'brush' ? [0, 0, -100] : pose === 'shy' ? [1.5, 1.5, 0] : [1.5, 1.5, 0.8]);   // the chin is 1 % under the mouth: sleeves may be there; the brush lies right under the eye, never on it; shy hands are at the mouth, not on it
  const NAMES = ['right', 'lower right', 'below', 'lower left', 'left', 'upper left', 'above', 'upper right'];
  let bad = 0; const began = Date.now();
  const one = async (pose) => {
    const p = await ctx.newPage(), before = ORDER[(ORDER.indexOf(pose) + 5) % 6]; p.on('pageerror', (e) => { bad += 1; out.push('ERROR ' + e.message); });
    await p.goto('http://127.0.0.1:8126/for-claude/scripts/p2-a8-look.html');
    const r = await p.evaluate(([pose, before, NAMES]) => {
      const W = 360, H = 329, f = friend('stripes', W, H), kid = f.kid, face = kid.head.children.find((m) => m.isMesh && m.material.map), real = face.material.map, high = H / 1.62 / 100;
      f.paper.setPixelRatio(1); f.scene.traverse((o) => { if (o.isLight) o.castShadow = false; });
      const c = document.createElement('canvas'), x = c.getContext('2d'), S = c.width = c.height = 512, k = S / DenteKids.FACE, X = (v) => (v + DenteKids.FACE / 2) * k, Y = (v) => (DenteKids.FACE / 2 - (v - DenteKids.MIDDLE)) * k;
      const spot = (px, py, rx, ry, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(X(px), Y(py), rx * k, ry * k, 0, 0, 7); x.fill(); };
      spot(-0.09, -0.045, 0.042, 0.054, '#00FF00'); spot(0.09, -0.045, 0.042, 0.054, '#0000FF'); spot(0, -0.112, 0.034, 0.026, '#FF00FF');
      const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false;
      const read = document.createElement('canvas'), rx = read.getContext('2d', { willReadFrequently: true }); read.width = W; read.height = H;
      const shot = () => { f.draw(); rx.clearRect(0, 0, W, H); rx.drawImage(f.paper.domElement, 0, 0, W, H); return rx.getImageData(0, 0, W, H).data; }, hide = [...kid.arms, f.parts.tool, f.parts.bubbles];
      const look = () => {
        const was = hide.map((g) => g.visible); face.material.map = map; const a = shot(); hide.forEach((g) => { g.visible = false; }); const b = shot(); hide.forEach((g, i) => { g.visible = was[i]; }); face.material.map = real;
        const spots = [[], [], []], arm = [], under = [0, 0, 0];
        for (let i = 0; i < a.length; i += 4) {
          const [q, g, e] = [b[i], b[i + 1], b[i + 2]], n = g > 200 && q < 60 && e < 60 ? 0 : e > 200 && q < 60 && g < 60 ? 1 : q > 200 && e > 200 && g < 60 ? 2 : -1, on = Math.abs(a[i] - q) + Math.abs(a[i + 1] - g) + Math.abs(a[i + 2] - e) + Math.abs(a[i + 3] - b[i + 3]) > 40, px = i / 4 % W, py = Math.floor(i / 4 / W);
          if (n >= 0) { spots[n].push(px, py); if (on) under[n] += 1; }
          if (on) arm.push(px, py);
        }
        return spots.map((s, n) => { if (s.length < 24 || !arm.length) return 99; if (under[n]) return -100 * under[n] / (s.length / 2); let d = 1e9; for (let i = 0; i < s.length; i += 2) for (let j = 0; j < arm.length; j += 2) { const u = s[i] - arm[j], v = s[i + 1] - arm[j + 1], w = u * u + v * v; if (w < d) d = w; } return (Math.sqrt(d) - 1) / high; });
      };
      const rows = [], places = [[null, 'away'], ...[0.25, 0.8].flatMap((far) => NAMES.map((n, i) => [[0.5 + far * Math.cos(i * Math.PI / 4), 0.5 + far * 1.094 * Math.sin(i * Math.PI / 4)], `${n}${far < 0.3 ? ', close' : ''}`]))];
      for (const [m, name] of places) {
        const row = { name, on: [99, 99, 99], way: [99, 99, 99], at: [0, 0, 0] }, run = (n, secs, see) => { f.to(n); for (let i = 0; i < secs * 90; i += 1) { if (m) f.watch(m[0] * W, m[1] * H, 1, 1 / 90); else f.watch(0, 0, 0, 1 / 90); f.step(1 / 90); if (see && i % 9 === 0) { const t = i / 90, to = t < 0.8 ? row.way : row.on; look().forEach((q, j) => { if (q < to[j]) { to[j] = q; if (t >= 0.8) row.at[j] = t; } }); } } };
        run(before, 1.2, false); run(pose, 6.6, true); rows.push(row);
      }
      return rows;
    }, [pose, before, NAMES]);
    const need = NEED(pose), way = ['star', 'brush', 'wave'].includes(pose) ? 2 : 3, pc = (v) => v.map((q) => (q > 90 ? '  -' : q.toFixed(1)).padStart(6)).join('');
    for (const w of r) { w.ok = w.on.every((v, i) => v >= need[i]) && Math.min(...w.way.slice(0, way)) >= 0; if (!w.ok) bad += 1; }
    out.push(`${pose}: gap to her right eye, left eye, mouth (in the pose | in the first 0.8 s | when smallest)\n` + r.map((w) => `   ${w.ok ? 'PASS' : 'FAIL'} ${w.name.padEnd(19)}${pc(w.on)} |${pc(w.way)} | ${w.at.map((t) => t.toFixed(1)).join(' ')}`).join('\n'));
    const url = await p.evaluate(([pose, before]) => {
      const at = { cheer: 2.9, brush: 1.6, star: 2.2, sit: 1.8, shy: 3.2, wave: 1.9 }[pose], grid = [5, 6, 7, 4, null, 0, 3, 2, 1];
      return sheet(grid.map((i) => ({ pose, from: before, before: 1.2, at, look: i === null ? undefined : [0.5 + 0.8 * Math.cos(i * Math.PI / 4), 0.5 + 0.88 * Math.sin(i * Math.PI / 4)], zoom: 1.25, y: 0.45 })), 420, 3, { line: 0.0062 });
    }, [pose, before]);
    const wait = p.waitForEvent('download'); await p.evaluate(([d, n]) => { const a = document.createElement('a'); a.href = d; a.download = n; document.body.append(a); a.click(); }, [url, pose + '.png']);
    await (await wait).saveAs(`for-claude/scratch/p2-a8b/face-${pose}.png`); await p.close();
  };
  await Promise.all(ORDER.map((j) => one(j).catch((e) => { bad += 1; out.push(`FAIL ${j}: ${e.message.slice(0, 400)}`); })));
  await ctx.close();
  return `${bad} FAIL, ${Math.round((Date.now() - began) / 1000)} s\n` + out.sort().join('\n');
}
