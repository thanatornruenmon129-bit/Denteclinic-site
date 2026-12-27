# Task P1-A19 — Phase 1 Task 11: final check and release readiness (plan)

Brief: `for-claude/specs/2026-12-27-phase1-task11-qa-release.md`. Tests first where a test can fail; one commit per section.
Checks follow "Checks: less waiting" (`specs/2026-12-25-phase1-task9-english.md`): small runs while working, all layout groups once on the final code.

## Pao's answers before the start (2026-12-28)
1. **LINE icon:** our own chat bubble may be released. It is no placeholder marker any more. `--status` and the checklist list "official LINE icon" for Pao.
2. **Kids photo not signed off:** left out of a release (before: the release stopped). Badge in the preview as before.
3. **Reception photo:** gets its own flag, off. Off: badge in the preview, left out of a release (home and /contact/).

## A. Small fixes
- `{count}` in the two "services" descriptions of `seo.json`, filled with the number of published services; the validator wants it there. Also in the English review sheet.
- Delete `reviews.more` from `en.json`.
- Panel language link only where the header row has no room for it (the same container query limits). Layout rows: 9 → 8 links in the panel, language link first → only where the row has none.

## B. Launch with what is confirmed
Data (`content/clinic.json`), everything off:
- `confirmed`: `hero_note`, `chip_sterilise`, `sso_no_upfront`, `first_visit`
- `interior_photo_approved`; `kids_photo_approved` stays in `about.json`
- `line_icon_official` (a reminder for `--status` only)
- `hero_photo`: `image` (base name in `assets/img`, widths 480/768/1024/1440, 4:3), `shape` (`cutout` or `photo`), `alt`, `approved`. The AI picture `hero` always carries the badge, whatever the flag (as the promotion and article pictures).

Templates: each line shows when it is confirmed or in a preview; badge only while it is not confirmed.
Layout without it: chips row, badge text, hero without note; Why without the reception photo (one column) and without the kids photo; /contact/ and /about/ without their photo.
**Bands:** without First visit the apricot Why band would touch the peach-100 Services band (MASTER §3.2.5 forbids it): Services then takes cream-100, its colour before v1.18.
Rectangular hero photo: rounded, cropped to 4:3, stands above the wave, no paper heart on it.

Release rules, old → new, in the report. New explicit stops with plain messages: hero photo, LINE address, no published service. Every report has a list "left out of a release".
Release tests use the real templates (before: a copy without its markers).

## C. `--status`
`build/status.mjs`, Thai, three groups, each line with file and field, marked when it stops a release. Test: every flag that is off gives a line; all on gives none; no dentist's name.

## D. Thai review sheet
`build/th-review.mjs` + `for-claude/scripts/th-review-sheet.mjs` → `review-sheets/th-review.html`.

## E. Final check
Fixture builds `full` and `least` with the real templates: `for-claude/scripts/p1-a19-release.mjs`. Own check script for all pages, eyes on every page at 360 and 1440, second engine: Zen Browser (Gecko 162) is installed; own empty profile, nothing of the user's profile is touched.
Findings: fix now / later. Fix the first group, tests first.

## F. Hand-over
Checklist, `launch-steps.md`, MASTER v1.33, decisions, progress, CLAUDE.md rules, screenshots.
