// check-private (Task 4a, Pao 2026-12-23): no file tracked by git may hold a dentist's name, licence number or portrait
// from content-private/. Reads the working copy and, where it differs, the staged copy. Prints file and line only.
// Without content-private/ (another computer) there is nothing to compare with, so it passes and says so.
// CHECK_ROOT points it at another repository (self-tests).
// Usage: node for-claude/scripts/check-private.mjs
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, reporter } from './lib.mjs';
import { PRIVATE_NAME, findPrivate, pictureFinder, pictureSize } from '../../build/privacy.mjs';

// Known earlier exceptions, by exact path, for the licensee's own entry only (clinic.json "licensee"). From the brief:
// the name in the first two files, the sample licence number in the next two. The other names were allowed by Pao on
// 2026-12-23: they are in pushed history.
const ALLOW = {
  'content/clinic.json': ['name'],
  'for-claude/reference/confirmed-facts.md': ['name'],
  'build/tests/content.test.mjs': ['name', 'licence number'],
  'for-claude/plans/2026-11-28-phase1-task1-engine.md': ['name', 'licence number'],
  'for-claude/decisions.md': ['name'],
  'for-claude/progress.md': ['name'],
  'for-claude/reference/DENTE_CLINIC_MASTER_REFERENCE.md': ['name'],
};
const BINARY = /\.(?:png|jpe?g|webp|avif|gif|ico|pdf|woff2?|ttf|otf|zip|mp4)$/i;

const r = reporter('check-private');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 28 });
const list = (...args) => git(...args).toString('utf8').split('\0').filter(Boolean);
const json = (path) => JSON.parse(readFileSync(join(ROOT, path), 'utf8').replace(/^\uFEFF/, ''));

// "<mode> <blob> <stage>\t<path>"
const tracked = list('ls-files', '-s', '-z').map((l) => ({ blob: l.split(' ')[1], path: l.slice(l.indexOf('\t') + 1) }));
for (const { path } of tracked) if (path.startsWith('content-private/')) r.fail(`${path}: a private file is tracked by git`);
// Phase 2 (P2-A2): these names belong to the pictures, cut-outs, small portraits and outlines of content-private/dentists/ only
for (const { path } of tracked) if (PRIVATE_NAME.test(path)) r.fail(`${path}: named like a picture, a small portrait or an outline of a dentist`);

if (!existsSync(join(ROOT, 'content-private', 'dentists.json'))) {
  r.note('no content-private/dentists.json on this computer: nothing to compare');
  r.done();
}
const dentists = json('content-private/dentists.json');

const files = [];
for (const { path } of tracked) {
  const text = !BINARY.test(path) && existsSync(join(ROOT, path)) ? readFileSync(join(ROOT, path), 'utf8') : '';
  files.push({ path, text });
}
for (const path of list('diff', '--name-only', '-z')) if (!BINARY.test(path)) files.push({ path, text: git('show', `:${path}`).toString('utf8') });

const found = findPrivate({ files, dentists, licensee: json('content/clinic.json').licensee, allow: ALLOW });
const lines = new Set(found.map((f) => `${f.line ? `${f.path}:${f.line}` : `${f.path} (file name)`}: a dentist's ${f.kind}`));
for (const line of lines) r.fail(line);

// A tracked file with exactly the bytes of a private portrait (git's own blob hash).
const photoDir = join(ROOT, 'content-private', 'dentists');
const photos = existsSync(photoDir) ? readdirSync(photoDir) : [];
const blobs = new Set(photos.map((f) => {
  const bytes = readFileSync(join(photoDir, f));
  return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
}));
for (const { path, blob } of tracked) if (blobs.has(blob)) r.fail(`${path}: a copy of a private portrait`);


// Phase 2 (P2-A2): a picture written into a text (base64), an outline drawn in a text, a picture saved again in the size of a cut-out or (P2-A6) of the half-length pictures.
const isPicture = (f) => /\.(?:webp|png|jpe?g)$/i.test(f);
const finder = pictureFinder({
  pictures: photos.filter(isPicture).map((f) => readFileSync(join(photoDir, f))),
  outlines: photos.filter((f) => f.endsWith('.json')).map((f) => readFileSync(join(photoDir, f), 'utf8')),
});
for (const { path, text } of files) { const kind = finder(text); if (kind) r.fail(`${path}: holds a dentist's ${kind}`); }
const cutouts = new Set(photos.filter((f) => /-(?:cutout|soft)\./.test(f)).map((f) => String(pictureSize(readFileSync(join(photoDir, f))))));
for (const { path } of tracked) {
  if (cutouts.size && /\.(?:webp|png)$/i.test(path) && existsSync(join(ROOT, path)) && cutouts.has(String(pictureSize(readFileSync(join(ROOT, path)))))) r.fail(`${path}: a picture in exactly the size of a dentist's picture`);
}

r.note(`${tracked.length} tracked files compared with ${dentists.length} dentists and ${photos.length} portrait files`);
r.done();
