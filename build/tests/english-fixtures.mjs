// TEST DATA ONLY (Task 9): approvals set in COPIES of content/, so that a release with English can be tested. The clinic has
// approved none of this: never copy an approval, the date or the address below into content/.
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_URL, editJson, finishPrivacy } from './release-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
export { SITE_URL };

// A copy of content/ where everything the pages show is approved in Thai, and in English unless `english` is false.
// `edit(name, change)` calls in `more` run last.
export function approvedContent({ english = true, siteUrl = SITE_URL, more = () => {} } = {}) {
  const dir = finishPrivacy();
  const ok = { th: true, en: english };
  editJson(dir, 'en', (c) => { c._approved = english; });
  editJson(dir, 'clinic', (c) => { Object.assign(c, { line_verified: true, maps_verified: true, site_url: siteUrl }); });
  editJson(dir, 'services', (list) => list.map((s) => ({ ...s, approved: ok })));
  editJson(dir, 'reviews', (list) => list.map((r) => ({ ...r, approved: ok })));
  editJson(dir, 'faq', (f) => ({ ...f, reviewed: '2026-12-20', questions: f.questions.map((q) => ({ ...q, approved: { th: true, en: english && q.question.en !== null } })) }));
  more((name, change) => editJson(dir, name, change));
  return dir;
}

// The real templates without their placeholder markers (comments, data-ph, badges), so that a release can pass the gate.
export function templatesWithoutMarkers() {
  const dir = mkdtempSync(join(tmpdir(), 'dente-en-tpl-'));
  cpSync(join(ROOT, 'templates'), dir, { recursive: true });
  for (const f of readdirSync(dir, { recursive: true })) {
    if (!f.endsWith('.html')) continue;
    const file = join(dir, f);
    writeFileSync(file, readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/ data-ph="[^"]*"/g, '').replace(/<span class="sample-badge[^"]*"[^>]*>ตัวอย่าง<\/span>/g, ''));
  }
  return dir;
}

// Every link, picture and file a built site points to that is not there, and every #anchor that is not on its page.
export function deadLinks(outDir, written) {
  const html = Object.fromEntries(written.map((p) => [p, readFileSync(join(outDir, p), 'utf8').replace(/<!--[\s\S]*?-->/g, '')]));
  const dead = [];
  for (const [page, text] of Object.entries(html)) {
    const urls = [...text.matchAll(/\s(?:href|src)="([^"]*)"/g)].map((m) => m[1]);
    for (const [, set] of text.matchAll(/\ssrcset="([^"]*)"/g)) urls.push(...set.split(',').map((s) => s.trim().split(/\s+/)[0]));
    for (const url of new Set(urls)) {
      if (/^(?:https?:|tel:)/.test(url)) continue;
      const [path, anchor] = url.split('#');
      let target = path === '' ? page : posix.normalize(path.startsWith('/') ? path.slice(1) : posix.join(posix.dirname(page), path));
      if (target === '.' || target === './' || target.endsWith('/')) target = posix.join(target, 'index.html');
      if (!existsSync(join(outDir, target))) dead.push(`${page}: ${url}`);
      else if (anchor && !html[target]?.includes(` id="${anchor}"`)) dead.push(`${page}: ${url} (no such id)`);
    }
  }
  return dead;
}

// Thai text on an English page that is not inside an element marked lang="th" (texts and attribute values). JSON-LD is data for
// search engines, not page text (Task 10: it holds the clinic's Thai name).
export const unmarkedThai = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '').replace(/<(\w+)\b[^>]*\slang="th"[^>]*>[^<]*<\/\1>/g, '')
  .match(/[^\n<>"]*[฀-๿][^\n<>"]*/g) ?? [];
