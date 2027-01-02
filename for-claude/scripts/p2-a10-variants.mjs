// P2-A10: builds test sites into for-claude/scratch/p2-a10/variants/<name>/ with other numbers and lengths of entries on /services/braces/ and
// /services/crowns/, and with the switch "elastics" off. The words are those of the pages themselves, repeated; nothing here reaches content/ or dist/.
// Then: node for-claude/scripts/serve.mjs 8128 for-claude/scratch/p2-a10/variants, and p2-a10-variants.playwright.js
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { build } from '../../build/build.mjs';
const root = resolve(import.meta.dirname, '../..'), base = join(root, 'for-claude/scratch/p2-a10/variants');
const all = JSON.parse(readFileSync(join(root, 'content/services.json'), 'utf8'));
const variants = (real) => {
const each = (f, fn) => ({ th: fn(real[f].th), en: fn(real[f].en) }), long = (l) => l.map((t) => `${t} ${l[0]} ${l[1] ?? ''}`.trim()), n = (k) => (l) => Array.from({ length: k }, (_, i) => l[i % l.length]);
const box = { th: `${real.aftercare.th.join(' ')} ${real.feel.th}`, en: `${real.aftercare.en.join(' ')} ${real.feel.en}` };
const V = {
  off: real.id === 'braces' ? { elastics: false } : {},
  v2: { suits: each('suits', n(3)), steps: each('steps', n(2)), aftercare: each('aftercare', (l) => [l[1]]) },
  v3: { suits: each('suits', (l) => [l[1]]), steps: each('steps', n(3)), hygiene: { th: real.feel.th, en: real.feel.en }, aftercare: each('aftercare', (l) => [l[2], real.suits.th[0], l[0], l[1]]) },
  v5: { suits: each('suits', (l) => long(n(5)(l))), steps: each('steps', (l) => long(n(5)(l))), hygiene: box, aftercare: each('aftercare', (l) => long(n(5)(l))), feel: { th: `${real.feel.th} ${real.feel.th} ${real.feel.th}`, en: `${real.feel.en} ${real.feel.en} ${real.feel.en}` }, price: real.feel, duration: real.subtitle },
  v0: { suits: null, feel: null, aftercare: null },
  vsteps0: { steps: null },
};
return V;
};
const own = Object.fromEntries(['braces', 'crowns'].map((id) => [id, variants(all.find((s) => s.id === id))]));
rmSync(base, { recursive: true, force: true });
for (const name of Object.keys(own.braces)) {
  const contentDir = join(base, `${name}-content`);
  mkdirSync(contentDir, { recursive: true });
  cpSync(join(root, 'content'), contentDir, { recursive: true });
  const f = join(contentDir, 'services.json');
  writeFileSync(f, JSON.stringify(JSON.parse(readFileSync(f, 'utf8')).map((s) => (own[s.id] ? { ...s, ...own[s.id][name] } : s))));
  const r = build({ mode: 'preview', outDir: join(base, name), contentDir });
  console.log(name, r.exitCode, r.exitCode ? r.report.slice(-6).join('\n') : '');
}
