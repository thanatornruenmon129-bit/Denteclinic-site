// Task P1-A18: the layout shift with the fallback fonts of an Android phone. This computer has no Noto Sans Thai and no Roboto, so
// this script puts them (from Google Fonts, for the test only) into the "… Android" faces of the built CSS and switches the
// "… Windows" and "… Apple" faces off. The site's own fonts are held back 1.5 s, so the change of font is certain.
// Reads for-claude/scratch/p1-a18-cls.json { sites, pages }. Usage (p1-a18-serve.mjs on 8130): browser_run_code_unsafe
//   { filename: "for-claude/scripts/p1-a18-android.playwright.js" }
async (page) => {
  const BASE = 'http://127.0.0.1:8130/', browser = page.context().browser(), out = [];
  const cfg = await (await page.request.get(`${BASE}p1-a18-cls.json`)).json();
  const file = async (family, weight, subset) => {
    const css = await (await page.request.get(`https://fonts.googleapis.com/css2?family=${family}:wght@${weight}&display=swap`, { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36' } })).text();
    const url = new RegExp(`/\\* ${subset} \\*/[\\s\\S]*?url\\(([^)]+)\\)`).exec(css)[1];
    return `url(data:font/woff2;base64,${(await (await page.request.get(url)).body()).toString('base64')}) format("woff2")`;
  };
  const F = { 'Noto Sans Thai Bold': await file('Noto+Sans+Thai', 700, 'thai'), 'Noto Sans Thai': await file('Noto+Sans+Thai', 400, 'thai'), 'Roboto Medium': await file('Roboto', 500, 'latin'), 'Roboto Bold': await file('Roboto', 700, 'latin'), Roboto: await file('Roboto', 400, 'latin') };
  // A font on the phone is there at once; a data: font in the CSS is read later, after the first paint on a slow network. So the
  // Android faces are taken out of the CSS and given to the page, already loaded, before it starts.
  const list = [];
  const swap = (css) => css.replace(/@font-face\s*\{[^}]*\}/g, (rule) => (/local\(/.test(rule) ? '' : rule));
  const read = (css) => { for (const [rule] of css.matchAll(/@font-face\s*\{[^}]*\}/g)) { const d = (n) => new RegExp(`${n}:\\s*([^;}]+)`).exec(rule)?.[1].trim(); const fam = d('font-family').replace(/["']/g, ''); if (fam.endsWith(' Android')) list.push([fam, F[/local\("([^"]+)"\)/.exec(rule)[1]], { weight: d('font-weight'), unicodeRange: d('unicode-range'), sizeAdjust: d('size-adjust'), ascentOverride: d('ascent-override'), descentOverride: d('descent-override'), lineGapOverride: d('line-gap-override') }]); } };
  const cssOf = async (site) => { for (const f of ['fonts.css', 'main.css']) { const r = await page.request.get(`${BASE}${site}/assets/css/${f}`); const t = r.ok() ? await r.text() : ''; if (/ Android/.test(t)) return t; } throw new Error('no Android faces in the CSS'); };
  for (const site of cfg.sites) { list.length = 0; read(await cssOf(site)); for (const path of cfg.pages) for (const [w, h] of [[740, 360], [360, 640]]) for (const net of ['fast', 'slow']) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
    await cdp.send('Network.enable');
    if (net === 'slow') await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 562.5, downloadThroughput: 1474.56 * 1024 / 8, uploadThroughput: 675 * 1024 / 8 });
    await p.addInitScript((faces) => { window.__f = faces.map(([fam, src, d]) => { const f = new FontFace(fam, src, d); document.fonts.add(f); return f.load(); }); }, list);
    await p.route(/\.css$/, async (r) => { await new Promise((ok) => setTimeout(ok, 400)); const res = await r.fetch(); await r.fulfill({ response: res, body: swap(await res.text()) }); });   // 0.4 s: the faces are loaded first
    await p.route(/\.woff2$/, async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.continue(); });
    await p.addInitScript(() => { window.__s = []; const name = (x) => { const e = x?.nodeType === 3 ? x.parentElement : x; return e ? `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ')[0]}` : '?'; }; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__s.push([e.value, e.sources.map((s) => `${name(s.node)} ${Math.round(s.previousRect.x)},${Math.round(s.previousRect.y)} ${Math.round(s.previousRect.width)}x${Math.round(s.previousRect.height)} > ${Math.round(s.currentRect.x)},${Math.round(s.currentRect.y)} ${Math.round(s.currentRect.width)}x${Math.round(s.currentRect.height)}`)]); }).observe({ type: 'layout-shift', buffered: true }); });
    await p.goto(`${BASE}${site}/${path}`, { waitUntil: 'load', timeout: 60000 });
    await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
    const s = await p.evaluate(() => window.__s), faces = await p.evaluate(async () => (await Promise.all(window.__f)).length);
    out.push(`${site}/${path} ${w}x${h} ${net}, ${faces} Android faces: ${s.reduce((sum, [v]) => sum + v, 0).toFixed(4)} ${s.flatMap(([, x]) => x).slice(0, 5).join(' | ')}`);
    await ctx.close();
  } }
  return out.join('\n');
}
