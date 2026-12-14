// Task 7J: runs a layout-check script fetched from the local server and returns only a summary (counts, FAIL and INFO
// lines, plus lines matching GREP), so the MCP tool does not echo 1,200 lines of check code into the session.
// Usage: browser_run_code_unsafe { code: "<this file's function with SRC/GREP set>" } — or edit SRC/GREP and use filename.
// SRC: 'for-claude/scripts/layout-check.playwright.js' (the contract) or 'for-claude/scratch/lc-block.playwright.js'.
// P1-A5: serve with `node for-claude/scripts/serve.mjs` (dist/ at /, for-claude/ at /for-claude/), so SRC still loads
// from 127.0.0.1:8123/for-claude/... while the page under test is the built dist/index.html.
async (page) => {
  const SRC = 'for-claude/scripts/layout-check.playwright.js';
  const GREP = null;   // e.g. '7J' to also list matching PASS lines
  const src = await (await fetch(`http://127.0.0.1:8123/${SRC}?t=${Date.now()}`)).text();
  const out = await (0, eval)(src)(page);
  const lines = out.split('\n');
  const n = (k) => lines.filter((l) => l.startsWith(k)).length;
  const re = GREP ? new RegExp(GREP) : null;
  const keep = lines.filter((l) => l.startsWith('FAIL') || l.startsWith('INFO') || l.startsWith('RESULT') || (re && re.test(l)));
  return [`${SRC}: PASS ${n('PASS')} / FAIL ${n('FAIL')} / INFO ${n('INFO')}`, ...keep].join('\n');
}
