# Phase 1, Task 2a ("ย้ายบ้าน"): the Thai home page from the template, pixel-identical to Phase 0

Date: 2026-12-14 (session P1-A5). Task 2a ONLY: no real data, no phone-first CTAs, no Maps button change (Task 2b).
Spec: `for-claude/specs/2026-11-28-phase1-design.md` (Task 2 + Revision 2026-11-29). Engine plan: `2026-11-28-phase1-task1-engine.md`.

## What
`node build.mjs --preview` writes a Thai `dist/index.html` whose header, `<main>` and footer equal the Phase 0 root
`index.html` except the facts that come from `content/` (same bytes, since the data equals the Phase 0 text) and the
language switcher in the footer bottom row. Same boxes at 9 widths. The Phase 0 checks then run against `dist/`.

## Order
1. Baseline (before any change): serve the project root on 127.0.0.1:8123; 8-0c box dump (every element, 9 widths
   320/360/390/768/1024/1100/1250/1440/1920, 0.1 px) → `for-claude/scratch/p1-a5-baseline.json`; normalised
   (whitespace-collapsed) header / main / footer HTML of the root page → `for-claude/scratch/p1-a5-phase0-regions.html`;
   current layout-check count (expected 2081 PASS / 0 FAIL / 20 INFO, 16 groups). Stop the server.
2. Engine, tests first (RED seen, then code):
   a. Nav omission: a header/footer nav item whose anchor is not an `id` in the target page body is left out, with a
      warning naming key + anchor; home (no anchor) always renders; the item comes back when the id exists.
   b. Hours markup: hand-written `short {th,en}` and `units_th {days, short}` (groups of unit words) per hours row in
      `content/clinic.json`; `content.mjs` checks that the units joined equal the label; `build/units.mjs` makes the
      contact-table and hero markup; tests use the exact Phase 0 strings. No segmentation library, no Intl.Segmenter.
   c. Per-language body: registry field `template_by_lang` (EN home keeps the stub until Task 9).
   d. Release gate still fails on the new home body (`sample-badge`, `[PH`, `data-ph`).
3. Body: `templates/pages/home.html` includes section partials from `templates/pages/home/` (hero, promotions, why,
   first-visit, services, reviews, contact, articles; contact + articles inside the shared `.info > .info__grid`).
   Markup copied byte for byte from the root `index.html`; only these facts come from data: phone + tel link, LINE
   oaMessage URL (th.json `line_prefill`) and ti/p URL, hours (hero + contact table), address, Maps URL, licence.
   Sample content stays static in the partials. `assets/` and `main.js` untouched.
4. Parity: preview build, serve `dist/` on 8123, box diff vs the baseline at 9 widths (tolerance 0, the language
   switcher subtree skipped and reported apart); normalised region diff (only the switcher allowed); screenshots
   `for-claude/screenshots/p1-a5-{phase0,dist}-{360,1440}.png`; footer change at 360/390 in px.
5. Retarget the checks to `dist/`: layout check (BASE unchanged; the file:// URL and the 8-0c baseline fetch; a small
   static server `for-claude/scripts/serve.mjs` serves `dist/` at `/` and `for-claude/` at `/for-claude/` so the
   check scripts and baselines still load), `check-html.mjs` (fresh preview build in a temp folder under
   `for-claude/scratch/`, removed afterwards), box-diff script defaults. All 16 groups one at a time:
   target 2081 / 0 / 20. check.mjs 5/5, node --test all pass.
6. Docs: progress.md, decisions.md, qa-8g-report.md, CLAUDE.md. Commits by file name, no push.

## Files
- New: `templates/pages/home/{hero,promotions,why,first-visit,services,reviews,contact,articles}.html`,
  `templates/pages/home-en.html` (the current stub), `for-claude/scripts/serve.mjs`, this plan.
- Changed: `build/{build,pages,units,content}.mjs`, `build/tests/{build,content}.test.mjs`, `content/clinic.json`,
  `templates/pages/home.html`, `for-claude/scripts/{check-html.mjs,layout-check.playwright.js,lc-run.playwright.js,
  8-0c-boxdiff.playwright.js}`, docs.
- Untouched: root `index.html` (frozen Phase 0 reference), `assets/`.
