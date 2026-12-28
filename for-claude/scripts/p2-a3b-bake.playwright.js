async (page) => {
  // P2-A3b: draws the toy blocks round the kids corner on /about/ in two sizes and saves them with their places in for-claude/scratch/a3b/.
  // Then run: python for-claude/scripts/make-kids-blocks.py (it writes assets/img/kids-blocks-*.webp and templates/partials/kids-blocks.html).
  // Server: node for-claude/scripts/serve.mjs 8126 .
  // The line: as thick on the page as in the room, about one point. 216 points a unit for wide screens, 108 with a thicker line for phones.
  const ctx = await page.context().browser().newContext(), p = await ctx.newPage(), out = [];
  p.on('pageerror', (e) => out.push('ERROR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) out.push(m.text().slice(0, 300)); });
  await p.goto('http://127.0.0.1:8126/for-claude/scripts/p2-a3b-look.html');
  const save = async (href, name) => { const wait = p.waitForEvent('download'); await p.evaluate(([d, n]) => { const a = document.createElement('a'); a.href = d; a.download = n; document.body.append(a); a.click(); }, [href, name]); await (await wait).saveAs(`for-claude/scratch/a3b/${name}`); };
  let first = '';
  for (const [name, unit, wide] of [['wide', 216, 0.0095], ['small', 108, 0.02]]) {
    const b = await p.evaluate((o) => window.bake(o), { unit, wide, width: 8 }), places = JSON.stringify(b.items.map((i) => [i.id, i.box, i.at.map((v) => v / unit), (i.dark || []).map((v) => v / unit)]));
    if (first && first !== places) out.push('ERROR: the two sizes have different places');
    first = first || places;
    await save(b.data, `blocks-${name}.png`);
    delete b.data;
    if (name === 'wide') await save('data:application/json,' + encodeURIComponent(JSON.stringify(b, null, 1)), 'blocks.json');
    out.push(`${name}: ${b.w} x ${b.h}`);
  }
  await ctx.close();
  return out.join('\n');
}
