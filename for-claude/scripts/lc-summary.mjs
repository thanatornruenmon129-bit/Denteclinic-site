// Summarises a saved layout-check result file: PASS/FAIL/INFO counts, every FAIL line, optional grep.
// Usage: node for-claude/scripts/lc-summary.mjs <saved-result-file> [regex-to-print]
import { readFileSync } from 'node:fs';
let s = readFileSync(process.argv[2], 'utf8');
const m = s.match(/### Result\s*\n("(?:[^"\\]|\\.)*")/);
if (m) s = JSON.parse(m[1]);
const lines = s.split('\n').filter((l) => /^(PASS|FAIL|INFO|RESULT)/.test(l));
const n = (k) => lines.filter((l) => l.startsWith(k)).length;
console.log(`PASS ${n('PASS')} / FAIL ${n('FAIL')} / INFO ${n('INFO')} — ${lines.find((l) => l.startsWith('RESULT')) || 'no RESULT line'}`);
for (const l of lines.filter((l) => l.startsWith('FAIL'))) console.log(l.slice(0, 400));
if (process.argv[3]) { const re = new RegExp(process.argv[3]); for (const l of lines.filter((l) => re.test(l))) console.log(l.slice(0, 600)); }
