# Phase 1 Task 4b: About page with first visit, plus 4a fixes (brief)

## A. Fixes on `/dentists/` (Pao's tech lead reviewed the screenshots)
1. Portraits 3:4, not 4:5: the coat logo must show in full. Update the MASTER rule and its version note.
2. Licence number gets a label: "เลขที่ใบอนุญาต ท.xxxxx".
3. Portrait 1 was re-cropped on 2026-12-23 so the face size matches the others: use the new file.
4. `CLAUDE.md` lists `content-private/` (read allowed, never commit). `confirmed-facts.md`: the private data lives in `content-private/`; `for-claude/staff-photos/` keeps the originals.

## B. New page `/about/` (Thai only)
Copy is a DRAFT by Claude, use verbatim. The page carries one ตัวอย่าง badge until the clinic approves it, with a page-level approval flag in data. Release leaves the page out until approved, and menu links then fall back to the home anchor as today.

1. H1 "เกี่ยวกับเดนเต้"
   Intro: "คลินิกทันตกรรมเดนเต้อยู่บนถนนราชนิคม ในเมืองนครศรีธรรมราช ดูแลฟันทั้งเด็กและผู้ใหญ่ วันธรรมดาเปิดช่วงเย็น ส่วนเสาร์ อาทิตย์ และวันหยุดนักขัตฤกษ์เปิดตั้งแต่เช้า"
2. Kids corner: photo `assets/img/about-kids-480.webp` (480×640) and `-669.webp` (669×892), real photo by the owner, no retouching. Alt: "มุมเด็กเล่นในคลินิก มีสไลเดอร์สีชมพู ตุ๊กตาเด้งสีเหลือง และป้ายเดนเต้บนผนัง"
   H2 "ระหว่างรอ มีมุมให้เด็กเล่น"
   Text: "มีสไลเดอร์กับพื้นที่เล่นเล็กๆ อยู่ข้างที่นั่งรอ ผู้ปกครองนั่งดูลูกได้จากตรงนั้นเลย"
   Add a [REAL] comment: owner's sign-off pending on the small framed photos and licence cards on the wall.
3. H2 "มาครั้งแรก ทำอะไรบ้าง", id `first-visit`, numbered steps:
   1. "นัดหมาย": "ทัก LINE หรือโทรมาบอกวันที่สะดวก กับอาการหรือเรื่องที่อยากทำ"
   2. "เตรียมตัวมา": "พกบัตรประชาชน ถ้ามีโรคประจำตัว แพ้ยา หรือกินยาอะไรอยู่ จดมาด้วย"
   3. "ตรวจและคุยกัน": "ทันตแพทย์ตรวจช่องปาก แล้วอธิบายว่าควรทำอะไร มีทางเลือกอะไรบ้าง"
   4. "ตัดสินใจ": "ถามค่าใช้จ่ายและเวลาให้ครบก่อน แล้วค่อยตัดสินใจว่าจะเริ่มเมื่อไหร่"
   Note below: "กลัวหมอฟัน หรือลูกเคยร้องไม่ยอมอ้าปาก บอกเราตั้งแต่ตอนนัดได้เลย"
4. H2 "ทันตแพทย์ 7 ท่าน" + link "ดูทันตแพทย์ของเรา" to `/dentists/`. The number comes from the data count. Left out when the dentists page is not built. No portraits or names here.
5. H2 "เวลาเปิดและที่ตั้ง": hours, address, Maps link, all from `clinic.json`
6. LINE button and phone, shared component

Not on the page: founding year, history, awards, sterilisation claims (unknown).

## C. Links
- Menu "เกี่ยวกับเรา" (header and footer) goes to `/about/` when built. The home Why section stays, with a "รู้จักเดนเต้เพิ่ม" link to `/about/` in an existing link style.
- Home hero chip "ทันตแพทย์ 7 ท่าน" stays plain text.

## D. Look
Existing tokens and components. Vary the rhythm between sections: photo beside text, the existing dotted journey path for the steps if it fits. No row of identical cards, no new colours, no animation.
