# Phase 1 Task 3b: full service pages (brief)

Decided by Pao 2026-12-23: Tasks 3b, 4 and 5 are built now; the client is asked for missing facts afterwards. Claude (tech lead) wrote the service copy.

## Goal
Each of the 11 `/services/<id>/` pages shows real sections from data instead of the "waiting for the client" note. Missing facts never break a page and are never invented.

## Copy
Source: `for-claude/specs/2026-12-23-phase1-task3b-copy.json`. Move it into `content/services.json` verbatim: `subtitle`, `suits`, `steps`, `feel`, `aftercare`. Do not rewrite, shorten or add to it. `missing_facts` and `note` are for people only: do not put them in `content/` or on a page.
Follow the existing `{th, en}` shape; `en` is null until Task 9. `summary` stays null (the home and list cards do not change).
Everything stays `approved: {th: false, en: false}`: preview shows it with the ตัวอย่าง badge, release leaves it out.

## Page order (MASTER §1.2.3)
1. H1 + subtitle
2. LINE button and phone link: keep them near the top as today (MASTER §1.2.5)
3. เหมาะกับใคร (list)
4. ขั้นตอน (numbered list)
5. รู้สึกอย่างไร (paragraph)
6. ความสะอาดและการฆ่าเชื้อ: data field, null for all → section omitted
7. การดูแลหลังทำ (list)
8. ค่าใช้จ่ายและเวลา: optional fields `price`, `packages`, `duration`, `visits`, all null now. When all are null show one neutral line: "สอบถามค่าใช้จ่ายและเวลาได้ทาง LINE หรือโทร". Never a number.
9. The existing disclaimer, last
Related dentists and FAQ are left out: Task 4 and later.

## Rules for the build
- A null or empty field omits its whole section, heading included.
- Validator: `suits`, `steps`, `aftercare` are arrays of non-empty strings or null; `subtitle`, `feel` strings or null; clear errors with the service id.
- The page-level pending note and its badge are replaced by one ตัวอย่าง badge while the service is unapproved. `flexible-dentures` also needs a `[PH]` comment: its meaning is unconfirmed.
- Reuse existing tokens and components. It should read as a hand-made Dente page, not a stack of identical white cards. No new colours, no animation, no new icons.
- Leave a place for a future visual in the page header (Phase 2).
