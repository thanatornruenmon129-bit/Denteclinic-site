// Task 10 (P1-A18): what a shared link shows (Open Graph, Twitter card) and the icons.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { loadContent } from '../content.mjs';
import { SITE_URL } from './english-fixtures.mjs';
import { wholeSite } from './search-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-27T05:00:00Z');
const SEO = JSON.parse(readFileSync(join(ROOT, 'for-claude/specs/2026-12-27-phase1-task10-seo.json'), 'utf8'));
const C = loadContent(join(ROOT, 'content')).content;
const once = (fn) => { let v; return () => (v ??= fn()); };
const site = (label, make) => { const outDir = join(mkdtempSync(join(tmpdir(), `dente-share-${label}-`)), 'dist'), result = make(outDir); return { result, outDir, read: (p) => readFileSync(join(outDir, p), 'utf8') }; };
const release = once(() => site('rel', (outDir) => wholeSite({ outDir, now: NOW })));
const preview = once(() => site('pre', (outDir) => build({ mode: 'preview', outDir, now: NOW })));
const unesc = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, k) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[k]);
const meta = (html) => { const all = [...html.matchAll(/<meta (?:property|name)="((?:og|twitter):[\w:]+)" content="([^"]*)">/g)].map((m) => [m[1], unesc(m[2])]); assert.equal(new Set(all.map((x) => x[0])).size, all.length, 'a tag twice'); return Object.fromEntries(all); };
const jpegSize = (file) => { const b = readFileSync(file); for (let i = 2; i < b.length;) { const m = b[i + 1]; if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); } return null; };
const pngSize = (file) => { const b = readFileSync(file); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

test('release: every page has its title, text, picture and address for sharing, in its language', () => {
  for (const p of release().result.written) {
    const html = release().read(p), m = meta(html), lang = p.startsWith('en/') ? 'en' : 'th';
    assert.equal(m['og:title'], unesc(/<title>([^<]*)<\/title>/.exec(html)[1]), p);
    assert.equal(m['og:description'], unesc(/<meta name="description" content="([^"]*)">/.exec(html)[1]), p);
    assert.equal(m['og:site_name'], C.clinic.name[lang], p);
    assert.equal(m['og:locale'], lang === 'en' ? 'en_US' : 'th_TH', p);
    assert.equal(m['og:type'], /^articles\/[^/]+\/index/.test(p) ? 'article' : 'website', p);
    assert.equal(m['og:url'], p === '404.html' ? undefined : `${SITE_URL}/${p.replace(/index\.html$/, '')}`, p);
    assert.equal(m['og:image'], `${SITE_URL}/assets/img/share-${lang}.jpg`, p);
    assert.equal(m['og:image:alt'], SEO.share_alt[lang], p);
    assert.deepEqual([m['og:image:width'], m['og:image:height'], m['og:image:type']], ['1200', '630', 'image/jpeg'], p);
    assert.equal(m['twitter:card'], 'summary_large_image', p);
    assert.equal(m['twitter:image:alt'], SEO.share_alt[lang], p);
  }
});

test('preview without site_url: no address and no picture, the rest is there', () => {
  for (const p of preview().result.written) {
    const m = meta(preview().read(p));
    for (const k of ['og:url', 'og:image', 'og:image:alt', 'og:image:width', 'twitter:image:alt']) assert.equal(m[k], undefined, `${p} ${k}`);
    assert.ok(m['og:title'] && m['og:description'] && m['twitter:card'], p);
  }
});

test('files: the share pictures are 1200 × 630, the icons have the size their name says', () => {
  const img = (f) => join(release().outDir, 'assets/img', f);
  for (const f of ['share-th.jpg', 'share-en.jpg']) assert.deepEqual(jpegSize(img(f)), [1200, 630], f);
  for (const [f, n] of [['favicon-48.png', 48], ['favicon-96.png', 96], ['apple-touch-icon.png', 180], ['icon-512.png', 512]]) assert.deepEqual(pngSize(img(f)), [n, n], f);
});

test('icons: linked on every page, and the old one (the logo) is gone', () => {
  for (const s of [release(), preview()]) for (const p of s.result.written) {
    const links = [...s.read(p).matchAll(/<link rel="(icon|apple-touch-icon)"([^>]*)>/g)].map(([, rel, rest]) => [rel, /sizes="([^"]+)"/.exec(rest)?.[1], /href="([^"]+)"/.exec(rest)[1]]);
    assert.deepEqual(links.map(([rel, size, href]) => [rel, size, href.split('/').at(-1)]), [['icon', '48x48', 'favicon-48.png'], ['icon', '96x96', 'favicon-96.png'], ['apple-touch-icon', '180x180', 'apple-touch-icon.png']], p);
    for (const [, , href] of links) assert.ok(existsSync(join(s.outDir, href.startsWith('/') ? href : posix.join(posix.dirname(p), href))), `${p}: ${href}`);
  }
});
