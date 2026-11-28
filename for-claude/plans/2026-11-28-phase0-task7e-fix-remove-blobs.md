# Task 7E-fix - Remove the section blobs - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Claude Code runs it itself, no subagents). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Remove the five free-floating blobs 7E added below the hero, keep everything else from 7E (apricot colour, Why band), and write the new blob rule into MASTER.

**Architecture:** One CSS block deleted from `components.css`; the 7E block in `layout-check.playwright.js` loses its blob tests and gains one `no-stray-blob` test; MASTER gets v1.3; docs and screenshots follow. No HTML change.

**Tech Stack:** static HTML + layered CSS, Node check scripts (`check.mjs` = check-tokens + check-contrast + ...), Playwright layout-check.

**Spec:** `for-claude/specs/2026-11-28-task7e-fix-remove-section-blobs.md` (approved by Pao 2026-11-28 23:16). Parent spec: `2026-11-28-task7e-tone-depth-design.md` rev 3 (colour part stands).

## Global Constraints

- Hex colours only in `assets/css/primitives.css`; semantic tokens elsewhere. Apricot tokens stay (`--apricot-100/300/400`, `--color-surface-apricot`, `--color-decor-apricot`, `--color-chip-apricot`); `check-tokens.mjs` must still pass 3/3 with them.
- Do NOT touch: hero (blobs, accents, curve `.hero::after`), the Why photo blob (`.why__media .photo::before`, Task 7A), `.why` apricot band, `.review-card__mark` apricot-400, any HTML, any copy.
- No motion. Notes, plans, scripts, screenshots live in `for-claude/`; repo root stays clean.
- Never loosen a check limit. Never push. Do not start Task 7F or Phase 1.
- Keep each file's existing line-ending style (CRLF or LF). The three CSS files currently show whole-file diffs in plain `git diff` (line-ending noise, `git diff --ignore-space-at-eol` is empty). Before staging, run `git diff --ignore-space-at-eol --stat` and stage only files with real changes from this task.
- Gitignored folders (real-photos, staff-photos, reviews, client-materials, incoming-images) stay out of git.

## Review Focus

1. Page must not shift: removing the 5 `::before` rules and the `position: relative; isolation: isolate` on `.services/.why/.promotions/.reviews/.contact-map` must leave every section and header box identical (before/after box dump, Task 1 steps 1 and 5).
2. Things that must survive: hero blobs, hero wave, Why 7A photo blob, Why quote-box sparkle, apricot Why band. The existing hero/why/wave presence checks must still pass.
3. Per-section text contrast on rendered pixels (the 7E text-contrast loop) must still run at all 8 widths; only the blob parts go.
4. Dead code: no leftover reference to the removed block's names or its two SVG mask data-URIs outside the 7C-2 hero block (which has its own copies).
5. The known intermittent "740x360 blob-girl" failure may show in a full run. Do not loosen it or dig into it. Re-run once on its own, report the result as is.

---

### Task 1: Remove the blobs, update the check, amend MASTER (v1.3)

**Files:**
- Modify: `assets/css/components.css` (delete block "Blob positions (Task 7E)", from its comment through the closing `@media (forced-colors: active), print { ... }` rule; keep "Accent positions (Task 7C)" and everything after)
- Modify: `for-claude/scripts/layout-check.playwright.js` (the "Task 7E" block, roughly lines 535-705)
- Modify: `for-claude/reference/DENTE_CLINIC_MASTER_REFERENCE.md` (header version, changelog, §3.2.2 apricot-300 row, §5.2.2 Blobs row)

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces: layout-check emits one check per width named `no-stray-blob`; MASTER is v1.3. Task 2 documents both.

- [ ] **Step 1: Capture a before-dump of layout boxes.** Write a throwaway Playwright script in `/tmp` (not in the repo) that, at 360 (mobile emulation), 768, 900, 1024, 1100, 1280, 1440, 1920, writes the `getBoundingClientRect()` (rounded to 0.1) of every `main > .section`, `.site-header` and `.action-bar` to `/tmp/7e-fix-boxes-before.json`.
- [ ] **Step 2: Write the failing test.** In the 7E block of `layout-check.playwright.js`, add per width: `check(stray.length === 0, \`${label}: no-stray-blob, no decorative ::before shape on services, why, promotions, reviews, contact-map (${stray.join(', ') || 'none'})\`)`. `stray` = those 5 host selectors whose computed `::before` has `content` other than `none`/`normal` and `display` other than `none`. Delete these 7E checks: blob-present, blob-count, blob-overflow, the pointer-events/z-index check, and per section: blob visible, blob-text-clear, contrast behind blob, blob ΔE76, blob chroma. Delete the INFO ΔE table and the forced-colours/print "all 7E blobs hidden" check. Keep: Why band colour, neighbour bands, band chroma, no horizontal scroll, per-section text contrast. Remove helpers that become unused (`E_BLOBS`, `E_OFF`, blob parts of `ePixels`).
- [ ] **Step 3: Run it and see it fail.** Run the layout check the same way as in Task 7E-3 (see progress.md). Expected: exactly 8 FAIL, all `no-stray-blob` (one per width), nothing else new.
- [ ] **Step 4: Remove the blobs in `components.css`.** Delete the block named above. Then run both check scripts. If a check fails only because a section lost `position: relative`, restore that property for that section alone, with a one-line comment saying what needs it. Do not restore `isolation: isolate` unless a check proves it is needed.
- [ ] **Step 5: Run everything.** `check.mjs`: 3/3 PASS. Layout check: `no-stray-blob` PASS at 8 widths; hero blob, Why blob and wave present PASS; per-section text contrast PASS; only the known 740x360 blob-girl may fail. Re-run the Step 1 script to `/tmp/7e-fix-boxes-after.json`; `diff` of before and after must be empty. Record the new PASS/FAIL totals.
- [ ] **Step 6: MASTER v1.3.** Header version 1.2 to 1.3; add changelog row `1.3 | 2026-11-28 | Task 7E-fix (Pao): free section blobs removed; blob rule tightened.` Replace the §5.2.2 Blobs row with: "Background shapes behind photos. Outside the hero, a background shape is allowed only if it is attached to one named element (a halo behind a photo circle, a panel behind a card row), rounded on every visible side (no straight visible edge), and clear of the hero curve and of section boundaries. No free-floating blobs at section corners or edges (Task 7E-fix, Pao 2026-11-28). Never under text at any width. Max 2 per section (≥ 768px), max 1 on phones (< 768px). Fill: peach-200 or apricot-300, lightened so they read faint. Decorative only (pseudo-elements, no pointer events), hidden in forced colours." Keep the existing hero 7C-2 sentence. In §3.2.2 change the apricot-300 purpose to "Faint halos and panels attached to an element (planned, Task 7F); no text on it. Semantic `--color-decor-apricot` (unused until 7F)". Leave §3.2.5 as is.
- [ ] **Step 7: Commit.** After `git diff --ignore-space-at-eol --stat`, stage only the three files above: `git commit -m "7E-fix-1: remove section blobs, MASTER v1.3"`.

### Task 2: Screenshots and docs

**Files:**
- Create: `for-claude/screenshots/task7e-fix-{360,768,1440,1920}.png`, `for-claude/pre-launch-checklist.md` (only if no such file exists)
- Modify: `for-claude/progress.md`, `for-claude/phase0-placeholder-inventory.md`, `for-claude/specs/2026-11-28-task7e-tone-depth-design.md`

**Interfaces:**
- Consumes: Task 1's commit, its test totals and the box-diff result.
- Produces: nothing later tasks need.

- [ ] **Step 1: Screenshots.** Full-page shots at 360, 768, 1440, 1920 into the files above. Look at each: report in one line whether any rectangle, ledge or floating shape remains below the hero (expected: none).
- [ ] **Step 2: progress.md.** Add section "Task 7E-fix - remove section blobs (2026-11-28)": why (corner shape has straight edges, mockup attaches shapes to content), what was removed, what stays, the Task 1 totals, the box-diff result, the MASTER v1.3 change. Also log, if not already there: MASTER v1.2 wording approved by Pao; the intermittent 740x360 blob-girl check as a KNOWN ISSUE (not caused by 7E, no limit changed, not to be dug into now).
- [ ] **Step 3: Pre-launch checklist.** If `for-claude/pre-launch-checklist.md` does not exist, create it with one item: "Check the hero image on a real phone in landscape (~740x360) for flicker at load (see the known issue in progress.md)." If one exists elsewhere, add the item there.
- [ ] **Step 4: Inventory and parent spec.** In `phase0-placeholder-inventory.md` question 17, delete the part about faint background shapes at the edges of Services, Why, Promotions, Reviews and Contact; keep the apricot band and quote marks. At the top of the 7E rev 3 spec add one line: "Blob part superseded by Task 7E-fix (2026-11-28); the apricot colour part stands."
- [ ] **Step 5: Commit.** `git commit -m "7E-fix-2: screenshots + docs"` (stage only these files). Do not push. Report: both commit hashes, test totals, box-diff result, and the one-line screenshot verdict.
