# Task 7C-2: Organic hero blobs — Plan (CSS only)

**Goal:** Replace the stiff dome behind the girl with an organic shape, and add a lighter left blob and a small top-right corner blob, so the hero gets the mockup's soft, layered feel. The client should answer "ผ่าน".
**Inputs:** Task 7C plan + progress.md (7C section), CLAUDE.md, MASTER §2.2.3, §5.2.2, §6, `dente-mockup-v1.png` (hero blobs).
**Do not touch:** the hero wave (`.hero::after`), the girl, hearts/sparkle, text, CTAs, chips, badge. No new images, no JS, no hex (tokens only).

## Ruling recorded before work (Pao, 2026-11-28)
MASTER §5.2.2 says blobs are "background shapes behind photos; don't cut through text blocks". Pao allows the left blob and the corner blob as a **Phase 0 exception for the hero, to match the mockup**, on one condition: **they never sit behind any text**. The contrast test still runs.

## Design
- **Main blob** (`.hero__media .photo::before`, unchanged anchor): CSS `mask` with an inline SVG path (viewBox 100×100, stretched to the box). Uneven curves; widest around her shoulders, past her left and right sides; the bottom runs under the wave. Colour `--color-decor-soft` (`--peach-200`).
- **Left blob**: lighter peach (`color-mix` of `--color-decor-soft` with transparent; no new hex). Phone (< 768): `.hero__media::before`, in the empty strip left of "Your Smile, Our Care" and above the photo. ≥ 768: `.hero::before`, the lower-left corner in the page margin, running down under the wave, clear of the text column.
- **Corner blob** (`.hero__inner::after`, containing block `.hero`): small, lighter, top-right corner of the hero; beside or above the accent phrase, never under its text.
- `.hero { isolation: isolate }`, so the `z-index: -1` blobs paint above the hero background and below the text.
- ALL values live in ONE block, `/* ---------- Blob positions (Task 7C-2) ---------- */`, next to "Accent positions", with a comment table per breakpoint (< 768, 768–1023, ≥ 1024). forced-colors: all blobs hidden.

## Task 1 — tests first (layout-check), see them FAIL
Pixel method: two screenshots of the hero with all text made transparent, one with blobs and one without. Their difference = the blob mask.
1. `blob-present`: left blob and corner blob exist; the main blob uses a mask (no plain dome).
2. `blob-text-clear`: no blob-difference pixel inside any hero text box (eyebrow, H1 lines, lead, helper line, both CTAs, chips, both badges, accent phrase).
3. `blob-cta-edge`: no blob-difference pixel within 4 px around either CTA button.
4. `blob-girl`: no blob-difference pixel where the girl is opaque.
5. `hero-contrast`: on the text-hidden screenshot WITH blobs, every sampled background pixel inside each text element gives ≥ 4.5:1 against its computed text colour (≥ 3:1 for ≥ 24 px, or ≥ 18.66 px bold). Report the lowest ratio and where. Widths: 320, 360, 768, 1024, 1440, 1920.
6. `blob-overflow`: every blob's painted box stays inside the viewport at 320/360/390/740×360/768/1024/1440/1920 (plus the existing element-level overflow tests).
7. `wave-unchanged`: the computed style of `.hero::after` at 360 and 1440 equals the baseline recorded before this task.
8. forced-colors: no blob visible (the existing test plus the 2 new pseudo-elements).
9. Unchanged: CLS 0.00 on phones and ≥ 1440; 768–1024 capped at 0.05; image bytes unchanged.
Commit: `test: task 7c-2 blob checks`.

## Task 2 — build
The CSS block above. Run `node for-claude/scripts/check.mjs` and the layout check: all PASS. If contrast or text-clear fails, make the left blob lighter or move it; never loosen a test.
Commit: `feat: organic hero blobs`.

## Task 3 — docs
Screenshots `task7c2-{360,768,1440,1920}.png`; mockup comparison; progress.md; inventory (client question: blobs and the §5.2.2 exception).
Commit: `docs: task 7c-2 progress and screenshots`.
