// P2-A8: builds four test sites into for-claude/scratch/p2-a8/variants/v<n>/ with other numbers and lengths of entries on the page of the
// children's dentistry (2, 4, 5 entries, long lines, the hygiene box, missing parts). The words are test words from the page itself, repeated;
// nothing here reaches content/ or dist/. Then: node for-claude/scripts/serve.mjs 8128 for-claude/scratch/p2-a8/variants
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { build } from '../../build/build.mjs';
const root = resolve(import.meta.dirname, '../..'), base = join(root, 'for-claude/scratch/p2-a8/variants');
const real = JSON.parse(readFileSync(join(root, 'content/services.json'), 'utf8')).find((s) => s.id === 'pediatric-dentistry');
const each = (f, fn) => ({ th: fn(real[f].th), en: fn(real[f].en) }), long = (l) => l.map((t) => `${t} ${l[0]} ${l[1] ?? ''}`.trim()), n = (k) => (l) => Array.from({ length: k }, (_, i) => l[i % l.length]);
const box = { th: `${real.aftercare.th.join(' ')} ${real.feel.th}`, en: `${real.aftercare.en.join(' ')} ${real.feel.en}` };
const V = {
  v2: { suits: each('suits', n(2)), steps: each('steps', n(2)), aftercare: each('aftercare', n(1)) },
  v4: { suits: each('suits', n(4)), steps: each('steps', n(4)), hygiene: box, aftercare: each('aftercare', n(5)) },
  v5: { suits: each('suits', (l) => long(n(5)(l))), steps: each('steps', (l) => long(n(5)(l))), hygiene: box, aftercare: each('aftercare', (l) => long(n(4)(l))), feel: { th: `${real.feel.th} ${real.feel.th} ${real.feel.th}`, en: `${real.feel.en} ${real.feel.en} ${real.feel.en}` }, price: real.feel, duration: real.subtitle },
  v0: { suits: null, feel: null, aftercare: null },
};
rmSync(base, { recursive: true, force: true });
for (const [name, over] of Object.entries(V)) {
  const contentDir = join(base, `${name}-content`);
  mkdirSync(contentDir, { recursive: true });
  cpSync(join(root, 'content'), contentDir, { recursive: true });
  const f = join(contentDir, 'services.json');
  writeFileSync(f, JSON.stringify(JSON.parse(readFileSync(f, 'utf8')).map((s) => (s.id === real.id ? { ...s, ...over } : s))));
  const r = build({ mode: 'preview', outDir: join(base, name), contentDir });
  console.log(name, r.exitCode, r.exitCode ? r.report.slice(-6).join('\n') : '');
}
