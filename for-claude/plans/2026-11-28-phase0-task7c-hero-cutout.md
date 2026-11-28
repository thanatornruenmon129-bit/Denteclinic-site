# Task 7C: Hero cut-out + paper-cut accents — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (or subagent-driven-development) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the hero match the client mockup (frameless cut-out girl rising from the hero's bottom edge, big peach blob, paper-cut hearts + sparkle) so the client approves the look.

**Architecture:** `make-images.py` turns the gitignored RGBA sources into alpha WebP files (same hero file names) plus 4 small accent images. The hero `.photo` becomes frameless and bleeds to the hero's bottom so the existing wave hides the cut edge. Accents become decorative `<img>`s positioned from ONE CSS block, per breakpoint.

**Tech Stack:** static HTML, layered CSS (tokens), Python 3.14 + Pillow 13 (WebP with alpha), Node check scripts, Playwright layout check.

**Spec:** `for-claude/specs/2026-11-28-task7c-hero-cutout-design.md` (read it first). MASTER and `dente-mockup-v1.png` override everything.

## Global Constraints
- MASTER §5.2.2: max 3 decorative accents per section. §4.2.1: max ONE accent phrase per viewport (hero keeps only "Your Smile, Our Care"; do NOT add "รอยยิ้มเล็กๆ ของคุณ…", no new font). §2.2.3: accents never on faces or text.
- Hex only in `primitives.css`; token colours elsewhere. No new JS. No hallmark `theme.mjs`.
- Hero WebP ≤ 150 KB per file; accents ≤ 20 KB each. Metadata stripped.
- CLS 0.00 at every tested width. No element-level overflow.
- Hero keeps: `[PH alt]` comment + current alt, `fetchpriority="high"`, not lazy, `data-ph="image"`, visible "ตัวอย่าง" badge, current `sizes`, `width="1440" height="1080"`.
- Nothing from `for-claude/incoming-images/` is committed. Originals are not edited.
- Small commits (`test:` / `chore:` / `feat:` / `docs:`), no push.

## Review Focus
1. Landscape phone 740×360: the girl's cut edge must still be hidden and no accent may hit the CTA → covered in Task 2/3 tests.
2. Breakpoint edges 767/768 and 1023/1024: accents switch sets cleanly, no frame of both sets → Task 3 test at 767, 768, 1023, 1024.
3. Slow/failed image load: no grey or cream rectangle appears where the frame used to be → Task 2 test (computed background of `.hero .photo` is transparent).
4. Browser text zoom 200% at 1440: hearts still clear of the H1/lead/CTAs → Task 3 test.
5. Forced colours: hearts, sparkles and blobs hidden → Task 3 test (emulateMedia forcedColors: 'active').

---

### Task 1: Image pipeline (cut-out + accents)

**Files:**
- Modify: `for-claude/scripts/make-images.py`
- Modify: `.gitignore` (commit the pending lines as they are)
- Create (generated): `assets/img/hero-{480,768,1024,1440}.webp` (replaced, now with alpha), `assets/img/decor-heart-{a,b}.webp`, `assets/img/decor-sparkle-{a,b}.webp`
- Create (gitignored): `for-claude/incoming-images/sliced/heart-{1..8}.png`, `sparkle-{1..8}.png`

**Interfaces:**
- Produces: `slice_sheet(path: Path, out_dir: Path, prefix: str, pad: int = 4) -> list[Path]` (connected components of alpha > 8, tight bbox + pad, sorted left→right, top→bottom; a sparkle cluster's two pieces count as one object when their gap < 40 px); `defringe(img: Image.Image) -> Image.Image` (removes light halo on edges; erode alpha ≤ 1 px or decontaminate edge colour, builder's choice, logged); `verify() -> int` run by `py make-images.py --check` (exit 1 on any failure).
- Produces for Task 3: files `decor-heart-a.webp` (large, orange), `decor-heart-b.webp` (medium, coral), `decor-sparkle-a.webp` (hero), `decor-sparkle-b.webp` (Why); each exported at 2× its largest CSS size (heart-a 96 px, heart-b 72 px, sparkles 64 px wide). Heart/sparkle choice: readable on the cream background, never a peach one destined for the peach blob.

- [ ] **Step 1: Write the check first** — `verify()` asserts: each hero WebP has mode RGBA, corner pixel alpha == 0, size ≤ 150 KB, width in {480,768,1024,1440} and height == round(width*3/4); each decor WebP has alpha, ≤ 20 KB; no EXIF/XMP chunk in any output.
- [ ] **Step 2: Run `py for-claude/scripts/make-images.py --check`** — Expected: FAIL (hero has no alpha, decor files missing).
- [ ] **Step 3: Implement** — hero source switches to `hero-cutout.png` with alpha + `defringe`; add `slice_sheet` for both sheets; export the 4 accents. Quality per width logged.
- [ ] **Step 4: Edge review** — composite every hero output on `--color-decor-soft` and on the hero section background; save to `for-claude/screenshots/task7c-edges-{360,1440}.png` (crop on hair + fingers). No visible light fringe.
- [ ] **Step 5: Run `--check`** — Expected: PASS. Then `node for-claude/scripts/check.mjs` — Expected: PASS (nothing else changed).
- [ ] **Step 6: Commit** — `chore: ignore client material folders` (.gitignore), then `feat: hero cut-out and paper accent images` (script + assets/img only).

### Task 2: Frameless hero that rises from the bottom edge

**Files:**
- Modify: `assets/css/components.css` (`.photo` hero rules ~l.140–150, blob `.hero__media .photo::before` ~l.1061–1080), `assets/css/layout.css` (`.hero__inner`, hero bottom padding if needed), `index.html` (hero only, if a wrapper class is needed)
- Test: `for-claude/scripts/layout-check.playwright.js`

**Interfaces:**
- Consumes: Task 1 hero WebP files (same names).
- Produces: `.hero .photo` box keeps 4:3 and stays the positioning parent for accents (`position: relative`), so Task 3 can position in % of it.

- [ ] **Step 1: Write failing tests** (widths 320, 360, 390, 768, 1024, 1440, 1920 and landscape 740×360; phone emulation < 768):
  - `hero-frameless`: computed `background-color` of `.hero .photo` is transparent and `border-radius` of `.hero .photo img` is `0px`.
  - `hero-bottom-bleed`: `img.bottom >= hero.bottom - waveHeight` (wave = `.hero::after` height) — the straight edge sits under the wave.
  - `hero-no-edge-pixels`: screenshot the hero; in the pixel row 2 px above the wave top, across the image's x-range, no run of ≥ 12 px where the image's bottom edge meets background (detect a hard horizontal luminance step > 25 across ≥ 60 % of the image width).
  - `hero-cls`: CLS == 0.00.
- [ ] **Step 2: Run the layout check** — Expected: `hero-frameless` and `hero-bottom-bleed` FAIL.
- [ ] **Step 3: Implement** — remove the hero photo's fill/radius; `object-fit: contain; object-position: center bottom`; pull the media column to the hero's bottom edge (remove/offset the bottom padding under the media column only) at all widths, including the stacked phone layout where the photo is last. Resize the blob (tokens only) into a large soft shape behind her that bleeds past her sides, never up into the accent phrase, never into `.hero__text`, no overflow. Text, CTAs, chips and tab order unchanged. Move the "ตัวอย่าง" badge only if it lands on her face or hair.
- [ ] **Step 4: Run** `node for-claude/scripts/check.mjs` — Expected: all PASS, CLS 0.00 everywhere.
- [ ] **Step 5: Commit** — `test: task 7c hero bleed checks`, then `feat: frameless hero cut-out`.

### Task 3: Paper accents + one "Accent positions" block

**Files:**
- Modify: `index.html` (hero: replace 2 SVG hearts + 1 SVG sparkle with 3 `<img>`; Why: replace the SVG sparkle with 1 `<img>`), `assets/css/components.css` (replace the 7A accent rules ~l.1083–1132 with the new block)
- Test: `for-claude/scripts/check-html.mjs` (~l.452–475), `for-claude/scripts/layout-check.playwright.js`

**Interfaces:**
- Consumes: Task 1 decor files; Task 2 `.hero .photo` as the positioning parent.
- Produces: markup `<img class="decor-accent decor-accent--heart-a" data-decor="heart" src="assets/img/decor-heart-a.webp" alt="" aria-hidden="true" width=".." height=".." decoding="async">` (likewise `--heart-b`, `--sparkle-a` in the hero, `--sparkle-b` in Why).

- [ ] **Step 1: Write failing tests**
  - check-html: hero has exactly 2 `[data-decor="heart"]` + 1 `[data-decor="sparkle"]`; Why has exactly 1 sparkle + 0 hearts; every `img[data-decor]` has `alt=""`, `aria-hidden="true"`, width, height; no section has > 3 `[data-decor]`.
  - layout check, ≥ 768 (768, 1023, 1024, 1440, 1920, and 1440 at 200 % text zoom): 3 hero accents visible; none intersects the keep-out zone (x 30–80 %, y 5–75 % of the hero image box), `.hero__text`, the CTAs, chips, `.accent-phrase`; none clipped by the viewport.
  - layout check, < 768 (320, 360, 390, 430, 767, and 740×360): exactly 2 hearts visible (28–36 px wide), sparkle hidden; same intersection and clipping rules.
  - forced-colors: no accent and no blob visible.
- [ ] **Step 2: Run** — Expected: FAIL (old SVGs, old counts).
- [ ] **Step 3: Implement** — swap the markup; then write ONE CSS block headed `/* ---------- Accent positions (Task 7C) ---------- */` with a comment table (accent · breakpoint · position · size). Values per breakpoint (< 768, 768–1023, ≥ 1024), positions and widths in % of the `.hero .photo` box (Why sparkle: % of its quote box, as in 7A). Accents absolutely positioned, `pointer-events: none`, `transform` rotation ≤ 20°. Nothing else in the CSS may position these classes. Placement intent: heart-a upper-left of her head, sparkle-a upper-right, heart-b right edge mid-height (≥ 768); phone: heart-a upper-left corner, heart-b upper-right corner of the photo box.
- [ ] **Step 4: Run** `node for-claude/scripts/check.mjs` — Expected: all PASS.
- [ ] **Step 5: Commit** — `test: task 7c accent checks`, then `feat: paper-cut hero and why accents`.

### Task 4: Screenshots, docs, swap checklist

**Files:**
- Create: `for-claude/screenshots/task7c-{360,768,1440,1920}.png`, `for-claude/hero-swap-checklist.md`
- Modify: `for-claude/progress.md`, `for-claude/phase0-placeholder-inventory.md`

- [ ] **Step 1: Screenshots** at 360 (phone emulation), 768, 1440, 1920.
- [ ] **Step 2: Mockup comparison** in progress.md: closer / still different (expected difference: the mockup has 4 hearts and a second Thai script phrase; MASTER §5.2.2 and §4.2.1 limit these).
- [ ] **Step 3: Inventory** — girl cut-out and paper accents are `[PH]` AI art; client must OK the accents as decoration; the real hero needs a child photo with the parent's written consent (PDPA).
- [ ] **Step 4: `hero-swap-checklist.md`** — shoot on a plain background, 4:3, same framing (head top ~5 %, hands at ~60 %, arms cut by the bottom edge); save as `incoming-images/hero-cutout.png`; run `make-images.py` then `--check`; review edges; re-run the keep-out tests; new alt; set `data-real="photo"` and remove the badge only after client sign-off.
- [ ] **Step 5: Final run** `node for-claude/scripts/check.mjs` — Expected: PASS.
- [ ] **Step 6: Commit** — `docs: task 7c progress, screenshots and swap checklist`.

**Final report to Pao:** commit list, per-file byte sizes, the defringe method chosen, the test table per width, CLS, first-view image bytes at 360 and 1440, and the mockup comparison.
