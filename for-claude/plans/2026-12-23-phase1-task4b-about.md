# Phase 1, Task 4b (P1-A10): about page, plus 4a fixes

Brief: `specs/2026-12-23-phase1-task4b-about.md`. Not in this task: Task 5, English, motion.

## 4a fixes
- Portraits 3:4 (the files are 3:4, so nothing is cropped). MASTER §5.2.3 and §15.2.2, version 1.24. Check 9F asks for 3:4 with the same tolerance.
- "เลขที่ใบอนุญาต" from `th.json`, before the number; label and number are two no-break units.
- Portrait 1: the new file is already in `content-private/`; a rebuild picks it up.
- `CLAUDE.md` and `confirmed-facts.md`: where the private data lives.

## About page
- `content/about.json`: all copy of the page + `approved: {th, en}` for the whole page. The build treats it as a one-item list, so preview, release and the report follow the same rules as every other list.
- `pages.mjs`: page `about`, Thai only, `needs: 'about'`.
- `nav.json`: "about" → page `about`, with `fallback: {page: "home", anchor: "why"}`, used while the page is not built (release today, and English).
- Dentists section: count = the dentists shown on the dentists page; left out with that page.
- Address and hours rows: moved from `home/contact.html` to `partials/contact-place.html`, used by both. The home HTML stays the same.
- Home: menu link + "รู้จักเดนเต้เพิ่ม" in the Why section (`.btn-pill-link`, as the Maps link), only when the page is built. Not a fifth `.view-all`: MASTER fixes those at four, in alternating types.

## Look
1. Header band: H1, badge, intro. 2. Kids corner: photo beside text from 768px, photo first on phones.
3. First visit on the peach band: open steps, no cards, with the dotted journey path; 4 across when they fit, else one column.
4. Dentists and hours as open rows. 5. LINE button and phone.

## Order
1. RED tests, commit. 2. Fixes, page, links. 3. Layout block 9G, nav rows (#why keeps its landing rows), box diff old/new, screenshots. 4. All checks, docs, commit.
