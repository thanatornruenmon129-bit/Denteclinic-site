# P1-A6 — Phase 1 Task 2b: contact facts from data, phone beside LINE, flags drive the markers (2026-12-14)

Source: Pao's P1-A6 prompt (2026-12-14). Task 2b only; Task 3 not started.
Decision by Pao (2026-12-14): LINE stays the primary (orange) button everywhere (MASTER §6.2). The client's booking order
"phone, then LINE, then Facebook" is applied to order and visibility only.
Answer by Pao in this session: the address gets **no** marker (it has none today); `address_verified` only drives the
release report's "To confirm before launch" line. Markers driven by flags: Maps link (`map-link`) and the 6 LINE links (`line-id`).

## Steps
0. Preconditions: HEAD d0c0ac1, tree clean, tests 111/111, check.mjs 5/5, layout check on dist/ 2081/0/20. Commit this plan.
1. Baseline before any change: preview build, `serve.mjs` on 8123, 8-0c box dump at the 9 widths
   (`scratch/p1-a6-before-boxes.json`), normalised regions (`scratch/p1-a6-before-regions.html`),
   screenshots `screenshots/p1-a6-before-{360,390,768,1024,1440}-{full,hero}.png`.
2. Tests first (RED seen, saved to `screenshots/p1-a6-red.txt`):
   a. LINE id from `clinic.line_id` in the hero button text and the contact link text; a fixture id changes both and the URLs.
   b. `line_verified` / `maps_verified` false or missing → `data-ph` present and the release gate fails on it; true → absent
      and the gate no longer counts it. Validator: a flag that is set must be true or false (`maps_verified`,
      `line_verified`, `address_verified`, `licence.verified`).
   c. The release report's "To confirm before launch" names each false flag (maps, line, address, licence).
   d. Hero: "หรือโทร <phone link>" inside `.hero__primary`, directly under the LINE button, from `ui.hero.call_or` + the phone helper.
   e. The release gate still fails on the remaining sample markers.
3. Implement: `build/build.mjs` (context flags, report), `build/content.mjs` (validation), templates (header, hero,
   action bar, footer, contact), `content/clinic.json` (`line_verified: false`), `th.json` / `en.json` (`hero.call_or`),
   CSS only for the 44px target of the new line (components layer, tokens only).
4. Prove: box diff vs Step 1 at 9 widths (only the hero may change; each moved element listed), normalised region diff
   (only the phone line), full layout check (2081 + new rows / 0 FAIL / 20 INFO) with new rows for the phone line
   (44px target, no overflow 320–1920, 200 % text, forced colours, print), tests, check.mjs 5/5, sloplint (scratch copy
   outside the repo; 9 FAIL / 16 REFLEX / 2 WARN or better), after-screenshots.
5. Docs: progress.md, decisions.md, qa-8g-report.md if checks changed; commits by file name; no push.

## Must hold (hero line)
LINE stays the only orange fill in the viewport; the primary CTA stays in view without scrolling at 360×740 and 390×844;
no new horizontal overflow; 200 % text passes. If it cannot hold at 360 with a few lines of CSS: stop and ask.
