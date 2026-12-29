# Phase 2 job 4: a mini-game in each of the three articles

`2026-12-28-phase2-rules.md` applies. Pao has played the three prototypes and approved them: idea, order of play, look, camera, scoring and the words. **Build these games, not new ones.** Make them better where this brief says so.

| Article | Prototype in `for-claude/scratch/phase2-games/` | Idea |
|---|---|---|
| `how-to-brush` | `brushing-game-3d-prototype.html` | paste on the brush, then four sides, each with the right brush position; gentle at the gum line; spit, do not rinse |
| `before-whitening` | `whitening-game-prototype.html` | three rounds: mark the crown and the denture that will not get whiter, then watch the others change |
| `baby-teeth-care` | `toothpaste-game-prototype.html` | four children aged 1, 4, 2, 3: hold to squeeze, let go when the amount is right; compare with a grain of rice and a pea |

Sources: `three-games-source.tgz` in the same folder (unpack inside `for-claude/scratch/`): `world.js` (jaw, brush, tube, germs, camera, cleaning), `kit.js` (sound, effects, panels, sizes, loop), `game3.js`, `white.js`, `kids.js`, page builders `mk.py`, `mk2.py`, and bots that play each game to the end. They already use the site's `three.min.js`, `toon.js`, `teeth.js`, `teeth-fit.js`. Ignore the older 2D `brushing-game.js` / `brushing-game-prototype.html`.

Look at the prototypes first: play each one to the end at 1440 and at 390.

## 1. The children: redo them (Pao asks for this especially)
The four children in the toothpaste game are only a sketch: a head on a ball. Make them as good as the children in the kids corner on `/about/`.
- Build them with the same method as `assets/js/kids-model.js` (skull shape, locks and cap for the hair, drawn face with `express`, `pose`). Same outline, shading and charm. Look at `for-claude/screenshots/p2-a3-child-*.png` for the level to reach.
- Four new looks, keeping the idea of the sketch so that each child is recognised at once: **1** one curl on nearly bare hair, a bib or romper; **2** two small buns; **3** short spiky hair; **4** two pigtails with ties. Different clothes, pastel colours that belong to this site.
- Age must show without reading the number: the one-year-old is smaller and rounder, with a bigger head for the body, shorter limbs and higher cheeks; the four-year-old is the tallest. Seen from the waist up behind the brush, or whole if that looks better. Real shoulders, arms and hands.
- They live: blink, breathe, look at the tube while you squeeze, lean closer as the paste grows. Three clear moods: waiting; "พอดี" = delighted (arms up or clapping); "เยอะไป" = surprised, a hand to the mouth. No crying, no disgust.
- What looks wrong in the sketch: no neck, arms or hands, a ball for a body, ragged hairline, blush at a slant, eyes too far down when the head nods, pigtail running into the tube on a phone.
- No resemblance to an existing character, and no child that could be taken for a patient.
- The kids corner must look exactly as before if you touch a shared file. If the new looks make its download larger, keep them in their own file.
- Three rounds at least on the children alone: each one from the front, three-quarter and side at 600px height, all three moods, then at the size they have in the game on a phone.

## 2. Other things to improve
- **Brushing:** on a phone the head of the brush hides the tooth being cleaned, most of all at the gum line and inside the front teeth. Find a better camera angle, size or distance, but keep the brush positions below. The turn of the handle from one side to the other must never swing through the camera. Bristles: thinner and more of them if the outline stays clean.
- **Whitening:** the denture's pink base looks like a sticker. Give it a rounded edge and real thickness, lying on the gum, and let the clasp visibly start from it and hug the next tooth.
- **Toothpaste:** the grain-of-rice amount is hard to see on white bristles. Make it readable (colour stripes, contrast with the bristle tips, a closer view for that moment). The dish should stand level.
- On phones nothing important may lie behind the steps, the meter, the position card or the buttons.
- One idea per surface, no sun, no screentone, no artwork, names or characters from an existing game. Do not mention any game title in code, files or commits.

## 3. The brush positions (facts, do not change)
The brush takes the right position by itself; the player only moves it.
| Where | Position | Movement |
|---|---|---|
| outer sides, upper and lower; gum line; inner sides of the side teeth | bristles 45° towards the gum | short strokes, about one tooth wide |
| inner side of the front teeth | brush upright | up and down |
| chewing surfaces | brush flat | short, back and forth |

The handle always leaves through the front of the mouth. A fast swipe cleans little; at the gum line too much speed costs the star.

Source: American Dental Association, MouthHealthy, "Brushing Your Teeth", https://www.mouthhealthy.org/all-topics-a-z/brushing-your-teeth/ . **The article does not say 45° yet and no dentist has checked it.** So:
- The words of each game live in `content/articles.json` with their article, not in the script. They follow the approval of that article: not approved = shown only in the preview, never in a release. Never set an approval.
- Add this source to `how-to-brush`.
- Put the words of the games, the position table and the amounts for children on the review sheet for the dentist, marked as new.
- All other statements in the games come from the articles as they are. No new medical statement.

Keep the notes under the games: "ของจริงแปรงวันละ 2 ครั้ง ครั้งละประมาณ 2 นาที เกมนี้เล่นเพื่อจำด้านที่ต้องแปรง ไม่ใช่การตรวจฟัน" / "ในเกมวาดขอบและตะขอให้เห็นชัด ของจริงบางครั้งดูด้วยตาไม่ออก ให้ทันตแพทย์ตรวจก่อนฟอกสีฟันเสมอ" / "ขนาดในภาพใช้เทียบให้เห็นความต่าง ให้ผู้ใหญ่เป็นคนบีบ และดูอยู่ข้างๆ ตอนลูกแปรงฟัน".

## 4. On the page
- Between the lead and the first `<h2>`, with its own `<h2>` (the game's name). Wider than the text column on large screens, nearly full width on phones. The article reads well without it.
- Before playing: a still picture rendered from the scene, the title and the start button, in a frame of the final size, so that nothing shifts. **The library and the game load only when the start button is pressed**, with a visible sign of loading and a short message with a retry if it fails.
- Without JavaScript, WebGL or with an error: the still picture and one line saying what the game shows. Reduced motion: playable, without shaking, sweeping cards or a turning model.
- The whole frame fits between the header and the bottom bar of a phone, in portrait and landscape. The booking buttons are never covered.
- **The page never gets stuck on a phone.** Before the start and after the end a finger on the game scrolls the page. While playing, the picture takes the finger; a visible button "พัก" gives scrolling back, and scrolling the game off screen pauses it.
- It stops drawing when paused, off screen, in a hidden tab, and when nothing moves. Free the graphics memory when the visitor leaves the game.
- Keyboard: every game can be finished with the arrow keys, space and Enter, with a visible focus. Results and hints are announced to screen readers. Sound is off until switched on.
- Text in the games at least 15px on every screen, targets at least 44px.

## 5. Code
- Shared code once: `kit.js` becomes the base for all three; `game3.js` still carries its own copy of the same functions, remove it. Split by what it does, classic scripts, works opened as a file. An article loads only its own game.
- The test hook `window.__g` does not ship.
- Rewrite the packed prototype lines into readable code with the repo's names and comments.

## 6. Look and measure
- Look: 390, 820, 1024, 1440, plus 844×390 (phone on its side). Every stage of every game, start and end, not only the first. At least three rounds, and write down what you changed.
- A bot plays each game to the end on the built page opened as a file: perfect play gives S; brushing hard, marking a wrong tooth, squeezing too much and choosing the wrong answer each cost exactly their star. Replay twice in a row without reloading. Pause, scroll away, come back, finish. Turn the phone in the middle of a stage.
- Page load of the three articles before and after: the first view must not be slower; nothing of the games is fetched before the button is pressed.
- Frames per second with a 4× slowed processor at 390; if it is under 30, make it lighter (pixel ratio, shadow size, fewer triangles) before removing anything visible.
- Affected layout groups once on the final code.
- Save as `for-claude/screenshots/p2-a4-*.png`, with each child in its three moods.
