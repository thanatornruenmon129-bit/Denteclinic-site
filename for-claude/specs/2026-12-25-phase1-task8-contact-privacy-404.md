# Phase 1 Task 8: contact, privacy, 404 (brief)

## A. Small fixes from Task 7b first (own commit)
Answers to the P1-A14 questions:
1. Price and condition: when a promotion has a `condition`, the home card shows it in one line under the price. The placeholder card stays as it is. This brings the card back in line with MASTER 14.3.
2. Kids photo: give it its own approval flag, separate from the About text, so the owner can approve one without the other. The photo stays unapproved.
3. Promotion data: still open. The client said next year is fine.
4. "ทันตแพทย์ 7 ท่าน" in both places.
5. The hero heart and the quote stay. From 1024px the kids photo is too small to read as a play corner: make it about 200px wide, with the crowned tooth and the slide both visible, without making the band much taller.
6. The marker on the service pages' "feel" row stays.

## B. Missing assets: no empty boxes
There is no map image. The client sent a LINE QR, but its link has the form of a personal LINE account, not the official account @dente, so it is not used until Pao confirms which account it opens. Remove the "แผนที่ตัวอย่าง" and "QR ตัวอย่าง" boxes from the home contact block and do not add them to the contact page. The Google Maps button stays and takes the map's place as a clear button. Do not generate a QR or draw a map. Keep the layout balanced without them.

## C. `/contact/` (Thai now, English in Task 9)
- H1 "ติดต่อและเส้นทาง"
- Order: hours, phone, LINE, Facebook, address with the Google Maps button, matching booking_order.
- All facts from clinic.json, none typed into the template. Licence line as in the footer.
- Phone and LINE are large tap targets. The hours table reuses the existing partial.
- One line under the buttons: "บอกวันที่สะดวกและบริการที่สนใจ แล้วรอคลินิกยืนยันคิว"
- `landmark` is null: leave its line out.
- The real reception photo `why-interior` may be used once, so people recognise the place.
- No form.
- Header and footer "ติดต่อเรา" go to `/contact/`. The home contact block stays.

## D. `/privacy/` (Thai only)
- Text from `for-claude/specs/2026-12-25-phase1-task8-privacy.json` → `content/privacy.json`, verbatim. Drafted by the tech lead, not reviewed by a lawyer or the clinic.
- `controller` (legal name), `retention`, `recipients` and `effective` are null. In preview show each as a row "รอข้อมูลจากคลินิก" with the ตัวอย่าง badge. Never fill them in.
- Contact rows come from clinic.json.
- Release: a site must have this page. If it is unapproved or one of the four fields is null, the release stops and names what is missing.
- The text says the site has no forms, no advertising or analytics cookies and loads Google Fonts. Add a test that fails when the built site gains a form, an analytics or ad script, or stops using Google Fonts, so the text cannot become untrue unnoticed.
- The footer link goes to it on every page, `/en/` included (marked as Thai).

## E. `404.html`
- H1 "ไม่พบหน้านี้", one line "ลิงก์อาจเปลี่ยนไป หรือพิมพ์ที่อยู่ไม่ครบ", links to the home page, services and contact, phone and LINE.
- `noindex`.
- A host serves this file at any path, for example `/services/x/y/`. Relative links and assets would break there, so this page alone uses root-absolute URLs. Test it through a local server at a deep path. Opening it from file:// will look unstyled: expected, say so in the report.
- Written to the top of `dist/`.
