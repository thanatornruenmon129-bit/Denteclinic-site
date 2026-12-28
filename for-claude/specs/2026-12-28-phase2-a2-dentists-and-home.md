# Phase 2 job 2: the dentists page, and three spots on the home page

`2026-12-28-phase2-rules.md` applies. Pao approved the prototype's waves and timing, and asked for the colours and layout it has now.

## A. Dentists page
The approved look is a working page: `for-claude/scratch/phase2-dentists/dentists-prototype.html` (gitignored: it holds names and portraits). Open it, use it, read its code. Bring it into `/dentists/` as it looks and moves there. Improve the craft where you can; do not redesign it.

Keep:
- **Depth, back to front:** pink water with real moving waves and light patches; a peach sun with orange screentone and white rays behind the head; the dentist, cut by the lower edge of the stage; the torn edge; the information. At rest there is no water in front of the dentist, and the logo on the coat stays visible
- portrait cut out like paper: white edge, then an **orange** edge (`#EC6A1C`) set off to one side, trembling slightly
- **the name is the headline:** the title ("ทพญ.") on a small yellow tag, the first name very large on dark orange torn paper, the family name on dark brown paper, about two thirds of that size, overlapping it and clearly shifted to the right, both tilted. A long family name shifts less, so that it never leaves the screen. Then white torn strips, each a little further right, each with a small line icon
- pink screentone over the information side, growing stronger to the bottom right; in that corner the same dots turn **orange** on a soft peach. One continuous screentone: no edge or line between the colours. A few four-pointed stars that twinkle
- **orange** up and down buttons on the tear; the row of small portraits under the information, tilted like photos on a table, the chosen one larger with an orange frame. Both stay in the same place for every dentist
- change of dentist: the strips shrink to the left while a large wave sweeps over the portrait **from the upper right to the lower left**, its front a slanting line of long, round swells, never pointed: pale pink, pink, a thick white line of foam, deep pink, with round drops ahead of it. The portrait changes while it is covered; the wave runs on the same way and uncovers the next dentist, and the new strips spring out one after another. Under a second in all, and it can be interrupted. Swipe sideways, buttons, small portraits, arrow keys. The mouse wheel only scrolls the page
- phone: portrait on top, buttons beside it, then the information, then the small portraits. An upright tablet should use the phone layout (the prototype does not do this yet)

Do:
- Names, qualifications and licence numbers from `content-private/dentists.json`, never typed into a tracked file. The prototype splits a qualification over two strips; put that split in the private data and keep every word.
- The cut-outs are in the same scratch folder (`dentist-1..7.webp`). Copy them to `content-private/dentists/` under a new name, and make the outlines by a script from the picture's own transparency, or store them beside the pictures. Neither pictures nor outlines enter git.
- The page keeps the site's own header, menu and footer. The stage fits the window under the header.
- Without JavaScript: all dentists as a plain list, like today. A release shows only dentists who agreed; it must look right with one, two or seven, and one needs no buttons.
- The other portraits load after the first one.
- Extend `check-private.mjs` so a cut-out or an outline can never be committed.

## B. Service icons (home and `/services/`)
Same line style as today, but drawn with more care and detail, so that each treatment is recognised without its name: for example a tooth with its groove and a small highlight, brackets on real teeth with a wire, an implant with its crown and thread. All 11, one family: same grid, line weight, corner style and amount of detail. Two line weights and one soft fill are fine.
- Look for a good SVG drawing skill first (`svg-creation` by dvy1987 is one candidate). Read all its files before installing; if anything in it is not about drawing, leave it and work without.
- Draw at large size, then look at all 11 side by side at 48, 96 and 300px. Three rounds at least.
- "ฟันยาง" is still being checked with the clinic: draw the soft denture.
- Movement: on hover or keyboard focus the circle pops up with a small spring and the icon sways left and right, each in a way that suits it. On touch screens each does it once when it scrolls into view, one after another.

## C. Promotion picture
`promo-whitening-*.webp` for the whitening promotion, on the home card and on `/promotions/`, with the ตัวอย่าง badge as the rules for AI pictures say. On `/promotions/` it should fill the empty space, not sit there as a stamp.

## D. "มาครั้งแรก ทำอะไรบ้าง" (home, and the four steps on `/about/`)
Too pale today. Give each step its own colour from the site's palette and a small drawing in the same hand as the new icons. The dotted path draws itself as the visitor scrolls. Texts stay word for word.

## Look at it
Dentists page at 390, 820, 1440 and 1920 (only in `for-claude/scratch/`); icons side by side; home and promotions at 390 and 1440.
