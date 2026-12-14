# Decisions log (Pao, with Claude as tech lead)

Newest first. Each entry: what was decided, by whom, why. Facts still come from `reference/confirmed-facts.md`; design rules from MASTER.

## 2026-12-14 — P1-A5: Task 2a, Thai home from the template ("ย้ายบ้าน")
- **Pao, 2026-12-14, footer at 320/360:** accept. With the language switcher, the footer bottom row (privacy 147px + switcher 51px + © 100px + 2 × 24px gap = 346px) wraps to 2 lines at 320 and 360 (row 289 / 328px wide): the row grows 44 → 84px and the footer 40px taller; nothing else moves. From 390 it stays one line (only © moves 4px down). This is the only box difference from Phase 0. Task 9 (switcher CSS/placement) can revisit.
- **Pao (brief), nav omission rule:** a header/footer nav item whose anchor is not an `id` on its target page body is not rendered, and the build warns `nav (<lang>): "<key>" (#<anchor>) left out …`. Home (no anchor) always renders; the item comes back by itself once the id exists. Effect now: Thai header and footer show the 7 Phase 0 items (FAQ left out, no #faq yet); the English stub has no sections, so its menus show only Home (7 warnings for en).
- **Pao (brief) + Claude (field names), hours:** each `clinic.json` hours row gets `short {th, en}` (hero label; `en` null until Task 9) and `units_th {days, short}`: hand-written groups of words. Markup rule (`build/units.mjs`): groups are separated by a space; the first word of a group is plain, every later word is one `span.nobreak`; in the contact table (`daysHtml`) each group is also one `span.nowrap`, in the hero (`daysShortHtml`) groups are not wrapped. `content.mjs` errors if the units do not spell the label exactly (groups joined by a space). The contact table prints the time as plain text (`timeRangeText`), the hero as a `span.nobreak` (`timeRangeHtml`), as in Phase 0. No segmentation library, no Intl.Segmenter.
- **Pao (brief), EN home:** keeps the Task 1 stub body (h1 only) until Task 9 (`template_by_lang: {en: "home-en"}` in `build/pages.mjs`); the home sample content is Thai.
- **Pao (brief), root `index.html`:** kept in place and untouched as the frozen Phase 0 reference; Pao decides later whether to move it. The checks now run on the built page.
- **Claude (build), facts from data in the body:** phone (`phone_html`), LINE oaMessage URL (`line_book_url`, th.json `line_prefill`) and ti/p URL, hours, address, Maps URL. The "@dente" text in the hero CTA and the contact row stays static (the brief listed only the URLs; Task 2b). The licence number appears only in the footer (already data). Sample content (promos, services, reviews, steps, why, articles, chips, QR/map placeholders, hero photo) stays static in the partials.
- **Claude (build), engine:** the build renders each page body once first to learn its ids, then the whole page; it reads only the templates of the languages it builds (a release that skips English no longer needs `home-en.html`; found when two release tests failed: systematic-debugging, root cause in `readTemplates`). Section partials live in `templates/pages/<page>/` and are named `<page>/<section>`.
- **Claude (build), footer comments:** the Task 1 footer partial had reworded HTML comments; restored to the Phase 0 text so the normalised footer equals Phase 0 except the switcher.
- **Claude (build), checks on dist/:** `for-claude/scripts/serve.mjs` (Node built-ins) serves `dist/` at `http://127.0.0.1:8123/` and `for-claude/` at `/for-claude/`, so `lc-run`'s SRC fetch, the 8-0c baseline the layout check reads and every box-diff script keep their URLs. `check-html.mjs` builds a fresh preview into `for-claude/scratch/check-html-<pid>/` and removes it on exit (`CHECK_ROOT` self-tests unchanged). file:// URLs (layout check 7J, 7j/7l/7m shot scripts) point at `dist/index.html`.
- **Claude (build), one layout-check row updated:** "8E-D footer-links-unchanged" compared the footer links to the 11 Phase 0 links; on the built page the 12th is the switcher link "English". The expected list now has 12 links (order + ≥ 44px still checked, the switcher link included): stricter, not looser. No row deleted; 2081 / 0 / 20 with the same row names.
- **P1-A5 outcome:** done (6000d89, 65e6c60, fd62911, ab859dc, bb99e09, 782cdd5, docs). Tests 99 → 111; check.mjs 5/5; layout check on dist/ 2081 / 0 / 20.

## 2026-12-14 — P1-A4c: shared layout, build CLI, release gate
- **Pao, 2026-12-14, language switcher:** in the footer bottom row (`.site-footer__bottom`, after the privacy link), as `p.lang-switch` with a visually hidden "เปลี่ยนภาษา:" and a link "English" / "ไทย" (`lang` + `hreflang`). Uses the existing footer link styling, so no CSS change; the header and the layout check are untouched. Task 9 may move it to the header once it has its own CSS. In a release build where English is skipped, the switcher is left out (no link to an unbuilt page).
- **Pao (brief), amendments 15–19:** 8 nav items with home first; Thai name without a space and `maps_verified`; footer nav = Phase 0 order + FAQ after reviews (data: `footer_order` in `nav.json`); "To confirm before launch" report section (informs only); hours and phone in no-break units from structured data.
- **Claude (build), the gate:** markers `data-ph`, `sample-badge`, `[PH` (HTML comments included: they ship in the page source), `{{`, and an element whose whole text is "ตัวอย่าง" (running text with the word is fine). One line per marker per file with the count and first line.
- **Claude (build), Phase 0 placeholders kept as in Phase 0:** the header "จองคิว" + LINE button, the footer LINE link and the action bar keep `data-ph="line-id"` (oaMessage unverified), the LINE icon `data-ph="official-line-asset"`, privacy `data-ph="page-todo"`, and the head `[PH]` comments (title area, meta description, canonical, favicon). No new "ตัวอย่าง" badges were added to the header/footer (that would change the Phase 0 structure); the markers alone block a release.
- **Claude (build), data added (no new facts):** `th.json` `meta.site_title` / `meta.description` (Phase 0 text; the phone is appended from `clinic.phone`, not typed into the string), `line_prefill` (the Phase 0 LINE message; the oaMessage URL is generated and equals Phase 0 byte for byte); `footer.licence_prefix` → `licence_prefix_html` (holds the Phase 0 `span.nobreak`, rendered raw); `en.json` gets the same keys with `meta.description` and `line_prefill` null (no English invented: the EN page has no meta description and its book link opens the LINE chat without a prefilled message); `clinic.json` `address_verified: false` (confirmed-facts: "Pao to re-confirm before launch").
- **Claude (build), amendment 19 scope:** `build/units.mjs` makes the phone link (`a.nowrap`) and the time range (`span.nobreak`, th "09.00–17.00 น.", en "09:00–17:00") from data. The Phase 0 header/footer/action bar show no hours, so the layout uses only the phone; the page context carries `hours[].time_html` for Task 2. Thai day labels ("เสาร์–อาทิตย์ และวันหยุดนักขัตฤกษ์") are not split into units automatically (no word data); Task 2 decides.
- **Claude (build), output safety:** `build()` refuses an output folder that is the project, a parent of it, or inside `content/`, `templates/` or `assets/`; writes `<out>.tmp-*` next to it and swaps only on success. `written` lists files actually written (none on a failed build).
- **Claude (build), parity test:** compares tag + class trees of header, footer and action bar with `index.html`; comments, text and attribute values ignored; runs of identical siblings collapse (7 → 8 nav items); the `.lang-switch` subtree is skipped. About 40 lines with its comment, within the brief's limit.
- **P1-A4c outcome:** done (7ea3a44, b186d14, ee5555f, 10698a6, 25dbfbb, aae49d0, docs). Tests 74 → 99; check.mjs 5/5; site files unchanged.

## 2026-12-14 — P1-A4b: content files, loader and validation
- **Pao, 2026-12-14, nav:** `nav.json` has **8 items, home first** (`home`, `promotions`, `about`→`#why`, `services`, `reviews`, `faq`, `articles`, `contact`), mirroring the Phase 0 header (which has "หน้าแรก") per amendment 11, plus FAQ between reviews and articles. Every item `page: "home"`; home has `anchor: null`.
- **Pao (brief), dentists:** 7 skeleton entries (`dentist-1`..`dentist-7`, name/licence/qualification/photo null, `placeholder: true`, unapproved). The validator reports missing names as ONE summary line per field ("dentists: 7 entries have no name yet (Thai and English)"), not one line per entry and language.
- **Pao (brief), braces promotion:** `braces-2569-11` (end 2026-11-30) is kept as data although it has expired; the build skips it as "expired". It is the expiry example (a test checks it).
- **Claude (build), landmark:** confirmed-facts.md has no landmark → `landmark: null`; the plan's "อยู่หน้าโรงแรมปุระนคร" is not used until the facts file has it.
- **Claude (build), field shapes:** services use `id` = the URL slug (no separate `slug` field); `maps_url` + `maps_verified: false`; `licence {number, verified:false}`; `licensee` is a plain Thai string (never shown, so no English is needed); `operator: null`; `phone {digits, display, tel}`; hours as `{days {th,en}, open, close}`; clinic name `คลินิกทันตกรรมเดนเต้` (facts file, no space).
- **Claude (build), validation:** errors stop a build (bad JSON, missing file/id, duplicate id, `approved` not exactly `{th,en}` booleans, non-ISO or impossible dates, end before start, a non-null `licence_no` not `ท.<digits>`, faq without question/answer, `_approved` not boolean, a nav key without a Thai label). Warnings only report: missing text (clinic per path; lists summarised per field), null clinic fields, unverified Maps/licence, empty lists, English drafts, `en.json` keys missing against `th.json`. The loader locates JSON syntax errors with its own scanner so the line/column is the same on every Node version.
- **P1-A4b outcome:** done (657ae2b, efec75a, 995396a, 1c1913d, docs). Tests 74/74; check.mjs 3/3; site files unchanged.

## 2026-12-14 — P1-A4a: engine plan amendments, Node version
- **Pao, 2026-12-14, Node:** Pao's machine runs Node **24.16.0**, not 22.x as the brief expected. Go on with Node 24; build code uses only features that already exist in Node 22, so it runs on both. Spec constraint now reads "Node 24.16.0 is on Pao's machine; build code is kept to features available in Node 22+"; CLAUDE.md says "Node 22+". Amendment 2 stays as written: even though Node 24 expands the test glob itself, a red run must be proven to fail for the right reason with a non-zero test count.
- **Pao (brief), amendments 2026-12-14 to the engine plan (four calls):** (1) the Google Maps URL comes from confirmed-facts.md (`https://maps.app.goo.gl/BXjr3trpoaer4Pxg9`, `verified: false`); the plan's other URL is obsolete; facts at HEAD win over the plan. (2) Dentists: 7 skeleton entries (`dentist-1`..`dentist-7`, all fields null, `placeholder: true`, unapproved); `for-claude/staff-photos/` is not read until Task 4, after Pao's consent decision. (3) Nav mirrors the Phase 0 header + FAQ (`#faq` between reviews and articles), every item a home anchor in Task 1, schema `{key, page, anchor}`. (4) `for-claude/scratch/` is not tracked (`.gitignore`).
- **Pao (brief):** the Phase 1 spec is APPROVED (2026-12-11, verbal). Task 1 runs as A4a (1A) / A4b (1B) / A4c (1C).
- **Claude (build):** inside the plan's signatures (none changed): the render error names the top-level template "template" and a partial by its name; `{{#if}}` on a missing key throws, on a null value is false; pickLang leaves `{th:bool, en:bool}` untouched; `relUrl` keeps `#anchor`.
- **P1-A4a outcome:** done (ae098a9, 811e289, 49fb197, 8c4cca7, 6d22ed5, 5889102, docs). Tests 49/49; check.mjs 3/3; site files unchanged.

## 2026-12-14 — P1-A3: small clean-ups and two design calls
- **Pao (brief), N5:** the dead `.eyebrow:lang(en) { letter-spacing: 0.2em; }` rule is deleted (sloplint FAIL 10 → 9). Re-add it only if the English page needs an English eyebrow.
- **Claude (build), menu state:** a ResizeObserver on the menu button closes the open menu when the button hides (from 1024 it shows by a rem container query, so a text-size or window change can hide it without crossing the 1024px media query). Not matchMedia: a media query's rem is the browser default size, not the page's root size, so it misses text-size changes. The 1024 matchMedia listener stays (and covers browsers without ResizeObserver).
- **Pao, 2026-12-14, F11:** option **C** — at 1024–1279 the Articles + Contact band stays stacked as on tablets (contact first, details beside the map, then articles); 6/12 + 6/12 only from 1280. (Claude had recommended B, the map beside the details inside the half column.)
- **Pao, 2026-12-14, F12:** option **B** — footer at 768–1023: name + licence across row 1, contact and menu side by side on row 2.
- **Claude (build), print:** one print block at the end of components.css (MASTER v1.23 §7.9); the Services list wraps in print too (the new print row found it scrolling sideways at A4 inside Chrome's margins) — the same fix as the carousels. No `break-inside` rule yet (open question).
- **Claude (build), clamp gap:** CSS only, a 16em container threshold for 600–767px windows.
- **P1-A3 outcome:** done (afdd978, d3bc2d2, 49d909a, f1b455e, ef0cd2a, 7b98847, 4801fed, c396aa6, b20e5de, docs). 9B 25/25; full layout check 2081/0/20; sloplint 9/16/2. Local tag `phase1-accessibility-closed` (not pushed).

## 2026-12-12 — P1-A2: header and bottom bar at large text
- **Pao, 2026-12-12:** at 1024–about 1030px windows with a classic scrollbar (normal text size) the header shows logo · เมนู · จองคิว · LINE instead of the five links wrapped onto two lines.
- **Pao, 2026-12-12:** below 1024 at text-only 200 % the "เกี่ยวกับเรา" (#why) jump lands on the photo with its heading under the 2-row bar: accept, record as a known limit (MASTER §4.2.5); the 9A anchor row checks only "not under the header" for #why below 1024.
- **Claude (build):** header thresholds in **rem** (63.5rem desktop, 11rem phones), because its contents are rem-sized; the container is `.site-header` (not the inner row, which would capture the absolute menu panel). Bottom-bar reserve: 4rem on `<body>`, plus 4rem in the footer's bottom padding when the bar has 2 rows (viewport step mirroring the bar's 15em query), so the footer colour reaches the bar. Without JS the nav is a sideways scroller with wide `scroll-padding-inline`, so focused links scroll fully into view. 9A focus rule for elements taller than the free space: they must fill at least half of it (Chrome aligns such elements by start or end; "fully visible" is impossible). Review clamp lift at 10/12/17em, gap 620–767px at 200 % recorded.
- **P1-A2 outcome:** done (8bd2049, 7e2d681, df3ef6e, b214fbc, docs). 9A 77/77; full layout check 2056/0/20.

## 2026-12-11 — Phase 1 starts with accessibility debt P1-A1..A3 before the engine
- **Pao, 2026-12-11:** Phase 1 begins with the accessibility debt, in three tasks, before any engine work: P1-A1 site-wide "no text past its box" at text-only 200 %; P1-A2 sticky header at large text (N2); P1-A3 print (N4), dead CSS (N5), footer (F12), articles/contact balance (F11), review date (F14). Local tag `phase0-closed` = 5d2f570 (not pushed).
- **Pao, 2026-12-11 (during P1-A1):** (1) article card titles are no longer clamped (option A); "≤ 2 lines" stays a copy rule at 100 %; the review excerpt keeps its 3-line clamp (designed truncation), and 9A checks review text sideways only. (2) 9A leaves the site header out until P1-A2.
- **Pao, 2026-12-12 (during P1-A1):** keep the one visible change at 100 %: at 320px the hero Saturday time "09.00–17.00 น." moves to the next line whole instead of breaking after the dash.
- **P1-A1 outcome:** done (944e518, 7be1100, 5043b6b, 0c358c6, docs). Rule in MASTER v1.21 §4.2.5: `minmax(0, …)` tracks, `span.nowrap` as an atomic unit, `.nobreak` for one Thai word or time range, em container queries with thresholds below the 100 % minimum. 9A 18/18 PASS; full layout check 1997/0/20.

## 2026-12-11 — audience, hours, Phase 0 clean-up
- **Pao, 2026-12-11:** main audience = mostly working adults, mainly women. This is Pao's estimate; the client has not confirmed it yet (confirmed-facts.md "Still to confirm with the client").
- **Pao, 2026-12-11:** the opening hours already on the page are confirmed: จันทร์–ศุกร์ 17.00–20.00 น.; เสาร์–อาทิตย์ และวันหยุดนักขัตฤกษ์ 09.00–17.00 น. (moved to "Confirmed" in confirmed-facts.md).
- **Pao, 2026-12-11:** real licence facts from the staff info file: clinic operating licence 80103008462; licensee ทพญ.จิราภรณ์ พัฒนธรรมรัตน์.
- **Pao, 2026-12-11 (answers during 8Z):** (1) the hero trust chip reads "ใบอนุญาตสถานพยาบาล" (exactly 18 characters; "ใบอนุญาต 80103008462" is 20 and does not fit the ≤ 18 chip rule); the number is shown in the footer. (2) The footer shows the licence number only; the "ดำเนินการโดย …" line stays out (Task 7K owner decision kept; "ดำเนินการโดย" would also name the operator, not the licensee). The licensee is recorded in confirmed-facts.md only.
- **Pao, 2026-12-11:** do the Phase 0 clean-up now (Task 8Z: hero text-200 % fix N1, real licence facts, MASTER v1.20). Phase 1 starts when Pao says go.
- **Phase 1 note:** the copy still aimed at parents ("เล่าให้ลูกฟังก่อนมาได้เลย ว่าวันนั้นจะเจออะไรบ้าง" in First visit, "เรื่องฟันที่พ่อแม่ถามบ่อย อ่านจบในไม่กี่นาที" in Articles) is reviewed in Phase 1 against the new audience, together with the model photo that replaces the hero child photo.

## 2026-12-01 — Task 8G: Pao's answers to the three 8H questions; Task 8 closed
- **Pao, 2026-12-01:** (1) a carousel's card tape counts toward "max 3 per viewport" only while it is on screen: keep as built. (2) Services sparkle on phones (raised in the band's top padding, not beside the title): keep for now, revisit in Phase 1 once the real services list replaces the "ตัวอย่าง" badge. (3) Hero hearts: hidden in print, like every other decoration.
- **Tech lead (Pao's 8G prompt):** on phones the Reviews heart sits right after the title text (8px), like the Why star, First visit bubble and Contact pin.
- **Claude (build, 351afc9):** print hides every `.decor-accent` (both hero hearts, the hero sparkle, the Services and Reviews accents). Below 768 the Reviews title block is a 2-column grid (`auto minmax(0, 1fr)`) and the heart is positioned in the title row's second cell (8px in, 2px below the h2 top), so it follows the title at any length and never moves text. ≥ 768 unchanged (box diff 0).
- **Task 8 (Approach B) closed.** QA report `for-claude/qa-8g-report.md`. Open for Phase 1: the new text-200 % hero finding N1 (high) and N2–N8, plus the existing launch blockers F7/F8/Why tiles. Phase 1 starts when Pao says go.

## 2026-12-01 — Task 8H: 8F follow-ups, decorations on phones
- **Pao, 2026-12-01 (answers to the three 8F questions):** (1) faint service circles → a thin peach-200 edge on every circle (option b); (2) two tapes in Contact → the heading's yellow tape sticker becomes a small hand-drawn map pin (the map card keeps its tape); (3) article polaroid frames and the map card stay visible on phones. MASTER v1.19 §6.2.4, §5.2.2.
- **Pao, 2026-12-01 (phone-decoration task):** most visitors use phones, so the header stickers and the review card tape show below 768 too, 24–28px; the 7F "hidden on phones" rule is lifted. The 48px CTA/LINE rule applies to buttons in the page flow; the fixed bottom bar is covered by a new rule (no decoration in the bottom 88px of the viewport when its section header is at the top of the screen). MASTER v1.19 §5.2.2, §6.2.1.
- **Claude (build):** the edge is an inset 1px ring (box-shadow), so no circle changes size; pin 28 × 34 from 768, 22 × 27 on phones; phone sizes star 26, bubble 31 × 26, sparkle 22 wide, heart 26 wide, tape 56 × 16 (8px above the card, inside the track's 16px padding); stickers in the h2 sit 8px past the text with the h2 shrunk to its text (`fit-content`, as on desktop; the Reviews h2 too on phones, so the corner heart is outside the heading box); the Services sparkle is raised above the title row (its "ตัวอย่าง" badge joins the title line from ~400px). "Max 3 per viewport" counts a carousel tape only while it is on screen (MASTER tape row) — flagged for Pao.

## 2026-12-01 — Task 8F: 8E follow-ups, article polaroid frames, paper map card
- **Pao, 2026-12-01 (review of 8E, accepted the tech lead's four answers):** (1) the edges were too faint → Services band becomes peach-100 so the scallop into Reviews reads (peach-100 never touches the apricot Why band); (2) the thin warm carousel bar from 768, not only from 1024, for Promotions and Reviews; (3) about 8px between the bar and the arrow buttons so the arrows stop overlapping the bar's right end; (4) review cards 2 and 3 without a Tab stop: no change. MASTER v1.18 §3.2.5, §6.2.8 rule 9.
- **Plan B T8 (Pao's prompt):** article thumbnails in a code-drawn polaroid frame (±1°, alternating); the Contact map placeholder on a code-drawn paper card with one tape strip, so the real map image in Phase 1 reuses the frame. MASTER v1.18 §5.2.2.
- **Claude (build):** the arrows moved down (8px below the bar) rather than shortening the bar; polaroid paper = cream-100 (`--color-surface-warm`), so it reads on the white card; map card = white paper, tape 24px in from the top-right corner (≥ 48px from the LINE link at every width); both frames shown on phones too (they are the image's own frame, not decorations, and Pao's checks list 320/390).

## 2026-12-01 — Task 8E follow-ups after the 8D screenshots, edge shapes, footer touch
- **Pao, 2026-12-01 (review card 1 looked unfinished):** put the longest existing sample review in card 1 (reorder only, no copy change), let card 1 show up to 6 lines, and add a large faint decorative quote mark in its empty space. MASTER v1.17 §6.2.7 rule 7.
- **Pao, 2026-12-01 (the grey desktop scrollbar under Promotions looked heavy):** keep a visible scrollbar but make it thin and in the site's warm palette. Built at ≥ 1024: 6px, stone-500 thumb on peach-100, 3.83:1. MASTER v1.17 §6.2.8 rule 9.
- **Claude (build):** R3 edges = the hero wave reused (mirrored) from Articles + Contact into the footer + a scallop between Services and Reviews (2 different shapes, one generated data-URI file). The scallop is `.services::after`, not `.reviews::before`, because the 7E-fix guard forbids any `::before` shape on the section hosts; the guard was left as it is. Footer: a hand-drawn apricot underline under "Dente Clinic". Open for Pao: the edges are faint because the neighbouring bands differ by ~1.03–1.04:1 (progress 8E, question 1).

## 2026-12-01 — Task 8C First visit journey path (Pao's 2026-11-30 answers + Claude's build choices)
- **Pao, 2026-11-30 (answers to the 8B-2 open questions):** the heart and sparkle stickers keep their own colours (no new yellow image files), and the single action orange site-wide stays.
- **Journey path (Pao plan B T5):** one hand-drawn dotted path links the First visit step numbers 1 → 2 → 3; part of the component, not an R1 decoration spot. MASTER v1.15.
- **Claude (build):** inline SVG whose one path `main.js` writes from the measured circles. CSS alone cannot place it when stacked, because the card heights follow the text. Without JS the path does not show (decoration only, like the carousel arrows). Colour `--color-border-strong` (stone-500), because `--color-brand-decor` (orange-500) is only 2.54:1 on cream-50. Hidden in forced colours and print, not drawn in a system colour.

## 2026-11-30 — Task 8B colour (Pao, with the tech lead's call on the action orange)
- **Pao chose "a + b"** from the 8B-1 previews: option (a)'s sunny yellow for small spots (heading highlight, the three code-drawn heading stickers, Type 1 "view all" pill, promotion badges; pill hover paler yellow), option (b)'s stronger orange, and option (b)'s **warm** pastel tints for the seven service circles (not (a)'s mixed rainbow tints). Option (c) (saturated world, ivory surface) was not chosen, so the white surfaces stay.
- **One action orange site-wide (tech lead's call; Pao may override).** The stronger orange `#BF4A0A` (hover `#A0400C`) goes on every main booking button (header, hero, mobile action bar), so the header and hero buttons never show two different oranges. The H1 line 2 colour `#DC5A10` and the hero blobs `#FFC197` change in the hero only, as in preview (b).
- **Heart and sparkle files keep their colours.** They are raster images; preview (a) did not recolour them either. Only the three code-drawn stickers turned yellow.
- **MASTER v1.14** written in this task.

## 2026-11-30 — Task 8A-4 social security, hours, map (Pao)
- **The hero leads with social-security dental coverage**, with the official SSO logo (scaled only). Facts from the clinic's Facebook page, to confirm with the client before launch. Main audience still open; hero photo kept.
- **Copy:** H1 line 2 is "ใช้ประกันสังคมได้" (shortened from "ใช้สิทธิประกันสังคมได้", which wrapped at 320–335px).
- **Contact hours:** full day names; the holiday note "วันหยุดนักขัตฤกษ์ กรุณาโทรสอบถาม" is removed; the time sits under its day label at every width; the long label may wrap only between "เสาร์–อาทิตย์" and "และวันหยุดนักขัตฤกษ์".
- **Thai is never letter-spaced** (the Thai eyebrow has no tracking). Below 360px the hero corner blob is narrower (35 %).
- **MASTER v1.12** written in this task.

## 2026-11-30 — Task 8A-3 copy, stickers, dentists (Pao)
- **Dentists: 7** (stated by Pao, from the client). Recorded in `reference/confirmed-facts.md`; names and licences stay unknown.
- **Stickers bigger.** The 8A-2 stickers were too small: 32–36px tall, the washi tape longer (about 2.5 × its height).
- **Services and Reviews keep both** their heading highlight and their sticker (5 R1 spots in total stays).
- **Phones.** Decorations below the hero stay hidden on phones for now; a separate phone-decoration task is added before 8G.
- **Later, not now.** Stories about children, and the client's confirmation of the six Why promises.
- **Draft copy (Phase 0).** Hero "มาหาหมอฟัน / แบบค่อยเป็นค่อยไป", hero lead with "ทันตแพทย์ 7 ท่าน …", Why phrase "ไม่ต้องกล้า แค่มาก่อนก็พอ", new First visit / Services / Articles subtitles. Finalised with real client facts in Phase 1.

## 2026-11-30 — Task 8A-2 heading highlight and decorations
- **Heading highlight (Pao, review of 8A-1, option b).** Taller and stronger: apricot-300 from just below the baseline to about two thirds of the x-height (MASTER v1.11). The arrow in the 4 "view all" links is hand-drawn (wavy shaft, open head).
- **Why decoration (Pao).** The tagline sparkle is replaced by a star next to the Why heading (R1: max 1 per section).
- **Phones (Pao).** Decorations below the hero stay hidden below 768px; phones keep only the 2 hero hearts.

## 2026-11-29 (night) — text-200% overflow and motion timing
- **Text-200 % overflow in the Why tiles (Pao, option a).** Fix it together with F7/F8 in Phase 1, using one rule for no-wrap phrases across the whole site. The site must not go live before this is fixed (WCAG 1.4.4 Resize text). Details: `for-claude/sloplint-waiver-audit.md`, "Known accessibility debt before launch".
- **Motion and interaction ideas stay in Phase 2 (Pao, 2026-11-29).** Phase 1 is for real content and data. Approach B (8A–8G) stays static.

## 2026-11-29 (late night) — Plan B for the human-touch work
**Pao chose Approach B** of `for-claude/specs/2026-11-29-human-touch-cute-plan.md` (plan §7), approved in chat on 2026-11-29.
- MASTER rule changes R1, R2, R3 (plan §6) approved → MASTER v1.9. T11 (asymmetric Reviews layout, built in 8D) approved. F6 (Why tile 1 three lines) = option B: equal-height rows for the six Why tiles (done in 8-0c). The sloplint gate 50 fix (`minmax(0, 1fr)`) moves from Phase 1 to Task 8-0 (8-0b).
- Task 8-0 is split into four sessions, reviewed between sessions: 8-0a (documents), 8-0b (baseline + sloplint gate 50), 8-0c (F6 equal Why rows), 8-0d (sloplint waiver audit).
- The client liked the current mood and told Pao to build it his way (see the 2026-11-29 afternoon entry, "Client situation"). No deadline: quality over speed, one section per task, screenshots reviewed between tasks.

**Still OPEN (not decided): how bright/vivid the colours become.** Pao wants "cute and bright". Options: (a) keep apricot and add one vivid accent colour for small spots; (b) raise the saturation of the main orange in the hero only; (c) a fully saturated brand world. Tech lead recommends (a) or (b). To be decided in Task 8B using swatches. Contrast rules (text 4.5:1, icons 3:1) apply to any new colour; white text on a vivid orange usually fails.

**Style references from Pao** (inspiration for principles only; never copy layouts or brands): three Instagram reels by the Japanese creator m.ndgn_y: a LIP POP! cosmetics demo site, a half-and-half pizza order site, a "Tongari Berry" strawberry stand site (fictional brands made by showing a reference to Claude). Principles noted: very large rounded display type with an outline-only echo behind; a real subject overlapping big type; sticker/doodle details (dashed circles, speech-bubble tags, step pills, dashed-border cards); one dominant colour world; dense–sparse–dense rhythm. Motion ideas (marquee strip, confetti, colour change on scroll, colour switcher) belong to the paid Phase 2 matcha upgrade, not to Approach B.

**Skills.** taste-skill (design-taste-frontend) must not be used in this project (conflicts with MASTER: motion before Phase 2, forbids tilt, one section per screen). hallmark: sloplint script only, on a scratch copy. ui-ux-pro-max: reference only from 8A, MASTER wins.

## 2026-11-29 (night) — Task 7M final Phase 0 QA
**Small QA fixes made by Claude (rules already in MASTER; no design change).** Report: `for-claude/qa-final-report.md`.
- The Why tagline and the service name ทันตกรรมความงาม keep whole words (no-wrap spans on ความใส่ใจ, ทุกขั้นตอน, ความงาม), as MASTER §4.2.3 and 7J-3. Text unchanged.
- The mobile menu closes when keyboard focus leaves it (Tab past the last item). Chosen instead of a focus trap: the menu is a disclosure panel, not a modal, and MASTER §6.2.1 rule 4 asks only for Esc + focus in/out. Tap and mouse behaviour unchanged.
- Menu targets that start at their heading (#articles, #contact) land 24px (`--space-5`) under the sticky header, so Thai tone marks are never under it (MASTER §6.2.1 rule 2).
- Review "อ่านต่อ" link at least 44px wide (MASTER §6.2).
**Left for Pao (design decisions, options in the report):** Why tile 1 is three lines at 1024–1250 (known issue b; options A keep / B equal rows / C icon on top at 1024–1279 / D different phrase / E grid 4fr 8fr — Claude recommends C if small laptops/iPad landscape matter, else A); large-text (200 %) layout of article cards and the Maps pill; Articles/Contact balance at 1024; footer at 768; `minmax(0, 1fr)` grid tracks (sloplint gate 50). MASTER unchanged (stays v1.8).

## 2026-11-29 (evening)
**Why photo hump removed (Pao, owner's decision; Task 7L).** After seeing it on desktop, Pao does not want the raised hump at the top of the Why clinic photo. The photo's top edge is straight at the section line again, as at the end of 7H/7I (commit a6e491c): the photo and the apricot paper layer start at the section line and nothing sticks up into the Promotions band. Removed: the 7J-2 hump (`--why-hump`, view `#top`) and the 7K-2 paper join (view `#top-back`), with their checks. Kept: 7J-1 file-open-safe masks, 7J-3 footer links and Thai phrase spans, 7K-1 footer (no operator line, Facebook row). Commits e7a01f7 (7J-2) and b7d3564 (7K-2) stay in git history if he wants the hump back.

## 2026-11-29 (afternoon)
**Client situation.** The client saw the mockup at 00:30 and liked it ("ชอบมาก"). She told Pao directly that she likes the mood in Pao's head and to build it his way: design calls are Pao's. Facts, legal items and consents still need the clinic's written confirmation (prices and what "เริ่มต้น 6,000" includes, promotion dates and terms, licence number, dentist and patient consents, address, FAQ and review text).

**Money and scope (Pao).** 3,000 baht = the website up to the end of Phase 2 (basic motion). +3,000 baht (6,000 total) = upgrade to the matcha-style animation theme. Friends: no formal contract; Pao decides what to put in writing.

**Phase 2 split (Pao: "ตามนี้").**
- Phase 2 basic (included): calm, safe motion: content reveals on scroll (fade/slide), hover lift on buttons and cards, smooth promotion/review scrolling, soft mobile menu open/close.
- Matcha upgrade (paid extra): spring overshoot at the end, staggered entrances, the Why photo wave / paper layer / droplets moving at different speeds, service-select scene change, other signature effects.
- Code structure: `motion.css` stays linked last. Basic motion goes in it; the matcha layer goes in separate files (e.g. `motion-matcha.css` / one classic deferred JS) that can be switched on or built later without rewriting the basic layer.
- Always: transform/opacity only, honour `prefers-reduced-motion`, nothing auto-moving > 5 s without a pause control (WCAG 2.2.2), never cover the orange CTA or the LINE button, lighter on phones.

**Design decisions that used to wait for the client (Pao: "ตามนี้").**
1. CTA colour: Option B (deep orange `#B04E1C`, white text, 5.31:1). Option A is dropped. (Inventory Q5.)
2. Fonts: keep the current trio (Kanit headings, Noto Sans Thai Looped body, Mali handwriting). Fallback font faces (size-adjust) come later to remove the font-swap shift, then restore the CLS cap to 0.00. A handwriting font from the client replaces Mali only if she sends one.
3. Service visuals: keep the icon circles until real service photos exist; no AI-generated service images. Halos come back with real photos (Q19). (Inventory Q6.)
4. Mascot (tooth with crown): ask the client for the file; we do not draw it. Until then use the logo.

**Other decisions today.**
- Footer: the "ดำเนินการโดย {ชื่อผู้ประกอบกิจการ}" line is removed (the owner's request); the licence line stays until the real number is verified. Facebook row under LINE: https://www.facebook.com/denteclinic.khon (confirmed by the client).
- FAQ section ("คำถามที่พบบ่อย") goes between Reviews and Articles + Contact, built in Phase 1 from `faq.json`; menu item wanted. Questions and answers come from the clinic, never invented.
- English only for home, services and contact (client answer). Narrows the 2026-11-28 "every page".
- Dentist portraits: Pao asked the client for NEW photos in the clinic uniform (1 normal, 1 optional posed). No AI retouching for now.
- Task 7K queued: footer change + smooth paper-layer join at the hump (desktop).
