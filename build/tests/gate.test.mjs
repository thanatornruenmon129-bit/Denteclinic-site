import { test } from 'node:test';
import assert from 'node:assert/strict';
import { releaseGate } from '../gate.mjs';

const clean = '<!doctype html><html lang="th"><body><p>ทันตกรรม</p></body></html>';

test('releaseGate passes a page with no placeholder markers', () => {
  const r = releaseGate([{ path: 'index.html', html: clean }]);
  assert.equal(r.ok, true);
  assert.deepEqual(r.problems, []);
});

const cases = [
  ['data-ph', '<a href="#" data-ph="page-todo">x</a>'],
  ['sample-badge', '<span class="sample-badge">x</span>'],
  ['[PH', '<!-- [PH] title to confirm -->'],
  ['{{', '<p>{{clinic.phone}}</p>'],
  ['ตัวอย่าง badge', '<span class="badge">ตัวอย่าง</span>'],
];

for (const [marker, snippet] of cases) {
  test(`releaseGate flags ${marker} with the file and the marker`, () => {
    const html = clean.replace('<p>ทันตกรรม</p>', `<p>ทันตกรรม</p>\n${snippet}`);
    const r = releaseGate([
      { path: 'index.html', html: clean },
      { path: 'en/index.html', html },
    ]);
    assert.equal(r.ok, false);
    assert.equal(r.problems.length, 1, r.problems.join('\n'));
    assert.ok(r.problems[0].includes('en/index.html'), r.problems[0]);
    assert.ok(r.problems[0].includes(marker), r.problems[0]);
    assert.ok(r.problems[0].includes('line 2'), r.problems[0]);
  });
}

test('releaseGate reports each marker once per file, with how many times it occurs', () => {
  const html = '<a data-ph="a">1</a>\n<a data-ph="b">2</a>\n<span class="sample-badge">ตัวอย่าง</span>';
  const r = releaseGate([{ path: 'index.html', html }]);
  assert.equal(r.ok, false);
  const dataPh = r.problems.filter((p) => p.includes('data-ph'));
  assert.equal(dataPh.length, 1);
  assert.ok(dataPh[0].includes('2 times'), dataPh[0]);
  assert.ok(r.problems.some((p) => p.includes('sample-badge')));
});

test('releaseGate does not flag the word ตัวอย่าง in running text', () => {
  const r = releaseGate([{ path: 'index.html', html: '<p>ตัวอย่างการดูแลฟัน เช่น แปรงฟันวันละ 2 ครั้ง</p>' }]);
  assert.equal(r.ok, true, r.problems.join('\n'));
});
