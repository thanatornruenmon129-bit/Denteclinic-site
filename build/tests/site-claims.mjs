// Task 8: what /privacy/ says about the site itself: no form, no advertising or analytics cookies. Task 10: the fonts are the
// site's own, so a page contacts no other host at all (before: Google Fonts was allowed, and had to be there).
// untrueClaims(files) → a list of what makes that text untrue in a built site. files: [{ path, text }] (.html, .css, .js).
// Strict on purpose: anything loaded from another host, and any inline script that is not the known one, is reported. Not loaded
// by a browser, so allowed: the page's own address and its other languages (canonical, alternate), and JSON-LD data.

import { createHash } from 'node:crypto';

// P2-A1 (braces model): three things that keep the text true, each allowed exactly as it is and no wider.
//   a slider: <input type="range"> with no name and no form, so its value cannot be sent;
//   the one library, this very file (checksum): its fetch() stands in file loaders that no script of the site uses (teeth.test.mjs);
//   braces.js puts in <script> tags for these four files of the site itself; P2-A3: about.js for these five; P2-A8: pediatric-dentistry.js for these
//   four, and it changes the one picture of the page to another one named in the page (data-stills, checked in inHtml); P2-A4: game.js for the
//   files of the one game that stands on the page, one list for each of the three games and no other list.
const SLIDER = (tag) => /^<input\b/i.test(tag) && attr(tag, 'type') === 'range' && attr(tag, 'name') === null && attr(tag, 'form') === null;
const LIBRARY = { path: 'assets/vendor/three.min.js', sha256: 'd9067616f76d24efbb872620ce6f05a621e0cdbe710e8d58dfe1c9317d768a3d' };
const LATER = {
  'assets/js/braces.js': "['../vendor/three.min.js', 'teeth.js', 'teeth-fit.js', 'teeth-scene.js'].map(script)",
  'assets/js/about.js': "['../vendor/three.min.js', 'toon.js', 'kids-model.js', 'kids-room.js', 'kids-play.js'].map(script)",
  'assets/js/pediatric-dentistry.js': "['../vendor/three.min.js', 'toon.js', 'kids-model.js', 'kids-friend.js'].map(script)",
  'assets/js/toy.js': "['../vendor/three.min.js', 'toy-shapes.js', 'toy-look.js', 'toy-stage.js', PAGES[root.dataset.toy]].map(script)",
};
const PICTURE = { 'assets/js/pediatric-dentistry.js': 'picture.src = stills[shown];' };
const GAME_LISTS = [
  "brushing: () => ['../vendor/three.min.js', 'toon.js', 'teeth.js', 'teeth-fit.js', 'game-kit.js', 'game-world.js', 'game-brush.js', 'game-mouth.js', 'game-brushing.js'].map(script)",
  "whitening: () => ['../vendor/three.min.js', 'toon.js', 'teeth.js', 'teeth-fit.js', 'game-kit.js', 'game-world.js', 'game-mouth.js', 'game-whitening.js'].map(script)",
  "toothpaste: () => ['../vendor/three.min.js', 'toon.js', 'kids-model.js', 'game-kit.js', 'game-world.js', 'game-brush.js', 'game-children.js', 'game-toothpaste.js'].map(script)",
];

const INLINE_SCRIPT = "document.documentElement.classList.add('js');";
const OUTSIDE = /^(?:https?:)?\/\//i;
const attr = (tag, name) => new RegExp(`\\s${name}\\s*=\\s*["']?([^"'\\s>]*)`, 'i').exec(tag)?.[1] ?? null;

function inHtml(html) {
  const out = [];
  const src = html.replace(/<!--[\s\S]*?-->/g, '');
  for (const [tag, name] of src.matchAll(/<(form|input|select|textarea)\b[^>]*>/gi)) if (!SLIDER(tag)) out.push(`form element <${name}>`);
  for (const [tag, name] of src.matchAll(/<(iframe|object|embed)\b[^>]*>/gi)) out.push(`embedded page <${name}>`);
  for (const [, open, body] of src.matchAll(/(<script\b[^>]*>)([\s\S]*?)<\/script>/gi)) {
    const from = attr(open, 'src');
    if (from === null) { if (attr(open, 'type') !== 'application/ld+json' && body.trim() !== INLINE_SCRIPT) out.push(`unknown inline script "${body.trim().slice(0, 40)}"`); }
    else if (OUTSIDE.test(from)) out.push(`outside script ${from}`);
  }
  for (const [tag] of src.matchAll(/<(?:img|source|video|audio|link)\b[^>]*>/gi)) {
    if (/^<link\b/i.test(tag) && ['canonical', 'alternate'].includes(attr(tag, 'rel'))) continue;
    for (const name of ['src', 'srcset', 'imagesrcset', 'href']) {
      const url = attr(tag, name);
      if (url && OUTSIDE.test(url)) out.push(`contacts another host: ${url}`);
    }
  }
  for (const [, list] of src.matchAll(/\sdata-stills="([^"]*)"/g)) for (const url of list.split(' ')) if (OUTSIDE.test(url)) out.push(`contacts another host: ${url}`);
  return out;
}

function inJs(js, path) {
  const src = js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
  const found = src.match(/document\.cookie|cookieStore|sendBeacon|XMLHttpRequest|\bfetch\s*\(|\bimport\s*\(|new\s+(?:Image|WebSocket|EventSource)\b|createElement\(\s*['"](?:script|img|iframe|form)['"]|\bgtag\b|\bfbq\b|dataLayer|https?:\/\/(?!www\.w3\.org\/)[^\s'"]*/g) ?? [];
  const own = path === LIBRARY.path && createHash('sha256').update(js).digest('hex') === LIBRARY.sha256;
  const games = path === 'assets/js/game.js' && GAME_LISTS.every((list) => js.includes(list)) && js.split('.map(script)').length === GAME_LISTS.length + 1 && !js.includes('script(') && js.split('.src =').length === 2;
  const later = games || Object.hasOwn(LATER, path) && js.includes(LATER[path]) && js.split('script(').length === 2 && js.replace(PICTURE[path] ?? '\0', '').split('.src =').length === 2;
  return found.filter((what) => !(own && /^fetch/.test(what)) && !(later && what === "createElement('script'")).map((what) => `script uses ${what}`);
}

function inCss(css) {
  const found = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/(?:@import\s+|url\()\s*["']?(?:https?:)?\/\/[^"')\s]*/gi) ?? [];
  return found.map((u) => `stylesheet loads ${u}`);
}

export function untrueClaims(files) {
  const check = { html: inHtml, js: inJs, css: inCss };
  return files.flatMap(({ path, text }) => (check[path.split('.').at(-1)]?.(text, path) ?? []).map((what) => `${path}: ${what}`));
}
