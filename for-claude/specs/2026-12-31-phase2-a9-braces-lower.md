# Phase 2 job 9: the lower part of the page "จัดฟัน"

`2026-12-28-phase2-rules.md` applies. Pao has approved the sample `for-claude/scratch/phase2-braces-page/braces-page-prototype.html` (31 Dec 2026; pictures `look-1366.png`, `look-390.png`, sources beside it). Open it at 1366 and 390 and press the teeth before writing code. **Keep its composition, colours, boxes and drawings; build it cleaner than the sample.**

**Only `/services/braces/` changes, and only below the header.** The header with the model that turns (stage, slider, buttons, paper edge) stays exactly as it is, and it comes no later than now. The other service pages, the children's page, the kids corner and the games do not change.

## 1. The look
- Below the header: no gums and no real-looking teeth. Pao: the row of real teeth with gums felt frightening. Everything there is a round white cartoon tooth: brown outline, flat shade in two tones, as the children and the icons of the site.
- The drawings are pictures made from a small model (`source/sdf.py`, `source/r.html`: `toon()`). Finished pictures in `images/`. No live 3D below the header and no new library on the page. Small files, in the sizes the page needs.
- Lettering: Kanit and Noto Sans Thai Looped as now. Not Mali (children's page only).

## 2. The sections
All words come from the content files, unchanged; a missing text leaves its part out. It must work with two to five entries, long lines and 200 % text.
- **Suits:** two sheets of torn paper, slightly tilted, each with a drawing on a dotted spot: teeth that overlap, stand apart, stand forward; upper and lower row that do not meet. If the entries change in number or meaning, an entry without a drawing gets a sheet with text only.
- **Steps:** a peach band with torn paper above and below and fading dots. One wire runs across the whole screen without a visible joint, and on it hangs one tooth with bracket, elastic and number per step. Phones: two teeth in a row, each row with its own wire.
- **Press a tooth: the elastic changes colour** (orange, yellow, green, pink) and the tooth shakes softly on the wire, the wire with it. Real buttons with a name for screen readers, Enter and Space, visible focus. Label "ลองกดเปลี่ยนสียาง".
- **One switch for the toy** in the content data (for example `elastics: true`). Off = no label, no buttons, the same teeth as plain pictures, coloured orange and yellow. Pao still has to ask the clinic whether patients can choose the colour. Put this question on the clinic's list and in progress.md. It is not a fact yet: no text on the page may say it.
- **How it feels:** a yellow torn sheet, text on the left, two teeth pulled by the wire on the right with small lines above and below. The wire fades at the left, so it has no hard end.
- **Aftercare:** three rows with an icon each (brush, sweet crossed out, loose wire), dashed lines between. Fewer or other entries: the row without its icon.
- **Cost and time:** a small torn slip, slightly tilted, with dashed lines.
- **Hygiene** has no text yet: give it a fitting box that appears when there is one.
- **Questions** and the notice at the end: as now, with room before the footer.

## 3. For all of it
- Build the parts (torn sheet, slip, icon rows, band with torn edges) so that the other service pages for adults can use them later. Do not change those pages now.
- Thai lines do not break inside a phrase on phones: "ติดต่อคลินิก", "แล้วมาปรับตามนัด", "ค่าใช้จ่ายและเวลา", "เท่าไหร่", "ต่างกันอย่างไร", "คำแนะนำ".
- Drawings that only decorate have an empty `alt`; the texts beside them say the same.
- Reduced motion, no JavaScript, print, forced colours: a finished page; nothing looks broken.
- Text at least 4.5:1, targets at least 44px, no sideways scroll, booking button and phone bar never covered.
- No new facts, promises or medical statements. Approvals stay as they are. The English page keeps its words; if it has none for the new label, it shows none.

## 4. Look and check
320, 390, 820, 1024, 1366×768, 1920, 2560, 844×390. The wire at every size: one line, no steps at the joints, at the height of the brackets. Quick presses. First view compared with before (picture and time). At least three rounds on your own screenshots against the sample. Affected layout groups once on the final code, unit tests, `check.mjs`; screenshots prove that the header and other pages are unchanged. Screenshots `for-claude/screenshots/p2-a9-*.png`.
