// Task 8: what /privacy/ says about the site itself: no form, no advertising or analytics cookies. Task 10: the fonts are the
// site's own, so a page contacts no other host at all (before: Google Fonts was allowed, and had to be there).
// untrueClaims(files) → a list of what makes that text untrue in a built site. files: [{ path, text }] (.html, .css, .js).
// Strict on purpose: anything loaded from another host, and any inline script that is not the known one, is reported. Not loaded
// by a browser, so allowed: the page's own address and its other languages (canonical, alternate), and JSON-LD data.

const INLINE_SCRIPT = "document.documentElement.classList.add('js');";
const OUTSIDE = /^(?:https?:)?\/\//i;
const attr = (tag, name) => new RegExp(`\\s${name}\\s*=\\s*["']?([^"'\\s>]*)`, 'i').exec(tag)?.[1] ?? null;

function inHtml(html) {
  const out = [];
  const src = html.replace(/<!--[\s\S]*?-->/g, '');
  for (const [tag, name] of src.matchAll(/<(form|input|select|textarea)\b[^>]*>/gi)) out.push(`form element <${name}>`);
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
  return out;
}

function inJs(js) {
  const src = js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
  const found = src.match(/document\.cookie|cookieStore|sendBeacon|XMLHttpRequest|\bfetch\s*\(|\bimport\s*\(|new\s+(?:Image|WebSocket|EventSource)\b|createElement\(\s*['"](?:script|img|iframe|form)['"]|\bgtag\b|\bfbq\b|dataLayer|https?:\/\/(?!www\.w3\.org\/)[^\s'"]*/g) ?? [];
  return found.map((what) => `script uses ${what}`);
}

function inCss(css) {
  const found = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/(?:@import\s+|url\()\s*["']?(?:https?:)?\/\/[^"')\s]*/gi) ?? [];
  return found.map((u) => `stylesheet loads ${u}`);
}

export function untrueClaims(files) {
  const check = { html: inHtml, js: inJs, css: inCss };
  return files.flatMap(({ path, text }) => (check[path.split('.').at(-1)]?.(text) ?? []).map((what) => `${path}: ${what}`));
}
