# Dente Clinic — Confirmed Facts (outside the MASTER reference)

Source: the clinic's real Facebook page (https://www.facebook.com/denteclinic.khon), read 2026-10-27.
These facts are real. The MASTER reference still marks them [TBD] because it was written before they were merged.
Rule: where this file and MASTER disagree on a FACT, this file wins. On design rules, MASTER wins.

## Confirmed
- Clinic name: Dente Clinic
- Phone: 091 824 2256 → `tel:+66918242256`
- Address: 175/165-166 ถ.ราชนิคม ต.ท่าวัง อ.เมือง นครศรีธรรมราช
  (confirmed: the client gave this address herself on 2026-11-28, together with the opening hours)
- Logo: white tooth, gold crown, winking smile, pink cheeks (file not yet in this folder)
- Facebook page: https://www.facebook.com/denteclinic.khon (URL confirmed by the client 2026-11-29; shown in the footer since Task 7K). Page name, used as the link text on Thai pages: คลินิกทันตกรรมเดนเต้ (Pao, Task 8b brief, 2026-12-25)
- Questions: the client's 52 questions and answers are in `content/faq.json` (Task 8b, 2026-12-25), word for word, not approved yet
- Dentists: 7, listed in "Dentists" below
- LINE Official Account ID: @dente (stated by Pao 2026-11-25). Still unverified: whether the OA accepts prefilled `oaMessage` links and staff see them; the official LINE icon/QR.
- Opening hours: จันทร์–ศุกร์ 17.00–20.00 น.; เสาร์–อาทิตย์ และวันหยุดนักขัตฤกษ์ 09.00–17.00 น. (first read on the Facebook page 2026-11-30; confirmed by Pao 2026-12-11, as already shown on the page)
- Clinic operating licence (ใบอนุญาตประกอบกิจการสถานพยาบาล): 80103008462 (source: Pao, staff info file, 2026-12-11)
- Licensee (ผู้รับอนุญาต): ทพญ.จิราภรณ์ พัฒนธรรมรัตน์ (source: Pao, staff info file, 2026-12-11). Not shown on the page: the footer keeps no operator/licensee line (Task 7K owner decision, kept by Pao 2026-12-11). Note: "ดำเนินการโดย" would name the ผู้ดำเนินการ (operator), a different legal role.

## From the clinic's Facebook page (read 2026-11-30, approved by Pao; confirm with the client before launch)
- Thai name used by the clinic: คลินิกทันตกรรมเดนเต้ (people call it "เดนเต้")
- Google Maps: https://maps.app.goo.gl/BXjr3trpoaer4Pxg9 (Pao opened it 2026-12-22: it leads to the clinic)
- Social security (ประกันสังคม) dental coverage, no up-front payment (ไม่ต้องสำรองจ่าย): ขูดหินปูน, อุดฟัน, ถอนฟัน, ผ่าฟันคุด, ฟันปลอม. Patients bring their national ID card.

## Dentists
7 dentists. Names, licence numbers, qualifications and portraits are known, but Pao decided (2026-12-23) they must NOT go into git/GitHub.
They live only on this computer, in two gitignored folders: `content-private/` holds the data and the portraits the build uses; `for-claude/staff-photos/` keeps the originals. Never copy them into a tracked file (this one, `content/`, tests, docs, commit messages).

## Services — the client's list of 11 (client batch via Pao, 2026-11-28)
Supersedes the Facebook and mockup lists (the old conflict table). Still needs the clinic's written approval before launch.
In the client's order, Thai names exactly as supplied (English slug in brackets; English names are drafts):
1. จัดฟัน (`braces`)
2. ทันตกรรมทั่วไป (ขูดหินปูน อุดฟัน ถอนฟัน) (`general-dentistry`)
3. ทันตกรรมสำหรับเด็ก (`pediatric-dentistry`)
4. รักษารากฟัน (`root-canal`)
5. ครอบฟัน (`crowns`)
6. ฟันปลอม (`dentures`)
7. รากฟันเทียม (`dental-implants`)
8. ฟันยาง (`flexible-dentures`) — meaning NOT confirmed by the client (flexible denture or sports mouthguard); keep provisional
9. เฝือกนอนกัดฟัน (`night-guard`)
10. อุดปิดช่องว่าง (`gap-bonding`)
11. ฟอกสีฟัน (`whitening`)

Phase 0 (`index.html`) still shows the 7-item mockup list marked `[PH - confirm list]` (Pao's decision 2026-11-24); Phase 1 uses the 11 above (`content/services.json`).

## Client answers, 2026-11-29 (relayed by Pao; meaning only, not approved copy)
- English only for the home page, services and contact. All other pages are Thai only.
- "เริ่มต้น 6,000" on the braces poster = braces upper + lower = 6,000 baht. Still unknown: what it includes (exam, extractions, monthly adjustments) and the total price. Do not publish a price line until the clinic states what 6,000 includes.
- The next promotion after 30 Nov is a whitening promotion for New Year. No dates, price or terms yet.
- Model photos: the client will send photos of the model from the video. Consent for real patients' before/after photos is NOT answered: keep before/after hidden.
- Facebook page URL confirmed (see above).

## Still to confirm with the client
- Main audience: working adults, mainly women (Pao's estimate 2026-12-11; the client has not confirmed it yet).

## Still unknown — never invent
LINE oaMessage support (the ID @dente is confirmed), prices (total prices, what "เริ่มต้น 6,000" includes), promotion details and terms, approved reviews and texts, the date the reviewer checked the questions (`reviewed` in `content/faq.json`) and the clinic's approval of them, English spellings of the dentists' names.

## Do not confuse
"หมอแพรว", "แม่เมย์", "พริม" are fictional characters from the clinic's video ads. Never use them as dentists or patients on the website.
