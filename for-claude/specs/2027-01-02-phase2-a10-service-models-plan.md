# Phase 2 jobs 10 to 13: all service pages in one toy-model style

`2026-12-28-phase2-rules.md` applies. Pao has approved the style and all concepts (2 Jan 2027). Samples and sources: `for-claude/scratch/phase2-service-models/` (`braces-page.html`, `nine-pages.html` with a switch for the nine pages, pictures `*-1366.png`, `images/`, `source/`).

## Order of work. One job for each session; the next one starts only when Pao says so
| Job | Pages | Why here |
|---|---|---|
| **A10** | `braces` (new look of the lower part, colour buttons) and `crowns` (first page with the new model) | sets the style and the shared parts; brief: `2027-01-02-phase2-a10-braces-crowns.md` |
| **A11** | `dental-implants`, `root-canal`, `whitening` | use the tooth and the crown of A10 |
| **A12** | `dentures`, `night-guard`; `flexible-dentures` only if the clinic has confirmed what "ฟันยาง" means | need new models (plate, splint, glass) |
| **A13** | `gap-bonding`, `general-dentistry`, then one look at all eleven service pages side by side | the smallest ones, and the final comparison |

## The style, the same on every page
- **A toy, not anatomy:** chubby white tooth with two soft humps and two short roots (`source/sdf5.py`, `meshes.js`). Brown outline `#5b3420`, soft peach shade, two clear white gleams at the upper left. No realistic teeth, no blood, no wounds, no instruments that frighten.
- **Clear, not busy:** one short soft shadow close to the thing. No heavy shadows, no second outline inside the form. Pao found a version with many shadows cluttered and a version with real cusps "common".
- **Gums** only where the page needs them, as a small soft pink hill. Never a wide wall of gum across the screen.
- **At the top one live model** for each page (three.js that is already on the site, `toon.js` or a shared new file). **Below it still pictures** made from the same models with the same light (`source/r6.html`, function `clay()`), as small files. Exception: the small aftercare icons stay drawn.
- The paper parts of `service-paper.css` for everything below the header. Each page has its own colour and its own frame for the steps, as in the sample.
- Ideas from games, films and advertising are only ways of telling. No artwork, character, logo or name of anyone.

## What you can do at the top of each page (approved)
| Page | Idea | Control |
|---|---|---|
| dental-implants | implant, post and crown come together one by one; the bone takes hold in step 3 | **slider**, the only one among the new pages |
| whitening | rub the teeth to and fro and they get lighter; the tooth with a crown keeps its colour | rubbing |
| general-dentistry | a magnifier that follows the mouse or finger and shows tartar and decay | dragging |
| root-canal | look inside the tooth, four stages with the step text | tapping, four marks |
| crowns | broken, prepared, the crown drops on | tapping, turning |
| dentures | take it out, it goes into a glass of water, bubbles | tapping |
| flexible-dentures | it drops on a cushion and bounces softly. Nobody bends it by hand: the aftercare text says not to | tapping |
| gap-bonding | in a hand mirror the small gap is filled | tapping |
| night-guard | night, the sleeping teeth rub, the splint slides between them; they still move a little, because a splint protects and does not stop grinding. The only dark page and the only teeth with faces | tapping |

## For all of it
- All words come from the content files, unchanged. New labels are drafts for Pao, in `content/`, and listed in the report. No facts, prices, results, durations or medical statements. "ภาพจำลอง ไม่ใช่ผลการรักษาจริง" stands wherever something looks like a result. Approvals stay as they are. The English page gets a label only when there is English for it.
- Mouse, finger and keyboard; the page scrolls normally over every model; a still picture first, then the engine; nothing is drawn off the screen; reduced motion, no JavaScript, no WebGL and print give a finished page.
- The first view not slower than now. 390 with a 4x slower processor: at least 40 pictures a second.
- Booking button and phone bar never covered. Text at least 4.5:1, targets at least 44px, 200 % text, no sideways scroll, no Thai phrase cut in two.
