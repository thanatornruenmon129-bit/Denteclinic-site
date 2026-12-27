// Task P1-A19 section E: what can be read from the files of a release, on every page: links and buttons (right target, no "#", no dead
// link), the same facts everywhere (phone, hours, address, LINE, licence), names and structure for screen readers, other hosts,
// notes left in the page.
// Usage: node for-claude/scripts/p1-a19-audit.mjs rel-full rel-least   (folders in for-claude/scratch/)
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url)), SCRATCH = join(ROOT, 'for-claude/scratch');
const clinic = JSON.parse(readFileSync(join(ROOT, 'content/clinic.json'), 'utf8'));
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)].slice(1).map((m) => [m[1], (m[2] ?? '').replaceAll('&amp;', '&')]));
const strip = (h) => h.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, ' ').replace(/<wbr>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;|\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
let bad = 0;
for (const name of process.argv.slice(2)) {
  const dir = join(SCRATCH, name), out = [], hosts = {}, targets = {}, facts = {}, notes = {};
  const pages = walk(dir).filter((f) => f.endsWith('.html')).map((f) => {
    const html = readFileSync(f, 'utf8'), body = html.replace(/<!--[\s\S]*?-->/g, '');
    return { url: '/' + relative(dir, f).replaceAll('\\', '/').replace(/index\.html$/, ''), html, body, ids: [...body.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]) };
  });
  const byUrl = new Map(pages.map((p) => [p.url, p]));
  const count = (box, key, page) => { (box[key] ??= new Set()).add(page.url); };
  for (const p of pages) {
    const say = (t) => { bad += 1; out.push(`${p.url}: ${t}`); };
    // links
    for (const m of p.body.matchAll(/<a\s[^>]*>([\s\S]*?)<\/a>/g)) {
      const a = attrs(m[0].slice(0, m[0].indexOf('>') + 1)), label = a['aria-label'] || strip(m[1]) || /<img[^>]*\salt="([^"]+)"/.exec(m[1])?.[1];
      if (!label) say(`a link without a name: ${a.href}`);
      if (!a.href || a.href === '#' || /^javascript:/.test(a.href)) { say(`a link that goes nowhere: "${label}" → ${a.href}`); continue; }
      if (/^https?:/.test(a.href)) {
        count(hosts, `${new URL(a.href).host} (link)`, p); count(targets, a.href, p);
        if (a.target === '_blank' && !/noopener/.test(a.rel ?? '')) say(`target _blank without noopener: ${a.href}`);
      } else if (/^tel:/.test(a.href)) { count(targets, a.href, p); if (!strip(m[1]).includes(clinic.phone?.display ?? clinic.phone_display ?? '091 824 2256') && !/โทร|Call/.test(label)) say(`phone link says "${label}"`); }
      else if (/^mailto:/.test(a.href)) count(targets, a.href, p);
      else {
        const u = new URL(a.href, `http://x${p.url}`), to = byUrl.get(u.pathname) ?? byUrl.get(u.pathname + '/');
        if (!to) say(`dead link: "${label}" → ${a.href}`);
        else if (!byUrl.has(u.pathname)) say(`a link without its closing slash: ${a.href}`);
        else if (u.hash && !to.ids.includes(decodeURIComponent(u.hash.slice(1)))) say(`dead anchor: "${label}" → ${a.href}`);
      }
    }
    for (const m of p.body.matchAll(/<button\s[^>]*>([\s\S]*?)<\/button>/g)) { const a = attrs(m[0].slice(0, m[0].indexOf('>') + 1)); if (!(a['aria-label'] || a['aria-labelledby'] || strip(m[1]))) say(`a button without a name: ${m[0].slice(0, 80)}`); if (a.type !== 'button') say(`a button without type="button": ${strip(m[1])}`); }
    // files the page asks for
    for (const m of p.body.matchAll(/(?:src|href|srcset|imagesrcset)="([^"]+)"/g)) for (const part of m[0].startsWith('src="') || m[0].startsWith('href="') ? [m[1]] : m[1].split(',').map((s) => s.trim().split(' ')[0])) {
      if (/^(https?:)?\/\//.test(part)) { if (!/<a\s/.test(p.body.slice(Math.max(0, m.index - 200), m.index).split('<').at(-1).padStart(3, '<')) && !p.body.slice(p.body.lastIndexOf('<', m.index), m.index).startsWith('<a ')) count(hosts, `${new URL(part, 'http://x').host} (${p.body.slice(p.body.lastIndexOf('<', m.index) + 1, m.index).split(' ')[0]})`, p); continue; }
      if (/^\/?assets\/|\.\.\/assets|\.(css|js|svg|webp|avif|png|woff2|ico)(\?|$)/.test(part)) { const f = new URL(part, `http://x${p.url}`).pathname; if (!existsSync(join(dir, f))) say(`missing file: ${part}`); }
    }
    // structure
    const levels = [...p.body.matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]);
    if (levels.filter((l) => l === 1).length !== 1) say(`${levels.filter((l) => l === 1).length} h1`);
    levels.forEach((l, i) => { if (i && l > levels[i - 1] + 1) say(`heading h${levels[i - 1]} → h${l}`); });
    if (new Set(p.ids).size !== p.ids.length) say(`an id used twice: ${p.ids.filter((x, i) => p.ids.indexOf(x) !== i)}`);
    for (const m of p.body.matchAll(/\s(aria-labelledby|aria-describedby|aria-controls|for)="([^"]+)"/g)) for (const id of m[2].split(/\s+/)) if (!p.ids.includes(id)) say(`${m[1]} → ${id} is not on the page`);
    for (const m of p.body.matchAll(/<img\s[^>]*>/g)) { const a = attrs(m[0]); if (!('alt' in a)) say(`img without alt: ${a.src}`); if (!a.width || !a.height) say(`img without size: ${a.src}`); }
    for (const need of ['<main', '<header', '<footer', 'class="skip-link"', '<title>', '<meta name="description"', 'name="viewport"']) if (!p.body.includes(need)) say(`no ${need}`);
    if (/user-scalable=no|maximum-scale/.test(p.body)) say('zoom is blocked');
    if (!new RegExp(`<html[^>]*lang="${p.url.startsWith('/en/') ? 'en' : 'th'}"`).test(p.body)) say('wrong page language');
    // facts
    const text = strip(p.body);
    for (const m of text.matchAll(/(?<!\d)0\d{2}[ -]?\d{3}[ -]?\d{4}(?!\d)/g)) count(facts, `phone ${m[0]}`, p);
    for (const m of text.matchAll(/(?<![\w/])@[\w.-]+/g)) count(facts, `LINE ${m[0]}`, p);
    for (const m of text.matchAll(/\b8\d{10}\b/g)) count(facts, `licence ${m[0]}`, p);
    for (const m of text.matchAll(/\d{1,2}[.:]\d{2}\s?(?:am|pm)?\s?[–-]\s?\d{1,2}[.:]\d{2}\s?(?:น\.|am|pm)?/g)) count(facts, `hours ${m[0]}`, p);
    for (const m of text.matchAll(/175\/165-166 (?:ถ\.ราชนิคม ต\.ท่าวัง อ\.เมือง นครศรีธรรมราช|Ratchanikhom Road, Tha Wang, Mueang, Nakhon Si Thammarat)|175\/165.{0,60}/g)) count(facts, `address ${m[0]}`, p);
    for (const m of p.body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { const j = JSON.parse(m[1]); if (j.telephone) count(facts, `JSON-LD ${j['@type']} ${j.telephone} | ${JSON.stringify(j.address)} | ${JSON.stringify(j.openingHoursSpecification)}`, p); }
    if (!/091 824 2256/.test(text)) say('no phone number');
    if (!/80103008462/.test(text)) say('no licence number');
    for (const m of p.html.matchAll(/<!--([\s\S]*?)-->/g)) count(notes, m[1].trim().slice(0, 70), p);
  }
  console.log(`\n===== ${name}: ${pages.length} pages, ${out.length} findings`);
  console.log(out.join('\n') || '  nothing');
  const list = (title, box) => { console.log(`-- ${title}`); for (const [k, s] of Object.entries(box).sort()) console.log(`  ${s.size}${s.size <= 3 ? ` (${[...s].join(', ')})` : ''}  ${k}`); };
  list('facts', facts); list('outside addresses', targets); list('hosts', hosts);
  console.log(`-- notes (HTML comments) in the pages: ${Object.keys(notes).length} different`);
}
process.exit(bad ? 1 : 0);
