import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterForMode } from '../filter.mjs';

const today = '2026-11-30';
const items = [
  { id: 'both', approved: { th: true, en: true } },
  { id: 'th-only', approved: { th: true, en: false } },
  { id: 'none', approved: { th: false, en: false } },
  { id: 'ph', approved: { th: true, en: true }, placeholder: true },
  { id: 'expired', approved: { th: true, en: true }, end: '2026-11-29' },
  { id: 'future', approved: { th: true, en: true }, start: '2026-12-01' },
  { id: 'last-day', approved: { th: true, en: true }, start: '2026-11-01', end: '2026-11-30' },
];

const ids = (list) => list.map((x) => x.id);

test('filterForMode release en: drops approved.en=false, placeholders, expired and not-started', () => {
  const { published, skipped } = filterForMode(items, { mode: 'release', lang: 'en', today });
  assert.deepEqual(ids(published), ['both', 'last-day']);
  assert.deepEqual(skipped, [
    { id: 'th-only', reason: 'unapproved' },
    { id: 'none', reason: 'unapproved' },
    { id: 'ph', reason: 'placeholder' },
    { id: 'expired', reason: 'expired' },
    { id: 'future', reason: 'not-started' },
  ]);
});

test('filterForMode release th: keeps an item approved for th even when en is false', () => {
  const { published } = filterForMode(items, { mode: 'release', lang: 'th', today });
  assert.deepEqual(ids(published), ['both', 'th-only', 'last-day']);
  assert.ok(published.every((x) => !x._preview));
});

test('filterForMode preview: keeps unapproved and placeholder items, marked _preview', () => {
  const { published, skipped } = filterForMode(items, { mode: 'preview', lang: 'en', today });
  assert.deepEqual(ids(published), ['both', 'th-only', 'none', 'ph', 'last-day']);
  const byId = Object.fromEntries(published.map((x) => [x.id, x]));
  assert.equal(byId['th-only']._preview, true);
  assert.equal(byId.none._preview, true);
  assert.equal(byId.ph._preview, true);
  assert.ok(!byId.both._preview);
  assert.deepEqual(skipped, [
    { id: 'expired', reason: 'expired' },
    { id: 'future', reason: 'not-started' },
  ]);
});

test('filterForMode: an item without approved counts as unapproved', () => {
  const { published, skipped } = filterForMode([{ id: 'x' }], { mode: 'release', lang: 'th', today });
  assert.deepEqual(published, []);
  assert.deepEqual(skipped, [{ id: 'x', reason: 'unapproved' }]);
});

test('filterForMode does not mutate its input items', () => {
  const input = [{ id: 'x', approved: { th: false, en: false } }];
  const copy = structuredClone(input);
  filterForMode(input, { mode: 'preview', lang: 'th', today });
  assert.deepEqual(input, copy);
});

test('filterForMode rejects an unknown mode or lang', () => {
  assert.throws(() => filterForMode([], { mode: 'draft', lang: 'th', today }), /draft/);
  assert.throws(() => filterForMode([], { mode: 'release', lang: 'fr', today }), /fr/);
});
