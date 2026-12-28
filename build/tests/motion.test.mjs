// Phase 2 (P2-A2, MASTER v1.34 §7.7): motion stands inside prefers-reduced-motion: no-preference, in styles and in scripts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { motionOutside, nestedKeyframes, scriptMoves } from '../../for-claude/scripts/lib.mjs';

const IN = '@media (prefers-reduced-motion: no-preference) {';
test('styles: motion outside the question is named with its line, inside it is fine', () => {
  const css = (s) => motionOutside(s).map((m) => `${m.line} ${m.what}`);
  assert.deepEqual(css('a { color: red; }\nb {\n  animation: x 1s;\n}'), ['3 animation']);
  assert.deepEqual(css('@keyframes x { to { opacity: 1; } }'), ['1 animation']);
  assert.deepEqual(css('a { transition: color .2s, transform .2s cubic-bezier(.2, 1, .3, 1); }'), ['1 transition of transform']);
  assert.deepEqual(css('html { scroll-behavior: smooth }'), ['1 smooth scrolling']);
  assert.deepEqual(css(`${IN} @keyframes x { to { opacity: 1; } } a { animation: x 1s; transition: transform .2s; } } b { transition: none; animation: none; }`), []);
  assert.deepEqual(css(`${IN} a { b: c; } }\nd { animation: x 1s; }`), ['2 animation']);
  assert.deepEqual(css(`@media (min-width: 1px) { ${IN} a { animation: x 1s; } } a { animation: x 1s; } }`), ['1 animation']);
  assert.deepEqual(css('/* animation: x; */ a { content: "{"; transition: background-color .1s; }'), []);
});
test('styles: keyframes inside a style rule are named, inside @layer and @media they are fine', () => {
  const css = (s) => nestedKeyframes(s).map((k) => `${k.line} ${k.text} in ${k.rule}`);
  assert.deepEqual(css(`@layer c { @media screen {\n .a { ${IN}\n @keyframes x { to { opacity: 1; } } } } } }`), ['3 @keyframes x in .a']);
  assert.deepEqual(css(`@layer c { ${IN} @keyframes x { from { opacity: 0; } to { opacity: 1; } } .a { animation: x 1s; } } }`), []);
  assert.deepEqual(css('/* .a { @keyframes x {} } */ .a { content: "{"; } @keyframes y { to { opacity: 1; } }'), []);
});
test('scripts: one that moves something asks first', () => {
  assert.equal(scriptMoves('requestAnimationFrame(f)'), true);
  assert.equal(scriptMoves("x.scrollTo({ behavior: 'smooth' })"), true);
  assert.equal(scriptMoves("matchMedia('(prefers-reduced-motion: reduce)'); requestAnimationFrame(f)"), false);
  assert.equal(scriptMoves('var a = 1;'), false);
});
