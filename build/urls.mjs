// Relative URLs between site paths (Phase 1 build engine). Node built-ins only.
// Site paths start with "/": a page ends with "/" (e.g. /en/about/), a file does not
// (e.g. /assets/css/main.css); an optional #anchor is kept. The result is always relative,
// so pages opened from disk (file://) work. Page links end in index.html in preview
// and in "/" in release.

const MODES = new Set(['preview', 'release']);

function check(path, label) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) {
    throw new Error(`relUrl: ${label} must be a site path starting with "/": ${path}`);
  }
}

export function relUrl(fromPath, toPath, mode) {
  check(fromPath, 'fromPath');
  check(toPath, 'toPath');
  if (!MODES.has(mode)) throw new Error(`relUrl: unknown mode: ${mode}`);

  const hashAt = toPath.indexOf('#');
  const hash = hashAt === -1 ? '' : toPath.slice(hashAt);
  const target = hashAt === -1 ? toPath : toPath.slice(0, hashAt);

  const fromDir = fromPath.slice(0, fromPath.lastIndexOf('/') + 1);
  const fromSegs = fromDir.split('/').filter(Boolean);
  const isPage = target.endsWith('/');
  const toDir = target.slice(0, target.lastIndexOf('/') + 1);
  const file = target.slice(toDir.length);
  const toSegs = toDir.split('/').filter(Boolean);

  let common = 0;
  while (common < fromSegs.length && common < toSegs.length && fromSegs[common] === toSegs[common]) common++;

  const dir = '../'.repeat(fromSegs.length - common) + toSegs.slice(common).map((s) => `${s}/`).join('');

  if (!isPage) return dir + file + hash;
  if (mode === 'preview') return `${dir}index.html${hash}`;
  return (dir || './') + hash;
}
