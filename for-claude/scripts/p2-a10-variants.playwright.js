async (page) => {
  // P2-A10: /services/braces/ and /services/crowns/ with 1 to 5 entries, long lines, missing parts, hygiene text and the switch off, at four sizes, plus 200 % text.
  // First node for-claude/scripts/p2-a10-variants.mjs, then serve.mjs 8128 for-claude/scratch/p2-a10/variants. Pictures: for-claude/scratch/p2-a10/shots/
  const browser = page.context().browser(), out = [];
  const only = (await (await page.context().request.get('http://127.0.0.1:8123/for-claude/scratch/p2-a10/only.txt')).text()).trim(), ids = ['braces', 'crowns'].filter((i) => !/^(braces|crowns)$/.test(only) || i === only);
  const jobs = ids.flatMap((id) => ['off', 'v2', 'v3', 'v5', 'v0', 'vsteps0'].filter((n) => id === 'braces' || n !== 'off').flatMap((name) => [[320, 640], [390, 844], [820, 1180], [1366, 768], [390, 844, 1], [1366, 768, 1]].map((s) => [id, name, ...s])));
  const one = async ([id, name, w, h, big]) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage(); p.on('pageerror', (e) => out.push(`FAIL ${name} ${e.message}`));
    await p.goto(`http://127.0.0.1:8128/${name}/services/${id}/index.html`); if (big) await p.addStyleTag({ content: 'html{font-size:200% !important}' });
    await p.evaluate(async () => { window.dispatchEvent(new Event('scroll')); document.querySelectorAll('.paper-body img').forEach((i) => { i.loading = 'eager'; }); await document.fonts.ready; await new Promise((r) => setTimeout(r, 300)); });
    const m = await p.evaluate(() => {
      const de = document.documentElement, bad = [], rows = new Map();
      const all = [...document.querySelectorAll('.tooth')].map((t) => ({ y: Math.round(t.getBoundingClientRect().top), x: t.getBoundingClientRect().left, wire: getComputedStyle(t.querySelector('.tooth__wire')).display !== 'none' }));
      all.forEach((t) => rows.set(t.y, [...(rows.get(t.y) ?? []), t]));
      for (const r of rows.values()) if (r.filter((t) => t.wire).length !== 1) bad.push(`a row has ${r.filter((t) => t.wire).length} wires`);
      for (const e of document.querySelectorAll('.paper-body :is(p, li > span)')) { const r = document.createRange(); r.selectNodeContents(e); const t = e.closest('li, .paper-slip'); if (t) t.style.rotate = 'none'; const b = e.getBoundingClientRect(); if ([...r.getClientRects()].some((q) => q.width && q.right > b.right + 1.5)) bad.push(`text past its box: ${e.textContent.slice(0, 20)}`); if (t) t.style.rotate = ''; }
      return { wide: de.scrollWidth - de.clientWidth, bad, rows: [...rows.values()].map((r) => r.length).join('+'), buttons: document.querySelectorAll('[data-colour]').length, hidden: document.querySelectorAll('.tooth__pic[hidden]').length, heads: document.querySelectorAll('.paper-body h2').length };
    });
    const wrong = m.wide > 0 || m.bad.length || (id === 'crowns' ? m.buttons : name === 'off' ? m.buttons || m.hidden : m.buttons !== 5);
    out.push(`${wrong ? 'FAIL' : 'PASS'} ${id} ${name} ${w}${big ? ' 200%' : ''}: rows ${m.rows || '-'}, buttons ${m.buttons}, waiting pictures ${m.hidden}, headings ${m.heads}, sideways ${m.wide} ${m.bad.join(' | ')}`);
    const clip = await p.evaluate(() => { const b = document.querySelector('.paper-body').getBoundingClientRect(); return { x: 0, y: b.top + scrollY, width: innerWidth, height: b.height }; });
    await p.addStyleTag({ content: '.action-bar,.site-header{visibility:hidden}' });
    await p.screenshot({ path: `for-claude/scratch/p2-a10/shots/${id === 'crowns' ? 'crowns-' : ''}${name}-${w}${big ? '-big' : ''}.png`, clip, fullPage: true }); await ctx.close();
  };
  const lane = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await one(j); };
  await Promise.all([lane(), lane(), lane(), lane()]);
  return out.sort().join('\n');
}
