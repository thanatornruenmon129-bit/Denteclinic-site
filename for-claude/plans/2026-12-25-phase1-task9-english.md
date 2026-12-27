# Phase 1, Task 9 (P1-A17): English pages

Brief: `specs/2026-12-25-phase1-task9-english.md`, texts: the `.json` beside it. Not in this task: Task 10.

## A. Thai home texts into data (own commit)
- `th.json` gets `home`: hero, facts, first_visit, services, reviews, faq, contact, promotions, articles. A key ending in `_html` holds the same text with its line-break spans (as `footer.licence_prefix_html` does).
- Labels typed into the shared partials (address, hours, phone, Maps, review name and rating) go to `contact` and `reviews` in `th.json`.
- Proof: `diff -r` of a preview build before and after is empty.

## B. English texts into data
- `scripts/p1-a17-copy-english.mjs` copies the source file into `en.json`, `services.json`, `clinic.json` and `about.json` (`kids_alt`). FAQ is already there and identical.
- A test compares every text of the source with the place it is stored. All approvals stay false.
- A Thai text without English is `null` in `en.json`; its element is left out. The list goes into the report.

## C. Pages
- `/en/`, `/en/services/`, 11 service pages, `/en/contact/` from the Thai templates. `home-en.html` goes.
- English home: no promotions, no articles, one English review as a static card, the 8 home questions without "see all". English service pages: no questions.
- Menus in English: pages that exist in English. Footer also "Dentists (Thai)" and "Privacy policy (Thai)". No other Thai-only page, and no menu item that falls back to a section.
- Times 12-hour from `clinic.json`. LINE prefill in English.
- `lang="th"` on the "ตัวอย่าง" badge and the switcher.

## D. Release
- English pages need `en.json` `_approved`; services, questions and the review each need their own `approved.en`. An item with a missing English text is left out, in previews too.
- `hreflang` from `site_url`. A release with English stops while `site_url` is null; a Thai-only release does not need it.
- Review sheet: `build/review-sheet.mjs` (rows from the data) and `scripts/review-sheet.mjs` (writes the file). A test checks that every text on the built English pages is in it.

## Order
A (commit) → tests, red (commit) → B, C, D in steps (commits) → review sheet → fixtures → layout block 9M, then all groups once → box diff and join check once → screenshots → MASTER, progress, decisions.
