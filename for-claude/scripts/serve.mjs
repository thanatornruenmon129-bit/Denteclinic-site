// Local check server (Phase 1 Task 2a). Node built-ins only. Serves the BUILT site (dist/) at / and the project's
// for-claude/ folder at /for-claude/, so the Playwright check scripts (layout check, box diffs) and their saved
// baselines still load from the same origin as before: BASE stays http://127.0.0.1:8123/.
// Usage: node build.mjs --preview && node for-claude/scripts/serve.mjs [port=8123] [site=dist]
//   site may be "." to serve the Phase 0 root index.html instead (frozen reference).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const port = Number(process.argv[2] ?? 8123);
const site = resolve(root, process.argv[3] ?? 'dist');
const forClaude = join(root, 'for-claude');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.avif': 'image/avif', '.ico': 'image/x-icon',
};

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const [base, rest] = path.startsWith('/for-claude/') ? [forClaude, path.slice('/for-claude/'.length)] : [site, path.slice(1)];
    let file = resolve(base, rest);
    if (file !== base && !file.startsWith(base + sep)) throw Object.assign(new Error('outside'), { code: 'ENOENT' });
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    // P1-A15 (Task 8): as a host does: the site's own 404.html, at any unknown path of the site, with status 404
    const page = req.url.startsWith('/for-claude/') ? null : await readFile(join(site, '404.html')).catch(() => null);
    if (page) { res.writeHead(404, { 'content-type': TYPES['.html'], 'cache-control': 'no-store' }); return void res.end(page); }
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`serving ${site} at http://127.0.0.1:${port}/ (for-claude/ at /for-claude/)`));
