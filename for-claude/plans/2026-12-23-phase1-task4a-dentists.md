# Phase 1, Task 4a (P1-A9): dentists page

Brief: `specs/2026-12-23-phase1-task4a-dentists.md`. Not in this task: About (4b), English, motion.

## Private data
- `build({ privateDir })`: `build.mjs` and `check-html.mjs` pass `content-private/`; the unit tests never do (invented fixtures only).
- `content-private/dentists.json` replaces `content/dentists.json` before validation. Missing: skeleton + one warning.
- A dentist without a name or licence number gets no card (MASTER §15.2.2), so the skeleton gives no page and no link.
- New validation: `photo` is a base name; `name` and `qualification` have the `{th, en}` shape.
- Photos: only those of dentists on a built page, both sizes, to `dist/assets/img/dentists/`. A missing file stops the build.

## Privacy check
- `build/privacy.mjs` (pure) + `for-claude/scripts/check-private.mjs` (tracked files, working tree and index), in `check.mjs`.
- Looks for full names, first names, surnames, licence numbers (with and without "ท."), and portrait files. Prints file and line only.
- Exceptions by exact path, for the licensee's own entry only. Pao, 2026-12-23: 5 more paths than in the brief.

## Page
- `templates/pages/dentists.html`; LINE button + phone move to `partials/line-cta.html`, shared with the service page (same HTML).
- Portraits in the polaroid frame of the articles, 4:5 (MASTER §5.2.3), cropped from the bottom only.
- Phones: photo left, text right, one per row, so 7 leaves no odd card. From 768: 4 + 3, last row centred (as /services/).
- Footer link last in the menu: it fills the empty 8th cell, so nothing else moves. Header unchanged (`footer_only`).

## Order
1. RED tests, commit. 2. Data, check, page, CSS, copy fix. 3. Layout block 9F, box diff old/new, private screenshots in scratch. 4. All checks, docs, commit.
