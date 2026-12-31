async (page) => {
  // P2-A8: does a hand or forearm of the girl go into her head, hair, tails, body or skirt, or a foot into the floor? Measured on the real
  // meshes, through every change of pose, with the pointer on several sides, and with quick presses at random moments.
  // Server: serve.mjs 8126 .   Output: the worst moments; a point counts when it lies more than a fifth of the arm's thickness inside.
  const ctx = await page.context().browser().newContext(), out = [], ORDER = ['cheer', 'brush', 'star', 'sit', 'shy', 'wave'];
  const work = async (part) => {
    const p = await ctx.newPage(); p.on('pageerror', (e) => out.push('ERROR ' + e.message));
    await p.goto('http://127.0.0.1:8126/for-claude/scripts/p2-a8-look.html');
    const r = await p.evaluate(([part, ORDER]) => {
      const f = friend('stripes', 80, 73), kid = f.kid, v = new THREE.Vector3(), inv = new THREE.Matrix4();
      // a mesh as columns of triangles along its own x: how many closed shapes hold this point
      const solid = (mesh) => {
        const g = mesh.geometry, P = g.attributes.position.array, I = g.index.array, N = 40, box = new THREE.Box3().setFromBufferAttribute(g.attributes.position), sy = N / (box.max.y - box.min.y), sz = N / (box.max.z - box.min.z), cells = Array.from({ length: N * N }, () => []);
        for (let t = 0; t < I.length; t += 3) {
          const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], y = [P[a + 1], P[b + 1], P[c + 1]], z = [P[a + 2], P[b + 2], P[c + 2]];
          const cl = (q) => Math.max(0, Math.min(N - 1, Math.floor(q))), y0 = cl((Math.min(...y) - box.min.y) * sy), y1 = cl((Math.max(...y) - box.min.y) * sy), z0 = cl((Math.min(...z) - box.min.z) * sz), z1 = cl((Math.max(...z) - box.min.z) * sz);
          for (let i = y0; i <= y1; i += 1) for (let j = z0; j <= z1; j += 1) cells[i * N + j].push(a, b, c);
        }
        return (q) => {
          inv.copy(mesh.matrixWorld).invert(); const o = v.copy(q).applyMatrix4(inv), X = o.x, Y = o.y + 1.3e-6, Z = o.z + 1.7e-6;
          if (Y < box.min.y || Y > box.max.y || Z < box.min.z || Z > box.max.z || X < box.min.x || X > box.max.x) return 0;
          const list = cells[Math.min(N - 1, Math.floor((Y - box.min.y) * sy)) * N + Math.min(N - 1, Math.floor((Z - box.min.z) * sz))]; let n = 0;
          for (let k = 0; k < list.length; k += 3) {
            const [a, b, c] = [list[k], list[k + 1], list[k + 2]], ay = P[a + 1] - Y, az = P[a + 2] - Z, by = P[b + 1] - Y, bz = P[b + 2] - Z, cy = P[c + 1] - Y, cz = P[c + 2] - Z;
            const w0 = by * cz - bz * cy, w1 = cy * az - cz * ay, w2 = ay * bz - az * by, s = w0 + w1 + w2;
            if (!((w0 >= 0 && w1 >= 0 && w2 >= 0) || (w0 <= 0 && w1 <= 0 && w2 <= 0)) || !s) continue;
            if ((P[a] * w0 + P[b] * w1 + P[c] * w2) / s > X) n += s > 0 ? 1 : -1;
          }
          return n;
        };
      };
      const meshes = (g) => { const l = []; g.traverse((m) => { if (m.isMesh && m.hull) l.push(m); }); return l; };
      const hip = kid.hip, things = { body: [hip.children[0]], skirt: [hip.children[1]], head: [kid.head.children[0]], hair: [kid.head.children[1]], tails: kid.tails.flatMap(meshes) };
      const tests = Object.entries(things).flatMap(([n, l]) => l.map((m) => [n, solid(m)])), arm = [];
      for (const s of [0.09, 0.115, 0.14, 0.158]) for (let a = 0; a < 8; a += 1) { const r = s > 0.15 ? 0.014 : 0.027; arm.push([Math.cos(a / 8 * 6.283) * r, -s, Math.sin(a / 8 * 6.283) * r]); }
      const worst = {}, q = new THREE.Vector3(), floor = { y: 9 }; let looked = 0;
      const look = (what) => {
        looked += 1; f.scene.updateMatrixWorld(true);
        kid.arms.forEach((g, i) => { const n = {}, c = g.arm.material.uniforms.uCurl.value, L = 0.15;
          arm.forEach(([x, y, z]) => { const s = -y, r = L / c, k = c * Math.min(s, L) / L, over = Math.max(0, s - L); q.set(x, -r * Math.sin(k) - over * Math.cos(k) + z * Math.sin(k), r * (1 - Math.cos(k)) + over * Math.sin(k) + z * Math.cos(k)).applyMatrix4(g.matrixWorld);
            tests.forEach(([name, t]) => { if (t(q) > 0) n[name] = (n[name] || 0) + 1; }); });
          Object.entries(n).forEach(([name, k]) => { const key = (i ? 'left ' : 'right ') + name; if (!worst[key]) worst[key] = { k: 0, n: 0, sum: 0 }; const w = worst[key]; w.n += 1; w.sum += k; if (k > w.k) { w.k = k; w.at = what; } }); });
        kid.legs.forEach((g) => { const P = g.leg.geometry.attributes.position.array, c = g.leg.material.uniforms.uCurl.value, L = 0.165; for (let j = 0; j < P.length; j += 21) { const s = -P[j + 1], z = P[j + 2]; let y = P[j + 1], zz = z; if (Math.abs(c) > 0.001 && s > 0) { const r = L / c, k = c * Math.min(s, L) / L, over = Math.max(0, s - L); y = -r * Math.sin(k) - over * Math.cos(k) + z * Math.sin(k); zz = r * (1 - Math.cos(k)) + over * Math.sin(k) + z * Math.cos(k); } q.set(P[j], y, zz).applyMatrix4(g.matrixWorld); if (q.y < floor.y) { floor.y = q.y; floor.at = what; } } });
      };
      let seed = 7 + part; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const run = (name, secs, mouse, tag) => { f.to(name); for (let i = 0; i < secs * 120; i += 1) { if (mouse) f.watch(mouse[0] * 80, mouse[1] * 73, 1, 1 / 120); else f.watch(0, 0, 0, 1 / 120); f.step(1 / 120); if (i % 4 === 0) look(tag + name + ' ' + (i / 120).toFixed(2) + ' ' + (mouse || 'alone')); } };
      if (part < 3) { const m = [[-0.6, 0.5], [0.5, -0.4], [1.6, 0.8]][part]; run('wave', 1, m, ''); ORDER.forEach((n) => run(n, 2.6, m, '> ')); ORDER.forEach((n) => run(n, 2.2, null, '> ')); }
      else for (let i = 0; i < 60; i += 1) run(ORDER[i % 6], 0.08 + rnd() * 0.75, rnd() < 0.6 ? [rnd() * 3 - 1, rnd() * 2 - 0.5] : null, 'quick > ');
      return { looked, worst, floor };
    }, [part, ORDER]);
    await p.close();
    out.push(`part ${part}: ${r.looked} moments, lowest foot ${r.floor.y.toFixed(4)} (${r.floor.at})\n` + Object.entries(r.worst).sort((a, b) => b[1].sum - a[1].sum).map(([k, w]) => `   ${k}: in ${w.n} moments, on average ${(w.sum / w.n).toFixed(1)} of 32 points, most ${w.k} at ${w.at}`).join('\n'));
  };
  await Promise.all([0, 1, 2, 3, 4].map(work));
  await ctx.close();
  return out.sort().join('\n');
}
