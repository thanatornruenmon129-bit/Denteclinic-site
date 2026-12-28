// P2-A1: makes assets/vendor/three.min.js, three.js as one classic script (window.THREE). The published files are modules, and a browser
// refuses modules when a page is opened by double-click (file://). Nothing in the code is changed: only its import and export lines.
// Usage: node for-claude/scripts/make-three.mjs <folder with three.core.min.js, three.module.min.js, LICENSE and package.json of one version>
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const from = process.argv[2], out = resolve(dirname(fileURLToPath(import.meta.url)), '../../assets/vendor');
const read = (f) => readFileSync(join(from, f), 'utf8'), version = JSON.parse(read('package.json')).version;
const names = (list) => list.split(',').map((x) => x.trim().split(' as ')).map(([a, b = a]) => [a, b]);
const EXPORT = /export\s*\{([^}]*)\};?/g, FROM = /export\s*\{[^}]*\}\s*from\s*["']\.\/three\.core\.min\.js["'];?/g;
const IMPORT = /import\s*\{([^}]*)\}\s*from\s*["']\.\/three\.core\.min\.js["'];?/g;
function body(src) {
  const given = [];
  const code = src.replace(/^\/\*\*[\s\S]*?\*\//, '').replace(FROM, '')   // re-exports of the core: the whole core is passed on below
    .replace(IMPORT, (_, l) => `const {${names(l).map(([a, b]) => (a === b ? a : `${a}:${b}`)).join(',')}}=core;`)
    .replace(EXPORT, (_, l) => { given.push(...names(l)); return ''; });
  if (/(^|[;}\n])\s*(import|export)[\s{*]/.test(code)) throw new Error('an import or export line is left');
  return `${code}\nreturn {${given.map(([a, b]) => `${b}:${a}`).join(',')}};`;
}
writeFileSync(join(out, 'three.min.js'), `/**\n * three.js ${version}, https://threejs.org\n * Copyright 2010-2026 Three.js Authors\n * SPDX-License-Identifier: MIT (LICENSE-three.txt)\n`
  + ` * Made into a classic script by for-claude/scripts/make-three.mjs\n */\n(function(){'use strict';const core=(function(){${body(read('three.core.min.js'))}})();\n`
  + `window.THREE=Object.assign({},core,(function(){${body(read('three.module.min.js'))}})());})();\n`);
copyFileSync(join(from, 'LICENSE'), join(out, 'LICENSE-three.txt'));
console.log(`three ${version} written`);
