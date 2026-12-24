# Phase 1, Task 7b (P1-A14): thin lines, generic-looking parts

Brief: `specs/2026-12-24-phase1-task7b-deslop-seams.md`. Not in this task: Task 8, the hero photo, the service icons (no SVG files in `icon-drafts/figma-export/` today).

## A. Thin lines (own commit)
- Measured first: `scripts/p1-a14-seams.mjs` scans every full-width band edge in the real pixels (home 52 sizes, all 22 pages 12 sizes).
- Cause: a shape that ends exactly on the section line. Fix: `.hero::after`, `.services::after`, `.site-footer::before` run 2px past it.
- Found in the audit: on the 21 inner pages the footer's wave was cream-100 under a cream-50 page, a straight edge across the page. It takes the colour of the band above it: cream-50, on the home cream-100.
- Layout check: new overlap rows in block 8E, also for real pixels at fractional scales.

## B. Promotion card
- `promotions.json`: `image` null for both (they were AI pictures). The engine keeps pictures for a later real one; the AI names stay on the blocked list.
- Card: badge, title, price, end date when there is one, button. No condition line: it is on `/promotions/`, where the button goes.
- No price, not approved: "X,XXX บาท" + badge, written in the templates only. The release gate also gets the marker "X,XXX". Approved without a price stays "สอบถามราคา".
- One card without a picture: a band (title | price | button) from 36em, stacked below.

## C. "ที่เดนเต้มีอะไรบ้าง"
- Three rows with a thin rule between them. Copy in `th.json` `why`, hours put in from `clinic.json`.
- Kids photo: whole picture (3:4, not cropped). Badge and `data-ph` while `about.json` is not approved, on the home also in a release, so the gate stops it.

## D. Decoration
- No line icon before a home heading; marker on Promotions, Services, Reviews; sticker on First visit, Contact; nothing on Why, FAQ, Articles. Hero: the heart at the upper left stays.
- The CSS of the removed parts stays while the frozen Phase 0 `index.html` uses the same stylesheets.

## Order
A → RED tests and fix per section, one commit each → layout groups one at a time → box diff outside the changed sections → screenshots, look at the whole home page → MASTER v1.28, progress, decisions.
