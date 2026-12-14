import { test } from 'node:test';
import assert from 'node:assert/strict';
import { relUrl } from '../urls.mjs';

test('relUrl: file link from a nested page climbs to the root', () => {
  assert.equal(relUrl('/en/about/', '/assets/css/main.css', 'preview'), '../../assets/css/main.css');
  assert.equal(relUrl('/en/about/', '/assets/css/main.css', 'release'), '../../assets/css/main.css');
});

test('relUrl: page link ends in index.html in preview (works from file://)', () => {
  assert.equal(relUrl('/', '/en/', 'preview'), 'en/index.html');
  assert.equal(relUrl('/', '/', 'preview'), 'index.html');
  assert.equal(relUrl('/en/', '/', 'preview'), '../index.html');
});

test('relUrl: page link ends in / in release', () => {
  assert.equal(relUrl('/en/', '/', 'release'), '../');
  assert.equal(relUrl('/', '/en/', 'release'), 'en/');
  assert.equal(relUrl('/', '/', 'release'), './');
});

test('relUrl: sibling pages and deeper pages', () => {
  assert.equal(relUrl('/services/braces/', '/services/whitening/', 'preview'), '../whitening/index.html');
  assert.equal(relUrl('/en/services/', '/en/services/braces/', 'release'), 'braces/');
  assert.equal(relUrl('/en/services/braces/', '/contact/', 'preview'), '../../../contact/index.html');
});

test('relUrl: an anchor stays after index.html in preview and after / in release', () => {
  assert.equal(relUrl('/en/', '/#faq', 'preview'), '../index.html#faq');
  assert.equal(relUrl('/', '/#faq', 'release'), './#faq');
  assert.equal(relUrl('/', '/#faq', 'preview'), 'index.html#faq');
});

test('relUrl never returns a root-absolute URL', () => {
  const cases = [['/', '/assets/js/main.js'], ['/en/', '/en/'], ['/a/b/c/', '/a/b/c/x.png']];
  for (const [from, to] of cases) {
    for (const mode of ['preview', 'release']) {
      assert.ok(!relUrl(from, to, mode).startsWith('/'), `${from} -> ${to} (${mode})`);
    }
  }
});

test('relUrl rejects paths that are not site paths', () => {
  assert.throws(() => relUrl('en/', '/', 'preview'), /en\//);
  assert.throws(() => relUrl('/', 'https://example.com/', 'preview'), /https/);
  assert.throws(() => relUrl('/', '/', 'draft'), /draft/);
});
