# Phase 1, Task 1: Build engine, content data, shared layout: Implementation Plan

## Amendments 2026-12-14 (read before every Task 1 session)

1. Task 1 runs in three sessions: A4a = Task 1A, A4b = Task 1B, A4c = Task 1C. Each ends with its own commits, a progress.md entry and a short report; no push.
2. Test runner: use `node --test "build/tests/*.test.mjs"` and confirm the output shows the expected number of tests (Node 22 may not expand a bare directory argument). A red run must fail for the right reason (missing module or failed assertion), never "0 tests".
3. Facts come from `for-claude/reference/confirmed-facts.md` at HEAD, which wins over this plan. In particular: Google Maps URL is `https://maps.app.goo.gl/BXjr3trpoaer4Pxg9` (the URL in Task 1B below is obsolete), `verified: false`; address `175/165-166 ถ.ราชนิคม ต.ท่าวัง อ.เมือง นครศรีธรรมราช`; hours Mon–Fri 17.00–20.00 น., Sat–Sun and public holidays 09.00–17.00 น.; licence number `80103008462` (`verified: false`, source: staff info via Pao 2026-12-11; shown in the footer); the licensee name `ทพญ.จิราภรณ์ พัฒนธรรมรัตน์` is stored as data under `licensee` and is NOT shown on the site (`show_operator: false`); the operator (ผู้ดำเนินการ) is unknown, store `null`.
4. Dentists (Task 1B): do NOT read `for-claude/staff-photos/`. Seed `dentists.json` with 7 skeleton entries: ids `dentist-1`..`dentist-7`, `name {th:null,en:null}`, `licence_no: null`, `qualification: null`, `photo: null`, `placeholder: true`, `approved {th:false,en:false}`. The licence pattern `^ท\.\d+$` is validated only when `licence_no` is not null. Real names, licence numbers, qualifications and photos enter in Task 4, after Pao decides about consent.
5. (Updated by amendment 15: the nav has 8 items with "หน้าแรก" (`page: "home"`, no anchor) first, then the list below.) Navigation (Task 1B/1C): the nav mirrors the Phase 0 header at HEAD, in this order: โปรโมชัน (`#promotions`), เกี่ยวกับเรา (`#why`), บริการของเรา (`#services`), รีวิวจากผู้ใช้บริการ (`#reviews`), คำถามที่พบบ่อย (`#faq`, NEW, Pao's decision 2026-11-29, placed between reviews and articles), บทความ (`#articles`), ติดต่อเรา (`#contact`). The footer nav order stays as in Phase 0. Schema: `{key, page, anchor}`. In Task 1 every item points to a home anchor (`page: "home"`); later tasks move items to their own pages. The plan's old nav list is obsolete.
6. Layout partials (Task 1C) are copied from the CURRENT `index.html` at HEAD (it contains the P1-A1..A3 work: menu button with container queries, bottom bar with its reserved space, footer rows, skip link). Do not rewrite them from memory. `assets/js/main.js` is copied to `dist/` unchanged.
7. `check.mjs` currently runs 3 checks; Task 1C adds two (unit tests and a smoke build), so the expected result becomes 5/5.
8. CLAUDE.md: A4a adds `build/` and `build.mjs`; A4b adds `content/`; A4c adds `templates/`, `dist/` and the full Phase 1 rules (the plan's Step 4 of Task 1C).
9. `for-claude/scratch/` is not tracked (in `.gitignore`).
10. The spec was approved 2026-12-11 (the plan's header says 2026-11-28: superseded). The plan's tech-stack line "Node 22" means "Node 22+ features; machine runs 24".
11. (Updated by amendment 15: the header has a home item, so "หน้าแรก" is the first of 8 labels.) Task 1B `th.json` nav labels: follow amendment 5 (mirror the Phase 0 header at HEAD, including a home item only if the header has one, plus "คำถามที่พบบ่อย" between reviews and articles). The plan's label list starting with "หน้าแรก" is obsolete as a list (its order is not the header's).
12. The seed test for warnings: the seed has `address.en` null and the 7 skeleton dentists have no names, so warnings must mention `address.en` and the missing dentist names (Thai AND English). Report the dentist warning as ONE summary line (e.g. "dentists: 7 entries have no name yet"), not 14 lines.
13. The header of the plan and Task 1C Step 5 still say to read `_staff-info.txt`: superseded by amendment 4. Task 1C Step 5 must not add dentist names or licence numbers to confirmed-facts.md.
14. Services: use exactly the 11 Thai names, slugs and order written in Task 1B of the plan (do not read private client folders). The services conflict table in confirmed-facts.md is resolved in Task 1C Step 5.

## Amendments 2026-12-14, second batch (A4c)

15. The nav has 8 items with "หน้าแรก" first (Pao's decision 2026-12-14): หน้าแรก, โปรโมชัน, เกี่ยวกับเรา, บริการของเรา, รีวิวจากผู้ใช้บริการ, คำถามที่พบบ่อย, บทความ, ติดต่อเรา. Amendments 5 and 11 are updated accordingly.
16. The Thai clinic name has no space: "คลินิกทันตกรรมเดนเต้" (as in confirmed-facts.md; the "คลินิกทันตกรรม เดนเต้" in Task 1B is obsolete). The Maps field is `maps_verified` (a top-level boolean in `clinic.json`, not `maps_url.verified`); the Maps URL is the one in amendment 3.
17. The footer nav keeps the Phase 0 order and gets the FAQ link ("คำถามที่พบบ่อย", `#faq`) right after reviews (Claude's call, for consistency with the header): หน้าแรก, เกี่ยวกับเรา, บริการของเรา, โปรโมชัน, บทความ, รีวิวจากผู้ใช้บริการ, คำถามที่พบบ่อย, ติดต่อเรา. The order is data (`footer_order` on each nav item in `nav.json`), not template code.
18. The release report ends with a section "To confirm before launch": every fact that appears on a published page while still unverified (licence number, Maps link, address), plus items skipped for lack of English or approval. It informs; it does not fail the build (only the gate markers and validation errors fail it).
19. Hours and phone are rendered with the same `span.nowrap` / `.nobreak` units as Phase 0 (the P1-A1 fix), generated from structured data (`open`/`close`, `phone.display`), so a data edit cannot reintroduce a split "09.00–17.00 น." or phone number.

## Amendment 2026-12-22 (P1-A7)

20. Spec Task 3 is split into **3a** (done, plan `for-claude/plans/2026-12-15-phase1-task3a-services.md`) and **3b** (full service-page sections from approved client text, per-page checks). Amendment 5 is updated: the nav item "บริการของเรา" is `{ "page": "services", "anchor": null }` (the services page), no longer `#services`; it is left out (with a report warning) while no services page is built. `services.json` items gain `featured` (1–7 or null, unique), `icon` (a file in `templates/partials/icons/`) and an optional `short` label; pages can be collections (`collection: "services"` → one page per published item).

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A dependency-free Node build that turns `content/` + `templates/` into a static Thai (`/`) and English (`/en/`) site in `dist/`, with preview and release modes and an automated release gate. No visible page change yet: the page body is a stub; the Phase 0 `index.html` stays untouched as the reference.

**Architecture:** `build.mjs` (CLI) imports small pure modules from `build/`. Data is bilingual JSON; `pickLang` flattens it per language, `filterForMode` decides what is published, a tiny template renderer fills `templates/`. Output is written to a temp folder and moved to `dist/` only when the build succeeds.

**Tech Stack:** Node 22 built-ins only (`node:fs`, `node:path`, `node:test`, `node:url`). ES modules are fine here (these are build tools, not browser code). No npm install, no package.json dependencies.

**Spec:** `for-claude/specs/2026-11-28-phase1-design.md` (approved 2026-11-28). Read it, CLAUDE.md, MASTER §8, confirmed-facts.md, `for-claude/staff-photos/_staff-info.txt`, `for-claude/client-materials/README.txt` first.

## Global Constraints
- Zero dependencies. Node 22. Tests with `node --test`.
- Only `dist/` is ever uploaded. `content/`, `build/`, `templates/`, `for-claude/` never appear in `dist/`.
- Dates stored ISO `YYYY-MM-DD`; shown พ.ศ. in Thai, Gregorian in English; timezone Asia/Bangkok; an end date is inclusive.
- Name text is "Dente Clinic" (logo keeps é); spelling "โปรโมชัน"; reviewer names hidden.
- `approved` is per language: `{ "th": boolean, "en": boolean }`. Missing English: warning, item not published in EN. Never invent facts, never guess English spellings.
- Phase 0 checks (`node for-claude/scripts/check.mjs`) keep passing. The browser JS rule stays: classic IIFE, no modules (not touched here).
- New top-level entries allowed by this task: `content/`, `templates/`, `build/`, `build.mjs`, `dist/` (gitignored).
- One task per session, then stop and report. Small commits, no push. Do not delete files outside `for-claude/scratch/` and `dist/`.

## Review Focus
1. **Bangkok midnight:** a promo ending `2026-11-30` is live at 2026-11-30 23:59 Bangkok and gone at 2026-12-01 00:00 Bangkok (UTC+7 vs UTC boundary) → test in 1A.
2. **Windows editing:** JSON saved with a UTF-8 BOM and CRLF line endings, and a syntax error (trailing comma) → loader strips BOM, and the error names the file, line and column in plain Thai-friendly English → test in 1B.
3. **Thai and special characters in data:** `& < > " '` are escaped in HTML output, and Thai tone marks/combining characters survive unchanged ("ปุ๋ย ญี่ปุ่น") → test in 1A.
4. **Double-click preview:** pages opened from disk (file://), including nested `/en/...`, must load CSS/images/links: only relative URLs, and links end in `index.html` in preview → test in 1A/1C.
5. **A null/missing English field deep inside a nested item** → warning with the full path, build still succeeds, item skipped in EN → test in 1A/1C.

---

### Task 1A: Pure engine modules (`build/`)

**Files:** Create `build/render.mjs`, `build/lang.mjs`, `build/promos.mjs`, `build/urls.mjs`, `build/filter.mjs`; tests in `build/tests/{render,lang,promos,urls,filter}.test.mjs`.

**Interfaces (Produces, used by 1B/1C):**
- `render(template: string, ctx: object, partials?: Record<string, string>): string`. Syntax: `{{path}}` HTML-escaped, `{{{path}}}` raw, `{{> name}}` partial, `{{#each path}}…{{/each}}` (inside, `this`, `@index`), `{{#if path}}…{{else}}…{{/if}}`. A missing path THROWS `Error("Missing value: <path> in <templateName>")` (strict, so typos never ship).
- `pickLang(node: unknown, lang: 'th'|'en', warn: (message: string, path: string) => void, path?: string): unknown`: replaces every bilingual leaf (an object whose keys are only `th` and/or `en`) with the chosen language's string; missing/empty/null → `warn(...)`, result `undefined`; recurses through arrays and objects.
- `todayBangkok(now: Date): string` → `YYYY-MM-DD` in Asia/Bangkok. `isPromoActive(promo: {start?: string|null, end?: string|null}, today: string): boolean` (start null = already started; end null = no expiry; both inclusive).
- `formatDate(iso: string, lang: 'th'|'en'): string` → th `30 พฤศจิกายน 2569`, en `30 November 2026`.
- `relUrl(fromPath: string, toPath: string, mode: 'preview'|'release'): string`: `fromPath`/`toPath` are site paths like `/en/about/` or `/assets/css/main.css`; result is relative; page links end with `index.html` in preview and `/` in release; file links unchanged.
- `filterForMode<T extends {id: string, approved?: {th: boolean, en: boolean}, placeholder?: boolean, start?: string|null, end?: string|null}>(items: T[], opts: {mode: 'preview'|'release', lang: 'th'|'en', today: string}): { published: (T & {_preview?: boolean})[], skipped: {id: string, reason: 'unapproved'|'expired'|'not-started'|'placeholder'}[] }`. Preview: unapproved/placeholder items ARE published with `_preview: true` (the layout shows the "ตัวอย่าง" badge). Release: only items approved for `lang` and not placeholder. Expired/not-started are skipped in both modes.

- [ ] **Step 1: Write the failing tests** (names → assertions)
  - `render escapes`: `render('{{x}}', {x: '<b>&"\''})` equals `&lt;b&gt;&amp;&quot;&#39;`; `render('{{x}}', {x: 'ปุ๋ย ญี่ปุ่น'})` returns the same string byte for byte; `{{{x}}}` is not escaped.
  - `render strict`: missing path throws with the path in the message; `each`/`if`/`else`/partial work.
  - `pickLang`: `{name:{th:'ก',en:'a'}}`→`{name:'a'}` for en; `{en:null}` calls `warn` with path `services[2].name` and yields `undefined`; nested arrays recurse; a plain object like `{th_extra:1}` is not treated as bilingual.
  - `todayBangkok`: `new Date('2026-11-30T16:59:59Z')`→`2026-11-30`; `new Date('2026-11-30T17:00:00Z')`→`2026-12-01`.
  - `isPromoActive`: end `2026-11-30`: today `2026-11-30` true, `2026-12-01` false; start `2026-12-01`: today `2026-11-30` false, `2026-12-01` true; null start/end active.
  - `formatDate`: both examples above, plus `2026-01-05` → `5 มกราคม 2569` and `5 January 2026`.
  - `relUrl`: `('/en/about/','/assets/css/main.css','preview')`→`../../assets/css/main.css`; `('/','/en/','preview')`→`en/index.html`; `('/en/','/','release')`→`../`; `('/','/','preview')`→`index.html`.
  - `filterForMode`: release drops `approved.en=false` for `en` but keeps it for `th` when `approved.th=true`; preview keeps all with `_preview`; expired and not-started skipped in both with the right `reason`.
- [ ] **Step 2: Run** `node --test build/tests/` → Expected: FAIL (modules missing).
- [ ] **Step 3: Implement the five modules** to the signatures above. `Intl` is allowed for the Bangkok date; month names come from a fixed table (no locale-data dependence).
- [ ] **Step 4: Run** `node --test build/tests/` → Expected: all PASS.
- [ ] **Step 5: Commit** `test: phase 1 engine tests` then `feat: build engine modules`.

### Task 1B: Content files, loader and validation

**Files:** Create `content/{clinic,nav,services,dentists,promotions,reviews,articles,th,en}.json`, `build/content.mjs`, `build/tests/content.test.mjs`; Modify `.gitignore` (add `dist/`).

**Interfaces:**
- Consumes: Task 1A modules.
- Produces: `loadContent(dir: string): { content: Content, errors: string[] }` (strips UTF-8 BOM, accepts CRLF; a JSON syntax error becomes `"content/<file>.json: line L, column C: <what>"`); `validateContent(content: Content): { errors: string[], warnings: string[] }`.

Seed data (copy verbatim from the sources; never guess):
- `clinic.json`: name {th:"คลินิกทันตกรรม เดนเต้", en:"Dente Clinic"}; phone `0918242256` (display `091 824 2256`, `tel:+66918242256`); `line_id` `@dente`, `line_url` `https://line.me/R/ti/p/%40dente`; `facebook_url: "https://www.facebook.com/denteclinic.khon"` (client-confirmed 2026-11-29); `en_pages: ["home","services","contact"]` (English exists only for these; client answer 2026-11-29); `show_operator: false` (the owner asked to drop the "ดำเนินการโดย" line; keep the name as data only); address {th: "175/165, 175/166 ถ.ราชนิคม ต.ท่าวัง อ.เมือง นครศรีธรรมราช", en: null}; landmark {th:"อยู่หน้าโรงแรมปุระนคร", en:null}; `maps_url` `https://maps.app.goo.gl/CxAzyJG5AkefXRmT6` with `verified:false`; hours: Mon–Fri 17:00–20:00, Sat–Sun and public holidays 09:00–17:00; `operator` {th:"ทพญ.จิราภรณ์ พัฒนธรรมรัตน์", en:null}; `licence` {number:"80103008462", verified:false}; `site_url: null`; booking order `["phone","line","facebook"]`.
- `services.json`: the 11 services, in the client's order, with Thai names exactly as supplied (จัดฟัน; ทันตกรรมทั่วไป (ขูดหินปูน อุดฟัน ถอนฟัน); ทันตกรรมสำหรับเด็ก; รักษารากฟัน; ครอบฟัน; ฟันปลอม; รากฟันเทียม; ฟันยาง; เฝือกนอนกัดฟัน; อุดปิดช่องว่าง; ฟอกสีฟัน), English slugs (`braces`, `general-dentistry`, `pediatric-dentistry`, `root-canal`, `crowns`, `dentures`, `dental-implants`, `flexible-dentures`, `night-guard`, `gap-bonding`, `whitening`), English names as a DRAFT marked in `en_draft: true`, summary null, `approved: {th:false, en:false}`.
- `dentists.json`: 7 entries from `_staff-info.txt`: Thai name, `licence_no` (e.g. `ท.10553`), qualification verbatim WITHOUT the parenthetical "(เฉพาะทาง…)" gloss for 7.2/7.3 (store it in `needs_confirmation` for the clinic), `photo: null`, `name.en: null`, `approved: {th:false,en:false}`, `licence_verified: false`.
- `promotions.json`: one braces promotion: `id: "braces-2569-11"`, `end: "2026-11-30"`, title {th:"โปรโมชันจัดฟัน", en:null}, body null, `approved:{th:false,en:false}`. Prices from the poster are NOT entered (unapproved, ambiguous).
- `reviews.json`, `articles.json`, `faq.json`: `[]` (`faq.json` item schema: `id`, `question {th,en}`, `answer {th,en}`, `approved {th,en}`, optional `placeholder`; the questions and answers come from the clinic later, never invented).
- `nav.json`: `[{key:"home",page:"home"},{key:"about",page:"about"},{key:"services",page:"services"},{key:"promotions",page:"promotions",section:"promotions"},{key:"articles",page:"articles",section:"articles"},{key:"reviews",page:"reviews",section:"reviews"},{key:"contact",page:"contact"}]`.
- `th.json` / `en.json`: UI strings for header, nav labels (th: หน้าแรก, เกี่ยวกับเรา, บริการของเรา, โปรโมชัน, บทความ, รีวิวจากผู้ใช้บริการ, ติดต่อเรา), skip link, menu button, booking labels, footer text, language switcher labels, plus the MASTER §8.2 disclaimer (th verbatim). `en.json` is a DRAFT: top-level `"_approved": false` (and `th.json` `"_approved": true`). Release builds skip any language whose `_approved` is false.

- [ ] **Step 1: Write the failing tests** — `loader strips BOM` (file written with `﻿` + CRLF loads); `loader reports syntax errors` (trailing comma → message contains the file name, `line` and `column`); `validate`: duplicate `id` → error; `end` before `start` → error; non-ISO date → error; `approved` missing or not `{th,en}` booleans → error; dentist `licence_no` not matching `^ท\.\d+$` → error; the seed content has `errors.length === 0` and warnings that mention `address.en` and dentist English names (and NO `facebook_url` warning, it is set), a `faq.json` validation case (an item missing `question`, `answer` or `approved` → error; `approved` not `{th,en}` booleans → error).
- [ ] **Step 2: Run** → Expected: FAIL.
- [ ] **Step 3: Create the seed files and implement `loadContent` / `validateContent`.** Add `dist/` to `.gitignore`.
- [ ] **Step 4: Run** `node --test build/tests/` → Expected: PASS.
- [ ] **Step 5: Commit** `test: content loader tests` then `feat: seed content and validation`.

### Task 1C: Shared layout, build CLI, release gate, docs

**Files:** Create `build.mjs`, `build/build.mjs` (`build(opts)`), `build/gate.mjs`, `templates/layout.html`, `templates/partials/{head,header,footer,action-bar,lang-switch}.html`, `templates/pages/home.html` (stub), `build/tests/{gate,build}.test.mjs`. Modify `CLAUDE.md`, `for-claude/reference/confirmed-facts.md`, `for-claude/scripts/check.mjs`.

**Interfaces:**
- Consumes: 1A modules, 1B `loadContent`/`validateContent`.
- Produces: `build(opts: {mode: 'preview'|'release', outDir?: string, contentDir?: string, now?: Date}): { exitCode: 0|1, report: string[], written: string[] }`; `releaseGate(files: {path: string, html: string}[]): { ok: boolean, problems: string[] }` (flags `data-ph`, `sample-badge`, `[PH`, `{{`, `ตัวอย่าง` badge markup in any file to be published); pages registry in `build/pages.mjs`: `pages: {id: string, path: string, template: string, section?: string}[]` (Task 1 registers only `home`; nav and the language switcher list only registered pages, and the switcher falls back to the other language's home).
- CLI: `node build.mjs --preview | --release [--out dist]`. Exit 1 on validation errors or a failed gate. Writes to a temp folder first and replaces `dist/` only on success (a failed release leaves the old `dist/` untouched and creates nothing new).
- Report (plain language, printed): what was published per language, what was skipped and why (unapproved / expired / placeholder / missing-English), warnings, and for a failed gate exactly which file and marker.

Layout content: copy the Phase 0 `<head>`, header (logo, menu button, nav, booking button, LINE button), footer, and mobile action bar from `index.html` into partials, replacing hard-coded text with data/UI strings. In this task only: facts that are CONFIRMED (name, phone, address, LINE, hours) come from `clinic.json`; the header "จองคิว" button and footer keep their current targets (the phone-first CTA change is Task 2). Phase 0 placeholders that have no data yet stay as `data-ph` + badge in preview and are therefore blocked in release. `assets/` is copied to `dist/assets/`. Page body is a stub `<h1>` only. English pages live at `dist/en/index.html`. Relative URLs only (`relUrl`).

- [ ] **Step 1: Write the failing tests** — `gate flags markers` (`data-ph`, `sample-badge`, `[PH`, unreplaced `{{`) each returns `ok:false` with the file and marker; `build preview` of the seed writes `dist/index.html` (`lang="th"`) and `dist/en/index.html` (`lang="en"`), contains the phone `091 824 2256`, has NO root-absolute `href="/` or `src="/`, the EN page links back to `../index.html`; `build excludes private folders`: the output tree has no `content`, `for-claude`, `build`, `templates` entries and no `.json` files; `build release (seed)`: TH published, EN skipped with the reason "English not approved" in the report, exit code reflects the gate result for the TH stub; `build release (fixture with a data-ph in a template)` → exit 1 and `dist/` unchanged; `missing English` produces warnings but exit 0; `en_pages`: with the seed, the build writes `dist/en/index.html` for `home` and no `dist/en/` page for any slug outside `en_pages` (use a fixture page named `about`); the language switcher on a Thai-only page links to `en/index.html`.
- [ ] **Step 2: Run** `node --test build/tests/` → Expected: FAIL.
- [ ] **Step 3: Implement** `build.mjs`, `build/build.mjs`, `build/gate.mjs`, `build/pages.mjs`, the templates and the CLI to the interfaces above.
- [ ] **Step 4: Amend CLAUDE.md** (small, labelled "Phase 1 rules"): allow the new top-level entries; `build.mjs` may recreate `dist/` (and only `dist/`); in Phase 1 placeholders exist only in preview builds and release must fail on them; services list = the client's 11 (replaces the Phase 0 7-item list for new work); pointers to the Phase 1 design and plan. Do not weaken any existing rule.
- [ ] **Step 5: Update `confirmed-facts.md`** from the two client batches (source "client via Pao, 2026-11-28"): name spelling, 11 services in order (resolves the conflict table), hours, address and landmark, phone, LINE @dente, booking priority, bilingual, พ.ศ., reviewer names hidden, operating licence number (unverified), dentists (unverified, from `_staff-info.txt`), Maps link (unverified). Add the client answers of 2026-11-29 (see the Phase 1 design, section "Revision 2026-11-29"): Facebook URL confirmed; English only for home, services and contact; "เริ่มต้น 6,000" = braces upper + lower (inclusions still unknown); next promotion = New Year whitening (no details yet); model photos coming, before/after consent unanswered. Still unknown: total prices and what 6,000 includes, promotion terms, approved reviews/texts, FAQ content.
- [ ] **Step 6: Extend `for-claude/scripts/check.mjs`** with two checks: `node --test build/tests/` and a smoke run `node build.mjs --preview --out for-claude/scratch/dist-smoke` (cleaned afterwards). All checks PASS together with the Phase 0 ones.
- [ ] **Step 7: Run** `node for-claude/scripts/check.mjs`, then `node build.mjs --preview` and open `dist/index.html` and `dist/en/index.html` from disk (file://): header, nav (home only), footer, action bar render with the Phase 0 styling at 360 and 1440. Screenshot to `for-claude/screenshots/p1t1-{th,en}-{360,1440}.png`.
- [ ] **Step 8: Append to `for-claude/progress.md`** (done / next / open questions / decisions), then commit `test: build gate and smoke tests`, `feat: shared layout and build cli`, `docs: phase 1 task 1 rules, facts and progress`.

**Final report to Pao:** commit list; the two build reports (preview and release, pasted); the warnings list (what data is still missing); what changed in CLAUDE.md; test counts; screenshots; any rule conflict or decision the plan did not cover.
