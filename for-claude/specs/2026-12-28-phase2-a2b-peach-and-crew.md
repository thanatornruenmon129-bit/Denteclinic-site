# Phase 2 job 2b: the dentists page in peach, and the home section that leads to it

`2026-12-28-phase2-rules.md` applies. Both looks are working pages in `for-claude/scratch/phase2-dentists/` (gitignored: names and portraits). Open them, use them, read their code. Bring them in as they look and move; improve the craft, do not redesign.

## A. `/dentists/`: `dentists-prototype.html`
Same layout and movements as now. Only this changes:
- **Peach instead of pink everywhere**, like the rest of the site: water, information side (`#FFE0BF`), screentone (peach dots turning orange in the corner), the wave of the change (cream, peach, white foam, orange), the background of the small portraits. The sun behind the head becomes pale yellow. The colours are in the prototype. Nothing pink is left on the page.
- **The sun turns visibly:** one round in 24 s (was 60 s), still calm.
- On a wide, low window (about 1900 x 820) the yellow tag "ทพญ." touches the header and is almost cut. Everything on the stage needs clear room at the top and bottom, from 1024x640 to 1920x1080.

## B. Home, "ที่เดนเต้มีอะไรบ้าง": `home-why-prototype.html`
**No dentists' portraits and no sun in this section** (Pao). What it gets:
- **The clinic photo's wavy edge moves**, long slow swells running along it, down the side and round the bottom. The orange layer behind has its own rhythm. Below 1024px the lower edge moves. It stops off screen and with reduced motion.
- **Opening hours** on two torn paper strips with large numbers. Text and times from the data, as now.
- **"ทันตแพทย์ 7 ท่าน"** with the link "ดูรายชื่อทันตแพทย์" as a pill, exactly the same kind as "รู้จักเดนเต้เพิ่ม". No dentists page in a release: no pill, as now.
- "ไม่ต้องกล้า แค่มาก่อนก็พอ" with "รู้จักเดนเต้เพิ่ม", as now.
- **The kids corner:** heading and text **above** the photo, the photo below as a taped, tilted print. The crowned tooth and the slide stay in view.
- **The seam to the next section is torn paper** with its soft shadow, in the next section's colour. Pao likes this seam: keep it exactly.

All texts word for word, and no break inside a word or between "เล่น" and "เล็กๆ" where there is room. Photos that are not signed off are left out of a release as before, and the section still looks finished without one or both. English home: the same section, with the texts it has. The home page's first view must not get slower.

## C. Decisions to record
- Labels "ท่านก่อนหน้า", "ท่านถัดไป", "เลือกทันตแพทย์" are confirmed by Pao.
- No owner's name on the site. In `content/privacy.json` the controller is "คลินิกทันตกรรมเดนเต้"; the page already shows address and phone. Take the question about it out of `--status` and the Thai review sheet. The approvals of the privacy page stay as they are.
- The large home photo will be the photo of a model, still awaited.

## Look at it
Both pages at 390, 820, 1024, 1440, 1900x820 and 1920x1080; the home section also without the photos. Dentists' screenshots only in `for-claude/scratch/`.
