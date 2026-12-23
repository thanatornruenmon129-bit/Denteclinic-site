# Phase 1 Task 6: reviews (brief)

## A. Promotion card fixes first (Pao 2026-12-23)
1. "โปรเด่น" ribbon only when 2 or more promotions are shown.
2. Home subtitle: "ดูเงื่อนไขก่อนนัดหมาย".
3. The card has two links to the same place. Keep the button, now "ดูเงื่อนไข", and remove the text link.
4. A future start date appears after a rebuild on or after that day. Accepted, no browser logic.

## B. Data
Source: `for-claude/specs/2026-12-23-phase1-task6-reviews.json`: 6 real reviews, checked word by word against the screenshots by the tech lead. Move into `content/reviews.json` verbatim: typos, spacing and emoji stay. Reviewer names are hidden at the client's request: only the initial is stored. Never add a name.
- `rating` null = a Facebook recommendation: show "แนะนำบน Facebook", no stars and no invented score.
- `date` is `YYYY-MM` or null. Google screenshots show only relative dates ("ปีที่แล้ว"), so those stay null and the date is left out. This replaces the MASTER rule "no date → not publishable": source stays required, date optional. Update MASTER and its version note.
- `service` links to a service id or null.
- Validator: text, source, initial required; rating 1-5 or null; one `home` slot each (1-3).
- All unapproved until the clinic agrees: ตัวอย่าง badge in preview, left out in release.

## C. Home section
The three invented sample reviews go away. Slots 1, 2, 3 fill the existing layout (asymmetric from 1024, swipe below). "อ่านต่อ" goes to the review on `/reviews/`, "ดูรีวิวทั้งหมด" to `/reviews/`. Fewer than 3: static row; none: section left out.

## D. `/reviews/` (Thai only)
- H1 "รีวิวจากผู้ใช้บริการ"
- All reviews in file order with full text, initial, source, date if known, and the service name as a link when set
- The English review has `lang="en"`
- "รีวิวเป็นประสบการณ์เฉพาะบุคคล" near the top of the list, visible
- Link "ดูรีวิวบน Google" using the existing `maps_url`
- LINE button and phone at the end
- Lengths differ a lot: let cards have natural height, no forced equal boxes and no clamp on this page
- Header and footer "รีวิวจากผู้ใช้บริการ" go to `/reviews/` when built, else the home anchor if that exists, else left out

No average score, review count or star summary anywhere: the 6 are a selection. No review structured data.
