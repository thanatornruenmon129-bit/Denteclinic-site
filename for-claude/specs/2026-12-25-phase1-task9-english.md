# Phase 1 Task 9: English pages (brief)

The client wants English for the home page, services and contact only.

## A. Answers to the P1-A15 and P1-A16 questions
1. Approval of the 52 answers and the review date: asked the clinic, still open.
2. "ดูคำถามหมวด…" is right.
3. Hero text shift at 740x360 when the fonts arrive (group 01, `hero-cls`): fixed in Task 10 with the other speed work. Until then this one row may fail. Report its value, do not work on it and do not change its limit.
4. Privacy fields, LINE QR, licence, kids photo, promotion data: still open.
5. The site will sit at the root of its own domain.
6. Group 01 badge-edge noise: do not change the limit. One rerun of the group is allowed.

### Checks: less waiting
P1-A16 had its features built in 15 minutes and spent about 5 hours on checks. From now on:
- While working, run only the unit tests, `check.mjs` and the layout groups that the change can touch.
- Run all layout groups once, on the final code. If a group fails, fix it, then rerun that group and the groups that share the changed CSS or template, not all of them.
- If a change can touch every page (shared CSS, header, footer), say so and run everything once more, no further.
- The box diff and the join check run once, at the end.
- List what ran and how long it took in the report.

## B. Texts
`for-claude/specs/2026-12-25-phase1-task9-english.json`, drafted by the tech lead, unapproved. Use verbatim. Put each text where its Thai twin lives (services.json, faq.json, clinic.json, about.json, en.json). Every English side stays unapproved and `en_draft` stays true.
- Thai home texts that are typed into the templates: move them into data so that both languages use the same templates. The Thai pages must not change by a single character or box. Prove it.
- If a text needed on these pages is missing from the file, list it in the report and leave its element out. Do not write your own copy.

## C. Pages
- `/en/`: hero, facts, first visit, services (the same 7), reviews, FAQ, contact.
  - Promotions and articles are left out: their detail pages are Thai only.
  - Reviews: only the review written in English, as one static card. Never translate a review.
  - FAQ: the 8 `home` questions. Their English is already in `content/faq.json`; the copy in the text file must be identical, else stop. No "see all" link, because /faq/ is Thai only. English service pages have no questions section.
- `/en/services/` and the 11 pages under it.
- `/en/contact/`.
- Header and footer list only what exists: English pages first, and Thai-only pages only where the label says "(Thai)". Dentists and privacy may be linked that way. Leave the other Thai-only pages out.
- Dates and times: Gregorian, 12-hour, as in `hours_format`, built from clinic.json.
- LINE prefill in English, with the service name on service pages.

## D. Language
- `lang="en"` on the page, `lang="th"` on any Thai left on it.
- The switcher goes to the same page in the other language when it exists, else to that language's home.
- `hreflang` needs absolute URLs and there is no domain yet: build it from `site_url`, leave it out while that is null, and list it as a release blocker.
- English titles and descriptions for each page. For service pages: "<service>, Dente Clinic Nakhon Si Thammarat" and the subtitle.
- English has longer words and different line lengths: check headings, buttons and the header at every width and at 200 % text. Do not shrink type to make it fit.

## E. Release
- An English page or item is published only when it is approved in English. If English is not approved, the Thai site must still release without `/en/`, without a switcher and without dead links.
- Generate a review sheet for the clinic: `for-claude/review-sheets/th-en-review.html`, Thai and English side by side for every text on the English pages, grouped by page, with an empty "OK / แก้เป็น" column. Printable on A4. It holds no dentist data. Built by a script so it can be made again.
