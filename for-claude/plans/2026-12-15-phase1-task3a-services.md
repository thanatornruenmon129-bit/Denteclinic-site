# Phase 1, Task 3a (P1-A7): services data, collection pages, home services section, /services/, minimal service pages

Brief: Pao's P1-A7 prompt (2026-12-22, resume-safe). Task 3 is split: **3a** (this plan) = data, engine collection pages,
home section (7 featured + "ดูบริการทั้งหมด"), /services/ list, minimal service pages. **3b** (later) = full service page
sections (MASTER §1.2.3) and per-page checks. English services pages = Task 9 (not built here).

## Decisions already made (Pao, 2026-12-15 / 12-22)
- Home: 7 featured circles (same design) + "ดูบริการทั้งหมด" → /services/ (all 11). Featured order (data, provisional):
  general-dentistry, pediatric-dentistry, braces, dental-implants, whitening, dentures, root-canal.
- /services/: wrap grid, never a sideways scroller: 2 per row < 768, 4 per row ≥ 768 (4+4+3, last row centred).
- Circle labels: pediatric = full name "ทันตกรรมสำหรับเด็ก" (may wrap to 2 lines); general = short "ทันตกรรมทั่วไป".
- "จัดฟันใส" and "ทันตกรรมความงาม" leave the home (not in the client's 11; client question open).
- summary stays null: no description element anywhere until approved text exists.
- **2026-12-22 (asked this session): the home services sub-line "ตั้งแต่ตรวจฟันน้ำนม…" is removed** (unapproved copy;
  no line until the clinic approves one).

## Resume state (Step 0b)
Interrupted session left no commit, no uncommitted file, no plan; only `scratch/p1-a7-lc-before-*.txt` (layout check
on dist/ at HEAD, 17 groups): groups 03–17 byte-identical to P1-A6's final run, 01/02/05 differ only in timing lines
(image load order, CLS values); totals 2117 PASS / 0 FAIL / 20 INFO = HEAD. Kept as the layout "before"; no box dump existed.

## Steps
1. Baseline from the HEAD build: `p1-a7-boxdiff.playwright.js` (8-0c box dump, 9 widths, tolerance 0; services
   section elements flagged and listed apart; below-services elements may only shift by the section's height change),
   saved to `scratch/p1-a7-before-boxes.json`, re-diffed once against the same build (must be 0). Screenshots
   `screenshots/p1-a7-before-{360,1440}-{full,services}.png`.
2. RED tests (node:test), then code:
   a. Engine: a page definition with `collection: "services"` expands to one page per published item at
      `/services/<id>/`; `/services/` list page; release = approved.th only, preview = all with `_preview`; a page with
      no published item (list) is not built; Thai-only until Task 9 (`langs: ["th"]`, warning
      "services English pages: Task 9"); the switcher on them links to the EN home. relUrl from depth 1 and 2.
   b. Nav: `services` → page "services", no anchor; items whose page is not built are left out with a warning;
      `aria-current="page"` on /services/ and on every service page. Hero "ดูบริการของเรา" omitted (warning) when the
      home body has no `id="services"`.
   c. content.mjs: `featured` (1–7 or null, unique), `short` ({th,en}, optional), `icon` (must exist in
      `templates/partials/icons/`); warning for a Thai name > 20 characters with no short name.
   d. Icons: `templates/partials/icons/<key>.svg`; 5 copied from the Phase 0 circles, 6 new PROVISIONAL stroke icons.
   e. Gate: unapproved services carry markers in preview; release with today's data still fails exactly as before and
      writes no service page.
3. Templates: `home/services.html` from data; `pages/services.html` (list); `pages/service.html` (one service:
   page header wrapper, preview-only "ข้อความรอลูกค้า" note, CTA block LINE + phone, §8.2 disclaimer). CSS in
   components.css only where needed (list grid modifier, tints cycle `7n+k`, note box, CTA block).
4. Prove: box diff (only services section differs, rest shifts by its Δh), layout check 17 groups + new rows
   (services pages), check-html on every built page, tests, check.mjs, sloplint, screenshots, release report.
5. Docs: progress.md, decisions.md, qa-8g-report.md, CLAUDE.md (templates/pages/services/, templates/partials/icons/),
   engine plan note (Task 3 → 3a/3b). Commits by file name, no push.

## Commit messages
- `docs: P1-A7 task 3a plan`
- `test: P1-A7 services collection pages, nav, data model, icons (RED)`
- `feat: P1-A7 services data, collection pages, home services from data, services list and pages`
- `test: P1-A7 layout check services rows, box diff and screenshots`
- `docs: P1-A7 progress, decisions, qa checks`
