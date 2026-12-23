# Phase 1, Task 6 (P1-A12): reviews, promotion card fixes first

Brief: `specs/2026-12-23-phase1-task6-reviews.md`; texts: the `.json` beside it. Not in this task: Task 7, English, motion.

## A. Promotion card
- Ribbon and its hidden "โปรเด่น" only with 2 or more promotions; main.js takes both away when one card is left after an expiry.
- Subtitle "ดูเงื่อนไขก่อนนัดหมาย". One link per card: the button, now "ดูเงื่อนไข".
- A later start date needs a rebuild: accepted, no code.

## B. Data
- `content/reviews.json` = the source file, unchanged. A test compares the two word for word.
- Validator: `text`, `source` (google / facebook) and `initial` (one letter, so no name can slip in) required; `rating` 1–5, or null only for a Facebook recommendation; `date` `YYYY-MM` or null; `service` an id or null; `lang` th / en; `home` 1–3, each used once.

## C. Home
- `partials/review-card.html` draws the cards. 3 = the existing layout, 1–2 = `.review-row` (static, no carousel, tape or tilt), 0 = no section, and the scallop under Services takes the colour of the next band.
- "อ่านต่อ" stays on long texts only (MASTER §6.2.7 rule 5; short cards have no Tab stop, Pao 2026-12-01). The length limit is measured, and a layout row fails if a cut text has no link.

## D. `/reviews/`
- Built when at least one review is published. CSS columns (`2 20rem`): natural heights, file order down the columns, one column on phones and at large text.
- `nav.json` "reviews" → the page, fallback `{home, reviews}`.

## Order
1. RED tests, commit. 2. A, commit. 3. Reviews: data, validator, build, templates, CSS. 4. Layout block 9I, check-html from the data. 5. Layout groups one at a time, box diff against the old build, screenshots, docs, commit.

Fixtures: `build/tests/review-fixtures.mjs` (0 / 1 / 2 / 6, invented test texts, never in `content/`), built into `scratch/reviews-<n>` by `scripts/review-fixtures.mjs`.
