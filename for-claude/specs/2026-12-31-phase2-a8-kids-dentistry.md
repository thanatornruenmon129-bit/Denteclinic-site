# Phase 2 job 8: the page "ทันตกรรมสำหรับเด็ก" comes alive

`2026-12-28-phase2-rules.md` applies. Pao has approved the sample `for-claude/scratch/phase2-kids-page/kids-page-prototype.html` (31 Dec 2026; pictures `look-1522.png`, `look-390.png`, sources beside it). Open it at 1522 and 390, move the mouse near the girl and press her seven times before writing code. The sample shows the idea and is quickly made: **keep its composition, colours and boxes, and draw and move everything better than it does.** The font switch in its corner is only for the sample.

**Only `/services/pediatric-dentistry/` changes**, Thai and English. The other ten service pages, the kids corner and the games stay exactly as they are.

## 1. Top of the page
- The band is higher than now. On the right a large arch, cut off by the lower edge of the band; inside it soft shapes and a hill. No sun, no screentone.
- In the arch stands the girl with two tails ("stripes") from the kids corner: the same model, outline and light (`toon.js`, `kids-model.js`). Do not copy the model; share it.
- **Press or tap: another pose**, always the next one: jump for joy, brush teeth, turn round and wink, sit, shy, wave. Soft way from pose to pose, a few hearts and stars. The brush really touches the teeth and lies in her hand. No limb goes through body, hair or floor, also between two poses.
- **Mouse near: she looks at it**, eyes first, then the head, a little of the body. Away from her she looks about by herself, blinks and breathes. Her tails swing after her.
- Touch: she looks at the finger for a moment. The page scrolls normally over her.
- A real button with a name for screen readers, Enter and Space work, visible focus. A small label "กดหนูดูสิ" goes after the first press (wording: Pao).
- Title, LINE button and phone stay in the first view on phones.

## 2. The page below
All words come from the content files as now, unchanged; a missing text leaves its part out. It must work with two to five entries, long lines and the English texts.
- **Suits:** the other three children (hat: waves; dungarees: hand on the cheek, toothache; bow: brushes), each in a small arch, the text on a paper label below. Pictures from the models, not live 3D. The parent's entry shows the child who is cared for.
- **Steps:** peach band with a wave above and below, three drawings joined by a dotted way, numbers.
- **How it feels:** a hand-drawn speech bubble with a yellow shadow; its tail points at the shy child.
- **Aftercare:** a sheet of note paper with lines and yellow tape, ticks drawn by hand. The lines never run through the words: tie them to the line height.
- **Cost and time:** an orange label with a hole and a seam.
- **Hygiene** has no text yet: give it a fitting box that appears when there is one.
- **Questions:** the cards as on the other pages.
- **Small drawings** at the sides (tooth, brush, bubbles, star, heart, cloud, squiggle), floating slightly, never behind or on words. On phones only where there is free room.

## 3. Lettering
- Mali 700 for the page title and headings, Mali 500 for short texts (labels, steps, bubble, list), on this page only. The files are in `for-claude/scratch/phase2-kids-page/fonts/` (OFL, the licence is in `assets/fonts/`). Make them as small as the other fonts of the site.
- Kanit stays for menu, buttons and questions; Noto Sans Thai Looped for running text and the notice at the end.
- Only this page loads the new weights; the others do not get slower. Fallback faces as for the other fonts, so nothing jumps.

## 4. For all of it
- Reduced motion, no JavaScript, no WebGL, print: a finished page with a still picture of the girl; pressing changes the picture or does nothing, but nothing looks broken.
- The first view shows a still picture at once and is not slower than now; the engine comes after it. Nothing is drawn off the screen or in a hidden tab. Pictures a second at 390 with a 4× slowed processor; under 40, make it lighter.
- Text at least 4.5:1 on every box, targets at least 44px, 200 % text, no sideways scroll.
- The booking button in the header and the bar on phones are never covered.
- No new facts, promises or medical statements. The approval of the service texts stays as it is.

## 5. Look and check
320, 390, 820, 1024, 1366×650, 1522×860, 1920, 844×390. Every pose from three sides of the mouse, the middle of every change of pose, quick presses. At least three rounds on your own screenshots: compare with the sample and with the kids corner. Affected layout groups once on the final code, unit tests, `check.mjs`. Screenshots `for-claude/screenshots/p2-a8-*.png`.
