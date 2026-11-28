# Hero swap checklist: AI cut-out → real photo

The hero girl (Task 7C) is an AI placeholder the client will not use. Follow these steps when the real photo arrives.
The markup, file names and the 4:3 box stay the same, so the swap is an image change plus a sign-off.

## 1. Before the shoot
- [ ] **Consent first:** a child is shown, so get the parent's or guardian's **written consent (PDPA)** before shooting.
      Never present the child as a Dente patient (MASTER §5.2.1, §13 #10).
- [ ] Tidy the background. A **plain, even background** (white or light peach) makes the cut-out clean.

## 2. Framing (match the current layout)
- [ ] **4:3 landscape**, at least **2048 px wide** (the page uses up to 1440 px; extra room allows a clean cut-out).
- [ ] **Head top at about 5 %** of the frame height. Nothing important above it: the accent phrase sits above the box.
- [ ] **Hands at about 60 %** of the frame height. The face sits in the centre to centre-right (x ≈ 35–80 %).
- [ ] **Arms cut by the bottom edge** of the frame. The page hides that straight edge under the wave.
- [ ] Keep the upper corners empty (about 25 % wide). The hearts, sparkle and the ตัวอย่าง badge sit there until sign-off.
- [ ] Soft warm daylight, camera level, no wide-angle tilt. Send **original camera files**, not messaging-app copies.

## 3. Make the files
- [ ] Cut the subject out (transparent background, PNG, RGBA). Save it as
      `for-claude/incoming-images/hero-cutout.png` (gitignored; replace the AI file). Do not resize it.
- [ ] From the project root, run `py -3 for-claude/scripts/make-images.py`. It writes `assets/img/hero-480/768/1024/1440.webp`
      with alpha, cleans the edges (`defringe`) and keeps each file ≤ 150 KB.
- [ ] Run `py -3 for-claude/scripts/make-images.py --check`. Expect **PASS** (alpha, transparent top corners, size, no metadata).
- [ ] Run `py -3 for-claude/scripts/make-images.py --edges`, then open `for-claude/screenshots/task7c-edges-{360,1440}.png`.
      Check hair and fingers on both backgrounds: **no light halo** and no coloured fringe.

## 4. Re-run the checks
- [ ] Run `node for-claude/scripts/check.mjs`. Expect 3 of 3 PASS.
- [ ] Run the layout check (Playwright MCP: `browser_run_code_unsafe` with `for-claude/scripts/layout-check.playwright.js`,
      local server on 127.0.0.1:8123). The **keep-out and "girl alpha" accent tests** must pass: with a new pose the
      hearts may now cover hair. If they fail, nudge the values in the single `/* Accent positions (Task 7C) */` block in
      `assets/css/components.css`. Do not loosen the tests.
- [ ] Also check the bottom-bleed, no-edge-pixels and CLS tests. The hero-face check in the 7B block uses a face box
      measured on the AI girl (x 38–76 %, y 12–68 %): re-measure it for the new photo.

## 5. Text and sign-off
- [ ] Write a new short, honest Thai `alt` for the real photo, and remove the `[PH alt]` comment.
- [ ] **Only after the client signs off:** on the hero `.photo`, change `data-ph="image"` to `data-real="photo"`, remove
      the ตัวอย่าง badge and the `[PH] AI placeholder` comment, and add a `[REAL]` comment (who shot it, consent on file).
      check-html then enforces the real-photo rules (no badge, a real alt). Update its count rule at the same time
      ("1 real photo + 8 AI placeholders" becomes 2 + 7), and the 7B hero-badge-vs-face check, which then has no badge.
- [ ] Update `for-claude/phase0-placeholder-inventory.md` (hero row) and `for-claude/progress.md`.
