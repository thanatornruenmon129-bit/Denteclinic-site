# Task 7H + 7I - Section order, backgrounds, menu links, Why photo with a soft water edge (short design)

Date: 2026-11-29. Status: for Pao's approval. Phase 0 (Phase 1 paused). Follows 7G (blob-girl closed, commit ce7eb89).

## Why
Pao wants (a) a new section order that puts promotions first after the hero, (b) the Why clinic photo
to look soft, natural and fun like a water edge (reference: a water-surface illustration; Pao drew the
edge as a pink line on our sketch), with some life now and fluid motion later (Phase 2).
Also: the 6 header menu links are `href="#"` (dead); the hero button "ดูบริการของเรา" already works.

## Decisions (Pao, 2026-11-29)
- Order: Hero -> Promotions -> Why Dente -> First visit -> Services -> Reviews -> Articles + Contact.
- Backgrounds alternate (Pao OK'd): promotions cream-50, why apricot (unchanged), first-visit cream-50,
  services cream-100 (the "warm" one promotions uses now), reviews cream-50, articles+contact cream-100.
  No new colour; the apricot band never touches a peach-100 band.
- Menu order follows the page: Home, Promotions, About us (-> Why), Services, Reviews, Articles, Contact;
  every link gets a real `#id` target; hero button stays `#services`.
- Why photo: full-bleed to the left edge of the viewport, full height of the section, edge = soft water
  line. Style C: photo edge + an apricot paper layer peeking behind it on a slightly different rhythm +
  3-5 small droplets. Soft, round: NO sharp points anywhere (every tip rounded).
- Edge shape: follows Pao's pink line (diagonal from upper-left to lower-right, large soft bulges, one
  rolled bulge near the bottom), traced in the sketch shown to Pao on 2026-11-29 (viewBox 680x360 coords:
  front edge starts ~x194 at top, bulges to ~x344 mid-height, ~x402 at bottom). Pao may supply a finer drawing
  later: the edge must live in ONE replaceable SVG mask file.
- Motion: none now. The edge, back layer and droplets must be separate elements so Phase 2 can move
  them at different speeds.

## Goals
1. Reorder `<section>`s in `index.html` (markup move only; ids, copy, links unchanged) and the section
   backgrounds as above.
2. Header nav: new order, real hash links (`#promotions`, `#why`, `#services`, `#reviews`, `#articles`,
   `#contact`; add `id="why"`), `aria-current` untouched, mobile menu still works, scroll offset under the
   sticky header and action bar correct (`scroll-margin-top`), focus lands sensibly.
3. Why photo with soft water edge (7I), desktop >= 1024: photo bleeds to the viewport's left edge, mask edge
   per the decision above, apricot back layer, droplets. Text column and tiles keep >= 24px from every edge.
4. Phones (< 768) and tablet (768-1023): photo on top; the wave runs along the photo's BOTTOM edge
   (rotated version of the same character: soft, uneven, no sharp tips); photo still full-bleed left/right.
5. Tests: order of sections, ids exist for every menu link, no dead `href="#"` in the main nav,
   scroll targets visible under the header, section background alternation (no two adjacent identical
   except as listed), apricot-not-next-to-peach-100, text >= 24px clear of the wave and droplets at the 8
   widths, droplets inside viewport and section, shapes hidden in forced colours/print (photo stays),
   text contrast unchanged, no horizontal scroll at 320, box-diff report for the moved sections.

## Non-goals
No animation or hover motion (Phase 2). No change to hero, logo, header look, orange CTA, LINE button, copy,
other photos. No new colour. No halo/blob reintroduced. Menu pages that do not exist yet (service pages etc.)
stay `data-ph="page-todo"` as they are.

## Anti-goals
- The wave must not cut the counter, the sign, or the clinic's name area of the photo: the deepest bulge sits
  over the least important part of the picture (builder checks the real photo `why-interior-*.webp`;
  Pao will supply a final photo later, so the mask should leave a safe zone, not be tuned to one crop).
- No sharp tips, no straight visible edge, no repeating-looking pattern (no two bulges the same size in a row).
- Moving sections must not break the existing carousel/focus behaviour, skip link or the in-page `#services` jump.

## Approaches considered
Edge: A uneven soft bulges (close to the pink line, chosen basis); B one big curve + ripples; C = A + paper
layer behind + droplets (picked by Pao). Mask technology: CSS `mask-image` with an SVG file (same as the hero
blobs; replaceable asset) vs inline clip-path (harder to swap). Picked: SVG mask file. Phones: reuse the same
SVG path rotated vs a separate path. Builder decides, logs the call.

## Constraints
MASTER v1.4 (wins on design) + confirmed-facts (wins on facts); MASTER §5.2.2 shape rule: attached to one
element, no straight visible edge, never under text. WCAG 2.2 AA, 44px targets. Hex only in primitives.css.
Photo remains `data-real="photo"` with its existing alt and sources; no change to the third-party-brand
sign-off note. All existing checks stay green; no limit loosened.

## Left to the builder
Exact path coordinates for each breakpoint (from the traced sketch; round every tip), droplet count (3-5),
sizes and spots, back-layer offset/rhythm, mask file name and location (suggest `assets/img/shape-why-edge.svg`),
scroll-margin values, how to express "full-bleed" in the layout (negative margin vs grid column), which
background token for each alternate band. Log each call in progress.md.

## Order of work (one commit each)
1 section order + backgrounds + tests -> 2 menu links + ids + scroll offset + tests -> 3 Why photo wave
(desktop) + tests -> 4 phone/tablet wave + tests -> 5 screenshots 360/768/1440/1920 + progress.md +
inventory (client question: new order, soft edge, small changes from the mockup) + MASTER v1.5 note (order,
shape rule example).

## Client note
Order and the soft edge differ from the client mockup (services moved down, promotions up, photo edge).
Reason to give: promotions first helps people see prices and book; the soft edge matches the clinic's friendly
tone. Add to the client questions list.
