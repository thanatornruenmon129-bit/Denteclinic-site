# Task 7H + 7I - Section order, backgrounds, menu links, Why photo with soft water edge - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (Claude Code runs it itself, no subagents). Steps use `- [ ]`.

**Goal:** Reorder the homepage sections, alternate their backgrounds, give the header menu real in-page links, and give the Why clinic photo a full-bleed soft water edge (apricot layer behind, droplets), desktop and phone/tablet.
**Architecture:** Markup move in `index.html`; background rules in `components.css`; nav links + `id="why"`; one replaceable mask SVG file for the edge, used through CSS `mask-image` (same technique as the 7C-2 hero blobs); separate elements for edge, back layer, droplets (Phase 2 will move them at different speeds); layout-check 7H/7I block.
**Tech Stack:** static HTML, layered CSS, Node checks (`check.mjs`), Playwright layout-check.
**Spec:** `for-claude/specs/2026-11-29-task7h-7i-reorder-wave-design.md` (approved by Pao 2026-11-29 14:03).

## Global Constraints
- Order: Hero, Promotions, Why, First visit, Services, Reviews, Articles + Contact (footer unchanged, last).
- Backgrounds: promotions cream-50 (`--color-bg`), why apricot (`--color-surface-apricot`, unchanged), first-visit cream-50, services cream-100 (`--color-surface-warm`), reviews cream-50, info (articles + contact) cream-100. Footer stays as is; if cream-100 info next to the footer's peach-50 reads as a blur, builder picks the nearest existing token and logs it. No new colour, no new hex. Apricot never directly next to a peach-100 band.
- Menu order: Home, Promotions, About us (-> `#why`), Services, Reviews, Articles, Contact. Hero button stays `#services`.
- Why wave: NO sharp points, every tip rounded; no straight visible edge; no two equal bulges in a row; never under text; text and tiles >= 24px from the wave and droplets at every width; droplets 3-5; hidden in forced colours and print (photo stays); no motion.
- Edge geometry (desktop, sketch coords viewBox 680x360 shown to Pao): front edge from ~x194 at the top, large soft bulges, ~x344 mid-height, ~x402 at the bottom, one rolled bulge near the bottom; apricot back layer on a slightly different rhythm, peeking 14-24px. Phones and tablet: same character along the photo's BOTTOM edge, depth 12-16% of the photo height, photo full width.
- Edge lives in ONE replaceable SVG file (suggest `assets/img/shape-why-edge.svg`, plus a phone variant if needed) so Pao can swap in her own drawing.
- Photo keeps `data-real="photo"`, its alt, srcset and the third-party-brand note. Counter, sign and the clinic name area of the photo must not be cut: leave a safe zone, do not tune to one crop (Pao may swap the photo later).
- Hex only in `primitives.css`. Keep line endings per file; stage only real changes (`git diff --ignore-space-at-eol --stat`). Never loosen a check limit. Do not push. Do not start Phase 1 or any animation.

## Review Focus
1. Nothing else changes when sections move: ids, copy, links, carousels, skip link and the `#services` jump all behave as before (before/after DOM text + link dump must match apart from order and the new ids/hrefs).
2. Menu links land with the section heading visible under the sticky header (and the phone action bar), mobile menu still opens/closes and closes after a link tap; keyboard focus order is the page order.
3. Wave vs content: no text, tile, badge, quote or focus ring within 24px of the wave or a droplet at 320, 360, 768, 900, 1024, 1100, 1280, 1440, 1920; no horizontal scroll at 320 even with full-bleed.
4. Contrast of all Why text unchanged (apricot band stays), and the photo's ตัวอย่าง/placeholder badge stays readable.
5. Forced colours/print: no shape pseudo-elements or droplets painted; photo still visible with a normal edge.

---

### Task 1: Section order + backgrounds
**Files:** `index.html` (move the six `<section>`/blocks only), `assets/css/components.css` (section background rules), `for-claude/scripts/layout-check.playwright.js` (7H block).
- [ ] Before-dump (throwaway script in /tmp): per section its id/class, text content hash, all `href`s; save as `/tmp/7h-before.json`.
- [ ] Write failing tests at 8 widths: order of `main > .section` ids equals the Global Constraints order; each section's computed background equals the table; no two adjacent sections share a background except where the spec allows (articles+contact is one block); apricot not next to peach-100. Run: FAIL.
- [ ] Move the markup; set backgrounds (promotions now cream-50, services cream-100, info cream-100; update the old "neighbours" comment on `.why`).
- [ ] Tests PASS; text contrast per section PASS at 8 widths; after-dump equals before-dump apart from order. Commit `7H-1: new section order + alternating backgrounds`.

### Task 2: Menu links, ids, scroll offset
**Files:** `index.html` (nav `href`s, `id="why"` on the Why section; `id="first-visit"` too if missing), `assets/css/base.css` or `layout.css` (scroll offset only if needed), `assets/js/` (only if the mobile menu needs to close on link tap), layout-check.
- [ ] Failing tests: nav items in the specified order; every nav `href` is `#id` of an existing element (no `#` alone, except Home = `index.html`); after navigating to each hash at 360 (mobile emulation) and 1440, the target heading's top is >= header height and visible, and not covered by the action bar; mobile menu closes after a tap; focus moves to the section (or its heading) sensibly.
- [ ] Implement links, ids, `scroll-margin-block-start` where `scroll-padding` is not enough. Do not change the hero `#services` button.
- [ ] Tests PASS; commit `7H-2: header menu in-page links`.

### Task 3: Why photo wave, desktop (>= 1024)
**Files:** `assets/img/shape-why-edge.svg` (new), `index.html` (decor elements for back layer/droplets: empty `<span aria-hidden="true">` hooks or pseudo-elements; builder decides, logs why), `components.css` (new block "Why photo edge (Task 7I)", the only place these shapes are positioned/sized/coloured), layout-check 7I block.
- [ ] Failing tests at 1024, 1100, 1280, 1440, 1920: photo box touches the viewport's left edge and spans the section's full height; photo mask present (`mask-image` not none); edge shape has no straight visible segment longer than 25% of the section height; back layer colour is an existing token and shows 14-24px of itself beyond the photo edge on average; 3-5 droplets, each inside the viewport and the section, none within 24px of text/tiles/quote/badge; sample-badge still inside the visible photo; text column and tiles >= 24px from the wave; no horizontal scroll.
- [ ] Implement edge SVG (round every tip; asymmetric bulges per the Global Constraints), mask the photo, add back layer and droplets as separate elements with `pointer-events: none`, `aria-hidden`, hidden in forced colours/print (photo gets a normal 24px radius there).
- [ ] Run all; commit `7I-1: Why photo soft water edge (desktop)`.

### Task 4: Wave on phones and tablet (< 1024)
**Files:** `components.css` (same block, breakpoints), edge SVG variant, layout-check.
- [ ] Failing tests at 320, 360, 768, 900: photo spans the full viewport width, wave along the BOTTOM edge with depth 12-16% of photo height, back layer visible below it, 2-4 droplets between wave and heading, title and tiles >= 24px below the lowest wave/droplet point, no horizontal scroll, no cut of the safe zone (counter/sign area stays inside the opaque part: check the mask leaves >= 70% of the photo's central 60% opaque).
- [ ] Implement the phone/tablet mask (same character, rotated), keep one SVG file or add a second; log the choice.
- [ ] Run all; commit `7I-2: Why photo soft wave (phones and tablet)`.

### Task 5: Screenshots + docs
**Files:** `for-claude/screenshots/task7h-{360,768,1440,1920}.png`, `task7h-why-1440.png`, `task7h-why-360.png`; `for-claude/progress.md`; `for-claude/phase0-placeholder-inventory.md`; `for-claude/reference/DENTE_CLINIC_MASTER_REFERENCE.md` (v1.5).
- [ ] Full run: check.mjs 3/3; layout check all PASS, 3 runs (blob-capture-stable included). Record totals.
- [ ] Screenshots as listed; one-line verdict each on: any sharp tip, straight edge, text near the wave, order correct.
- [ ] MASTER v1.5: changelog row; page section order; shape rule example (Why photo edge: attached to one element, rounded, replaceable mask); background alternation table.
- [ ] progress.md section "Task 7H + 7I" with every builder call and reason, totals, box-diff of moved sections. Inventory: new client question: promotions moved up, services moved down, photo with soft wave edge (differs from the mockup; reason: prices first helps booking; soft edge fits the friendly tone). Pre-launch checklist: add "swap the Why photo / drawn edge if Pao supplies them (check safe zone)".
- [ ] Commit `7H-7I-5: screenshots + docs`. Do not push. Report: five commit hashes, totals, any builder calls, verdict lines.
