// TEST DATA ONLY (Task 8): since /contact/, /privacy/ and 404.html are always built, and a release needs a finished privacy page,
// every test that wants a passing release uses these. The legal name, period, recipients and date below are invented: never copy
// any of this into content/.
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KEEP_WORDS } from '../units.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

export const SITE_URL = 'https://dente.example';

export const OPEN_FIELDS = {
  controller: { th: 'บริษัททดสอบ ไม่มีจริง', en: null },
  retention: { th: 'ระยะเวลาทดสอบ', en: null },
  recipients: { th: 'ผู้รับทดสอบ', en: null },
  effective: '2099-01-02',
};

// A page without the spans of KEEP_WORDS (Task 11), for tests that compare the texts letter by letter; every other span stays.
const KEPT = new RegExp(`<span class="nobreak">(${KEEP_WORDS.join('|')})</span>`, 'g');
export const plainWords = (html) => html.replace(KEPT, '$1');

// Changes one JSON file of a content folder.
export function editJson(dir, name, change) {
  const file = join(dir, `${name}.json`);
  const data = JSON.parse(readFileSync(file, 'utf8'));
  writeFileSync(file, JSON.stringify(change(data) ?? data));
}

// Task 11: a release needs a real, signed-off hero photo. The tests have none, so they use a picture that is only a file name here
// (1 × 1 pixel); for a build to look at, `pictures` is a folder with drawn ones of the same names.
export const HERO_PHOTO = { image: 'hero-fixture', shape: 'cutout', alt: { th: 'ภาพวาดทดสอบ', en: 'Drawn test picture' }, approved: true };
export const PICTURES = {
  'hero-fixture': [480, 768, 1024, 1440],
  ...Object.fromEntries([1, 2, 3, 4].map((n) => [`promo-fixture-${n}`, [320, 640, 960]])),
  ...Object.fromEntries([1, 2, 3].map((n) => [`article-fixture-${n}`, [320, 640, 960]])),
};
const PIXEL = Buffer.from('UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==', 'base64');
const made = new Map();

// A copy of assets/ with the test pictures (one copy per test process).
export function releaseAssets(pictures) {
  if (!made.has(pictures)) {
    const dir = mkdtempSync(join(tmpdir(), 'dente-release-assets-'));
    cpSync(join(ROOT, 'assets'), dir, { recursive: true });
    for (const [name, widths] of Object.entries(PICTURES)) {
      for (const file of widths.map((w) => `${name}-${w}.webp`)) writeFileSync(join(dir, 'img', file), pictures ? readFileSync(join(pictures, file)) : PIXEL);
    }
    made.set(pictures, dir);
  }
  return made.get(pictures);
}

// Finishes what every release needs in a content folder (default: a new copy of content/): the privacy page, the address, and
// since Task 11 LINE, the hero photo (its files: releaseAssets) and one published service, if the folder has none.
// Returns the folder.
export function finishPrivacy(dir) {
  if (!dir) {
    dir = mkdtempSync(join(tmpdir(), 'dente-release-content-'));
    cpSync(join(ROOT, 'content'), dir, { recursive: true });
  }
  editJson(dir, 'privacy', (p) => ({ ...p, ...OPEN_FIELDS, approved: { th: true, en: false } }));
  editJson(dir, 'clinic', (c) => ({ ...c, site_url: SITE_URL, line_verified: true, hero_photo: HERO_PHOTO }));   // Task 10: every release needs the address of the site
  editJson(dir, 'services', (list) => (list.some((s) => s.approved.th) ? list : list.map((s) => (s.id === 'crowns' ? { ...s, approved: { th: true, en: false } } : s))));
  return dir;
}

// Placeholder-free templates of the pages that are always built, and (Task 11: a release has a service) of the services pages
// where the folder has none.
export function plainPages(templatesDir, names = ['promotions', 'contact', 'privacy', '404']) {
  names = [...names, ...['services', 'service'].filter((f) => !existsSync(join(templatesDir, 'pages', `${f}.html`)))];
  for (const f of names) writeFileSync(join(templatesDir, 'pages', `${f}.html`), '<main id="main"><h1>{{page.title}}</h1></main>\n');
}
