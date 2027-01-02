# Phase 2 job 10: braces with the new toy model, and crowns as the first page of the new set

Read `2027-01-02-phase2-a10-service-models-plan.md` first: the style and the rules for all pages stand there. Only `/services/braces/` and `/services/crowns/` change, Thai and English. Two commits, braces first.

## Part 1: braces
Sample: `for-claude/scratch/phase2-service-models/braces-page.html`, pictures `braces-1366.png`, `braces-390.png`.
1. **New pictures** in place of the flat drawings of job A9: the two sheets under "เหมาะกับใคร", the four teeth on the wire, the two teeth of "รู้สึกอย่างไร". Finished originals in `images/braces/` (`t0` to `t3` = orange, yellow, green, pink; `tx` = wire only; `a`, `b` = the two sheets; `mac` = two teeth). Make them small in the sizes the page needs. The layout of A9, its line breaks, wire without a joint, icons, slip and questions stay.
2. **Buttons for the colour of the elastics** in the panel under the big model: "เลือกสียาง" with five round buttons: orange and yellow in turn (as now, chosen at the start), orange, yellow, green, pink. A press colours the elastics of the big model and of the four teeth below at the same time.
3. **The press on the teeth below goes**, with its label "ลองกดเปลี่ยนสียาง": one place only. The four teeth are plain pictures.
4. The switch `elastics` in `content/services.json` now turns the new buttons on and off; off = orange and yellow in turn. The question to the clinic stays open.
5. Nothing else in the header changes: model, light, slider, view buttons. The panel stays tidy at every width; on phones title, LINE button and model stand where they stand now.

## Part 2: crowns
Sample: `nine-pages.html#crowns`, pictures `crowns-1366.png`, `crowns-390.png`. The live model in the sample is made by `source/crown3d.js` with `source/meshes.js`.
1. **Top:** a tooth on a round stand. Tap: broken, then prepared with the crown floating above it, then the crown drops on, bounces once softly, a few lines flash for a moment; tap again and it starts anew. Drag turns it, and it runs on a little. With the mouse near it leans slightly. A label under it always says what the next tap does.
2. Make the model better than the sample: a clean break with two or three large teeth of the edge (no thin steps), a fine fit between crown and prepared tooth, never a part through another, also while it is turned and dropping.
3. **Below:** the pictures in `images/crowns/`. In the sample they stand too small in their spots: fill about four fifths of each. Suits `c_s1`, `c_s2`; steps `c_1` to `c_3`; feel `c_f`. Make them again with the better break, so that top and bottom show the same tooth.
4. **Shared parts for the next jobs:** the tooth, the prepared tooth, the crown, the outline, the light, the gleam, and the way from still picture to live model go into shared files that A11 to A13 can use. Write in CLAUDE.md in a few lines how a new page uses them. The page loads only what it needs.

## Look and check
320, 390, 820, 1024, 1366x768, 1920, 844x390. Quick taps, turning while the crown drops, a phone turned over, 200 % text. At least three rounds on your own screenshots beside the sample. All other pages the same as before (the nine other service pages too). Affected layout groups once on the final code, unit tests, `check.mjs`. Screenshots `for-claude/screenshots/p2-a10-*.png`.
