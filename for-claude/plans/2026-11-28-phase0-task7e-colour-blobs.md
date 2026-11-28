# Task 7E - Apricot colour + faint background blobs - Implementation Plan

> For agentic workers: use superpowers:executing-plans (or subagent-driven-development). Steps use checkboxes.

**Goal:** Add W2 Apricot as the second supporting colour (Why band + existing small decorative bits) and faint background blobs in the lower homepage sections, placed like the client mockup.
**Architecture:** Hex in primitives.css only, semantic tokens in semantic.css, all placement in ONE new block "Blob positions (Task 7E)" in components.css, reusing the SVG-mask blob shapes from "Blob positions (Task 7C-2)". No new files in assets/img, no HTML structure changes unless a section lacks a positioning hook (then add one wrapper-free hook via ::before/::after only).
**Tech stack:** static HTML + layered CSS, Node check scripts, Playwright layout check.
**Spec:** for-claude/specs/2026-11-28-task7e-tone-depth-design.md (rev 3, approved by Pao 2026-11-28 22:31). Read it first; rev 3 scope summary wins over earlier sections.

## Global constraints
- Read for-claude/reference/DENTE_CLINIC_MASTER_REFERENCE.md and confirmed-facts.md first; match dente-mockup-v1.png.
- Hex only in assets/css/primitives.css. No motion. WCAG 2.2 AA (text >= 4.5:1). Hero, its wave (.hero::after), hero blobs, header, logo, CTA colour: untouched.
- New primitives exactly: --apricot-100:#FFE0BF; --apricot-300:#FFBD85; --apricot-400:#FFA866.
- apricot-400 decorative only, never text, never a meaningful icon. Text stays brown.
- apricot-100 band never directly adjacent to a peach-100 band.
- Blobs: never under text, max 2 per section (>=768), max 1 per section (<768), pointer-events none, hidden in forced-colors, aria-hidden (pseudo-elements).
- Out of scope (7F later): panels under cards, raised shadows, glow behind service circles, wave dividers, handwriting, mascot.
- CLS cap stays as set in 7C. check.mjs must be all PASS. Notes/screens only in for-claude/. Root stays clean.

## Review focus
1. Blob under text at in-between widths (e.g. 900, 1100, 1280) -> blob-text-clear must sample these widths too.
2. Contrast of muted text (stone-600) and small labels over the apricot band and over blob areas -> contrast sampled on rendered pixels, not token pairs.
3. Horizontal scroll caused by blobs bleeding past the viewport edge at 360 -> no-hscroll check.
4. CTA losing "most saturated colour" status in a viewport -> chroma check over screenshot.
5. Forced-colors / print: blobs must disappear, band must not hide text.

---

### Task 1: Tokens + MASTER amendments
**Files:** Modify assets/css/primitives.css, assets/css/semantic.css, for-claude/reference/DENTE_CLINIC_MASTER_REFERENCE.md (3.2.2, 3.2.5, 5.2.2 + changelog row), for-claude/scripts/check-tokens.mjs / check-contrast.mjs.
**Produces:** --color-surface-apricot (apricot-100), --color-decor-apricot (apricot-300), --color-chip-apricot (apricot-400).
- [ ] Add contrast cases to check-contrast.mjs: brown-900, brown-600, stone-600 on apricot-100 must be >= 4.5. Run check.mjs -> FAIL (tokens missing).
- [ ] Add primitives + semantic tokens. Run -> PASS.
- [ ] Amend MASTER wording: 3.2.2 add apricot rows; 3.2.5 "30% = peach tints + apricot tints + brown text mass; apricot-400 small decorative bits only, chroma <= CTA"; 5.2.2 "background blobs allowed in any section if never under text; max 2 per section, 1 on phones" (keep the 7C-2 hero note). Show Pao the exact diff in your report.
- [ ] Commit "7E-1: apricot tokens + MASTER amendments".

### Task 2: Why band + small bits
**Files:** components.css (.why background; existing chip/dot/heart rules only).
- [ ] .why background -> --color-surface-apricot. Check neighbours: sections above/below Why must not be peach-100 (if one is, switch it to cream-50/white and note it).
- [ ] Existing small decorative bits (chips/dots/hearts already on the page) may switch to --color-chip-apricot where it reads better; do not add new elements; list every change.
- [ ] Run check.mjs + layout check -> PASS. Commit "7E-2: apricot Why band".

### Task 3: Faint background blobs
**Files:** components.css new block "Blob positions (Task 7E)" with a header table (blob | element | colour | <768 | 768-1023 | >=1024) like the 7C-2 block; layout-check.playwright.js.
Placement (from spec, fit per breakpoint):
- Services: 1 blob top-left edge.
- Why: 1 large blob right side, in the empty area right of the benefit tiles (mockup's handwriting spot), lighter than the band (cream/white tint).
- Promotions: 1 blob bottom-right edge.
- Reviews: 1 blob left edge.
- Articles + Contact: 1 blob behind the map's outer corner.
Colour: --color-decor-apricot or --color-decor-soft via color-mix so each blob reads faint (target dE 6-12 vs its own background; report the measured values).
- [ ] Extend layout-check: blob-text-clear for every new blob at widths 360, 768, 900, 1024, 1100, 1280, 1440, 1920; no-hscroll at 360; count per section (<=2, <=1 under 768); forced-colors hides them. Run -> FAIL.
- [ ] Implement the block. Section gets isolation:isolate where needed so z-index:-1 blobs paint above section bg, below content.
- [ ] Run check.mjs + layout check -> all PASS. Commit "7E-3: faint section blobs".

### Task 4: Evidence + docs
- [ ] Screenshots for-claude/screenshots/task7e-{360,768,1440,1920}.png and task7e-vs-mockup-1440.png (ours left, mockup right).
- [ ] CTA chroma check on each screenshot: no apricot pixel region more saturated than the CTA.
- [ ] Update progress.md and the client inventory (new question: apricot supporting colour OK? hero/logo/CTA unchanged; token swap reverts it).
- [ ] Commit "7E-4: screenshots + docs". Report: what changed, measured dE per blob, contrast numbers, any neighbour-band switch, MASTER diff.
