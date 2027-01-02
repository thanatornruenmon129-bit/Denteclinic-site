# Pre-launch checklist

State: 2026-12-28, end of Phase 1 (Task P1-A19). How to launch, step by step and in Thai: `for-claude/launch-steps.md`.
What is still open in the data, always up to date: `node build.mjs --status`.

## Done, checked on this computer

- [x] Every link and button on all pages of two fixture releases (everything approved, and the least that can be released): right target, no dead link, no `#` (`p1-a19-audit.mjs`).
- [x] 320 to 1920 px, tablets both ways, 400 % zoom, 200 % text, forced colours, print, reduced motion, no JavaScript, keyboard only (`p1-a19-audit.playwright.js`, `layout-check.playwright.js`).
- [x] Same phone, hours, address, LINE and licence number on every page. Nothing is loaded from another host.
- [x] A second engine: Firefox's (the installed Zen Browser), every page at 360, 820 and 1440 (`p1-a19-gecko.mjs`). Not Safari's: see below.
- [x] The hint "11 อย่าง" in `content/seo.json` is gone: the number of services is counted.
- [x] The footer licence line shows the clinic's number (its certificate still has to be compared, see below).
- [x] A placeholder, an unsigned photo or an open privacy field cannot reach a release: the build stops or leaves it out.

## Only a person can do: before the first release

- [ ] **LINE** (31 Dec 2026: Pao pressed the booking button on a real phone, `line_verified` is true; still to see: that the prepared message reaches the staff)**:** on a real phone, tap the booking button: it must open the clinic's own LINE @dente with the prepared message, and the staff must see it. Then `line_verified` in `content/clinic.json`.
- [ ] **Licence:** compare 80103008462 with the clinic's certificate. Then `licence.verified`.
- [ ] **Review sheet:** the clinic fills in `for-claude/review-sheets/th-review.html` (the ten questions on page 1 first). English can follow later: `th-en-review.html`.
- [ ] **Colour of the elastics (braces):** may patients choose it? (question 10 on page 1 of the sheet). If not: `"elastics": false` for braces in `content/services.json`; the buttons "เลือกสียาง" under the model go and the elastics stay orange and yellow. `node build.mjs --status` does not name this question.
- [ ] **Hero photo:** `for-claude/hero-swap-checklist.md`.
- [ ] **Address of the site:** choose domain and host (open, Pao). The site must stand at the root of the domain and `404.html` must be set as the error page.

## Only a person can do: on real devices, once the site is online

iPhone and iPad (Safari could not be tested here):
- [ ] Home, one service page, /faq/, /contact/: nothing cut off, no word cut in two, the wavy photo edge and the droplets in the Why section show.
- [ ] The home once on a slow connection: does the Thai text move when the letters change? (Apple's fallback letters could not be measured here.)
- [ ] iPad upright and sideways: service circles, articles beside contact, footer.

Any phone:
- [ ] Tap every kind of link once: phone, LINE, Facebook (opens https://www.facebook.com/denteclinic.khon), Google Maps.
- [ ] The language link opens the same page in the other language (once English is approved).
- [ ] Hero photo sideways (about 740 × 360): no flicker while loading.
- [ ] The phone's own "large text" setting: menu, a promotion card, a review card, the Maps button.

Search and sharing:
- [ ] Open /robots.txt and /sitemap.xml once. Hand the sitemap in at Google Search Console.
- [ ] Test the home, one service page and /faq/ with Google's Rich Results Test.
- [ ] Send one link in LINE and one in Facebook: picture, title and text appear.

## Later, when it applies

- [ ] **Official LINE icon** from LINE's own download page instead of our drawn bubble, then `line_icon_official` in `content/clinic.json`. Does not stop a release (Pao, P1-A19).
- [ ] **Why photo:** if a final reception photo or an own drawn edge arrives, swap `assets/img/why-interior-*.webp` / `assets/img/shape-why-edge.svg` (keep the `#side` and `#bottom` views), run `node for-claude/scripts/make-why-edge.mjs --from-svg`, then the layout groups 7I, 7J and 7L.
- [ ] **Promotions:** the site is rebuilt and uploaded the day after a promotion ends; it does not disappear by itself.
