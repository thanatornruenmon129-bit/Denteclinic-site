# Phase 2 job 5: the home page comes alive

`2026-12-28-phase2-rules.md` applies. Pao has approved the prototype `for-claude/scratch/phase2-home/home-motion-prototype.html` (sources: `home-motion-source.tgz` beside it: `proto.css`, `proto.js`, page builder, screenshot scripts). **Bring this look and movement into the site.** Scroll through the prototype slowly at 1440 and at 390 before writing code. The prototype patches the finished page with a script; in the site the markup belongs into the templates and the styles into the right files.

## 1. Hero and the wave
- The hero stays where it is while the next section washes up over it: three sheets of water, the front one in the colour of the next section. A small scroll already sweeps past the middle of the hero, then all of it is covered; the crest rises above the edge, swings and settles, and carries the promotions with it.
- At rest the water keeps flowing slowly: one wave in 30 s (20 % slower than the turning sun of the dentists page, 24 s).
- A hero taller than the screen (phones) scrolls normally until its lower edge is visible, only then the wave comes.
- The photo keeps its present size and height on the page. It becomes a model's photo later: no code that only fits this picture.
- At rest the wave touches no text and always covers the lower edge of the photo.

## 2. Social security card
Replaces the crayon frame and the grey line below the title: paper card with a yellow stub, tape, "ประกันสังคม", "ไม่ต้องสำรองจ่าย", five items ticked one after another, "แค่พกบัตรประชาชนมาด้วยนะคะ". The words come from the content files, the five items from `confirmed-facts.md`. The official logo stays upright, unchanged, on white with space around it: only the paper behind it is tilted. Remove the old frame files if nothing uses them.

## 3. Two buttons in the hero
- Booking: colour runs from left to right, peach, yellow, green; the calendar turns into the chat icon. White on the final green at least 4.5:1, so darker than LINE green. The icon is our own bubble until the official one is supplied.
- Services: the seven service icons pop up round the button like curious children and nod.
- Touch: they play on press and never delay the link. Focus shows the same as hover.

## 4. Promotions
Orange card, wavy edge between photo and panel, price on torn paper, slowly breathing blobs in peach and yellow. Works with one promotion, with several (carousel) and with none; long titles, end date, no photo. Text on orange at least 4.5:1.

## 5. "ที่เดนเต้มีอะไรบ้าง": the paper tears
- The section stays; a crack runs up from the lower edge, the paper tears in the middle, both halves curl away to the upper left and right and the next section lies underneath. Scrolling back closes it. As natural as possible: ragged edges with white fibres, uneven roll, soft shadow, grain.
- Entrance: the two slips with the hours unroll, the photo swings on its tape, "ไม่ต้องกล้า แค่มาก่อนก็พอ" is written.
- Taller than the screen: it is read to the end before it tears.
- **Links and keyboard:** focus on something inside brings the section back into view, whole. Links to `#why`, `#first-visit`, `#services` and the menu land in the right place, also when opened directly. What is rolled away cannot be focused or read out. Find in page works.
- The button "ดูรายชื่อทันตแพทย์" gets version A of `for-claude/scratch/phase2-button/dentists-button-prototype.html` (running stripes). Touch: it plays once when it comes into view, and on press.

## 6. Questions
The answer slides down and up, also when pressed quickly several times. Also on `/faq/` and wherever the same questions appear. `/faq/#id` still opens the right one.

## 7. The "ตัวอย่าง" badges
Pao wants a clean preview: **the badges are not drawn any more, on all pages**. The marks in the markup and every release check stay exactly as they are: an unconfirmed price, text or picture must still stop a release. `--status` keeps listing them. Add one way to show them again (for example `?badges`), off by default. Never set an approval.

## 8. For all of it
- Reduced motion or no JavaScript: a finished, still page with everything readable; no WebGL: no tearing, normal scrolling.
- A phone scrolls without jerks, forwards and backwards, and never gets stuck. Address bar appearing and disappearing must not make the sections jump.
- The first view does not get slower. No library for this page: the prototype needs none. Nothing is drawn off screen, in a hidden tab, or for the paper when nobody scrolls.
- The booking button in the header and the bar on phones are never covered. Not affected: print, 200 % text, the English home page (same movement).
- No new sun, no screentone.

## 9. Look and measure
390, 820, 1024, 1366×680, 1440, 1920, and 844×390. Wave and tear at every 10 % of their way, forwards and back. At least three rounds. Turn the phone in the middle of the tear. Frames per second with a 4× slowed processor at 390; under 40, make it lighter. Load of the home page before and after. Affected layout groups once on the final code. Save as `for-claude/screenshots/p2-a5-*.png`.

## 10. One small repair from job 4 (first, its own commit)
Toothpaste game on wide screens: while squeezing, the camera moves in, the child's head slides behind the meter at the top and the tube covers part of the face. Keep face, tube and meter apart during the whole squeeze, for all four children. The new labels of the games (buttons, messages, screen reader texts) are confirmed by Pao once he pastes the prompt of this job.
