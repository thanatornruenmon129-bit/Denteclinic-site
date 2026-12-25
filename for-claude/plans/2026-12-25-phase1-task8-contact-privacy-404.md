# Phase 1, Task 8 (P1-A15): contact, privacy, 404

Brief: `specs/2026-12-25-phase1-task8-contact-privacy-404.md`. Not in this task: Task 9 (English), a map picture, a QR code.

## A. Fixes from Task 7b (own commit)
- Promotion card: `condition` in one line under the price, only when the data has one.
- `content/about.json` gets `kids_photo_approved` (true or false). It drives the photo's badge on the home and on `/about/`; `approved` is for the text only.
- "ทันตแพทย์ 7 ท่าน" in the facts.
- From 1024px the kids photo is about 200px wide and stands beside all three facts, so the band hardly grows. Limit that stays: at least 85 % of the reception counter visible (block 7I).

## B. Home contact block (own commit)
- The map card and the QR box go. The rows stand in two columns where there is room; the Google Maps button is a full button (`.btn-secondary`, pin icon) under them.
- `partials/contact-place.html` is split into `contact-hours.html` and `contact-address.html`; the Maps button is `maps-button.html`. The contact page uses the same three.
- CSS of the map card and QR stays while the frozen Phase 0 `index.html` uses it.

## C. `/contact/`
- Left: hours, then phone, LINE, Facebook in the order of `booking_order`, then the line about the queue. Right: address, Maps button, reception photo. Licence line last. LINE is the one orange button.
- Menu item "ติดต่อเรา" → `/contact/`, with the home `#contact` as fallback (English, until Task 9).

## D. `/privacy/`
- `content/privacy.json` is a copy of the brief's file. Validator: texts as in the articles; the four open fields null or filled (`effective` a date).
- Release: named problems beside the gate's markers (not approved, each open field, page missing).
- A test on the built site for what the text says: no form, no outside script, no cookie or tracking code, Google Fonts on every page.
- Footer link on every page; on `/en/` marked as Thai (`hreflang` and in words).

## E. `404.html`
- Same layout and partials. A page can be `absolute`: all its URLs start with "/". `noindex`. Written to the top of `dist/`.
- `serve.mjs` answers an unknown path with `404.html` and status 404, as a host does.

## Order
Tests (red, committed) → A → B → contact → privacy → 404, one commit each → layout block 9K and changed rows, groups one at a time → join check → 404 at a deep path → box diff → screenshots → MASTER v1.29, progress, decisions.
