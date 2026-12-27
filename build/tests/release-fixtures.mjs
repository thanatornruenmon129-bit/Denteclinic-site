// TEST DATA ONLY (Task 8): since /contact/, /privacy/ and 404.html are always built, and a release needs a finished privacy page,
// every test that wants a passing release uses these. The legal name, period, recipients and date below are invented: never copy
// any of this into content/.
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

export const SITE_URL = 'https://dente.example';

export const OPEN_FIELDS = {
  controller: { th: 'บริษัททดสอบ ไม่มีจริง', en: null },
  retention: { th: 'ระยะเวลาทดสอบ', en: null },
  recipients: { th: 'ผู้รับทดสอบ', en: null },
  effective: '2099-01-02',
};

// Changes one JSON file of a content folder.
export function editJson(dir, name, change) {
  const file = join(dir, `${name}.json`);
  const data = JSON.parse(readFileSync(file, 'utf8'));
  writeFileSync(file, JSON.stringify(change(data) ?? data));
}

// Finishes the privacy page in a content folder (default: a new copy of content/). Returns the folder.
export function finishPrivacy(dir) {
  if (!dir) {
    dir = mkdtempSync(join(tmpdir(), 'dente-release-content-'));
    cpSync(join(ROOT, 'content'), dir, { recursive: true });
  }
  editJson(dir, 'privacy', (p) => ({ ...p, ...OPEN_FIELDS, approved: { th: true, en: false } }));
  editJson(dir, 'clinic', (c) => ({ ...c, site_url: SITE_URL }));   // Task 10: every release needs the address of the site
  return dir;
}

// Placeholder-free templates of the pages that are always built.
export function plainPages(templatesDir, names = ['promotions', 'contact', 'privacy', '404']) {
  for (const f of names) writeFileSync(join(templatesDir, 'pages', `${f}.html`), '<main id="main"><h1>{{page.title}}</h1></main>\n');
}
