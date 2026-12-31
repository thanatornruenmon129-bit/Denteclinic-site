// Task 4a (P1-A9): no tracked file may hold a dentist's name, licence number or portrait. Every name here is invented.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findPrivate } from '../privacy.mjs';

const SCRIPT = fileURLToPath(new URL('../../for-claude/scripts/check-private.mjs', import.meta.url));
const DENTISTS = [
  { id: 'd1', name: { th: 'ทพญ.กขคง สมมุติหนึ่ง', en: null }, licence_no: 'ท.90001' },
  { id: 'd2', name: { th: 'ทพ.จฉชซ สมมุติสอง', en: 'Invented Persontwo' }, licence_no: 'ท.90002' },
];
const LICENSEE = 'ทพญ.กขคง สมมุติหนึ่ง';
const find = (text, opts = {}) => findPrivate({ files: [{ path: 'a.md', text }], dentists: DENTISTS, licensee: LICENSEE, ...opts });

test('privacy: a full name, a first name, a surname, an English name and a licence number are each found, with file and line', () => {
  for (const [text, kind] of [['ทพ.จฉชซ สมมุติสอง', 'name'], ['คุณจฉชซมาแล้ว', 'name'], ['นามสกุล สมมุติสอง', 'name'], ['by invented persontwo', 'name'], ['เลขที่ ท.90002', 'licence number'], ['no 90002.', 'licence number']]) {
    assert.deepEqual(find(`x\ny\n${text}\n`), [{ path: 'a.md', line: 3, kind }], text);
  }
});

test('privacy: other spacing and invisible characters do not hide a value', () => {
  assert.equal(find('ทพ. จฉชซ\u00a0 สมมุติ\u2060สอง').length, 1);
  assert.equal(find('ท. 90002').length, 1);
});

test('privacy: a longer number, clean text and an empty list give nothing', () => {
  assert.deepEqual(find('190002 900021 สมมุติ ทันตแพทย์'), []);
  assert.deepEqual(find('ทพ.จฉชซ', { dentists: [{ id: 'x', name: { th: null, en: null }, licence_no: null }] }), []);
});

test('privacy: a value in a file name is found (line 0)', () => {
  assert.deepEqual(findPrivate({ files: [{ path: 'img/90002.png', text: '' }], dentists: DENTISTS }), [{ path: 'img/90002.png', line: 0, kind: 'licence number' }]);
});

test('privacy: an exception covers one exact path, one kind, and only the licensee', () => {
  const allow = { 'a.md': ['name'] };
  assert.deepEqual(find(LICENSEE, { allow }), []);
  assert.equal(find(LICENSEE, { allow: { 'b.md': ['name'] } }).length, 1, 'other path');
  assert.equal(find('ท.90001', { allow }).length, 1, 'other kind');
  assert.equal(find('ทพ.จฉชซ สมมุติสอง', { allow }).length, 1, 'other dentist');
  assert.equal(find(`${LICENSEE} กับ จฉชซ`, { allow }).length, 1, 'both on one line');
});

// ---------- the script, on a small git repository ----------

function repo(files, { untracked = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'dente-4a-repo-'));
  const git = (...a) => execFileSync('git', ['-c', 'core.autocrlf=false', ...a], { cwd: dir, stdio: ['ignore', 'pipe', 'ignore'] });
  const put = (all) => { for (const [p, v] of Object.entries(all)) { mkdirSync(dirname(join(dir, p)), { recursive: true }); writeFileSync(join(dir, p), v); } };
  git('init', '-q');
  put({ 'content/clinic.json': JSON.stringify({ licensee: LICENSEE }), ...files });
  git('add', '.');
  put(untracked);
  return dir;
}
const run = (dir) => { const r = spawnSync(process.execPath, [SCRIPT], { encoding: 'utf8', env: { ...process.env, CHECK_ROOT: dir } }); return { code: r.status, out: r.stdout + r.stderr }; };
const PRIVATE = { 'content-private/dentists.json': JSON.stringify(DENTISTS), 'content-private/dentists/p-320.webp': 'portrait-bytes' };
const noValues = (out) => assert.doesNotMatch(out, /จฉชซ|สมมุติ|กขคง|9000|Persontwo/i);

test('check-private: passes on a clean repository; the licensee in clinic.json is a known exception', () => {
  const r = run(repo({ 'a.md': 'hello' }, { untracked: PRIVATE }));
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /check-private: PASS/);
});

test('check-private: fails with file and line, never the value', () => {
  const r = run(repo({ 'a.md': 'x\nทพ.จฉชซ สมมุติสอง ท.90002\n' }, { untracked: PRIVATE }));
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /a\.md:2/);
  noValues(r.out);
});

test('check-private: a staged value is found even when the working copy is already clean', () => {
  const r = run(repo({ 'a.md': 'ท.90002' }, { untracked: { ...PRIVATE, 'a.md': 'clean' } }));
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /a\.md:1/);
});

test('check-private: a tracked copy of a portrait and a tracked content-private file both fail', () => {
  const copy = run(repo({ 'shots/x.webp': 'portrait-bytes' }, { untracked: PRIVATE }));
  assert.equal(copy.code, 1, copy.out);
  assert.match(copy.out, /shots\/x\.webp/);
  const tracked = run(repo(PRIVATE));
  assert.equal(tracked.code, 1, tracked.out);
  assert.match(tracked.out, /content-private\/dentists\.json/);
  noValues(tracked.out);
});

test('check-private: without content-private/ it passes and says that nothing was compared', () => {
  const r = run(repo({ 'a.md': 'x' }));
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /nothing to compare/);
});

// ---------- Phase 2 (P2-A2): cut-outs and outlines ----------

const png = (w, h, seed) => { const b = Buffer.alloc(900, seed); b.writeUInt32BE(0x89504e47, 0); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); for (let i = 40; i < 900; i++) b[i] = (i * seed * 7) % 251; return b; };
const CUT = png(720, 960, 3);
const OUTLINE = JSON.stringify([['M12.5 30L44 51.5L90 70L101 99L140 120Z']]);
const WITH_CUT = { ...PRIVATE, 'content-private/dentists/p-cutout.webp': CUT, 'content-private/dentists/p-soft.webp': png(730, 900, 9), 'content-private/dentists/p-soft-face.webp': png(192, 192, 9), 'content-private/dentists/p-outline.json': OUTLINE };

test('check-private: a cut-out or an outline in git is found, whatever way it got there', () => {
  const page = (b) => `<img src="data:image/webp;base64,${b.toString('base64')}">`;
  const cases = {
    'an exact copy': [{ 'assets/a.webp': CUT }, /assets\/a\.webp: a copy of a private portrait/],
    'written into a page': [{ 'a.html': page(CUT) }, /a\.html: holds a dentist's picture/],
    'written into a page, one byte later': [{ 'a.html': page(Buffer.concat([Buffer.from('x'), CUT])) }, /a\.html: holds a dentist's picture/],
    'saved again': [{ 'shot.png': png(720, 960, 5) }, /shot\.png: a picture in exactly the size of a dentist's picture/],
    'the outline as another path': [{ 'a.svg': '<path d="M 44,51.5 90,70 101,99 140,120 z"/>' }, /a\.svg: holds a dentist's outline/],
    'saved again, half length': [{ 'shot.png': png(730, 900, 5) }, /shot\.png: a picture in exactly the size of/],
    'half length, by its name': [{ 'x/p-soft.webp': 'other bytes' }, /p-soft\.webp: named like/],
    'the soft portrait, by its name': [{ 'x/p-soft-face.webp': 'other bytes' }, /p-soft-face\.webp: named like/],
    'by its name': [{ 'x/p-cutout.png': 'other bytes' }, /p-cutout\.png: named like/],
    'the outline file by its name': [{ 'x/p-outline.json': '[]' }, /p-outline\.json: named like/],
  };
  for (const [name, [files, want]] of Object.entries(cases)) {
    const r = run(repo(files, { untracked: WITH_CUT }));
    assert.equal(r.code, 1, `${name}: ${r.out}`);
    assert.match(r.out, want, name);
  }
  const clean = run(repo({ 'a.svg': '<path d="M 44,51.5 90,70 101,99z"/>', 'b.png': png(960, 720, 5) }, { untracked: WITH_CUT }));
  assert.equal(clean.code, 0, clean.out);
});

test('check-private: the names of cut-outs and outlines are refused on a computer without the private folder too', () => {
  for (const f of ['p-face.webp', 'p-soft.webp', 'p-soft-face.webp']) assert.equal(run(repo({ [`x/${f}`]: 'x' })).code, 1, f);
  assert.equal(run(repo({ 'x/2026-dentists-soft.md': 'x', 'x/icon-192.png': 'x' })).code, 0);
});
