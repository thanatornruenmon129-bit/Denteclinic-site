# Phase 1 Task 7: articles and FAQ (brief)

## A. Small fixes from Task 6 first
Decisions on the P1-A12 questions: keep "คุณ R."; keep the reviews subtitle; `maps_url` is verified (Pao opened it 2026-12-22, see confirmed-facts.md), so set `maps_verified` to true. The client gave the address herself on 2026-11-28, so set `address_verified` to true too. Leave the LINE and licence flags false. Clinic approval of the reviews stays open.
1. Home review link "อ่านต่อ" → "ดูในหน้ารีวิว". It appears under texts that are already complete, so "อ่านต่อ" promises more text than there is. Show it on all three cards. Keep the accessible name distinct per card.
2. Home reviews at 1440: cards 1 and 3 hold a large empty area. Find what sets the height and let the content set it, keeping card 1 as tall as cards 2 + 3 plus the gap. If it comes from a rule in MASTER, stop and ask.

## B. Data
Texts are drafted by the tech lead and unapproved. Use them verbatim.
- `for-claude/specs/2026-12-23-phase1-task7-articles.json` → `content/articles.json`. `lead` is the opening paragraph. A section has `heading`, `paragraphs` and an optional `list`, in that order. `image` is the base name in assets/img. `service` is a service id.
- `for-claude/specs/2026-12-23-phase1-task7-faq.json` → `content/faq.json`. `link` is null, `{service}` or `{article}`: a link after the answer, left out when its target is not built.
- `reviewer` is a dentist id such as `dentist-3`, never a name: names are private and stay out of git. The build reads the name and licence from `content-private/`, as on /dentists/. `reviewed` is YYYY-MM-DD.
- Validator: an approved article needs reviewer, reviewed date and at least one source. Title at most 70 characters. Unknown service, article or dentist ids are errors.
- Phone, hours and LINE id also live in clinic.json. Add a test that the FAQ answers contain the same values, so a later change cannot leave them different.

## C. `/articles/` and `/articles/<id>/` (Thai only)
- List: H1 "บทความน่ารู้", cards with the existing article card style.
- Article page: breadcrumb, H1, image, lead, sections, then "ที่มา" (source links), the short disclaimer from MASTER section D, "ตรวจทานโดย … เมื่อ …", a link to the related service, LINE button and phone. The CTA is at the end only.
- Reading width about 65 characters of body text; no sidebar.
- No reviewer: in preview show "รอทันตแพทย์ตรวจทาน" with the ตัวอย่าง badge. Never fill in a name or date.
- Images are AI placeholders and keep the ตัวอย่าง badge.

## D. Home
- Articles section comes from data and links to the real pages. Fewer than 3 publishable articles: the section is left out in release, and Contact must look right alone.
- New FAQ section "คำถามที่พบบ่อย" (`id="faq"`) between Reviews and Articles + Contact, with native `<details>`/`<summary>`: works without JavaScript, all closed at first, tap target at least 44px, open and closed state visible without colour alone. No opening animation.
- No two neighbouring section bands may match (MASTER 3.2.5). Propose the band for FAQ in the plan and record it in MASTER.
- Zero publishable questions: section and menu item left out.

## E. Menu
"คำถามที่พบบ่อย" returns by itself once the section exists, which makes 8 header items. Check 1024 to 1440 and 200 % text. If it does not fit on one line, keep it in the footer and phone menu only, and report that.

"บทความ" goes to `/articles/` when built, else the home anchor if it exists, else left out.

No FAQ or article structured data yet (Task 10).
