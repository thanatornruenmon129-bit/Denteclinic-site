# Decisions log (Pao, with Claude as tech lead)

Newest first. Each entry: what was decided, by whom, why. Facts still come from `reference/confirmed-facts.md`; design rules from MASTER.

## 2027-01-02 (P2-A10: braces with toy pictures, crowns with a toy model)

- Pao approved the samples in `for-claude/scratch/phase2-service-models/`: one toy style for the service pages, one live model at the top, still pictures of the same toys below. Order of work: A10 braces and crowns, A11 to A13 later, each on Pao's word.
- Pao: on /services/braces/ five buttons under the model colour the model and the four teeth together; the press on a tooth and its label are gone. The switch `elastics` and the open question to the clinic stay.
- Chosen by Claude: the shapes are formulas the browser turns into models; page, pictures and tests use the same ones, so top and bottom always show the same tooth, and the test can measure that the crown never goes through the prepared tooth.
- Chosen by Claude: what lies below the first view, with its pictures, waits until the page has loaded (`service-waits.js`); otherwise the picture at the top came 0.4 s later on a slow phone.
- Chosen by Claude: the English crowns page gets the new pictures but no model, because its labels and the line "ภาพจำลอง ไม่ใช่ผลการรักษาจริง" have no English words yet.

## 2026-12-31 (P2-A9: braces, below the header)

- Pao approved the sample in `for-claude/scratch/phase2-braces-page/`: composition, colours, boxes and cartoon teeth are kept; the header with the turning model is not touched. No gums and no realistic teeth below it: Pao found them frightening.
- Pao: the colour toy stands behind one switch (`elastics` in `content/services.json`, now true), because the clinic has not said yet whether patients choose the colour. The question is on the clinic's sheet (question 10); no text on the page says it.
- Chosen by Claude: the teeth are drawings (SVG) instead of pictures from the 3D sample, so the elastic changes its colour without loading anything, and the wire of a row is one single line.
- Chosen by Claude: a drawing stands only beside an entry whose words it shows; any other entry shows its text alone.
- Chosen by Claude: styles and script of the lower part are no files of their own: the styles stand in the page, the script is joined to `braces.js`. As three more files they made the model in the header come 1.0 s later on a slow phone. What lies below the first view waits with its layout until the page has loaded.
- Chosen by Claude: the English page gets the same lower part with its own words. The label has no English words yet, so there is no toy there, only the teeth as pictures.

## 2026-12-31 (P2-A8, corrections)
- Pao approved the page and its Thai wording: "กดหนูดูสิ" and "เปลี่ยนท่า" are no longer drafts. English, given by Pao: "Tap me!" and "Change pose".
- The girl's face stays free in every pose, wherever the mouse is: a raised hand goes outwards when the head turns to its side, the head turns and sinks a little less there, the eyes do the rest. While she brushes, the brush covers the mouth on purpose, never an eye.
- Thai phrases on this page are kept whole by a list in `build/kids-care.mjs` (`PHRASES`); the words themselves are never changed for it. Only at very large text may a phrase wrap inside.
- At 320 px the three children are a little smaller, so that "หมอฟันครั้งแรก" fits its paper on one line; from 360 px on their size is as approved.

## 2026-12-31 (P2-A8: children's dentistry)

- Pao approved the sample in `for-claude/scratch/phase2-kids-page/`: composition, colours, boxes and lettering are kept; only this page changes, in Thai and English.
- Chosen by Claude: the page has a body of its own (`templates/pages/service/`), the other services keep theirs. Mali 500 and 700 are loaded by this page only. The child beside an entry follows its words (pain: the aching one; parents: the one who brushes), otherwise the next free one.
- Chosen by Claude: a phone draws what lies below the first view right after the first paint, so the engine and the drawings do not delay it.
- Missing English words are not invented: a hand sign instead of the label, the Thai button name marked as Thai. Both stand on the sheet for the clinic.

## 2026-12-31 (P2-A6 changed)

- /dentists/ is back in the P2-A2 look with the layout of 29 Dec; the soft look is withdrawn (Pao).
- Only dentist no. 2 is a drawing, the watercolour; the ink drawings in the approved sample file are old and are not used (Pao).
- On phones and upright tablets the stage may be higher than the window; person, portraits and name must be in it (follows from the approved size of the person).

## 2026-12-31 — P2-A6: dentists page in the soft look
- **Pao (brief):** the prototype is approved: soft shapes, water and petals instead of sun and torn paper. One dentist is shown as a drawing only; no photo of this dentist may reach the site. The drawing may be exchanged later under the same name.
- **Pao, Part 0:** LINE booking checked on a real phone, leaning button on the home page, promotions as bands, questions in coloured panels are approved.
- **Claude (build), a dentist keeps the colours of the own number,** also when another one is not shown.
- **Claude (build), both names on one line** up to a window height of 760px, from 1100px width up to 840px, so that the stage fits the first screen of common laptops.
- **Claude (build), petals behind heading and name need 3:1, not 4.5:1:** both are large bold text (32px and more); the darkest petal gives 4.07. On the grounds themselves all text has at least 4.5.
- **Claude (build), a missing picture of the pair stops the build** and is named; the older files are never a substitute.

## 2026-12-29 — P2-A5 changed: no wave over the hero, no tearing paper
- **Pao, after seeing it on the page:** both pieces are removed completely, code included: the wave that rises over the hero while scrolling, and all paper animation in "ที่เดนเต้มีอะไรบ้าง" (tear, curl, strips that unroll, swinging print, sentence that writes itself). No section of the home page may stay in place or be covered while scrolling, unless Pao asks.
- **Pao, what stays:** the water at the lower edge of the hero as it is at rest, the still look of the paper, the stripes in the dentists button, the ticket, the two hero buttons, the orange promotions, the questions, the hidden badges. The section has its height from before P2-A5.
- **Claude (build), dentists button 44px instead of 52px high, text 16px (15px on phones):** in its first size it stood on a line of its own and made the section 40 to 55px higher. On phones its heading is 20px instead of 22px for the same reason.
- This replaces the lines below about the page height, the paper that gives way, the taller photo, the sheet lower than the screen and the layer under the paper.

## 2026-12-29 — P2-A5: the home page comes alive
- **Pao (brief):** the prototype is approved; torn paper as natural as possible at every moment; the water sweeps far and fast while scrolling and flows slowly at rest; the hero photo keeps its size; dentists button version A; the "ตัวอย่าง" badges are not drawn.
- **Pao (brief), badges:** hiding changes only the picture. Marks stay in the page and a release still stops on each of them. `?badges` shows them (Claude's choice, for our own checks).
- **Claude (build), one page height:** the page is as long, and every section stands where it did, with and without the effect. So links, the scrollbar and a page without WebGL need no special case.
- **Claude (build), the paper gives way:** link, Tab, find in page and browser history get the ordinary page at once; the next wheel or finger takes the effect up again.
- **Claude (build), the photo of the clinic is taller from 1024px,** because the sheet has to fill the screen to tear from below.
- **Claude (build), a sheet lower than the screen does not tear** (very tall windows): an ordinary section.
- **Claude (build), the layer under the paper changes its place only off the screen,** so the browser's layout shift stays 0.

## 2026-12-29 — P2-A4: a game in each of the three articles
- **Pao (brief):** the three prototypes are approved: idea, order of play, look and words stay. The brush positions are fixed; no dentist has checked the 45° yet, so they stand on the review sheet, marked as new. The words of a game follow the approval of its article.
- **Pao (addition):** the three AI pictures of the articles are gone. The game stands directly under the header, before the lead (before: between the lead and the first h2). Cards show a still picture drawn from the game, without a "ตัวอย่าง" badge; the badge for text no dentist has checked stays.
- **Claude (build), frozen page:** the root `index.html` still names the three removed pictures and shows gaps there. It never ships and was not touched; the originals stay in `for-claude/incoming-images/`.
- **Claude (build), an article without a game** shows its picture at the top, as before.
- **Claude (build), on a phone the start button stands before the goals,** so that it is on the first screen above the booking bar.
- **Claude (build), two stylesheets:** `game.css` is what shows before the start; `game-play.css` comes with the game, because the first view must not wait for it.
- **Claude (build), without a hand on it for 12 seconds** a game stops drawing until the next touch or key; the game itself waits.

## 2026-12-29 — P2-A3b: toy blocks round the kids corner
- **Pao, for all later pieces:** no sun and no screentone unless Pao asks; each piece gets its own idea.
- **Pao, texts of the kids corner:** the hint "ลากเพื่อหมุน อุ้มเด็กๆ ได้ด้วย" and the two texts for screen readers are confirmed.
- **Pao (brief):** title straight, not tilted; the blocks of the prototype are only a sketch.
- **Claude (build), blocks as pictures of 3D models:** modelled with the room's own tools and light, then rendered once into one picture file; so they look like the room and cost no second 3D scene.
- **Claude (build), castle beside the room,** not behind it, so that nothing is hidden and nothing takes the room's drag area; two turrets, a plank and a half round added.
- **Claude (build), hint on white** instead of sun yellow, as the sun is gone.

## 2026-12-29 — P2-A3: kids corner in 3D on /about/
- **Pao, braces model:** the labels "ลากเพื่อหมุน", "สบฟัน", "ฟันบน", "ฟันล่าง" and the screen reader texts are confirmed; they are no drafts any more.
- **Pao, English braces page:** it keeps its icon for now.
- **Pao (brief):** the clinic's play corner as a doll's house with 3 to 4 own chibi children; the words of the section stay; the real photo stays, smaller, with its own sign-off.
- **Claude (build), children and room by code:** no bought or downloaded figures and no picture files; four children drawn after no existing character and no patient. The sign shows the clinic's own tooth and name.
- **Claude (build), flat shading and outlines** are a part of their own (`toon.js`), so that the games can use them.
- **Claude (build), touch:** a quick stroke up or down scrolls the page even when it starts on a child; a short hold or any other stroke lifts the child. What is held comes in front of everything.
- **Claude (build), still picture:** on phones it is in the first view, so it is not lazy there and every phone takes the small file (35 KB).

## 2026-12-29 — P2-A1: braces model
- **Pao (brief):** the model takes the place of the circle on /services/braces/; label "เลื่อนดูฟันค่อยๆ เรียงตัว" and note "ภาพจำลอง ไม่ใช่ผลการรักษาจริง" are fixed; no duration, no promise.
- **Pao, /dentists/:** the sun must really turn; a browser check guards it.
- **Claude (build), library:** three.js 0.185.0, kept in the project as one classic script: a page opened by double-click refuses modules.
- **Claude (build), shapes by code:** no bought or downloaded model; the places of the teeth are solved beforehand, so that nothing stands in a neighbouring tooth.
- **Claude (build), English page:** it keeps the circle until the clinic gives the English words; Claude writes no English texts.
- **Claude (build), privacy text stays true:** the slider sends nothing and the library is pinned by checksum; the check allows exactly these and nothing wider.

## 2026-12-28 — P2-A2b: dentists page in peach, home facts, privacy controller
- **Pao, labels on the dentists page:** "ท่านก่อนหน้า", "ท่านถัดไป" and "เลือกทันตแพทย์" are confirmed; they are no drafts any more.
- **Pao, no owner's name on the site:** the controller on /privacy/ is "คลินิกทันตกรรมเดนเต้"; the page already shows address and phone. The question is gone from `--status` and the Thai review sheet. The approvals of the page are as before.
- **Pao, large home photo:** it will be the photo of a model; still awaited.
- **Pao (prototypes):** both approved prototypes are the target for look and movement; peach instead of pink on the dentists stage (MASTER v1.35 §6.2.16), the home facts as in MASTER §6.2.5.
- **Claude (build), home stylesheet:** `home.css` is asked for inside its section, not in the head: measured, the first paint is about 0.8 s earlier than with the link in the head.
- **Claude (build), frozen Phase 0 page:** the old styles that only the root `index.html` uses moved to `phase0.css`; the built site does not carry them any more. The page itself looks the same in every pixel (1440 and 390).
- **Claude (build), hours:** the words stay as the data has them ("…และวันหยุดเปิด"; the prototype left out "เปิด"); the heading "เปิดช่วงเย็นวันธรรมดา" is for screen readers only, as the prototype does not show it.

## 2026-12-28 — P2-A2: Phase 2 rules, dentists page, service drawings, promotion picture, first visit
- **Pao (rules file):** look, movement and materials are Claude's to decide; limits of Phase 1 on motion, 3D and decoration are lifted (MASTER v1.34).
- **Pao (brief):** the whitening promotion shows its AI picture again, with the badge. This replaces "no AI picture on a promotion" (P1-A14).
- **Claude (build), dentists page:** the approved prototype under the site's own header; buttons on the tear; a change takes under a second; the plain list is the page without JavaScript.
- **Claude (build), service drawings:** one family, drawn by hand, larger than before; each has a movement of its own on hover, focus or, by touch, once when it comes into view.
- **Claude (build), first visit:** the number is a small badge and the drawing takes its place on the disc. The paper shape behind each disc has the darker neighbour of the card's colour, so that it shows. The path colour is one step darker because it crosses coloured cards.

## 2026-12-28 — P1-A19: Task 11, final check and release readiness
- **Pao (brief), what a release needs:** the site can go online with what is confirmed; the rest is left out whole and follows later. Own flags for the hero note, the sterilise label, "no advance payment" and First visit, all off (MASTER v1.33 §8.5).
- **Pao (answers this session):** the LINE bubble we drew may go into a release; the official icon stays on the open list. The play corner photo and the reception photo have a flag each and are left out while it is off; neither stops a release.
- **Pao (brief), hero photo:** chosen in the data, as a cut-out or a rectangle. The AI girl stops every release.
- **Claude (build), clearer stops:** hero photo, LINE address and "no published service" have their own section in the release output. A release without any service was possible before; now it stops.
- **Claude (build), pictures:** a release holds only the pictures its pages use.
- **Claude (build), notes in the source:** the gate still reads the HTML comments, then a release drops them. They named open questions, third parties and internal tasks.
- **Claude (build), bands:** without First visit, Services is peach-50, or cream-100 before the questions, because peach-100 may not touch the apricot band.
- **Claude (build), Thai line ends:** 23 single words are kept whole. Breaks between the parts of a compound (ผู้|ปกครอง) stay: keeping whole phrases together would leave ragged lines on phones.
- **Claude (build), large text:** ribbon on its own row, stars never squeezed, wavy line below the label.

## 2026-12-27 — P1-A18: Task 10, search, sharing, speed
- **Pao (brief), language link:** in the header row on every size and first in the menu panel; the footer link stays. The English review stands whole on /en/, without a link (MASTER v1.32).
- **Pao (brief), fonts:** the site's own files instead of Google's, with fallback faces that hold the text in place. The privacy page says so. No page contacts another host.
- **Pao (brief), search:** titles and descriptions word for word from `content/seo.json`. Structured data with confirmed facts only: no postcode, coordinates, price range, founding date, review data or dentist's name. Previews carry `noindex`; a release only on 404.
- **Claude (build), `site_url`:** every release needs it now, not only one with English, because canonical, sitemap and share pictures need the full address.
- **Claude (build), one stylesheet and script:** joined and shrunk by the project's own small `build/bundle.mjs`, in previews too, so that the checks run on what is published. What the script cannot read safely (regular expressions, template literals, an unquoted `url()`) stops the build. `motion.css` is joined in last instead of linked.
- **Claude (build), order in the head:** the stylesheet before the font files. Measured: first paint about 0.5 s earlier. All six Thai font files of the first screen stay preloaded: with two, or none, the paint was not earlier and the real letters came 1 to 1.5 s later.
- **Claude (build), images:** logo and social-security logo are chosen by their shown width, so sharp phone screens take the small file (still at least as many pixels as shown). The hero heart loads late; the first three pictures on /articles/ no longer do. The hero, contact and dentist pictures stay early: they are on the first screen of a computer.
- **Claude (build), Apple fallback:** Thonburi (Thai on iPhone) could not be measured here, so its width stays at 100 %.

## 2026-12-27 — P1-A17: Task 9, English pages
- **Pao (brief), scope:** /en/, /en/services/ with its 11 pages, /en/contact/. No promotions, articles or service-page questions in English. Only the review written in English, as a still card (MASTER v1.31).
- **Pao (brief), approval:** every English text stays unapproved. Without approved English the Thai site is released alone, without /en/, language link or dead links. One service without approved English is left out in English only.
- **Pao (brief), links:** English menus list English pages; a link to a Thai page says "(Thai)". The language link opens the same page in the other language. `hreflang` waits for `site_url`; a release with English stops while it is missing.
- **Claude (build), missing English:** an item without English is left out in previews too, with a warning, so that no English page shows Thai text.
- **Claude (build), no own wording:** where no English text was given the element is left out or shows the plain fact: hero photo `alt=""`, no line under "Reviews", reviewer "G.", rating "5/5", full day names, the general description on services and contact.
- **Claude (build), large text:** on English pages a word wider than its line at 200 % text breaks inside the word; beside the kids photo it goes under the photo. Type stays the same size and Thai pages do not change.
- **Claude (build), left in place:** `templates/pages/home-en.html` is not used any more; it was not deleted (rule: never delete outside `for-claude/scratch/`).

## 2026-12-25 — P1-A16: Task 8b, the client's questions
- **Pao (brief), data:** the client's 52 questions replace the seven of Task 7, word for word, all unapproved. The reviewer is a dentist id; the date is not known yet, so the page says it waits for it.
- **Pao (brief), /faq/:** Thai only, no search box, category links as plain text pills, every question closed at first and with its own address, no FAQ structured data. Eight questions on the home, up to three on a service page.
- **Pao (brief), menu:** header menu panel and footer open /faq/. Facebook link text on Thai pages: คลินิกทันตกรรมเดนเต้.
- **Claude (build), ids:** questions and categories share one set of ids, because both are addresses on /faq/. The validator refuses an id used twice, and "main" and "site-nav".
- **Claude (build), reviewer:** shown as soon as the dentist may be shown, also while the date is missing (on article pages both are needed). An approved question needs both, or the build stops.
- **Claude (build), service pages:** one badge a page (Task 3b rule): the one at the title stands for the questions too. When only the questions are unapproved, they carry their own.
- **Claude (build), category link:** a service page links to the category of its first question (general dentistry has questions in two).
- **Claude (build), "ดูคำถามทั้งหมด" on the home:** the pen link with the drawn arrow, like every other "ดู…ทั้งหมด" link (MASTER §6.2.2). It stands between Reviews (pill) and Articles (pen), so two pen links follow each other.
- **Claude (build), large text on phones:** the Facebook name may break only before "เดนเต้". In a question list 12rem wide or narrower (200 % text) the plus sign follows the words, so a focused question fits between the header and the bottom bar. Nothing changes at 100 % text.
- **Claude (wording, for Pao's review):** "ดูคำถามหมวด<category>" on the service pages; "รอวันที่จากคลินิก" stands after "ปรับปรุงเมื่อ".

## 2026-12-25 — P1-A15: Task 8, contact, privacy, 404
- **Pao (brief), promotion card:** a promotion's condition shows in one line under the price again; the placeholder card stays as it is (MASTER v1.29).
- **Pao (brief), kids photo:** its own sign-off, still not given; about 200px wide from 1024px. "ทันตแพทย์ 7 ท่าน" in both places. The hero heart, the quote and the "feel" marker stay.
- **Pao (brief), no empty boxes:** no map and no QR box on the home or on /contact/. The LINE QR from the client is not used until Pao confirms which account it opens. The Google Maps button takes the map's place.
- **Pao (brief), /privacy/:** text of the tech lead, word for word, not reviewed by a lawyer or the clinic. A release stops until it is approved and controller, retention, recipients and effective date are given.
- **Pao (brief), 404.html:** the only page with root-absolute URLs; `noindex`.
- **Claude (build), kids photo flag:** `kids_photo_approved` in `content/about.json`. /about/ shows one badge while text and photo are both unapproved.
- **Claude (measured), 1024px:** the larger photo made the section 604px high and cropped the reception counter to 81 % (limit 85 %). The third sentence now runs under the photo and the gaps are 8px: 563px high, 87 % visible (before the task: 562px, 87 %).
- **Claude (build), 404 and the domain:** root-absolute URLs work only when the site is at the root of its domain, not in a subfolder.
- **Claude (wording, for Pao's review):** the row labels on /privacy/ ("ผู้ควบคุมข้อมูลส่วนบุคคล", "ระยะเวลาเก็บข้อมูล", "ผู้ที่ได้รับข้อมูล", "วันที่มีผล").

## 2026-12-24 — P1-A14: Task 7b, lines at joins, calmer home page
- **Pao (brief), promotion card:** badge, title, price, end date, button; no waiting line, no AI photo; "X,XXX บาท" is the only price placeholder. The terms are on /promotions/ (MASTER v1.28).
- **Pao (brief), facts:** three facts instead of six icon tiles, heading "ที่เดนเต้มีอะไรบ้าง", with the kids corner photo.
- **Pao (brief), decoration:** at most one per section heading, one heart in the hero, nothing new in place of what was removed.
- **Claude (measured), lines:** an edge shape that stops exactly at the section line leaves a thin line when that line falls between two device pixels. Every shape now reaches 2px into the band whose colour it has.
- **Claude (build), footer wave:** cream-50 on inner pages (it was cream-100 under a cream-50 page), cream-100 under Articles + Contact.
- **Claude (design, for Pao's review), hero heart:** the upper left one stays.
- **Claude (design, for Pao's review), facts layout:** the kids photo is 128px wide and uncropped; from 768px the quote and the about link stand beside it, from 1024px the dentist link stands on the line of its heading. A taller section cropped the reception counter below the 85 % limit.
- **Claude (build), kids photo:** badge and release stop until `approved.th` in `content/about.json` is true.
- **Claude (build), kept:** CSS and images of the removed parts, because the frozen Phase 0 page uses them; photo support in the promotion card, for real photos later; the marker on the service pages' "feel" row (the brief is about home headings).

## 2026-12-24 — P1-A13: Task 7, articles and FAQ, plus review fixes
- **Pao (brief), reviews:** home cards as high as their text needs from 1024px; "ดูในหน้ารีวิว" on every home card; "คุณ R." and the subtitle stay. Map link and address are verified; LINE and licence are not.
- **Pao (brief), articles:** `content/articles.json`, texts by the tech lead, word for word, all unapproved. The reviewer is a dentist id, never a name; approved needs a reviewer, a date and a source. LINE and phone at the end only.
- **Pao (brief), FAQ:** `content/faq.json`, on the home between Reviews and Articles + Contact, native `<details>`, all closed at first.
- **Claude (design, for Pao's review), band:** the questions stand on peach-50 (MASTER §3.2.5 v1.27), the only light band that differs from both neighbours without a new colour.
- **Claude (measured), menu:** 8 links need 769px (7 need 644px) and fit only from about 1140px, so "คำถามที่พบบ่อย" is in the menu panel and the footer only (`menu_only` in `nav.json`), at every width, so that the menu is the same on every desktop.
- **Claude (build), reviewer line:** it needs a reviewer, a date and a dentist who may be shown in that build. Otherwise "รอทันตแพทย์ตรวจทาน" with the badge, and a release stops there. The report names the dentist id only.
- **Claude (build), home articles:** fewer than three = no section, in previews too, so a preview shows what a release does. Contact then takes the whole width.
- **Claude (build), AI images:** listed in `build/build.mjs` (`AI_ARTICLE_IMAGES`), so they always carry the badge. A real picture needs a new name and three files (-320, -640, -960.webp, 4:3).
- **Claude (design, for Pao's review), article page:** one centred 640px column (longest line 67 characters), title one step smaller than the other page titles, source links open in a new tab, the related service as an outline pill.

## 2026-12-23 — P1-A12: Task 6, reviews, plus promotion card fixes
- **Pao (brief), promotion card:** "โปรเด่น" only with 2 or more promotions; subtitle "ดูเงื่อนไขก่อนนัดหมาย"; one link per card, the button "ดูเงื่อนไข"; a later start date appears after a rebuild on or after that day (no browser logic).
- **Pao (brief), reviews:** `content/reviews.json`, word for word; only the initial, never a name; source required, date optional (MASTER v1.26); a Facebook recommendation has no score, so "แนะนำบน Facebook" and no stars; no average, count or star summary, no review structured data; all six unapproved.
- **Claude (build), validator, stricter than the brief:** the initial is exactly one letter, `rating: null` only for a Facebook recommendation, each home place once, ids only letters, digits, "-" and "_".
- **Claude (build), "อ่านต่อ":** on home texts over 50 characters (Thai marks not counted) or with a line break, the longest that always fits 3 lines from 320px up (measured, layout block 9I). It is decided at build time, so on wide screens it also stands under a text that fits.
- **Claude (build), no published review:** no `/reviews/` page, no home section, no menu item. The release build is in this state today.
- **Claude (design, for Pao's review):** name line "คุณ R." from the initial; date as "มีนาคม 2563"; `/reviews/` in two columns from 768px, read down the first column, then the second; one or two home reviews as a plain row without panel, tilt or tape.

## 2026-12-23 — P1-A11: Task 5, promotions, plus the dentists page on tablets
- **Pao (brief), /dentists/ at 768–1023:** two per row, portrait beside the text, the seventh centred; 4 + 3 from 1024 stays. The licence label and number may stand on two lines, each unbroken. On a tablet at 768 they fit on one line; a desktop window there (15px scrollbar) needs two.
- **Pao (brief), promotions:** data in `content/promotions.json`, page `/promotions/` (Thai only, always built), the home section follows the data (0 / 1 / 2+, MASTER v1.25), an unknown price, date or condition stays null, AI images keep the badge.
- **Claude (build), empty price or date:** in a preview they read "รอข้อมูลจากคลินิก" with a badge. An approved promotion without a price reads "สอบถามราคา" (MASTER §15) and gives a warning; a price object without Thai text is an error.
- **Claude (build), order:** featured first, then file order; the first card is always the featured one, so a single promotion carries the "โปรเด่น" ribbon too.
- **Claude (build), AI images:** their names are listed in `build/build.mjs` (`AI_PROMO_IMAGES`), so they always carry the badge and stop a release. A real image needs a new name and three files (-320, -640, -960.webp, 16:9).
- **Claude (build), expiry:** the build and main.js both use the Bangkok date; the last day counts. Without JavaScript an ended promotion stays until the next build, with its end date visible. A promotion with a later start appears only after a build on or after that day.
- **Claude (checks):** the layout blocks written for the four-card carousel run on a fixture site with four promotions; block 9H checks the site data and 0 / 1 / 4.

## 2026-12-23 — P1-A10: Task 4b, about page, plus 4a fixes
- **Pao (brief), portraits 3:4** (was 4:5; MASTER v1.24) and the label "เลขที่ใบอนุญาต" before the number. Label and number never break inside; at 320 and 768 the line is too narrow for both, so there they stand on two lines.
- **Pao (brief), about page:** Thai only, copy is a draft by Claude used verbatim, one badge, one approval for the whole page. Not on the page: founding year, history, awards, sterilisation claims.
- **Claude (build), `content/about.json`:** all copy of the page with `approved: {th, en}`. Set `th` to `true` once the clinic approves the text; then the page and the links to it are released.
- **Claude (build), menu fallback:** `nav.json` "about" has `fallback: {page: "home", anchor: "why"}`, used while the page is not built.
- **Claude (build), `keep_together`:** three words of the copy ("วันธรรมดา", "แพ้ยา", "ที่นั่งรอ") that the browser split over two lines are no-break units. The text is unchanged.
- **Claude (design, for Pao's review):** steps without cards on the peach band, with the home's dotted path (4 across from 1024px, one column below). The home link is an outline pill like the Maps link, not a fifth "view all" link (MASTER fixes those at four). From 1024px it stands beside the quote: below it, the taller section cropped the reception counter in the photo to 82 % at 1024 (limit 85 %).

## 2026-12-23 — P1-A9: Task 4a, dentists page
- **Pao (brief), private data:** names, licence numbers and portraits live only in `content-private/` (gitignored). `check-private.mjs` (in `check.mjs`) fails when a tracked file holds one; it prints file and line only.
- **Pao, 2026-12-23, exceptions:** the licensee's name was also in 5 more tracked files than the brief listed. They are allowed by exact path, for the licensee's own entry only: the name is already in pushed history.
- **Claude (build), hermetic tests:** `build()` has no default private folder; only `build.mjs` and `check-html.mjs` pass it, so unit tests never read real people's data.
- **Claude (build), no card without a name and a licence number** (MASTER §15.2.2). So without `content-private/` there is no page and no link. A dentist without a photo gets a drawn silhouette.
- **Claude (design, for Pao's review):** portraits in the articles' polaroid frame, ±1°. Phones: one dentist per row, photo left; from 768px 4 + 3, last row centred. Licence number printed as in the data, no label.
- **MASTER over the files, for Pao's review:** portraits show at 4:5 (MASTER §5.2.3); the files are 3:4, so a strip at the bottom is hidden and cuts the coat logo on some photos.
- **Claude, footer:** the link is last in the menu, in the empty 8th cell, so nothing else moves. At large text the menu becomes one column earlier (10.25em, was 8em), because "ทันตแพทย์" cannot wrap.

## 2026-12-23 — P1-A8: Task 3b, full service pages
- **Pao, 2026-12-23, order of work:** Tasks 3b, 4 and 5 are built now with drafted copy; the client is asked for the missing facts afterwards. Claude (tech lead) wrote the service copy; it stays `approved: false` until a dentist has checked every line.
- **Pao, 2026-12-23, dentists' names** and licence numbers never go into a tracked file (confirmed-facts.md "Dentists").
- **Brief, sections:** suits, steps, feel, hygiene (null, left out), aftercare, cost and time, disclaimer. A null or empty text leaves its whole section out. No price fact = the neutral line "สอบถามค่าใช้จ่ายและเวลาได้ทาง LINE หรือโทร".
- **Claude (build), data shape:** lists are `{ "th": [texts], "en": null }`. A field with no Thai text counts as not set, so it never drops the service from a release.
- **Claude (build), price fields (for Pao to confirm before the first price):** `price`, `duration`, `visits` hold one full approved sentence each, `packages` a list of them, printed as written without labels. MASTER §15 wants a price and its condition together, so the sentence must carry the condition.
- **Claude (build), `meaning_verified: false` on flexible-dentures:** the page carries a `[PH]` comment until it is true, so the release gate stops this page even if its copy is approved.
- **Claude (design, for Pao's review):** the LINE button and phone moved from the body into the header band; the place of the Phase 2 visual shows the service's existing circle icon from 768px (hidden on phones and at large text); open rows instead of cards, one tinted panel ("รู้สึกอย่างไร") with the page's one marker swipe.
- **Claude, h1:** a name of several phrases breaks only between phrases (`phrasesHtml`, the existing `.nowrap` unit); it broke as "(ขูด / หินปูน".

## 2026-12-22 — P1-A7: Task 3a, services data, home 7 + "ดูบริการทั้งหมด", /services/ list, minimal service pages
- **Pao, 2026-12-15, home shows 7 of 11 (PROVISIONAL, data-driven):** the home keeps the 7-circle design with the featured services in this order: general-dentistry, pediatric-dentistry, braces, dental-implants, whitening, dentures, root-canal (`featured` 1–7 in `services.json`; change the numbers to change the home), plus "ดูบริการทั้งหมด" → /services/ (all 11).
- **Pao, 2026-12-15, two mockup services leave the home:** "จัดฟันใส" and "ทันตกรรมความงาม" (Phase 0 / mockup names) are no longer on the home: they are not in the client's 11. **Open client question:** does the clinic offer clear aligners / cosmetic dentistry as separate services? (Phase 0 `index.html` keeps them as the frozen reference.)
- **Pao, 2026-12-15, labels:** pediatric-dentistry shows its full name "ทันตกรรมสำหรับเด็ก" (may wrap to 2 lines; this overrides MASTER §15.2.2 "title clamp 1 line" for this item); general-dentistry shows the short label "ทันตกรรมทั่วไป" on the home circle (`short`), its page and the /services/ list use the full name.
- **Pao, 2026-12-15, no descriptions:** `summary: null` for every service, so no description shows anywhere until the client approves text (no invented medical copy).
- **Pao, 2026-12-22, sub-line removed:** the home Services sub-line "ตั้งแต่ตรวจฟันน้ำนม จนถึงจัดฟันและรากฟันเทียม" is removed (check-html now asserts the section has none).
- **Pao, 2026-12-15, /services/ layout:** a wrap grid, never a sideways scroller: 2 per row below 768px, 4 per row from 768px (4 + 4 + 3, last row centred), same circle component, tints cycle 1–7, full names, no lead, no breadcrumb (MASTER has none), H1 "บริการของเรา". Order = `services.json` order.
- **Pao (brief), minimal service page:** H1 = full Thai name; title "<name> | Dente Clinic นครศรีธรรมราช"; a preview-only boxed note "ข้อความรอลูกค้า" with badge; LINE primary prefilled "สนใจนัดหมาย: <name>" (MASTER §14) with the `line_verified` marker; "หรือโทร" phone link; the §8.2 disclaimer last; the page header in its own wrapper (Phase 2 visual). Full sections are Task 3b.
- **Pao (brief) + Claude (build), nav and hero:** the nav item "บริการของเรา" now opens the services page (aria-current="page" on it from the list and every service page); it is left out with a report warning when no services page is built (release today). The hero "ดูบริการของเรา" stays `#services` and is left out with a warning when the home has no services section (no featured service published).
- **Claude, icons (PROVISIONAL, for Pao's review):** 5 icons copied byte-identical from the Phase 0 circles (general, pediatric, braces, implants, whitening); 6 drawn new in the same 24px stroke style: root-canal, crowns, dentures, flexible-dentures, night-guard, gap-bonding (each file starts with a "PROVISIONAL" comment, stripped from the output).
- **Claude, CSS fix found by the new 9D rows:** at text-only 200 % on a 320px phone the /services/ circles (12rem) were wider than their grid cell; `.service-list-grid .service-item__circle { max-inline-size: 100% }` (the home's ≥ 1024 rule does the same with `min(100%, …)`). No change at normal text sizes.
- **Pao (brief), English:** services pages are Thai only until Task 9 (report warning "services English pages: Task 9"); `en.json` has draft keys.

## 2026-12-15 — P1-A6: Task 2b, contact facts from data, phone beside LINE, flags drive the markers
- **Pao, 2026-12-14, CTA hierarchy:** LINE stays the primary (orange) button everywhere (MASTER §6.2). The client's booking order "phone, then LINE, then Facebook" applies to order and visibility only (lists, footer, contact block), not to which button is orange. No MASTER change.
- **Pao, 2026-12-14, address marker:** the address gets **no** marker (it had none in Phase 0). `address_verified` only drives the release report's "To confirm before launch" line.
- **Pao (brief) + Claude (build), flags drive the markers:** `data-ph="line-id"` on the 7 LINE links (header ×2, hero, action bar ×2, footer, contact; the plan said 6) and `data-ph="map-link"` on the Maps pill appear only while `clinic.line_verified` / `clinic.maps_verified` is not `true` (false or missing = not verified). The `[PH]` HTML comments that are only about the LINE link (header, footer) follow the same flag. The contact-row comment and `data-ph="official-line-asset"` stay: they are about the official LINE icon and QR, not the ID. `content.mjs` rejects a flag that is set but not boolean (`maps_verified`, `line_verified`, `address_verified`, `licence.verified`). With every flag false (today) the built markup equals the Task 2a markup apart from the hero phone line.
- **What a person must check to set each flag to true** (also printed by the release report): `line_verified`: open the booking link (oaMessage) on a phone, it opens the clinic's LINE chat with the prefilled text, and clinic staff confirm they see the message; also open the profile link (ti/p). `maps_verified`: open the Maps link on a phone, the pin is the clinic. `address_verified`: the clinic confirms the address in writing. `licence.verified`: compare the number with the licence certificate.
- **Claude (build), LINE URLs from one fact:** `clinic.line_url` is no longer stored; the profile link is built from `clinic.line_id` (`https://line.me/R/ti/p/<encoded id>`, the same URL as before), like the oaMessage link. The "@dente" text in the hero button, the contact row and the contact comment comes from `clinic.line_id`.
- **Pao (brief), hero phone line:** "หรือโทร 091 824 2256" (`ui.hero.call_or` + the phone helper, `tel:+66918242256`, the number one `nowrap` unit) directly under the LINE button inside `.hero__primary`, before the sample cta-note (kept as is). Text link, no fill, the existing link colour; `.hero__call a` gets `min-block-size: var(--target-min)` (44px) in `components.css`. The hero grows 52px at every width; the LINE CTA does not move and stays in the first view at 360×740 and 390×844 (y 496–544); no new orange fill. English label "or call" in en.json (EN home is still the stub).
- **Pao, 2026-12-15, resumed session:** Task 2b was resumed from an interrupted session (plan, baseline and RED committed or saved; code uncommitted). Pao chose "review and finish" with two validations first (baseline re-proved from the committed tree, RED re-seen); see progress.md.
- **Pao, 2026-12-15, layout check 7E mapping fix:** the "7E info" rendered-pixel contrast row failed at 1920 (3.89:1 on a sample badge) after the hero grew 52px. Cause measured: the info section starts at page y 4010.70, the browser scrolls to 4010.32, and the check mapped text boxes into the desktop shot from the section top, so the samples were 0.38px off and caught the badge's dashed border; at the real scroll position all 4 badges read 7.56:1 (as before). Fix (Pao chose it): `eShot` returns the page y of its first pixel row (scroll reached + a whole-pixel clip offset) and the contrast sampler maps from it. Limits (4.5 / 3), sampling and percentile unchanged; all 48 7E contrast rows read exactly as before the change; a mutation (dark badge background) fails the row at all 8 widths.
- **Claude (checks), new rows:** layout check block 9C, 36 rows (phone line 44px target / no overflow / text link at 320, 360, 390, 430 mobile and 768, 1024, 1440, 1920; first view at 360×740 and 390×844; 200 % text at 6 widths; forced colours and print at 360 and 1440). `lc-block.mjs` accepts `9C`.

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
