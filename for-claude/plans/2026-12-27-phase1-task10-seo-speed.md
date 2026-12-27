# Phase 1, Task 10 (P1-A18): search, sharing, speed

Brief: `specs/2026-12-27-phase1-task10-seo-speed.md`, texts: `specs/2026-12-27-phase1-task10-seo.json`, files: `specs/task10-assets/`. Not in this task: Task 11.

## 0. Before
- `scratch/t10-before` = preview build of 945e7cd, `scratch/t10-before-release` = the same code as a release with fixture approvals.
- `scripts/p1-a18-perf.playwright.js`: phone, slow 4G, 4x slower CPU, 3 runs: LCP, shift, bytes, requests. Served with gzip by `scripts/p1-a18-serve.mjs`.
- `scripts/p1-a18-cls.playwright.js`: hero shift at 740x360 and 360x640, fast and slow network, 6 runs each.

## A. Small fixes (own commit)
- Header: "EN" / "ไทย" with a full accessible name, wherever it fits on one line (measured in rem, like the menu switch); the same link first in the menu panel. Footer link stays. No English built: none of them.
- English home: the one review whole, no link to the Thai page. English reviews subtitle, rating and reviewer texts from the data file.
- `home-en.html` goes.

## B. Fonts
- `assets/fonts/` + OFL files; `assets/css/fonts.css` with `@font-face`, `unicode-range`, `font-display: swap`. No request to another host; the privacy sentence and its test follow.
- Fallback faces per system (Windows, Android, iOS), Thai and Latin apart, metrics measured against the real fonts.
- Preload only what the first screen needs, per language.
- Letters before/after by screenshot: home, one service page, /faq/.

## C. Titles and descriptions
- Texts into `th.json` / `en.json`; articles use `lead`, English service pages their subtitle. Test: no page without, no two alike.

## D. Search engines
- `build/seo.mjs`: absolute addresses, canonical, sitemap, robots, JSON-LD (`Dentist`, `BreadcrumbList`, `FAQPage`). `site_url` null: preview leaves absolute addresses out, a release stops.
- `noindex`: every preview page; in a release 404 only, checked by the gate.
- Test: at most three steps from the home to every page.

## E. Sharing and icons
- Open Graph and Twitter tags, favicons, touch icon.

## F. Speed
- `build/bundle.mjs`: one minified CSS file and one minified JS file in the output; sources stay as they are.
- Images: right width, size set, late loading below the first screen.

## Order
Tests first in each section, commit per section → release with a fixture address, with and without English → file:// → speed and shift again → all layout groups once (every page's CSS and header change), box diff and join check once → screenshots → MASTER, progress, decisions.
