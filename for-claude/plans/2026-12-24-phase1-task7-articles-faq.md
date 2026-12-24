# Phase 1, Task 7 (P1-A13): articles and FAQ, small review fixes first

Brief: `specs/2026-12-23-phase1-task7-articles-faq.md`; texts: the two `.json` files beside it. Not in this task: Task 8, English, structured data, motion.

## A. Review fixes and flags (own commit)
- Link "ดูในหน้ารีวิว" on every home card; accessible name "ดูในหน้ารีวิว รีวิวจาก คุณ X.".
- Height at 1440, measured: cards 2 and 3 reserve 3 text lines (`min-block-size: 3lh`) for 1 or 2 lines of text, and card 1 is as tall as both plus the gap. The rule is only in the CSS, not in MASTER, so it goes from 1024 up. Below 1024 the carousel keeps it.
- `maps_verified` and `address_verified` true. The map check in check-html turns round: no marker any more.

## B. Data
- Both files are copied byte for byte; tests compare them with the source files.
- Validator as in the brief. A reviewer is looked up among the dentists the build may show in that mode, as on /dentists/. Not found (no private data, or that dentist is not approved yet) = "รอทันตแพทย์ตรวจทาน" with the badge, so a release stops at the gate instead of printing a page without its reviewer.
- FAQ facts: a test compares every phone number, LINE id and time in the answers with clinic.json.

## C. Pages
- `/articles/`: the existing card, 3 across from 1024. `/articles/<id>/`: one centred column of about 65 characters, header and body on the same edges.
- Order: breadcrumb, h1, image, lead, sections, ที่มา, disclaimer, reviewer, related service, LINE and phone.

## D. Home
- Articles: first 3 published ones; fewer than 3 = no section (same rule in preview, so it can be seen and tested). Contact alone: details and map side by side over the full width from 1280.
- FAQ band: **peach-50** (`--color-surface-tint`). Neighbours: Reviews cream-50, Articles + Contact cream-100. If Reviews is missing: Services peach-100, also different. The scallop under Services then takes peach-50.
- FAQ: heading left, questions right from 1024; hairlines, no cards; plus sign when closed, minus when open.

## E. Menu
- "บทความ" → `/articles/`, fallback `#articles`. "คำถามที่พบบ่อย": measure 1024–1440 first; if it does not fit everywhere, `menu_only` in `nav.json` (menu panel and footer, not the one-line header).

## Order
1. RED tests, commit. 2. A, commit. 3. Articles, commit. 4. FAQ and menu, commit. 5. Layout block 9J, check-html, groups one at a time, box diff, screenshots, MASTER v1.27, progress, decisions, commit.

Fixtures: `build/tests/article-fixtures.mjs` (invented texts and an invented reviewer), built into `scratch/articles-<name>` by `scripts/article-fixtures.mjs`.
