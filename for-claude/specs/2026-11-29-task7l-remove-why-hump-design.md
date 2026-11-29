# Task 7L — remove the Why photo hump (straight top edge again)

Status: decided by Pao 2026-11-29 (owner's decision after seeing the hump on desktop). Phase 0.

## Intent
The Why photo ("ทำไมต้อง Dente Clinic") and its apricot paper layer start at the section line again, as at commit a6e491c (end of 7H/7I). Nothing from the Why section paints into the Promotions band above it.

## Remove (only the hump feature)
- 7J-2: `--why-hump`, the photo/paper boxes rising above the section, the `#top` cap view and `--why-edge-top`.
- 7K-2: the paper-only `#top-back` view, `--why-edge-top-back`, the smooth-join work.
- Their generator code in `make-why-edge.mjs` (`#side`, `#bottom` and `--from-svg` stay).
- Hump-only checks: layout-check `why-top-hump` (incl. its forced/print "no hump" lines) and `why-join-smooth`; the hump-aware wording of the 7I desktop photo-box check returns to "spans the section's full height".

## Keep
7J-1 data-URI masks (`file-open-why`, `no-external-mask`, regenerate-and-diff), 7J-3 footer links and `.nowrap` tile phrases, 7K-1 footer, `why-top-unchanged` (< 1024 boxes equal a6e491c), everything below 1024, droplets, colours, copy.

## Approach
`git revert` of b7d3564 and e7a01f7 also deletes the 7J/7K ledger text, screenshots and tools, so the removal is done by hand: `components.css`, `make-why-edge.mjs`, `shape-why-edge.svg` and `why-edge-data.css` are restored from 5d7067b (7J-1, the last state without the hump; nothing else touched those files since), and 7K-1's footer selector removal is re-applied. Running the restored generator reproduces the restored SVG and CSS byte for byte.

## New checks (written first, seen failing on b7d3564)
- layout-check `why-top-straight` at 1024/1100/1280/1440/1920 (+ forced colours and print at 1440): photo, paper and media boxes start at the section top ±1px; no shape pixel from `.why` in the 40px above the section line.
- check-tokens `why-top-straight` (static): no `#top`/`#top-back` view or path in the SVG, no `--why-edge-top*` or `--why-hump` in any CSS file.

## Verification
check.mjs 3/3; full layout check 0 FAIL with no limit changed; file:// (7J-1 method) photo and paper paint; counter visibility at 1024 and 1100–1920 ≥ the a6e491c values (reported); box diff vs a6e491c; screenshots `task7l-why-{1024,1440,1920}.png`, `task7l-file-1440.png`, `task7l-why-360.png`, compared with the a6e491c state at the same viewports.
