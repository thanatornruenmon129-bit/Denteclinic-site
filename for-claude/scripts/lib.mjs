// Shared helpers for the Phase 0 check scripts. Node built-ins only.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// CHECK_ROOT lets a self-test point the checks at a mutated copy in for-claude/scratch/.
export const ROOT = process.env.CHECK_ROOT
  ? resolve(process.env.CHECK_ROOT)
  : resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const CSS_DIR = join(ROOT, 'assets', 'css');

export function read(path) {
  return existsSync(path) ? readFileSync(path, 'utf8') : null;
}

export function cssFiles() {
  if (!existsSync(CSS_DIR)) return [];
  return readdirSync(CSS_DIR).filter((f) => f.endsWith('.css')).sort();
}

/** Collects failure messages and prints a result. Exit code 1 on any failure. */
export function reporter(name) {
  const fails = [];
  const notes = [];
  return {
    fail: (msg) => fails.push(msg),
    note: (msg) => notes.push(msg),
    done() {
      for (const n of notes) console.log(`  ${n}`);
      for (const f of fails) console.log(`  FAIL: ${f}`);
      console.log(fails.length ? `${name}: FAIL (${fails.length})` : `${name}: PASS`);
      process.exit(fails.length ? 1 : 0);
    },
  };
}
