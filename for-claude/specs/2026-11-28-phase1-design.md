# Phase 1 design: the real, bilingual, maintainable site

Date: 2026-11-28, revised 2026-11-29 (client answers + Pao's additions, see "Revision 2026-11-29"). Status: APPROVED by Pao (2026-12-11, verbal; Phase 1 design and the 11 tasks). Not changed since except the 2026-11-29 revision.
Read with: MASTER (design rules), confirmed-facts.md (facts win over MASTER on facts), progress.md, CLAUDE.md.

## Intent and why
Dente Clinic needs a real website (Thai + English) built from confirmed facts only, not the Phase 0 mockup with placeholders.
Pao will maintain it himself and may charge a maintenance fee. Routine changes (a new promotion, new opening hours) must be
a data edit + rebuild + preview, then Pao publishes. The clinic approves content in writing (e.g. a LINE message) before it goes live.
Why this matters: dental advertising rules (MASTER §8, §14) mean prices, promotions, reviews and expert claims must be approved
before publication, so "approved" has to be data the build understands, not a habit.

## Goals
- Pages (TH at `/`; EN at `/en/` for the three pages below only): home, /about/ (includes the first-visit content, MASTER §1.2.1 [G]3), /services/,
  /services/[slug]/ (11 services), /dentists/, /promotions/, /reviews/, /articles/ (+ articles), /contact/, /privacy/, 404.
- Home also has a FAQ section ("คำถามที่พบบ่อย") between Reviews and Articles + Contact, and a menu item for it (Pao, 2026-11-29). Data in `faq.json`; a separate /faq/ page is a later option (MASTER §1.2 recommends it), not part of this phase.
- English ONLY for home, services (the list and the 11 service pages) and contact. The client answered on 2026-11-29: "English only for home, services and contact". This narrows Pao's 2026-11-28 decision ("every page"). All other pages are Thai only. The EN home must still handle its promotions, reviews and FAQ sections (translate them, or hide them in EN until approved: decided in Task 2).
- One data folder is the single source of facts. Pages are generated; nobody edits generated HTML.
- A release build that cannot publish placeholder or unapproved content (automated launch gate).
- Booking order: phone first, then LINE (@dente), then Facebook (URL confirmed by the client 2026-11-29: https://www.facebook.com/denteclinic.khon). The footer shows Facebook under LINE. Menu links are real links.

## Non-goals
No booking system, CMS or admin UI, database, server code, analytics or cookies (so no cookie banner), no motion (Phase 2),
no hosting choice yet (still undecided; the output must deploy anywhere that serves static files).

## Anti-goals (a failure even if the site "works")
- A placeholder, unapproved promotion/review/price, or an approved-EN item that is missing its English on an EN page reaches a release build silently.
- `content/`, `for-claude/`, source photos or unapproved data end up in the uploaded folder.
- Pao needs `npm install` or any dependency to build.
- The Phase 0 checks (tokens, contrast, html, layout, CLS, budgets) regress.

## Constraints
- Node 24.16.0 is on Pao's machine; build code is kept to features available in Node 22+. `build.mjs` and tests use only Node built-ins (`node:fs`, `node:path`, `node:test`). Zero dependencies.
- Output is plain static HTML/CSS/one classic deferred JS (IIFE, no modules), as in Phase 0. WCAG 2.2 AA, 44px targets.
- CLAUDE.md currently forbids new top-level folders: it must be amended (Task 1) to allow `content/`, `templates/`, `build.mjs`, `dist/`.
- Dates are stored as ISO (`2026-11-30`), shown in พ.ศ. in Thai and in the Gregorian form in English. Timezone Asia/Bangkok; an end date is inclusive (valid until 23:59:59).
- Name is "Dente Clinic" in text (the logo keeps its é). Spelling "โปรโมชัน". Reviewer names hidden. Clinic operator/licensee name stays in `clinic.json` as data but is NOT shown on the site (the clinic owner asked to drop the "ดำเนินการโดย …" line, relayed by Pao 2026-11-29); the licence number line stays (MASTER §8.1) until the real number is verified.
- MASTER §8: no banned copy, no unapproved claims. §5.2.4 (AVIF first, naming) is handled in Task 10.

## Approaches considered (for the content architecture)
- A. Hand-edit HTML for every change. Simple today; error-prone with 2 languages, ~30 pages and promotions with end dates; no approval gate.
- **B. Data files + templates + a tiny build script (picked by Pao).** Edit data, rebuild, preview. Needs a small build step; keeps TH/EN in sync and enforces approval.
- C. A CMS or database. Overkill, adds hosting cost and a login to maintain.
- D. Static site generator package (Eleventy/Astro). Powerful but dependencies and updates to maintain.

## The design (decided parts)
Folders: `content/` (data), `templates/` (page skeletons + shared header/footer), `build.mjs`, output `dist/` (gitignored until hosting is chosen).
Pao uploads only `dist/` contents: this is why unapproved data in `content/` can never be published by accident.

Data files in `content/`: `clinic.json`, `dentists.json`, `services.json`, `promotions.json`, `reviews.json`, `articles.json`, `faq.json`, `th.json`, `en.json` (UI strings).
Each content item has a stable `id`/`slug`, bilingual fields (`{th, en}`), and `approved: {th: bool, en: bool}`.
Promotions also have `start`, `end`. Placeholders are marked `placeholder: true`.

Build modes:
- `node build.mjs --preview`: builds everything, including unapproved/placeholder items, each with the visible "ตัวอย่าง" badge (for Pao and the client).
- `node build.mjs --release`: builds only approved items per language; FAILS (non-zero exit) if any placeholder remains on a page being published.
- Missing English field: warning; that item is not published on the EN page. English pages exist only for the pages listed in `clinic.json` `en_pages` (`home`, `services`, `contact`); any other page is Thai only and is not generated under `/en/`. The language switcher appears everywhere; on a Thai-only page it links to the EN home.
- A section/nav item with zero approved items disappears in release (e.g. articles with no approved article).
- Expired promotions: left out by the build, and hidden between builds by a tiny classic JS using `end` (inclusive, Asia/Bangkok). Without JS, the build date is the only filter (noted limitation).
- The build prints a plain-language report: what was published, what was skipped and why.

## Tasks (one plan task per Claude Code session, then stop and report)
1. Engine, data schema, seed data from the confirmed facts and both client batches, shared layout (header, footer, language switcher) for TH + EN; amend CLAUDE.md; update confirmed-facts.md. Unit-tested with `node:test`. No visible page change; Phase 0 `index.html` stays as the reference.
2. Home page from data (TH + EN): real phone/LINE/hours/address, phone-first CTAs, Maps button; Phase 0 checks retargeted to `dist/`.
3. Services: /services/ + 11 service pages; decide how the home shows 11 services (currently 7 circles).
   Split (P1-A7, Pao 2026-12-15): **3a** (done 2026-12-22) services data (featured / short / icon), collection pages in the engine, the home's 7 featured circles + "ดูบริการทั้งหมด", the /services/ wrap grid of 11, minimal service pages (h1, pending note, LINE + phone, §8.2 disclaimer); **3b** the full service-page sections (MASTER §1.2.3) from approved client text only, plus per-page checks. English services pages stay in Task 9.
4. About (+ first visit) and Dentists (7 dentists; photos pending; EN spellings from the clinic).
5. Promotions page + card + expiry rules (braces promo ends 2026-11-30; built from approved text, not the poster).
6. Reviews page (names hidden; each review names the procedure; clinic-approved).
7. Articles list and pages (hidden in release while there is no approved article).
8. Contact, Privacy (PDPA), 404.
9. English completion for home, services and contact only: every string on those pages has EN; switcher; hreflang only between pages that exist in both languages; a generated TH|EN review sheet for the clinic to approve.
10. Site-wide technical: titles/meta, sitemap, robots, JSON-LD from confirmed facts only, favicon set, AVIF + naming (MASTER §5.2.4), font-swap shift fix once the fonts are chosen (then restore the CLS cap to 0.00).
11. QA and release gate: all checks on every page, language and width; release-build gate; deploy notes for the chosen host; a maintainer guide ("how to add or end a promotion", "how to change hours") for Pao.

## Left to the builder
Template syntax (must be dependency-free), data field names beyond those above, how the 11 services map to icons/photos, markup of each page within MASTER, exact warnings text.

## Open, needs Pao or the client (does not block Task 1)
Hosting and domain; fonts and CTA colour A/B; PDPA controller wording; approved service texts; price meaning (see below); reviews and dentist photos; article content; FAQ questions and answers (the clinic must supply or approve them; nothing invented).

## Calls I made (Pao should check these)
- Output goes to `dist/` and only `dist/` is uploaded (safety).
- `approved` is per language, so the English can lag behind the Thai.
- Preview vs release build modes, with the release gate failing on placeholders.
- Zero-dependency Node build, `node:test` for tests.
- `/first-visit/` content lives inside /about/ (MASTER allows it).
- 11 tasks, not the 10 I first listed: the engine is split from the home page so it can be tested alone.

## Revision 2026-11-29 (client answers relayed by Pao, and Pao's additions)
Decided by Pao: (1) drop the operator-name line from the footer; (2) the FAQ section is built in Phase 1; (3) the FAQ has a menu item; (4) a Facebook line under LINE in the footer.
Client answers (verbatim meaning, not yet approved copy):
1. "เริ่มต้น 6,000" in the poster = braces upper + lower = 6,000 baht. Still unknown: what it includes (exam, extractions, monthly adjustments) and the total price. Do not publish a price line until the clinic states what 6,000 includes.
2. Before/after and model photos: the client will send photos of the model from the video. Consent for real patients' before/after is NOT answered; keep before/after hidden.
3. After 30 Nov the next promotion is a whitening promo for New Year. No dates, price or terms yet.
4. Dentist portraits: the client asked whether the dentists' existing photos could be AI-retouched instead of new photos, and said she will handle the written consent documents. Pao's decision (2026-11-29, he wrote to the client himself): ask for NEW photos of each dentist in the clinic uniform, taken whenever the clinic has time: 1 normal portrait (required) and 1 posed photo (optional). No AI retouching for now. If the client later insists on AI edits: background/lighting/colour only, face, body and teeth unchanged, each dentist's written consent must cover the edit, originals kept, Pao approves each result.
5. Facebook page: https://www.facebook.com/denteclinic.khon (confirmed). The address still needs re-confirmation (the old note about "khon" is unchanged).
6. English only for the home page, services and contact (see Goals).
Effects: `clinic.json` gets `facebook_url`, `en_pages`, `show_operator: false`; `faq.json` is a new data file (schema: `id`, `question {th,en}`, `answer {th,en}`, `approved {th,en}`, optional `placeholder`); validation covers it.
