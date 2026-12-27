// Task P1-A18: are the letters of the font files in assets/fonts/ the ones Google Fonts served before? For each family and weight:
//   widths: the advance width of every Latin character and of every Thai consonant with every vowel and tone mark;
//   pictures: the same samples drawn at 96px with both, compared pixel by pixel; the largest move of the ink box in 1/1000 em.
// Google's files are loaded from Google's own style sheet here (this script only; the site no longer asks Google for anything).
// Usage (serve.mjs on 8123): browser_run_code_unsafe { filename: "for-claude/scripts/p1-a18-letters.playwright.js" }
async (page) => {
  const p = await page.context().newPage();
  await p.goto('http://127.0.0.1:8123/for-claude/reference/dente-logo-120.png');
  const res = await p.evaluate(async () => {
    const css = await (await fetch('https://fonts.googleapis.com/css2?family=Kanit:wght@500;600&family=Noto+Sans+Thai+Looped:wght@400;500&family=Mali:wght@400&display=swap')).text();
    const st = document.createElement('style'); st.textContent = css.replace(/font-family: '([^']+)'/g, "font-family: 'G $1'"); document.head.append(st);
    const T = 'U+02D7, U+0303, U+0331, U+0E01-0E5B, U+200C-200D, U+25CC', L = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
    const SETS = [['Kanit', 500, 'kanit'], ['Kanit', 600, 'kanit'], ['Noto Sans Thai Looped', 400, 'noto-sans-thai-looped'], ['Noto Sans Thai Looped', 500, 'noto-sans-thai-looped'], ['Mali', 400, 'mali']];
    for (const [fam, wt, file] of SETS) for (const [part, range] of [['thai', T], ['latin', L]]) {
      const f = new FontFace(`L ${fam}`, `url(http://127.0.0.1:8123/for-claude/../assets/fonts/${file}-${part}-${wt}.woff2)`, { weight: String(wt), unicodeRange: range });
      document.fonts.add(await f.load());
    }
    const cons = [...'กขฃคฅฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรลวศษสหฬอฮ'], up = ['', 'ั', 'ิ', 'ี', 'ึ', 'ื', '็', 'ํ', 'ุ', 'ู'], tone = ['', '่', '้', '๊', '๋', '์'];
    const latin = []; for (let c = 33; c < 127; c++) latin.push(String.fromCharCode(c)); latin.push(...'–—“”‘’…·©×°', ' ');
    const thai = [...'ะาำเแโใไๆฯ๐๑๒๓๔๕๖๗๘๙฿'];
    for (const c of cons) for (const u of up) for (const t of tone) thai.push(c + u + t);
    thai.push('น้ำ', 'ป้ำ', 'ฟั่น', 'ญี่ปุ่น', 'ปุ๋ย', 'ฟันยื่น', 'ผู้ใหญ่', 'เคลือบฟลูออไรด์');
    const cv = document.createElement('canvas'); cv.width = 1000; cv.height = 260; const g = cv.getContext('2d', { willReadFrequently: true });
    const out = [];
    for (const [fam, wt] of SETS) {
      await document.fonts.load(`${wt} 96px "G ${fam}"`, 'กa'); await document.fonts.load(`${wt} 96px "L ${fam}"`, 'กa');
      const draw = (who, s) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 1000, 260); g.fillStyle = '#000'; g.font = `${wt} 96px "${who} ${fam}"`; g.fillText(s, 60, 170); const d = g.getImageData(0, 0, 1000, 260).data; let l = 1e9, r = -1, t = 1e9, b = -1; const ink = new Uint8Array(260000); for (let i = 0; i < 260000; i++) { ink[i] = 255 - d[i * 4]; if (ink[i] > 100) { const x = i % 1000, y = (i / 1000) | 0; if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; } } return { ink, box: [l, t, r, b], w: g.measureText(s).width }; };
      const m = g.font && (() => { const o = {}; for (const who of ['G', 'L']) { g.font = `${wt} 1000px "${who} ${fam}"`; const a = g.measureText('ก'), z = g.measureText('a'); o[who] = [a.fontBoundingBoxAscent, a.fontBoundingBoxDescent, z.fontBoundingBoxAscent, z.fontBoundingBoxDescent].map((v) => Math.round(v)).join('/'); } return o; })();
      const wDiff = [], px = []; let same = 0;
      for (const s of [...latin, ...thai]) {
        const a = draw('G', s), b = draw('L', s);
        if (Math.abs(a.w - b.w) > 0.1) wDiff.push(`${s} ${(a.w / 0.096).toFixed(0)}→${(b.w / 0.096).toFixed(0)}`);
        let n = 0; for (let i = 0; i < 260000; i++) if (Math.abs(a.ink[i] - b.ink[i]) > 100) n++;
        if (n === 0) same++; else px.push([Math.max(...a.box.map((v, i) => Math.abs(v - b.box[i]))) / 0.096, n, s]);
      }
      px.sort((x, y) => y[0] - x[0] || y[1] - x[1]);
      out.push(`${fam} ${wt}: line metrics G ${m.G} L ${m.L}; ${latin.length + thai.length} samples, ${same} equal in every pixel; widths differ: ${wDiff.length} ${wDiff.slice(0, 12).join(', ')}; pictures differ: ${px.length}, largest ink move ${px.slice(0, 10).map(([d, n, s]) => `${s} ${d.toFixed(0)}/1000em (${n}px)`).join(', ')}`);
    }
    return out.join('\n');
  });
  await p.close();
  return res;
}
