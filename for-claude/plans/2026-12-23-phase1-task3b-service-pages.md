# Phase 1, Task 3b (P1-A8): full service pages

Brief: `specs/2026-12-23-phase1-task3b-service-pages.md`. Copy: `specs/2026-12-23-phase1-task3b-copy.json`, verbatim.
Not in this task: related dentists, FAQ (Task 4 and later), English (Task 9), final header visual (Phase 2).

## Data (`content/services.json`)
- New per service: `subtitle`, `suits`, `steps`, `feel`, `aftercare`, each `{ "th": …, "en": null }` (lists: `th` is a list
  of texts); `hygiene`, `price`, `packages`, `duration`, `visits`: null for all.
- `null`, `""`, `[]`, or a Thai side that is one of these = the section is left out; it never drops the service.
- `flexible-dentures`: `meaning_verified: false`, same pattern as the clinic flags. While it is not true the page carries a
  `[PH]` comment, so a release that includes this page fails the gate even if someone approves the copy.
- `missing_facts` and `note` stay in the spec file only.

## Engine
- `lang.mjs`: a bilingual leaf may hold a list of texts.
- `content.mjs`: shape checks with the service id in the message.
- `build.mjs`: blank fields become null once, after validation; the page gets `cost_lines` (price, packages, duration,
  visits that are set). No line set → the neutral line from `th.json`.

## Page (`templates/pages/service.html`)
- Header band: H1 + the one badge, subtitle, LINE button + phone. From 768px the right side is the place for the Phase 2
  visual; until then it holds the service's existing circle icon (decorative).
- Body: rows, not cards. From 1024px heading left, text right. Steps are numbered circles joined by a thin line; "feel" is one
  tinted panel. Disclaimer last.

## Order of work
1. Baseline: box dump of home and /services/ at 9 widths (`scripts/p1-a8-boxdiff.playwright.js`).
2. RED: tests; run; save `screenshots/p1-a8-red.txt`; commit.
3. GREEN: data, validator, build, template, CSS. One-off check that the content equals the copy file.
4. Layout check block 9E (service sections, 7 widths); all groups one at a time.
5. Box diff home + /services/ = 0. Screenshots 360 and 1440: braces, general-dentistry, flexible-dentures.
6. check.mjs, release build, progress.md, decisions.md, commit. No push.
