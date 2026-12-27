// Release gate (Phase 1 build engine). Node built-ins only.
// releaseGate(files) → { ok, problems }: a release build must not publish a placeholder.
// Each marker is reported once per file, with how often it occurs and the first line.

const MARKERS = [
  { name: 'data-ph', re: /\bdata-ph\b/g },
  { name: 'sample-badge', re: /\bsample-badge\b/g },
  { name: '[PH', re: /\[PH/g },
  { name: '{{', re: /\{\{/g },
  { name: 'X,XXX', re: /X,XXX/g },   // Task 7b: the price placeholder of the promotion templates
  // The "ตัวอย่าง" badge: an element whose whole text is the word (running text is fine).
  { name: 'ตัวอย่าง badge', re: />\s*ตัวอย่าง\s*</g },
];

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) line++;
  return line;
}

export function releaseGate(files) {
  const problems = [];
  for (const { path, html } of files) {
    // Task 10: only the error page may keep search engines out
    if (path !== '404.html' && /<meta\s[^>]*\bnoindex\b/i.test(html)) problems.push(`${path}: "noindex" would hide the page from search engines`);
    for (const { name, re } of MARKERS) {
      const hits = [...html.matchAll(re)];
      if (hits.length === 0) continue;
      const times = hits.length === 1 ? 'once' : `${hits.length} times`;
      problems.push(`${path}: placeholder marker "${name}" found ${times} (first on line ${lineOf(html, hits[0].index)})`);
    }
  }
  return { ok: problems.length === 0, problems };
}
