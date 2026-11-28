# Task 7F - Cards that stand out + attached depth (short design)

Date: 2026-11-28. Status: for Pao's approval. Phase 0 (Phase 1 paused). Follows Task 7E and 7E-fix.

## Why
Pao: lower sections feel flat; each card should be easier to read and stand out from the background
(decoration and animation help, but cards come first). Today the four card sets use four recipes:
- First visit steps: white, very faint border, no shadow -> blends in.
- Reviews: cream-100 card on cream-50 section -> blends in.
- Articles: no card at all (image + title float).
- Promotions: white + `--shadow-card` -> best on the page.
Section gaps are also too big on wide screens (96px bottom + 96px top).

## Decision (Pao, 23:45): all five parts below.

## Goals
1. **One card recipe** (semantic tokens, in components.css only):
   white surface (`--color-surface`), 1px warm peach border, `--shadow-card` (2 layers, brown-tinted,
   exists in semantic.css), one radius, one inner padding. Applied to steps, reviews, articles.
   **Promotions = top level**: a stronger shadow token `--shadow-raised` (max 2 layers, brown-tinted)
   because these are the cards people act on.
2. **Make blending cards stand out**: reviews become white cards; steps get the recipe; articles get a
   card wrapping image + title (CSS only if the current markup allows; otherwise the smallest HTML wrap,
   same text and links).
3. **Attached depth (MASTER v1.3 rule: every shape attached to one element, no straight visible edge)**:
   - a faint panel/band behind a card row where the section background is too close to white
     (at least reviews; builder decides others), so white cards sit on something slightly darker;
   - a faint halo behind service circles, alternating (like the mockup), fill apricot-300 or
     peach-200 lightened.
4. **Section gaps**: at >= 1024px reduce the visual gap between sections to about 72px per side
   (from 96px). Phones and 768-1023 unchanged.
5. **Decoration, max 3 spots below the hero**, existing assets only (hearts, sparkles), never on text,
   never near the orange CTA or LINE button. Suggested: promotions header, reviews header, articles or
   contact header. MASTER §5.2.2 amended to allow these (v1.4).

## Non-goals
No animation or hover motion (Phase 2). No change to hero, logo, header, orange CTA, LINE button,
copy, photos. No mascot, no handwriting line (waiting for client file/font). No new hex.

## Anti-goals
- Cards must not become heavy: no dark or grey shadows, no more than 2 shadow layers, chroma of any
  new fill <= CTA (59.4).
- Text contrast must not drop anywhere (rendered-pixel checks stay at all 8 widths).
- No new peach-100 band directly next to the apricot Why band.
- Not every card set gets decoration.

## Approaches considered
A decoration-first (adds clutter, cards still blend); B animation-first (invisible in static
screenshots for the client, rule says Phase 2); **C card recipe + attached depth (picked)**.

## Constraints
MASTER (wins on design), confirmed-facts (wins on facts), WCAG 2.2 AA, 44px targets,
hex only in primitives.css, all existing checks pass, no limit loosened, layout must not shift
except where gaps are reduced on purpose (report the measured change).

## Left to the builder
Exact border tint, radius and padding values (from existing tokens), `--shadow-raised` values,
which extra rows get a panel, halo size/opacity (target DeltaE76 6-12 vs section background, like 7E),
exact decoration spots. Each call logged in progress.md.

## Client note
Add to the inventory questions: cards on white with soft shadows, article cards, tighter section
gaps (small changes from the mockup, chosen to make the page easier to read).

## Order (one task each, separate commits)
1 card recipe + tokens + MASTER v1.4 -> 2 reviews + steps -> 3 articles -> 4 promotions top level +
panels + service halos -> 5 section gaps + decoration + screenshots + docs.
