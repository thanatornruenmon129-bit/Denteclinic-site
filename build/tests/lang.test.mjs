import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickLang } from '../lang.mjs';

function collector() {
  const calls = [];
  const warn = (message, path) => calls.push({ message, path });
  return { calls, warn };
}

test('pickLang flattens a bilingual leaf to the chosen language', () => {
  const { calls, warn } = collector();
  assert.deepEqual(pickLang({ name: { th: 'ก', en: 'a' } }, 'en', warn), { name: 'a' });
  assert.deepEqual(pickLang({ name: { th: 'ก', en: 'a' } }, 'th', warn), { name: 'ก' });
  assert.equal(calls.length, 0);
});

test('pickLang: a null English field warns with the full path and yields undefined', () => {
  const { calls, warn } = collector();
  const services = [
    { name: { th: 'ก', en: 'a' } },
    { name: { th: 'ข', en: 'b' } },
    { name: { th: 'ค', en: null } },
  ];
  const out = pickLang(services, 'en', warn, 'services');
  assert.equal(out[2].name, undefined);
  assert.equal(out[0].name, 'a');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, 'services[2].name');
  assert.match(calls[0].message, /en/);
});

test('pickLang: missing and empty English also warn', () => {
  const { calls, warn } = collector();
  const out = pickLang({ a: { th: 'ก' }, b: { th: 'ข', en: '' } }, 'en', warn, 'x');
  assert.equal(out.a, undefined);
  assert.equal(out.b, undefined);
  assert.deepEqual(calls.map((c) => c.path), ['x.a', 'x.b']);
});

test('pickLang: a null English field deep inside a nested item warns with the full path', () => {
  const { calls, warn } = collector();
  const content = {
    services: [
      { id: 's0', steps: [{ title: { th: 'ก', en: 'a' } }] },
      { id: 's1', steps: [{ title: { th: 'ก', en: 'a' } }, { title: { th: 'ข', en: 'b' }, notes: [{ th: 'ค', en: null }] }] },
    ],
  };
  const out = pickLang(content, 'en', warn, 'content');
  assert.equal(out.services[1].steps[1].notes[0], undefined);
  assert.equal(out.services[1].steps[1].title, 'b');
  assert.deepEqual(calls.map((c) => c.path), ['content.services[1].steps[1].notes[0]']);
});

test('pickLang recurses through nested arrays', () => {
  const { warn } = collector();
  assert.deepEqual(pickLang([[{ th: 'ก', en: 'a' }], [{ th: 'ข', en: 'b' }]], 'en', warn), [['a'], ['b']]);
});

test('pickLang: a plain object like {th_extra:1} is not treated as bilingual', () => {
  const { calls, warn } = collector();
  assert.deepEqual(pickLang({ th_extra: 1 }, 'en', warn), { th_extra: 1 });
  assert.deepEqual(pickLang({ th: 'ก', other: 2 }, 'en', warn), { th: 'ก', other: 2 });
  assert.equal(calls.length, 0);
});

test('pickLang flattens a bilingual list of texts as one leaf (Task 3b); null or empty counts as missing', () => {
  const { calls, warn } = collector();
  const item = { steps: { th: ['ก', 'ข'], en: null }, suits: { th: ['ค'], en: [] } };
  assert.deepEqual(pickLang(item, 'th', warn), { steps: ['ก', 'ข'], suits: ['ค'] });
  assert.equal(calls.length, 0);
  assert.deepEqual(pickLang(item, 'en', warn), { steps: undefined, suits: undefined });
  assert.deepEqual(calls.map((c) => c.path), ['steps', 'suits']);
});

test('pickLang leaves approved flags {th:bool, en:bool} untouched', () => {
  const { calls, warn } = collector();
  assert.deepEqual(pickLang({ approved: { th: true, en: false } }, 'en', warn), { approved: { th: true, en: false } });
  assert.equal(calls.length, 0);
});

test('pickLang keeps scalars and does not mutate its input', () => {
  const { warn } = collector();
  const input = { id: 'x', n: 3, ok: true, none: null, name: { th: 'ก', en: 'a' } };
  const copy = structuredClone(input);
  assert.deepEqual(pickLang(input, 'th', warn), { id: 'x', n: 3, ok: true, none: null, name: 'ก' });
  assert.deepEqual(input, copy);
});

test('pickLang: the root path defaults to empty, so a top-level field path has no leading dot', () => {
  const { calls, warn } = collector();
  pickLang({ name: { th: 'ก', en: null } }, 'en', warn);
  assert.equal(calls[0].path, 'name');
});
