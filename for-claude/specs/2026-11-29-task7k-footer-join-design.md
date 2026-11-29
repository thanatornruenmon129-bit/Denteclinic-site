# Task 7K — footer (drop operator line, add Facebook) and a smooth paper-layer join

Status: approved by Pao 2026-11-29 (his answers 1 and 4; the join fix was proposed by Claude after the 7J close-ups). Phase 0. Phase 1 stays paused; the FAQ is Phase 1 work.

## Intent
1. The clinic owner asked to remove the line "ดำเนินการโดย {ชื่อผู้ประกอบกิจการ}" (with its "ตัวอย่าง" badge) from the footer. The licence-number line below it stays (MASTER §8.1; still a placeholder `XXXXXXXXXXX` until the real number is verified).
2. Pao wants Facebook in the footer, under the LINE line. The client confirmed the page: https://www.facebook.com/denteclinic.khon (2026-11-29). Same style as the LINE row: text label + link, no logo recolouring (MASTER: never recolour third-party logos).
3. In the 7J close-ups (`for-claude/screenshots/task7j-hump-1024.png`, `-1440.png`) the apricot paper layer behind the Why photo shows a small step/corner where the raised top edge meets the water edge, at the section line. The photo's own edge is smooth; the paper layer is not. Pao asked for soft edges with no corners.

## Goals / non-goals
- Footer: operator line gone (HTML, comments that mention it, `data-ph` marker); Facebook row added; nothing else in the footer changes.
- Paper layer: the outer edge is smooth across the join at ≥ 1024 (no step, no corner). Photo edge, hump height, wave, droplets, counter visibility, phones/tablet: unchanged.
- Non-goals: no FAQ (Phase 1), no new sections, no colour/limit changes, no Facebook icon, no push.

## Constraints
Follow MASTER; confirmed-facts.md wins on facts; hex only in primitives; never loosen a check limit (add checks); one Claude Code session; do not push. The generated mask file is changed only through `node for-claude/scripts/make-why-edge.mjs` (never by hand); if you change the shapes, keep the SVG's three views and the `--from-svg` mode working.

## Approaches (join)
A. Redraw the paper layer's top view so its curve continues the side view tangentially at the section line (preferred, fixes the cause).
B. Blur/round the corner with a CSS filter or a second mask — rejected (muddy edge, cost, hard to maintain).

## Verification
`check.mjs` 3/3; full layout check with no limit changed; new checks: `footer-no-operator` (footer text has no "ดำเนินการโดย" and no `site-footer__legal-name`), `footer-facebook` (a footer link with exactly the confirmed href, after the LINE row, visible, same size/spacing class as the LINE link), `why-join-smooth` at 1024/1280/1440/1920 (walk the paper layer's outer edge near the section line: no step larger than 2px between neighbouring rows, no direction change sharper than a defined angle; fails on commit 5d7067b..ab60671 geometry, passes after). Re-run the boxdiff: every element box at < 1024 identical to `a6e491c`; at ≥ 1024 only the footer rows and the paper layer change. Screenshots: `for-claude/screenshots/task7k-join-{1024,1440,1920}.png` (close-ups), `task7k-footer-1440.png`, `task7k-footer-360.png`. Docs: progress.md; inventory (new item 22: operator line removed at the owner's request, Facebook added, licence line still a placeholder; item 9: Facebook URL confirmed); pre-launch checklist (open the Facebook link on a phone).
