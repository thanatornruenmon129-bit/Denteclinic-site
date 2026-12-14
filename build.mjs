// Dente Clinic site build (Phase 1). Node built-ins only, no npm install.
// Usage: node build.mjs --preview | --release [--out dist]
//   --preview  everything, unapproved and placeholder items shown with the "ตัวอย่าง" badge
//   --release  approved items only; fails (exit 1) if any placeholder is left on a page
//   --out      output folder (default dist/); it is replaced only when the build succeeds
import { resolve } from 'node:path';
import { build } from './build/build.mjs';

const args = process.argv.slice(2);
const usage = 'Usage: node build.mjs --preview | --release [--out dist]';
const modes = args.filter((a) => a === '--preview' || a === '--release');
const outAt = args.indexOf('--out');
const known = new Set(['--preview', '--release', '--out']);
const unknown = args.filter((a, i) => !known.has(a) && i !== outAt + 1);

if (modes.length !== 1 || unknown.length || (outAt !== -1 && !args[outAt + 1])) {
  console.error(usage);
  process.exit(1);
}

try {
  const result = build({
    mode: modes[0].slice(2),
    outDir: outAt === -1 ? undefined : resolve(args[outAt + 1]),
  });
  console.log(result.report.join('\n'));
  process.exit(result.exitCode);
} catch (e) {
  console.error(`Build stopped: ${e.message}`);
  process.exit(1);
}
