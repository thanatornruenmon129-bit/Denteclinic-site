# Phase 1 Task 5: promotions (brief)

## A. Small fix from Task 4 first
`/dentists/` at 768-1023: four narrow columns split Thai words ("สาขาทันต / กรรมประดิษฐ์"). Use two columns with the portrait beside the text, like the phone layout; the seventh dentist is centred. From 1024 the 4 + 3 grid stays. The label and number on two lines are accepted where they do not fit (Pao's tech lead), each part unbroken.

## B. Data (`content/promotions.json`)
Fields: `id`, `service` (id from services.json or null), `title`, `price`, `condition`, `includes`, `excludes`, `not_with`, `terms` (list), `start`, `end`, `image` (base name in assets/img), `featured`, `approval_ref`, `approved`. Text fields are `{th, en}` or null.
- `braces-2569-11`: keep, end 2026-11-30. It has expired and must appear nowhere.
- Add `whitening-newyear-2570`: title "ฟอกสีฟันรับปีใหม่", service whitening, image promo-whitening, everything else null, unapproved. The client confirmed only that this promotion is next.
- Validator: an approved promotion needs `end`, `condition` and at least one of `price` / "ask" (null price shows "สอบถามราคา"). `approval_ref` may be null; the release report lists it under "To confirm before launch" (Pao decided to launch without waiting for the number).

## C. `/promotions/` (Thai only)
- H1 "โปรโมชัน", then one block per active promotion with its full terms on the page (MASTER terms block). No separate detail pages: conditions are visible without another click.
- Null field = its line is left out. In preview, a missing price or date shows a ตัวอย่าง badge with "รอข้อมูลจากคลินิก".
- CTA after the conditions: LINE prefilled "สนใจโปรโมชัน: <title>", phone link.
- No active promotion: "ตอนนี้ยังไม่มีโปรโมชัน" + link to services + LINE button. The page always exists.

## D. Home section
- Cards come from data. The four sample cards and every invented price (39,999, X,XXX) go away.
- 1 active: one featured card, no carousel controls. 2 or more: the existing carousel. 0: the section is left out.
- "ดูโปรโมชันทั้งหมด" and "ดูเงื่อนไข" link to `/promotions/` (with the item's anchor). Header and footer "โปรโมชัน" go to `/promotions/`.
- One card must look designed, not like a carousel with missing cards.

## E. Expiry
- Build: start and end inclusive, Asia/Bangkok (existing `promos.mjs`).
- Browser: a few lines in main.js hide a promotion whose end date has passed since the last build, and show the empty state when none is left. Without JavaScript the end date is still visible.
- Tests cover: before start, last day, day after, none left, one, several.

## F. Images
The promo images are AI placeholders: keep the ตัวอย่าง badge until the clinic supplies real ones.
