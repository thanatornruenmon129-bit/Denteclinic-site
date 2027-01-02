// P2-A10: copies dist/ to for-claude/scratch/p2-a10/after/, writes the list of the pages that must stay the same (pages.json) and compares the files
// of the two sites: for-claude/scratch/p2-a10/before/ is the site as it was. Then p2-a10-same.playwright.js and p2-a10-speed.playwright.js.
import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
const root = resolve(import.meta.dirname, '../..'), dir = join(root, 'for-claude/scratch/p2-a10'), A = join(dir, 'before'), B = join(dir, 'after');
rmSync(B, { recursive: true, force: true }); cpSync(join(root, 'dist'), B, { recursive: true });
const list = (d) => readdirSync(d, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name).slice(d.length + 1).replaceAll('\\', '/')).filter((f) => f !== 'pages.json').sort();
const a = list(A), b = list(B), mine = /services\/(braces|crowns)\//;
const text = (d, f) => readFileSync(join(d, f), 'utf8').replace(/\?v=[\w-]+/g, '');
const pages = b.filter((f) => f.endsWith('.html') && !mine.test(f));
console.log(`${pages.length} other pages; HTML differs in: ${pages.filter((f) => !a.includes(f) || text(A, f) !== text(B, f)).join(', ') || 'none'}`);
console.log('new files:', b.filter((f) => !a.includes(f)).join(', ')); console.log('gone:', a.filter((f) => !b.includes(f)).join(', ') || 'none');
console.log('changed files:', b.filter((f) => a.includes(f) && !f.endsWith('.html') && !readFileSync(join(A, f)).equals(readFileSync(join(B, f)))).join(', '));
writeFileSync(join(B, 'pages.json'), JSON.stringify(pages)); writeFileSync(join(A, 'pages.json'), JSON.stringify(pages));
