// Task P1-A18: serves for-claude/scratch/ the way a normal web host would: gzip for text, cache headers. For the speed and shift
// measurements (serve.mjs sends everything uncompressed). A site in scratch/<name>/ is at http://127.0.0.1:8130/<name>/.
// Usage: node for-claude/scripts/p1-a18-serve.mjs [port=8130]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'scratch');
const port = Number(process.argv[2] ?? 8130);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2',
};

createServer(async (req, res) => {
  try {
    let file = resolve(root, decodeURIComponent(new URL(req.url, 'http://x').pathname).slice(1));
    if (!file.startsWith(root + sep)) throw new Error('outside');
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    const ext = extname(file).toLowerCase(), raw = await readFile(file);
    const text = /^\.(?:html|css|js|svg|txt|xml)$/.test(ext);
    const body = text ? gzipSync(raw, { level: 6 }) : raw;
    res.writeHead(200, { 'content-type': TYPES[ext] ?? 'application/octet-stream', 'content-length': body.length, 'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000', ...(text ? { 'content-encoding': 'gzip' } : {}) });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`serving ${root} (gzip) at http://127.0.0.1:${port}/`));
