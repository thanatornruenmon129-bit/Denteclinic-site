# Phase 1 Task 10: search, sharing, speed (brief)

## A. Small fixes from Task 9 first
Answers to the P1-A17 questions: the review sheet, the domain and "ฟันยาง" stay open. `templates/pages/home-en.html` may be deleted. Missing English texts are in the data file; `hero_photo_alt` stays out until the real model photo comes.
1. The language link is only in the footer, where a visitor who cannot read Thai will not find it. Add it to the header ("EN" / "ไทย", with a full accessible name) where it fits on one line, and to the top of the phone menu panel at every width that uses the panel. The footer link stays. No approved English: no link anywhere.
2. The English home shows one review, cut after three lines, and the link leads to a Thai page. Show the whole text there and drop that link.

## B. Fonts on our own site
`for-claude/specs/task10-assets/fonts/` holds the files now loaded from Google (Kanit 500/600, Noto Sans Thai Looped 400/500, Mali 400; Thai and Latin; OFL licences). Move them to `assets/fonts/` with the licence files, and remove every request to Google.
- `@font-face` with `unicode-range`, so a page loads only what it uses. Preload only the files the first screen needs.
- The text must not move when the fonts arrive: use fallback faces with matching metrics (`size-adjust`, `ascent-override` and so on) for fonts that exist on Windows, Android and iOS. Target 0.00 at 740x360 and 360x640 in 6 runs each, fast and slow network.
- Fonts must also load when Pao opens `dist/index.html` from file://.
- Letters must look the same as before: compare screenshots of the home, one service page and /faq/. Report any Thai mark that sits differently.
- The privacy text names Google Fonts. Replace that sentence with `privacy_replace` from the data file, and turn the P1-A15 test around: it now fails if the site contacts any other host.

## C. Titles and descriptions
From `for-claude/specs/2026-12-27-phase1-task10-seo.json`, verbatim: the home titles, one description per page and per service. Other titles stay. Articles use their `lead` as the description. English service pages use their subtitle. A test fails when two pages share a title or a description, or when one is missing.

## D. For search engines
- `canonical`, `hreflang`, `sitemap.xml` and share addresses need absolute URLs, built from `site_url`. It is null: preview leaves them out, release stops and says so. Test with a fixture address.
- Sitemap: only published pages, without 404. `robots.txt` allows everything and names the sitemap.
- Every preview page gets `noindex`, so a preview put online by accident is not indexed. A release must never carry it, except on 404.
- JSON-LD from clinic.json, only confirmed facts: `Dentist` on the home and contact pages (name, both languages, address, phone, opening hours with public holidays, Google Maps link, Facebook page, logo). No postcode, coordinates, price range or founding date: unknown.
- `BreadcrumbList` on service and article pages. `FAQPage` on /faq/ with published questions only.
- No review or rating markup anywhere, and no dentist's name in markup.
- Links between pages: every published page is reachable from the home in at most three steps. Report any page that is not.

## E. Sharing and icons
`for-claude/specs/task10-assets/img/`: `share-th.jpg` and `share-en.jpg` (1200x630), favicons, `apple-touch-icon.png`, `icon-512.png`. Open Graph and Twitter card tags on every page, with the alt text from the data file. The old favicon goes.

## F. Speed
- Hero image: right size for the screen, loaded first. Other images below the first screen load late. Every image has its size set.
- CSS: main.css imports several files one after another. In the build, join and minify them into one file (own small script, zero dependencies; the sources stay as they are). Same for JS.
- Measure with a production-like build on a local server, phone size, slow 4G and 4x slower CPU: largest paint, layout shift, total size, number of requests. Before and after, 3 runs each. Targets: largest paint 2.5 s or less, shift 0.00, home at most 500 KB on a phone.
- Report what is left to gain. Do not lower image quality to a visible degree.
