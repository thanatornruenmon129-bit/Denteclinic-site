import { test } from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../render.mjs';

test('render escapes & < > " \' in {{path}}', () => {
  assert.equal(render('{{x}}', { x: '<b>&"\'' }), '&lt;b&gt;&amp;&quot;&#39;');
});

test('render keeps Thai tone marks and combining characters byte for byte', () => {
  const thai = 'ปุ๋ย ญี่ปุ่น';
  const out = render('{{x}}', { x: thai });
  assert.equal(out, thai);
  assert.deepEqual(Buffer.from(out, 'utf8'), Buffer.from(thai, 'utf8'));
});

test('render does not escape {{{path}}}', () => {
  assert.equal(render('{{{x}}}', { x: '<b>&"\'</b>' }), '<b>&"\'</b>');
});

test('render resolves dotted paths and numbers', () => {
  assert.equal(render('{{a.b.c}} {{n}}', { a: { b: { c: 'ok' } }, n: 0 }), 'ok 0');
});

test('render strict: a missing path throws with the path in the message', () => {
  assert.throws(() => render('<p>{{clinic.phnoe}}</p>', { clinic: { phone: '1' } }),
    (err) => err instanceof Error && /^Missing value: clinic\.phnoe in /.test(err.message));
  assert.throws(() => render('{{{nope}}}', {}), /Missing value: nope in /);
});

test('render strict: a null or undefined value in an output tag throws', () => {
  assert.throws(() => render('{{x}}', { x: null }), /Missing value: x in /);
  assert.throws(() => render('{{x}}', { x: undefined }), /Missing value: x in /);
});

test('render strict: a missing path inside a partial names the partial', () => {
  assert.throws(() => render('{{> footer}}', {}, { footer: '<p>{{licence}}</p>' }),
    /Missing value: licence in footer/);
});

test('render each: this, this.field and @index', () => {
  assert.equal(render('{{#each list}}[{{@index}}:{{this}}]{{/each}}', { list: ['a', '<'] }), '[0:a][1:&lt;]');
  assert.equal(render('{{#each items}}{{this.name}}{{name}},{{/each}}', { items: [{ name: 'x' }, { name: 'y' }] }), 'xx,yy,');
});

test('render each: outer context is still reachable inside the loop', () => {
  assert.equal(render('{{#each items}}{{name}}-{{site}};{{/each}}', { site: 'D', items: [{ name: 'a' }] }), 'a-D;');
});

test('render each: an empty list renders nothing; a missing list throws', () => {
  assert.equal(render('a{{#each list}}x{{/each}}b', { list: [] }), 'ab');
  assert.throws(() => render('{{#each lsit}}x{{/each}}', { list: [] }), /Missing value: lsit in /);
});

test('render if / else', () => {
  const t = '{{#if on}}yes{{else}}no{{/if}}';
  assert.equal(render(t, { on: true }), 'yes');
  assert.equal(render(t, { on: false }), 'no');
  assert.equal(render(t, { on: [] }), 'no');
  assert.equal(render(t, { on: undefined }), 'no');
  assert.equal(render('{{#if on}}yes{{/if}}', { on: '' }), '');
});

test('render if: a path that does not exist at all throws (typo guard)', () => {
  assert.throws(() => render('{{#if shwo}}x{{/if}}', { show: true }), /Missing value: shwo in /);
});

test('render nests each and if', () => {
  const t = '{{#each items}}{{#if this.on}}{{this.name}}{{else}}-{{/if}}{{/each}}';
  assert.equal(render(t, { items: [{ on: true, name: 'a' }, { on: false, name: 'b' }] }), 'a-');
});

test('render partials get the current context', () => {
  const partials = { item: '<li>{{name}}</li>' };
  assert.equal(render('<ul>{{#each items}}{{> item}}{{/each}}</ul>', { items: [{ name: 'a' }] }, partials), '<ul><li>a</li></ul>');
});

test('render: an unknown partial throws', () => {
  assert.throws(() => render('{{> nav}}', {}, {}), /nav/);
});

test('render: an unclosed block throws', () => {
  assert.throws(() => render('{{#if x}}a', { x: true }), /if/);
  assert.throws(() => render('{{#each x}}a', { x: [] }), /each/);
});
