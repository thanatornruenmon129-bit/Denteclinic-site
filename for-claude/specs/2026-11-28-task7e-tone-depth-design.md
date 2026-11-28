# Task 7E - Colour and faint blobs (short design, rev 3)

Blob part superseded by Task 7E-fix (2026-11-28); the apricot colour part stands.

Status: DRAFT rev 3, waiting for Pao's approval. Nothing is built until approved.
Date: 2026-11-28. Phase 0, CSS + SVG masks only. Phase 1 stays paused.
Rev 3 (Pao 22:27): 7E is ONLY colour + faint blobs. Depth items (rounded panels, raised tiles/cards, --shadow-raised, glow behind service circles, wave dividers) move to a later task (7F, to brainstorm after 7E). Handwriting line and mascot also later.
Rev 2 changes: second colour W1 Coral -> W2 Apricot; faint background blobs in the lower information sections, placed like the client mockup.

## Why
Pao: homepage looks flat and plain, colour tone lacks fun. Whole page is one hue family and the lower sections are plain rectangles with near-identical cream bands.
Pao now wants the lower sections to follow the client mockup's background treatment closely, because the mockup handles backgrounds well.

## What the mockup does in the lower sections (seen with contrast boosted)
- Services: cream; each service circle has a soft warm glow behind it.
- Why: full-width warm apricot band; photo in a big rounded panel on the left; one large soft blob on the right holding the handwritten line + mascot; benefit tiles are white with soft shadow.
- Promotions: cream; white cards with soft shadow.
- Reviews: cards sit on a pale warm tint.
- Articles + Contact: cream; map in a rounded card.
- Blobs are few and large, at section edges, never behind text lines.

## Goals
1. Second supporting colour W2 Apricot, L2 saturation, in the 30% layer. Orange CTA (B, #B04E1C) stays the single strongest accent.
2. Faint background blobs in the lower sections, placed like the mockup (edges/corners, large, soft), max 1-2 per section, never under text.
3. (moved to 7F) Depth: rounded panels, raised tiles/cards, glow behind service circles. In 7E only the Why band colour changes.
4. Hero and its curved bottom edge unchanged.

## Non-goals / anti-goals
- No motion (Phase 2), no paper grain, no handwriting font (mockup's handwritten line stays a later item), no mascot artwork, no new photos.
- Hero, logo, header, CTA colour unchanged.
- Anti-goals: CTA stops being the most eye-catching element; any text under 4.5:1; a blob sitting under text; page looks busier than the mockup.

## Approaches considered (picked)
Colour: aqua, sky, lilac, pink, pink+aqua, coral (W1), apricot (W2), tangerine (W3). Pao first picked W1, then changed to **W2 Apricot** (no pink). L2 saturation (Pao). Tangerine rejected: small bits out-shine the CTA.
Blobs: (a) none, (b) mockup-style edge blobs, (c) many scattered blobs. Pao picked **(b) follow the mockup**.
Depth: Organic set (panels, tiles, blobs, waves) - my call earlier. Rev 2 change, my call: wave dividers in the lower sections dropped, because the mockup has none there; blobs + bands carry the depth. Pao may ask to add them back.
Scope: one task 7E for colour + blobs + depth (my call; same CSS files).

## Colour values (proposal, builder verifies contrast)
Add to primitives.css (hex only there):
- --apricot-100: #FFE0BF  band (vs cream-50 dE 20.2; vs peach-100 only dE 9.4)
- --apricot-300: #FFBD85  blobs, glows behind service circles (no text on it)
- --apricot-400: #FFA866  small decorative bits: chips, dots, hearts, sparkles (chroma 53 < CTA 59). Decorative only (about 2:1 on white).
Semantic: --color-surface-apricot, --color-decor-apricot, --color-chip-apricot.
Rules: bigger area = paler. Text stays brown. apricot-100 band never directly next to a peach-100 band (too close); neighbours are cream-50/white. Blobs use apricot-300 or peach-200 at reduced strength so they read "faint" (target: blob vs its band dE 6-12).

## Per section (builder fits exact positions per breakpoint)
- Services: cream-50; glow behind circles (peach-200 / apricot-300 alternating); 1 faint blob, top-left edge.
- Why: apricot-100 band; photo in rounded panel; 1 large blob right side behind the empty area (where the mockup's handwriting sits), cream-white tint; white tiles with --shadow-raised; apricot-400 chips.
- Promotions: cream-50; white cards --shadow-raised; 1 faint blob bottom-right edge.
- Reviews: pale warm panel under cards (peach-50); 1 faint blob left edge.
- Articles + Contact: cream-50; map card rounded; 1 faint blob behind map corner.
- Mobile (<768): max 1 blob per section, pushed to the edge, smaller; none behind text.

## Constraints
- MASTER applies: tokens only, WCAG 2.2 AA, 44px targets, CLS cap as set in 7C, no motion.
- Blobs = SVG outline used as CSS mask, same system as 7C-2 (reuse the shapes, new positions block "Blob positions (Task 7E)").
- --shadow-raised: max 2 layers. Max 3 depth layers per viewport.
- MASTER amendments (Claude Code writes, Pao approves wording): 3.2.2 add apricot tokens; 3.2.5 30% = peach tints + apricot tints + brown text; small apricot bits decorative, chroma <= CTA; 5.2.2 background blobs allowed in any section if never under text, max 2 per section (1 on mobile).
- Tests: extend check.mjs - text contrast sampled over bands and blobs; "no blob under text" box check; CTA remains highest chroma colour on screen.
- Screenshots 360/768/1440/1920: for-claude/screenshots/task7e-*.png, plus one side-by-side with the mockup at 1440.

## Left to the builder
Exact blob shapes/sizes/positions per breakpoint, shadow values, MASTER wording, test thresholds within the rules above.

## Client note
Add to inventory: apricot is a supporting colour matching the mockup's Why band; hero/logo/CTA unchanged. Token swap reverts it in one place.

## Rev 3 scope summary (this is what 7E builds)
- New apricot tokens (100/300/400) + semantic tokens; MASTER 3.2.2 / 3.2.5 / 5.2.2 amendments.
- Why band -> apricot-100. Apricot-400 used for existing small decorative bits only (chips/dots/hearts that already exist); no new components.
- Faint blobs per the section table (positions only; shapes reused from 7C-2), mobile max 1 per section.
- Existing cards, shadows, borders, layout: unchanged.
- Tests + screenshots as listed above (drop the "depth layers" check).
