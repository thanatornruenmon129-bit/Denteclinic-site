# Phase 1, Task 5 (P1-A11): promotions

Brief: `specs/2026-12-23-phase1-task5-promotions.md`. Not in this task: Task 6, English, motion.

## Dentists fix
768–1023: two per row, portrait beside the text, the seventh centred. From 1024: 4 + 3 as before. At large text 768–1023 keeps the photo above the text.

## Data
- `promotions.json`: the brief's fields. `terms` is `{th: [texts], en: null}`, as the service lists. A text with no Thai counts as null.
- Validator: approved needs `end`, `condition`, and `price` as text or null. Null price on an approved item = "สอบถามราคา" on the page and a warning. On an unapproved item (preview) it = "รอข้อมูลจากคลินิก" with the badge.
- `image`: a base name; the build checks that its 320/640/960 files exist. The four AI images are named in the build and always carry the badge, so the release gate stops them. A real image needs a new name.
- Approved without `approval_ref`: named under "To confirm before launch".

## Page `/promotions/`
Always built, Thai only. One open block per promotion, id = promotion id: image, h2, terms in MASTER §14.3.2 C order, then LINE and phone. The empty state is always in the HTML, hidden while there are promotions, so the browser script only has to show it.

## Home
- 1 active: `.promo-solo`, one wide card (photo 55 %), no carousel. 2 or more: the carousel, first card featured. 0: no section, and the hero wave takes the colour of the next band.
- `partials/promo-card.html` draws every card.
- Menu "โปรโมชัน" goes to the page.

## Expiry in the browser
`data-promo-end` on each item. main.js compares it with today in Bangkok, removes the ended ones, then: none left = empty state (page) or no section (home); one left = the solo card; the first card is always the featured one.

## Order
1. RED tests, commit. 2. Dentists fix, data, build, templates, CSS. 3. Layout block 9H with expiry rows, RED for the script, then the script. 4. Old home blocks run on a four-promotion fixture build, because they check a four-card carousel. 5. Box diff, screenshots, docs, commit.

Fixtures: `build/tests/promo-fixtures.mjs` (test data only, never in `content/`).
