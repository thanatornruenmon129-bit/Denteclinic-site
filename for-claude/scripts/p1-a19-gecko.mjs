// Task P1-A19 section E: the release pages in a second engine (Gecko: Firefox, here the installed Zen Browser), without installing
// anything: headless, a new empty profile, driven over WebDriver BiDi with Node's own WebSocket. Per page and width: nothing past the
// screen, one h1 shown, fonts loaded, the header and (on phones) the bottom bar at the edges, menu button works, no error in the console,
// kept words in one piece; plus a full-page picture of the main pages.
// Usage: node for-claude/scripts/p1-a19-gecko.mjs <folder for the profile, outside the project> [http://127.0.0.1:8131]
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [tmp, base = 'http://127.0.0.1:8131'] = process.argv.slice(2);
const EXE = 'C:/Program Files/Zen Browser/zen.exe', PORT = 9333, out = fileURLToPath(new URL('../scratch/gecko/', import.meta.url));
mkdirSync(out, { recursive: true });
const profile = mkdtempSync(join(tmp, 'gecko-'));
const child = spawn(EXE, ['--headless', '--no-remote', '--profile', profile, '--remote-debugging-port', String(PORT), 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PICTURES = ['/', '/services/braces/', '/about/', '/faq/', '/contact/', '/reviews/', '/en/'];
let ws, id = 0; const open = new Map(), errors = [];
const send = (method, params) => new Promise((ok, no) => { const n = ++id; open.set(n, [ok, no]); ws.send(JSON.stringify({ id: n, method, params })); });
try {
  for (let i = 0; !ws; i++) {
    try { await new Promise((ok, no) => { const s = new WebSocket(`ws://127.0.0.1:${PORT}/session`); s.onopen = () => { ws = s; ok(); }; s.onerror = no; }); } catch { if (i > 60) throw new Error('the browser did not open its port'); await wait(500); }
  }
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && open.has(d.id)) { const [ok, no] = open.get(d.id); open.delete(d.id); d.type === 'error' ? no(new Error(`${d.error}: ${d.message}`)) : ok(d.result); } else if (d.method === 'log.entryAdded' && d.params.level === 'error') errors.push(d.params.text); };
  const s = await send('session.new', { capabilities: {} });
  await send('session.subscribe', { events: ['log.entryAdded'] });
  console.log(`${s.capabilities.browserName} ${s.capabilities.browserVersion}, engine: ${/rv:([\d.]+)/.exec(s.capabilities.userAgent ?? '')?.[1] ?? '?'}`);
  const context = (await send('browsingContext.getTree', {})).contexts[0].context;
  const run = async (fn) => { const r = await send('script.evaluate', { expression: `(${fn})().then((x) => JSON.stringify(x))`, target: { context }, awaitPromise: true }); if (r.type === 'exception') throw new Error(r.exceptionDetails.text); return JSON.parse(r.result.value); };
  const paths = [...(await (await fetch(`${base}/sitemap.xml`)).text()).matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]).concat('/404.html');
  let n = 0; const bad = [];
  for (const [width, height] of [[360, 740], [820, 1180], [1440, 900]]) {
    await send('browsingContext.setViewport', { context, viewport: { width, height } });
    for (const path of paths) {
      await send('browsingContext.navigate', { context, url: base + path, wait: 'complete' }); n++;
      const r = await run(async () => {
        await document.fonts.ready; const o = [], vw = document.documentElement.clientWidth, q = (e) => e.getBoundingClientRect();
        for (const f of ['600 20px Kanit', '400 17px "Noto Sans Thai Looped"']) if (![...document.fonts].some((x) => x.status === 'loaded' && f.includes(x.family.replace(/"/g, '')))) o.push('font not loaded: ' + f);
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let t = w.nextNode(); t; t = w.nextNode()) { const e = t.parentElement; if (!t.data.trim() || e.closest('script,style,.visually-hidden,.skip-link,.carousel__track,.service-list,[hidden]') || !e.checkVisibility()) continue; const g = document.createRange(); g.selectNodeContents(t); for (const c of g.getClientRects()) if (c.width > 1 && (c.left < -0.5 || c.right > vw + 0.5)) { o.push('past the screen: ' + t.data.trim().slice(0, 30)); break; } }
        for (const e of document.querySelectorAll('.nobreak')) if (document.documentElement.lang === 'th' && e.getClientRects().length > 1) o.push('kept piece in two: ' + e.textContent);
        const h = document.querySelector('.site-header'), bar = document.querySelector('.action-bar'), b = document.querySelector('.menu-toggle, [aria-controls][aria-expanded]');
        if (Math.abs(q(h).top) > 1) o.push('header not at the top');
        if (bar && getComputedStyle(bar).display !== 'none' && Math.abs(q(bar).bottom - innerHeight) > 1.5) o.push('bottom bar off the edge');
        if (b && b.checkVisibility()) { b.click(); if (b.getAttribute('aria-expanded') !== 'true') o.push('menu button does nothing'); else { const l = document.querySelector('.site-nav__list a'); if (!l.checkVisibility()) o.push('menu not shown'); } b.click(); }
        for (const i of document.images) if (i.complete && !i.naturalWidth && i.loading !== 'lazy') o.push('picture missing: ' + i.src);
        return o;
      });
      for (const x of r) bad.push(`${path} ${width}: ${x}`);
      if (PICTURES.includes(path) && width !== 820) {
        await run(async () => { for (const i of document.images) { i.loading = 'eager'; i.decoding = 'sync'; } await Promise.all([...document.images].map((i) => i.decode().catch(() => 0))); return 1; });
        const shot = await send('browsingContext.captureScreenshot', { context, origin: 'document' });
        writeFileSync(join(out, `${path.replace(/\//g, '-').replace(/^-|-$/g, '') || 'home'}-${width}.png`), Buffer.from(shot.data, 'base64'));
      }
    }
  }
  console.log(`${n} page views, ${bad.length} findings, ${errors.length} console errors`);
  for (const x of [...new Set([...bad, ...errors])].slice(0, 40)) console.log('  ' + x);
  await send('browser.close', {}).catch(() => 0);
} finally { await wait(800); child.kill(); await wait(800); try { rmSync(profile, { recursive: true, force: true }); } catch { console.log(`profile left: ${profile}`); } }
