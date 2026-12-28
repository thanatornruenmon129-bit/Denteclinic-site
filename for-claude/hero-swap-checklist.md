# Hero swap checklist: AI cut-out → real photo

The hero girl (Task 7C) is an AI placeholder the client will not use. No release can be made while she is there.
Since Task P1-A19 the photo is chosen in the data (`content/clinic.json`, `hero_photo`): no template or CSS has to change.

## 1. Before the shoot
- [ ] **Consent first:** if a child is shown, get the parent's or guardian's **written consent (PDPA)** before shooting.
      Never present the child as a Dente patient (MASTER §5.2.1, §13 #10).
- [ ] Decide on the kind of picture, both are ready:
      - `"photo"`: an ordinary rectangular photo, 4:3. The simpler way.
      - `"cutout"`: the person without background, on the peach shape, as now. The background must be **plain and even**.

## 2. Framing
- [ ] **4:3 landscape**, at least **2048 px wide**. Original camera files, not copies out of a messaging app.
- [ ] Soft warm daylight, camera level, no wide-angle tilt. Face in the centre to centre-right.
- [ ] Only for a cut-out: head top at about 5 % of the height, arms cut by the bottom edge (the page hides that edge under the wave),
      upper corners empty (about 25 % wide; the heart sits there).

## 3. Make the files (Claude)
- [ ] Four sizes, 4:3, in `assets/img/`: `<name>-480.webp`, `-768`, `-1024`, `-1440`, each ≤ 150 KB, without metadata.
- [ ] **Take a new name, not `hero`** (for example `hero-clinic`). `hero` is on the list of AI pictures and stops every release.
- [ ] Source file in `for-claude/incoming-images/` (gitignored), a row for the new name in `make-images.py`, then `--check`.
      For a cut-out also `--edges`: no light halo, no coloured fringe on hair and fingers.

## 4. Data
- [ ] In `content/clinic.json` under `hero_photo`: `image` = the new name, `shape` = `"photo"` or `"cutout"`,
      `alt.th` = one honest Thai sentence that says what the photo shows (from Pao or the clinic, not from Claude); `alt.en` can follow.
- [ ] `approved` stays `false` until the clinic has signed off the picture. Until then the preview shows the ตัวอย่าง badge.

## 5. Checks
- [ ] `node build.mjs --preview`, then look at the home at 360 and 1440.
- [ ] `node for-claude/scripts/check.mjs`: all PASS.
- [ ] Layout groups 1, 3, 5, 13 and 14 (`lc-all.mjs`). For a cut-out: the heart must not cover hair, and the face box in block 7B
      (x 38–76 %, y 12–68 %, measured on the AI girl) has to be measured again. Move the heart, do not loosen the check.
- [ ] After sign-off: `approved` = `true`, `node build.mjs --status` no longer lists the photo, and the row in
      `for-claude/phase0-placeholder-inventory.md` is updated.
