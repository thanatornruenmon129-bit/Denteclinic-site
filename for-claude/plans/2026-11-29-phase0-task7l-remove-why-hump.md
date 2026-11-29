# Task 7L Implementation Plan

> Implement yourself (no subagents). Spec: `for-claude/specs/2026-11-29-task7l-remove-why-hump-design.md` (wins over this plan).

**Goal:** Why photo top edge straight at the section line again (hump from 7J-2/7K-2 removed), everything else kept.

## Global constraints
Hex only in primitives; never loosen a limit (hump-only checks are removed with the feature, nothing else); no push; one session; screenshots and notes under `for-claude/`; look at your own screenshots.

### Task 1 (7L-1): remove the hump
- [ ] Write the failing checks first: layout-check `why-top-straight` (boxes at the section top ±1px, no `.why` paint in the 40px above it; 1024/1100/1280/1440/1920 + forced/print 1440) and check-tokens `why-top-straight` (no `#top*` view/path, no `--why-edge-top*`, no `--why-hump`). Run them on the b7d3564 state: FAIL.
- [ ] Restore `assets/css/components.css`, `assets/css/why-edge-data.css`, `assets/img/shape-why-edge.svg`, `for-claude/scripts/make-why-edge.mjs` from 5d7067b; re-apply 7K-1 (no `.site-footer__legal-name` selector). Regenerate with the script: output must equal the restored files.
- [ ] Remove layout-check `why-top-hump` (+ its forced/print lines) and `why-join-smooth`; restore the 7I desktop photo-box line to "spans the section's full height"; drop the `hump` measurement. lc-block: `7K2` → `7L`.
- [ ] Checks green (check.mjs 3/3, full layout check 0 FAIL); file:// reproduced and confirmed; counter numbers now vs a6e491c; box diff vs a6e491c.
- [ ] Commit "7L-1: remove the Why photo hump (straight top edge)".

### Task 2 (7L-2): docs + screenshots
- [ ] MASTER v1.8 (changelog, §2.2 Why row, §5.2.2); decisions.md (newest-first entry); pre-launch checklist (#side and #bottom only; 7L check); this spec and plan; progress.md ledger.
- [ ] Screenshots `task7l-why-{1024,1440,1920}.png`, `task7l-file-1440.png`, `task7l-why-360.png`; same viewports at a6e491c for comparison (scratch).
- [ ] Commit "7L-2: docs and screenshots". Report; do not push.
