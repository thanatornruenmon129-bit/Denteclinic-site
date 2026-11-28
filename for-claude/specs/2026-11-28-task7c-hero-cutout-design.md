# Task 7C: Hero cut-out + paper-cut accents (short design)

Date: 2026-11-28 · Phase 0 (client preview, not published before the end of Phase 2)

## Intent
Make the hero match the client mockup closely enough that the client answers "ผ่าน" (approved).
The girl and the accents are throwaway AI placeholders; real photography replaces them later.

## Goals
- Frameless cut-out girl in front of a large soft peach blob, as in the mockup.
- Paper-cut, coloured-pencil accents (hearts + sparkle) instead of the coded SVG outlines.
- Separate accent positions for phone and desktop, kept in one CSS block so later nudges are one-value edits.
- Easy swap to a real photo later (same file names, same 4:3 box, a written checklist).

## Non-goals
- No new copy, no new fonts, no changes to other sections (except the Why sparkle swap), no Phase 1 work.

## Anti-goals (failure even if it "works")
- The straight bottom edge through her arms is visible at any width.
- An accent touches her face/hair/hands, the H1, lead, CTAs, chips or the accent phrase, or is cut by the viewport.
- Layout shift (CLS must stay 0.00) or a light fringe around her hair.

## Constraints (MASTER wins)
- §5.2.2: max 3 decorative accents per section.
- §4.2.1: max ONE accent phrase per viewport → the hero keeps only "Your Smile, Our Care".
  The mockup's second phrase "รอยยิ้มเล็กๆ ของคุณ คือความสุขของเรา" is NOT added (no new accent font either).
- Accents never on faces or text (§2.2.3); token colours only; hex only in primitives.css.
- The "ตัวอย่าง" badge and data-ph="image" stay (AI placeholder). Hero image budget ≤ 150 KB per file.

## Approaches (Pao picked A)
- **A. Girl rises from the hero's bottom edge (picked).** Image bleeds to the hero bottom; the existing wave hides the cut edge; big blob behind. Closest to the mockup; needs spacing work at every width.
- B. Fade the bottom edge into peach. Easy, but looks washed and AI-ish; unlikely to pass.
- C. Regenerate a full-bust girl. No cut edge, but a new child, new edge cleanup, pose no longer matches.

## Decided
- Sources (gitignored, for-claude/incoming-images/): hero-cutout.png (1448×1086 RGBA), hearts-sheet.png (8 hearts), sparkles-sheet.png (6 single + 2 clusters).
- Hero accents: ≥ 768px → 2 paper hearts + 1 paper sparkle. < 768px → the 2 hearts only, smaller (28–36px), in the empty upper corners of the photo box; sparkle hidden.
- Why section: its coded sparkle becomes the paper sparkle (still exactly 1 sparkle, 0 hearts).
- Keep-out zone for accents: x 30–80 %, y 5–75 % of the hero image box.
- All accent positions/sizes live in one labelled CSS block, per breakpoint (< 768, 768–1023, ≥ 1024), as % of the photo box.
- Same image file names (hero-480/768/1024/1440.webp, now with alpha) so markup and the later real-photo swap stay simple.

## Left to the builder
- Exact blob shape/size, exact accent coordinates (within the rules), which hearts/sparkle to ship from the sheets, the edge-fringe fix method, WebP quality per width.

## Deliverables
- Plan in for-claude/plans/, tests first, screenshots task7c-{360,768,1440,1920}.png with a mockup comparison,
  progress.md + inventory updates (accents and girl are [PH]; the real hero needs a child with the parent's written consent, PDPA),
  for-claude/hero-swap-checklist.md, and the pending .gitignore change committed.
