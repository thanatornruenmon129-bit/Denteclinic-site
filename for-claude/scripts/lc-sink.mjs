// Task P1-A6: local receiver for lc-save.mjs. The Playwright MCP code runs in a sandbox without file access, so the
// wrapped layout-check run POSTs its full result here and this writes it to for-claude/scratch/<name>.txt.
// Usage: node for-claude/scripts/lc-sink.mjs [port=8125]   (127.0.0.1 only; names limited to letters, digits, . _ -)
import { createServer } from 'node:http';
import { writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scratch = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'scratch');
const port = Number(process.argv[2] ?? 8125);
createServer((req, res) => {
  const name = decodeURIComponent(new URL(req.url, 'http://x').pathname.slice(1));
  if (req.method !== 'POST' || !/^[\w.-]+$/.test(name)) { res.writeHead(400); return res.end('bad request'); }
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    writeFileSync(join(scratch, `${name}.txt`), Buffer.concat(chunks));
    res.writeHead(200); res.end('saved');
  });
}).listen(port, '127.0.0.1', () => console.log(`lc-sink on http://127.0.0.1:${port}/ → ${scratch}`));
