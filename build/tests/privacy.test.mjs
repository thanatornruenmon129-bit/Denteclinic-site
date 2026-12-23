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
