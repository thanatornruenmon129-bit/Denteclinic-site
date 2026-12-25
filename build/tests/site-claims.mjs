// Task 8: what /privacy/ says about the site itself: no form, no advertising or analytics cookies, fonts from Google Fonts.
// untrueClaims(files) → a list of what makes that text untrue in a built site. files: [{ path, text }] (.html, .css, .js).
// Strict on purpose: anything loaded from another host, and any inline script that is not the known one, is reported.

const FONT_HOSTS = /^https:\/\/(?:fonts\.googleapis\.com|fonts\.gstatic\.com)(?:\/|$)/;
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
    if (from === null) { if (body.trim() !== INLINE_SCRIPT) out.push(`unknown inline script "${body.trim().slice(0, 40)}"`); }
    else if (OUTSIDE.test(from)) out.push(`outside script ${from}`);
  }
  for (const [tag] of src.matchAll(/<(?:img|source|video|audio|link)\b[^>]*>/gi)) {
    for (const name of ['src', 'srcset', 'href']) {
      const url = attr(tag, name);
      if (url && OUTSIDE.test(url) && !FONT_HOSTS.test(url)) out.push(`loads from another host: ${url}`);
    }
  }
  if (!/<link\b[^>]*rel="stylesheet"[^>]*href="https:\/\/fonts\.googleapis\.com\//i.test(src)) out.push('does not load Google Fonts');
  return out;
}

function inJs(js) {
  const src = js.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');
  const found = src.match(/document\.cookie|cookieStore|sendBeacon|XMLHttpRequest|\bfetch\s*\(|\bimport\s*\(|new\s+(?:Image|WebSocket|EventSource)\b|createElement\(\s*['"](?:script|img|iframe|form)['"]|\bgtag\b|\bfbq\b|dataLayer|https?:\/\/(?!www\.w3\.org\/)[^\s'"]*/g) ?? [];
  return found.map((what) => `script uses ${what}`);
}

function inCss(css) {
  const found = css.replace(/\/\*[\s\S]*?\*\//g, '').match(/(?:@import\s+|url\()\s*["']?(?:https?:)?\/\/[^"')\s]*/gi) ?? [];
  return found.filter((u) => !FONT_HOSTS.test(u.replace(/^(?:@import\s+|url\()\s*["']?/i, ''))).map((u) => `stylesheet loads ${u}`);
}

export function untrueClaims(files) {
  const check = { html: inHtml, js: inJs, css: inCss };
  return files.flatMap(({ path, text }) => (check[path.split('.').at(-1)]?.(text) ?? []).map((what) => `${path}: ${what}`));
}
