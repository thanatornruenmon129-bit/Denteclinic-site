# Phase 1 Task 8b: FAQ page from the client's questions (brief)

The client sent 49 questions in categories, with a dentist's handwritten corrections. The tech lead merged them with 3 of our own (`source: "tech-lead"`) that nothing of hers covers.

## A. Data
`for-claude/specs/2026-12-25-phase1-task8b-faq.json` replaces `content/faq.json`, verbatim. New shape: `categories`, `reviewer`, `reviewed`, `questions`.
- `home` 1-8 = shown on the home page, in that order. `service` = service id or null.
- `reviewer` is a dentist id: the client asked to be named as the reviewer. Name and licence come from `content-private/`, as on article pages. The name must not enter a tracked file. `reviewed` is null: preview shows "รอวันที่จากคลินิก" with the ตัวอย่าง badge.
- English exists for the 8 home questions only, for Task 9. Do not show it yet.
- Validator: unique ids, known category, service and dentist ids; `home` slots unique; an approved question needs `reviewer` and `reviewed`. The test that phone, hours and LINE match clinic.json stays.
- The old `link` field goes. `source` is never shown.

## B. `/faq/` (Thai only)
The client marked up a sketch: she struck out the search box and the title "Dental knowledge center" and wrote "คำถามที่พบบ่อย (FAQs)".
- H1 "คำถามที่พบบ่อย". No search box.
- Category links at the top as plain text pills that jump to the category. No icons.
- One H2 per category, questions under it with the same `<details>` as the home page, all closed.
- Each question has its own address `/faq/#<id>`. Opening that address opens the question and leaves it visible below the header. It must still land on the right question without JavaScript.
- An answer with a service has a link to it: "ดูบริการ <name>".
- End: "ผู้ตรวจสอบเนื้อหา: …" and "ปรับปรุงเมื่อ …", the short disclaimer, then "ยังมีข้อสงสัยเกี่ยวกับสุขภาพฟัน?" with phone, LINE and Facebook.
- In the emergency category, phone is shown above the questions.
- No FAQ structured data in this task.

## C. Home and service pages
- Home: the 8 `home` questions, then "ดูคำถามทั้งหมด" to `/faq/`.
- Service page: up to 3 questions with that service, in file order, under "คำถามที่พบบ่อย" near the end, with a link to the category on `/faq/`. No questions: no section.
- Header, phone menu and footer "คำถามที่พบบ่อย" go to `/faq/`. The header rule from P1-A13 stays (it does not fit on one line).

## D. Facebook name
The client writes the page name as "คลินิกทันตกรรมเดนเต้". On Thai pages the Facebook link text becomes that. The address stays.

## E. Release
Everything stays unapproved. No approved question: no page, no sections, no menu item.
