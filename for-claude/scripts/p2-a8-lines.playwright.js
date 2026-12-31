async (page) => {
  // P2-A8: how the Thai texts of /services/pediatric-dentistry/ really break on phones: every text that needs more than one line, line by line
  // ("a / b"), answers opened. FAIL: the first label is not "เด็กที่มาหา / หมอฟันครั้งแรก", a listed phrase is cut in two, or text leaves the screen.
  // Server: serve.mjs 8123 (dist/).
  const browser = page.context().browser(), out = [], WIDTHS = [320, 360, 390, 430], KEEP = ['เมื่อไหร่', 'เท่าไหร่', 'เด็กที่มาหา', 'หมอฟันครั้งแรก', 'หมอฟัน', 'ปวดฟัน', 'ซ้อนเก', 'อ้าปาก', 'ผู้ปกครอง', 'การแปรงฟัน', 'ผลตรวจ', 'การรักษา', 'ฟันน้ำนม', 'ยาสีฟัน', 'ฟลูออไรด์', 'ทันตแพทย์'];
  let bad = 0;
  await Promise.all(WIDTHS.map(async (w) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await ctx.newPage();
    await p.goto('http://127.0.0.1:8123/services/pediatric-dentistry/index.html');
    const r = await p.evaluate(async () => {
      document.querySelectorAll('details').forEach((d) => { d.open = true; }); await document.fonts.ready; await new Promise((q) => setTimeout(q, 700));
      const got = [];
      for (const e of document.querySelectorAll('main h1, main h2, .page-header__sub, .kid__say, .care-who__name, .care-road__text, .care-feel__say > p, .care-clean p, .care-note__list span:not(.nobreak), .care-tag p, .faq-item__question > span, .faq-item__answer, .service-disclaimer, .care-faq .btn')) {
        const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), range = document.createRange(); let text = '', at = null, left = 0;
        const turn = getComputedStyle(e).rotate; e.style.rotate = 'none';
        for (let n = tw.nextNode(); n; n = tw.nextNode()) for (let i = 0; i < n.data.length; i += 1) {
          const c = n.data[i]; if (/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e\u2060\u200b]/.test(c) || /\s/.test(c)) { if (text) text += /\s/.test(c) ? ' ' : c; continue; }
          range.setStart(n, i); range.setEnd(n, i + 1); const b = range.getBoundingClientRect(); if (!b.width) continue;
          const mid = b.top + b.height / 2; if (at !== null && mid > at + 8 && b.left < left) text += ' / '; at = mid; left = b.left; text += c;
        }
        e.style.rotate = ''; got.push([e.className || e.parentElement.className || e.tagName, text.replace(/\s+/g, ' ').trim()]);
      }
      const room = [...document.querySelectorAll('.care-who__name')].map((e) => { e.style.rotate = 'none'; const b = e.getBoundingClientRect(), t = document.createRange(); t.selectNodeContents(e); const q = [...t.getClientRects()].filter((x) => x.width); e.style.rotate = ''; return Math.round(Math.min(b.right - Math.max(...q.map((x) => x.right)), Math.min(...q.map((x) => x.left)) - b.left)); });
      return { got, room, wide: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    const cut = (t) => KEEP.filter((k) => { const flat = t.replaceAll(' / ', '|'); for (let i = 1; i < k.length; i += 1) if (flat.includes(k.slice(0, i) + '|' + k.slice(i))) return true; return false; });
    const label = r.got.find(([c]) => c === 'care-who__name')[1], lines = r.got.filter(([, t]) => t.includes(' / ')).map(([c, t]) => { const x = cut(t); if (x.length) bad += 1; return `   ${x.length ? `FAIL (${x.join(', ')}) ` : ''}${c.split(' ')[0]}: ${t}`; });
    if (label !== 'เด็กที่มาหา / หมอฟันครั้งแรก') { bad += 1; lines.unshift(`   FAIL label: ${label}`); } if (r.wide > 0) { bad += 1; lines.unshift(`   FAIL sideways ${r.wide}`); }
    if (Math.min(...r.room) < 8) { bad += 1; lines.unshift('   FAIL a label reaches the edge of its paper'); } lines.unshift(`   paper beside the words of the labels: ${r.room.join(', ')} px`);
    out.push(`${w}\n${lines.join('\n')}`); await ctx.close();
  }));
  // text at 200 %, answers opened: nothing wider than its box
  await Promise.all([320, 390, 768, 1024, 1366].map(async (w) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: 800 } }), p = await ctx.newPage(); await p.goto('http://127.0.0.1:8123/services/pediatric-dentistry/index.html'); await p.addStyleTag({ content: 'html{font-size:200% !important}' });
    const wide = await p.evaluate(async () => { document.querySelectorAll('details').forEach((d) => { d.open = true; }); await document.fonts.ready; await new Promise((q) => setTimeout(q, 700)); return [...document.querySelectorAll('main :is(p, h1, h2, summary, .care-who__name, .care-road__text, .care-note__list li)')].filter((e) => { e.style.rotate = 'none'; const r = document.createRange(), b = e.getBoundingClientRect(); r.selectNodeContents(e); return b.width && [...r.getClientRects()].some((q) => q.width && (q.right > b.right + 2 || q.left < b.left - 2)); }).map((e) => `${e.className || e.tagName} ${e.textContent.trim().slice(0, 16)}`); });
    bad += wide.length; out.push(`text 200 % ${w}: ${wide.length ? 'FAIL ' + wide.join(' | ') : 'PASS'}`); await ctx.close();
  }));
  return `${bad} FAIL\n` + out.sort().join('\n');
}
