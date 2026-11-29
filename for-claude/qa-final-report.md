# Task 7M — Final Phase 0 QA report

Date: 2026-11-29 · Page: `index.html` (home) · Base commit before this task: 170abb4 · Tools: Playwright (Chromium) on `http://127.0.0.1:8123/` and `file:///…/index.html`, `check.mjs`, full `layout-check.playwright.js`, sloplint (scratch copy outside the repo), ui-ux-pro-max lookups.
Scripts written for this pass (kept as tools): `for-claude/scripts/7m-qa-shots.playwright.js` (full-page shots + text scan), `for-claude/scripts/7m-qa-a11y.playwright.js` (keyboard, menu, anchors, targets, no-JS, zoom, text-only 200 %). New checks: layout-check block "Task 7M" (`node for-claude/scripts/lc-block.mjs 7M` for a quick run).

I checked my own earlier work, so I looked for faults first. Everything below was measured or seen in this session; nothing on real devices (see the last section).

## Summary table

| Part | Result | Notes |
|---|---|---|
| 1 — Visual at every width | **PASS after fixes** (2 known issues: (a) fixed, (b) left for the owner) | 320 / 360 / 390 / 768 / 1024 / 1440 / 1920 / 740×360 over http, 360 + 1440 over file://. No horizontal scroll, no text outside its box, no missing image, CTA + LINE never covered (the action bar hides while the menu is open, by design). Fixed: tagline split "ทุกขั้น/ตอน" (1024, also 390–430 phones) and "ความ/ใส่ใจ" (320); service name "ทันตกรรมความ/งาม" (320, 1024). Left: tile 1 three lines at 1024–1250 (b), 1024 Articles/Contact column imbalance, single-word last lines in placeholder copy. |
| 2 — Keyboard and focus | **PASS after fixes** | 50 tab stops at 390, 51 at 1440, every one with the 3px ring, none hidden, none under the sticky header/action bar, no trap (Shift+Tab back works). Menu: Enter opens, 7/7 items, Esc closes, focus back on the button. Fixed: Tab past the last menu item moved focus under the still-open menu panel (SC 2.4.11); Articles/Contact anchors landed with the Thai tone marks 3–4px under the header at ≥ 1024 (MASTER §6.2.1 rule 2); review "อ่านต่อ" link 43px wide (< 44). |
| 3 — JavaScript disabled | **PASS** | All text readable at 360 and 1440; nav shows as a wrapped row under the logo (menu button hidden), carousels are native scroll lists (arrows hidden), anchors work (#contact lands at 72px). JS only adds: the menu button/panel, carousel arrows, `?cta=a` preview. Matches MASTER §6.2.8 / §7 (works without JS). |
| 4 — Zoom and text size | **PASS for zoom 200 % / 400 %; FAIL (medium) for text-only 200 %** | 640 and 320 CSS px: no horizontal scroll, no clipped text, no lost buttons. Text-only 200 % (root font 32px): article titles clipped by the fixed 10rem image column + 2-line clamp, "ดูเส้นทางใน Google Maps" pill breaks into a 2×2 block and sticks out of its column; at 390 + 200 % text also the step cards and hours table run past the edge. Not fixed (layout change) — see F7/F8. |
| 5 — Quality tools | **PASS** (with notes) | check.mjs 3/3 PASS; full layout check **968 PASS / 0 FAIL / 20 INFO** (910 before this task + 58 new 7M checks; INFO values unchanged). Sloplint 23 FAIL / 14 REFLEX / 2 WARN = the waived Task 6 set (15 FAIL) + 8 × gate 50 "bare 1fr track holds images" (new rule, not a new regression; F10). ui-ux-pro-max: 2 items (F6 menu focus, F7 text reflow), 1 conflict with MASTER noted. Private folders: not referenced, no byte copies, no metadata in public photos, no real reviewer names. |

## Findings

Severity: high = blocks use or breaks a rule for many users; medium = real defect for some users or a rule broken at some widths; low = polish. "Fixed" = commit hash; "Owner" = left for Pao.

| # | Sev. | Width | Screenshot | What is wrong | Recommended fix | Status |
|---|---|---|---|---|---|---|
| F1 | medium | 1024 (and 390–430 phones, 320) | `qa-before-1024.png`, `qa-after-why-1024.png`, `qa-after-why-quote-390.png` | Known issue (a): Why tagline breaks inside a word: "…ในทุกขั้น / ตอน" at 1024 and 430, "…ในทุก / ขั้นตอน" at 390/412, "คือความ / ใส่ใจ" at 320. | No-wrap spans on ความใส่ใจ and ทุกขั้นตอน (same `.nowrap` utility as 7J-3); text unchanged. Verified 320 → 1920 (15 widths): never splits, never overflows; 1024 now "มากกว่าการรักษา คือความใส่ใจใน / ทุกขั้นตอน". Check: layout-check 7M `quote-phrases`. | Fixed 24761a7 |
| F2 | medium | 390, 768 (mobile menu) | `qa-before-menu-tab-past-390.png`, `qa-after-menu-tab-past-390.png` | With the menu open, Tab past "ติดต่อเรา" moved focus to the hero button hidden under the open panel (focus obscured, SC 2.4.11; ui-ux-pro-max "close persistent overlay before focus moves behind it"). | `focusout` on the nav: when focus moves to another element outside the nav and not the menu button, the menu closes (Shift+Tab back to the button keeps it open; Esc unchanged; mouse/tap behaviour unchanged). Check: 7M `menu-focus-leaves`. | Fixed 24761a7 |
| F3 | medium | 1024, 1440, 1920 | `qa-before-anchor-contact-1440.png`, `qa-after-anchor-contact-1440.png` | Menu links บทความ / ติดต่อเรา landed with the h2 box 0.3px and the Thai tone marks 3–4px under the sticky header (the target section starts at its heading; the others have 72px section padding above). MASTER §6.2.1 rule 2. | `section[id]:not(.section) { scroll-margin-block-start: var(--space-5) }` (24px): text now 20px under the header at ≥ 1024, 33px on phones/tablet. Check: 7M `anchor-glyphs` (text ≥ 8px under the header for every menu target, 390–1920). | Fixed 24761a7 |
| F4 | low | 320, 1024 | `qa-before-1024.png`, `qa-1024.png` | Service name split inside a word: "ทันตกรรมความ / งาม". | No-wrap span on ความงาม → "ทันตกรรม / ความงาม" where it wraps. Check: 7M `service-names`. | Fixed 24761a7 |
| F5 | low | phones | — | Review "อ่านต่อ" link 43×44px, under the 44×44 project minimum (MASTER §6.2, §15.1.2 B1). | `min-inline-size: var(--target-min)` on `.review-card__more`. Check: 7M `touch-targets` (every visible link/button ≥ 44×44 at 320/360/390). | Fixed 24761a7 |
| F6 | medium | 1024 → ~1250 | `qa-why-tiles-1024.png` | Known issue (b): Why tile 1 "อธิบาย / ก่อนเริ่มรักษา / ทุกครั้ง" is 3 lines, so row 1 is 104px and row 2 80px. **Cause:** at 1024 the tile's text column is 88px (tile 160 − padding 32 − icon 32 − gap 8); the 7J-3 phrase "ก่อนเริ่มรักษา" alone is 83px, so "อธิบาย" cannot share its line. It stays 3 lines up to ~1250px (text column 119px at 1180), not only at 1024. | **Not forced; owner chooses** (measured, rows tile1/tile4 height): **A. Keep** (104/80 at 1024–1250). **B. Equal rows** (`grid-auto-rows: 1fr` ≥ 1024): 104/104, tidy but taller second row. **C. Icon above text at 1024–1279** (tablet look): all tiles ≤ 2 lines, rows 120/120 (96 at 1260). **D. Phrase "เริ่มรักษา" instead of "ก่อนเริ่มรักษา"** in tile 1: fixes 1100–1250 (80/80) but NOT 1024 (still 3 lines) and changes a 7J-3 phrase. **E. Why grid 4fr 8fr**: fixes 1100+, not 1024, smaller photo (layout change). My recommendation: **C** if 1024 matters (small laptops/iPad landscape), otherwise **A**. | Owner |
| F7 | medium | text-only 200 % at 1440 (and 390) | `qa-text200-1440.png`, `qa-text200-390.png` | Article cards: the image column is 10rem (7.5rem on phones), so at 200 % text it grows to 320px and the 2-line clamped title shows ~2 letters per line ("แป / ฟัน…"). SC 1.4.4 (resize text). | Phase 1: image column `minmax(6rem, 35%)` (or px-capped) and allow 3 lines when text is large; or stack image above title when the card is narrow (container query). Layout change → owner. | Owner |
| F8 | medium | text-only 200 % at 1440 and 390 | `qa-text200-1440.png` | "ดูเส้นทางใน Google Maps" pill: the label is two flex items (Thai text + `<span lang="en">`), so at large text it wraps into a 2×2 block and runs past its column. Normal sizes are fine. | Wrap the whole label in one `<span>` (the hero CTA already does this) and give `.btn` `max-inline-size: 100%`. Global `.btn` change → verify every button; owner/Phase 1. | Owner |
| F9 | low | 390 + text-only 200 % | `qa-text200-390.png` | Step cards (First visit) and the hours table run past the right edge; action bar label cut. 200 % text on a 390 phone is an extreme combination. | Phase 1: let step cards stack number above text below ~480px at large text; hours table `overflow-wrap`. | Owner |
| F10 | low | — | — | Sloplint gate 50 (new rule): 8 grid tracks use bare `1fr` next to images (`.hero__inner`, `.why__inner` 5fr 7fr, `.info__grid`, `.article-list`, `.article-card__link` ×4). `1fr` = `minmax(auto, 1fr)`, so a wide image could push its track. No overflow at any tested width. | Phase 1: `minmax(0, 1fr)` (and `minmax(0, 5fr) minmax(0, 7fr)`), then re-run the box diff. Layout CSS across the page → owner. | Owner |
| F11 | low | 1024 | `qa-1024.png` (bottom) | Articles + Contact at 1024: articles column ends ~470px above the contact column (contact holds QR + a 440×330 map placeholder). Looks unbalanced; at 1440 it is fine. | Owner: cap the map height at 1024–1279 or put the map under articles. Design decision. | Owner |
| F12 | low | 768 | `qa-768.png` (footer) | Footer at 768: brand + contact on row 1, menu alone on row 2 at the left, right half empty. | Owner: menu in the right column on row 2, or 3 columns from 768. Design decision. | Owner |
| F13 | low | 320–1440 | `qa-390.png`, `qa-1440.png` | Single short word alone on the last line in placeholder copy: steps "…หรือโทรหา / คลินิก" (1440, 1920, 320), "…ให้เข้าใจ / ก่อน" (390, 1024); review "…จะเกิดอะไร / ขึ้น" (320). `text-wrap: pretty/balance` tested: both create new mid-word splits ("โทร/หา", "ช่อง/ปาก"), so no CSS fix. | Fix when the real copy arrives (Phase 1): no-wrap "หาคลินิก", "เข้าใจก่อน" or shorter copy. Placeholder content → not touched. | Owner |
| F14 | low | 320 | `qa-320.png` | Review meta date splits "ต.ค. / 2569" in a narrow card. | Phase 1 review template: `.nowrap` around the date. Placeholder review markup → not touched. | Owner |
| F15 | info | all | — | Tab order at ≥ 1024: Contact comes before Articles although Articles is drawn left (DOM order chosen so phones show contact first; recorded as accepted in the HTML comment). | Keep (accepted earlier); mention to the owner. | Accepted |

Not findings (checked and explained): the 1px layout-width differences at 320 (321) / 1024 / 1366 / 1920 come from the test machine's display scaling (visualViewport 320.6), every section is exactly that wide and nothing scrolls; the fixed action bar appearing mid-page in the phone full-page shots is how Playwright stitches a full-page capture (it is fixed to the first screen), not a page bug; the skip link sits over the header on purpose when focused (it is the top element at its own position).

## Fixes made (Part 6)

All in commit **24761a7** (site: 4 lines of HTML, 1 CSS rule in base.css, 1 in components.css, 7 lines of JS; text unchanged everywhere).

| Fix | Change | New check (layout-check block "Task 7M") | RED before → GREEN after |
|---|---|---|---|
| F1 tagline | `คือ<span class="nowrap">ความใส่ใจ</span>ใน<span class="nowrap">ทุกขั้นตอน</span>` | `quote-phrases` at 15 widths 320–1920: no break inside either phrase, text unchanged, nothing past the box, no h-scroll | FAIL at 320/390/412/430/1024 → PASS at all 15 |
| F4 service name | `ทันตกรรม<span class="nowrap">ความงาม</span>` | `service-names` at 320/360/390/768/1024/1100/1440 | FAIL at 320, 1024 → PASS |
| F3 anchors | `section[id]:not(.section) { scroll-margin-block-start: var(--space-5) }` (base.css) | `anchor-glyphs` at 390/768/1024/1440/1920: heading text ≥ 8px under the header for all 6 menu targets | #articles/#contact −3 / −4.3px → +20.3–33px |
| F2 menu focus | `focusout` on `#site-nav` closes the open menu when focus moves to an element outside it (not the button) | `menu-focus-leaves` at 390 and 768: Tab past item 7 closes the menu and the next focus is visible; Shift+Tab to the button keeps it open; Esc closes + focus back | FAIL → PASS |
| F5 target | `.review-card__more { min-inline-size: var(--target-min) }` | `touch-targets` at 320/360/390: every visible link/button ≥ 44×44 | 42.6×44 → 44×44 |

RED was proven by running the 7M block against an export of 170abb4 (`for-claude/scratch/base-170abb4/`): 15 FAIL; on the fixed tree: 58/58 PASS.
**Nothing else moved:** box diff of all 593 elements vs 170abb4 at 320m/360m/390m/430m/768/1023/1024/1100/1440/1920 — the only differing box is the "อ่านต่อ" link (42.6 → 44px wide) at every width (the quote and service-name boxes keep their size; only where the line breaks changed). After the diff I scoped the width rule to the link alone (it first also widened an invisible spacer).
No check limit was loosened; no placeholder text or client fact was changed (the two no-wrap spans wrap existing words).

## MASTER §10.0 Mockup Gate — honest answers for the current page

| Gate item | Answer |
|---|---|
| CTA colour option chosen | **Yes** — Option B (deep orange, white text, 5.31:1), Pao 2026-11-29 (decisions.md); Option A kept only as a `?cta=a` preview. |
| Text/background pairs on semantic tokens | **Yes** — check-tokens (no hex outside primitives) and check-contrast PASS; tightest pair 3.12 (rating stars, UI ≥ 3). |
| Font trio, Thai tone-mark test | **Yes** — Kanit / Noto Sans Thai Looped / Mali kept (Pao 2026-11-29). Tone marks verified again here at every width (no clipped marks; the anchor fix F3 was about tone marks under the header). |
| Mobile mockups for Home, Service detail, Promotions, Reviews, Contact | **Home only.** The other pages are Phase 1 (`for-claude/specs/2026-11-28-phase1-design.md`, untracked, not touched). |
| Every component in all states | **Yes for what is on the page** (default, hover, focus-visible, active, disabled arrows, menu open/closed). Forms/loading: none on this page. |
| Every [PH] price/review marked ตัวอย่าง | **Yes** — check-html enforces it; unchanged in this task. |
| §13 mockup issues resolved or accepted | **Yes**, with the differences below. |

**What matches the mockup:** cream/peach mood; header (logo, nav, orange จองคิว, green LINE button); hero (eyebrow DENTE CLINIC, 2-line headline with the orange second line, sub-copy, primary + outline buttons, 3 trust chips, girl photo on a peach blob, "Your Smile, Our Care" script, hearts and a sparkle); 7 service circles in one row on desktop; Why = clinic photo + 6 tiles + tagline; promotions carousel with prices; reviews with stars and quote marks; articles + contact with map; pill "ดู…ทั้งหมด →" links.

**What differs, and why:**

| Difference | Intended? | Source |
|---|---|---|
| Section order Hero → Promotions → Why → First visit → Services → Reviews → Articles + Contact (mockup: Services second, Promotions fourth) | Intended | Pao, Task 7H; MASTER §1.2.2 v1.5 |
| "มาครั้งแรก ทำอะไรบ้าง" 3-step section added | Intended | MASTER §1.2.2 recommended addition, §13 #2 |
| Service circles show icons, not photos | Intended | decisions.md 2026-11-29 #3 (no AI service images; halos return with real photos) |
| Why photo full-bleed with a soft water edge, paper layer and droplets; straight top edge; real clinic photo | Intended | Tasks 7I / 7L (owner removed the hump); MASTER §5.2.2 |
| No mascot beside the tagline | Intended (pending asset) | decisions.md: ask the client for the file; we do not draw it |
| Tagline under the tiles, not in its own panel at the right | Intended | Task 3 decision (progress.md), max one script phrase per viewport (MASTER §4.2.1) |
| One script phrase in the hero (mockup has two), filled hearts | Intended | MASTER §4.2.1, §5.2.2 |
| Promo cards vertical (image on top) with validity, terms link, ตัวอย่าง badges | Intended | MASTER §6.2.6, §6.2.14 card recipe (Task 7F), §13 #13 |
| Reviews show initials, not face photos; "ตัวอย่าง" on every card | Intended | MASTER §6.2.7, §14.2.2 D (no invented reviewers) |
| Articles one per row at ≥ 1024 (mockup: 3 across) | Intended | components.css comment (titles were cut at 3 across), Task 7F |
| Map and QR are placeholders; hours show {เวลา} | Intended | confirmed-facts.md (hours and pin unknown — never invent) |
| Mobile bottom action bar, footer with licence and disclaimer | Intended | MASTER §6.2.1, §8.2, §13 #20 |
| Hero CTA has a calendar icon, no "→" | Intended | progress.md QA table #10, MASTER §6.2.2 |
| Menu order follows the page order (mockup: เกี่ยวกับเรา second) | Intended | Task 7H, MASTER §1.2.2 v1.5 |
| Tile 1 three lines at 1024–1250 (F6), Articles/Contact imbalance at 1024 (F11), footer gap at 768 (F12) | **Accident** (not in the mockup, not decided) | this report, left for the owner |

## Private material check (Part 5)

- No file under `index.html` or `assets/` references `for-claude/real-photos`, `staff-photos`, `reviews`, `client-materials` or `incoming-images` (grep), and all five are in `.gitignore`.
- No public image is a byte copy of a file in those folders (sha256 compare). The Why photo is a resized re-export of the owner's photo 351626 (known, `data-real="photo"`, client sign-off pending on the brand displays/CCTV/standee); it and the hero files carry no EXIF/XMP metadata.
- Review cards show invented initials only (คุณ ก. / ส. / ป.); the review screenshots in `for-claude/reviews/` are not used; no reviewer name appears.

## Owner must check on real devices (not done here — Playwright Chromium only)

- [ ] iPhone Safari: whole page at portrait and landscape; the Why tagline and service names wrap as described (Safari's Thai dictionary can differ from Chrome's); the menu opens/closes; the action bar never covers the orange button.
- [ ] iPad Safari (portrait 768/820 and landscape 1024/1180): tile row heights (F6), Articles/Contact balance (F11), footer at 768 (F12).
- [ ] Tap on a real phone: "จองคิว"/"นัดหมายผ่าน LINE" (opens LINE with the message), the LINE @dente links, "ดูเส้นทางใน Google Maps" (still a placeholder link `#` — confirm it does nothing harmful), the Facebook footer link (opens https://www.facebook.com/denteclinic.khon), the phone links (dialer opens 091 824 2256).
- [ ] Windows Chrome, open `index.html` by double-click (file://): the Why photo, paper layer and droplets show; the menu works. (Checked here only through Playwright's file:// load at 360 and 1440: `qa-file-360.png`, `qa-file-1440.png`, no console errors.)
- [ ] With a real keyboard on a laptop: Tab through the menu at a narrow window; after the last menu item the menu should close (F2).
- [ ] Phone OS "large text" setting (iOS Dynamic Type / Android font size): the article cards and the Maps pill (F7, F8).
