// P2-A5: the home page comes alive. What stands in the built page and in the sources; how it moves is looked at in a browser
// (for-claude/scripts/p2-a5-*.playwright.js). Dentists are invented.
import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-29T05:00:00Z');
const tmp = (label) => mkdtempSync(join(tmpdir(), `dente-a5-${label}-`));
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const source = (p) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
// edits: { "clinic.json": (data) => { change it } }
function run(edits = {}) {
  const contentDir = tmp('content'), outDir = join(tmp('out'), 'dist'), privateDir = tmp('private');
  writeFileSync(join(privateDir, 'dentists.json'), JSON.stringify(Array.from({ length: 7 }, (_, i) => ({
    id: `dentist-${i + 1}`, name: { th: `ทพ.สมมุติ คนที่${i + 1}`, en: null }, licence_no: `ท.9000${i + 1}`, qualification: null, photo: null, approved: { th: false, en: false },
  }))));
  cpSync(join(ROOT, 'content'), contentDir, { recursive: true });
  for (const [name, change] of Object.entries(edits)) {
    const data = json(join(contentDir, name));
    change(data);
    writeFileSync(join(contentDir, name), JSON.stringify(data));
  }
  const result = build({ mode: 'preview', outDir, contentDir, now: NOW, privateDir });
  assert.equal(result.exitCode, 0, result.report.join('\n'));
  return (p = 'index.html') => readFileSync(join(outDir, p), 'utf8');
}
let cached;
const seed = (p) => (cached ??= run())(p);

// ---------- the water over the hero ----------

test('water: between the hero and what follows, hidden from a screen reader, on both homes', () => {
  for (const p of ['index.html', 'en/index.html']) {
    assert.match(seed(p), /<div class="sea">\s*<section class="hero"[\s\S]*?<\/section>\s*(?:<!--[^>]*-->\s*)?<div class="tide" aria-hidden="true"><svg [^>]*focusable="false">(?:<path class="tide__(?:back|middle|front)" d="[^"]+"\/>){3}<\/svg><\/div>\s*<div class="sea__front">/, p);
  }
});

test('water: the still picture is the first moment of the moving one', () => {
  execFileSync(process.execPath, [join(ROOT, 'for-claude/scripts/make-tide.mjs'), '--check'], { cwd: ROOT, stdio: 'pipe' });
});

test('water: without a promotion the next section stands in the same place', () => {
  const html = run({ 'promotions.json': (list) => { list.length = 0; } })();
  assert.doesNotMatch(html, /id="promotions"/);
  assert.match(/<div class="sea__front">[\s\S]*/.exec(html)[0], /^<div class="sea__front">\s*<link [^>]*>(?:\s|<!--[\s\S]*?-->|<div class="rip">)*<section id="why"/);
});
