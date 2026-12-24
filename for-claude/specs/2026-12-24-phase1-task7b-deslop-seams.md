# Phase 1 Task 7b: remove the generic-looking parts, fix the thin lines (brief)

Pao, 2026-12-24: everything that looks AI-made goes, and there are thin lines at section joins.

## A. Thin lines at section joins (first, own commit)
Cause, measured by the tech lead: `.hero::after` and `.services::after` end exactly on the section's bottom edge. When that edge falls on a fraction of a device pixel (Windows scaling 125 %, browser zoom 110 %, some phones), the last pixel row of the section's own colour shows between two cream areas as a line across the page.

In 52 combinations of width and scale on the home page the line showed in 28 at hero → promotions and 33 at services → reviews. With both shapes moved 2px past the edge (`inset-block-end: -2px`) it showed in 0. `.site-footer::before` is built the same way: apply the same overlap there (`inset-block-start: -2px`).

- Audit every other place where a shape or mask ends on a section edge, on all pages, and report each: line found or not. The Why photo edge was checked and is fine.
- The overlap must not add sideways or bottom scroll, cover text, or change the box layout.
- Add a layout-check row for the overlap. Take before and after screenshots of both joins at 1536 with deviceScaleFactor 1.25, enlarged.
- Pao opens `dist/index.html` directly (file://). Test that way too.

## B. Promotion card on the home page
Pao: price only, placeholder price for now.
- Content: badge, title, price, button "ดูเงื่อนไข". No photo of the AI man, no "รอข้อมูลจากคลินิก" lines.
- No price in the data: show "X,XXX บาท" with the ตัวอย่าง badge. It is a template placeholder, never written into promotions.json, and never published.
- When real data has an end date, show it as one line under the price.
- Without the photo the single card must be a compact band, not a tall empty box.
- `/promotions/` keeps the full terms layout, with the same price placeholder and without the AI photo.
- The release rules for promotions stay as they are.

## C. "ทำไมต้อง Dente Clinic?"
Replace the six icon tiles with three facts, as plain rows with a heading and one line, separated by a thin rule. No boxes, no icons.

Heading: "ที่เดนเต้มีอะไรบ้าง"
1. "เปิดช่วงเย็นวันธรรมดา" / "จันทร์–ศุกร์ 17.00–20.00 น. เสาร์–อาทิตย์และวันหยุดเปิด 09.00–17.00 น."
2. "ทันตแพทย์ 7 คน" / link "ดูรายชื่อทันตแพทย์" to /dentists/, left out when that page is not built
3. "มีมุมให้เด็กเล่น" / "มีสไลเดอร์กับพื้นที่เล่นเล็กๆ อยู่ข้างที่นั่งรอ" with the real photo `about-kids`

- Hours come from clinic.json.
- The reception photo with its wavy edge stays. The kids corner photo is a second, smaller photo beside fact 3. Show the crowned tooth on the wall and the slide; do not crop the tooth.
- Social security is left out here because the hero already says it.
- The line "ไม่ต้องกล้า แค่มาก่อนก็พอ" and the about link stay.
- The kids photo is not signed off by the owner yet: ตัวอย่าง badge in preview, blocked in release until then, using the existing mechanism.

## D. Decoration: at most one per section heading
- Remove the line icon before every home section heading, FAQ included.
- Keep the yellow marker on Promotions, Services and Reviews. Keep the sticker on First visit and Contact. Remove every other heading sticker or marker.
- Hero: keep one heart, remove the second heart and the sparkle.
- Keep the review card tilt and tape, the scallop, the waves and the photo frames.
- Update the MASTER rules that required the removed parts, with a version note.

## E. Service icons (only if the files exist)
If `for-claude/icon-drafts/figma-export/` holds SVG files, stop before using them and list the file names in the report. The tech lead checks and maps them. Do not redraw icons.

## Not in this task
The hero photo stays until the client sends the real model photos. It is already blocked from release.
