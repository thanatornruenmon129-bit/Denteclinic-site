# Phase 1, Task 8b (P1-A16): FAQ page

Brief: `specs/2026-12-25-phase1-task8b-faq.md`. Not in this task: Task 9 (English), FAQ structured data (Task 10).

## A. Data and validator
- `content/faq.json` is a copy of the brief's file: `categories`, `reviewer`, `reviewed`, `questions`.
- Validator: ids unique over questions and categories together (both are addresses on one page); known category, service, dentist; `home` 1-8, each once; an approved question needs `reviewer` and `reviewed`. `link` is gone.
- `clinic.name` is the Facebook link text (Thai page: คลินิกทันตกรรมเดนเต้, English page: Dente Clinic). No new field.

## B. `/faq/`
- `pages.mjs`: needs one published question, Thai only. Nav item: page `faq`, no anchor, `menu_only` stays.
- Header with H1, badge. Category pills (`.btn-pill-link`, no icon), then one section per category that has questions: H2 left, list right from 1024px, as on the home.
- One partial `faq-item.html` for the three places. Only on `/faq/` the `<details>` carries the question id.
- `main.js`: on load and on `hashchange`, a hash that names a question opens it and scrolls to it. Without JS the browser goes to the closed question by itself.
- Emergency: phone button above its list.
- End: reviewer (id, name from `content-private/`), date, short disclaimer (the articles' one), then the H2 with phone, LINE, Facebook (partial shared with `/contact/`).

## C. Home and service pages
- Home: the questions with a `home` place, in that order, then "ดูคำถามทั้งหมด".
- Service page: a row after the cost row: up to 3 questions of that service, link to the category of the first one. No "ดูบริการ" link to the page itself.

## D. Facebook name: footer, /contact/, /privacy/, /faq/.

## Order
Tests (red, committed) → data, validator, page → home and service pages → links and Facebook name → JS, `#<id>` tests → layout block 9L and changed rows, groups one at a time, join check → box diff → screenshots → MASTER v1.30, progress, decisions.
