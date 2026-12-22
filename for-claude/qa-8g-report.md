# Task 8G — Final QA of Approach B (Task 8 close)

Date: 2026-12-01 · Page: `index.html` (home) · Base: 804bb90 (end of 8H) · Fix commit in this task: 351afc9.
Tools: Playwright (Chromium, through the MCP browser) on `http://127.0.0.1:8123/` and `file:///…/index.html`, `check.mjs`, the full `layout-check.playwright.js` run in 13 groups one after another, hallmark `sloplint.mjs` on a temp copy (deleted afterwards).
Scripts written for this pass: `for-claude/scratch/8g-qa.playwright.js` (file://, text-200 %, page zoom, forced colours, print, plain shots, health + text-spill scan), `for-claude/scratch/8g-boxdiff.playwright.js` (8H box-diff method), new layout-check block "Task 8G".
I am reviewing my own earlier work, so I looked for faults first. Everything below was measured or seen in this session. Nothing was checked on a real device, and only Chromium was tested (see "Other engines").

## 1. Summary

**What Approach B changed, in plain words.** Phase 0 ended (7M) as a tidy but "template-looking" page: white cards of equal size, the same header formula in every section, and decorations only in the hero. Approach B (Tasks 8-0 to 8H) kept the layout and the rules in MASTER, and added a hand-made layer:
- **Headers:** a yellow marker swipe under one key word, or a small doodle sticker (star, speech bubble, map pin) next to the title. Two kinds of "view all" link (yellow pill / underlined pen link), both with a hand-drawn arrow.
- **Hero:** it now leads with social-security dental cover and the official SSO logo in a kraft-paper frame, plus the real opening hours and the Google Maps link. The copy is a draft.
- **Colour:** sunny yellow for small spots, a stronger action orange (one orange site-wide), and warm pastel tints on the seven service circles. Each circle now has a thin edge.
- **Sections:** a dotted journey path joins the three First visit steps. Reviews are asymmetric, slightly tilted, with washi tape. One featured promotion has a ribbon and tilted badges. Wave and scallop edges sit between some sections. Article images are in polaroid frames, the map sits on a paper card, and the footer name has a hand-drawn underline.
- **Phones:** since 8H the header stickers and the card tape show on phones too.
- **Tidy-up:** `minmax(0, 1fr)` on the image grids (from 768px up), equal-height Why tile rows from 1024px, and a sloplint waiver audit.
- **This task (8G):** the hero hearts and sparkle are hidden in print, and on phones the Reviews heart sits 8px after its title.

**Before / after screenshots (same widths, full page, Chromium):**

| What | Before (end of Phase 0, 7M) | After (8G) |
|---|---|---|
| Phone 390 | `for-claude/screenshots/qa-final/qa-390.png` | `for-claude/screenshots/qa-8g/qa-8g-chromium-390.png` |
| Desktop 1440 | `for-claude/screenshots/qa-final/qa-1440.png` | `for-claude/screenshots/qa-8g/qa-8g-chromium-1440.png` |
| file:// (double-click case) | `for-claude/screenshots/qa-final/qa-file-360.png`, `qa-file-1440.png` | `for-claude/screenshots/qa-8g/qa-8g-file-390.png`, `qa-8g-file-1440.png` |
| Text-only 200 %, 390 | `for-claude/screenshots/qa-final/qa-text200-390.png` | `for-claude/screenshots/qa-8g/qa-8g-text200-390.png` (+ `-hero`, `-why` crops) |
| Text-only 200 %, 1440 | `for-claude/screenshots/qa-final/qa-text200-1440.png` | `for-claude/screenshots/qa-8g/qa-8g-text200-1440.png` (+ `qa-8g-text200-1440-{articles,contact,first-visit}.png`) |
| 8G fix: Reviews heart on phones | `for-claude/screenshots/task8g-before-head-reviews-{320,390,430,1440}.png` | `for-claude/screenshots/task8g-after-head-reviews-{320,390,430,1440}.png` |

More 8G evidence: `qa-8g-zoom200-1440-720.png`, `qa-8g-forced-{390,1440}.png`, `qa-8g-print-1440.png` (print media at screen size), `qa-8g-print.pdf` + `qa-8g-print-p1…p5.png` (A4 PDF pages drawn with the cached pdf.js), `qa-8g-1024-articles-contact.png`, `qa-8g-768-footer.png`, all in `for-claude/screenshots/qa-8g/`.

### Automated results

| Check | Result |
|---|---|
| `check.mjs` | **PASS (3 of 3)**: tokens, contrast, html (683 elements) |
| Full layout check (13 groups in a row: 7A..7E, 7E..7H-1, 7H-1..7M, 7M..8A-1, 8A-1..8B-2, 8B-2..8D-Reviews, 8D-Reviews..8F-0, 8F-0, 8F-Articles, 8F-Contact, 8H-0, 8H-Phone, 8G) | **1976 PASS / 0 FAIL / 20 INFO**. 8H: 1969 / 0 / 20, plus the 7 new 8G checks. Group counts match 8H exactly (320/0/15, 332/0/3, 303/0/2, 72, 346, 85, 304, 43, 44, 39, 41, 40) + 8G 7. |
| 8G block, RED → GREEN | 7 FAIL on 804bb90 (hero hearts + sparkle shown in print at 320/390/1440; Reviews heart 68–138px past its title at 320–430) → 7 PASS |
| Box diff vs 804bb90 (668 elements, 320m/360m/390m/430m/768/1440) | Only `img.decor-accent--reviews` moved, and only on phones: 2px up and 61–131px left. 768 and 1440: 0 changes. No vertical shifts anywhere. |
| Sloplint (temp copy, deleted) | **10 FAIL / 15 REFLEX / 2 WARN**, the same as 8H. List in §3.1. |
| Other engines | **Not run.** WebKit and Firefox are not installed for Playwright (`%LOCALAPPDATA%\ms-playwright` holds no browser folders; the cached Playwright 1.66 lists firefox 1578 / webkit 2395 but has not downloaded them). This machine has only Chrome 158 and Edge, both Chromium. Nothing was installed (Pao's rule). |
| file:// in Chromium (390m, 1440) | 17/17 images loaded; every mask is a data URI and renders (Why photo edge + paper layer, hero blobs, section wave/scallop, footer wave, heading marks ×4, pen-link underline ×2); 3 font families, 5 faces loaded; **0 console errors, 0 failed requests**; no horizontal scroll. Same PNG byte size as the http shots. |
| Page zoom 200 % (1440 → 720 CSS px, DPR 2) | No horizontal scroll, no text outside its box, all images and fonts load. |
| Text-only 200 % (root font 200 %) | **FAIL at 390** (new, see N1) and at 1440 (known F7/F8/Why tiles + N2, N3). |
| Forced colours (390m, 1440) | Media-query behaviour PASS: every decoration hidden, no spill, no horizontal scroll. Limit: Chromium's emulation only switches the media query. It does not paint the system palette, so the real Windows Contrast theme still needs a look on Pao's PC (checklist). |
| Print (PDF, A4) | Decorations all hidden (8G fix confirmed). Problems in the print layout, see N4. |
| Page weight (Chromium, no compression from `http.server`) | Phone 390 at DPR 3: **706 KB** on first load, 757 KB after scrolling the whole page (34 requests: images 401, fonts 156, CSS 119, HTML 61, JS 6 KB). Desktop 1440 (DPR 1): 518 / 537 KB. Largest image downloaded: `hero-1440.webp` 146 KB (phone at DPR 3). |
| Five largest files in `assets/` + `index.html` | `assets/img/hero-1440.webp` 149.1 KB · `assets/css/components.css` 95.6 KB · `assets/img/why-interior-1024.webp` 88.5 KB · `assets/img/hero-1024.webp` 88.2 KB · `index.html` 62.8 KB. Total 1,089.8 KB in 50 files (images 910.4 KB in 39). |

### Other engines: what is still unproven

With no WebKit or Firefox installed, these are unchecked, so they go on the real-device list:
- Safari's Thai line breaking (it uses a different dictionary from Chrome's).
- `:has()`: the fit-content headings use it (Safari ≥ 15.4, Firefox ≥ 121).
- `text-wrap: balance`: it is only a nicety and degrades cleanly.
- The CSS masks. Both `mask` and `-webkit-mask` are written for the heading marks; the Why edge and the section edges rely on `mask-image` with a data URI.
- Sticky header and fixed bottom bar with iOS Safari's moving toolbar.
- Carousel scroll-snap feel.

## 2. Earlier findings and their status

The red-team list (H1–H6, M1–M13, L1–L6) **is not in the repository.** It does not appear in `progress.md`, `decisions.md`, the specs or the plans; a search for those IDs finds only "H1" meaning the hero heading. So it cannot be tracked here. If Pao has the list, paste it into `for-claude/` and I will map it. The closest written review is the human-touch plan's §3 "slop map" (the table it was written to fix), tracked in §2.2 below.

### 2.1 Phase 0 QA findings (`qa-final-report.md`, F1–F15)

| # | Status | Evidence (this session) |
|---|---|---|
| F1 Why tagline splits inside a word | **Fixed** (24761a7) | 7M `quote-phrases` rows in group 7H-1..7M: PASS at 15 widths |
| F2 Tab past the open menu hides focus | **Fixed** (24761a7) | 7M `menu-focus-leaves` PASS at 390 / 768 |
| F3 Anchors land with tone marks under the header | **Fixed** (24761a7) | 7M `anchor-glyphs` PASS 390–1920 |
| F4 "ทันตกรรมความ/งาม" split | **Fixed** (24761a7) | 7M `service-names` PASS |
| F5 "อ่านต่อ" 43px wide | **Fixed** (24761a7) | 7M `touch-targets` PASS at 320/360/390 |
| F6 Why tile 1 three lines at 1024–1250 | **Fixed**: Pao's option B, equal rows (63223a8) | 8-0c block PASS in group 7M..8A-1 |
| F7 Article titles at text-only 200 % | **Still open**: Phase 1, launch blocker (decisions 2026-11-29 night) | 1440: title box 230px wide, 2 lines, cut ("แปรง / ฟัน…"); 390: 133px, cut. `qa-8g-text200-1440-articles.png` |
| F8 Maps pill at text-only 200 % | **Still open, slightly worse**: Phase 1, launch blocker | 1440: "Google Maps" 126px and the map card 113px past the viewport (the paper map card from 8F sits in the same column). `qa-8g-text200-1440-contact.png` |
| F9 Step cards / hours / action bar at 390 + text 200 % | **Still open, and worse** (see N1: the whole hero is now cut, not just the step cards) | `qa-8g-text200-390-hero.png` vs `qa-final/qa-text200-390.png` |
| F10 Bare `1fr` tracks (gate 50) | **Improved**: gate 50 = 0 since 8b2bd14 | Two bare tracks are left that sloplint does not flag (no image inside): the phone hero grid (no template, which is the cause of N1) and `.contact-block__body` `1fr 1fr` / `1.15fr 1fr` (part of N3) |
| F11 Articles / Contact imbalance at 1024 | **Still open** | The articles list ends 441px above the contact block (was ~470). `qa-8g-1024-articles-contact.png` |
| F12 Footer at 768: menu alone on row 2 | **Still open** | Footer grid 2 × 329px; brand and contact on row 1, the menu alone at the left of row 2. `qa-8g-768-footer.png` |
| F13 Single short word on the last line (placeholder copy) | **Out of scope**: Phase 1 real copy | Copy changed in 8A-3 / 8A-4; still a placeholder-copy matter |
| F14 Review date splits at 320 | **Still open**: Phase 1 review template | All 3 "· ส.ค./ก.ย./ต.ค. 2569" meta dates run over 2 lines at 320 (was 1 card) |
| F15 Tab order Contact before Articles at ≥ 1024 | **Accepted** (unchanged) | Same DOM order |
| 8-0c debt: Why tile phrases at text-only 200 % | **Still open**: Phase 1, launch blocker | 1440: "ก่อนเริ่มรักษา" 79px and "แจ้งค่าใช้จ่าย" 72px past their tile (were 79 / 11); 390: 46px |

### 2.2 Human-touch plan §3 "slop map" (closest stand-in for the missing red-team list)

| Area (plan §3) | Status | Evidence |
|---|---|---|
| First visit: 3 equal white cards with 1-2-3 circles | **Improved** | 8C dotted journey path links the steps; speech-bubble sticker on the header. Cards are still equal (the plan's T14 copy part is waiting for real copy) |
| Every header: one formula ×6 | **Fixed** | 8A: marker highlight or sticker, alternating; 2 link types with hand-drawn arrows; sloplint FAIL 63 ×4 gone |
| Why tiles: 6 equal white cards | **Improved** | Equal rows (8-0c), star sticker; the tiles themselves are unchanged (MASTER §6.2.14 keeps the card recipe) |
| Reviews: 3 equal testimonials | **Fixed** | 8D/8E: asymmetric featured card, tilt, tape, big quote mark |
| Promotions: 4 equal cards | **Fixed** | 8D: featured card with ribbon, tilted badges. The AI-style photos stay until real photos arrive (Phase 1) |
| Services: 7 equal circles, one colour | **Improved** | 8B warm tints + 8H edge; still an icon set (real photos: Phase 1, decisions 2026-11-29 #3) |
| Articles: 3 equal cards | **Improved** | 8F polaroid frames |
| Whole page: same rounded box everywhere, no rhythm | **Improved** | 8E/8F section edges (wave, scallop), alternating bands, paper map card |
| Copy: long lines (hero sub-copy) | **Improved, draft** | 8A-3/8A-4 draft copy; final copy in Phase 1 |
| Hero: stock/AI child photo | **Out of scope**: Phase 1 (real photos) | Unchanged |

## 3. New findings from this pass

Severity: high = blocks use or breaks a rule for many users; medium = a real defect for some users, or a rule broken at some widths; low = polish. **None of these were fixed** (only the two Step 1 fixes were allowed).

| # | Sev. | Where | What is wrong (measured) | Options | Recommendation |
|---|---|---|---|---|---|
| N1 | **high** | Phones, text-only 200 % (390; any phone width) | **The hero is cut off at the right edge.** H1 "ทำฟันกับเดนเต้ / ใช้ประกันสังคมได้" (122px past the screen), the SSO badge text, the lead (270px), both hours lines (271px), the CTA and its note, the trust chips, and the "Your Smile, Our Care" phrase. In Phase 0 the H1 and lead wrapped (`qa-final/qa-text200-390.png`). **Cause (measured):** the two hours lines are `white-space: nowrap` from 360px (8A-4). Below 768 `.hero__inner` is a grid with no column template, so its one implicit `auto` column grows to their min-content: 629px inside a 326px container. The 8-0b `minmax(0, 1fr)` fix only covers ≥ 768. The page does not scroll sideways (`overflow-x: clip`), so the text is simply hidden. WCAG 1.4.4. Android's font-size setting scales web text like this; iOS mostly does not. | (a) `.hero__inner { grid-template-columns: minmax(0, 1fr); }` below 768. Measured: H1 back to 4 lines in 326px; the hours lines themselves would still overflow. (b) Let `.hero__hours-line` wrap at large text (e.g. nowrap only on the time span, not the label). Measured on its own: H1 also back to 4 lines. (c) Both, inside the Phase-1 site-wide no-wrap rule (F7/F8/Why tiles). | **(c), as the first item of the Phase 1 accessibility fix.** Add a layout check "no text past its box at text-only 200 % at 390 and 1440" first. Until then the site must not go live (same as the existing debt). |
| N2 | medium | ≥ 1024, text-only 200 % | The sticky header grows to ≈ 208px tall: the 7 nav links wrap word by word into up to 4 lines, which takes about a quarter of a 900px screen on every scroll position. In the screenshot the logo shrinks to a small dot. `qa-8g-text200-1440-articles.png` (top). | (a) Switch to the menu button when the nav does not fit (container query on the header, or a wrap detector in `main.js`). (b) `flex-shrink: 0` on the logo + `white-space: nowrap` per link + horizontal scroll for the nav. (c) Accept for desktop and only fix the logo. | **(a)** in Phase 1, with N1; at least the logo fix. |
| N3 | medium | 1440 (and 1024–1279), text-only 200 % | The Contact column overflows: map card 113px and the Maps pill 126px past the viewport. F8 widened by 8F's map card. `.contact-block__body` uses bare `1fr 1fr` / `1.15fr 1fr` (no image, so sloplint gate 50 does not flag it). | (a) `minmax(0, …)` on both contact grids + the F8 fix (one label span, `max-inline-size: 100%` on `.btn`). (b) Stack the map under the details at large text. | **(a)** with F8 in Phase 1. |
| N4 | low | Print (A4 PDF) | (1) The fixed phone action bar ("โทร / LINE / นัดหมายผ่าน LINE") prints on every page over the content (A4 is phone/tablet width). (2) Carousels print only what is in view: promotions 1½ of 4 cards (1550px track in a 1248px box), reviews 2 of 3. (3) Carousel arrows, the thin carousel bars and the menu button print. (4) The sticky header prints once on page 1 (fine). Pages: `qa-8g-print-p1…p5.png`. | (a) A small print block: hide `.action-bar`, the menu button, carousel controls and bars; let the carousel tracks wrap (`flex-wrap: wrap; overflow: visible`). (b) Leave it: a clinic home page is rarely printed. | **(a)** in Phase 1; low priority, cheap. |
| N5 | low | CSS `components.css:421` | `.eyebrow:lang(en) { letter-spacing: 0.2em; }` no longer matches anything (the eyebrow is Thai since 8A-4), but sloplint still reports it (FAIL 67), so its waiver #13/#16 is obsolete. | (a) Delete the dead rule (−1 sloplint FAIL). (b) Keep it in case the English page needs an English eyebrow. | **(a)**, and re-add it with the English page if that page wants the eyebrow. |
| N6 | low (info) | Forced colours | Chromium emulation proves the media-query rules only (all decorations hidden, no spill). The real Windows Contrast theme (system colours on buttons, focus ring, carousel bars, polaroid/map frames) is unproven. | Check on Pao's Windows PC (checklist step W3). | Real-device check. |
| N7 | low (info) | Other engines | WebKit and Firefox are not installed, so there was no engine test (see §1). | (a) Pao allows `npx playwright install webkit firefox` (about 200 MB) and I rerun §2.3. (b) Real iPhone/Android only. | **(a)** before launch, plus (b). |
| N8 | low | Server / page weight | The local server sends no compression, so CSS is 119 KB as sent (`components.css` 95.6 KB, 38 % of it comments). All CSS gzip -9: 28.0 KB (measured), so a real host with gzip/brotli sends about a quarter. Images are already small (largest 146 KB). | Make sure the Phase-1 host compresses text. Optionally strip comments in a build step. | Host setting in Phase 1; no build step needed. |

Document gap: MASTER v1.19 §5.2.2 "Hearts / sparkles" still places the Reviews heart "at the top-right corner of their header" on phones. Since 351afc9 it follows the title text (Pao's 8G instruction). MASTER was not edited in this task; a v1.20 line is needed (progress.md open question 5).

Known and decided, so not new findings: Services sparkle sits raised on phones (Pao: revisit in Phase 1); a carousel tape counts toward the 3-per-viewport cap only while it is on screen (Pao: keep).

### 3.1 Sloplint: every remaining FAIL and WARN, with its waiver (`sloplint-waiver-audit.md`)

| Rule | Where now | Waiver (audit #) | Status |
|---|---|---|---|
| FAIL 19 en dash in copy | `index.html:81`, hero hours "จ.–ศ. 17.00–20.00 น." (moved here from the Contact table in 8A-4) | #1: MASTER §4.2.4 uses the en dash for ranges | Holds |
| FAIL 54 eyebrow before `<h1>` | `index.html:69`, "คลินิกทันตกรรมเดนเต้" (Thai since 8A-4) | #2: MASTER §1.2.2 row 2, §7.2; Thai eyebrow MASTER v1.12 | Holds |
| FAIL 54 eyebrow before `<h3>` ×4 | `index.html:149/166/183/200`, "โปรโมชัน" badges | #3–6: MASTER §6.2.6 rule 4. 8D restyled them (ribbon / tilt) but kept the badge | Holds |
| FAIL 54 "ตัวอย่าง" before `<ol>` / `<ul>` | `index.html:282`, `:524` | #7, #8: required placeholder marker | Holds; goes with the placeholders |
| FAIL 20 no Hallmark stamp | `main.css:1` | #15: Pao's Task 6 rule | Holds |
| FAIL 67 tracked label | `components.css:421`, `.eyebrow:lang(en)` | #13 / #16 | **Obsolete**: dead rule (N5) |
| WARN F4 two filled buttons in the hero | `index.html:91` | #14: secondary is a white outline button (MASTER §6.2.2) | Holds |
| WARN F4 3 filled recipes | `components.css:59` | #28 | Holds |
| REFLEX 7b pure white ×15 | components.css :51 :59 :75 :109 :322 :368 :601 :788 :943 :966 :1456 :1762, base.css :69, semantic.css :5 :17 | #17–31; **+1 since the audit: `.map-card` (:1456, 8F)**, which is the white paper card MASTER v1.18 §5.2.2 asks for | Holds (8B chose options a + b, so the surface stays white; #30 "unsure" is settled) |

Gone since the audit (15 → 10 FAIL): FAIL 63 ×4 (pill arrows replaced by the hand-drawn SVG arrow, 8A-1/8A-2) and one FAIL 67 (the English eyebrow in the HTML, 8A-4).

## 4. Before launch

Facts and permissions to confirm with the client (in writing). Most are already in `reference/confirmed-facts.md` / `decisions.md`:
1. **Social-security dental cover**: the list of treatments, "ไม่ต้องสำรองจ่าย", and permission to show the official SSO logo (government mark, scaled only).
2. **Opening hours** (from Facebook) and the **Google Maps link / map pin** (the map card is still "แผนที่ตัวอย่าง"). Also the address, given that the Facebook URL says "khon".
3. **Main audience** (families with children vs adults vs social-security patients). This decides the hero photo and the copy order.
4. **Real photos**: hero (the AI child model photo must go or be replaced with a consented real photo), promotions, articles, services; dentist portraits in uniform; client sign-off on the Why reception photo (brand displays, CCTV, standee).
5. **The six Why promises**: the client must confirm each one is true. The tagline "ไม่ต้องกล้า แค่มาก่อนก็พอ" is a draft.
6. **Services list**: the Facebook and mockup lists conflict (`[PH - confirm list]`). After that, decide where the Services sparkle goes on phones.
7. **Every "ตัวอย่าง" item**: prices and what "เริ่มต้น" includes, promotion dates and terms, reviews (consent + review policy), articles, licence number, dentist names and licences, the LINE QR, and whether LINE `oaMessage` works.
8. **English name** "Dente Clinic" in the Why heading ("ทำไมต้อง Dente Clinic?") and the footer, while the hero and Contact use "เดนเต้" / "คลินิกทันตกรรมเดนเต้". Pick one public name per language.
9. The mascot file (tooth with crown) and any client handwriting font.

To fix in Phase 1 (accessibility debt, launch blockers):
10. **N1** hero cut at text-only 200 % on phones, **F7** article titles, **F8 + N3** Maps pill / map card / contact grid, **Why tile phrases**, **F9** step cards / hours / action bar, **N2** desktop header at large text. One site-wide no-wrap rule (decision 2026-11-29 night) plus a new layout check at text-only 200 % (390 and 1440).
11. **F14** review date `.nowrap`. **F11 / F12** 1024 and 768 balance (design calls). **N4** print block. **N5** dead eyebrow rule.
12. **Engine test**: WebKit + Firefox (N7) and the real-device list below. The real Windows Contrast theme (N6).
13. Fallback font metrics (size-adjust) to restore the CLS cap to 0.00 (Task 7C note). The host must compress text (N8).

## 5. Pao's real-device checklist

**iPhone (Safari), then Android (Chrome):**
1. Open the site and scroll top to bottom once. Note anything cut off, overlapping, or a blank image or shape: the Why photo's wavy edge, the section edges, the polaroid frames, the map card, the SSO logo frame.
2. Tap **จองคิว / นัดหมายผ่าน LINE** (header, hero, bottom bar). LINE should open with @dente. Note whether the prefilled message appears.
3. Tap **โทร** in the bottom bar and the phone number in Contact. The dialer should show 091 824 2256.
4. Tap **ดูเส้นทางใน Google Maps**. Maps should open at the clinic. Check the pin is the real clinic.
5. Tap **Facebook Dente Clinic** in the footer. It should open facebook.com/denteclinic.khon.
6. Swipe the **promotions** and **reviews** rows. They should scroll smoothly and stop on a card. The tape on review cards 1 and 3 must not look cut.
7. Scroll slowly: the **header** stays at the top, and the **bottom bar** never covers the orange button or a heading sticker. Open and close the **เมนู**.
8. **Rotate** to landscape and back. Nothing should overflow sideways, and the bottom bar should still fit.
9. Set the phone's **largest text size** (iPhone: Settings › Display › Text Size; Android: Settings › Display › Font size), reload the page and look at the hero. Expect the N1 problem on Android (text cut at the right). Note what you see. On iPhone, web text may not change.
10. Check the headings with stickers (Why star, First visit bubble, Reviews heart, Contact pin). Each sits just after its title and never covers a word.

**Windows (Chrome):**
- W1. Double-click `index.html` in the project folder (file://). Check the Why photo with its wavy edge and paper layer, the hero blobs and the section edges, the logo and the SSO frame, and that the menu works at a narrow window.
- W2. Press Ctrl+P (print preview). Check that the hearts and stickers are gone. N4 is known: the bottom bar repeats and the carousels are cut.
- W3. Settings › Accessibility › Contrast themes › pick one, then reload. Check that all text and buttons are readable, focus rings show when you Tab, and nothing disappears that you need.

---

## Status after P1-A1 (2026-12-12)

Added after Task P1-A1 (Phase 1 accessibility debt, part 1). The text above is unchanged. Check: layout-check block "Task 9A" (944e518, rows added in 7be1100), text-only 200 % at 320/360/390 (phone emulation), 768, 1024, 1440: no visible text past the screen, its box or a clipping box; no Thai word broken inside; time ranges whole; chip icon beside its label. 18/18 PASS on the fixes (5043b6b); MASTER v1.21 §4.2.5 (0c358c6).

| Finding | Status | Notes |
|---|---|---|
| F7 Article titles at text-only 200 % | **Fixed** (5043b6b) | Clamp removed (Pao, option A; ≤ 2 lines stays a copy rule at 100 %); image above the title when the articles column is under 16em. |
| F8 Maps pill at text-only 200 % | **Fixed** (5043b6b) | `.btn { max-inline-size: 100% }`; the Contact Maps pill may wrap its label (instead of one label span, which narrowed the pill 4.5px at 100 %). |
| F9 Step cards / hours / action bar at 390 + text 200 % | **Fixed** (5043b6b) | Steps: one card per row, then the number above the text; hours: time ranges whole, clock icon steps aside on phones; action bar: 2 rows, booking button below, footer grows by the extra row. |
| F10 Bare `1fr` tracks | **Fixed** (5043b6b) | Every grid track is `minmax(0, …)` (info grid, footer, action bar, Why, steps, contact block and list). |
| N3 Contact column at 1440 + 200 % | **Fixed** (5043b6b) | `minmax(0, …)` on both contact templates; the block stacks under 24em. |
| Why tile phrases | **Fixed** (5043b6b) | `span.nowrap` is an atomic unit: whole while it fits, wraps at its own word breaks only when wider than its line. |
| N2 desktop header at large text | Still open → P1-A2 | 9A leaves `.site-header` out until then. |
| N4 print, N5 dead CSS, F11, F12, F14 | Still open → P1-A3 | |

Not proven by Chromium's text-only zoom: a real Android phone at its largest font size (see §5 item 9, now expected to pass).

## Status after P1-A2 (2026-12-12)

Added after Task P1-A2 (Phase 1 accessibility debt, part 2). The text above is unchanged. `.site-header` is back in 9A, plus 59 header and bottom-bar rows at text-only 200 % (8bd2049; red run: 45 PASS / 32 FAIL on the old CSS, `screenshots/p1-a2-red.txt`): header fits, logo and "จองคิว" ≥ 44px, header ≤ 20 % of the screen height, nav fits or the menu button works by keyboard, no focused element hidden behind the header after Tab or an anchor jump, review excerpts, last footer line above the bar (also at 250 %), and the header without JS. 9A 77/77 PASS on the fixes (7e2d681, df3ef6e); MASTER v1.22 (b214fbc).

| Finding | Status | Notes |
|---|---|---|
| N2 desktop header at large text | **Fixed** (7e2d681) | Header switches to the menu button below 63.5rem of its own width (rem container query); 206–209px tall (23 %), logo 0×0 and "จองคิว" off screen at 1024 → 139px (15.5 %), everything visible. Phones: 182px at 320 → 115px (15.5 %). Keyboard proof at 1024/1440 + 200 %: `screenshots/p1-a2-keyboard.txt`. |
| Bottom bar covering the footer at large text | **Fixed** (7e2d681, df3ef6e) | Reserve in rem (4rem), +4rem in the footer when the bar has 2 rows; last footer line above the bar at 320–768 (200 %) and 600/768 (250 %). The P1-A1 footer query (footer font, missed some sizes) is replaced. |
| Review excerpt clamp at large text | **Done, with a gap** (7e2d681) | Full text shows when the excerpt is under 10/12/17em; at 200 % from about 620 to 767px windows it stays clamped (3 lines + "อ่านต่อ"). |
| 1024 header at 100 % (pre-existing) | **Changed** (Pao 2026-12-12) | At 1024–about 1030px with a classic scrollbar the 5 links wrapped onto 2 lines; now the menu button shows there. Only visible change at 100 % (box diff and pixel diff 0 at 390/768/1440/1920). |
| "เกี่ยวกับเรา" jump below 1024 at 200 % | **Known limit** (Pao 2026-12-12: accept) | Lands on the Why photo, heading under the 2-row bar; one scroll away. |
| Header without JS at large text | Works, small edge | Nav becomes a sideways-scrolling row; at 1024 (100 %) and 1040 (200 %) the last focused link is cut by 0.5–3px inside its own padding (text fully visible). |
| N4 print, N5 dead CSS, F11, F12, F14 | Still open → P1-A3 | |

Not proven by Chromium's text-only zoom: a real Android phone at its largest font size (header height, menu button, bottom bar at the page end, full review text), WebKit/Firefox, the iOS toolbar.

## Status after P1-A3 (2026-12-14)

Added after Task P1-A3 (Phase 1 accessibility debt, part 3). The text above is unchanged. New layout-check block "Task 9B", 25 rows (afdd978 + 4801fed; red run on 6f5929b: 1 PASS / 16 FAIL, `screenshots/p1-a3-red.txt`; the two design-call rows were red before their fixes too): menu state after a text-size / window switch, review clamp at 200 % in 620–767px windows, print at A4 (718 / 794px), review date at 320, Articles + Contact and footer layouts. Full layout check in 16 groups: **2081 PASS / 0 FAIL / 20 INFO** (2056 + 25). check.mjs 3/3. Sloplint 10 → **9 FAIL** / 16 REFLEX / 2 WARN (only FAIL 67 gone; no new REFLEX).

| Finding | Status | Notes |
|---|---|---|
| Menu button state on a layout switch (P1-A2 open question 1) | **Fixed** (d3bc2d2) | From 1024 the button shows by a rem container query, so a text-size or window change could hide it with the menu open (`aria-expanded="true"`, panel back open on return). A ResizeObserver on the button closes the menu when it hides (+6 lines JS). Keyboard sequence at 1024/1440 + 200 % identical to P1-A2 (`screenshots/p1-a3-keyboard.txt`); 7M and 9A keyboard rows PASS. |
| N5 dead `.eyebrow:lang(en)` rule | **Fixed** (49d909a) | Deleted; sloplint FAIL 10 → 9; waivers #13 / #16 closed (`sloplint-waiver-audit.md`). Re-add only if the English page needs an English eyebrow. |
| F14 review date splits at 320 | **Fixed** (f1b455e) | "· ส.ค. 2569" is one `span.nowrap`: at 320 it moves whole to the second line. 9A (200 %) PASS. No box moved at any width. |
| Review excerpt clamp gap 620–767px at 200 % | **Fixed** (ef0cd2a), CSS only | 16em threshold for 600–767px windows (100 %: excerpt ≥ 23.4em there; 200 %: ≤ 13.9em). At 100 % the 3-line clamp is still on (checked at 600–767). |
| N4 print | **Fixed** (7b98847) | No action bar, menu button or carousel arrows on paper; carousels and the Services list (sideways scroller at 718px = A4 inside Chrome's default margins; found by the new row, same fix) wrap: all 4 promotions and 3 reviews print. Pages before/after: `screenshots/p1-a3-print-before-p1…p6.png`, `p1-a3-print-after-p1…p7.png` (A4-high cuts of a print-emulated page) and the real PDFs `p1-a3-print-before.pdf` / `-after.pdf`. |
| F11 Articles / Contact at 1024 | **Fixed** (4801fed), Pao option C | Below 1280 the band stays stacked (contact first, details beside the map, then articles). Gap 441px → none; band 1036 → 1277px at 1024. `screenshots/p1-a3-before-f11-1024.png` / `p1-a3-after-f11-1024.png`; options in `p1-a3-opt-f11-*.png`. |
| F12 footer at 768 | **Fixed** (c396aa6), Pao option B | 768–1023: name + licence on row 1, contact and menu side by side on row 2. Footer 673 → 570px at 768. `p1-a3-before-f12-768.png` / `p1-a3-after-f12-768.png`; options `p1-a3-opt-f12-*.png` (a 3-column option was dropped: a menu link broke onto 2 lines). |
| "เกี่ยวกับเรา" jump below 1024 at 200 % | Known limit (unchanged) | Pao 2026-12-12. |
| Header without JS at large text | Known limit (unchanged) | 1040 + 200 %: focused last link cut 3px inside its own padding. |
| Print page breaks | Not checked on paper | No `break-inside` rule: a card or the map card may split across two sheets. Check in Ctrl+P. |
| Browsers without ResizeObserver | Known limit | They keep only the 1024 media-query close (all current browsers have ResizeObserver). |

Normal size (100 %): box diff vs 6f5929b at 320m / 360m / 390m / 1440 / 1920 and the open menu at 320m / 390m / 768: **0 moved** (684 → 687 elements: the 3 date spans). 768: only the footer (F12). 1024: only the Articles + Contact band and the footer below it (F11). Pixel diff: 360 / 390 **0 px**; 320 only the review dates (F14); 1440 / 1920 132 / 68 px of antialiasing at the new date spans (max Δ 59, boxes unmoved); above the changed bands at 768 / 1024 only photo resampling noise (max Δ 33 / 28).

Not proven by Chromium: a real Android phone at its largest font size (menu after changing the font size, review cards), real paper (Ctrl+P page breaks, margins, the browser's own header/footer), WebKit / Firefox print.

## Retargeted to the built site (P1-A5, Phase 1 Task 2a, 2026-12-14)

Added after Task P1-A5. The text above is unchanged and describes the Phase 0 root `index.html`. From now on the checks in this report run against the **built** Thai home, `dist/index.html` (`node build.mjs --preview`), generated from `content/` + `templates/`:

- Layout check and box diffs: `node for-claude/scripts/serve.mjs` serves `dist/` at `http://127.0.0.1:8123/` (BASE unchanged) and `for-claude/` at `/for-claude/` (check scripts, saved baselines). The 7J file-open rows open `dist/index.html` from disk.
- `check-html.mjs` checks a fresh preview build in a temp folder (removed afterwards); the root `index.html` stays as the frozen Phase 0 reference, no longer checked.
- Result on `dist/`: **2081 PASS / 0 FAIL / 20 INFO** in the same 16 groups, the same row names in the same order as on the Phase 0 root this session (also 2081 / 0 / 20). One row's expected data changed: "8E-D footer-links-unchanged" now expects 12 footer links (the language switcher "English" after the privacy link; order and ≥ 44px still checked).
- Parity: box diff of every element at 320m / 360m / 390m / 768 / 1024 / 1100 / 1250 / 1440 / 1920 vs the Phase 0 root, tolerance 0: **0 differences above the footer bottom row**. In the bottom row (the switcher, Pao 2026-12-14): from 390 the © line moves 4px down; at 320 / 360 the row wraps to 2 lines (44 → 84px) and the footer is 40px taller (accepted by Pao 2026-12-14). Normalised header / main / footer HTML: identical except the switcher. Screenshots `screenshots/p1-a5-{phase0,dist}-{360,1440}.png`.

## Checks changed in P1-A6 (Phase 1 Task 2b, 2026-12-15)

- New block **9C** (36 rows) for the hero phone line "หรือโทร 091 824 2256": 44 × 44px link, ≥ 17px text, directly after the LINE button; no overflow and the number on one line at 320–1920 (8 widths); text link with no fill, the contact phone link's colour, ≥ 4.5:1, only LINE links orange in the first view; LINE CTA inside the first view at 360×740 and 390×844; 200 % text at 6 widths; forced colours and print. Run alone with `node for-claude/scripts/lc-block.mjs 9C`.
- **7E rendered-pixel contrast, measurement fix:** the desktop section shot is now mapped from the page y where the shot really starts (scroll reached + a whole-pixel clip offset), not from the section top. With a fractional section top the scroll can land up to ~0.4px away (1920 after Task 2b: 0.38px), which put the samples onto a badge's dashed border (false 3.89:1; real 7.56:1). Limits, sampling and percentile unchanged; all 48 7E contrast rows read the same as before Task 2b; a dark-badge mutation fails the row at all 8 widths. Phones (full-page shots) unchanged.
- Result on `dist/` after Task 2b: **2117 PASS / 0 FAIL / 20 INFO** (2081 + 36 new 9C rows), 17 groups run one at a time.

## Checks changed in P1-A7 (Phase 1 Task 3a, 2026-12-22)

Old rows updated because Pao changed what they name (none loosened, none deleted; each keeps its limits and target count):
- **7H-2 header menu:** the expected target of "บริการของเรา" is `services/index.html` (was `#services`). Tapping it at 360 / 768 / 1440 must open the services page with its h1 under the header and above the bar, and on phones close the menu (replaces the "mobile menu closed" row for `#services`; one new row at 1440). The `#services` landing and next-Tab rows keep their limits and now start from the hero button "ดูบริการของเรา", which still targets `#services`. 303 → 304 rows.
- **7M anchor-glyphs** and **9A anchor-jumps:** they listed the menu's `#` links, so `#services` silently dropped out (5 targets). `#services` is now followed through the hero button and the row requires all 6 targets (`res.length === 6` added to 7M; 9A already had it).
- **7M service-names** and **8H-0 icons-and-names-unchanged:** the expected 7 names are now the featured 7 (ทันตกรรมทั่วไป, ทันตกรรมสำหรับเด็ก, จัดฟัน, รากฟันเทียม, ฟอกสีฟัน, ฟันปลอม, รักษารากฟัน), was the mockup's 7 (with ทันตกรรมเด็ก, จัดฟันใส, ทันตกรรมความงาม).
- **7E services contrast** (no code change): the sampled text in the services band is now "view-all" because the sub-line is gone; same limits, all pass.
- **check-html:** "Services subtitle must be …" becomes "Services has no sub-line" (Pao 2026-12-22). `.service-item__desc` is optional (all summaries are null), still ≤ 40 characters when shown. New: the 7 home names and links must be the featured 7 in order → `services/<id>/index.html`; "ดูบริการทั้งหมด" → `services/index.html`. New all-pages block: every built `index.html` (14) has the right lang, the skip link to `#main` first, one h1 as the first heading, no heading skip, header / `main#main` / footer, a unique non-empty title.

New block **9D** (187 rows) on /services/ and 3 service pages (general-dentistry, braces, flexible-dentures): no overflow, 44px targets, one h1 + heading order, text contrast at 320 / 360 / 390 / 768 / 1024 / 1440 / 1920; grid 2 per row < 768, 4 + 4 + 3 from 768 (last row centred, no scroller); page h1 / LINE prefill / phone / disclaimer last; text-only 200 % (5 widths); forced colours and print (360, 1440); a no-overflow sweep of all 11 service pages at 320 / 360 / 768 / 1440. It found one real bug (circles wider than their cell at 200 % on 320), fixed in CSS.
- Result on `dist/` after Task 3a: **2118 + 187 = 2305 PASS / 0 FAIL / 20 INFO**, 18 groups run one at a time.
