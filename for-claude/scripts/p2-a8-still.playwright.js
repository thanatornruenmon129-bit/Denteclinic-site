async (page) => {
  // P2-A8: draws the still pictures of /services/pediatric-dentistry/ (transparent ground) into assets/img/kids-care-*.webp.
  // Server: node for-claude/scripts/serve.mjs 8126 .   After a change of a child, a pose or the brush; then the build again.
  const HERO = [1140, 1042, 1.62], LIST = [600, 600, 1.2], out = [];
  const WANT = [
    ['kids-care-wave-1140', 'stripes', 'wave', 1, HERO], ['kids-care-wave-640', 'stripes', 'wave', 1, HERO, 640], ['kids-care-cheer', 'stripes', 'cheer', 0.4, HERO], ['kids-care-brush', 'stripes', 'brush', 1.25, HERO],
    ['kids-care-star', 'stripes', 'star', 1.6, HERO], ['kids-care-sit', 'stripes', 'sit', 1.6, HERO], ['kids-care-shy', 'stripes', 'shy', 1.3, HERO],
    ['kids-care-hat', 'hat', 'wave', 0.9, LIST], ['kids-care-dungarees', 'dungarees', 'ache', 1.4, LIST], ['kids-care-bow', 'bow', 'brush', 1.25, LIST], ['kids-care-stripes', 'stripes', 'cheer', 2.5, LIST],
    ['kids-care-hat-sits', 'hat', 'sit', 1.5, LIST], ['kids-care-shy-bow', 'bow', 'shy', 1.3, [760, 760, 1.2]],
  ];
  const ctx = await page.context().browser().newContext(), p = await ctx.newPage();
  p.on('pageerror', (e) => out.push('ERROR ' + e.message));
  await p.goto('http://127.0.0.1:8126/for-claude/scripts/p2-a8-look.html');
  for (const [file, name, pose, at, [w, h, tall], to] of WANT) {
    const data = await p.evaluate(async ([name, pose, at, w, h, tall, to]) => {
      const f = DenteKidsFriend.create(THREE, document.createElement('canvas'), { name, pose, tall, keep: true, shadow: 2048, line: tall > 1.5 ? 0.0062 : 0.0058 });
      f.size(w / 2, h / 2, 4);                       // drawn twice as large, then made smaller: soft edges
      f.settle(pose, at); f.draw();
      const c = document.createElement('canvas'); c.width = to || w; c.height = Math.round(h * c.width / w);
      const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(f.paper.domElement, 0, 0, c.width, c.height);
      f.paper.dispose(); f.paper.forceContextLoss();
      return c.toDataURL('image/webp', 0.86);
    }, [name, pose, at, w, h, tall, to]);
    const wait = p.waitForEvent('download');
    await p.evaluate(([d, n]) => { const a = document.createElement('a'); a.href = d; a.download = n; document.body.append(a); a.click(); }, [data, file + '.webp']);
    await (await wait).saveAs(`assets/img/${file}.webp`);
    out.push(`${file} ${(data.length * 0.75 / 1024).toFixed(1)} KB`);
  }
  await ctx.close();
  return out.join('\n');
}
