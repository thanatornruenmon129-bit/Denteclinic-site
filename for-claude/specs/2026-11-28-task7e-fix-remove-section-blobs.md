# Task 7E-fix - Remove the section blobs (short design)

Date: 2026-11-28. Status: for Pao's approval. Replaces the "faint blobs" part of
`2026-11-28-task7e-tone-depth-design.md` rev 3. The apricot colour part of 7E stays.

## Why
Pao looked at the 7E result and said: (1) the blob behind the Contact map is a rectangle,
(2) the blobs look placed at random, with no rule.
- Cause of (1) and the Services ledge: the 7C-2 "corner" shape has straight top and right
  edges. It was made to sit in a section corner. Behind the map or under the hero curve the
  straight edges show, so it reads as a rectangle or a ledge.
- Cause of (2): in the client mockup, lower-section background shapes are not free blobs.
  They belong to content: a soft halo behind some service circles, a peach panel behind the
  Why row and the quote box, faint bands behind the promotion and review card rows.
  7E put blobs at section corners and edges, attached to nothing. That was a wrong reading.

## Decision (Pao, 23:12)
Option C: no free blobs below the hero. Depth in the lower sections comes from content-attached
shapes in Task 7F (halos behind service circles, panels behind card rows).

## Goals
- Remove the five section blobs: `.services`, `.why`, `.promotions`, `.reviews`,
  `.contact-map` `::before` rules and the "Blob positions (Task 7E)" block in `components.css`.
- Keep: apricot tokens, the apricot Why band, apricot small bits, the hero blobs and the hero
  curve (all unchanged).
- Amend MASTER §5.2.2 (v1.2 -> v1.3): a blob outside the hero is allowed only when it is
  attached to one named element (halo or panel), has no straight visible edge, and never
  touches the hero curve or a section boundary. Free blobs at section corners/edges are not
  allowed. The hero exception stays.
- Update layout-check: drop the lower-section blob tests (blob-text-clear, count per section,
  faintness DeltaE); add a check that no lower section has a decorative `::before` shape.
- Update progress.md and the placeholder inventory; refresh screenshots at 360/768/1440/1920.

## Non-goals
- No new shapes, halos, panels, shadows or gaps. Those are Task 7F.
- No change to the hero, colours, copy or HTML structure.

## Anti-goals
- The page must not shift: if `position: relative; isolation: isolate` on those sections was
  added only for the blobs, remove it only after checking nothing else depends on it (the
  Why 7A photo blob and sparkle-b may). Builder decides, logs the call.

## Approaches considered
A patch the shapes (still floating, rule missing); B attach blobs to elements now
(overlaps 7F, bigger change); **C remove now, rebuild properly in 7F (picked by Pao)**.

## Left to the builder
How to restructure the layout-check tests; exact MASTER wording within the rule above.

## Note for 7F
The rule "every background shape is attached to one element" goes into the 7F spec.
Until 7F is done the lower sections are flatter than after 7E. Nothing is published, so this is safe.
