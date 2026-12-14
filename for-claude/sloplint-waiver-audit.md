# Sloplint waiver audit (Task 8-0d, read-only), 2026-11-29

No site file was changed for this audit. Every fix below is a proposal only.

**Run.** `node .claude/skills/hallmark/scripts/sloplint.mjs index.html --render`, run on a copy of `index.html` + `assets/` in the system temp directory (deleted afterwards). Result: **15 FAIL, 14 REFLEX, 2 WARN** (as expected). The render tier did not run because puppeteer-core is not installed (also expected).
Site at HEAD `894fcd3`.

**Waiver source.** `for-claude/progress.md`, Task 6 entry, "Waivers (rule — file:line — overriding source)". The line numbers there are from Task 6 (2026-11-25). The waiver entries are quoted as written, and the current file:line is in column 3. Every finding matched a waiver entry; none was "no waiver found".

**Verdicts.** (1) still justified · (2) cheap to fix now · (3) will be affected by Approach B tasks 8A–8G (named). "unsure" means I could not settle it from the documents.

## Findings

| # | Gate / rule | Current file:line, element | Waiver entry (quoted) and overriding source | Verdict |
|---|---|---|---|---|
| 1 | FAIL 19: en dash "–" in copy | index.html:460, `<th scope="row">จันทร์–ศุกร์</th>` (contact hours table) | "FAIL 19 dash in copy "จันทร์–ศุกร์" — index.html:442 — MASTER §4.2.4 and §14.3.2 B use the en dash for ranges." MASTER §4.2.4 asks for `09:00–19:00`. §14.3.2 B asks for `{ต่ำสุด}–{สูงสุด} บาท`. Sloplint's no-dash rule targets em-dash asides in English prose, not ranges. | **(1)** The hours are still a placeholder (`{เวลา}`). 8F touches the Contact block (T9) but not this row. |
| 2 | FAIL 54: eyebrow before the heading repeats it | index.html:68, `<p class="eyebrow" lang="en">DENTE CLINIC</p>` before the hero `<h1>` | "FAIL 54 eyebrow "DENTE CLINIC" — index.html:68 — mockup + MASTER §1.2.2 row 2 + §7.2 skeleton." §1.2.2 row 2 lists "Eyebrow "DENTE CLINIC"", and the §7.2 skeleton line 837 has it word for word. CLAUDE.md lists it as intentional. | **(1)** No 8A–8G task touches the hero eyebrow. |
| 3 | FAIL 54: eyebrow before `<h3>` | index.html:136, `<p class="promo-badge">` (gift icon + "โปรโมชัน"), promo card 1 | "FAIL 54 eyebrow "โปรโมชัน" before `<h3>` — index.html:270, 287, 304, 321 — promo badge with gift icon, MASTER §6.2.6 r4 + plan Task 4." §6.2.6 rule 4: "Badge: `--color-promo` style (text + gift icon), never color only." | **(3) 8D.** T4 (ribbon/sticker on the promo cards, one featured card) and R2 (badge rotation ±1°, MASTER v1.9 §6.2.14) restyle these badges. The waiver itself still holds. |
| 4 | FAIL 54 (same) | index.html:153, `.promo-badge`, promo card 2 | Same entry as #3. | **(3) 8D** |
| 5 | FAIL 54 (same) | index.html:170, `.promo-badge`, promo card 3 | Same entry as #3. | **(3) 8D** |
| 6 | FAIL 54 (same) | index.html:187, `.promo-badge`, promo card 4 | Same entry as #3. | **(3) 8D** |
| 7 | FAIL 54: eyebrow before `<ol>` | index.html:269, `<span class="sample-badge">ตัวอย่าง</span>` before the First-visit steps list | "FAIL 54 eyebrow "ตัวอย่าง" before `<ol>`/`<ul>` — index.html:232, 483 — misread: it is the placeholder badge required by the plan's Global Constraints / MASTER §0.2 Phase 0 rule." | **(1)** It is a required placeholder marker, and it goes away when real content replaces the placeholder (MASTER §0.2 Phase 1). 8C restyles the steps (T5) but must keep the badge. |
| 8 | FAIL 54: eyebrow before `<ul>` | index.html:502, `.sample-badge` "ตัวอย่าง" before the Articles list | Same entry as #7. | **(1)** Same reason. 8F (T8) restyles the article images and must keep the badge. |
| 9 | FAIL 63: arrow glued to the link label | index.html:128, `.btn-pill-link` "ดูโปรโมชันทั้งหมด →" (arrow is `aria-hidden`) | "FAIL 63 arrow glued to the label "ดู…ทั้งหมด →" — index.html:121, 262, 352, 480 — MASTER §6.2.2 "Small pill link: Section 'ดู…ทั้งหมด →'" + §4.4.2 lexicon + mockup." | **(3) 8A.** The plan §3 calls "icon + title + grey description + outlined 'ดู…ทั้งหมด →' pill repeated 6 times" a high-severity slop tell, and 8A (T1, T9) reworks the section headers. Removing the arrow would need a MASTER §6.2.2 edit. |
| 10 | FAIL 63 (same) | index.html:302, `.btn-pill-link` "ดูบริการทั้งหมด →" | Same entry as #9. | **(3) 8A** (8B also works in the Services section) |
| 11 | FAIL 63 (same) | index.html:370, `.btn-pill-link` "ดูรีวิวทั้งหมด →" | Same entry as #9. | **(3) 8A + 8D.** T11 moves the Reviews header into a narrow left column, so this link moves. |
| 12 | FAIL 63 (same) | index.html:499, `.btn-pill-link` "ดูบทความทั้งหมด →" | Same entry as #9. | **(3) 8A** (8F works in the Articles section) |
| 13 | FAIL 67: capitals, 15px, tracked 0.2em | index.html:68, `<p class="eyebrow">` DENTE CLINIC | "FAIL 67 capitals tracked 0.2em — index.html:68, components.css:284 (.eyebrow) — mockup eyebrow style; MASTER §1.2.2 row 2." MASTER §4 (line 539) also says: "the "DENTE CLINIC" eyebrow is fine if letter-spaced and small." | **(1)** · **Closed in P1-A3** (see the update below): the eyebrow is Thai since 8A-4, the rule was dead and is deleted. |
| 14 | WARN F4: two filled buttons side by side in the hero | index.html:81, `.btn-secondary` "ดูบริการของเรา" next to the primary LINE CTA | "WARN F4 two filled buttons in the hero / 3 filled recipes — index.html:81, components.css:59 — the "fills" are white: MASTER §6.2.2 secondary = "2px border, white fill"; pill link and icon button per the same table." | **(1)** Only one button is orange. The secondary is an outline button on white, as MASTER specifies. |
| 15 | FAIL 20: no Hallmark stamp on line 1 of the CSS | assets/css/main.css:1 (comment "Entry stylesheet…") | "FAIL 20 no Hallmark stamp — main.css:1 — Pao's Task 6 rule (no stamp)." | **(1)** This is a Hallmark convention, not a design rule. |
| 16 | FAIL 67: label letter-spaced 0.2em at 15px | assets/css/components.css:318, `.eyebrow` | Same entry as #13 ("components.css:284 (.eyebrow)"). | **(1)** This is the CSS for #13. · **Closed in P1-A3**: `.eyebrow:lang(en)` deleted (QA 8G N5). |
| 17 | REFLEX 7b: pure #fff background | components.css:51, `.btn-secondary` | "REFLEX 7b pure #fff ×14 — components.css (…), base.css:66 (.skip-link), semantic.css:5, 17 — MASTER §3.2.3/§7.3 define `--color-surface` and `--color-on-action` as #FFFFFF." §6.2.2: secondary = "white fill". | **(1)** |
| 18 | REFLEX 7b | components.css:59, `.btn-pill-link` | Same entry as #17. | **(1)** Moves with #9–12 in 8A, but the surface colour is not in scope there. |
| 19 | REFLEX 7b | components.css:75, `.btn-icon` (LINE, carousel arrows, menu) | Same entry as #17. | **(1)** |
| 20 | REFLEX 7b | components.css:109, `.sample-badge` | Same entry as #17. | **(1)** Placeholder marker, removed with the placeholders. |
| 21 | REFLEX 7b | components.css:232, `.site-logo` (white logo badge) | Same entry as #17. Also the Task 6 difference table, row 2: the cream header "keeps the white logo badge visible". | **(1)** |
| 22 | REFLEX 7b | components.css:278, `:root.js[data-menu="open"] .site-nav` (open mobile menu panel) | Same entry as #17. | **(1)** |
| 23 | REFLEX 7b | components.css:405, `.action-bar` (sticky bottom bar on phones) | Same entry as #17. | **(1)** |
| 24 | REFLEX 7b | components.css:579, `.feature-tile` (Why tiles) | Same entry as #17. §6.2.5: "`--color-surface` bg". | **(1)** 8D touches Why (T2 rotation), but MASTER v1.9 §6.2.14 says "Each card keeps its own level's recipe". |
| 25 | REFLEX 7b | components.css:704, `.carousel__controls [aria-disabled="true"]:hover` (keeps disabled arrows white on hover) | Same entry as #17. | **(1)** It is a reset: a disabled arrow must not show the hover tint. |
| 26 | REFLEX 7b | components.css:727, `.promo-card` | Same entry as #17. §6.2.14: Raised level = white. | **(1)** 8D changes placement and the featured card, not the surface. |
| 27 | REFLEX 7b | components.css:1221, `.step, .review-card, .article-card` | Same entry as #17. §6.2.14: Card level = `--color-surface` (white). | **(1)** 8C / 8D / 8F change placement only, and the recipe stays. |
| 28 | WARN F4: 3 filled primary-button recipes | components.css:59, `.btn-secondary` + `.btn-pill-link` + `.btn-icon` | Same entry as #14. | **(1)** All three are white outline buttons; only `.btn-primary` is orange. |
| 29 | REFLEX 7b | assets/css/base.css:69, `.skip-link` | Same entry as #17 ("base.css:66"). | **(1)** |
| 30 | REFLEX 7b: token is pure white | assets/css/semantic.css:5, `--color-surface: var(--white)` | Same entry as #17. Decision 2 (comment on the line). | **(1), unsure.** This is the root of #17–27 and #29. I cannot tell whether Pao's open colour choice for 8B (a/b/c) would also tint the surface. Option (c), "a fully saturated brand world", might. Options (a) and (b) as written do not. |
| 31 | REFLEX 7b | assets/css/semantic.css:17, `--color-on-action: var(--white)` | Same entry as #17. Decision (2026-11-29 afternoon): CTA Option B, white text on `#B04E1C`, 5.31:1. | **(1)** Tinting it would lower a contrast that has already been checked. |

## Counts per verdict

| Verdict | Count | Findings |
|---|---|---|
| (1) still justified | 23 | #1, 2, 7, 8, 13–31 (#30 is also marked unsure) |
| (2) cheap to fix now | 0 | — |
| (3) affected by 8A–8G | 8 | #3–6 (8D), #9–12 (8A; #11 also 8D) |
| unsure | 1 (also counted in (1)) | #30 (depends on the 8B colour decision) |

**Why nothing is "cheap to fix now":** every finding is either required by MASTER as written (en dash ranges, the eyebrow, white surfaces, white-fill secondary/pill/icon buttons), a placeholder marker that leaves with the placeholders, or something an 8A–8G task will redo anyway. Fixing #3–6 or #9–12 now would mean doing the work twice. The only change I would make now is to the documents, not the site: the Task 6 waiver list has outdated line numbers (index.html 121→128, 262→302, 352→370, 480→499, 442→460, 232→269, 483→502, promo badges 270/287/304/321→136/153/170/187 after the 7H re-order; components.css:284→318; base.css:66→69). This audit table replaces it as the current reference.

## The three findings that matter most

1. **#9–12, gate 63, the "ดู…ทั้งหมด →" pill ×4.** Sloplint and our own plan (§3, high severity) agree this is a repeated-formula tell. MASTER §6.2.2 and §4.4.2 write the arrow into the spec, so 8A must decide on purpose whether to keep it (and edit MASTER if not). The arrow is `aria-hidden`, so this is not an accessibility problem.
2. **#3–6, gate 54, four identical "โปรโมชัน" badges.** Four equal cards with four equal badges are the "equal cards" tell (plan §3). 8D (T4, R2) is where this changes. Separately, promotions cannot go live at all before the §8.1 approval and the §6.2.6 rule 3 terms link.
3. **#17–31, REFLEX 7b, white everywhere (14 hits from one token).** Each one is justified by MASTER, but together they describe the "every box is the same white card" tell (plan §3, row "ทั้งหน้า"). The open 8B colour decision is the one place this could change. If Pao picks (c), `--color-surface` needs a MASTER §7.3 edit and a full contrast re-check (check-contrast covers 42 pairs).

## Known accessibility debt before launch

The site must not go live until these are fixed (WCAG 2.2 SC 1.4.4 Resize text). Pao's decision is to fix them in Phase 1 with one site-wide rule for no-wrap phrases (decisions.md, 2026-11-29 night).

- **F7 (medium), article cards at text-only 200 % (1440 and 390).** The image column is a fixed 10rem (7.5rem on phones) and grows to 320px, so the 2-line clamped title shows about 2 letters per line. The proposal in `qa-final-report.md` is an image column of `minmax(6rem, 35%)`, with 3 lines allowed at large text, or the image stacked above the title in a narrow card.
- **F8 (medium), "ดูเส้นทางใน Google Maps" pill at text-only 200 % (1440 and 390).** The label is two flex items, so it wraps into a 2×2 block and runs out of its column. The proposal is to wrap the label in one `<span>` (like the hero CTA) and add `max-inline-size: 100%` on `.btn`, then check every button.
- **8-0c finding, Why tile phrases at text-only 200 % at 1440.** The no-wrap phrases (ก่อนเริ่มรักษา, อุปกรณ์…) run past the tile edge by up to 79px (11px in another tile), in 4 tiles. Nothing is cut off at the top or bottom. The cause predates 8-0c: the numbers are the same with the equal-rows rule turned off. It comes from the `.nowrap` phrase spans added in 7J-3 (commit ab60671, `index.html:229/237/241`, `base.css:94`) meeting a narrow tile, the same family as F7/F8.

## Update P1-A3 (2026-12-14): waivers #13 / #16 closed

QA 8G N5 found that `.eyebrow:lang(en) { letter-spacing: 0.2em; }` no longer matched anything (the hero eyebrow is Thai since 8A-4, `index.html:71`), while sloplint still reported it as FAIL 67. P1-A3 deleted the rule. Sloplint on a temp copy outside the repo: **10 FAIL / 16 REFLEX / 2 WARN → 9 FAIL / 16 REFLEX / 2 WARN**; the only line gone is FAIL 67 `.eyebrow:lang(en)`, the REFLEX list is unchanged (same items). Waivers #13 and #16 have nothing left to cover. If the English page later wants an English eyebrow, re-add the rule there and re-open the waiver (decisions.md 2026-12-14).
