# DENTE CLINIC — Master Reference Document

> Single Source of Truth for design, layout, copy, and frontend development of the Dente Clinic website.

---

## 0. Document Control & Purpose

| Field | Value |
|---|---|
| Document | `DENTE_CLINIC_MASTER_REFERENCE.md` |
| Version | **1.38** (P2-A6 dentists page in the soft look, /promotions/ as bands of colour, /faq/ in coloured panels; P2-A5 after Pao saw it: no wave over the hero, no tearing paper, the page scrolls like any other; P2-A5 the home page moves: water at the foot of the hero, social security ticket, orange promotion card, questions that slide, sample badges not drawn; P2-A2b dentists stage in peach, home facts on torn paper with a moving photo edge; P2-A2 Phase 2 rules: motion, 3D and drawn pieces in scope; P1-A19 release with what is confirmed, hero photo from the data, whole Thai words; P1-A18 search, sharing, own fonts, one stylesheet; P1-A17 English home, services and contact pages; P1-A16 the page /faq/ with the clinic's 52 questions, questions on the service pages; P1-A15 contact, privacy and 404 pages, no empty map or QR box, promotion condition back on the card, larger kids photo from 1024px; P1-A14 three facts instead of six tiles, one decoration per heading, one hero heart, promotion band, edge overlap; P1-A13 articles from data, article page, questions section and its band, review cards sized by their text; P1-A12 real reviews: source required, date optional, promo card with one link; P1-A11 promotions from data; P1-A10 dentist portraits 3:4, licence label; Foundation + Part II playbooks; Task 7E apricot; 7E-fix blob rule; 7F card recipe; 7H/7I order + Why edge; 7J file-open masks; 7K footer without operator line; 7L Why photo top edge straight again; Plan B R1 decoration cap, R2 card tilt, R3 section edge shapes; 8A-1 view-all link types and heading highlight; 8A-2 heading highlight size and colour; 8A-4 Thai eyebrow, social-security sticker, hours line; 8A-5 social-security kraft paper frame, larger Thai eyebrow; 8B-2 yellow accent spots, stronger orange, warm service tints; 8C First visit journey path; 8D asymmetric reviews, card washi tape, featured promotion, warm brown journey path; 8E fuller featured review, thin warm desktop scrollbar, section edge shapes, footer underline; 8F warmer Services band, thin warm carousel bar from 768 with arrow spacing, article polaroid frames, paper map card; 8H service circle edge, Contact map pin, header stickers and card tape on phones, bottom-bar rule; 8G Reviews heart after its title on phones; 8Z real licence facts, audience note; P1-A1 large text: no text past its box; P1-A2 large text: header, bottom bar, review excerpts; P1-A3 print, Articles + Contact stacked below 1280, 768 footer rows, menu closes when its button hides) |
| Date | 2026-11-24 |
| Current phase | **Phase 2 — Motion & character** (Phases 0 and 1 built) |
| Visual reference | Client mockup v1 (peach/cream homepage, received 2026-11-24) — see §3.2 and §13 |
| Owner (content facts) | `[TBD - Confirm with Owner]` |
| Owner (this document) | `[TBD - Confirm with Owner]` |
| Status | Approved as working reference; project facts still pending (§9) |

### 0.1 Scope

**In scope:** information architecture, page/section order, visual hierarchy, grid, breakpoints, color/type/spacing tokens, media and illustration standards, component anatomy and states (including promo cards, review cards, carousels), semantic HTML, accessibility baseline, performance and SEO baseline, compliance boundaries, booking handoff, QA.

**Phase 2 (v1.34, Pao 2026-12-28):** animation, scroll effects, micro-interactions, canvas and 3D are in scope. `for-claude/specs/2026-12-28-phase2-rules.md` lists what was lifted and what stays fixed; where it differs from this file, it wins. Still out of scope: auto-playing carousels and video backgrounds.

### 0.2 Phases

| Phase | Goal | Data rule |
|---|---|---|
| **0 — Mockup** | Lock layout, hierarchy, tokens, components visually | Placeholder data allowed **if marked** `[PH]` (see §0.4). Real-looking prices/reviews must carry a visible "ตัวอย่าง / Sample" marker in the design file. |
| **1 — Foundation build** | Production HTML/CSS with tokens, accessibility, performance | Only confirmed facts from §9. Every `[PH]` and `[TBD]` removed before launch. |
| **2 — Motion & polish** | Add motion via extension points | Must pass the Pre-Motion Gate (§10.5). |

### 0.3 Phase Rules

1. A component is "done" when it works, reads well, and meets accessibility with **zero motion** (reduced motion, no JavaScript). Motion may only enhance, never be the only carrier of meaning.
2. No hard-coded colors, sizes, or spacing in components. Everything references a token (§2.2.1, §3.2, §4.2, §7.3).
3. Placeholders are allowed in Phase 0 only. Nothing marked `[PH]` or `[TBD]` ships to production.
4. Any public text promoting services, prices, promotions, reviews, or dentist expertise is **advertising** and passes the approval gate in §8.1 before going live. Mockups may show these sections; production may not publish them until approved.

### 0.4 Evidence & Data Labels

| Label | Meaning |
|---|---|
| **[V]** | Verified against the cited source while preparing this document (§11). |
| **[S]** | Established published standard (WCAG 2.2, HTML, CSS specs). Cite the spec; confirm during implementation. |
| **[G]** | Professional guidance. Reasoned best practice, not a standard. May be changed with a written reason. |
| **[C]** | Computed here (contrast ratios via the WCAG relative-luminance formula; colors sampled from the client mockup). |
| **[TBD]** | Missing project fact. Must be confirmed with the clinic owner. Never guess. |
| **[PH]** | Placeholder accepted for the mockup phase only (e.g., `@dente`). Must be confirmed or replaced before launch. |

### 0.5 How to Use This File

- **Designers:** §1–§6 before any layout. Pick tokens; don't invent values. §13 lists what to change in the client mockup.
- **Copywriters:** §4.3–§4.4 (micro-copy) and §8.1 (advertising limits) before writing.
- **Developers:** §2.2, §3.2, §4.2, §7 before scaffolding. Token names here are the names used in code.
- **Part II (§14–15):** conversion, trust, disclaimers, responsive behavior, edge cases, and content governance — read before building CTAs, CMS, or launch ops.
- **Conflicts:** this file wins over memory or verbal agreement. If the file is wrong, change the file (bump version, add a changelog line), then change the work.

### 0.6 Changelog

| Version | Date | Change |
|---|---|---|
| 0.1 | 2026-11-24 | Initial foundation draft. |
| 1.1 | 2026-11-24 | Added Part II: §14 Conversion, Booking & Trust Architecture; §15 Responsive Behavior, Edge Cases & Content Governance; sources 16–18. |
| 1.38 | 2026-12-31 | P2-A6: dentists stage replaced by the soft look (§6.2.16); promotions page as bands over the whole width, questions as cards in coloured panels with a drawing per category, leaning button to the dentists on the home page (all approved by Pao). |
| 1.37 | 2026-12-29 | P2-A5, change by Pao after seeing it on the page: the wave that rose over the hero (§5.2.2) and all paper animation in the home facts (§6.2.5: tear, curl, strips that unroll, print that swings, quote that writes itself) are removed. **No section of the home page stays in place or is covered while scrolling, unless Pao asks.** The section has the height it had before P2-A5; the dentists button is 44px high so that it stands beside its heading. |
| 1.36 | 2026-12-29 | Task P2-A5 (Pao, prototype approved): the home page moves. **Water** instead of the hero's wave (§5.2.2), **social security ticket** and **hero buttons** (§6.2.2, §6.2.2a), **promotion card** in orange (§6.2.6), **home facts** fill the screen and tear open (§6.2.5), **questions** slide (§6.2.15). The badge ตัวอย่าง is in the page but not drawn (§6.2.12a); marks and release checks unchanged. |
| 1.35 | 2026-12-28 | Task P2-A2b (Pao): **Dentists stage** in peach instead of pink, sun pale yellow, one round in 24 s, sizes follow the height of the stage (§6.2.16, §7.3). **Home facts** (§6.2.5): moving photo edge, hours on torn paper, kids corner as a taped print, torn paper as the lower edge; the old photo edge (mask, droplets) stays only in the frozen Phase 0 page (§2.2, §5.2.2). |
| 1.34 | 2026-12-28 | Task P2-A2 (Pao, Phase 2 rules): motion, canvas and 3D in scope (§0.1, §7.7), decoration limits lifted for Phase 2 pieces (§5.2.2). **Dentists stage** (§6.2.16), its colours (§7.3). **Service drawings** and their movement (§6.2.4). **First visit** in colour, a drawing per step, a path that draws itself (§5.2.2). **Promotion picture** fills the free side of /promotions/ (§6.2.6). |
| 1.33 | 2026-12-28 | Task P1-A19 (Pao, Task 11 brief): **what a release publishes** (§8.5): unconfirmed statements and unsigned photos have their own flags and are left out whole; what still stops a release is listed there; our notes in the page source stay out of a release. **Hero photo** chosen in the data, cut-out or rectangle (§5.2.2). **Bands** when First visit is left out (§3.2.5). **Whole Thai words** at line ends (§4.2.4). **Large text**: stars, ribbon, pen underline (§6.2.2). `node build.mjs --status` lists everything open. |
| 1.32 | 2026-12-27 | Task P1-A18 (Pao, Task 10 brief): **language link in the header** (§6.2.1 rule 11). **Fonts from the site itself** with fallback faces that hold the text in place, layout shift 0.00 (§4.2.1, §7.3, §7.5 rule 2). **Search** (§7.6 rules 1, 4, 6, 7): titles and descriptions from `content/seo.json`, canonical, sitemap.xml, robots.txt, `Dentist` / `BreadcrumbList` / `FAQPage` data; every release needs `site_url`; a preview is never indexed. **Sharing** (§7.6 rule 9). **Speed** (§7.5 rules 1 and 7): one small stylesheet and one small script in the built site; `motion.css` is joined in last (§7.7). English home: the review stands whole, without a link (§6.2.7 rule 10). |
| 1.31 | 2026-12-27 | Task P1-A17 (Pao, Task 9 brief): **English pages** (§1.2.1 rule 6): /en/, /en/services/ with its service pages and /en/contact/; all other pages stay Thai only. English times are 12-hour and long English words may wrap at large text (§4.2.4). `hreflang` between the two languages once the site's address is known (§7.6 rule 6). |
| 1.30 | 2026-12-25 | Task P1-A16 (Pao, Task 8b brief): **questions** (§6.2.15): the page **/faq/** (Thai only) with every question by category, each with its own address; the home shows eight and a link to all; a service page shows up to three. The menu item "คำถามที่พบบ่อย" opens /faq/ (§6.2.1 rule 10). The Facebook link on Thai pages reads "คลินิกทันตกรรมเดนเต้". |
| 1.29 | 2026-12-25 | Task P1-A15 (Pao, Task 8 brief): (1) **Promotion card:** a promotion with a condition shows it in one line under the price again (§4.3, §6.2.6 rules 2 and 10, §14.3.2 B). (2) **Facts:** the kids photo is about 200px wide and stands beside all three facts from 1024px, and has its own sign-off flag (§6.2.5 rule 3). (3) **No empty boxes:** the map and QR placeholders are gone; "ดูเส้นทางใน Google Maps" is a full outline button in the map's place (§5.2.2, §6.2.10, §14.1.2). (4) New pages: **/contact/** without a form, **/privacy/** that stops a release until it is approved and complete, **404.html** with root-absolute URLs (§6.2.10, §14.1.2, §15.2.4). |
| 1.28 | 2026-12-24 | Task P1-A14 (Pao, Task 7b brief): (1) **section edge shapes** overlap the next band by 2px and the footer wave has the colour of the band above it on every page (§5.2.2). (2) **Promotion card** on the home: badge, title, price, end date, "ดูเงื่อนไข"; the terms are on /promotions/ only; one card without a photo is a low band; the only price placeholder is "X,XXX บาท" (§6.2.6 rules 2, 6, 9, 10; §14.3.2 B). (3) The section #why is now **"ที่เดนเต้มีอะไรบ้าง"**: three facts in plain rows instead of six icon tiles, with the kids corner photo (§1.2.2, §2.2, §4.3, §5.2.2, §6.2.5, §15). (4) **At most one decoration per section heading**, no line icons before headings, one heart in the hero (§3.2.5, §4.2.2, §5.2.2). |
| 1.27 | 2026-12-24 | Task P1-A13 (Pao, Task 7 brief): **articles** from data (§6.2.9: list page, article page, home section only with three or more; Contact alone then takes the whole width, §2.2.4); new **questions** section (§6.2.15) between Reviews and Articles + Contact on **peach-50** (§1.2.2, §3.2.5); menu item "คำถามที่พบบ่อย" in the menu panel and footer only (§6.2.1 rule 10); **review cards** (§6.2.7 rules 5 and 9): from 1024px as high as their text needs, no reserved lines, and the link "ดูในหน้ารีวิว" on every home card (was "อ่านต่อ" on texts that can be cut). |
| 1.26 | 2026-12-23 | Task P1-A12 (Pao, Task 6 brief): **reviews** (§6.2.7 rules 2, 3 and new rule 9, §14.2.2 D2 and D5, §15.2.2, §15.3): the source stays required, the **date is optional** (null = left out; was "no date → not publishable"); no names, only the initial; a Facebook recommendation has no score, so no stars; texts word for word, typos included; no average, count or star summary and no review structured data; the home shows 0 / 1–2 / 3 reviews as no section / plain row / asymmetric layout; /reviews/ shows every text whole at natural card heights. **Promo card** (§4.4.2 table, §6.2.6 anatomy, rules 7 and 9): one link, the button "ดูเงื่อนไข" (was a text link plus "ดูรายละเอียด"); the "โปรเด่น" ribbon only with 2 or more promotions. |
| 1.25 | 2026-12-23 | Task P1-A11 (Pao, Task 5 brief): §6.2.6 new rule 9, the home promotions section follows the data: none running = no section, one = one full-width featured card without a carousel, two or more = the carousel; an ended promotion disappears by itself. |
| 1.24 | 2026-12-23 | Task P1-A10 (Pao, after the P1-A9 screenshots): §5.2.3 `--ratio-portrait` is **3:4** (was 4:5): the portrait files are 3:4 and 4:5 cut the clinic logo on the coat. §15.2.2 Dentist: photo 3:4, the licence number carries the label "เลขที่ใบอนุญาต". |
| 1.23 | 2026-12-14 | Task P1-A3 (Pao, Phase 1 accessibility debt part 3; QA 8G N4, F11, F12, F14, P1-A2 open items): (1) new §7.9 **Print**: no phone action bar, menu button or carousel arrows on paper; carousel tracks and the Services list wrap instead of scrolling, so every card prints whole and nothing is cut at the page edge; paper decorations stay hidden. (2) §2.2.4 **Articles + Contact**: 6/12 + 6/12 only from 1280; at 1024–1279 stacked as on tablets, contact first with its details and map side by side (Pao 2026-12-14, option C: the contact column ended ~440px below the articles there). (3) §2.2.4 new **Footer** row: at 768–1023 the clinic name + licence span the first row, contact and menu share the second (Pao 2026-12-14, option B; the menu sat alone). (4) §6.2.1 rule 8 (g): the menu closes when its button hides (a text-size or window change between the menu button and the inline nav). (5) §6.2.7 rule 8: the 620–767px gap is closed (16em for 600–767px windows). The review meta date ("· ส.ค. 2569") is one `span.nowrap` unit (§4.2.3; QA 8G F14). |
| 1.22 | 2026-12-12 | Task P1-A2 (Pao, Phase 1 accessibility debt part 2; QA 8G N2 + bottom bar): (1) §6.2.1 **Header at large text:** the header is its own container and switches by a container query in **rem** of its width (its contents are rem-sized, §4.2.5): from `--bp-lg`, below 63.5rem the inline nav gives way to the menu button (same menu as phones: `aria-expanded`, Escape, focus in/out, Tab past closes it); logo, "จองคิว" and LINE stay. At 100 % text this happens only at 1024–about 1030px windows with a classic scrollbar, where the five links used to wrap onto two lines (Pao 2026-12-12: menu button there). Without JS the nav becomes one sideways-scrolling row instead. The logo never shrinks (`flex: none`). Header ≤ 60 / 72px at 100 % (unchanged), ≤ 20 % of the screen height at text-only 200 % (measured 15.5 %). The open menu is capped at the screen minus the header. `scroll-padding-top` is at least 4.5rem. (2) §6.2.1 **Bottom bar reserve in rem:** one row = 4rem kept free under the page; when the bar wraps to 2 rows (under 15em of its own font) the footer grows by 4rem more, so the last footer line and the footer colour reach above the bar. (3) §6.2.7 **Review excerpts at large text:** the 3-line clamp is lifted when the excerpt's box is narrower than 10em (< 768px), 12em (768–1023) or 17em (≥ 1024): the full text shows instead of hiding most of it; gap: at text-only 200 % from about 620 to 767px windows the clamp still applies. (4) §4.2.5: rem queries allowed when a component's contents are rem; known limit: below 1024 at 200 % the "เกี่ยวกับเรา" (#why) jump lands on the photo with its heading under the 2-row bar (Pao 2026-12-12: accept, record). At 100 % nothing moves except the 1024 header (box diff and pixel diff 0 at 390/768/1440/1920). No colour or check limit changed. |
| 1.21 | 2026-12-12 | Task P1-A1 (Pao, Phase 1 accessibility debt part 1; QA 8G F7, F8/N3, F10): new §4.2.5 **Large text — no text past its box**: at text-only 200 % (WCAG 1.4.4) no visible text runs past the screen, its own box or a clipping box, at 320–1440px (layout check "Task 9A"). (1) Every grid track is `minmax(0, …)`, never a bare `fr` or an implicit `auto` track. (2) `span.nowrap` is one atomic unit (inline-block, max 100 % wide): it moves to the next line whole as before and wraps inside, at its own word breaks, only when it alone is wider than its line; new `.nobreak` (inline `white-space: nowrap`) keeps one Thai word or a time range ("17.00–20.00 น.") whole (§4.2.3). (3) A component whose fixed parts leave its text no room switches to its stacked / fewer-column layout through a container query in **em** of its own width, with every threshold below the smallest width it has at 100 % text, so nothing changes at normal size. (4) A Thai word never breaks inside at large text either (9A thai-words). (5) Article card titles are **no longer clamped** (Pao 2026-12-11, option A): "≤ 2 lines" stays a copy rule checked at 100 % (§4.4, §15.2); the review excerpt keeps its 3-line clamp (designed truncation, full text on /reviews/). Only visible change at 100 %: at 320px the hero Saturday time "09.00–17.00 น." moves to the next line whole instead of breaking after the dash (Pao 2026-12-12). No colour, token or check limit changed. |
| 1.20 | 2026-12-11 | Task 8G/8Z (Pao): (1) §5.2.2 Hearts / sparkles: on phones the Reviews heart sits about 8px after the end of its title, like the Why star, First visit bubble and Contact pin (as built in 8G, 351afc9); only the Services sparkle stays at the header's top-right, raised. (2) §8.1, §9.1: the licence facts are real (confirmed-facts.md, Pao 2026-12-11): facility licence no. 80103008462, shown in the footer ("ใบอนุญาตประกอบกิจการสถานพยาบาล เลขที่ 80103008462", no ตัวอย่าง badge); the hero trust chip reads "ใบอนุญาตสถานพยาบาล" (the number does not fit the ≤ 18-character chip rule, §6.2.3, which is unchanged); licensee ทพญ.จิราภรณ์ พัฒนธรรมรัตน์ is recorded in §9.1 and confirmed-facts.md only — the footer still has no operator/licensee line (v1.7 kept). (3) Audience note (§12 Q6): main audience = working adults, mainly women — Pao's estimate 2026-12-11, not yet confirmed by the client; copy and photos are reviewed against it in Phase 1. No design rule, token or check limit changed. |
| 1.19 | 2026-12-01 | Task 8H (Pao 2026-12-01, answers to the three 8F questions + the phone-decoration task): (1) every service circle gets a thin peach-200 edge (`--color-border-subtle`, a 1px inset ring; circle size, icon and name unchanged) (§6.2.4, §3.2.5). (2) The Contact heading sticker is a small code-drawn **map pin** instead of the yellow tape (Contact showed two tapes; the map card keeps its tape); the heading stickers are now star, speech bubble and map pin (§5.2.2, §3.2.5). (3) Article polaroid frames and the map card stay visible at every width (§5.2.2). Phones (< 768px): the five header stickers and the review card tape now show (they were hidden on phones since Task 7F / 8A-2 / 8D), 24–28px tall (tape in proportion, 56 × 16px), same caps (max 1 per section, max 6 below the hero, max 3 per viewport); never on text, never clipped at 320px, never causing horizontal scroll (§5.2.2). The 48px distance from the orange CTA and the LINE button applies to buttons in the page flow; the fixed mobile bottom bar is covered by a new rule instead: no decoration in the bottom 88px of the viewport when its section header is scrolled to the top of the screen (§5.2.2, §6.2.1). |
| 1.18 | 2026-12-01 | Task 8F (Pao 2026-12-01 accepted the tech lead's answers to the four 8E questions; plan B T8): (1) the Services band is peach-100 (`--color-surface-soft`, was cream-100) so the scallop into Reviews reads as a shape (1.15:1 instead of 1.03:1); peach-100 never touches the apricot Why band (First visit sits between) (§3.2.5, §3.2.3). (2) The thin warm carousel bar applies from 768 to both carousels (§6.2.8 rule 9). (3) The arrow buttons sit 8px below that bar instead of overlapping its right end (§6.2.8 rule 9). (4) Review cards 2 and 3 keep no Tab stop: no change (§6.2.8 rule 5 is met by the arrows and "ดูรีวิวทั้งหมด"). Article thumbnails sit in a code-drawn polaroid frame, ±1° alternating (§5.2.2, §6.2.9, §6.2.14). The Contact map placeholder sits on a code-drawn paper card with one tape strip; the Maps link stays outside (§5.2.2, §6.2.10). Neither is an R1 header decoration. |
| 1.17 | 2026-12-01 | Task 8E (plan B T7 × 2, R3; Pao 2026-12-01 after the 8D screenshots): review card 1 holds the longest sample review (same three texts, reordered; screen-reader order = visual order), shows up to 6 lines at ≥ 1024 and carries a large faint quote mark in its empty space (§6.2.7 rule 7). At ≥ 1024 the Promotions scrollbar stays visible but thin (6px) and warm: `--color-border-strong` thumb on a `--color-surface-soft` track, 3.83:1 (§6.2.8 rule 9). Section edge shapes (R3) built: the hero's soft wave, mirrored, from Articles + Contact into the footer, and a scalloped edge between Services and Reviews; 2 different shapes on the page, all from the generated `section-edge-data.css` (§5.2.2). Footer: a hand-drawn apricot underline under the clinic name (§5.2.2). |
| 1.16 | 2026-12-01 | Task 8D (plan B T2, T3, T4, T11; Pao 2026-12-01): the First visit journey path turns warm brown `brown-500` `#9A6B47` (`--color-path`, was stone-500) with slightly bolder dots (§3.2.2, §3.2.3, §5.2.2). Reviews ≥ 1024: card 1 large on the left (5/12, as tall as cards 2 + 3 with the gap), cards 2 and 3 stacked on the right; below 1024 the carousel stays as it was (Pao); tilts −1° / +1° / −0.5° from 768 (§6.2.7). Card washi tape: a code-drawn strip on the top edge of at most 2 cards per section (Reviews: cards 1 and 3), not an R1 spot, hidden on phones (§5.2.2). Featured promotion: exactly one (card 1), 2 carousel slots wide from 768 with the horizontal anatomy, same Raised recipe, a code-drawn "โปรเด่น" ribbon (sun-400, brown-900 text); promotion badges tilt ±1° (§6.2.6, §6.2.14, §3.2.5). Tech lead's calls: the Why section gets nothing new; card 1 is the large review and the featured promotion. |
| 1.15 | 2026-12-01 | Task 8C (Pao plan B T5): a hand-drawn dotted journey path links the three First visit step numbers 1 → 2 → 3 (horizontal side by side, vertical when stacked); part of the First visit component, not an R1 decoration spot (§5.2.2). Pao 2026-11-30: the heart and sparkle stickers keep their own colours; one action orange site-wide stays. |
| 1.14 | 2026-11-30 | Task 8B-2 (Pao chose "a + b" from the 8B-1 previews): a sunny yellow `sun-400` `#FFDA5C` for small spots only (heading highlight, the three code-drawn heading stickers, Type 1 "view all" pill, promotion badges; pill hover `sun-200` `#FFE58F`), never text, never a large surface (§3.2.2, §3.2.5, §4.2.2, §5.2.2, §6.2.2, §6.2.6); a stronger action orange `flame-750` `#BF4A0A` / hover `flame-800` `#A0400C` on every main booking button site-wide, so the header and hero buttons always match (tech lead's call, §3.2.4); in the hero only, the display line `flame-600` `#DC5A10` and the blobs `peach-300` `#FFC197` (§3.2.3); one warm pastel tint per service circle instead of one shared peach-100 (§6.2.4). |
| 1.13 | 2026-11-30 | Task 8A-5 (Pao): the social-security sticker becomes Pao's kraft paper frame `sso-frame` (an AI-generated image, the only one allowed as decoration, §5.2.2) around the unchanged official logo; only the frame tilts (−1°, R2), the logo stays upright in its white window; below 1320px one row under the H1 (frame 96px, text right), from 1320px beside the eyebrow + H1 (frame 140px, text under it; not from 1280px, where the wider fallback font put the H1 on 3 lines until Kanit loaded) (§1.2.2 row 2, §6.2.14). The Thai eyebrow uses `--text-body` (17→18px) instead of `--text-sm` (§1.2.2 row 2). A Thai word that must stay whole inside body text uses U+2060 word joiners, not a `.nowrap` span (§4.2.3). |
| 1.12 | 2026-11-30 | Task 8A-4 (Pao): the hero leads with social-security dental coverage. Eyebrow "คลินิกทันตกรรมเดนเต้" (Thai, not letter-spaced) replaces "DENTE CLINIC" (§1.2.2 row 2, §4.5, §7.2); a social-security sticker with the official SSO logo sits under the H1 (background tilted −1° under R2, logo upright, §6.2.14); an opening-hours line sits above the CTAs. |
| 1.11 | 2026-11-30 | Task 8A-2 (Pao's review of 8A-1): the section-heading marker highlight is taller and stronger, an apricot-300 swipe from just below the baseline to about two thirds of the x-height (§4.2.2), so it reads as a marker, not an underline. |
| 1.10 | 2026-11-29 | Task 8A-1 (Pao): the four "view all" links use two alternating types (Type 1 soft pill, Type 2 pen link) with a shared hand-drawn arrow (§6.2.2, §4.4.2); section headings get one hand-drawn marker highlight (§4.2.2). |
| 1.9 | 2026-11-29 | Plan B 'human touch' (Pao): R1 decoration cap, R2 card tilt, R3 section edge shapes. |
| 1.8 | 2026-11-29 | Task 7L (Pao, owner's decision after seeing it on desktop): **the Why photo's top edge is straight at the section line again**. The desktop hump tried in 7J-2 (view `#top`, `--why-hump`) and its paper-layer join in 7K-2 (view `#top-back`) are removed; the photo and the paper layer start at the section line and nothing paints into the previous band (§5.2.2, §2.2 table). The edge file has two views again (`#side`, `#bottom`). The 1.6/1.7 hump notes below are history; commits e7a01f7 and b7d3564 keep the hump in git if it is ever wanted back. |
| 1.7 | 2026-11-29 | Task 7K (the clinic owner, via Pao): the footer no longer shows the operator/legal-name line ("ดำเนินการโดย …"); it keeps the clinic name and the facility licence number (§1.2 row 8, §8.1); a Facebook row (text link, no logo) sits under LINE in the footer. Task 7K-2 (§5.2.2): the paper layer's top uses its own optional view `#top-back` (same crest, a rounder shoulder that turns straight down before it meets the water edge, so the paper outline has no step at the join); a drawing without it falls back to `#top`. |
| 1.6 | 2026-11-29 | Task 7J (Pao): Why photo top edge may rise above the section line on desktop (≥ 1024) in a soft hump that rolls into the water edge (§5.2.2, §2.2 table); mask shapes are embedded as data: URIs so the page also works when opened by double-click (file://); footer menu uses the header's section targets. |
| 1.5 | 2026-11-29 | Task 7H + 7I (Pao): home section order Hero → Promotions → Why → First visit → Services → Reviews → Articles + Contact (§1.2.2); section bands alternate (§3.2.5); header menu jumps to sections; Why photo full-bleed with a soft water edge as the §5.2.2 example of an attached shape (§2.2 table, §5.2.2). |
| 1.4 | 2026-11-28 | Task 7F (Pao): one card recipe, --shadow-raised, decoration below hero (max 3), section gap 72px >= 1024. |
| 1.3 | 2026-11-28 | Task 7E-fix (Pao): free section blobs removed; blob rule tightened. |
| 1.2 | 2026-11-28 | Task 7E (Pao): W2 Apricot added as second supporting colour (§3.2.2 primitives, §3.2.5 proportion); §5.2.2 blobs allowed as background shapes in any section, never under text, max 2 per section (1 on phones); hero blob note from Task 7C-2 recorded. |
| 1.0 | 2026-11-24 | Aligned to client mockup v1: peach/cream palette rebuilt with accessible variants; sitemap and section order follow mockup; added Z-pattern, hierarchy sequence, promo semantic color, rounded heading + accent script fonts, cleanliness micro-copy, illustration/mascot standard, circle crops, promo/review cards, stars, carousel rules, articles section, outdoor-viewing note, LINE button rules, Phase 0 mockup rules, mockup audit (§13). |

---

## 1. Information Architecture (IA) & User Flow

### 1.1 Universal Standard & Rationale

- **Information scent [G]:** users click based on how well a label predicts what's behind it. Labels must be literal ("โปรโมชัน", "ติดต่อเรา"), not abstract ("Discover", "Experience").
- **Shallow hierarchy [G]:** every key task (find service → trust → contact/book) reachable within 1–2 clicks from home.
- **Above-the-fold clarity [G]:** the first viewport answers *What is this? Is it for me? What do I do next?* without scrolling — a clear value proposition, one primary CTA, and an image that sets the emotional tone.
- **Healthcare funnel [G]:** dental visitors decide on fear reduction and trust before price. Order: **Identify → Reassure → Prove → Inform → Act**, with the action always reachable (persistent CTA), not only at the bottom.
- **Mobile-first [G]:** Thai local-service traffic is predominantly mobile and hands off to LINE or phone. Exact split for Dente `[TBD - analytics]`.

### 1.2 Applied Rule for Dente Clinic

#### 1.2.1 Sitemap (follows client mockup nav, plus recommended pages)

```
/                       หน้าแรก / Home
/about/                 เกี่ยวกับเรา / About            ← mockup nav
/services/              บริการของเรา / Services          ← mockup nav
/services/[slug]/       หน้าบริการรายตัว (1 per service in §9.2)
/promotions/            โปรโมชัน / Promotions             ← mockup nav; publish only approved items (§8.1)
/reviews/               รีวิวจากผู้ใช้บริการ / Reviews     ← mockup nav; publish only per review policy (§8.1)
/articles/              บทความน่ารู้ / Articles           ← mockup section
/articles/[slug]/
/contact/               ติดต่อเรา / Contact & Directions  ← mockup nav; booking handoff lives here
/dentists/              ทีมทันตแพทย์ (recommended)        ← strong trust page; can live inside /about/
/first-visit/           มาครั้งแรก (recommended)          ← anxiety-reduction page; can live inside /about/
/faq/                   คำถามที่พบบ่อย (built, v1.30, Thai only)
/privacy/               นโยบายความเป็นส่วนตัว (PDPA)      ← required
/en/                    English home (built, v1.31)
/en/services/           English services list and one page per service (built, v1.31)
/en/contact/            English contact page (built, v1.31)
```

The mockup nav shows ~7 items; one label is not legible in the image `[TBD - confirm with designer]` (possibly a branches/locations page — add `/branches/` only if the clinic has more than one branch).

Rules:
1. **[G]** Desktop primary nav ≤ 7 items. Mobile: all items in the menu panel; LINE / call / book in the bottom action bar (§6.2.1).
2. **[G]** "จองคิว / Book" is a persistent CTA button, not a nav link.
3. **[G]** `/dentists/` and `/first-visit/` may be merged into `/about/` sections to keep the mockup nav, but the content must exist somewhere — they are the strongest anxiety reducers.
4. **[G]** Promotions and reviews are separate pages so they can be switched off or updated without touching the home page if approval status changes.
5. **[G]** Articles: launch only with at least 3 real, dentist-reviewed articles `[TBD]`. An empty or stale article section damages trust more than having none.
6. **English pages (v1.31, Pao):** home, services and contact only.
   - The English home has hero, facts, first visit, services (the same seven), reviews, questions (the eight home questions, no "see all") and contact. No promotions and no articles. English service pages have no questions.
   - Reviews are never translated: only reviews written in English are shown, as one still card, not a carousel.
   - The English menus list English pages only. A link to a Thai page is allowed only where its label says "(Thai)": dentists, reviews, privacy.
   - The language link goes to the same page in the other language; if there is none, to that language's home.
   - A page or an item is published in English only when its English is approved. If the English is not approved, the Thai site is published without /en/, without the language link and without links to it.
   - A text without an English version is left out, never replaced by Thai or by a new text.

#### 1.2.2 Home Page Section Order (Reading order = DOM order; follows mockup)

**v1.5 (Task 7H, Pao 2026-11-29) — the built order differs from the mockup table below:** Header → Hero → **Promotions** → Why Dente → First visit (3 steps) → **Services** → Reviews → Articles + Contact → Footer. Reason: prices and offers first help people decide and book. The header menu follows the page: หน้าแรก, โปรโมชัน (#promotions), เกี่ยวกับเรา (#why), บริการของเรา (#services), รีวิวจากผู้ใช้บริการ (#reviews), บทความ (#articles), ติดต่อเรา (#contact). **v1.27 (P1-A13):** the questions "คำถามที่พบบ่อย" (#faq) stand between Reviews and Articles + Contact. The table below is the mockup's order, kept for reference.

| # | Section (mockup) | Job | Required content |
|---|---|---|---|
| 1 | Header | Orientation + always-available action | Logo (mascot lockup), nav, "จองคิว" button, LINE icon button |
| 2 | Hero | Identify + first reassurance | Eyebrow "คลินิกทันตกรรมเดนเต้" (v1.12, Pao 2026-11-30; was "DENTE CLINIC"; v1.13: `--text-body` 17→18px, heading font 500, not letter-spaced), H1 (2 lines), social-security badge (v1.13: Pao's kraft paper frame `sso-frame` with the official SSO logo upright in its white window, scaled only, never cropped/recoloured/rotated, + "ประกันสังคม" / "ไม่ต้องสำรองจ่าย"; under the H1 in one row below 1320px, beside the eyebrow + H1 from 1320px; was a dashed white sticker in v1.12), sub-copy, opening-hours line (v1.12), primary CTA "จองคิวผ่าน LINE @dente" `[PH]`, secondary CTA "ดูบริการของเรา", 3 trust chips, hero photo, accent script line |
| 3 | Services | "Is it for me?" | Section title + "ดูบริการทั้งหมด"; 7 circular service items `[TBD final list]` |
| 4 | Why Dente Clinic (v1.28: heading "ที่เดนเต้มีอะไรบ้าง") | Prove + reassure | Real clinic photo, three checkable facts (v1.28, §6.2.5; was 6 reason tiles), quote + mascot |
| 5 | Promotions | Inform (offer) | 3–4 promo cards in a carousel; "ดูโปรโมชันทั้งหมด" — **approval required** |
| 6 | Reviews | Social proof | 3 review cards in a carousel; "ดูรีวิวทั้งหมด" — **review policy required** |
| 7 | Articles + Contact | Educate + act | 3 article cards (left); contact block: address, hours, phone, LINE + map (right) |
| 8 | Footer (not shown in mockup) | Compliance + utility | Clinic name, facility license no., address, contact (phone, LINE, Facebook), privacy link, nav repeat, disclaimer. v1.7: no operator/legal-name line (owner's request, Task 7K) |

**Recommended addition [G]:** a short "มาครั้งแรก ทำอะไรบ้าง" 3-step strip between §4 and §5 (or in About). The mockup currently has no section that tells a nervous first-timer what will happen.

#### 1.2.3 Service Detail Page Template

1. H1: service name + plain-language subtitle ("ขูดหินปูน — ทำความสะอาดคราบแข็งบนผิวฟัน").
2. "เหมาะกับใคร" — situations in plain words.
3. "ขั้นตอน" — numbered steps, approximate duration `[TBD]`.
4. "รู้สึกอย่างไร" — honest description of sensation (reduces fear better than "ไม่เจ็บ" and avoids exaggeration risk §8.1).
5. "ความสะอาดและการฆ่าเชื้อ" — what the clinic actually does `[TBD - must be true]`.
6. "การดูแลหลังทำ" — general guidance + disclaimer (§8.2).
7. Fee display or "ประเมินราคาหลังตรวจ" `[TBD]`.
8. Related dentist(s), FAQ, CTA block.

#### 1.2.4 Conversion Paths

```
Path A (ready):    Any page → sticky "จองคิว" / LINE → Handoff (§8.3)
Path B (anxious):  Home → Why Dente / About → Dentists → First visit → CTA
Path C (specific): Google → Service detail → FAQ/Fees → CTA
Path D (offer):    Ad/social → Promotion detail (with terms) → CTA
Path E (local):    Google Maps / "ทำฟัน ใกล้ฉัน" → Home/Contact → Directions → Call
```

All paths end in the **same** handoff component so behavior and tracking are consistent.

#### 1.2.5 Above-the-Fold Rule (mobile reference 360×640) [G]

Visible without scrolling: logo, H1, one reassurance line, primary CTA. On mobile, the hero photo moves **below** the CTA or is cropped short (4:3 or shorter). If something must go, cut the image height, never the CTA. The 3 trust chips may fall just below the fold on mobile.

### 1.3 Common Pitfalls to Avoid

- A hero carousel of rotating slides (users see slide 1 only).
- "ยินดีต้อนรับสู่ Dente Clinic" as the H1 — says nothing.
- CTA only at the bottom of long pages.
- Promotions, reviews, and articles all given equal weight to services → no hierarchy.
- Thin service pages with three sentences each.
- Nav labels that differ from page H1s (users lose their place).

---

## 2. Visual Hierarchy & Layout Principles

### 2.1 Universal Standard & Rationale

- **Hierarchy tools by strength [G]:** size → weight → color/contrast → position → whitespace. If everything is bold or orange, nothing stands out.
- **Scanning patterns [G]:**
  - **F-pattern** (NN/g eye-tracking research): on text-heavy blocks users scan the top line, then down the left edge. Response: front-load headings and first words; left-align body text.
  - **Z-pattern** (layout heuristic, not research-grade): on sparse, visual sections (hero, CTA bands) the eye moves top-left → top-right → diagonal → bottom-left → bottom-right. Response: logo/eyebrow top-left, supporting visual top-right, CTA on the return path bottom-left/bottom-right.
  - Practical rule: don't force either shape; design so **headings alone** tell the story (layer-cake scanning).
- **Proximity [G]:** spacing between groups visibly larger than within a group (≥ 2× working ratio).
- **Grid [G]:** 4 / 8 / 12 columns for mobile / tablet / desktop.
- **Content-driven breakpoints [G]:** break where the layout breaks, not per device model.

### 2.2 Applied Rule for Dente Clinic

#### 2.2.1 Spacing Scale (4px base)

| Token | Value | Typical use |
|---|---|---|
| `--space-1` | 4px | Icon ↔ label |
| `--space-2` | 8px | Inside small components, chip padding |
| `--space-3` | 12px | Label → input |
| `--space-4` | 16px | Card padding (mobile), paragraph gap |
| `--space-5` | 24px | Card padding (desktop), card gap |
| `--space-6` | 32px | Between sub-blocks |
| `--space-7` | 48px | Section padding (mobile) |
| `--space-8` | 64px | Section padding (tablet) |
| `--space-9` | 96px | Section padding (desktop) |

Section vertical padding: `--space-7` mobile → `--space-9` desktop. The mockup is visually dense between sections; in build, keep at least `--space-8` on desktop (§13). Task 7F (Pao, 2026-11-28): from 1024px the section padding is 72px (`--space-7` + `--space-5`) per side, so the gap between two sections is 144px instead of 192px; phones (48px) and 768–1023px (64px) unchanged.

#### 2.2.2 Grid & Container

| Breakpoint token | Min width | Columns | Gutter | Side margin |
|---|---|---|---|---|
| `--bp-sm` (base) | 0 | 4 | 16px | 16px |
| `--bp-md` | 768px | 8 | 24px | 32px |
| `--bp-lg` | 1024px | 12 | 24px | 48px |
| `--bp-xl` | 1280px | 12 | 32px | auto |

- Container max width **1200px**; text column max **~68ch** (§4.2).
- **[S]** CSS custom properties cannot be used in `@media` conditions. Breakpoint tokens are documented names; implement as literals or via a build tool.

#### 2.2.3 Hierarchy Sequence (per view)

Required reading order, applied to hero and every section:

```
1. Headline (H1/H2)          largest, brown-900 (accent line may be orange display)
2. Sub-copy                  body-lg, muted
3. Primary CTA               the only action-orange fill in the view
4. Secondary CTA             outline / text link
5. Trust cues                small chips with icons (license, dentists, cleanliness)
6. Decoration                script accents, blobs, hearts, mascot — lowest priority
```

Rules [G]:
1. One primary element and at most one primary CTA per section.
2. Decoration (script text, hearts, sparkles) must never sit closer to the CTA than the sub-copy does, and never overlap text.
3. Mark every wireframe block as P / S / T (primary / secondary / tertiary) before visual design.

#### 2.2.4 Section Layout Patterns (mockup → responsive)

| Section | Desktop (≥1024) | Tablet (768) | Mobile (<768) |
|---|---|---|---|
| Hero | 2 columns: text 6/12 left, photo 6/12 right (Z-pattern) | 2 columns 4/4 | 1 column: text → CTAs → chips → photo |
| Services (7 items) | 7 in one row (or 4+3) | 4 per row | 4 per row (small circles) or horizontal scroll list with visible next-item peek |
| Why Dente | photo full-bleed from the screen's left edge, full section height, soft water edge (v1.5); its top edge is straight at the section line (v1.8: the v1.6 hump was removed); v1.35: moving water edge, hours on torn strips, kids corner as a print beside them (§6.2.5) | photo on top, full width, soft wave along its bottom; facts below | photo on top, full width, soft wave along its bottom; facts below |
| Promotions | 4 cards visible, carousel controls | 2 visible | 1.15 visible (peek) |
| Reviews | 3 cards visible | 2 visible | 1.15 visible (peek) |
| Articles + Contact | 6/12 + 6/12 from 1280 (articles left); 1024–1279 stacked as on tablets (v1.23, Pao 2026-12-14). Without the articles section (v1.27) Contact takes the whole width, details and map side by side | stacked, contact first; contact details and map side by side | stacked; contact before articles |
| Footer (v1.23) | 3 columns: name + licence · contact · menu | 768–1023: name + licence across the full width on row 1; contact and menu side by side on row 2 (Pao 2026-12-14) | 1 column |

Not allowed in this phase: masonry, overlapping layered compositions that change reading order.

### 2.3 Common Pitfalls to Avoid

- Uniform spacing everywhere → groups blur.
- Centered body paragraphs longer than 2 lines.
- Text on top of busy photos or decorative blobs.
- More than one filled orange button per view.
- Unequal card heights from unequal copy → enforce copy limits (§4.4.3) and pin card CTAs to the bottom.

---

## 3. Color Theory & Brand Color System

### 3.1 Universal Standard & Rationale

- **60-30-10 [G]:** ~60% dominant neutral, ~30% secondary/supporting, ~10% accent. The accent works because it is rare.
- **Semantic roles [G]:** components use roles (`--color-action`), never hues (`--orange`).
- **Contrast [S] (WCAG 2.2):**
  - SC 1.4.3 (AA): text ≥ **4.5:1**; large text (≥ 24px regular or ≥ 18.66px bold) ≥ **3:1**. Logotypes are exempt.
  - SC 1.4.11 (AA): meaningful UI boundaries, icons, and focus indicators ≥ **3:1** against adjacent colors.
  - SC 1.4.1 (A): color is never the only signal.
- **Outdoor / low-brightness viewing [G]:** parents and older patients often read on phones outdoors or at low brightness; pale-on-pale palettes lose contrast fastest there. Treat 4.5:1 as the floor, not the target, for body text — this palette's body text is ≥ 13:1.
- **Color psychology [G]:** hue-emotion claims are not reliable science. Warmth here comes from cream/peach neutrals, photography, and illustration — not from claims about orange.

### 3.2 Applied Rule for Dente Clinic

#### 3.2.1 Source: Client Mockup v1 (sampled [C])

| Mockup role | Sampled | Problem found |
|---|---|---|
| Page background | `#FCFBF6` | ✓ |
| Hero background | `#FCF2E6` | ✓ |
| Card/review background | `#FEF7ED` | ✓ |
| Orange (CTA fill, accent text) | `#EC844F` | White text on it = **2.63:1** ✗; as text on cream = **2.54:1** ✗ (fails even large-text 3:1) |
| Body text (gray) | ≈ `#959490` | **2.93:1** on cream ✗ |
| Nav text (gray) | ≈ `#B0B0AE` | **2.17:1** on white ✗ |
| Headline dark brown | ≈ `#311700`–`#3B2314` | ✓ ~14:1 |

**Decision:** keep the client's hue family and mood; derive **accessible variants** for anything that carries text or meaning. The bright `#EC844F` stays as the brand orange for decoration and large illustration areas.

#### 3.2.2 Primitive Palette

| Primitive | Hex | Note |
|---|---|---|
| `--cream-50` | `#FCFBF6` | Page bg (from mockup) |
| `--cream-100` | `#FEF7ED` | Card / review bg (from mockup) |
| `--peach-50` | `#FCF2E6` | Hero / section tint (from mockup) |
| `--peach-100` | `#FDE7D6` | Chips, badges, soft panels |
| `--peach-200` | `#F9D2B6` | Decorative blobs, illustration fills |
| `--orange-500` | `#EC844F` | **Brand orange** (from mockup) — decoration only |
| `--orange-600` | `#D9692F` | Display text ≥ 24px only |
| `--orange-750` | `#B04E1C` | Action fill (white text) |
| `--orange-800` | `#9A4316` | Action hover; orange text at normal size |
| `--brown-900` | `#3B2314` | Primary text |
| `--brown-600` | `#6B4E3A` | Strong secondary text |
| `--stone-600` | `#6E6259` | Muted text |
| `--stone-500` | `#857264` | Input borders |
| `--gold-700` | `#B07A00` | Star rating fill |
| `--line-green` | `#06C755` | LINE brand only (§3.2.6) |
| `--apricot-100` | `#FFE0BF` | Supporting band (Why section). Text on it stays brown; never directly next to a peach-100 band. Semantic `--color-surface-apricot` |
| `--apricot-300` | `#FFBD85` | Faint halos and panels attached to an element (planned, Task 7F); no text on it. Semantic `--color-decor-apricot` (unused until 7F) |
| `--apricot-400` | `#FFA866` | Small decorative bits only; never text, never a meaningful icon (≈ 2:1 on white). Semantic `--color-chip-apricot` |
| `--sun-400` (v1.14) | `#FFDA5C` | Sunny yellow, **small spots only** (§3.2.5): heading highlight, the three code-drawn heading stickers, Type 1 "view all" pill fill, promotion badge fill. Never text (1.36:1 on white), never a large surface. Semantic `--color-heading-mark`, `--color-accent-spot` |
| `--sun-200` (v1.14) | `#FFE58F` | Paler sun: Type 1 pill hover/active fill only. Semantic `--color-highlight` |
| `--flame-600` (v1.14) | `#DC5A10` | Hero display line (H1 line 2, ≥ 34px) only. Semantic `--color-display-accent` inside `.hero` |
| `--flame-750` (v1.14) | `#BF4A0A` | Action fill, white text 5.00:1 (replaces orange-750 for `--color-action`). Semantic `--color-action` |
| `--flame-800` (v1.14) | `#A0400C` | Action hover, white text 6.49:1. Semantic `--color-action-hover` |
| `--peach-300` (v1.14) | `#FFC197` | Hero blobs only (decorative, never under text). Semantic `--color-decor-soft` inside `.hero` |
| Service tints (v1.14) | `--peach-150` `#FFDFC8` · `--honey-100` `#FFEAB0` · `--coral-100` `#FFD6C8` · `--blush-100` `#FFE3D3` · `--marigold-100` `#FFE2A8` · `--rose-100` `#FFD8E0` · `--sand-100` `#F8E2C6` | One warm pastel per service circle, in service order (§6.2.4). Semantic `--color-service-tint-1` … `-7` |

| `--brown-500` (v1.16) | `#9A6B47` | Warm brown for the First visit journey path only (non-text decoration): 4.44:1 on cream-50, 4.60:1 on white. Semantic `--color-path` until v1.33; not used since v1.34 |

`--orange-750` stays in the palette (Option B history, §3.2.4) but no semantic token points at it since v1.14.

#### 3.2.3 Semantic Tokens & Computed Contrast [C]

Contrast measured against: cream `#FCFBF6` / hero `#FCF2E6` / card `#FEF7ED` / white / peach-100 `#FDE7D6`.

| Role token | → Primitive | cream | hero | card | white | peach-100 | Allowed use |
|---|---|---|---|---|---|---|---|
| `--color-bg` | cream-50 | — | | | | | Page bg |
| `--color-surface` | `#FFFFFF` | | | | | | Cards, forms, header |
| `--color-surface-warm` | cream-100 | | | | | | Review cards, alt sections |
| `--color-surface-tint` | peach-50 | | | | | | Hero, highlighted sections |
| `--color-surface-soft` | peach-100 | | | | | | Chips, badges; v1.18: the Services band (§3.2.5) and the carousel bar track (§6.2.8) |
| `--color-text` | brown-900 | 14.11 | 13.21 | 13.74 | 14.62 | 12.24 | All body & headings |
| `--color-text-strong-2` | brown-600 | 7.30 | 6.84 | 7.11 | 7.56 | 6.33 | Sub-headings, labels |
| `--color-text-muted` | stone-600 | 5.70 | 5.34 | 5.55 | 5.91 | 4.95 | Sub-copy, captions, nav |
| `--color-text-accent` | orange-800 | 6.36 | 5.95 | 6.19 | 6.59 | 5.51 | Orange text at any size: prices, section titles, links |
| `--color-display-accent` | orange-600 | 3.37 | 3.16 | 3.28 | 3.49 | **2.92 ✗** | Orange headline line ≥ 24px; **not** on peach-100 |
| `--color-display-accent` inside `.hero` (v1.14) | flame-600 | 3.68 | 3.44 | 3.58 | 3.81 | 3.19 | Hero H1 line 2 only (≥ 34px, large text ≥ 3:1) on the peach-50 hero |
| `--color-action` | flame-750 (v1.14; was orange-750) | — | | | | | Primary button fill, every booking button site-wide |
| `--color-on-action` | `#FFFFFF` | white on action = **5.00** ✓ (v1.14; was 5.31 on orange-750) | | | | | Button text |
| `--color-action-hover` | flame-800 (v1.14; was orange-800) | white on hover = **6.49** ✓ (was 6.59) | | | | | Hover/pressed |
| `--color-heading-mark` (v1.14) | sun-400 | brown-900 text on it = **10.75** ✓ | | | | | Heading marker highlight (§4.2.2) |
| `--color-accent-spot` (v1.14) | sun-400 | orange-800 text on it = **4.84** ✓; focus ring brown-900 next to it 10.75 | | | | | Type 1 pill fill, promotion badge fill, heading sticker fill. Never text |
| `--color-path` (v1.16; v1.34 brown-600) | brown-600 | **7.30** (non-text ≥ 3 ✓) | | | 7.56 | | First visit journey path dots and arrow only; 6.07 / 5.45 / 4.80 on the three step cards. Not text |
| `--color-highlight` (v1.14) | sun-200 | orange-800 text on it = **5.29** ✓; brown-900 11.73 | | | | | Type 1 pill hover/active |
| `--color-service-tint-1…7` (v1.14) | peach-150, honey-100, coral-100, blush-100, marigold-100, rose-100, sand-100 | orange-800 icon on them = **5.22 / 5.53 / 4.93 / 5.39 / 5.24 / 5.07 / 5.23** ✓ (non-text ≥ 3:1) | | | | | Service circles, one per service in order |
| `--color-brand-decor` | orange-500 | 2.54 | | | | | Illustrations, blobs, hearts, icon backgrounds — **never text, never sole meaning** |
| `--color-border-strong` | stone-500 | 4.42 | 4.14 | 4.30 | 4.58 | 3.83 | Input borders, outline buttons (≥3:1 ✓) |
| `--color-border-subtle` | peach-200 | 1.36 | | | | | Decorative dividers only |
| `--color-focus` | brown-900 | 14.11 | 13.21 | | | | Focus ring (2px offset so it sits on background, not on the button) |
| `--color-rating` | gold-700 | 3.60 | 3.37 | 3.51 | 3.73 | 3.12 | Star fill (non-text ≥3:1 ✓); always paired with text score |
| `--color-success` | `#2E6B3F` | 6.16 | 5.77 | 6.00 | 6.38 | 5.34 | Confirmations |
| `--color-warning` | `#8A5A00` | — | | | | | Notices (≥5:1 on light surfaces) |
| `--color-error` | `#B3261E` | 6.31 | 5.91 | 6.14 | 6.54 | 5.47 | Errors (always + icon + text) |
| `--color-info` | `#1F5A85` | 7.09 | 6.64 | 6.90 | 7.34 | 6.15 | Info notes |
| `--color-promo` | orange-800 on sun-400 (v1.14; was on peach-100, 5.51) | — | | | | 4.84 on sun-400 | Promo badge ("โปรโมชัน", "ถึง 31 ธ.ค." `[PH]`) + gift icon |

**Computed rules [C]:**
1. `--color-display-accent` is for large headline text on cream/hero/white only. On peach-100 it fails.
2. `--color-brand-decor` (the client's bright orange) never carries text or the only meaning of an icon.
3. Outline buttons use `--color-border-strong` or `--color-text-accent` for the border; a pale orange border (as in the mockup) fails 3:1.
4. Error (red) and action (orange) are close in hue → errors always carry an icon + text (also SC 1.4.1).

#### 3.2.4 CTA Color — Two Approved Options

The client's bright orange with white text fails contrast. Pick one `[TBD - confirm with client]`:

| Option | Button fill | Text | Contrast [C] | Looks like the mockup? |
|---|---|---|---|---|
| **B (default in tokens)** | `#B04E1C` (deeper orange) | White | 5.31 ✓ | Same layout and white text; orange is deeper/terracotta |
| **A** | `#EC844F` (client's exact orange) | Brown-900 `#3B2314` | 5.56 ✓ | Exact orange; text becomes dark brown |

Both pass. Option B keeps white text; Option A keeps the exact hue. Switching between them is a token change only.

**v1.14 (Task 8B-2):** Option B's fill is now the stronger `flame-750` `#BF4A0A` (white 5.00:1), hover `flame-800` `#A0400C` (6.49:1). **One action orange site-wide**: header, hero, mobile action bar and every other `--color-action` user share it, so the header and hero buttons never show two different oranges (tech lead's call; Pao may override). `?cta=a` (Option A) is unchanged.

#### 3.2.5 Proportion (60-30-10 applied)

- **60%** — cream-50, white, cream-100 (backgrounds, cards).
- **30%** — peach-50 / peach-100 / peach-200 tints + apricot-100 / apricot-300 tints (hero, section bands, chips, blobs) + brown text mass. Bigger area = paler. apricot-400 is for small decorative bits only, and its chroma stays ≤ the CTA's (the action orange stays the most saturated colour on screen).
- **Section bands (v1.5, Task 7H):** bands alternate down the home page, no new colour: hero peach-50 → promotions cream-50 → Why apricot-100 → first visit cream-50 → services cream-100 → reviews cream-50 → articles + contact cream-100 → footer peach-50. No two neighbouring bands match; apricot never touches peach-100. **v1.18 (Task 8F, Pao 2026-12-01):** services is **peach-100** (`--color-surface-soft`), not cream-100, so the scalloped edge into Reviews (cream-50) reads as a shape (1.15:1; cream-100/cream-50 was 1.03:1). Its neighbours are First visit and Reviews (both cream-50), so peach-100 still never touches the apricot Why band. All Services text stays ≥ 4.95:1 on it (muted text is the lowest) and the service icons ≥ 4.93:1 on their own tints. The pale service tints (peach-150, blush-100) differ from peach-100 by only 1.02–1.06:1; the circles carry no meaning of their own (icon and name do). v1.19: each circle now has a thin peach-200 edge (§6.2.4), 1.18:1 against the band. **v1.27 (P1-A13):** the questions band between Reviews (cream-50) and Articles + Contact (cream-100) is **peach-50** (`--color-surface-tint`), the colour of the hero and the footer; it touches neither. Without a Reviews section the Services scallop takes peach-50. **v1.33 (P1-A19):** without First visit, Services stands directly under the apricot Why band and is peach-50, or cream-100 where the peach-50 questions follow it.
- **Yellow accent spots (v1.14, exception to "the action orange stays the most saturated colour"):** `sun-400` is allowed for small spots only: the heading marker highlight, the code-drawn heading stickers (v1.28: two, speech bubble and map pin; the star is gone), the Type 1 "view all" pill and the promotion badges (pill hover `sun-200`); v1.16: also the "โปรเด่น" ribbon on the featured promotion (brown-900 text on it, 10.75:1; smaller than a promotion badge). Never text colour; only these listed spots carry it, and nothing else larger than a promotion badge (the Type 1 pill is the largest yellow surface); never a band or card. Stickers keep R1's 48px distance from the orange CTA and the LINE button, so the action orange stays the strongest colour next to any button.
- **Service tints (v1.14):** each service circle has its own warm pastel (§3.2.2), all in the peach/honey/rose family, same lightness band as peach-100.
- **10%** — action orange: "จองคิว" buttons and the single most important action per view. Brand-decor orange in illustrations counts toward this 10%; if a section has lots of orange decoration, reduce it so the CTA still stands out.

#### 3.2.6 LINE Button Color [V]

- LINE's official brand color is LINE green `#06C755` [V]. For the LINE Login button, LINE's guideline allows only that base color with white font/logo, and defined hover/press overlays [V]. Treat LINE colors as **LINE's brand, not ours**: don't recolor the LINE logo to match the peach palette.
- White on `#06C755` is 2.26:1 [C]. The LINE logo itself is a logotype (exempt from SC 1.4.3 [S]), but any **text label** we add (e.g., "เพิ่มเพื่อน LINE") must not be white-on-green. Rule: LINE icon button with an accessible name (`aria-label="แชท LINE @dente"` `[PH]`) and, where space allows, a visible text label in `--color-text` next to it — or use the primary orange CTA with a LINE icon (as in the mockup hero).
- Use the official Add Friend button/link from LINE Official Account Manager where applicable, and follow LINE's usage guidelines.

#### 3.2.7 Dark Mode

Not in scope. Tokens are structured so `[data-theme="dark"]` can be added later without editing components.

### 3.3 Common Pitfalls to Avoid

- Pale-on-pale: light gray or light orange text on cream (the mockup's main accessibility gap).
- Using orange for headings, badges, icons, prices, *and* buttons → the CTA disappears.
- Gradient or photo-backed buttons where text contrast fails at one end.
- Stars or red/green as the only signal.
- Recoloring third-party logos (LINE, Google, Facebook) to fit the palette.

---

## 4. Typography & Micro-Copy

### 4.1 Universal Standard & Rationale

- **Type scale [G]:** modular ratio ~1.25; fluid sizes with `clamp()` [S].
- **Measure [G]:** ~45–75 characters per line for Latin; ~60–70ch target. Thai has no spaces, so `ch` is approximate; check visually.
- **Line height [G]:** Latin body ~1.5. **Thai needs more** (stacked vowels and tone marks): ~1.6–1.8 for body. Headings must not clip tone marks.
- **Resize & spacing [S]:** SC 1.4.4 Resize Text (200% zoom usable); SC 1.4.12 Text Spacing (layout survives user overrides). Use relative units; no fixed-height text boxes.
- **Language [S]:** `<html lang="th">`; `lang="en"` on English fragments (SC 3.1.1/3.1.2) — affects line breaking, font fallback, and screen-reader voice.

### 4.2 Applied Rule for Dente Clinic

#### 4.2.1 Font Roles (3 roles, max 3 families)

The mockup uses a heavy, soft/rounded Thai headline, a clean body, and handwritten accents ("Your Smile Our Care", "รอยยิ้มเล็กๆ ของคุณ…"). The system keeps all three, with strict limits.

| Role | Purpose | Candidates (Thai + Latin, distributed under SIL OFL per Google Fonts — confirm at implementation) | Rule |
|---|---|---|---|
| `--font-heading` | H1–H3, nav, buttons | **Mitr** (soft, rounded terminals) · **Prompt** (geometric, friendly) · **Kanit** (strong, closest to mockup weight) | Loopless OK at ≥ 18px; weights 500–600 |
| `--font-body` | Paragraphs, labels, forms | **Noto Sans Thai Looped** · **IBM Plex Sans Thai Looped** · **Sarabun** | **Looped** Thai for body (easier for older readers and children's parents reading fast); weights 400/500 |
| `--font-accent` | Decorative script phrases only | **Mali** · **Itim** · **Sriracha** (handwritten, Thai + Latin in one family) | See accent rules below |

Final picks `[TBD - designer/client]`. Requirement: heading and body families must have harmonized x-height; test with "ฟั่น ญี่ปุ่น ปุ๋ย" for tone-mark clipping.

**Font files (v1.32, P1-A18):** Kanit 500/600, Noto Sans Thai Looped 400/500 and Mali 400 come from `assets/fonts/` (Thai and Latin files apart, `unicode-range`, `swap`), with their licences beside them; no page asks another host for anything. `assets/css/fonts.css` also has fallback faces per family for Windows, Android and Apple (`size-adjust` and line metrics of the real font), so the text does not move when the font arrives. The Apple Thai width is not measured yet (no Apple device): it stands at 100 %.

**Accent-font rules [G]:**
1. Max **one** accent phrase per viewport.
2. Size ≥ 20px; color `--color-text-accent` (≥ 4.5:1) or `--color-display-accent` only if ≥ 24px.
3. Never for essential information, prices, CTAs, nav, or form labels.
4. Rotated text ≤ 6°; must not overlap photos' faces or other text.
5. If the phrase duplicates nearby content, it may be marked `aria-hidden="true"`; otherwise it stays as normal readable text.

#### 4.2.2 Type Scale Tokens (ratio ≈ 1.25, fluid)

| Token | Mobile → Desktop | Line-height (TH) | Weight | Family | Use |
|---|---|---|---|---|---|
| `--text-display` | 34px → 52px | 1.25 | 600 | heading | Hero H1 |
| `--text-h2` | 26px → 34px | 1.3 | 600 | heading | Section titles |
| `--text-h3` | 20px → 22px | 1.4 | 600 | heading | Card titles |
| `--text-body-lg` | 18px → 19px | 1.75 | 400 | body | Hero sub-copy, intros |
| `--text-body` | 17px → 18px | 1.7 | 400 | body | Default body |
| `--text-sm` | 15px | 1.6 | 400 | body | Captions, meta, card descriptions |
| `--text-label` | 16px | 1.4 | 500 | heading | Buttons, chips, nav |
| `--text-accent` | 20px → 26px | 1.4 | 400 | accent | Script phrases |
| `--text-price` | 24px → 28px | 1.2 | 600 | heading | Promo prices (tabular numerals if available) |

- **[G]** Thai body minimum **17px**; nothing readable below **15px** (the mockup's card and review text appears ~11–12px — too small; §13).
- Sizes in `rem`; `max-inline-size: 68ch` on text blocks.
- Section title + subtitle pattern (from mockup): H2 in `--color-text-accent` or `--color-text` + one-line subtitle in `--text-sm` `--color-text-muted`.
- **Decoration per section heading (v1.28, Pao): at most one.** Marker highlight: Promotions, Services, Reviews. Sticker: First visit, Contact (§5.2.2). None: the facts, Questions, Articles. No line icon before a home section heading. A removed decoration is not replaced by another.
- Section headings (v1.10, Pao; which headings: the rule above): one hand-drawn marker highlight per heading, a sun-400 swipe (v1.14, `--color-heading-mark`; was apricot-300; brown-900 text on it 10.75:1) from just below the baseline to about two thirds of the x-height of one key word or short phrase (slightly uneven edges), drawn in CSS/SVG behind the text; Thai upper vowels and tone marks stay on the plain background; text contrast ≥ 4.5:1 on top of it; not counted as a decoration spot under R1; removed in forced colours and print.

#### 4.2.3 Thai Line Breaking [S/G]

- Browsers use dictionary breaking for Thai when `lang="th"` is set. **Never** `word-break: break-all` on Thai.
- Keep brand names, prices, phone numbers, and LINE IDs unbroken: `<span class="nowrap">`.
- Use `<wbr>` for unnatural breaks in long headings; QA on iOS Safari and Android Chrome.
- (v1.13, Pao) A single Thai word inside running body text that must not break (e.g. "ใช้สิทธิได้" in the hero lead) is joined with invisible WORD JOINER characters (U+2060) between its syllables instead of a `.nowrap` span: a span splits the paragraph into separate text nodes, and the web-font swap can then move the text after it a whole line (hero layout shift 0.067 at 1024px in Task 8A-5). `.nowrap` stays the rule for brand names, prices, phone numbers, LINE IDs and short headings.
- (v1.21, P1-A1) `span.nowrap` is an atomic unit (`display: inline-block; max-inline-size: 100%`), not plain `white-space: nowrap`: while it fits its line it behaves exactly as before; when the unit alone is wider than its line (large text) it wraps inside at its own word breaks instead of running out of its box. Links (`a.nowrap`) keep strict nowrap.
- (v1.21, P1-A1) `.nobreak` (inline, `white-space: nowrap`, no box of its own) keeps **one** Thai word or one time range whole, e.g. "ประกันสังคม", "ทันตกรรม", "เดนเต้", "ค่าใช้จ่าย", "17.00–20.00 น." — words Chrome's dictionary can split (F4 "ทันตกรรมความ / งาม"). Only for units shorter than any line they can sit on at text-only 200 %; a longer phrase uses `.nowrap`. Text content never changes.

#### 4.2.4 Numbers, Dates, Currency, Spelling [G]

- Arabic numerals for prices, times, phones.
- Price format: `39,999 บาท` (as in mockup) or `฿39,999` — pick one site-wide `[TBD]`.
- Times: 24-hour `09:00–19:00`. English pages (v1.31): 12-hour, `5:00 pm–8:00 pm`.
- English pages (v1.31): a word wider than its line at text-only 200 % breaks inside the word (`overflow-wrap: break-word`), and a time range may wrap at its spaces. Type is not made smaller. Beside the kids photo a long word goes under the photo instead.
- Year system (พ.ศ. vs ค.ศ.) in Thai copy `[TBD]`; be consistent.
- **Spelling:** use the Royal Institute spelling **"โปรโมชัน"** (no tone mark), not "โปรโมชั่น" as in the mockup. Keep a project glossary (§4.4.5).
- **Whole Thai words at line ends (v1.33, P1-A19):** browsers find Thai words with a dictionary and cut the ones it lacks (ฟลู|ออไรด์, กรอก|ระดูก). The build keeps the words listed in `build/units.mjs` (`KEEP_WORDS`) whole in running text; add a word there when a new text brings one (`p1-a19-breaks.playwright.js` lists every break). Between words, compounds included, a line may break.

#### 4.2.5 Large Text — No Text Past Its Box [S] (v1.21, P1-A1)

- **Rule:** at text-only 200 % (root font size doubled, page width unchanged; WCAG 1.4.4, §15 "Text resize") no visible text may pass the right edge of the screen, the content box of its own box, the border box of any box it sits in, or be cut by an `overflow: hidden/clip` box; a Thai word never breaks inside. Checked at 320, 360, 390 (phones), 768, 1024 and 1440px by layout check "Task 9A". Carousel tracks are scrollers (exempt), but text inside a card must fit the card. The review excerpt's 3-line clamp is designed truncation (§15.2), checked sideways only; v1.22: at large text it is lifted (§6.2.7). v1.22 (P1-A2): the sticky header and the bottom bar are part of the check (header ≤ 20 % of the screen height, nav or menu button fits, logo and "จองคิว" ≥ 44px, no focused element hidden behind the header after Tab or an anchor jump, last footer line above the bar).
- **How:** (1) grid tracks always `minmax(0, …)` (a bare `1fr` or an implicit `auto` track grows to its longest word); (2) no-wrap units as §4.2.3; (3) a component with fixed parts (image or number columns in rem, a set number of columns) switches to its stacked / fewer-column layout through a **container query in em** of its own width, so the switch follows the visitor's text size, not only the screen. Every threshold sits below the smallest width the component has at 100 % text: at normal size nothing moves (box diff). Decorative icons beside a heading or the hours may step aside at large text, as below 360px (§5.2.2). A very large single word (hero H1 "ประกันสังคม") caps the display size at a share of its column (`min(token, 18.5cqi)`), never below what 100 % text already uses. v1.22: a component whose contents are all rem-sized (the header: label text, paddings, logo) queries its width in **rem**, since em of its own smaller font would switch too early; the same rule holds (threshold below its 100 % width, except where Pao approved a change, §6.2.1). A fixed full-width bar may switch the page reserve with a viewport step (`clamp(0px, (15 × font − 100vw) × 1000, 4rem)`) that mirrors its own em query.
- **Known limit (v1.22, Pao 2026-12-12):** below 1024px at text-only 200 % the "เกี่ยวกับเรา" (#why) anchor jump lands on the Why photo, with the section heading under the 2-row bottom bar; the heading is one scroll away. Accepted, no design change.
- **Where containers may sit:** never on `<body>` or `<html>` (containment there stops the body background reaching the canvas), and not on a box that holds photos at a fractional position if a plainer host exists (the photos are resampled half a pixel off). Not on a scroller's item (it shrinks below its flex basis).
- **Limit of the check:** Chromium text-only zoom is an emulation. Android's system font size scales text through the browser's own text-scaling setting and may also change line heights, the viewport and form controls; test on a real phone (§15).

### 4.3 Micro-Copy Governance — Universal Standard & Rationale

- **Plain language [G]:** short sentences, common words; every medical term paired with a plain explanation.
- **Specific over soothing [G]:** a checkable behavior ("อธิบายทุกขั้นตอนก่อนเริ่ม") reassures more than an instruction to feel calm ("ไม่ต้องกังวล") and avoids exaggeration claims (§8.1).
- **CTA = verb + outcome [G].**
- **Errors identify + suggest [S]:** SC 3.3.1 / 3.3.3.
- **Link purpose [S]:** SC 2.4.4 — "ดูทั้งหมด" alone is ambiguous when several exist on a page; give context (visible or via accessible name).

### 4.4 Applied Micro-Copy Rules for Dente Clinic

#### 4.4.1 Voice

| We are | We are not |
|---|---|
| Warm, calm, clear, polite | Salesy, hype, slang |
| Specific about what happens | Vague ("ประสบการณ์ที่ดีที่สุด") |
| Honest about sensation and cost | Promising outcomes ("หายขาด", "ไม่เจ็บแน่นอน") |

Politeness particle (ค่ะ / ครับ / neutral) `[TBD]`. Recommendation [G]: neutral UI labels; polite particle in conversational copy (FAQ, first visit, reviews intro).

#### 4.4.2 CTA Lexicon

| Context | Thai | English | Note |
|---|---|---|---|
| Primary (hero, mockup) | จองคิวผ่าน LINE @dente `[PH]` | Book via LINE | If staff confirm manually, consider "นัดหมายผ่าน LINE" (honest about request vs. booking) |
| Header button | จองคิว | Book | Same destination as primary |
| Call | โทรหาคลินิก | Call the clinic | Show number as text |
| Directions | ดูเส้นทาง | Get directions | Opens maps |
| Secondary | ดูบริการของเรา | See our services | Outline style |
| Section "see all" | ดูบริการทั้งหมด / ดูโปรโมชันทั้งหมด / ดูรีวิวทั้งหมด / ดูคำถามทั้งหมด (v1.30) / ดูบทความทั้งหมด | — | Always include the object. 'View all' links (v1.10, Pao): two types, alternating in page order: Type 1 soft pill (v1.14: sun-400 yellow fill, §6.2.2; was peach fill; no border) for Promotions and Reviews; Type 2 pen link (text with a hand-drawn wavy underline) for Services, Questions (v1.30, under the list) and Articles. Both share the 'ดู…ทั้งหมด' label pattern, the same hand-drawn arrow (aria-hidden), the same position, a ≥ 44px target and a visible focus ring, and never use the main CTA colour. In forced colours both show as a normal underlined link. |
| Promo card | ดูเงื่อนไข | See conditions | The card's only link (v1.26). Card button "ดูเงื่อนไข" needs accessible name with promo title |
| First visit | มาครั้งแรก ทำอะไรบ้าง | Your first visit | Anxiety path |

Banned [G]: "คลิกที่นี่", "Submit", "ส่ง" alone, "อ่านเพิ่มเติม"/"Learn more" without object.

#### 4.4.3 Length Limits [G]

| Element | Limit |
|---|---|
| H1 | ≤ 2 lines mobile (mockup: "รอยยิ้มที่ดี / เริ่มต้นจากความใส่ใจ" ✓) |
| Hero sub-copy | ≤ 3 lines desktop, ≤ 4 mobile |
| Trust chip | ≤ 18 Thai characters |
| Service item label | 1 line title + ≤ 2 lines description (~40 chars) |
| Home fact (v1.28; was Why-Dente tile) | heading + one sentence |
| Promo card | Title 1 line; price 1 line; end date 1 line; terms link; v1.29: condition 1 line under the price, when the promotion has one |
| Review quote | ≤ 3 lines on card (full text on /reviews/) |
| Article card title | ≤ 2 lines |
| Button | ≤ 20 Thai characters |

#### 4.4.4 Reassurance Copy Library (anxiety topics)

Write only what is true for Dente `[TBD - confirm each practice]`. Patterns:

| Concern | Pattern (fill with real practice) | Avoid |
|---|---|---|
| Pain | "ทันตแพทย์จะอธิบายและถามความรู้สึกเป็นระยะ ยกมือได้ทุกเมื่อถ้าต้องการพัก" | "ไม่เจ็บเลย", "ไม่เจ็บ 100%" |
| Cleanliness | "ฆ่าเชื้ออุปกรณ์ด้วย {วิธี [TBD]} และใช้อุปกรณ์แบบใช้ครั้งเดียวสำหรับ {รายการ [TBD]}" | "สะอาดที่สุด", "ปลอดเชื้อ 100%" |
| Cost | "แจ้งค่าใช้จ่ายโดยประมาณก่อนเริ่มรักษาทุกครั้ง" | "ถูกที่สุด" |
| Children | "ให้เวลาเด็กทำความคุ้นเคยกับห้องและอุปกรณ์ก่อนเริ่ม" `[TBD]` | "เด็กไม่ร้องแน่นอน" |
| Time | "การตรวจครั้งแรกใช้เวลาประมาณ {X [TBD]} นาที" | — |
| Starting price | "เริ่มต้น {ราคา} บาท — ราคาจริงขึ้นอยู่กับผลตรวจ" (only if approved, §8.1) | Price without condition |

#### 4.4.5 Glossary (consistent terms)

| Use | Don't use |
|---|---|
| โปรโมชัน | โปรโมชั่น, โปรฯ |
| ทันตแพทย์ / ทพ. / ทพญ. | หมอฟัน (OK only in casual FAQ) |
| จัดฟัน | ดัดฟัน |
| รากฟันเทียม | ฝังรากฟัน (pick one; confirm with dentists `[TBD]`) |
| จัดฟันใส | (brand names of aligners only if the clinic uses them `[TBD]`) |
| ขูดหินปูน | — |
| ผู้ใช้บริการ / คนไข้ | ลูกค้า (avoid in clinical context) — `[TBD owner preference]` |

#### 4.4.6 State Messages

| State | Thai | English |
|---|---|---|
| Required field | กรุณากรอก{ชื่อช่อง} | Please enter your {field} |
| Invalid phone | เบอร์โทรควรมี 9–10 หลัก เช่น 08X-XXX-XXXX | Phone number should have 9–10 digits |
| Sending | กำลังส่งข้อมูล… | Sending… |
| Success | ได้รับข้อมูลแล้ว ทางคลินิกจะติดต่อกลับภายใน {เวลา [TBD]} | We'll contact you within {time} |
| Failure | ส่งไม่สำเร็จ กรุณาลองใหม่ หรือทัก LINE @dente `[PH]` / โทร {เบอร์ [TBD]} | Couldn't send. Try again, LINE, or call |
| Empty list | ยังไม่มีข้อมูลในส่วนนี้ | Nothing here yet |
| Expired promo | โปรโมชันนี้สิ้นสุดแล้ว ดูโปรโมชันอื่น | This promotion has ended |

Failure messages always give a fallback channel.

### 4.5 Common Pitfalls to Avoid

- Thai body at 12–14px or line-height < 1.5 → clipped marks, tiring text.
- Script font used for anything the user must read to act.
- More than 3 font families.
- ALL-CAPS English next to Thai at the same size (weight imbalance); the "DENTE CLINIC" eyebrow is fine if letter-spaced and small. Thai text is never letter-spaced (it pulls vowels and tone marks off their letters); the v1.12 Thai eyebrow has no tracking.
- Machine-translated English.
- Placeholder text as the only form label (SC 3.3.2).

---

## 5. Art Direction & Media Standards

### 5.1 Universal Standard & Rationale

- **Mood consistency [G]:** one lighting temperature, one color grade, one illustration style. Mixed styles read as untrustworthy.
- **Authenticity in healthcare [G]:** real rooms and real staff build more trust than stock or AI models — and images of equipment or staff the clinic doesn't have conflict with Thai advertising rules (§8.1).
- **Image performance [S/V]:** the hero image is usually the LCP element (good ≤ 2.5s, §7.5). Use AVIF/WebP via `<picture>`, explicit `width`/`height` or `aspect-ratio` to prevent CLS.
- **Text alternatives [S]:** SC 1.1.1 — informative images get purposeful `alt`; decorative images `alt=""`.

### 5.2 Applied Rule for Dente Clinic

#### 5.2.1 Photography Mood Brief (matches mockup)

| Attribute | Direction |
|---|---|
| Light | Soft, warm daylight; slightly overexposed whites; no blue clinical cast |
| Grade | Warm, low contrast, lifted shadows, peach-cream highlights to sit on `--peach-50` |
| Subjects | Families, children, adults — relaxed; dentist explaining; real Dente interior |
| Expression | Natural smiles, not exaggerated "perfect teeth" closeups |
| Avoid | Needles, drill closeups, instruments in open mouths, blood, extreme macro teeth |
| Hero | Single subject, face in upper-right area, clean background that fades into peach (as mockup) |

**Mockup-phase imagery:** AI-generated or stock images are acceptable as `[PH]` in Phase 0. Before launch, replace with real clinic photography `[TBD - photoshoot]`, or use stock only for generic lifestyle shots that don't imply Dente's staff, patients, or equipment.

**Children in photos [G]:** use only images with documented model release from a parent/guardian. Never present a model child as a Dente patient.

#### 5.2.2 Illustration & Mascot Standard

**v1.34:** the limits of this table (number and size of decorations, "small spots only", tilt, shadow layers) do not apply to a Phase 2 piece (dentists page, 3D models, games, service drawings). They stay for the plain sections around it.

The mockup uses a tooth mascot with a crown (logo + "Why Dente" section), hearts, sparkles, and blob shapes.

| Element | Rule |
|---|---|
| Hero photo (v1.33) | Chosen in `content/clinic.json` `hero_photo`: a cut-out on the peach shape, or a rectangular 4:3 photo with rounded corners standing above the wave, then without the heart, which would cover it. Steps: `for-claude/hero-swap-checklist.md`. |
| Mascot (tooth + crown) | Brand asset; supplied as SVG `[TBD - logo files]`. Use max once per section, max twice per page outside the logo. Never alters expression to show pain/fear. Fixed poses library `[TBD]`. |
| Line style | One stroke weight family (e.g., 2px at 24px icon scale), rounded caps/joins, matching the mascot outline |
| Fill palette | `--peach-200`, `--orange-500`, `--cream-50`, `--brown-900` outlines only. v1.14: the three code-drawn heading stickers (star, bubble, tape) are filled `sun-400` (`--color-accent-spot`, was apricot-300) with the `--color-text-accent` outline; the heart and sparkle files are images and keep their own colours; hero blobs use `peach-300` (`--color-decor-soft` inside `.hero`, was peach-200). |
| Hearts / sparkles | **v1.28 (Pao, Task 7b) — what is left:** one heart in the hero (upper left of the photo; the second heart and the sparkle are gone) and two header stickers, the speech bubble (First visit) and the map pin (Contact). The Why star, the Services sparkle and the Reviews heart are gone. Max 2 spots below the hero. The size, distance, print and forced-colour rules below still hold for these. **Before v1.28:** Decorative only, `aria-hidden="true"`, max 3 per viewport, never on top of text or faces. Below the hero (Task 7F, raised in v1.9 by Pao): section-header decorations (stars, bubbles, tape; simple shapes drawn in code or the existing heart/sparkle files, never AI-generated images) max 6 spots on the whole page and max 1 per section, next to section headers, never on text, never within 48px of the orange CTA or the LINE button, decorative only (aria-hidden), hidden in forced colours. **v1.19 (Task 8H, Pao 2026-12-01):** the header stickers are star (Why), speech bubble (First visit) and **map pin** (Contact; it replaces the yellow tape sticker, so Contact no longer shows two tapes), plus the sparkle (Services) and heart (Reviews) files. **Phones (< 768px):** the header stickers show at every width (this replaces the Task 7F / 8A-2 "hidden on phones" rule), scaled to **24–28px tall** (star 26 × 26, bubble 31 × 26, pin 22 × 27, sparkle 22 wide, heart 26 wide); still max 1 per section, max 6 below the hero, max 3 decorations per viewport (hero hearts, header stickers, card tape and the map card tape counted together), never on text, the heading, a "ดู…ทั้งหมด" link or a button (≥ 4px), never clipped at 320px and never causing horizontal scroll. On phones the Why, First visit and Contact stickers and (v1.20, as built in 8G) the Reviews heart follow the end of the heading text, about 8px after it (one line at 320–767px); the Services sparkle sits at the top-right corner of its header, raised above the title row, since from about 400px its "ตัวอย่าง" badge joins the title line. **48px rule, scope (v1.19):** the 48px distance from the orange CTA and the LINE button applies to buttons in the page flow. The fixed mobile bottom bar (§6.2.1) floats over every section while scrolling, so it is excluded; instead **no decoration may sit in the bottom 88px of the viewport when its section header is scrolled to the top of the screen** (just below the sticky header), so in normal reading it is never hidden under the bar. Forced colours and print: hidden at every width. |
| AI-generated images (v1.13) | Allowed ONLY for the social-security frame `sso-frame` (Pao 2026-11-30), a kraft paper frame around the unchanged official logo (source `for-claude/reference/sso-frame-kraft.png`; the derived `assets/img/sso-frame*.webp` have the inner window filled white). Every other decoration stays code-drawn or an existing file. |
| Blobs | Background shapes behind photos. Outside the hero, a background shape is allowed only if it is attached to one named element (a halo behind a photo circle, a panel behind a card row), rounded on every visible side (no straight visible edge), and clear of the hero curve and of section boundaries. No free-floating blobs at section corners or edges (Task 7E-fix, Pao 2026-11-28). **Never under text** at any width. Max 2 per section (≥ 768px), max 1 on phones (< 768px). Fill: peach-200 or apricot-300, lightened so they read faint. Decorative only (pseudo-elements, no pointer events), hidden in forced colours. Hero (Task 7C-2, Pao 2026-11-28): main blob behind the photo + left and corner blobs, same never-under-text rule. **v1.35: the edge of the clinic photo is now a moving polygon without droplets, §6.2.5 rule 5; what follows describes the frozen Phase 0 page.** **Example of an attached shape (v1.5, Task 7I): the Why photo edge** — the photo itself carries the shape (CSS mask from ONE replaceable file, `assets/img/shape-why-edge.svg`, views `#side` ≥ 1024 and `#bottom` below), every tip rounded, no straight visible stretch, an apricot-300 paper layer and 3–5 apricot-400 droplets as separate elements (Phase 2 moves them at different speeds), text ≥ 24px away, hidden in forced colours and print (photo then shows with a normal radius). Its straight sides only coincide with the screen edge and the band boundaries. **v1.8 (Task 7L):** the photo's top edge is straight at the section line at every width; the photo and the paper layer start at the section top and nothing from the Why section paints into the previous band (a desktop hump was tried in 7J-2/7K-2 and removed by the owner's decision). Phones and tablet keep the bottom wave. **Masks are never loaded from another file**: Chrome blocks them on `file://` (a page opened by double-click) and a failed mask hides the whole element. The views are embedded as data: URIs in the generated `assets/css/why-edge-data.css`; after editing the SVG run `node for-claude/scripts/make-why-edge.mjs --from-svg` (the plain command regenerates the drawn shape too). |
| Section edge shapes | A section boundary may use a shaped edge made with the same CSS-mask technique and generated data-URI file as the Why photo edge (`why-edge-data.css` approach). Masks are never loaded from another file (Chrome blocks them on file://). The shape never sits under text (≥ 24px clearance), colours match the neighbouring sections with no white seam, and it is simplified or hidden in forced colours and print. Max 2 different edge shapes on the page. (v1.9, Pao) **Built (v1.17, Task 8E):** two different shapes, three boundaries. (1) The soft **wave** (`--edge-wave`): the existing hero → Promotions wave (now read from the generated file, unchanged), and the same wave mirrored from Articles + Contact into the footer (`.site-footer::before`, cream-100 painted down into the footer's 64px top padding, 24→36px tall (the hero's is 24→40px; 40px would leave text exactly 24px away), text ≥ 28px away). (2) A **scalloped** edge (`--edge-scallop`, 48 × 16px bumps repeated with `round`, mirrored so the bumps point up): Reviews' cream-50 rises into the bottom of Services (`.services::after`, 16px tall inside Services' bottom padding, text ≥ 44px away on phones). It is a `::after` of Services, not a `::before` of Reviews, because no `::before` shape may sit on the 7E section hosts (the 7E-fix guard against section blobs stays as it is). The Why photo edge is a photo mask attached to the photo (Blobs row), not a section boundary, and is not counted. Masks live in `assets/css/section-edge-data.css`, generated by `node for-claude/scripts/make-section-edges.mjs` (do not edit by hand; `check-tokens.mjs` regenerates and compares). Each shape uses exactly the two neighbouring band colours (no white seam at any width or zoom), sits under no text and no control, has no markup (pseudo-elements, no pointer events), and is hidden in forced colours and print (the bands then meet with a straight line). Further edges must reuse one of these two shapes (v1.35 exception, Pao: the torn paper under the home facts, §6.2.5 rule 6). **v1.28 (P1-A14):** every shape reaches 2px past the section line, into the band whose colour it has. A shape that stops exactly at the line leaves a thin line of the other colour at widths and screen scales where the line falls between two device pixels. The footer wave has the colour of the band directly above it: cream-50 on inner pages, cream-100 under Articles + Contact. **v1.36 (P2-A5):** the hero no longer ends in `--edge-wave` but in water: three sheets that flow slowly (one wave in 30 s), touch no text and always cover the lower edge of the photo; the front one has the colour of the next section (v1.37: they no longer rise while scrolling). Without script or with reduced motion three still sheets, written by `for-claude/scripts/make-tide.mjs` from `home.js`. The footer keeps the wave. |
| Footer underline (v1.17) | Task 8E (plan B T7): one hand-drawn underline (inline SVG stroke, round caps, a gentle wobble, `--color-chip-apricot`) under the clinic name "Dente Clinic" in the footer. Inside the name's own bottom padding (12px), below its text line, never on other text; aria-hidden, no pointer events, ≥ 48px from the LINE button, the LINE link and any orange CTA; hidden in forced colours and print. Not an R1 header decoration (no `[data-decor]`, not counted toward the R1 cap). Footer links, their order and their 44px targets are unchanged. |
| Journey path (v1.15) | Journey path (v1.15, Pao plan B T5): one hand-drawn dotted path links the step numbers 1 → 2 → 3 (horizontal when the cards sit side by side, vertical when stacked). Inline SVG or data-URI mask only, warm decor colour ≥ 3:1, never on text or over a step number, does not move any card, aria-hidden, system colour or hidden in forced colours, hidden in print. Part of the component, not an R1 decoration spot. Built (Task 8C): one inline `<svg class="steps__path">` in the First visit body, its single `<path>` written by `main.js` from the measured circle positions (dots 3px every 9px, round caps, a gentle S-wobble ≤ 4px, 7px clear of each circle, open arrow head next to circle 3); `--color-border-strong` (stone-500, 4.42:1 on cream-50, 4.58:1 on the white cards); without JS no path shows (decoration only, like the carousel arrows); hidden in forced colours and print. **v1.16 (Task 8D, Pao option b):** the colour is a warm brown, `--color-path` (`brown-500` `#9A6B47`: 4.44:1 on cream-50, 4.60:1 on the white cards; replaces the grey stone-500), and the dots are 3.5px (was 3px), still every 9px. **v1.34 (P2-A2):** each step has its own colour (`--color-step-1..3` on the home cards, text in `--color-text`; `--color-step-mark-1..4` for the paper shape behind the drawing) and a drawing of the §6.2.4 family on a white disc, the number as a small badge on it. The path joins the discs, `--color-path` is `brown-600` (≥ 4.8:1 on every card), and it draws itself as the visitor scrolls, forward only; a disc jumps a little when it arrives. Reduced motion: the whole path at once; without JavaScript: no path, all steps. |
| Article polaroid frame (v1.18) | Task 8F (plan B T8): each article thumbnail sits in a code-drawn polaroid-style frame: a cream border (`--color-surface-warm`, the paper of the print) with a 1px `--color-card-border` edge, the existing card shadow level (`--shadow-card`) and `--radius-sm` corners; the **bottom border is thicker** than the top and sides (phones 4 / 4 / 12px, 768–1023 8 / 8 / 20px with the image on top, ≥ 1024 6 / 6 / 16px). The frame sits inside the card with a small margin (8px phones, 16px 768–1023, 12px ≥ 1024), so the image no longer bleeds to the card edge. The **frame** may tilt by at most ±1° and alternates direction down the list (−1°, +1°, −1°); the article card itself keeps its recipe (§6.2.14) and does not tilt. The image inside stays 4:3 with the same crop (`object-fit: cover` of the 4:3 file, nothing cut); only its size shrinks by the frame. The "ตัวอย่าง" badge stays in the image's top-left corner, the title, date (when added) and badge are never covered. Shown at every width (it is the image's frame, not a decoration; confirmed by Pao 2026-12-01, v1.19: it stays on phones). Forced colours: a plain 1px system border, no tilt; print: no frame (no border, padding, shadow or tilt). Not an R1 header decoration. |
| Contact map card (v1.18) | **v1.29 (Pao, Task 8): not shown while there is no real map image; no empty box, no drawn map (§6.2.10). The rules below apply again only with a real one.** Task 8F: the map placeholder (and in Phase 1 the real static map image, which reuses the frame) sits on a code-drawn paper card: white `--color-surface`, 1px `--color-card-border`, `--shadow-card`, `--radius-md`, 12px padding on every side, not tilted. **Exactly one** tape strip in the same style and palette as the card washi tape (`--color-decor-apricot` at 90 %, torn zigzag ends, 72 × 20px), across the card's top edge near the top-right corner (24px in), half above the edge; it overlaps only the card's padding, never the "แผนที่ตัวอย่าง" text or the map, and keeps ≥ 48px from the LINE link/button and any orange CTA. The tape is a real `<span>` (aria-hidden, no pointer events), not a `::before` of `.contact-map` (the 7E-fix guard). The "ดูเส้นทางใน Google Maps" pill stays **outside** the card, below it, unchanged (text, link, one line, 44px target). The contact list column keeps its width. Shown at every width (the map's own frame; confirmed by Pao 2026-12-01, v1.19: card and tape stay on phones, where the tape counts toward the per-viewport cap and follows the bottom-bar rule). Forced colours: the card keeps a 1px system border, the tape is hidden; print: the card's shadow and the tape are removed. Not an R1 header decoration. |
| Card washi tape (v1.16) | Task 8D (plan B T3): a code-drawn tape strip (CSS only: `--color-decor-apricot` fill, zigzag torn ends) across the top edge of a card, at most 2 cards per section; Reviews: cards 1 and 3. It overlaps only the card's top padding, never text or a control, keeps ≥ 48px from the orange CTA and the LINE button, aria-hidden, no pointer events, hidden in forced colours and print. Not an R1 header decoration and not counted toward the R1 cap. (v1.16–v1.18: hidden on phones.) **v1.19 (Task 8H):** shown on phones too, in proportion to the 24–28px stickers: **56 × 16px**, 8px above the card's top edge (inside the carousel track's 16px top padding, so it is never clipped and nothing moves), 32px in from the card's edge; on cards 1 and 3 inside the swipe carousel. It counts toward the "max 3 decorations per viewport" rule while it is on the screen (a tape on a card scrolled out of the carousel is not; with one card plus a peek in view, cards 1 and 3 are never on the screen together) and follows the bottom-bar rule (Hearts / sparkles row). |
| Section icons (title icons) | Same set and style for all section titles; size 32px; `aria-hidden` (title text carries meaning) |
| Feature icons (Why Dente tiles; not used on the home since v1.28) | Outline icons from **one** family, 24–32px, color `--color-text-accent` (passes 3:1 as non-text) |

#### 5.2.3 Aspect Ratio, Cropping & Safe Areas

| Token | Ratio / Shape | Use | Safe-area rule |
|---|---|---|---|
| `--ratio-hero` | 4:3 desktop panel / 4:3 or 1:1 mobile | Hero photo | Face inside center-right 60%; nothing important in outer 12% (blob mask may cut edges) |
| `--ratio-circle` | 1:1 + `border-radius: 50%` | Service items | Subject centered within inner **70%** circle; source image square, padded |
| `--ratio-promo` | 4:5 image within horizontal card (image left ~40% of card) | Promo cards | Subject centered; no text in image |
| `--ratio-feature` | 4:3 with large radius | Why Dente clinic photo | Logo wall/reception centered |
| `--ratio-article` | 4:3 | Article cards | Subject centered |
| `--ratio-avatar` | 1:1 circle, 48px | Review avatars | Face centered; illustrated/initial avatar if no consent for real photo |
| `--ratio-portrait` | 3:4 (v1.24; was 4:5) | Dentist portraits | Eyes on upper third; same background & headroom for all; shown uncropped, the clinic logo on the coat in full |
| OG image | 1200×630 px | Social sharing | Logo + name inside central area |

Implementation: `aspect-ratio` + `object-fit: cover` + per-image `object-position`; art-directed crops via `<picture>` `<source media>` [S].

#### 5.2.4 Export & Optimization Spec [G]

| Item | Spec |
|---|---|
| Formats | AVIF primary, WebP fallback, JPEG last |
| Widths | Hero 480/768/1024/1440; cards 320/640; circles 160/320; avatars 96 |
| Weight targets (guidance) | Hero ≤ ~200 KB @1440 AVIF; cards ≤ ~60 KB; circles ≤ ~25 KB |
| Color profile | sRGB |
| Metadata | Strip EXIF incl. GPS |
| Naming | `dente-[section]-[subject]-[width].[ext]` |
| Hero | `fetchpriority="high"`, **not** lazy |
| Below fold | `loading="lazy"`, `decoding="async"` |
| Illustrations/icons | SVG (optimized), `currentColor` for single-color icons |
| Text in images | Not allowed (promo prices, titles are live text) |

#### 5.2.5 Video (when added)

1. No autoplay background video.
2. Facade embed (poster + play button) that loads the player on click.
3. Captions for speech (SC 1.2.2 [S]); Thai at minimum.
4. Reserve `aspect-ratio` to avoid CLS.
5. Promotional video = advertising → §8.1.

#### 5.2.6 Alt Text Rules

- Service circle: `alt=""` when the service name is the adjacent visible label (avoid double reading).
- Hero photo: describe mood briefly or `alt=""` if purely decorative — `[TBD per final image]`.
- Clinic interior: describe the reassuring detail ("เคาน์เตอร์ต้อนรับ บรรยากาศโทนอบอุ่น").
- Dentist: name only (role is visible text).
- Mascot/decor: `alt=""`.

### 5.3 Common Pitfalls to Avoid

- Mixing AI, stock, and real photos with different grades on one page.
- Mascot and decorations on every block → childish, cluttered.
- Circle crops that cut off the subject because the source wasn't padded.
- Prices or text baked into promo images.
- Before/after images without approval (§8.1).

---

## 6. UI Components & States

### 6.1 Universal Standard & Rationale

- **Consistency [G]:** same action → same look and behavior everywhere.
- **Complete states [G/S]:** default, hover, focus-visible, active, disabled, plus loading/error/success/empty where relevant. Focus visible: SC 2.4.7 (AA) [S].
- **Target size [V]:** WCAG 2.2 SC 2.5.8 (AA) — targets ≥ **24×24 CSS px** or sufficient spacing; SC 2.5.5 (AAA) is 44×44.
- **Focus not obscured [V]:** SC 2.4.11 (AA) — focused element not entirely hidden by author content (sticky header/bars, banners).
- **Consistent help [V]:** SC 3.2.6 (A) — help/contact mechanisms in the same relative place across pages.
- **Carousels [S]:** auto-moving content lasting > 5 s needs pause/stop/hide (SC 2.2.2); controls must be keyboard-operable with accessible names (W3C WAI carousel tutorial / ARIA APG carousel pattern).

### 6.2 Applied Rule for Dente Clinic

**Project target size [G]: 44×44px** for all touch targets (above the AA floor; better for older users). 24px is the floor only for dense inline links.

#### 6.2.1 Header & Persistent CTA

| Viewport | Layout |
|---|---|
| ≥ `--bp-lg` | Logo (mascot lockup) · inline nav · "จองคิว" primary button · LINE icon button (as mockup) |
| < `--bp-lg` | Logo · menu button; **bottom action bar**: [โทร] [LINE] [จองคิว] |

Rules:
1. Sticky header, height ≤ 72px desktop / 60px mobile. Mockup logo badge overlaps the hero — allowed on desktop if it doesn't cover hero text at any width.
2. `scroll-padding-top` / `scroll-padding-bottom` = sticky heights, so focus and anchors are never hidden (SC 2.4.11).
3. Bottom bar: 3 actions max, icon + text label, `env(safe-area-inset-bottom)` padding. v1.19: decorations are not measured against the bar with the 48px rule (it floats over every section); instead none may sit in the bottom 88px of the viewport when its section header is scrolled to the top of the screen (§5.2.2 Hearts / sparkles row).
4. Mobile menu: `<button aria-expanded aria-controls>`; Escape closes; focus moves in and returns. Instant show/hide (motion later).
5. Current page: `aria-current="page"` + underline (mockup shows orange underline ✓; underline must be ≥ 2px and use `--color-text-accent`).
6. Nav text color `--color-text` or `--color-text-muted` (mockup gray fails; §13).
7. Phone and LINE in the same place on every page (SC 3.2.6).
8. **Large text (v1.22, P1-A2):** `.site-header` is a container queried in **rem** (§4.2.5). (a) From `--bp-lg`, when the header is narrower than 63.5rem (the logo · 7 links · "จองคิว" · LINE row needs 63.3rem), the inline nav is replaced by the menu button, with the same panel and keyboard rules as rule 4 (Tab past the last link closes it); "จองคิว" and LINE stay in the header. At 100 % text this only happens at 1024–about 1030px windows with a classic scrollbar (Pao 2026-12-12: menu button there, instead of links wrapping onto two lines). Without JS the nav becomes one row that scrolls sideways (focused links scroll into view). (b) Below 11rem (phones at large text) the gap and the menu button's side padding tighten. (c) The logo never shrinks (`flex: none`). (d) Height: ≤ 60 / 72px at 100 % text (rule 1); at text-only 200 % the header may grow but stays ≤ 20 % of the screen height (built: 115px phones, 139px desktop = 15.5 %). (e) The open menu panel is at most the screen height minus the header and scrolls inside. (f) `scroll-padding-top` = `max(header height, 4.5rem)`. (g) (v1.23, P1-A3) When the menu button hides (a text-size or window change brings the inline nav back without crossing `--bp-lg`), the open menu closes: it never comes back open and a hidden button never reports `aria-expanded="true"` (a ResizeObserver on the button; a media query cannot follow the page's root text size).
9. **Bottom bar reserve (v1.22, P1-A2):** the page keeps `--action-bar-h` = 4rem free under its content (scales with text); when the bar has 2 rows (under 15em of its own font, large text on phones) the footer's bottom padding grows by 4rem more, so the last footer line and the footer colour reach above the bar; `scroll-padding-bottom` covers both. None of this applies from `--bp-lg` (no bar).
10. **Eighth item (v1.27, P1-A13):** "คำถามที่พบบ่อย" shows in the menu panel and the footer, not in the one-line menu: with 8 links the menu needs 769px instead of 644px and fits only from about 1140px (measured). `nav.json` `menu_only: true`. v1.30: it opens /faq/ (was #faq on the home).
11. **Language link (v1.32, P1-A18):** a small outline pill (≥ 44px) with "EN" on Thai pages and "ไทย" on English ones, `lang` and `hreflang` of the other language and its full name for screen readers. It stands in the header row beside the menu button (before "จองคิว" from `--bp-lg`) and is the first item of the menu panel. In a header too narrow for it (large text) the row drops it and the panel keeps it (without JavaScript the footer link remains). The footer link stays. Without approved English it is on no page.

#### 6.2.2 Buttons

| Variant | Use | Style |
|---|---|---|
| Primary | One per view: booking/LINE | Fill `--color-action`, text `--color-on-action`, pill radius (`--radius-pill`), optional leading icon |
| Secondary | Alternate action ("ดูบริการของเรา") | 2px border `--color-text-accent`, text `--color-text-accent`, white fill |
| "View all" link (v1.10) | Section "ดู…ทั้งหมด" + arrow (top-right of sections, as mockup) | 'View all' links (v1.10, Pao): two types, alternating in page order: Type 1 soft pill (v1.14: sun-400 yellow fill `--color-accent-spot`, hover/active sun-200 `--color-highlight`, orange-800 text ≥ 4.84:1; was peach fill; no border) for Promotions and Reviews; Type 2 pen link (text with a hand-drawn wavy underline) for Services, Questions (v1.30, under the list) and Articles. Both share the 'ดู…ทั้งหมด' label pattern, the same hand-drawn arrow (aria-hidden), the same position, a ≥ 44px target and a visible focus ring, and never use the main CTA colour. In forced colours both show as a normal underlined link. v1.33: at large text the wavy line stays under the label; on a narrow promotion card the ribbon "โปรเด่น" gets its own row, and the five review stars stay one row with "5 จาก 5" under them. |
| Icon button | LINE, carousel arrows, menu | 44×44 hit area, accessible name |

States:

| State | Visual | Code |
|---|---|---|
| Default | As above | `<button>` for actions, `<a>` for navigation |
| Hover | `--color-action-hover` / tinted bg for secondary | Only in `@media (hover: hover)` |
| Focus-visible | 3px ring `--color-focus`, 2px offset | `:focus-visible`; never remove without replacement |
| Active | Hover color; no transform yet | — |
| Disabled | Avoid on submit; if used: 40% opacity + visible reason | `disabled` / `aria-disabled` |
| Loading | Label "กำลังส่ง…" + static icon | `aria-busy` on form; block double submit |

Min height 48px (primary), 44px (others); padding `--space-5` horizontal.

**v1.36 (P2-A5), the two hero buttons.** Booking (`.btn-go`): on hover, focus or press a green disc grows from the icon over the whole button and the calendar turns into the chat bubble; white on that green ≥ 4.5:1. "ดูบริการของเรา": three small service drawings look out from behind it. On touch both answer to the press and the link opens as usual. "ดูรายชื่อทันตแพทย์" (`.btn-run`, §6.2.5): three stripes run through the button, its look at rest is white with brown text. Reduced motion: end states without movement.

#### 6.2.2a Social Security Ticket (hero, v1.36, P2-A5)

Under the H1, in place of the kraft frame. A ticket with a stub: the official logo on the stub, unchanged and upright in it; "ประกันสังคม", "ไม่ต้องสำรองจ่าย", five ticks (ขูดหินปูน, อุดฟัน, ถอนฟัน, ผ่าฟันคุด, ฟันปลอม) and "แค่พกบัตรประชาชนมาด้วยนะคะ". The whole ticket lies 1° askew and swings a little when it arrives. It never changes the size or the place of the hero photo.

#### 6.2.3 Trust Chips (hero, under CTAs)

Icon (24px, `--color-text-accent`) + short label `--text-sm` `--color-text`. Max 3. Content must be verifiable `[TBD]` — e.g., "ใบอนุญาตเลขที่ …", "ทันตแพทย์ {n} ท่าน", "ฆ่าเชื้ออุปกรณ์ทุกครั้ง". Expertise wording ("ทันตแพทย์ผู้เชี่ยวชาญ" in mockup) only if supported by credentials and approved (§8.1).

#### 6.2.4 Service Item (circle)

- Circle image 96px mobile / 120–140px desktop. v1.14: each service has its own warm pastel circle, in service order `--color-service-tint-1` … `-7` (peach-150, honey-100, coral-100, blush-100, marigold-100, rose-100, sand-100; §3.2.2), instead of one shared `--peach-100`; the icon stays `--color-text-accent` (≥ 4.93:1). v1.19 (Task 8H, Pao 2026-12-01, option b): every circle has a thin peach-200 edge (`--color-border-subtle`, a 1px inset ring, so the circle's size and the icon's place do not change; 1.05–1.18:1 against the tints, coral-100 the lowest), because on the peach-100 Services band the palest tints (peach-150, blush-100) were nearly invisible. Decorative; the icon and name carry the meaning.
- **Drawing (v1.34, P2-A2):** the 11 services have one family of drawings: 48 grid, line `--color-text-accent` in two weights (2.1 and 1.3, growing with the size), teeth white, one soft tint `--color-icon-tint` (apricot-300) for gum, plate and pulp. Each treatment is recognisable without its name. 60px in the 96px circle, 76px in the 120–140px one. New drawings use the same classes (`i-soft`, `i-tint`, `i-fill`, `i-line`, `i-thin`, `i-fine`, `i-dot`; `i-a` = the part that moves).
- **Movement (v1.34):** on hover and keyboard focus the circle pops up like a spring, the drawing sways and its part does what the treatment does (the crown goes on, the screw turns in, the plate bends). On touch screens once when it comes into view, one after another. Reduced motion: still.
- Name `--text-label` 600 + description `--text-sm` ≤ 2 lines.
- Whole item is one link to `/services/[slug]/` (single tab stop; link wraps image + name, description outside or included — no nested links).
- Grid per §2.2.4. Items in a `<ul>`.

#### 6.2.5 Home Facts "ที่เดนเต้มีอะไรบ้าง" (v1.28, P1-A14; replaces the Feature Tile)

**v1.35 (P2-A2b, Pao's prototype).** Own files `home.css` and `home.js`; the stylesheet link stands inside the section, so the first view does not wait for it.

1. Three facts a visitor can check, in a `<ul>`, on the apricot band: opening hours, number of dentists, kids corner. No icons. Social security is not repeated here; the hero says it.
2. **Opening hours** on two torn strips of white paper, slightly tilted, hours as large numbers (`--color-paper-number`, flame-750 on white, ≥ 24px). Days and times come from `content/clinic.json`; the heading of this fact is for screen readers.
3. **Dentists:** "ทันตแพทย์ 7 ท่าน" with "ดูรายชื่อทันตแพทย์" as a `.btn-pill-link`, the same kind as "รู้จักเดนเต้เพิ่ม" after the quote; only while that page is built.
4. **Kids corner:** heading and text above, the photo below as a white print under a strip of tape, tilted 4°, 3:4, never cropped: the crowned tooth and the slide stay in view. Beside the other facts as soon as the column has room (container query), under them on phones.
5. **Clinic photo:** left, full height, from 1024px; on top below that. Its edge is water: long slow swells down the side and round the bottom (below 1024px the lower edge), the orange paper behind has its own rhythm. The outline is a CSS polygon that `home.js` moves about 30 times a second, only while the photo is on the screen and the tab in front. Still shape in `home.css`, written by `make-photo-edge.mjs`: reduced motion, no JavaScript. Texts stay ≥ 12px away at every moment.
6. **Lower edge:** torn paper with a soft shadow in the colour of the next section (`partials/paper-seam.html`).
7. A photo that is not signed off is left out of a release (`kids_photo_approved`, `interior_photo_approved`); without the clinic photo the texts take the width of the page, without both the facts stand in two columns.
8. Forced colours and print: photo whole, strips and print as plain boxes, no paper layer, no torn paper.

**v1.37 (P2-A5, Pao).** The section stands there finished: nothing tears, unrolls, swings or writes itself, and it scrolls like any other. What moves: the water edge of the photo, and three stripes that run through "ดูรายชื่อทันตแพทย์" (`.btn-run`) on hover, focus and press, on touch once when it comes on the screen. The button is 44px high, text 16px (15px on phones), beside its heading, so the section is as high as before P2-A5.

v1.28 to v1.34: plain rows with a 1px rule, a small photo beside them. Until v1.27: six tiles, icon + 1–2 line text, `--color-surface` bg, `--radius-md`, not clickable.

#### 6.2.6 Promo Card

Anatomy (horizontal, as mockup):

```
┌──────────────────────────────────────────┐
│ [image 40%] │ Promo badge (optional)     │
│             │ Title (H3, 1 line)         │
│             │ Price  39,999 บาท [PH]     │
│             │ Validity "ถึง {date}"      │
│             │ [ดูเงื่อนไข] (button)       │
└──────────────────────────────────────────┘
```

Rules:
1. All cards identical structure; missing fields keep the slot (no jumping layouts).
2. Price in `--text-price`, `--color-text-accent`. Conditions: v1.29, a promotion's `condition` shows in one line under its price; the full terms are on /promotions/, through "ดูเงื่อนไข" (v1.28 had no condition on the card).
3. Validity date and a link to full terms are **required** in production (§8.1).
4. Badge: `--color-promo` style (text + gift icon), never color only. v1.14: sun-400 yellow fill (`--color-accent-spot`), orange-800 text and icon (4.84:1).
5. Card is an `<article>`; the button's accessible name includes the promo title.
6. Mockup state: `[PH]` prices must show "ตัวอย่าง" in design files. v1.28: a promotion without a price reads "X,XXX บาท" with the badge in a preview. That is the only price placeholder; it lives in the templates, never in `content/`, and a release stops on it.
7. Featured promotion (v1.16, Task 8D, plan B T4): exactly one featured card, the first one. From 768px it takes 2 carousel slots (plus the gap between them) and uses the horizontal anatomy above (image left about 45%, cropped with `object-fit: cover`, text right), so it stays as tall as the other cards; on phones it is one slot, like the rest. Same Raised recipe and shadow level as the other promotion cards (§6.2.14). With 2 or more promotions (v1.26; a single one has no ribbon and no hidden "โปรเด่น") it carries a code-drawn ribbon "โปรเด่น" (CSS, `--color-accent-spot` fill, brown-900 text 10.75:1, ≥ 15px) at the top-right of the text column, in the badge row: never over text, the price, a button or the photo; aria-hidden, no pointer events, hidden in forced colours and print. Screen readers get "โปรเด่น" from a visually hidden span: the card's name is `aria-labelledby="<hidden span> <title>"` ("โปรเด่น รากฟันเทียม"); the title itself stays unchanged, so every button's accessible name still contains it (rule 5). With 4 cards the carousel now overflows at ≥ 1024, so its arrows show (Pao 2026-12-01: carousel kept, featured = 2 slots).
8. Promotion badges "โปรโมชัน" (v1.16) are tilted within ±1° (cards 1–4: −1°, +1°, −0.5°, +0.5°), at every width; text never clipped.
9. Number of cards (v1.25, P1-A11): the home shows the promotions running today in Bangkok (start and end day included), featured first. None: the whole section is left out. One: a single featured card as wide as the container, photo 55 % beside the text from 768px and above it on phones, no carousel, bar or arrows. Two or more: the carousel. A promotion that ends after the last build is taken out in the browser. The card has one link (v1.26): the button "ดูเงื่อนไข" opens that promotion on /promotions/, which exists even with none ("ตอนนี้ยังไม่มีโปรโมชัน"). v1.28: one promotion without a photo is a low band: badge and title | price and end date | button; the parts stand under each other below 36em of its width.
10. Content (v1.28, Pao): the home card has the badge, the title, the price, the condition when the promotion has one (v1.29), the end date when there is a real one (one line under the price) and the button. No line that says something is still missing. No AI photo: a card has a photo only when it is a real one.

**v1.34 (P2-A2, Pao):** the whitening promotion shows its AI picture (`promo-whitening`) on the home card and on /promotions/, each with the badge ตัวอย่าง; it stays on the open list and stops a release until the clinic's own picture replaces it. On /promotions/ the picture takes 7/12 of the width from 1024px and the full width below, on a paper shape of `--color-accent-spot` a little to one side; the terms stand centred beside it, label above value when the text is large.

**v1.36 (P2-A5, Pao).** The home card is orange (`--color-promo`, radius 24px, `--shadow-raised` and a warm shadow under it) with brown text; along the photo runs water in the card's colour; the price stands on a torn strip of white paper, tilted 2°; badge white, button `--color-promo-button` with white text. Behind the cards large shapes turn slowly, only transforms, clear of the heading's small text. The page /promotions/ stays as it was.

#### 6.2.7 Review Card & Star Rating

Anatomy: quote mark (decor) · stars · quote (≤ 3 lines) · avatar · name (or initials) · label (e.g., service used).

Rules:
1. Stars: SVG, `--color-rating` fill, plus text "5 จาก 5" (visually hidden or visible). Star group `role="img" aria-label="คะแนน 5 จาก 5"`.
2. Only real reviews with the reviewer's consent; the source (Google or Facebook) is required and shown; the date is optional (v1.26), a month and year, left out when unknown. A Facebook recommendation has no score: "แนะนำบน Facebook" and no stars, never an invented score. **No invented reviews**, even in production "for layout" — mockup reviews are `[PH]` only.
3. Name display (v1.26, the clinic's request): never a name, only the initial, "คุณ R.". The data holds one letter.
4. Avatar: real photo only with consent; otherwise initials avatar on `--peach-100`.
5. Same card height in the carousel below 1024px; from 1024px each small card is as high as its text needs (v1.27). Every home card has the link "ดูในหน้ารีวิว" to its review on /reviews/ (v1.27; was "อ่านต่อ" for long text).
6. Review content is high-risk advertising content (§8.1).
7. Layout (v1.16, Task 8D, plan B T11): from 1024px the three cards form an asymmetric grid, card 1 large on the left (5/12 of the width, as tall as cards 2 + 3 plus the gap between them), cards 2 and 3 stacked on the right (7/12); no arrows (nothing overflows). Below 1024px the swipe carousel stays exactly as before (Pao 2026-12-01), in the original order. Tilts from 768px: card 1 −1°, card 2 +1°, card 3 −0.5°; 0° on phones. Card 1 shows its quote as a pull quote at `--text-h3` size (20→22px, body face, line-height 1.4, still ≤ 3 lines; Pao 2026-12-01 option a; was `--text-body-lg` in the first 8D build). Washi tape (§5.2.2) on cards 1 and 3 from 768px. Room for the tilt (built in 8D): from 768 the track's top padding is 24px (shadows of the tilted corners stay inside the scroll box), the gap at 768–1023 is 32px (card 3's tilted corner stays out of view), the panel behind the row keeps ≥ 16px round the rotated corners, and the dashed "ตัวอย่าง" badge gets 2px block padding inside tilted cards. **v1.17 (Task 8E, Pao 2026-12-01):** card 1 holds the longest review of the set (with sample content: the three sample texts reordered, no copy change; the DOM order is the visual order, so screen readers read card 1 first; the carousel below 1024 uses the same new order); from 1024 card 1's pull quote may show up to **6 lines** (cards 2 and 3 stay ≤ 3; longer text still ends with "อ่านต่อ"); a large faint quote mark (the same glyph as the small mark, 120px box, `--color-decor-soft`, aria-hidden, bottom right above the footer row, ≥ 24px clear of every text box and control) fills part of the large card's empty space, ≥ 1024 only, hidden in forced colours and print. Card 1 stays as tall as cards 2 + 3 plus the gap. With real reviews: put the longest suitable review first.
8. **Large text (v1.22, P1-A2):** the excerpt's line clamp (3, or 6 for card 1 from 1024) is lifted when the excerpt's own box is narrower than 10em (< 768px), 12em (768–1023px) or 17em (≥ 1024px) — a container query in em on `.review-card__quote`; at 100 % text every excerpt is wider, so nothing changes. The full text shows instead of a clamp that would hide most of it. (v1.23, P1-A3) In 600–767px windows the threshold is 16em (at 100 % text the excerpt is ≥ 23em there, at 200 % ≤ 14em), which closes the old 620–767px gap.
9. **From data (v1.26, P1-A12):** `content/reviews.json`, texts word for word (typos, spacing, emoji, line breaks). Home: the reviews with a place 1–3. Three = rule 7; one or two = a plain row (no carousel, panel, tilt, tape or big mark), its excerpt clamp lifted below 12em; none = no section. "ดูในหน้ารีวิว" opens that review on /reviews/ and stands on every card (v1.27). /reviews/ (Thai only, built with at least one review): every text whole, natural card heights in two columns from 768px (one on phones), "รีวิวเป็นประสบการณ์เฉพาะบุคคล" above the list, then the Google link, LINE and phone. Nowhere an average, a review count or a star summary, and no review structured data: the reviews are a selection.
10. **English home (v1.32, P1-A18):** there is no English reviews page, so the review shows its whole text, without a clamp and without a link.

#### 6.2.8 Carousel (Promotions, Reviews)

1. **No autoplay** (also keeps motion out of this phase).
2. Native horizontal scroll container with `scroll-snap-type: x mandatory` [S] as the base; arrow buttons as enhancement.
3. Arrows: 44×44, accessible names "เลื่อนไปก่อนหน้า" / "เลื่อนไปถัดไป", disabled state at ends (visual + `aria-disabled`).
4. Visible "peek" of the next card on mobile (~15%) so users know there is more.
5. Every slide reachable by keyboard (Tab into cards) and by the "ดูทั้งหมด" link — the carousel is never the only path.
6. Region: `<section aria-roledescription="carousel" aria-label="โปรโมชัน">`; slides `<article>` in a list.
7. No dots-only navigation; if dots are used, they are buttons with names ("โปรโมชันที่ 2 จาก 4").
8. Mockup arrows are small and sit outside cards — enlarge to 44px and keep them inside the container on mobile (or hide arrows on touch and rely on swipe + "ดูทั้งหมด").
9. Desktop scrollbar (v1.17, Task 8E, Pao 2026-12-01): at ≥ 1024 the Promotions track keeps a visible scrollbar (a second cue besides the arrows) but thin, 6px, and warm: thumb `--color-border-strong` (stone-500) on a `--color-surface-soft` (peach-100) track, 3.83:1 (≥ 3), rounded ends. Built with `::-webkit-scrollbar` (Chrome, Edge, Safari) and `scrollbar-width: thin` + `scrollbar-color` only where that selector is unsupported (Chrome ignores `::-webkit-scrollbar` once the standard properties are set). Phones keep the system overlay bar; 768–1023 keeps the default bar for now. **v1.18 (Task 8F, Pao 2026-12-01):** the same thin warm bar from **768**, on **both** carousels (Promotions; Reviews where it scrolls, i.e. 768–1023, since from 1024 the Reviews grid does not overflow). The arrow buttons sit **8px below the bar** (they used to overlap its right end): the controls get a 32px top margin (the track's −24px bottom margin + 8px), only when the arrows show. Phones keep the overlay bar and their layout.

#### 6.2.9 Article Card

Image 4:3 · title H3 ≤ 2 lines · optional date and reviewer (dentist) · whole card one link. Same structure as service cards' linking pattern. v1.18 (Task 8F): the image sits in a polaroid frame inside the card (§5.2.2 "Article polaroid frame"); the frame tilts ±1° alternating, the card does not.

**From data (v1.27, P1-A13):** `content/articles.json`, texts word for word. Home: the first three; fewer than three published = no section. /articles/ (Thai only, built with at least one article): the same card, three across with the picture on top from 768px, one below the other on phones. /articles/<id>/: one centred column of at most 40rem (about 65 characters a line), no sidebar: breadcrumb, H1 at `--text-h2`, picture 4:3, lead, sections, "ที่มา" with the source links, the short disclaimer (§14.3.2 D), "ตรวจทานโดย … เลขที่ใบอนุญาต … เมื่อ …", the related service, then LINE and phone. The call to action stands at the end only. The reviewer is a dentist id; the build reads the name. No reviewer, no date or a dentist who may not be shown: "รอทันตแพทย์ตรวจทาน" with the badge, which stops a release. Approved needs a reviewer, a date and a source; titles ≤ 70 characters. No article structured data yet (Task 10).

#### 6.2.10 Contact Block & Map

- List of rows: icon + label + value (address, hours, phone, LINE) using `<address>` and `<dl>` or a list.
- Phone `<a href="tel:+66…">` `[TBD]`; LINE link `https://line.me/R/ti/p/@dente` pattern `[PH - confirm real link from LINE OA Manager]`.
- Map: static image + "ดูเส้นทางใน Google Maps" link by default (performance); interactive embed only on /contact/ and loaded on click. v1.18 (Task 8F): the map image sits on a paper card with one tape strip; the link stays outside the card, below it (§5.2.2 "Contact map card"). **v1.29 (Pao, Task 8): no map image and no confirmed LINE QR exist, so neither box is shown, on the home or on /contact/. The Maps link is a full outline button (≥ 48px high) in the map's place. Never draw a map or generate a QR.**
- /contact/ (v1.29): hours, phone, LINE, Facebook, one line on what to write, address with the Maps button, the reception photo once, the licence line. Every fact comes from `clinic.json`. No form.
- Hours rendered as text table, not image.

#### 6.2.11 Forms

- Visible labels; required marked with text "(จำเป็น)".
- `type="tel"`, `inputmode="tel"`, `autocomplete="name"`, `autocomplete="tel"` [S].
- Inline errors via `aria-describedby` + error summary on submit, focus moves to it.
- Border `--color-border-strong` (≥ 3.8:1 on all surfaces [C]).
- No redundant entry (SC 3.3.7 [V]).

#### 6.2.12 Empty, Loading, Expired

- Empty list: hide the section on the public site; show the empty message only in CMS preview.
- Loading: reserved space (fixed `aspect-ratio`) + `--color-surface-warm` placeholder; skeleton animation is a motion-phase item.
- Expired promotion: automatically hidden by end date; direct URL shows the "สิ้นสุดแล้ว" message + link to current promotions.

#### 6.2.12a Sample badges are not drawn (v1.36, P2-A5, Pao)

`.sample-badge` and `data-ph` stay in the markup of a preview, but the badge is not drawn. `?badges` in the address shows them on that page. A release still stops on every one of them (§8.5): hiding changes the picture, never the check. The frozen root `index.html` still draws them.

#### 6.2.13 Removable Banner Slot

One dismissible top banner for time-bound notices (holiday hours, approved campaign). End date mandatory; space reserved or server-rendered (no CLS); close button `aria-label="ปิดประกาศ"`.

#### 6.2.14 Card Recipe (Task 7F, Pao 2026-11-28)

One recipe so every card set reads as a card against its section:

| Level | Cards | Surface | Edge | Shadow | Radius / padding |
|---|---|---|---|---|---|
| Card | First-visit steps, reviews, articles | `--color-surface` (white) | 1px `--color-card-border` (peach-200) | `--shadow-card` | `--radius-lg` 24px / `--space-5` 24px |
| Raised | Promotions (the cards people act on) | white | none (1px system colour in forced colours) | `--shadow-raised` (2 layers, brown-900 tint) | `--radius-lg` / `--space-4` body |

Rules: shadows max 2 layers and brown-tinted, never grey or black; cards with an image let it bleed to the card edge and pad the text part; every card keeps a visible border in forced colours; no hover motion (Phase 2). v1.9 (Pao): Review cards and promotion badges may be rotated by at most ±1° (v1.12: also the hero social-security sticker, background layer only, so the official logo and its text stay upright; v1.13: that layer is now the kraft paper frame image `sso-frame`, tilted −1°, with the logo outside the tilted layer), and one promotion card may be the featured (larger) one. Each card keeps its own level's recipe; unevenness comes from placement, not from a new recipe. Rotated text must never be clipped. v1.16 (Task 8D): applied to Reviews (asymmetric grid ≥ 1024, tilts −1° / +1° / −0.5° from 768, §6.2.7 rule 7) and Promotions (one featured card, badge tilts, §6.2.6 rules 7–8); card washi tape (§5.2.2) is the only extra, on at most 2 cards per section. Reviews keep the Card level, promotions the Raised level, unchanged. v1.18 (Task 8F): article images no longer bleed to the card edge; they sit in a polaroid frame inside the card (§5.2.2), and only that frame tilts (±1°, alternating). The article card keeps the Card level (surface, edge, shadow, radius) and does not tilt; its text part keeps its padding.

#### 6.2.15 Questions "คำถามที่พบบ่อย" (v1.27, P1-A13)

1. From `content/faq.json`, word for word. On the home between Reviews and Articles + Contact (`id="faq"`), band peach-50: v1.30, the questions with a `home` place (1 to 8), in that order, then "ดูคำถามทั้งหมด" to /faq/: a Type 2 pen link (§6.2.2), so the types still alternate after the Reviews pill; it stands under the list, not beside the heading. No published question: no page, no section and no menu item.
2. Native `<details>`/`<summary>`: works without JavaScript, all closed at first, several may stand open. Row at least 56px high; a plus when closed, a minus when open, so the state never rests on colour. Hairlines between the rows, no cards, no motion (§7.7 is the later hook).
3. From 1024px the heading stands left (4/12) and the list right (8/12); below, one column.
4. An answer about a service has one link after it, "ดูบริการ <name>"; it is left out while that page is not built and on that service's own page (v1.30: no links to articles).
5. Print shows every answer. `FAQPage` data on /faq/ only, with the published questions (v1.32).
6. **/faq/ (v1.30):** no search box. On top one text pill per category (44px high, no icons), then one `<h2>` group per category; a category without a published question is left out with its pill. Each question's address is /faq/#<id>: it opens the question and stops under the sticky header; without JavaScript the browser stops at the closed question. The emergency category shows the phone above its questions.
7. **End of /faq/:** reviewer (name and licence number of a dentist, by id; never in a tracked file), review date, the short disclaimer, then "ยังมีข้อสงสัยเกี่ยวกับสุขภาพฟัน?" with phone, LINE and Facebook. A missing reviewer or date shows a waiting line with the badge, which stops a release.
8. **Service pages (v1.30):** the first three questions about the service, in file order, as the last row before the disclaimer, with a pill to their category on /faq/. No question: no row. One badge a page: the one at the title stands for them, until the service is approved and they are not.

9. **v1.36 (P2-A5):** an answer slides open and shut and can be turned round on the way; the plus turns into the minus. Reduced motion or no script: at once, as before.

#### 6.2.16 Dentists Stage (v1.38, P2-A6, the soft look; before: v1.34 and v1.35; `/dentists/` only)

1. Calm and soft. Back to front: a pale ground in the dentist's own colour, a few small petals, two soft rounded shapes that sway slowly, the dentist half length on the left, slow water in the page colour at the foot. No sun, no screentone, no torn paper.
2. Right of the person: the page title, a row of round portraits (the chosen one with a ring), the academic title on a white pill, first name in `--color-person-name` and family name in brown, up to three facts with the licence number last, two arrows. Words exactly as in the data; the longest name sets the size, so none is cut or broken.
3. Seven pairs of ground and shape (`--color-person-ground-1..7`, `--color-person-shape-1..7`); a dentist keeps the pair of the own number. Text stands on the grounds only, never on a shape.
4. Heading, portraits, name, arrows and the page below keep their place for every dentist. One dentist: no portraits, no arrows.
5. Change by portrait, arrow, arrow key or sideways swipe on the person: the old one fades aside, the new one comes in, colours and shapes follow, the words rise one after another; under one second, quick presses end at the last one, never two persons and never an empty place. The mouse wheel and an upward swipe only scroll the page. Reduced motion: at once, nothing moves. All rests off the screen and in a hidden tab.
6. Sideways screens show the whole stage in the first screen; low windows put both names on one line. Phones and every screen higher than wide: title, portraits, person, arrows beside the academic title, name, facts.
7. The page holds the plain list of all dentists (§15.2.2). It shows without JavaScript, in print, in forced colours, and when the stage did not start. Without a picture: a drawn silhouette.
8. A dentist has two private files, `<photo>-soft.webp` (730×900) and `<photo>-soft-face.webp` (192×192). Only these reach the site; one dentist is shown as a drawing. Names, numbers and pictures live in `content-private/` only (`check-private.mjs`).

### 6.3 Common Pitfalls to Avoid

- Icon-only buttons with no accessible name.
- Sticky header + bottom bar + cookie banner + chat bubble covering ~40% of a phone screen.
- Third-party chat widgets overlapping the bottom bar.
- `<div onclick>` buttons.
- Carousel as the only way to reach promotions/reviews.
- Hover-only information.
- Cards in the same row with different structures.

---

## 7. Frontend Architecture & Core Web Standards

### 7.1 Universal Standard & Rationale

- **Semantic HTML first [S]:** landmarks, headings, lists, buttons, links give accessibility and SEO for free. ARIA only fills gaps.
- **Design tokens [G]:** primitive → semantic → component tiers.
- **Progressive enhancement [G]:** content and booking handoff work if JS fails.

### 7.2 HTML Skeleton

```html
<!doctype html>
<html lang="th">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{content/seo.json}</title>
  <meta name="description" content="{content/seo.json}">
  <link rel="canonical" href="{site_url}/{path}">
  <!-- hreflang, Open Graph + Twitter card, JSON-LD (§7.6); icons; the stylesheet, then the font preloads; the script with defer -->
</head>
<body>
  <a class="skip-link" href="#main">ข้ามไปเนื้อหาหลัก</a>
  <header class="site-header">
    <a href="/" class="logo"><img src="/img/dente-logo.svg" alt="Dente Clinic" width="…" height="…"></a>
    <nav aria-label="เมนูหลัก">…</nav>
    <a class="btn btn-primary" href="{LINE link [PH]}">จองคิว</a>
  </header>
  <main id="main">
    <section class="hero" aria-labelledby="hero-title">
      <p class="eyebrow">คลินิกทันตกรรมเดนเต้</p>
      <h1 id="hero-title">รอยยิ้มที่ดี <span class="display-accent">เริ่มต้นจากความใส่ใจ</span></h1>
      …
    </section>
    <section aria-labelledby="services-title">
      <h2 id="services-title">บริการทันตกรรมของเรา</h2>
      <ul class="service-list">…</ul>
    </section>
    …
  </main>
  <footer class="site-footer">…</footer>
  <nav class="action-bar" aria-label="ติดต่อด่วน">…</nav>
</body>
</html>
```

Rules [S/G]:
1. Exactly one `<h1>` per page; no skipped levels.
2. One `<main>`; each `<nav>` has a distinct `aria-label`.
3. Lists for services, features, cards; `<article>` for promo, review, article cards.
4. `<address>` for clinic address; `tel:` links with visible numbers.
5. Fee tables: `<table>` + `<caption>` + `<th scope>`.

### 7.3 CSS Token Architecture

```css
/* 1. tokens/primitives.css — raw values (only file allowed to contain hex) */
:root {
  --cream-50:#FCFBF6; --cream-100:#FEF7ED;
  --peach-50:#FCF2E6; --peach-100:#FDE7D6; --peach-200:#F9D2B6;
  --orange-500:#EC844F; --orange-600:#D9692F; --orange-750:#B04E1C; --orange-800:#9A4316;
  --brown-900:#3B2314; --brown-600:#6B4E3A;
  --stone-600:#6E6259; --stone-500:#857264;
  --gold-700:#B07A00;
  --line-green:#06C755;
  /* v1.14 (Task 8B-2), §3.2.2 */
  --sun-200:#FFE58F; --sun-400:#FFDA5C;
  --flame-600:#DC5A10; --flame-750:#BF4A0A; --flame-800:#A0400C;
  --peach-150:#FFDFC8; --peach-300:#FFC197;
  --honey-100:#FFEAB0; --coral-100:#FFD6C8; --blush-100:#FFE3D3; --marigold-100:#FFE2A8; --rose-100:#FFD8E0; --sand-100:#F8E2C6;
  /* v1.16 (Task 8D), §3.2.2 */
  --brown-500:#9A6B47;
  --pink-100:#FCCFE0; --pink-400:#F58FB6; --tangerine-600:#EC6A1C; --peach-250:#FFCFA3; --sun-pale:#FFE9A6; --sun-dot:#FFC94F;   /* v1.35: braces model and play corner, pink for the first visit (§5.2.2) and the petals of /dentists/, never text */
}

/* 2. tokens/semantic.css — components use ONLY these
   v1.14: --color-action: var(--flame-750); --color-action-hover: var(--flame-800);
          --color-heading-mark / --color-accent-spot: var(--sun-400); --color-highlight: var(--sun-200);
          --color-service-tint-1…7 (§6.2.4); .hero { --color-display-accent: var(--flame-600); --color-decor-soft: var(--peach-300); }
   v1.16: --color-path: var(--brown-500); v1.34: var(--brown-600) (First visit journey path, §5.2.2) */
:root {
  --color-bg: var(--cream-50);
  --color-surface: #FFFFFF;
  --color-surface-warm: var(--cream-100);
  --color-surface-tint: var(--peach-50);
  --color-surface-soft: var(--peach-100);
  --color-text: var(--brown-900);
  --color-text-strong-2: var(--brown-600);
  --color-text-muted: var(--stone-600);
  --color-text-accent: var(--orange-800);
  --color-display-accent: var(--orange-600);   /* ≥24px only */
  --color-brand-decor: var(--orange-500);      /* never text */
  --color-action: var(--orange-750);           /* Option B; Option A = orange-500 + on-action brown-900 */
  --color-action-hover: var(--orange-800);
  --color-on-action: #FFFFFF;
  --color-border-strong: var(--stone-500);
  --color-border-subtle: var(--peach-200);
  --color-focus: var(--brown-900);
  --color-rating: var(--gold-700);
  --color-success:#2E6B3F; --color-warning:#8A5A00; --color-error:#B3261E; --color-info:#1F5A85;

  --font-heading: "Kanit", "Kanit Windows", "Kanit Android", "Kanit Apple", "Prompt", system-ui, sans-serif;            /* [TBD final] */
  --font-body: "Noto Sans Thai Looped", "Noto Sans Thai Looped Windows", "Noto Sans Thai Looped Android", "Noto Sans Thai Looped Apple", "Sarabun", system-ui, sans-serif; /* [TBD final] */
  --font-accent: "Mali", "Mali Windows", "Mali Android", "Mali Apple", "Itim", cursive;                               /* [TBD final] */

  --text-display: clamp(2.125rem, 1.6rem + 2.2vw, 3.25rem);  /* 34→52px */
  --text-h2: clamp(1.625rem, 1.3rem + 1.2vw, 2.125rem);      /* 26→34px */
  --text-h3: clamp(1.25rem, 1.15rem + 0.3vw, 1.375rem);      /* 20→22px */
  --text-body: clamp(1.0625rem, 1rem + 0.25vw, 1.125rem);    /* 17→18px */
  --text-sm: 0.9375rem;                                      /* 15px */
  --leading-body: 1.7;

  --radius-sm: 8px; --radius-md: 14px; --radius-lg: 24px; --radius-pill: 999px;
  --shadow-card: 0 1px 2px rgb(59 35 20 / .05), 0 6px 18px rgb(59 35 20 / .06);

  --target-min: 44px;
  --header-h: 72px;
  --action-bar-h: 64px;
}

/* 3. Motion tokens — defined, zeroed until motion phase (§7.7) */
:root {
  --motion-duration-fast: 0ms;
  --motion-duration-base: 0ms;
  --motion-easing-standard: linear;
}

/* 4. Component aliases (optional) */
.btn-primary { --btn-bg: var(--color-action); --btn-fg: var(--color-on-action); --btn-bg-hover: var(--color-action-hover); }
```

Rules [G]:
1. Lint: no hex values outside `primitives.css`; components reference semantic/component tokens only.
2. `rem` for type and spacing.
3. Grid for page/section layout, Flexbox for component internals; `gap` over margins.
4. Intrinsic responsiveness (`minmax()`, `auto-fit`, `clamp()`); container queries allowed for cards per browser matrix `[TBD]`.
5. Logical properties (`margin-inline`, `padding-block`).
6. `@layer reset, tokens, base, layout, components, utilities;`

### 7.4 Accessibility Baseline (target: WCAG 2.2 AA)

| Area | Requirement | Ref |
|---|---|---|
| Keyboard | All operable; tab order = DOM order | SC 2.1.1, 2.4.3 [S] |
| Skip link | First focusable element | SC 2.4.1 [S] |
| Focus | Visible, ≥ 3:1, not obscured by sticky UI | SC 2.4.7, 1.4.11 [S]; 2.4.11 [V] |
| Targets | ≥ 24px floor; project 44px | SC 2.5.8 [V] |
| Contrast | 4.5:1 text, 3:1 large/UI | SC 1.4.3, 1.4.11 [S] |
| Reflow | No horizontal scroll at 320px (carousels excepted as intended 2D content) | SC 1.4.10 [S] |
| Language | `lang` attributes | SC 3.1.1/3.1.2 [S] |
| Forms | Labels, text errors, suggestions, autocomplete | SC 3.3.1–3.3.3, 1.3.5 [S] |
| Help | Contact in consistent location | SC 3.2.6 [V] |
| Moving content | No autoplay; if added later, pause control | SC 2.2.2 [S] |
| Media | Captions | SC 1.2.2 [S] |
| Reduced motion | Respect `prefers-reduced-motion` (project rule) | SC 2.3.3 AAA [S] |

Note [V]: WCAG 2.2 became a W3C Recommendation on 5 October 2023 with 9 new success criteria; 4.1.1 Parsing was removed.

### 7.5 Performance Baseline (Core Web Vitals)

| Metric | "Good" (75th percentile) | Ref |
|---|---|---|
| LCP | ≤ 2.5 s | [V] |
| INP | ≤ 200 ms | [V] |
| CLS | ≤ 0.1 | [V] |

Applied rules [G]:
1. Hero image → `fetchpriority="high"`, right-sized, AVIF/WebP. On phones the largest paint is the hero text (measured, v1.32), so the stylesheet is asked for before the font files. Every image has `width` and `height`; one that is below the first screen at every width loads late.
2. Fonts: 3 roles, own files, `swap`; the files of the first screen are preloaded per language (Thai pages: Kanit 500/600 and body 400, Thai and Latin; English pages: the Latin ones), the accent font is not; Thai + Basic Latin subsets; fallback faces with metric overrides (§4.2.1). Limit for the shift of the hero: 0.00.
3. Third-party (LINE widgets, analytics, maps, chat) after interaction/idle. Static map by default.
4. Carousels: CSS scroll-snap base; minimal JS for arrows only.
5. Server-rendered/static HTML; no client-side-only rendering of content. Stack `[TBD]`.
6. Budget: ≤ ~150 KB compressed JS on content pages; measure with Lighthouse (lab) + Search Console CWV (field).
7. **Built files (v1.32, P1-A18):** the build joins the styles into one `main.css` (layers kept) and shrinks `main.js` (`build/bundle.mjs`); the sources stay readable. Targets on a phone, slow 4G, 4× slower processor: largest paint ≤ 2.5 s, shift 0.00, home ≤ 500 KB.

### 7.6 SEO & Semantic Structure

1. Unique `<title>` and meta description per page, from `content/seo.json` (v1.32).
2. H1 matches intent; H2s are section titles (services, why, promotions, reviews, articles, contact).
3. English slugs (`/services/braces/`), Thai visible titles.
4. JSON-LD (v1.32), only confirmed facts of `clinic.json`: `Dentist` on home and contact (names, address, phone, hours, map link, Facebook, logo; no postcode, coordinates, price range or founding date), `BreadcrumbList` on service and article pages, `FAQPage` on /faq/. No review or rating data and no dentist's name anywhere.
5. NAP identical to Google Business Profile `[TBD]`.
6. `hreflang` (v1.31): on pages that exist in both languages, `th` and `en`, absolute addresses from `clinic.json` `site_url`. While `site_url` is missing the tags are left out of the preview.
7. `sitemap.xml` (published pages without 404), `robots.txt`, canonicals, helpful 404. Every release needs `site_url` and stops without it (v1.32). Every preview page has `noindex`; in a release only 404 may have it, and the gate stops on any other.
8. Health content: author/reviewer (dentist + license) and last-reviewed date on service and article pages `[TBD]`.
9. **Sharing (v1.32):** Open Graph and Twitter card tags on every page: title, description, address, and a 1200 × 630 picture per language (`share-th.jpg`, `share-en.jpg`) with its alt text from `content/seo.json`. Icons: 48 and 96px, Apple 180px.

### 7.7 Motion

**v1.34 (Phase 2):**

1. CSS motion (`animation`, `@keyframes`, a transition of anything but colour, smooth scrolling) stands only inside `@media (prefers-reduced-motion: no-preference)`. A script that moves something asks `matchMedia('(prefers-reduced-motion: reduce)')` first and then shows a still picture. `check-tokens.mjs` and `check-html.mjs` check this.
2. Shared parts: `motion.css`, joined in last. A piece on one page: its own `<page>.css` and `<page>.js`, asked for by that page only.
3. The final state is the one without motion: with `motion.css` removed, or without JavaScript, everything is visible and usable.
4. A piece stops drawing when it is off screen or the tab is hidden, never traps scrolling, and never covers the booking button.

The hooks below were defined in Phase 0:

| Hook | Location | Later intent (not designed here) |
|---|---|---|
| `--motion-*` tokens | `semantic.css` | Global timing scale |
| `@media (prefers-reduced-motion: no-preference)` | `motion.css` (the build joins it in last, after every layer, v1.32) | Motion of the shared parts |
| `data-reveal` | Section wrappers | Entrance effects |
| `data-state="open|closed"` | Menu, FAQ, banner | State transitions |
| `.is-loading` | Forms, buttons, image slots | Spinner/skeleton |
| `[data-carousel]` | Promo/review carousels | Smooth scroll, optional autoplay with pause |
| Mascot SVG groups (`#mascot-eyes`, `#mascot-arm`) `[TBD asset]` | Illustration | Idle/wave micro-animation |

Rule: removing `motion.css` must never break anything.

### 7.8 Common Pitfalls to Avoid

- Page-builder `div` soup, multiple H1s, megabytes of unused CSS.
- Color-named tokens (`--orange-btn`).
- Lazy-loading the hero image.
- Maps + social plugins + chat widget on every page.
- `user-scalable=no`.

### 7.9 Print (v1.23, P1-A3)

1. Paper has no screen controls: the phone action bar, the menu button and the carousel arrows are `display: none` in `@media print`.
2. Every sideways scroller (the carousel tracks; the Services list below 768px) wraps in print (`flex-wrap: wrap; overflow: visible`): no scrollbar, every card and service prints whole, nothing past the page edge.
3. Paper decorations (hearts, sparkles, stickers, tape, doodles, the large quote mark) stay hidden in print, each by its own component rule.
4. The print block lives at the end of `components.css` (components layer), so it wins over the header's container-query rules of the same weight; colours only through tokens. Checked by layout check "Task 9B" (A4 at 718 and 794px, print emulation).

---

## 8. Essential Additions for a Production Dental Website (Thailand)

> **Not legal advice.** These are known boundaries to design around. Final compliance must be confirmed with the clinic's licensee/operator (ผู้ดำเนินการสถานพยาบาล) and, as needed, กรมสนับสนุนบริการสุขภาพ (สบส.) or the provincial health office (สสจ.).

### 8.1 Advertising & Claims Boundary (พ.ร.บ.สถานพยาบาล พ.ศ. 2541)

**Standard [V]:**
- Advertising or commercial announcements by a medical facility must be approved by the licensing authority — submitted to สบส. or the provincial health office where the facility is located — **before each publication**.
- Per the สบส. legal division (reported March 2025): showing only the facility's name and location needs no approval; once services, prices, promotions, or doctors' expertise are shown, it is advertising.
- MOPH Notification No. 11 (B.E. 2546) under section 38 prohibits false or exaggerated advertising, including (among 18 listed prohibitions) misleading statements and implying personnel, equipment, or tools the facility does not provide.
- สบส. updated its advertising manual in 2026; unsubstantiated comparative/praising phrases such as "ดีที่สุดในย่าน" and "นวัตกรรมใหม่ล่าสุด" cannot be used.

**Applied rules [G based on V]:**
1. Treat the whole website as advertising for planning. Build a content inventory and route it through approval before launch `[TBD - approval process/status]`.
2. CMS field per page/card: approval reference + expiry. Public display of approval number if required `[TBD]`.
3. **High-risk — mockup OK as `[PH]`, production only with approval:** prices and "starting from" prices; promotions/discounts; reviews/testimonials and star ratings; before/after images; superlatives/comparatives; guarantees; technology/equipment claims; "expert/specialist" claims (incl. mockup chip "ทันตแพทย์ผู้เชี่ยวชาญ").
4. **Banned copy:** "ดีที่สุด", "อันดับ 1", "ที่เดียวในไทย", "หายขาด", "ไม่เจ็บแน่นอน", "ไม่เจ็บ 100%", "ราคาถูกที่สุด", "ล้ำสมัยที่สุด", "นวัตกรรมใหม่ล่าสุด", "สะอาดที่สุด" and English equivalents.
5. Images show only staff, rooms, equipment Dente actually has; model images never presented as Dente patients.
6. Re-check the current สบส. manual before launch and yearly.

**Low-risk, high-value trust signals [G/V]:** facility license number (11 digits, as on the physical sign) — real since v1.20: 80103008462 (§9.1), in the footer; dentists' names + license numbers, verifiable via the Thai Dental Council website `[TBD]`; real address and photos; hours.

> Note [V]: a dental clinic's physical sign must use purple lettering on white with the 11-digit license number. This doesn't dictate the web palette, but the web should show the same license number so patients can match site and storefront.

### 8.2 Medical Disclaimer [G]

- TH: "ข้อมูลในเว็บไซต์นี้เป็นความรู้ทั่วไป ไม่ใช่การวินิจฉัยหรือการรักษา ผลการรักษาขึ้นอยู่กับแต่ละบุคคล กรุณาปรึกษาทันตแพทย์เพื่อรับการตรวจและคำแนะนำที่เหมาะสม"
- EN: "Information on this website is general and is not a diagnosis or treatment. Results vary by individual. Please consult a dentist for examination and advice."
- Placement: footer (all pages) + end of each service and article page. Wording `[TBD - owner/legal review]`.
- After-hours emergency guidance `[TBD - clinic policy]`; no online triage or symptom checkers.

### 8.3 Booking / Contact Handoff Flow

Channels `[TBD - confirm]`: LINE OA (`@dente` `[PH]`) · phone · web request form · online booking system · walk-in.

**Handoff component (all CTA paths):**
```
[นัดหมายผ่าน LINE @dente]  → LINE OA link [PH]; helper: "ตอบกลับในเวลาทำการ {TBD}"
[โทร {เบอร์ TBD}]           → tel: link + hours
[กรอกแบบฟอร์ม]              → /contact/#form
```

**Form (minimum):**
| Field | Required | Notes |
|---|---|---|
| ชื่อ | Yes | `autocomplete="name"` |
| เบอร์โทร | Yes | `type="tel"` |
| ช่องทางให้ติดต่อกลับ | Yes | โทร / LINE |
| บริการที่สนใจ | Optional | Select list — **no free-text symptoms** |
| วัน/ช่วงเวลาที่สะดวก | Optional | Labelled "ยังไม่ใช่การยืนยันนัด" unless real-time booking exists |
| ความยินยอม (PDPA) | Yes | **Unticked** checkbox + privacy notice link |

**PDPA [V/G]:**
- Health data is sensitive personal data under Thailand's PDPA; explicit consent is required to collect/use/disclose it (outside specific legal bases). → **Rule:** the web form collects contact data + service interest only; health history is taken at the clinic. Legal confirmation `[TBD]`.
- Consent cannot be implied; consent boxes unticked by default [V].
- Consent requested before/at collection, in clear plain language, not deceptive [V].
- Non-essential cookies (analytics, ad pixels) only after consent; banner must not hide focused elements or the action bar. Tool `[TBD]`.
- Privacy notice: controller identity, purposes, retention, rights, contact `[TBD - legal]`.
- HTTPS only; no personal data in URLs; defined recipient and retention `[TBD]`.

**After submit:** message with response time + alternate channel; no auto-redirect; no dead end.

### 8.4 Analytics (minimal) [G]

Events after consent: `cta_click` {channel: line/phone/form, location: header/hero/bar/section/promo}, `form_submit_success`, `form_submit_error`, `directions_click`, `promo_view_details`. No personal data in events.

### 8.5 Content Operations [G]

- Each page/card: owner + last-reviewed date.
- Promotions: mandatory start/end dates; auto-unpublish.
- Reviews: source, date, consent record.
- Articles: dentist reviewer + review date.
- Dentist roster changes → update within the same week.
- **What a release publishes (v1.33, P1-A19):** only what is confirmed. A statement nobody has confirmed (`clinic.json` `confirmed`: hero note, sterilise label, "no advance payment", First visit) and a photo that is not signed off (reception, play corner) are left out whole, without a gap or a badge; in a preview they carry the badge. The same holds for every service, dentist, review, article, question, promotion, the about page and the English pages.
- **What stops a release (v1.33):** the AI hero photo or an unsigned one, an unchecked LINE address, no published service, an unapproved or incomplete privacy page, no `site_url`, and any placeholder marker left on a page. Never weaken this list to get a release out.
- **Notes for developers** (HTML comments) are read by the gate and then removed: they are never published (v1.33).
- **Everything open** is printed by `node build.mjs --status`, in Thai, by who can close it.

### 8.6 Common Pitfalls to Avoid

- Launching mockup prices/reviews as if real.
- Unmoderated review widgets.
- Free-text symptoms field without explicit consent.
- Pre-ticked consent.
- Form submissions to a personal inbox with no retention policy.

---

## 9. Dente Clinic Project Fact Sheet (fill — do not guess)

> Format: value · confirmed by · date. `[PH]` = mockup placeholder accepted.

### 9.1 Clinic Identity

| Field | Value |
|---|---|
| Clinic name (TH / EN) | Dente Clinic (EN, from mockup) · TH `[TBD - Confirm with Owner]` |
| Legal entity name | [TBD - Confirm with Owner] |
| Facility license no. (11 digits) | 80103008462 (v1.20: Pao 2026-12-11, staff info file; footer + hero chip "ใบอนุญาตสถานพยาบาล") |
| Licensee / operator | Licensee (ผู้รับอนุญาต): ทพญ.จิราภรณ์ พัฒนธรรมรัตน์ (v1.20: Pao 2026-12-11; not shown on the site, v1.7). Operator (ผู้ดำเนินการ): [TBD - Confirm with Owner] |
| Branches | [TBD - Confirm with Owner] |
| Address (TH / EN) | [TBD - Confirm with Owner] |
| Map link / coordinates | [TBD - Confirm with Owner] |
| Parking / transit | [TBD - Confirm with Owner] |
| Opening hours | [TBD - Confirm with Owner] (mockup text unreadable) |
| Holiday policy | [TBD - Confirm with Owner] |
| Domain | [TBD - Confirm with Owner] |
| Logo files (SVG, mascot lockup) | [TBD - Confirm with Owner] |
| Brand colors | Mockup v1 hues (§3.2) — CTA option A/B `[TBD]` |
| Fonts | `[TBD]` from §4.2.1 candidates |
| Tagline | "Your Smile, Our Care" (mockup) `[TBD - confirm wording]` |
| Voice: ค่ะ / ครับ / neutral | [TBD - Confirm with Owner] |

### 9.2 Services

Mockup shows 7: ทันตกรรมทั่วไป, ทันตกรรมเด็ก, จัดฟัน, รากฟันเทียม, จัดฟันใส, ฟอกสีฟัน, ทันตกรรมความงาม — `[PH - confirm list, names, and order]`.

| Service (TH) | EN | Slug | Description approved | Fee policy | Duration | Reviewed by |
|---|---|---|---|---|---|---|
| ทันตกรรมทั่วไป `[PH]` | General dentistry | `general` | [TBD] | [TBD] | [TBD] | [TBD] |
| ทันตกรรมเด็ก `[PH]` | Pediatric dentistry | `kids` | [TBD] | [TBD] | [TBD] | [TBD] |
| จัดฟัน `[PH]` | Braces | `braces` | [TBD] | [TBD] | [TBD] | [TBD] |
| รากฟันเทียม `[PH]` | Dental implants | `implants` | [TBD] | [TBD] | [TBD] | [TBD] |
| จัดฟันใส `[PH]` | Clear aligners | `clear-aligners` | [TBD] | [TBD] | [TBD] | [TBD] |
| ฟอกสีฟัน `[PH]` | Teeth whitening | `whitening` | [TBD] | [TBD] | [TBD] | [TBD] |
| ทันตกรรมความงาม `[PH]` | Cosmetic dentistry | `cosmetic` | [TBD] | [TBD] | [TBD] | [TBD] |

### 9.3 Dentists & Staff

| Name | Title | Dental Council license no. | Certified specialty | Photo | Consent to publish |
|---|---|---|---|---|---|
| [TBD] | [TBD] | [TBD] | [TBD] | [TBD] | [TBD] |

### 9.4 Fees & Payment

| Field | Value |
|---|---|
| Publish prices? | [TBD - Confirm with Owner] |
| Price list | [TBD] (mockup "39,999 บาท" is `[PH]`) |
| Payment methods | [TBD] |
| Social security / insurance accepted | [TBD] |
| Installments | [TBD] |

### 9.5 Promotions

| Promotion | Price / terms | Start | End | Approval ref. |
|---|---|---|---|---|
| รากฟันเทียม `[PH]` | 39,999 บาท `[PH]` | [TBD] | [TBD] | [TBD] |
| โปรแกรมฟันเด็ก `[PH]` | [TBD] | [TBD] | [TBD] | [TBD] |
| จัดฟัน `[PH]` | X,XXX บาท `[PH]` | [TBD] | [TBD] | [TBD] |
| ฟอกสีฟัน `[PH]` | [TBD] | [TBD] | [TBD] | [TBD] |

### 9.6 Social Proof

| Item | Value | Source | Approved |
|---|---|---|---|
| Review policy (source, consent, display name) | [TBD] | | |
| Reviews for launch | [TBD] (mockup reviews are `[PH]`) | | |
| Years in operation | [TBD] | | |
| Awards/certifications | [TBD] | | |

### 9.7 Contact & Booking Channels

| Channel | Value | Hours / response | Handler |
|---|---|---|---|
| LINE OA | `@dente` `[PH]` | [TBD] | [TBD] |
| LINE add-friend URL | [TBD - from LINE OA Manager] | | |
| Phone | [TBD] | [TBD] | [TBD] |
| Facebook / IG / TikTok | [TBD] | | |
| Email | [TBD] | | |
| Form recipient | [TBD] | [TBD] | [TBD] |
| Online booking system | [TBD] | | |
| After-hours guidance | [TBD] | | |

### 9.8 Compliance & Legal

| Field | Value |
|---|---|
| Advertising approval status | [TBD - Confirm with Owner] |
| Approval number display requirement | [TBD] |
| PDPA controller / DPO contact | [TBD] |
| Privacy notice | [TBD - legal] |
| Cookie consent tool | [TBD] |
| Disclaimer wording approved | [TBD] |
| Photo/model releases (incl. minors) | [TBD] |

### 9.9 Technical

| Field | Value |
|---|---|
| Stack / CMS | [TBD] |
| Hosting | [TBD] |
| Browser support matrix | [TBD] |
| Languages at launch | [TBD] |
| Analytics | [TBD] |

---

## 10. Pre-Build Foundation Checklist (Go / No-Go)

### 10.0 Mockup Gate (Phase 0 → 1)
- [ ] CTA color option A or B chosen (§3.2.4)
- [ ] All text/background pairs in mockup re-colored to semantic tokens (gray body/nav text fixed)
- [ ] Font trio chosen; Thai tone-mark test passed
- [ ] Mobile mockups for Home, Service detail, Promotions, Reviews, Contact
- [ ] Every component drawn in all states (§6.2.2)
- [ ] Every `[PH]` price/review visibly marked "ตัวอย่าง" in design files
- [ ] Mockup issues in §13 resolved or accepted with reason

### 10.1 Content & Facts — Gate
- [ ] §9.1 identity, address, hours, license no. confirmed
- [ ] §9.2 service list confirmed (drives sitemap)
- [ ] §9.7 channels confirmed; real LINE link replaces `@dente` `[PH]` if different
- [ ] Price publishing decision
- [x] TH-only or TH+EN decision: Thai, with English home, services and contact (v1.31)
- [ ] Advertising approval path confirmed (§8.1)
- [ ] Review policy confirmed

### 10.2 Design Foundation — Gate
- [ ] All pairs ≥ 4.5:1 (3:1 large/UI) — verified with a checker on final colors
- [ ] Spacing, type, radius, ratio tokens locked
- [ ] Above-the-fold rule met at 360×640
- [ ] Photography plan (real shoot or interim policy) agreed
- [ ] Mascot/illustration asset set delivered as SVG

### 10.3 Engineering Foundation — Gate
- [ ] Token files scaffolded; lint blocks hex outside primitives
- [ ] HTML skeleton: landmarks, skip link, `lang`
- [ ] `scroll-padding` for sticky header/bar
- [ ] Image pipeline (AVIF/WebP, widths, dimensions)
- [ ] Font subsetting + preload
- [ ] Carousel: scroll-snap base, 44px named controls, no autoplay
- [ ] Form: labels, autocomplete, errors, unticked PDPA consent, HTTPS, no PII in URL

### 10.4 QA Before Launch
- [ ] Keyboard walkthrough of all pages + full booking path
- [ ] Screen reader smoke test (VoiceOver iOS, TalkBack Android, Thai voice)
- [ ] 200% zoom and 320px reflow
- [ ] Text-spacing override test (SC 1.4.12)
- [ ] Outdoor/brightness check on a real phone at 50% brightness
- [ ] Lighthouse lab check; field monitoring set up (Search Console CWV)
- [ ] Real devices: mid/low Android on 4G + iPhone Safari
- [ ] grep: no `[TBD]`, `[PH]`, "ตัวอย่าง", "X,XXX" in production build
- [ ] Banned-phrase scan (§8.1) + spelling glossary scan (§4.4.5)
- [ ] tel:, LINE, maps, privacy links work
- [ ] Structured data validated; unique titles/descriptions
- [ ] 404, favicon, OG image present
- [ ] Expired promotions auto-hide (test with past end date)

### 10.5 Pre-Motion Gate
- [ ] Site fully usable with `motion.css` removed
- [ ] `prefers-reduced-motion` strategy documented
- [ ] Field CWV baseline recorded

---

## 11. Sources

Verified while preparing this document **[V]**:

1. web.dev — *How the Core Web Vitals metrics thresholds were defined*. https://web.dev/articles/defining-core-web-vitals-thresholds
2. Google Search Central — *Understanding Core Web Vitals and Google search results*. https://developers.google.com/search/docs/appearance/core-web-vitals
3. W3C WAI — *What's New in WCAG 2.2*. https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
4. กรมสนับสนุนบริการสุขภาพ — *คู่มือการจัดการโฆษณาสถานพยาบาล* (PDF). https://hss.moph.go.th/webs/law/fileupload_doc/2023-03-22-7-21-3471541.pdf
5. กรุงเทพธุรกิจ — approval required before each publication. https://www.bangkokbiznews.com/social/971857
6. กรุงเทพธุรกิจ — MOPH Notification No. 11 (2546), 18 prohibitions. https://www.bangkokbiznews.com/social/688936
7. ข่าวสด — สบส. updated manual; banned phrase examples (2026). https://www.khaosod.co.th/special-stories/news_10201411
8. HDmall — summary of สบส. guidance on what needs approval (secondary; confirm with สบส.). https://hdmall.co.th/work-with-us/resources/hospital-advertising-rules/index.md
9. ฐานเศรษฐกิจ — dental clinic legitimacy markers. https://www.thansettakij.com/business/110444
10. DLA Piper — *Data Protection in Thailand*. https://www.dlapiperdataprotection.com/index.html?c=TH
11. Securiti — PDPA consent requirements. https://securiti.ai/pt-br/blog/consent-requirements-under-thailands-data-protection-framework
12. Tilleke & Gibbins — *Operationalising PDPA*. https://www.tilleke.com/insights/thailand-operationalising-pdpa-lawful-basis-sensitive-personal-data-and-data-processing-safeguards/
13. LINE Developers — *LINE Login button design guidelines* (#06C755, white text/logo, hover/press). https://developers.line.biz/en/docs/line-login/login-button/
14. LINE Creative — *LINE Wordmark* (brand color LINE Forest green #06C755). https://creative.line.me/guide/brand-guideline/logo-en
15. LINE Developers — *Gain friends of your LINE Official Account* (Add Friend button/link). https://developers.line.biz/en/docs/messaging-api/sharing-bot/
16. LINE Developers — *Use LINE features with the LINE URL scheme* (`oaMessage`, `ti/p`, percent-encoding, no-LINE behavior). https://developers.line.biz/en/docs/messaging-api/using-line-url-scheme
17. LINE Developers — *Using LINE features with the LINE URL scheme* (LINE Login docs; supported schemes, no-install fallback, PC behavior). https://developers.line.biz/en/docs/line-login/using-line-url-scheme/
18. Google Search Central — *Temporarily pause or disable a website* (503, Retry-After, robots.txt). https://developers.google.com/search/docs/crawling-indexing/pause-online-business

Standards referenced, not re-fetched **[S]** — confirm during implementation:
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- W3C WAI Carousels tutorial: https://www.w3.org/WAI/tutorials/carousels/
- WAI-ARIA Authoring Practices: https://www.w3.org/WAI/ARIA/apg/
- HTML Living Standard: https://html.spec.whatwg.org/
- MDN Web Docs: https://developer.mozilla.org/
- schema.org `Dentist`: https://schema.org/Dentist
- Nielsen Norman Group: https://www.nngroup.com/
- Google Fonts (license info per family): https://fonts.google.com/

---

## 12. Open Questions

1. **Booking reality:** real-time booking or staff-confirmed request via LINE? (CTA wording "จองคิว" vs "นัดหมาย".)
2. **CTA color:** Option A (exact orange + brown text) or B (deeper orange + white text)?
3. **Advertising approval:** who submits, and are promotions/reviews/prices approved for launch?
4. **Unreadable mockup nav item** — what is it (branches/locations?).
5. **Language scope:** answered (v1.31, §1.2.1 rule 6): Thai, with English home, services and contact.
6. **Primary audience emphasis:** the mockup leads with children/families — confirm that pediatric/family is the positioning. v1.20: Pao's estimate (2026-12-11) is mostly working adults, mainly women; not yet confirmed by the client.
7. **Stack/CMS and content maintainer.**

---

## 13. Client Mockup v1 — Audit Against This Reference

What to keep and what to change when turning the mockup into the build. ✓ = keep, △ = adjust.

| # | Area | Mockup | Action |
|---|---|---|---|
| 1 | Overall mood | Cream/peach, warm, friendly, mascot | ✓ Keep; matches brand direction |
| 2 | Section order | Hero → Services → Why → Promotions → Reviews → Articles+Contact | ✓ Keep; △ add "first visit" steps (§1.2.2) and footer with license/disclaimer |
| 3 | Hero headline | Dark brown + orange second line | ✓ Keep; △ orange line → `--color-display-accent` (current orange 2.54:1 fails) |
| 4 | Body & nav text | Light gray | △ → `--color-text-muted` / `--color-text` (current ~2.2–2.9:1 fails) |
| 5 | Primary CTA | Bright orange, white text | △ Option A or B (§3.2.4); current 2.63:1 fails |
| 6 | Outline buttons | Pale orange border/text | △ Border/text `--color-text-accent` |
| 7 | Small text (services, tiles, reviews, contact) | ~11–13px | △ Minimum 15px; descriptions 15px, body 17px |
| 8 | Trust chips | 3 chips incl. "ทันตแพทย์ผู้เชี่ยวชาญ" | ✓ Pattern; △ wording must be verifiable/approved (§8.1) |
| 9 | Script accents | 3–4 handwritten phrases across hero/why | △ Max one per viewport; not overlapping photo or text |
| 10 | Hero photo | Model child, AI/stock look | ✓ OK as `[PH]`; △ production: real or properly released image, not implied patient |
| 11 | Services | 7 circles in one row | ✓ Desktop; △ mobile grid/scroll per §2.2.4; padded circle crops |
| 12 | Why Dente | Clinic photo + 6 tiles + quote + mascot | ✓ Keep; △ tiles not styled like clickable cards |
| 13 | Promotions | Horizontal cards, prices, carousel arrows | ✓ Structure; △ add validity + terms link, uniform card structure, 44px arrows, no autoplay, "ตัวอย่าง" on `[PH]` prices, approval before launch |
| 14 | Reviews | Stars + quotes + avatars, carousel | ✓ Structure; △ stars need text score; real reviews only with policy; approval before launch |
| 15 | Articles | 3 cards | ✓ Keep if ≥ 3 real dentist-reviewed articles at launch |
| 16 | Contact + map | Icon list + map image | ✓ Keep; △ static map + directions link; text hours |
| 17 | LINE button | Green icon in header | ✓ Keep official colors; △ accessible name; no white text labels on LINE green |
| 18 | Spelling | "โปรโมชั่น" | △ "โปรโมชัน" (§4.4.5) |
| 19 | Section spacing | Tight between bands | △ ≥ `--space-8` desktop |
| 20 | Footer | Not shown | △ Design footer: legal name, license no., address, contact, privacy, disclaimer |

---

# PART II — Conversion & Operations Playbooks

> Part II builds on Part I. It does not repeat token, component, or legal basics; it references them (§x.x). Same evidence labels (§0.4).

---

## 14. Conversion, Booking & Trust Architecture

### 14.1 CTA Placement & Friction Reduction

#### 14.1.1 Universal Standard & Rationale

- **Every step costs people [G]:** each extra field, screen, or app switch loses some visitors. In healthcare, a vague next step ("what happens after I tap?") adds anxiety friction on top of effort friction. Reduce both: fewer steps *and* clear expectations.
- **Reachability [G]:** on phones, actions in the lower part of the screen are easier to reach one-handed. A persistent bottom bar puts the main actions there without covering content if it reserves its own space.
- **Help in a consistent place [V]:** WCAG 2.2 SC 3.2.6 — contact mechanisms keep the same relative position across pages.
- **Focus not obscured [V]:** SC 2.4.11 — sticky CTAs must never fully hide a focused element.
- **LINE deep links [V]:** LINE documents an `oaMessage` URL that opens a chat with the Official Account, optionally with a pre-filled text message, and a `ti/p` URL that opens the account's profile, or the 1-on-1 chat if the user is already a friend. The LINE ID must be percent-encoded in UTF-8 (e.g., `@` becomes `%40`). If LINE isn't installed, `https://line.me/R/` links open a browser page asking the user to download LINE. On a PC, the `ti/p` link shows a web profile or a QR code depending on the account's settings. The old `line://` scheme is deprecated; use `https://line.me/R/`.

#### 14.1.2 Applied Rule for Dente Clinic

**A. CTA Hierarchy (site-wide)**

| Level | Action | Where | Style |
|---|---|---|---|
| 1 — Primary | นัดหมาย/จองคิวผ่าน LINE | Hero, header, bottom bar, end of every service/promo page | Primary button (§6.2.2) |
| 2 — Alternate | โทรหาคลินิก | Bottom bar, contact block, footer | Secondary / icon + label |
| 3 — Low-commitment | ดูบริการ / มาครั้งแรกทำอะไรบ้าง / ดูเส้นทาง | Hero secondary, section links | Secondary / text link |
| 4 — Fallback | Web request form | /contact/ only (+ link from failure states) | Form (§8.3) |

Rule: max **one Level-1 button per viewport** (the sticky bar counts as the persistent one; don't also put a primary button in the same viewport's footer area on mobile).

**B. CTA Placement Map**

| Page | Placement |
|---|---|
| Home | Header button · hero primary + secondary · after "Why Dente" (inline, one line + button) · end of Promotions · final contact block · mobile bottom bar |
| Service detail | Under H1 intro (after "เหมาะกับใคร") · end of page · bottom bar. **Not** between every sub-section |
| Promotion detail | After price + conditions (never before conditions) · end |
| Article | End only (+ bottom bar). Articles inform; aggressive CTAs mid-article reduce credibility |
| Contact | Channels list at top, address and Maps button after it (v1.29, Pao: no form, and no map without a real image) |

**C. Friction Rules**

1. **Pre-filled LINE message [V/G]:** the CTA opens `https://line.me/R/oaMessage/%40dente/?{encoded text}` `[PH: real ID]`, with context-aware text so the user doesn't have to compose:
   - Generic: `สวัสดีค่ะ/ครับ ต้องการนัดหมาย`
   - From a service page: `สนใจนัดหมาย: {ชื่อบริการ}`
   - From a promo: `สนใจโปรโมชัน: {ชื่อโปรโมชัน}`
   - **Never** pre-fill symptoms or health details (PDPA, §8.3). Confirm with the clinic that the OA account accepts `oaMessage` links and that staff see these messages `[TBD]`.
2. **Desktop LINE path [V/G]:** on desktop, the same link shows a web profile or a QR code. Additionally show the LINE ID as text and a QR image in the contact block, with copy "สแกนด้วยมือถือเพื่อแชทกับคลินิก". v1.29: no QR until Pao has confirmed that it opens the official account; the LINE ID stays as text.
3. **No LINE installed [V/G]:** the `https://line.me/R/` link falls back to a LINE download page — so phone and form must always be visible next to LINE, never hidden behind it.
4. **Expectation microcopy under every Level-1 CTA [G]:** one line answering "what happens next", e.g., "แอดมินตอบกลับในเวลาทำการ {TBD}" or "ยังไม่เสียค่าใช้จ่ายจนกว่าจะยืนยันนัด" `[TBD - only if true]`.
5. **Form length [G]:** 3 required fields max (name, phone, contact preference) + consent (§8.3). No account creation, no email required, no CAPTCHA puzzles (use honeypot + server rate-limit, §15.2).
6. **Phone [S]:** `tel:` with E.164 number; show the number as text (users copy it, desktop users dial manually).
7. **Opening hours beside contact actions [G]:** reduces "calls at 22:00 then gives up". Show hours as static text; avoid a live "เปิดอยู่ตอนนี้" badge unless it is computed server-side with Thai time zone + holiday calendar (§15.2 — a wrong "open" badge is worse than none).
8. **No interstitials [G]:** no popup offering promotions on entry; no exit-intent modals. They block content and conflict with the calm direction.

**D. Bottom Action Bar Spec (mobile)**

```
┌─────────────┬─────────────┬───────────────────┐
│ ☎ โทร       │ LINE icon   │  นัดหมายผ่าน LINE  │  ← primary fill, widest
└─────────────┴─────────────┴───────────────────┘
height --action-bar-h (64px) + safe-area inset
```

- Appears on all pages < `--bp-lg`; hidden while the mobile menu is open and while the on-screen keyboard is open on form pages (avoid covering inputs).
- Body gets `padding-bottom` = bar height so the footer is never covered.
- If the LINE ID is not confirmed for launch, the bar degrades to [โทร] [ดูเส้นทาง].

**E. Measurement [G]**

Funnel events (after consent, §8.4): `cta_click{channel,location,page_type}` → `line_open` (proxy: click) → booking confirmed (offline, from clinic records `[TBD]`). Compare CTA locations monthly; remove placements with near-zero use rather than adding more buttons.

#### 14.1.3 Common Pitfalls to Avoid

- Floating LINE bubble + chat widget + bottom bar + back-to-top button all at once.
- "จองคิว" that leads to a page with another "จองคิว" button (double hop).
- A CTA before the price conditions on promo pages.
- LINE-only contact (fails for desktop and non-LINE users).
- Pre-filled messages that include personal/health data.

---

### 14.2 Social Proof & Trust Signals

#### 14.2.1 Universal Standard & Rationale

- **Credibility gradient [G]:** proof is stronger the more a visitor can verify it independently. Rank: *verifiable facts* (license numbers, named dentists, real address/photos) > *process evidence* (how sterilization is done, shown) > *third-party reviews with source* > *self-hosted testimonials* > *unsupported claims*.
- **Specificity beats superlatives [G]:** "ทันตแพทย์ 3 ท่าน ตรวจสอบใบอนุญาตได้ที่ทันตแพทยสภา" is stronger than "ทีมแพทย์มืออาชีพ" — and superlatives are restricted for clinics anyway (§8.1).
- **Authentic review patterns [G]:** real review sets show variation (length, tone, some 4-star), dates, and a source. Uniform 5-star, same-length, same-style quotes with stock avatars read as fake — the exact "รีวิวปั่น" impression to avoid.
- **Regulation [V]:** advertising that implies personnel, equipment, or tools the facility doesn't provide is prohibited (MOPH Notification No. 11); reviews, expertise, and promotions are advertising content requiring approval (§8.1).

#### 14.2.2 Applied Rule for Dente Clinic

**A. Trust Signal Inventory & Placement**

| Signal | Evidence required | Placement |
|---|---|---|
| Facility license no. | License document `[TBD]` | Footer (every page), contact page, hero chip (optional) |
| Dentist names + license nos. | Dental Council records `[TBD]` | Dentist cards, service pages ("ดูแลโดย"), article reviewer line |
| Real clinic photos | Photoshoot `[TBD]` | Why Dente, About, Contact |
| Sterilization / cleanliness process | Real SOP + photos of the actual sterilization area `[TBD]` | About ("ความสะอาด"), service pages (short line), FAQ |
| Equipment | Only equipment the clinic owns; named generically unless approved | Service pages; no brand-name tech boasts without approval |
| Third-party reviews | Source (e.g., Google), date, consent | Reviews section/page |
| Years in operation / patient count | Documented `[TBD]` | Only if verifiable; otherwise omit |
| Memberships / certifications | Certificates `[TBD]` | About |

**B. Cleanliness Communication Pattern**

Show the process, not the adjective:
```
ความสะอาดที่คุณตรวจสอบได้
1. {ขั้นตอนฆ่าเชื้อจริง [TBD]}         [photo of real sterilization room]
2. {อุปกรณ์ใช้ครั้งเดียว: รายการ [TBD]}
3. {การทำความสะอาดยูนิตทำฟันระหว่างคนไข้ [TBD]}
```
Banned: "สะอาดที่สุด", "ปลอดเชื้อ 100%", "มาตรฐานระดับโลก" (unless a named, verifiable certification).

**C. Dentist Profile Fields (required set)**

Photo (consistent style, §5.2.3) · title + full name · Dental Council license no. · degree(s) and institution · certified specialty (only as certified) · services they perform · languages spoken `[TBD]` · one-sentence approach in their own words (approved). No "อันดับ 1 / มือหนึ่ง" phrasing.

**D. Review Rules (authenticity)**

1. Source of truth: Google Business Profile reviews (recommended) or a documented clinic process `[TBD policy]`.
2. Each displayed review shows: text (word for word, v1.26), star score in text (a Facebook recommendation: "แนะนำบน Facebook"), source label, the reviewer's initial, and the date (month/year) when it is known.
3. Selection: show a representative mix, not only the highest; include reviews mentioning practical topics (waiting time, explanation, kids). Do not hide all < 5-star reviews `[G]`.
4. No incentivized reviews unless clearly disclosed `[G]`; no staff/family reviews.
5. Link "ดูรีวิวบน Google" (v1.26 wording) to the real profile — lets visitors verify.
6. No invented or AI-written reviews in production, ever. Mockup reviews are `[PH]` and marked "ตัวอย่าง".
7. No before/after or outcome claims inside quotes without approval (§8.1); edit-out is not allowed, so choose another review instead.
8. Reviews are high-risk advertising content → approval gate (§8.1).

**E. Visual Anti-"Fake" Checklist**

- [ ] Varied quote lengths (cards clamp to 3 lines, full text on /reviews/)
- [ ] Real or initials avatars — no stock faces
- [ ] Dates visible
- [ ] Source visible
- [ ] Star score as text
- [ ] No "1,000+ รีวิว 5 ดาว" banner unless verifiable live from source

#### 14.2.3 Common Pitfalls to Avoid

- Stock-photo avatars on reviews.
- Every review exactly 5 stars and 2 lines.
- "ทีมแพทย์ผู้เชี่ยวชาญ" without names.
- Trust badges/icons that look like certifications but aren't.
- Equipment photos from a supplier catalog.

---

### 14.3 Healthcare / Service Disclaimer Boundaries

#### 14.3.1 Universal Standard & Rationale

- **Information ≠ diagnosis [G]:** a website can educate and describe services; it must not tell an individual what they have or what treatment they need.
- **Disclaimers work near the claim [G]:** a footer-only disclaimer doesn't qualify a price shown three screens up. Conditions belong next to the thing they condition.
- **Prices and promotions are advertising [V]:** showing services, prices, promotions, or doctors' expertise makes content advertising that needs approval (§8.1).

#### 14.3.2 Applied Rule for Dente Clinic

**A. Content Classification Matrix**

Every content block is tagged with one class in the CMS; the class determines required qualifiers.

| Class | Examples | Required qualifier (placed adjacent) | Approval |
|---|---|---|---|
| C1 Facility info | Name, address, hours, map | — | Not required for name/location only [V]; confirm hours/closure notices `[TBD]` |
| C2 General education | Articles, "how to brush" | Education disclaimer (short) + reviewer + date | `[TBD]` — treat as advertising if it promotes a service |
| C3 Service description | Service pages | "ผลการรักษาขึ้นอยู่กับแต่ละบุคคล" + "ต้องตรวจประเมินโดยทันตแพทย์ก่อน" | Required |
| C4 Price | Fee list, "เริ่มต้น" | Price condition line (see B) | Required |
| C5 Promotion | Promo cards/pages | Full terms block (see C) | Required |
| C6 Testimonial | Reviews | Source + date + "ประสบการณ์เฉพาะบุคคล" | Required |
| C7 Practitioner | Dentist profiles | License no. | Required if it states expertise |

**B. Price Language Templates**

| Situation | Template |
|---|---|
| Fixed price | `{ราคา} บาท / {หน่วย เช่น ต่อซี่}` + `ราคานี้รวม: {รายการ}` `[TBD]` |
| Starting price | `เริ่มต้น {ราคา} บาท` + adjacent: `ราคาจริงขึ้นอยู่กับสภาพช่องปากและแผนการรักษา ทันตแพทย์จะแจ้งค่าใช้จ่ายก่อนเริ่มทุกครั้ง` |
| Range | `{ต่ำสุด}–{สูงสุด} บาท` + same condition line |
| No price | `ประเมินค่าใช้จ่ายหลังตรวจ` + CTA to consult |

Rules: price and its condition line are one component (can't be separated by layout or truncation, §15.2); "เริ่มต้น" only if a real patient can get that price `[G]`; prices include/exclude VAT stated `[TBD]`.

**C. Promotion Terms Block (required fields)**

```
{ชื่อโปรโมชัน}
ราคา/ส่วนลด: …
ระยะเวลา: {วันเริ่ม} – {วันสิ้นสุด}
เงื่อนไข: ต้องผ่านการตรวจประเมินโดยทันตแพทย์ / สำหรับ {กลุ่ม} / {จำนวนจำกัด ถ้ามี}
ไม่ร่วมกับ: {โปรโมชันอื่น/สิทธิ์อื่น}
ราคานี้รวม/ไม่รวม: …
เลขที่อนุมัติโฆษณา: {ถ้ากำหนดให้แสดง [TBD]}
```
On cards: price + condition in one line, when there is one (v1.29, Pao; v1.28 had left it out) + validity + "ดูเงื่อนไข" link. Full block on the promo detail page. A promo without an end date cannot be published (CMS validation, §15.3).

**D. Disclaimer Placement**

| Location | Text (short form, final wording `[TBD - legal]`) |
|---|---|
| Footer (all pages) | Full disclaimer (§8.2) |
| Service page, after "รู้สึกอย่างไร"/aftercare | "ข้อมูลนี้เป็นความรู้ทั่วไป ไม่ใช่การวินิจฉัย ผลการรักษาขึ้นอยู่กับแต่ละบุคคล" |
| Article end | Same + "ตรวจทานโดย {ทพ./ทพญ.} เมื่อ {วันที่}" |
| Price/promo | Condition line (B/C) |
| Reviews section | "รีวิวเป็นประสบการณ์เฉพาะบุคคล" |
| LINE auto-greeting `[TBD]` | "แอดมินช่วยนัดหมายและตอบข้อมูลทั่วไป การประเมินอาการต้องตรวจโดยทันตแพทย์ที่คลินิก" |

**E. Chat Boundary [G]**

The website funnels people into LINE, so the chat is part of the experience. Recommend the clinic define a staff script: admins book and answer logistics; symptom questions → "ทันตแพทย์ต้องตรวจก่อนจึงจะแนะนำได้" + offer a slot; urgent pain/swelling/bleeding → call / after-hours guidance `[TBD]`. Photos of teeth sent via chat are health data → handling policy `[TBD - PDPA]`.

#### 14.3.3 Common Pitfalls to Avoid

- "เริ่มต้น 999 บาท" in large type with conditions only in the footer.
- Promotions with no end date that stay live for a year.
- Articles that end with "ถ้ามีอาการนี้ แสดงว่าคุณเป็น…" (diagnostic phrasing).
- Disclaimers in 11px light-gray text (fails contrast and reads as hiding something).
- Admin diagnosing via LINE.

---

## 15. Responsive Behavior, Edge Cases & Content Governance

### 15.1 Mobile-First & Touch Ergonomics

#### 15.1.1 Universal Standard & Rationale

- **Mobile-first CSS [G]:** base styles target the smallest screen; `min-width` media queries add layout. This forces content priority decisions early.
- **Targets & spacing [V/S]:** SC 2.5.8 AA — 24×24 px minimum or spacing; project standard 44×44 (§6.2).
- **Reflow [S]:** SC 1.4.10 — content works at 320 CSS px wide without two-dimensional scrolling.
- **Orientation [S]:** SC 1.3.4 — don't lock to portrait/landscape.
- **Text resize & spacing [S]:** SC 1.4.4, 1.4.12; users with OS-level large text must not get clipped layouts.

#### 15.1.2 Applied Rule for Dente Clinic

**A. Test Viewport Matrix**

| Width (CSS px) | Represents | Must pass |
|---|---|---|
| 320 | Small/old phones, 200%+ zoom | Reflow, no overflow |
| 360 | Common Android | Above-the-fold rule (§1.2.5) |
| 390–430 | Common iPhone / large Android | Primary design target |
| 768 | Tablet portrait | 2-column switches |
| 1024 | Tablet landscape / small laptop | Desktop nav appears |
| 1280–1440 | Desktop | Primary desktop target |
| 1920 | Large desktop | Container max, no stretched lines |
| Landscape phone (~740×360) | Rotated phone | Sticky header + bar must leave ≥ 50% of height for content; hide bar if not |

**B. Touch Rules**

1. Targets 44×44 min; ≥ 8px gap between adjacent targets (cards' links, carousel arrows, chips).
2. Thumb-reach: primary actions in bottom bar; destructive or rare actions never in the bottom corner.
3. No hover-dependent content; `@media (hover: hover)` for hover styles only.
4. Tap feedback: visible `:active` color state (no animation needed).
5. Inputs ≥ 16px font size to avoid iOS auto-zoom on focus [G].
6. Correct keyboards: `type="tel"`, `inputmode`, `autocomplete` (§6.2.11).

**C. Text on Small Screens**

1. Paragraphs ≤ ~4 lines on 360px; break long copy with subheads, lists, or "ขั้นตอน" steps.
2. Hero sub-copy may be shortened on mobile only via CMS "mobile summary" field — not by CSS hiding important text (hidden text is still read by screen readers and creates mismatch).
3. Thai lines must not overflow: long unbroken strings (URLs, LINE IDs, emails) get `overflow-wrap: anywhere` in their containers only.
4. Measure stays ≤ 68ch even on tablets in landscape.

**D. Layout Reflow Rules**

| Component | < 768 | ≥ 768 | ≥ 1024 |
|---|---|---|---|
| Hero | Stacked: text → CTA → chips → image (short) | Split 50/50 | Split |
| Image + text pairs | Image above text, always same order site-wide | Side by side, alternating allowed | Side by side |
| Service circles | 4-col grid (smaller circles) or scroll list with peek | 4-col | 7 in row |
| Home facts (v1.28; were feature tiles) | 1-col | 1-col | 1-col |
| Card carousels | 1 + peek | 2 visible | 3–4 visible |
| Contact + map | Contact first, map below | Side by side | Side by side |
| Tables (fees) | Stacked "card rows" or horizontal scroll with visible cue + `<caption>` | Table | Table |

**E. Mobile Viewport Mechanics [S/G]**

- Full-height sections use `min-height: 100svh` (small viewport unit) instead of `100vh`, so mobile browser bars don't cut the CTA.
- Respect `env(safe-area-inset-*)` with `viewport-fit=cover` only if edge-to-edge design is used.
- Never set `user-scalable=no` or `maximum-scale=1`.

#### 15.1.3 Common Pitfalls to Avoid

- Designing desktop first, then "squeezing" (7 service circles at 40px).
- Carousel arrows 24px and overlapping card edges.
- `100vh` heroes where the CTA sits under the browser toolbar.
- Hidden mobile content that still affects SEO/screen readers in confusing ways.
- Form inputs with 14px text (iOS zooms the page on focus).

---

### 15.2 Edge Cases & Content States

#### 15.2.1 Universal Standard & Rationale

- **Design for content variance [G]:** real content is longer, shorter, missing, or late. Components define behavior for min/typical/max content, not just the mockup's perfect text.
- **Layout stability [V/S]:** CLS ≤ 0.1 (§7.5) — reserve space for images, fonts, banners.
- **Temporary unavailability [V]:** Google recommends that if a site must be disabled urgently for 1–2 days, it should return an informative error page with a 503 status instead of the normal content; for longer periods, keep an indexable home page with a 200 status as a placeholder. Don't return 503 for robots.txt, as that blocks all crawling. Use a `Retry-After` header with the best estimate, and static HTML. A long stretch of 503s lowers crawl rate.

#### 15.2.2 Applied Rule for Dente Clinic — Component State Matrix

| Component | Missing data | Too long | Too few / too many | Slow / failed load |
|---|---|---|---|---|
| Hero | No photo → tinted panel + mascot illustration; layout unchanged | H1 > 2 lines → CMS warning (limit §4.4.3) | — | Reserved aspect-ratio + `--color-surface-tint` |
| Service item | No image → initials/icon on `--peach-100` circle | Title clamp 1 line in grid, full on detail page | < 4 → center row; > 8 → "ดูบริการทั้งหมด" after 8 | Placeholder circle |
| Dentist card | No photo → neutral illustrated silhouette, **not** stock face; no license no. → card not published | Long names (Thai full name + title) wrap to 2 lines; never truncate names | 1 dentist → single card, centered | — |
| Promo card | No price → "สอบถามราคา"; no end date → **not publishable** | Title 1 line + ellipsis on card, full on detail; **never truncate price, condition, or dates** | 0 → hide section + nav item shows "ไม่มีโปรโมชันในขณะนี้" page; 1 → no carousel controls; > 6 → card grid on /promotions/ | Image placeholder; price is live text so still visible |
| Review card | No avatar → initials; no source → not publishable; no date → the date is left out (v1.26) | Clamp 3 lines + "ดูในหน้ารีวิว" (v1.27, on every card); full text on /reviews/ | 0 → hide section; 1–2 → static row, no carousel | — |
| Article card | No image → brand pattern tile | Title ≤ 2 lines at 100 % text is a copy rule (§4.4); **no clamp** (v1.21, P1-A1: at large text the whole title shows, §4.2.5) | < 3 at launch → hide section on home | Placeholder |
| Contact block | Missing field → omit row (no empty labels) | Address wraps; LINE ID `overflow-wrap: anywhere` | — | Map image fails → link "ดูเส้นทางใน Google Maps" remains |
| Opening hours | Unknown day → "กรุณาโทรสอบถาม" | — | — | Static text (no JS dependency) |
| Fonts | — | — | — | Fallback stack with metric overrides; text visible immediately |
| JS disabled/failed | Menu works via `<details>` or no-JS fallback; carousel = scroll list; forms submit normally | | | |

**Truncation rule [G]:** visual line-clamp is allowed only for titles, descriptions, and review text, and the full text must exist on the destination page. Legal/commercial text (prices, conditions, dates, disclaimers) is never clamped.

#### 15.2.3 Time-Based States

| Situation | Behavior |
|---|---|
| Public holiday / special closure | CMS "Notice" entry with start/end → renders top banner (§6.2.13) + replaces hours block note "{วันที่} ปิดทำการ" automatically; expires itself |
| Temporary clinic closure (days–weeks) | Site stays up (200); banner + updated hours; CTAs switch to "ฝากข้อความทาง LINE" with expectation copy; promotions paused |
| Website maintenance (urgent, ≤ 1–2 days) | Static maintenance page with 503 + `Retry-After`; robots.txt still 200; page shows phone + LINE in text [V/G] |
| Promotion expired | Auto-unpublished at end date (server time, Asia/Bangkok); direct URL shows "สิ้นสุดแล้ว" state (§4.4.6) with 200 + link to current promotions — or 410/redirect after 30 days `[G]` |
| Dentist leaves | Profile unpublished; references on service pages removed in same update; URL redirects to /dentists/ |
| Service discontinued | Page redirects (301) to /services/ or closest service; removed from nav/home |
| "Open now" badge | Off by default. If enabled: server-computed in Asia/Bangkok, reads holiday notices, fails safe to hiding the badge |

#### 15.2.4 Error & Abuse Cases

| Case | Handling |
|---|---|
| Form submit fails | Keep user input; error summary; offer LINE/phone (§4.4.6) |
| Duplicate submit | Button `aria-disabled` while sending; server idempotency `[G]` |
| Spam | Honeypot field + server rate limit + basic content filters; avoid puzzle CAPTCHAs (accessibility cost) — if one becomes necessary, choose a non-puzzle/invisible option and keep phone/LINE as alternatives `[G]` |
| 404 | Friendly page: search-free; links to home, services, contact; primary CTA; phone. v1.29: `noindex`, and the only page with root-absolute URLs, because a host serves it at any path |
| Privacy (v1.29) | Text from `content/privacy.json` in one reading column, then the clinic's details as rows. A release stops while the text is not approved or controller, retention, recipients or effective date is missing |
| Broken external link (LINE/Maps) | Monthly link check (§15.3) |
| Network very slow | Text and CTAs render first (server HTML); images lazy below fold |
| `[TBD]` / `[PH]` leaks | Build fails if these strings exist in production (CI grep) |

#### 15.2.5 Common Pitfalls to Avoid

- Carousel arrows shown with a single card.
- Empty sections with a heading and nothing under it.
- A stock face as the "missing dentist photo".
- Truncated promo terms ("…ไม่ร่วมกับโปรโม…").
- Maintenance page returning 200 "ปิดปรับปรุง" (gets indexed as the page content).
- A banner announcing a holiday that ended last month.

---

### 15.3 Content Update & Maintenance Rules

#### 15.3.1 Universal Standard & Rationale

- **Separate content from layout [G]:** editors change fields, not structure. Structured content types with validation protect the design better than a free-form page builder.
- **Least privilege [G]:** each role gets only the permissions it needs; accounts use strong authentication (2FA) because a compromised CMS can publish unapproved medical advertising under the clinic's name.
- **Healthcare content needs a reviewer and a date [G]** (§7.6).

#### 15.3.2 Applied Rule for Dente Clinic

**A. Roles (RACI)** — names `[TBD - Confirm with Owner]`

| Task | Clinic owner / licensee | Clinic admin | Dentist reviewer | Web maintainer |
|---|---|---|---|---|
| Opening hours, holiday notices | A | R | — | C (support) |
| Promotions (create/edit) | A (approves + advertising submission) | R (drafts) | C (clinical accuracy) | C (layout check) |
| Prices | A | R | C | — |
| Service pages | A | C | R (content accuracy) | R (publishing) |
| Articles | A | C | R (writes/reviews) | R (publishing) |
| Reviews selection | A | R | — | C |
| Dentist profiles | A | R | R (own profile) | C |
| Design/layout/code changes | A | — | — | R |
| Advertising approval submissions | **R/A** | C | C | C (exports content) |
| Privacy notice / consent text | A (with legal) | — | — | R (implement) |

R = does it · A = final sign-off · C = consulted

**B. Content Types & Field Constraints (CMS schema)**

| Type | Required fields | Constraints (enforced) |
|---|---|---|
| Notice | text, start, end | text ≤ 120 chars; end required; max 1 active |
| Promotion | title, image (4:5), price or "สอบถาม", condition line, start, end, terms, approval ref | title ≤ 40 chars; condition ≤ 80; end required; image ratio enforced by cropper; can't publish without approval ref `[TBD if required]` |
| Service | name TH/EN, slug, summary, who-for, steps, feeling, aftercare, fee policy, reviewer, reviewed date | summary ≤ 90 chars; reviewer required |
| Dentist | name, title, license no. (labelled "เลขที่ใบอนุญาต", v1.24), photo (3:4, v1.24), degrees, specialty (as certified), services | license no. required; photo style checklist |
| Review | text, score or recommendation, date (optional), source, initial, approval | approval must be true; source required; date optional (v1.26) |
| Article | title, image (4:3), body, reviewer, reviewed date | title ≤ 70 chars; reviewer required |
| Clinic info | address, phone, LINE ID/URL, hours per day, license no. | single source: header, footer, contact, structured data all read from this one entry |

Editors never get: raw HTML blocks, color pickers, font controls, free positioning. Rich text is limited to paragraphs, H3/H4, lists, bold, links.

**C. Publishing Workflow**

```
Draft (admin) → Clinical review (dentist: C2–C3, C7) → Owner approval
  → Advertising approval (สบส./สสจ.) for C3–C7 [V: before each publication]
  → Scheduled publish (start date) → Auto-expire (end date, where applicable)
```
Hours/holiday notices (C1) use a fast path: admin → owner → publish `[TBD - confirm C1 needs no approval]`.

**D. Cadence**

| Frequency | Task | Owner |
|---|---|---|
| On change | Hours, closures, dentist roster | Admin |
| Weekly | Check active promotions/notices end dates | Admin |
| Monthly | Link check (LINE, Maps, tel), form test submission, CWV glance in Search Console | Web maintainer |
| Quarterly | Review selection refresh; service page accuracy review | Dentist reviewer + admin |
| Yearly | Re-read current สบส. advertising manual and banned-phrase list; update §8.1; PDPA notice review; full accessibility re-test | Owner + web maintainer |

**E. Guardrails That Protect the Layout**

1. Character limits from §4.4.3 enforced in CMS with live counters (warning at 90%, block at 100%).
2. Image upload: minimum resolution, auto-crop to the token ratio with focal-point picker, auto-convert AVIF/WebP, EXIF stripped.
3. Preview at 360px and 1280px required before publish (CMS preview panel).
4. Banned-phrase linter on save (§8.1 list + glossary §4.4.5); flags, doesn't silently fix.
5. Version history + one-click revert; every publish logged with user and time.
6. Single source for clinic facts (Clinic info entry) — no retyping phone/hours in page bodies.

**F. Access & Security [G]**

- Named accounts only (no shared admin login); 2FA on CMS and hosting.
- Remove access the same day a staff member leaves.
- Form submissions stored with defined retention `[TBD]`; access limited to admin + owner (PDPA, §8.3).
- Backups: automated daily, restore tested quarterly `[TBD hosting]`.

#### 15.3.3 Common Pitfalls to Avoid

- Clinic phone number typed in 9 places, changed in 7.
- Editors pasting text from LINE/Word with hidden formatting into a free HTML block.
- Promotions edited after approval (approved version ≠ published version).
- One shared "admin" account everyone uses.
- No one assigned to remove expired banners.

---

### 15.4 Part II Go/No-Go Additions

- [ ] CTA hierarchy and placement map implemented (§14.1.2 A–B)
- [ ] LINE `oaMessage` links tested on iOS, Android, desktop (QR fallback), and device without LINE
- [ ] Expectation microcopy under every Level-1 CTA
- [ ] Trust signal inventory filled with evidence (§14.2.2 A)
- [ ] Review policy written; no `[PH]` reviews in production
- [ ] Every content block tagged C1–C7 with its qualifier (§14.3.2 A)
- [ ] Price + condition and promo terms built as inseparable components
- [ ] Viewport matrix passed (§15.1.2 A), including landscape phone
- [ ] Component state matrix verified with min/max/missing test content (§15.2.2)
- [ ] Holiday notice, closure, maintenance (503), expired promo flows tested
- [ ] CMS schema constraints, roles, 2FA, and banned-phrase linter in place
- [ ] RACI names filled in
