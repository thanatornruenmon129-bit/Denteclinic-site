# Phase 1 Task 11: final check and release readiness (brief)

The last task of Phase 1. The goal is a site that can go online the day the clinic's answers arrive, with nobody editing templates.

## A. Small fixes from Task 10 first
Answers to the P1-A18 questions:
1. The domain is not registered yet. `site_url` stays null.
2. "11 อย่าง" / "11 dental services": take the number from the published services, so it can never be wrong. Same words otherwise.
3. iPhone: stays on the pre-launch checklist.
4. Remove the unused English text `reviews.more`.
5. The phone menu shows "EN" twice, in the header row and right under it. Show the one in the panel only at widths where the row has no room for it.

## B. Launch with what is confirmed
A release stops today on lines that could simply be left out. Give each its own flag in the data, off until confirmed:
- hero note "แอดมินตอบกลับในเวลาทำการ"
- hero chip "ฆ่าเชื้ออุปกรณ์"
- the "ไม่ต้องสำรองจ่าย" line of the social-security badge (the clinic is checking it; its own FAQ text says to check first). The hero text above it stays.
- the three home "First visit" steps, as one block

Off: shown with the ตัวอย่าง badge in preview, left out in release, and the layout still looks finished without it. On: shown without a badge.

These still stop a release: the AI hero photo, `site_url`, an unapproved or incomplete privacy page, an unverified LINE address, no published service. A page must never be released half empty: list what a release would leave out, in plain words.

The hero photo: allow one real, signed-off photo in place of the cut-out, chosen in the data, with a layout for a normal rectangular photo (4:3) as well as for a cut-out. Do not choose or add a photo.

## C. One place for approvals
Approvals are spread over many files. Add `node build.mjs --status`: one list in plain Thai of everything waiting, grouped as "ลูกค้าต้องตอบ", "ทันตแพทย์ต้องตรวจ" and "เปาต้องทำ", each with the file and field to change. It reads the data, so it is never out of date. No dentist's name in its output.

## D. Review sheet for the clinic, Thai
`for-claude/review-sheets/th-review.html`, made by a script like the Thai/English one, printable on A4. It must be short enough that a busy dentist finishes it:
- Page 1: the questions only the clinic can answer, with room to write.
- Then, per service, all texts of that service as one block with a single "OK / แก้เป็น" box.
- Then the About page, the three articles, the privacy text: one box per block.
- Leave out: the FAQ (the clinic wrote it), menus, buttons, English.
- Page 1 questions, verbatim and in this order:
  1. ชื่อเจ้าของคลินิกหรือบริษัทที่จะใส่ในนโยบายความเป็นส่วนตัว
  2. เก็บข้อมูลนัดหมายและแชตของคนไข้ไว้นานเท่าไร
  3. ส่งข้อมูลคนไข้ให้ใครบ้าง เช่น แล็บทำฟัน หรือสำนักงานประกันสังคม
  4. "ไม่ต้องสำรองจ่าย" ใช้ได้กับขูดหินปูน อุดฟัน ถอนฟัน ผ่าฟันคุด และฟันปลอม ทุกอย่างหรือไม่
  5. "ฟันยาง" ในรายการบริการ หมายถึงฟันปลอมฐานนิ่ม หรือฟันยางกันกระแทกตอนเล่นกีฬา
  6. ให้ใช้รูปมุมเด็กเล่น และรูปเคาน์เตอร์ บนเว็บได้หรือไม่
  7. ทันตแพทย์ทั้ง 7 ท่านยินยอมให้ใส่ชื่อ เลขที่ใบอนุญาต วุฒิ และรูปหรือไม่
  8. รีวิวทั้ง 6 อันในหน้าตัวอย่าง ใช้ได้หรือไม่
  9. วันที่ตรวจเนื้อหาคำถามที่พบบ่อย
  10. ทันตแพทย์ท่านใดเป็นผู้ตรวจบทความ 3 เรื่อง

## E. Final check of everything
On a release build with fixture approvals and a fixture address, and again with the least that can be released:
- every link and button on every page: right target, no dead link, no `#`
- keyboard only: header, menu, FAQ, carousel, language link; focus always visible and never hidden
- names read by a screen reader, heading order, contrast, 200 % text, 400 % zoom at 1280, forced colours, reduced motion, print, no JavaScript
- phone 320 to 430, tablet 768 to 1024 in both directions, desktop to 1920
- the same facts everywhere: phone, hours, address, LINE, licence
- Thai line breaks inside words, on every page at 320, 360, 390, 1440
- file sizes and speed again; nothing loaded from another host
- a second engine (Firefox or WebKit) if one is already installed: say so if not, install nothing

Sort what you find into: fix now (broken or wrong), later (taste). Fix the first group.

## F. Hand-over
- Update `for-claude/pre-launch-checklist.md`: what is done, and what only a person can do on a real phone.
- `for-claude/launch-steps.md`, in Thai, for Pao, who does not write code: fill in the data, set approvals, build, put `dist/` online, check, and how to go back to the previous version. No choice of host: leave that step open.
- Close Phase 1 in progress.md with a list of what is open and who owns it.
