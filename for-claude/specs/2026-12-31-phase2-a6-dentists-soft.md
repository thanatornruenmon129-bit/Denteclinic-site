# Phase 2 job 6: the dentists page in the soft look

`2026-12-28-phase2-rules.md` applies. Pao has approved the prototype `for-claude/scratch/phase2-dentists/dentists-page-soft-prototype.html` (31 Dec 2026). Its styles and script stand beside it as plain files: `dentists-soft-code/soft.css`, `dentists-soft-code/soft.js` (no names in them). **Bring this look and movement into the site.** Open it at 1440, 1366×650 and 390 and go through all seven dentists before writing code. The prototype patches a finished page and has its colours as hex; in the site they follow the project rules.

It replaces the ink look of P2-A2: no torn paper, no sun, no name on slanted strips, no quick cuts on this page.

## 0. First: work that is already in the tree (its own commits)
Pao asked for these on 31 Dec; they were made outside Claude Code and are not committed. Read them, correct what does not meet the project rules, keep the look, run the affected layout groups and change check rules that describe the old look.
1. `line_verified` is true: Pao pressed the booking button on a real phone. Tests, `check-html.mjs` and `confirmed-facts.md` follow it.
2. Home: the button "ดูรายชื่อทันตแพทย์" is a parallelogram; its stripes have the same lean. The focus outline must stand clear of the leaning corners.
3. `/promotions/`: each promotion is a band of colour over the whole width with moving water along the photo and the band (`promotions.css`, new). Look at one, two and three promotions, one without a photo, long terms, no price, and the empty state.
4. `/faq/`: one coloured panel per category with its drawing, the category buttons in the same colours (`faq.css`, new; two new drawings `faq-extraction.svg`, `faq-emergency.svg`). Every question is a card of its own, also on the home and the service pages.

## 1. Pictures (private)
New files lie in `content-private/dentists/`: `<photo>-soft.webp` (730×900, transparent, all the same height) and `<photo>-soft-face.webp` (192×192, face to neck).
- **Dentist no. 2 is shown as a drawing only. No photo of this dentist may reach `dist/`**, in any size, in the list without JavaScript, in print, or in a share picture. For the other six the files are photos.
- So the page uses the new pair everywhere, the plain list included. The old files (`-320`, `-640`, `-cutout`, `-face`, `-outline`) are no longer copied to `dist/`. Leave them where they are.
- A missing file of the pair still stops the build and is named; a dentist with no picture set still gets the drawn silhouette.
- Extend `.gitignore` and `check-private.mjs` to the new names. Add a test that a build holds no old picture file.
- The drawing may be exchanged later under the same name: no code that only fits this drawing.

## 2. The page
- Left the person, half length, in front of two soft shapes; right the heading "ทันตแพทย์ของเรา" (large, the h1), the seven round portraits, the title in a small pill, first name and family name, up to three facts, the arrows. At the foot slow water in the colour of the page.
- Each dentist has a colour of their own (ground and shape). Petals drift past, a few, small, never over a word so that it is hard to read.
- Changing: the old person fades and moves a little aside, the new one comes in softly, ground and shapes change colour, the words rise one after another. Under a second. Quick presses never leave two people or an empty place.
- Heading, portraits, name and arrows keep their place whether a dentist has two or three facts.
- Portraits, arrows, swipe on the person, keyboard. The change is announced once. The chosen portrait has a ring, so it does not rest on colour alone.
- Phones: heading, portraits, person, arrows beside the title, name, facts. Low windows (1366×650): both names on one line, everything in the first screen.
- Then the LINE button and the phone, as now.
- All words exactly as in the data. Names are never cut or broken inside a word; the longest name must fit at 320px.

## 3. For all of it
- Reduced motion: still page, the change is immediate. No JavaScript, print, forced colours: the plain list, with the new pictures.
- No library, no WebGL. Water, petals and shapes rest when they are off the screen or the tab is hidden. The first view is not slower than now; the first picture is preloaded, the others follow after it.
- Text at least 4.5:1 on every ground; targets at least 44px. In the prototype the portraits are 38 to 43px on narrow phones: give them a 44px press area without overlaps.
- Remove what only the old stage used (script, styles, tokens, `stage-sun.html`, `dentist-outlines.py`), after checking that no other page needs it.
- **Privacy as always:** no name, licence number, picture or qualification of a dentist in a tracked file, commit message, report or tracked screenshot. Screenshots of this page only in `for-claude/scratch/`.

## 4. Look and measure
320, 390, 820, 1024, 1366×650, 1440, 1920, 844×390, 200 % text. All seven dentists. The middle of a change. At least two rounds. Pictures a second at 390 with a 4× slowed processor; under 40, make it lighter. Affected layout groups once on the final code.
