# Phase 0 — Placeholder Inventory

Built from every `[PH]` comment (25) and every `data-ph` attribute (61: 24 page-todo, 15 sample, 10 image, 7 line-id, 3 official-line-asset, 1 list, 1 map-link; recounted after Task 7D) in `index.html` (state at the Task 6 QA commit, 2026-11-25; line numbers refer to that version). **Photos (Task 7D): 9 photo slots = 8 AI placeholder slots (`data-ph="image"` + ตัวอย่าง badge) + 1 real photo slot (Why Dente, `data-real="photo"`, no badge).** The other 2 `image` values are the QR and map panels. Nothing listed here may ship to production (MASTER §0.3 rule 3, §10.4 "grep: no [TBD], [PH], ตัวอย่าง, X,XXX").

**Who provides it:** Clinic = Dente Clinic owner/staff · Designer = brand/visual designer · Photographer = real clinic/staff photos · Legal = licensee (ผู้ดำเนินการสถานพยาบาล) and advertising approval (สบส./สสจ., MASTER §8.1) · Dev = web build (Phase 1).

`data-ph` values used: `sample` (visible ตัวอย่าง badge), `list` (list to confirm, badge), `image` (image placeholder panel), `line-id` (LINE ID / link), `official-line-asset` (stand-in LINE icon), `page-todo` (link to a page not built yet), `map-link` (directions link).

## Page head
| What | Where | Real information needed | Who |
|---|---|---|---|
| Page title neighbourhood "ย่าน" | head, line 6 (comment) | Area/neighbourhood name for `<title>` | Clinic |
| Meta description | head, line 8 (comment) | Approved ~150-char description | Clinic + Legal (advertising wording) |
| Canonical URL | head, comment | Final domain | Clinic + Dev |
| Favicon | head, line 15 (comment) | Square favicon set made from the transparent logo | Designer |

## Header
| What | Where | Real information needed | Who |
|---|---|---|---|
| "จองคิว" button → LINE `oaMessage` link | header, lines 51–52 (`line-id`) | Real LINE OA ID; confirm the OA accepts `oaMessage` links and staff see them (MASTER §14.1.2 C) | Clinic |
| LINE icon button link | header, line 56 (`line-id`) | Same LINE ID/link | Clinic |
| LINE icon artwork (stand-in bubble) | header, lines 57–58 (`official-line-asset`) | Official LINE button/icon from LINE Official Account Manager | Clinic (account) + Designer |
| Logo | header (white-background PNG) | Transparent SVG/PNG; confirm spelling "Denté" vs "Dente" | Clinic + Designer |
| Nav links (6 of 7 point to `#`) | header nav | Pages: about, services, promotions, articles, reviews, contact | Dev (Phase 1) + Clinic content |

## Hero
| What | Where | Real information needed | Who |
|---|---|---|---|
| Hero CTA → LINE `oaMessage` | hero, line 75 (`line-id`) | Real LINE link (as header) | Clinic |
| Sub-copy wording | hero, line 70 (comment) | Approved wording, no expertise claim | Clinic + Legal |
| "แอดมินตอบกลับในเวลาทำการ" expectation line | hero, line 79 (`sample`) | Real response promise and hours | Clinic |
| Trust chips: licence no., number of dentists, sterilisation | hero, lines 84–85 (`sample`) | 11-digit facility licence no.; dentist count; real sterilisation practice wording | Clinic + Legal |
| Hero photo 4:3 | hero `.photo` (`image`) | **AI placeholder cut-out (Task 7C: frameless girl with transparent background, rising from the hero bottom; was a framed photo in 7B). The client will NOT use AI images: real photography required.** The real hero needs a child photographed with the **parent's or guardian's written consent (PDPA)**, never presented as a Dente patient (MASTER §5.2.1, §13 #10); shot to the framing in `for-claude/hero-swap-checklist.md`. Also rewrite the `[PH alt]` | Photographer + Legal (consent / model release) |
| Paper-cut accents (2 hearts + 1 sparkle in the hero, 1 sparkle in Why) | hero `.photo`, Why quote (`data-decor`) | **[PH] AI art (Task 7C).** Client must OK them as decoration (or supply brand illustrations, MASTER §5.2.2). Below 768px only the 2 hero hearts show | Clinic (OK) / Designer |

## Services
| What | Where | Real information needed | Who |
|---|---|---|---|
| Service list (7, mockup v1) | services, lines 110–111 (`list`, comment "[PH - confirm list]") | Final list, names and order; the Facebook list differs (ฟันปลอม, ครอบฟัน, รักษารากฟัน vs จัดฟันใส, ฟอกสีฟัน, ทันตกรรมความงาม) | Clinic |
| Service descriptions (≤ 40 chars) | services, lines 127–169 | Approved one-line descriptions | Clinic + Legal |
| Service links (7) + "ดูบริการทั้งหมด" | services, lines 121–169 (`page-todo`) | Service pages `/services/{slug}/` (slugs MASTER §9.2) | Dev + Clinic content |
| Service visuals (icons on peach circles) | services | Decide: keep icons or supply real photos (MASTER §15.2.2) | Clinic + Photographer |

## Why Dente
| What | Where | Real information needed | Who |
|---|---|---|---|
| Clinic photo 4:3 | why `.photo` (`data-real="photo"`) | **REAL photo since Task 7D:** owner's phone photo 351626 (reception). No ตัวอย่าง badge. `[REAL]` comment: **pending client sign-off** on the visible Colgate / Oral-B displays, 2 CCTV domes and the person-shaped standee in the window (see "Real photos from the owner" and questions 14–15). Replace with a reshoot original when available | Clinic (sign-off) |
| 6 reason tiles | why, lines 186–187 (`sample`) | Confirm each is a real, checkable practice (explain first, pause any time, sterilise, cost first, all ages, LINE/phone booking) | Clinic |
| Mascot (tooth + crown) | why, line 217 (comment) | Mascot as SVG + pose rules (MASTER §5.2.2) | Designer |

## First visit
| What | Where | Real information needed | Who |
|---|---|---|---|
| 3 steps (นัดหมาย → ตรวจและอธิบายแผน → แจ้งค่าใช้จ่ายก่อนเริ่ม) | first-visit, lines 230–231 (`sample`) | Confirm the real first-visit process; optional duration "{X} นาที" | Clinic |

## Promotions
| What | Where | Real information needed | Who |
|---|---|---|---|
| Whole section | promotions, line 253 (comment) | Approval status before publishing (MASTER §8.1) | Legal |
| Subtitle | promotions, line 259 (comment) | Wording (mockup not legible) | Clinic |
| 4 promo cards: titles, prices (39,999 บาท / X,XXX บาท / สอบถามราคา), conditions, "ถึง {วันที่}" | promotions, lines 267, 284, 301, 318 (`sample`) | Real offers, prices, conditions, start/end dates, terms; approval number if required (MASTER §14.3.2 C) | Clinic + Legal |
| Promo images 16:9 (×4) | promotions `.photo` (`image`) | **AI placeholders (Task 7B), client will NOT use AI images: real photography required** | Photographer / Designer |
| "ดูเงื่อนไข" / "ดูรายละเอียด" links + "ดูโปรโมชันทั้งหมด" | promotions, lines 262, 278–330 (`page-todo`) | Promotion detail pages with full terms | Dev + Clinic |

## Reviews
| What | Where | Real information needed | Who |
|---|---|---|---|
| Whole section | reviews, line 343 (comment) | Review policy (source, consent, selection) + approval (MASTER §14.2.2 D, §8.1) | Clinic + Legal |
| Subtitle | reviews, line 349 (comment) | Wording (mockup not legible) | Clinic |
| 3 review cards (fabricated layout samples: "คุณ ก./ส./ป.", scores, quotes, Google, months) | reviews, lines 357–396 (`sample`) | Real, consented reviews with source, date and display name | Clinic |
| "อ่านต่อ" + "ดูรีวิวทั้งหมด" links | reviews, lines 352, 403 (`page-todo`) | Reviews page and/or the real Google Business Profile link | Clinic + Dev |
| Year system in dates (พ.ศ. vs ค.ศ.) | reviews meta | Decision (MASTER §4.2.4) | Clinic |

## Contact
| What | Where | Real information needed | Who |
|---|---|---|---|
| Address (shown as fact) | contact (comment) | **Re-confirm** before launch — the Facebook URL says "khon" | Clinic |
| Opening hours (`{เวลา}`) | contact, lines 435–436 (`sample`) | Real opening hours incl. holidays | Clinic |
| LINE ID text + link | contact LINE row (`line-id`, `official-line-asset`) | **ID @dente CONFIRMED (Pao 2026-11-25)** — shown without a badge since Task 7A-fix. Still open: the profile/add-friend link from LINE OA Manager and the official icon | Clinic |
| QR code (desktop) | contact, line 459 (`image`) | Official LINE QR image | Clinic |
| Map | contact, lines 465–467 (`image`) | Exact map pin / static map image | Clinic |
| "ดูเส้นทางใน Google Maps" | contact, line 468 (`map-link`) | Real Google Maps place link | Clinic |

## Articles
| What | Where | Real information needed | Who |
|---|---|---|---|
| Whole section | articles, line 473 (comment) | At least 3 real, dentist-reviewed articles at launch (MASTER §1.2.1 rule 5); reviewer + date | Clinic (dentist reviewer) |
| Article titles (1 from mockup, 2 invented) | articles, lines 482–507 (`sample`; comments at 495, 504) | Real article titles | Clinic |
| Article images 4:3 (×3) | articles `.photo` (`image`) | **AI placeholders (Task 7B), client will NOT use AI images: real photography required** | Photographer |
| Article links + "ดูบทความทั้งหมด" | articles, lines 480–506 (`page-todo`) | Article pages | Dev + Clinic |

## Footer
| What | Where | Real information needed | Who |
|---|---|---|---|
| ~~Legal entity name "{ชื่อผู้ประกอบกิจการ}"~~ | **removed** (Task 7K, 2026-11-29, the owner's request) | — (see client question 22) | — |
| Facility licence no. "XXXXXXXXXXX" | footer, lines 524, 526 (`sample`) | 11-digit licence number as on the physical sign (MASTER §8.1) | Clinic + Legal |
| Facebook in footer | footer row under LINE (no `data-ph`) | **URL CONFIRMED by the client 2026-11-29**: https://www.facebook.com/denteclinic.khon. Open it once on a phone before launch (pre-launch checklist) | Clinic |
| LINE in footer | footer LINE line (`line-id`) | **ID @dente CONFIRMED** — no badge since Task 7A-fix. Still open: the profile/add-friend link | Clinic |
| Privacy link | footer, line 549 (`page-todo`) | PDPA privacy notice page | Legal + Dev |
| Disclaimer (MASTER §8.2, verbatim) | footer | Final wording review | Legal |

## Mobile action bar
| What | Where | Real information needed | Who |
|---|---|---|---|
| LINE item (profile link) + icon | action bar, lines 564–565 (`line-id`, `official-line-asset`) | Real LINE link + official icon | Clinic + Designer |
| "นัดหมายผ่าน LINE" | action bar, line 570 (`line-id`) | Real LINE `oaMessage` link; if no LINE at launch, the bar becomes [โทร] [ดูเส้นทาง] (MASTER §14.1.2 D) | Clinic |

---

## Photo brief for the real shoot
8 of the 9 photos on the page are AI placeholders (Task 7B) that **the client will not use**; the Why Dente slot holds the owner's phone photo 351626 (Task 7D, sign-off pending). Every AI slot needs a real photograph, and Why Dente should get a reshoot original. Derived from MASTER §5.2.1 (mood), §5.2.3 (ratios, safe areas), §5.2.4 (export), §5.2.6 (alt text). Pixel widths are the largest file the page requests (`make-images.py` makes the smaller sizes).

| Slot | Ratio | Subject | Safe area | Min. width | Who |
|---|---|---|---|---|---|
| Hero | 4:3 | One relaxed subject (child or family member) with a natural smile; clean background fading to peach | Face inside the centre-right 60%; nothing important in the outer 12% (the blob and the ตัวอย่าง/top-left area may cover edges) | 1440 px (shoot ≥ 2000 px) | Photographer |
| Why Dente | 4:3 (cropped to 16:9 on tablet) | The real Dente reception / logo wall, warm light | Reception and logo centred; keep the middle 16:9 band meaningful for the tablet crop | 1024 px (shoot ≥ 1600 px) | Photographer |
| Promo × 4 (implant, kids, braces, whitening) | 16:9 | Service-related, no text in the image (prices stay live text, MASTER §5.2.4); no instruments in open mouths or extreme macro teeth (§5.2.1) | Subject centred; top-left corner free for the ตัวอย่าง/approval badge | 960 px | Photographer / Designer |
| Article × 3 (brushing, whitening, kids) | 4:3 | Matches each article; real, approved topics | Subject centred; readable at 120 px wide on phones | 960 px | Photographer |

**Shooting instructions for the clinic (from the Task 7D review of the owner's phone photos):** tidy each room first (no bins, plastic wrap, loose cables, clothing or masks on hooks); shoot level, camera at chest height, no wide-angle tilt; even light (daylight + room lights on, no mixed blue cast); send the **original camera files**, not messaging-app copies (the current files are 1477 px with no EXIF, i.e. recompressed); at least **2048 px wide** for hero-type shots so they are 2x-capable.

All photos: soft warm daylight, low-contrast warm grade, no blue clinical cast (§5.2.1); sRGB; deliver uncompressed or high-quality JPEG; EXIF/GPS is stripped on export. **Children:** written consent from a parent or guardian is required for every child shown (PDPA), and a model child must never be presented as a Dente patient (MASTER §5.2.1). Adults: signed model release. Only staff, rooms and equipment Dente really has (MASTER §8.1 rule 5).

## Real photos from the owner (for-claude/real-photos/)
Owner's phone photos, received 2026-11-28. Originals are gitignored (originals + consent/privacy) and are never edited; only `make-images.py` reads them.

| File | Subject | Verdict |
|---|---|---|
| 351628 | Kids corner with the Denté Clinic sign | Cleanest. Candidate for /about/ or the kids service page (portrait 1108×1477; a 4:3 crop of the sign + slide works) |
| 351626 | Reception | **IN USE (Why Dente, Task 7D).** Needs client sign-off: Colgate / Oral-B displays, 2 CCTV domes, person-shaped standee in the window |
| 351627 | Reception from another angle | Tree dominates; CCTV visible, a THAI-branded pouch, small framed photos. Backup candidate after a reshoot |
| 351629, 351631, 351632 | Treatment rooms | Visible waste bins (351632: a biohazard bin), plastic-wrapped chairs, loose cables, hooks with masks, wide-angle distortion. **Do NOT use** until a tidy reshoot |
| 351630 | Same room as 351629, portrait | Same issues. **Do NOT use** |
| 351633 | Sterilisation / sink area | **Do NOT use:** implied hygiene/equipment claims need approval (MASTER §8) |
| 351634 | X-ray room (clothing on a hook, radiation sign) | **Do NOT use:** implied equipment claims need approval (MASTER §8) |

## Open client questions
1. **Spelling:** "Denté Clinic" (logo wordmark) or "Dente Clinic" (everywhere else)?
2. **Logo file:** a transparent SVG/PNG (the current file has a white background), and a square favicon source.
3. **LINE:** OA ID **@dente confirmed by Pao (2026-11-25)**. Still open: does the OA accept pre-filled `oaMessage` links (and do staff see them); official icon/QR from LINE OA Manager. Since Task 7A-fix the displayed ID is shown as a fact (no ตัวอย่าง badge); every LINE link keeps `data-ph="line-id"` and the `oaMessage` links keep their [PH] comment until the behaviour is verified.
4. **Services list:** mockup list vs Facebook list (ฟันปลอม, ครอบฟัน, รักษารากฟัน) — final names and order.
5. **CTA colour:** Option A (exact orange `#EC844F` + brown text, 5.56:1) or Option B (deeper orange `#B04E1C` + white text, 5.31:1). Preview: add `?cta=a` to the URL. Note: Option A's fill is softer against the hero background (2.38:1). **DECIDED by Pao 2026-11-29 (the client gave him creative control): Option B.** See `for-claude/decisions.md`.
6. **Service visuals:** keep the icon circles or commission real photos? **DECIDED by Pao 2026-11-29: keep the icon circles until real service photos exist; no AI service images.** See `for-claude/decisions.md`.
7. **Header button:** keep the header "จองคิว" filled (mockup, MASTER §14.1.2 B) although MASTER §2.2.2/§6.2.2 say one primary per view?
8. **Address:** re-confirm 175/165-166 ถ.ราชนิคม ต.ท่าวัง อ.เมือง นครศรีธรรมราช (the Facebook URL says "khon").
9. **Facts still unknown** (confirmed-facts.md): opening hours, LINE `oaMessage` support (the ID @dente is confirmed), map pin, prices, promotions, approved reviews, dentist names and licences. **Facebook page URL confirmed by the client 2026-11-29** (https://www.facebook.com/denteclinic.khon); it is in the footer since Task 7K.
10. **Advertising approval:** who submits, and which of prices / promotions / reviews may be published (MASTER §8.1, §12 Q3).
11. **Year system** for dates (พ.ศ. or ค.ศ.) and **price format** ("39,999 บาท" or "฿39,999") (MASTER §4.2.4).
12. **Decoration:** ANSWERED for hearts, blobs and sparkles (Task 7A, 2026-11-25), updated in Task 7C (2026-11-28): paper-cut AI accents (images) replace the coded outlines; hero + Why Dente only; below 768px only the 2 hero hearts show. **Open: does the client OK the paper-cut accents as decoration?** **Still open: the tooth + crown mascot** (client SVG asset, MASTER §5.2.2; `[PH mascot asset]` comment in the Why section).
13. MASTER §12 open questions: booking reality (จองคิว vs นัดหมาย), unreadable mockup nav item, Thai-only or Thai + English, family/children positioning, stack/CMS and content maintainer.
14. **Real photo 351626 (Why Dente):** is it OK to show the third-party brand displays (Colgate, Oral-B), the CCTV cameras and the person-shaped standee in the window in public photos?
15. **Framed photos on the shelves (351628, 351627):** who are the people in the small framed photos?
16. **Hero blobs (Task 7C-2):** OK with the organic peach blobs in the hero (behind the girl, a lighter one in the lower-left margin, a small one in the top-right corner)? They are decoration only and never sit behind text. The left and corner blobs are a Phase 0 exception to MASTER §5.2.2 ("blobs behind photos"), approved by Pao 2026-11-28 to match the mockup.
17. **Apricot supporting colour (Task 7E):** OK with the warm apricot band behind "ทำไมต้อง Dente Clinic?" (matches the mockup's Why band) and the apricot quote marks on review cards? The hero, logo, header and the orange booking button are unchanged. Apricot is a design token: one change in `primitives.css` reverts it everywhere.
18. **Cards and spacing (Task 7F):** OK with white cards with soft shadows for the first-visit steps, reviews and articles (promotions slightly raised), a soft peach panel behind the reviews, tighter gaps between sections on wide screens, a small sparkle and heart next to the Promotions and Reviews titles, and on wide screens the three articles as rows (picture left, title right) so the titles stay whole? These are small changes from the mockup, chosen to make the page easier to read.
19. **Open item: service halos removed (Task 7F-fix, Pao 2026-11-28):** the faint glows behind the service circles read as swollen ovals on the flat peach circles, so they were removed; revisit when the real service photos arrive.
20. **New section order + soft photo edge (Task 7H + 7I, Pao 2026-11-29):** the page now runs Hero → Promotions → Why Dente → First visit → Services → Reviews → Articles + Contact (the mockup has Services second and Promotions fifth), and the Why clinic photo runs to the screen edge with a soft, water-like edge, an apricot paper layer behind it and a few droplets (the mockup has a framed 4:3 photo). Reason to give: showing promotions and prices first helps people decide and book; the soft edge fits the clinic's friendly tone. Also: the small sparkle beside the Promotions title moved to the Services title (it crowded the hero's accents). OK with these differences from the mockup?
21. **Footer menu (Task 7H):** the header menu now jumps to the sections (โปรโมชัน, เกี่ยวกับเรา → Why, บริการ, รีวิว, บทความ, ติดต่อ); the footer menu still has dead `#` links in the old order (left unchanged in 7H). Same targets and order there too? **Resolved for the menu (Task 7J, 2026-11-29):** the footer menu links now go to the same sections as the header (its own order kept). Still pending: links to pages that do not exist yet (e.g. นโยบายความเป็นส่วนตัว, `data-ph="page-todo"`).
22. **Footer operator line and Facebook (Task 7K, 2026-11-29):** the line "ดำเนินการโดย {ชื่อผู้ประกอบกิจการ}" was **removed at the owner's request**. The licence line ("ใบอนุญาตประกอบกิจการสถานพยาบาล เลขที่ XXXXXXXXXXX") stays and is **still a placeholder** with the ตัวอย่าง badge until the real 11-digit number is verified. A Facebook row ("Facebook Dente Clinic", the confirmed page) was added under the LINE row, text only, no logo.

## Phase 1 tasks recorded in Phase 0
- **Fallback font metrics (Task 7C, Pao 2026-11-28):** add fallback font faces with size-adjust / ascent-override etc. **after the client picks the font trio**, then restore the CLS cap at 768–1024 to 0.00. Now: a known font-swap shift of 0.037–0.046 at 768–1024 (the H1 wraps to 3 lines in the system Thai font, 2 in Kanit), capped at 0.05 in `layout-check.playwright.js`.
