async (page) => {
  // P2-A10: how the Thai texts of /services/braces/ and /services/crowns/ below the header really break on phones, line by line ("a / b"), answers opened.
  // FAIL: a listed phrase is cut in two, or the page scrolls sideways. Server: serve.mjs 8123 (dist/).
  const browser = page.context().browser(), out = []; let bad = 0;
  const KEEP = ['ติดต่อคลินิก', 'แล้วมาปรับตามนัด', 'ค่าใช้จ่ายและเวลา', 'เท่าไหร่', 'ต่างกันอย่างไร', 'คำแนะนำ', 'ค่าใช้จ่าย', 'ฟันห่าง', 'ฟันยื่น', 'ฟันบน', 'ฟันล่าง', 'รีเทนเนอร์', 'เครื่องมือ', 'ทันตแพทย์', 'กระพุ้งแก้ม', 'ของเหนียว', 'เปลี่ยน', 'สียาง', 'การรักษา', 'การวินิจฉัย', 'ผู้ใหญ่', 'หมายความว่า', 'ขากรรไกร', 'เหมาะสม', 'แบร็กเก็ต'];
  for (const w of [320, 360, 390, 430]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), p = await ctx.newPage(); await p.goto('http://127.0.0.1:8123/services/braces/index.html');
    const r = await p.evaluate(async () => {
      window.dispatchEvent(new Event('scroll')); document.querySelectorAll('details').forEach((d) => { d.open = true; }); await document.fonts.ready; await new Promise((q) => setTimeout(q, 500)); document.querySelectorAll('.paper-sheet').forEach((e) => { e.style.rotate = 'none'; });
      return { wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, got: [...document.querySelectorAll('.paper-body :is(h2, p, .icon-rows span:not(.nobreak), .faq-item__question > span, .faq-item__answer, .btn)')].map((e) => {
        const tw = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), range = document.createRange(); let text = '', at = null, left = 0;
        for (let n = tw.nextNode(); n; n = tw.nextNode()) for (let i = 0; i < n.data.length; i += 1) {
          const c = n.data[i]; if (/[ัิ-ฺ็-๎⁠​]/.test(c) || /\s/.test(c)) { if (text) text += /\s/.test(c) ? ' ' : c; continue; }
          range.setStart(n, i); range.setEnd(n, i + 1); const b = range.getBoundingClientRect(); if (!b.width) continue;
          const mid = b.top + b.height / 2; if (at !== null && mid > at + 8 && b.left < left) text += ' / '; at = mid; left = b.left; text += c;
        }
        return text.replace(/\s+/g, ' ').trim();
      }) };
    });
    const cut = (t) => KEEP.filter((k) => { const flat = t.replaceAll(' / ', '|'); for (let i = 1; i < k.length; i += 1) if (flat.includes(k.slice(0, i) + '|' + k.slice(i))) return true; return false; });
    const lines = [...new Set(r.got)].filter((t) => t.includes(' / ')).map((t) => { const x = cut(t); bad += x.length ? 1 : 0; return `   ${x.length ? `FAIL (${x.join(', ')}) ` : ''}${t}`; }); if (r.wide > 0) { bad += 1; lines.unshift(`   FAIL sideways ${r.wide}`); }
    out.push(`${w}\n${lines.join('\n')}`); await ctx.close();
  }
  return `${bad} FAIL\n${out.join('\n')}`;
}
