# Task 7J — file-open-safe masks, raised top edge of the Why photo (desktop), small cleanup

Status: approved by Pao 2026-11-29 (15:30). Phase 0. Phase 1 stays paused. No animation (Phase 2).

## Why (intent)
1. **Bug found by Pao.** Opening `index.html` by double-click (`file:///…`) hides the Why photo AND the apricot paper layer: both are CSS `mask` layers that load `assets/img/shape-why-edge.svg#side|#bottom`. Chrome blocks cross-file mask images on `file://` and treats a failed mask as fully transparent. Over `http://localhost` everything shows. The client may well receive the site as files and double-click it, so the page must look right both ways. (Root cause is strongly indicated, not yet reproduced by us: Task 1 must reproduce it first, see below.)
2. **Design change by Pao (screenshot with a pink line above the photo).** On desktop (≥ 1024px) the photo's TOP edge must not be a straight line against the section boundary. It rises in a soft convex hump above the section's top edge and flows without a corner into the existing water wave at the right edge, so the photo reads as one soft body, not a rectangle with a wavy right side. Phones and tablets (< 1024px) stay as they are (photo on top, bottom wave) — Pao: "iPad/phone look fine".
3. **Small cleanup** noticed in the 7H/7I review: footer links are dead (`href="#"`), and on phones two Why tiles break Thai phrases mid-way ("ทุก / เมื่อ", "ทุก / ครั้ง").

## Goals
- The Why section looks identical whether the page is opened via `file://` or `http://` (photo, paper layer, wave, droplets).
- Desktop: top edge hump as described, measured, with the section above still clean.
- Footer menu links go to the same targets as the header menu.
- No Thai phrase is cut in the middle in the six Why tiles at 320–412px (copy unchanged).

## Non-goals / anti-goals
- No change to phone/tablet geometry, to colours, to copy, to any other section, to any check limit (never loosen a limit; add checks).
- No new hex values outside `assets/css/primitives.css`. No JS needed for any of this. No push.
- Not a failure-mode: a "fix" that works on `http://` only, or that hides the symptom (e.g. a fallback colour block) instead of showing the photo on `file://`.

## Approaches considered
A. Tell everyone to always use a local server — rejected: the client can double-click; cannot control.
B. **Embed the mask shapes in CSS as `data:image/svg+xml` URIs (chosen).** Data URIs are same-origin for masks on `file://`. Keep `assets/img/shape-why-edge.svg` as the human-editable source (Pao may replace it with her own drawing); the generator script writes both it and the CSS data. Trade-off: one more generated file; editing the SVG now needs one command to refresh the CSS.
C. Replace the mask with an inline `<svg clipPath>` in the HTML — rejected: heavier markup, harder for Pao to replace the drawing, responsive stretching is trickier.
Side effect of B worth keeping: `#side` and `#bottom` become two separate files/URIs, which removes the shared-file anti-aliasing seam that likely caused the one-time faint vertical line seen at 1024px.

## Design details
### 7J-1 Mask data
- Extend `for-claude/scripts/make-why-edge.mjs`: still writes `assets/img/shape-why-edge.svg` (views `#side`, `#bottom`, unchanged contract for Pao), and ALSO writes `assets/css/why-edge-data.css` containing two custom properties, e.g. `--why-edge-side: url("data:image/svg+xml,…")` and `--why-edge-bottom: url("data:…")`, each a standalone SVG (own viewBox, `preserveAspectRatio="none"`, black fill, no hex). Generated-file header comment says "generated, do not edit by hand". CSS in `components.css` then uses `mask: var(--why-edge-side) …` (keep the `-webkit-mask` twin). Load order: the new file before `components.css`, via the same mechanism the other layers use (check how `index.html` / build links layers; keep the layer list in docs in sync).
- The generator must accept Pao's replacement SVG: if `shape-why-edge.svg` was hand-replaced (two `<view>` ids kept), a flag `--from-svg` rebuilds the CSS data from the existing file instead of regenerating the shape. Document in the script header and in `for-claude/progress.md`.
- Guard: a new static check in `check.mjs` fails if any CSS `mask`/`-webkit-mask`/`mask-image` references an external file (`url(` not starting with `data:` or `var(`), and fails if the generated CSS is older than/different from the SVG source (regenerate-and-diff).
### 7J-2 Raised top edge (≥ 1024 only)
- The media box extends upward by a hump height `H` above the section's top edge; the photo's mask top edge is a convex hump with its highest point toward the left third, descending smoothly (tangent-continuous, no corner) into the existing wave start at the right (≈ 135/283 of the sketch: the wave starts where the old top-right corner was). At the screen's left edge the top edge is already slightly above the section line (≈ 10 px) and continues to rise to the peak (sketch: left edge ≈ 10 px above, peak ≈ 26 px above, at ≈ x 52/283 of the photo width).
- Peak height above the section top: `clamp(16px, 1.9vw, 30px)` is the starting point (≈ 18px at 1024, 27px at 1440, 30px at 1920); builder may tune ±20% from screenshots but keeps it visibly a hump, not a ledge, and never below 14px at 1024.
- The apricot paper back layer follows the same top curve (offset by its existing offset), so no sharp corner of the back layer shows. Droplets unchanged unless they collide.
- The hump paints OVER the previous section (Promotions) background only; it must stay ≥ 24px away from any text, card or button of that section; if Promotions' bottom padding (72px at ≥ 1024) is not enough, change Why's overlap, not Promotions' content. No `overflow: hidden` on an ancestor may clip it.
- < 1024px: unchanged (checks assert unchanged geometry: same boxes as before 7J).
- Forced colours / print: unchanged behaviour (normal photo, no hump).
### 7J-3 Cleanup
- Footer links: map each footer menu item to the same `#id` the header menu uses (Home → whatever the header uses, Promotions, About us → `#why`, Services, Reviews, Articles, Contact). Links to pages that do not exist yet keep `data-ph="page-todo"`. Update client question 21 in the inventory to "resolved for the menu, page links still pending".
- Why tiles: keep copy; stop mid-phrase breaks at 320/360/390/412px. Preferred: wrap the last phrase of each tile text in a no-wrap span (e.g. "ทุกเมื่อ", "ทุกครั้ง", "ก่อนเริ่มรักษา") and/or `text-wrap: balance`; builder picks what passes at all widths without clipping at 320. Must keep tile height equal within a row.

## Constraints (global)
Follow MASTER (bump to v1.6: §5.2.2 example gets "top edge may rise above the section line, desktop only" + data-URI mask note), `confirmed-facts.md`, mockup adaptation allowed. Hex only in primitives. WCAG 2.2 AA, 44px targets. Never push. Do not loosen any check limit. Screenshots/notes in `for-claude/`. One Claude Code session only.

## Verification (what "done" means)
- `node for-claude/scripts/check.mjs` 3/3; Playwright layout check: all previous checks still pass, no limit changed.
- NEW checks: (a) `file-open-why`: load `file:///…/index.html` at 1440 and 360 and assert Why photo + paper layer are visible (computed mask is a `data:` URI; sampled pixels inside the photo are not background colour); (b) `no-external-mask` static check; (c) `why-top-hump` at 1024, 1280, 1440, 1920: topmost photo pixel is `H` px above the section top (within tolerance), no straight horizontal run longer than 40px on the top edge (no ledge), hump clear of Promotions content ≥ 24px, back layer follows; (d) `why-top-unchanged` at 320, 768, 1023; (e) `footer-links` every footer menu href resolves to an existing id; (f) `tile-phrases` at 320/360/390/412: no tile line ends or starts inside a listed phrase.
- Re-run the 1px-line investigation at 1024: add the existing "no stray paint" check for the new top edge too.
- Screenshots to `for-claude/screenshots/task7j-*` (1440 and 1920 hump close-ups, 1024, a `file://` 1440, 360 tiles). Docs: progress.md, MASTER v1.6, client inventory, pre-launch checklist (open once by double-click on Windows Chrome and once on a phone).
