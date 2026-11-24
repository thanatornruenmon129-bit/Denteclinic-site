# Dente Clinic — Phase 0 Homepage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Do ONE task per session prompt, then stop and report. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A responsive, accessible, zero-motion homepage in static HTML/CSS that reproduces client mockup v1 under every rule of the MASTER reference, with all placeholders visibly marked.

**Architecture:** One `index.html`, CSS split by token tier and responsibility (`@layer reset, tokens, base, layout, components, utilities`), one small vanilla JS file (classic `<script defer>`, NOT an ES module, so the page works when opened by double-click) for the mobile menu, carousel arrows and the CTA preview switch. Checks are Node scripts in `for-claude/scripts/` plus Playwright MCP screenshots. Nothing in `for-claude/` ships.

**Tech Stack:** HTML, CSS (custom properties, grid, flex, clamp, scroll-snap), vanilla JS (classic script in an IIFE, no modules, no dependencies), Google Fonts (Kanit, Noto Sans Thai Looped, Mali), Node 18+ for check scripts (built-ins only), Playwright MCP for screenshots, git.

**Spec:** `for-claude/specs/2026-11-24-phase0-homepage-design.md`
**Source of truth:** `for-claude/reference/DENTE_CLINIC_MASTER_REFERENCE.md` (cited as MASTER §x), `for-claude/reference/dente-mockup-v1.png`, `for-claude/reference/confirmed-facts.md`

## Global Constraints

- Priority: MASTER + mockup override every skill's design opinion. If a skill conflicts, follow MASTER and note it in `progress.md`.
- Colors: hex values ONLY in `assets/css/primitives.css` (MASTER §7.3's semantic-layer hex values move there as `--white`, `--green-700`, `--amber-800`, `--red-700`, `--blue-700`; semantic token names unchanged). Components use semantic tokens only (MASTER §3.2.3, §7.3). Copy primitives and semantic tokens verbatim from MASTER §7.3.
- CTA: default Option B (`--color-action: var(--orange-750)` + white). `?cta=a` sets `data-cta="a"` on `<html>` → `--color-action: var(--orange-500)`, `--color-on-action: var(--brown-900)`, hover keeps `--orange-500` fill and adds a non-color cue (underline or inset outline) — `--orange-600` hover fails at 4.19:1 (decision 2026-11-24). Without JS the page shows Option B.
- Contrast: text ≥ 4.5:1, large text (≥24px, or ≥18.66px bold) and UI/icons/focus ≥ 3:1. `--color-display-accent` never on `--peach-100`. `--color-brand-decor` never as text.
- Units: spacing and type in `rem` (px value in a comment). Fluid sizes missing from MASTER §7.3 (`--text-body-lg`, `--text-accent`, `--text-price`) use clamp() over a 360→1200px viewport, endpoints exactly as MASTER §4.2.2.
- Type: Thai body ≥ 17px, nothing readable < 15px, body line-height 1.7, `rem` units, `max-inline-size: 68ch` on text blocks (MASTER §4.2.2). Fonts: `--font-heading` Kanit 500/600, `--font-body` Noto Sans Thai Looped 400/500, `--font-accent` Mali 400; `font-display: swap`.
- Accent script phrases: max one per viewport, ≥ 20px, never overlapping text or faces (MASTER §4.2.1).
- Targets: 44×44px minimum; primary button min-height 48px (MASTER §6.2).
- Motion: none. `--motion-*` tokens = 0ms/linear. `assets/css/motion.css` exists, is linked last, and is empty. Never `transition: all`. No autoplay.
- Spelling: "โปรโมชัน" (never "โปรโมชั่น"). Banned copy from MASTER §8.1 rule 4 must not appear.
- Placeholders: every invented price, review, promotion, article, hour, LINE ID shows a visible badge `ตัวอย่าง` (class `sample-badge`) and carries `data-ph` in markup. Images are placeholder panels (`.ph-img`) with correct aspect ratio and a short label; no images cropped from the mockup.
- Services (Pao's decision): ทันตกรรมทั่วไป, ทันตกรรมเด็ก, จัดฟัน, รากฟันเทียม, จัดฟันใส, ฟอกสีฟัน, ทันตกรรมความงาม — section marked `[PH - confirm list]`.
- Real facts to use: phone `091 824 2256` (`tel:+66918242256`), address `175/165-166 ถ.ราชนิคม ต.ท่าวัง อ.เมือง นครศรีธรรมราช`.
- JS: classic script in an IIFE, loaded with `<script defer src="assets/js/main.js">`; no `type="module"`, no import/export (Chrome blocks modules on file://). Preview with a local server for Playwright (it refuses file URLs).
- Class names follow MASTER: `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-pill-link`, `.btn-icon` (single hyphen, not BEM `--`).
- Files: website files only at root and `assets/`. All notes, plans, scratch, screenshots, scripts go in `for-claude/`. Never create files elsewhere. Never delete files outside `for-claude/scratch/`.
- Skills: `ui-ux-pro-max` for lookups and review; `hallmark` only for `sloplint` (its design rules are overridden where they conflict with MASTER — e.g. the "DENTE CLINIC" eyebrow and multi-section density are intentional). `taste-skill` is disabled; do not use it.
- `.gitignore` contains `.playwright-mcp/` and `.claude/` (tool logs and third-party skills are not part of the website).
- Session end: append to `for-claude/progress.md` (done / next / open questions / skill conflicts noted), then commit.

## Review Focus

1. Long Thai strings at 320px (H1, service names, address, LINE ID) → no horizontal scroll, no clipped tone marks.
2. Keyboard focus under the sticky header or mobile action bar → focused element never fully hidden (scroll-padding).
3. JavaScript disabled → menu still reachable, carousels become plain horizontal scroll lists, CTA shows Option B.
4. 200% browser zoom at 1280px → layout reflows, no overlapping text.
5. Accent script text / decorations at mid widths (768–1024) → never overlap headline, CTA or the photo subject.

---

## File Structure

```
dente web/
├── CLAUDE.md                       (Task 1 — project rules, auto-read by Claude Code)
├── index.html                      (Tasks 1–5)
├── assets/
│   ├── css/
│   │   ├── main.css                (@layer order + @imports)
│   │   ├── primitives.css          (raw hex — only file with hex)
│   │   ├── semantic.css            (semantic tokens, fonts, type scale, spacing, radius)
│   │   ├── base.css                (reset, body, headings, links, focus, skip link, utilities)
│   │   ├── layout.css              (container, section padding, grid helpers)
│   │   ├── components.css          (buttons, chips, cards, carousel, placeholders, badges)
│   │   └── motion.css              (empty, linked last)
│   ├── js/main.js                  (menu, carousel arrows, ?cta=a)
│   └── img/                        (SVG icons only in Phase 0)
└── for-claude/
    ├── reference/  specs/  plans/  scratch/  screenshots/
    ├── scripts/
    │   ├── check.mjs               (runs all checks, exit 1 on any FAIL)
    │   ├── check-tokens.mjs
    │   ├── check-contrast.mjs
    │   └── check-html.mjs
    └── progress.md
```

---

### Task 1: Project rules, scaffold, tokens and checks

**Files:**
- Create: `CLAUDE.md`, `index.html` (skeleton only), all files in `assets/css/`, `assets/js/main.js` (empty module), `for-claude/scripts/*.mjs`, `for-claude/progress.md`, `.gitignore` (empty is fine)

**Interfaces:**
- Produces: every token name in MASTER §7.3 plus `--space-1`…`--space-9` (MASTER §2.2.1), `--text-body-lg`, `--text-label`, `--text-accent`, `--text-price` (values from MASTER §4.2.2), `--container-max: 1200px`. Utility classes `.container`, `.visually-hidden`, `.nowrap`, `.skip-link`. Check command `node for-claude/scripts/check.mjs`.

- [ ] **Step 1: Write `CLAUDE.md`** with exactly these sections: (1) Read first: the three files in `for-claude/reference/` and the current spec + plan; (2) Global Constraints copied from this plan; (3) File rules; (4) Skill rules; (5) Session-end routine (update `progress.md`, run checks, commit).
- [ ] **Step 2: `git init`, commit `CLAUDE.md` + `for-claude/`** — `git commit -m "chore: project rules and references"`
- [ ] **Step 3: Write the checks first**
  - `check-tokens.mjs`: FAIL if a hex color (`#[0-9a-fA-F]{3,8}\b`), `rgb(`/`hsl(` literal appears in any `assets/css/*.css` except `primitives.css` and the `--shadow-card` line in `semantic.css`; FAIL if `font-family:` with a literal family appears outside `semantic.css`; FAIL on `transition: all`.
  - `check-contrast.mjs`: resolves semantic → primitive hex from the CSS files; computes WCAG ratio for this pair list and FAILs below threshold: `--color-text`, `--color-text-strong-2`, `--color-text-muted`, `--color-text-accent` on each of bg/surface/surface-warm/surface-tint/surface-soft at 4.5; `--color-on-action` on `--color-action` and on `--color-action-hover` at 4.5 (for both Option A and B values); `--color-display-accent` on bg/surface/surface-tint at 3.0; `--color-border-strong`, `--color-focus`, `--color-rating` on all five surfaces at 3.0.
  - `check-html.mjs`: on `index.html` FAIL if: not exactly one `<h1>`; `<html lang="th">` missing; first focusable element is not `.skip-link`; any `<img>` lacks `alt` or `width`/`height`; any `<button>`/`<a>` with no text and no `aria-label`; heading levels skip; the string `โปรโมชั่น` or any MASTER §8.1 banned phrase appears; an element with `data-ph` lacks a descendant `.sample-badge` (only for elements with `data-ph="sample"`).
  - `check.mjs`: runs the three, prints PASS/FAIL per check, exit 1 on any FAIL.
- [ ] **Step 4: Run `node for-claude/scripts/check.mjs`** — Expected: FAIL (CSS and HTML not created yet).
- [ ] **Step 5: Create the CSS token files, base, layout, empty motion.css, and the HTML skeleton** from MASTER §7.2 (head, skip link, header/main/footer landmarks, the hero `<section>` with its `<h1>` as in MASTER §7.2, fonts link with `preconnect`). Add the `[data-cta="a"]` override block in `semantic.css`.
- [ ] **Step 6: Run checks** — Expected: all PASS.
- [ ] **Step 7: Commit** — `git commit -m "feat: tokens, base styles, html skeleton, checks"`

---

### Task 2: Header, hero, mobile action bar

**Files:** Modify `index.html`, `assets/css/components.css`, `assets/css/layout.css`, `assets/js/main.js`

**Interfaces:**
- Consumes: tokens and utilities from Task 1.
- Produces: `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-pill-link`, `.btn-icon`; `.chip`; `.ph-img` (props: `--ph-ratio`, label text inside); `.sample-badge`; `.section-head` (title + subtitle + "ดู…ทั้งหมด" link); JS functions `initCtaPreview()` and `initMenu()` defined inside the IIFE in `main.js` and called on DOMContentLoaded (no exports).

- [ ] **Step 1: Add checks** to `check-html.mjs`: header contains a link/button with text `จองคิว`; hero H1 contains `รอยยิ้มที่ดี` and `เริ่มต้นจากความใส่ใจ`; exactly one `.btn-primary` inside `.hero`; `.action-bar` exists with 3 items. Run — Expected: FAIL.
- [ ] **Step 2: Build header** per MASTER §6.2.1: logo: copy the pre-resized `for-claude/reference/dente-logo-120.png` and `dente-logo-240.png` (white background, 120×124 / 240×248) to `assets/img/`, use `srcset` 1x/2x (never the 1932px original) and show it inside a white rounded badge as in the mockup, `alt="Dente Clinic"`, explicit width/height; request a transparent SVG/PNG for Phase 1 in progress.md, nav 7 items (หน้าแรก, เกี่ยวกับเรา, บริการของเรา, โปรโมชัน, บทความ, รีวิวจากผู้ใช้บริการ, ติดต่อเรา; current page `aria-current="page"`), `จองคิว` primary button, LINE icon button `aria-label="แชท LINE @dente"` with official green (`--line-green`) logo, `data-ph`. Below 1024px: menu button (`aria-expanded`, `aria-controls`, Escape closes, focus returns).
- [ ] **Step 3: Build hero** per MASTER §1.2.2 row 2 and §2.2.4: eyebrow `DENTE CLINIC` (`lang="en"`), H1 two lines (second line in `--color-display-accent`), sub-copy (≤3 lines desktop, no "ผู้เชี่ยวชาญ" claim), primary CTA `จองคิวผ่าน LINE @dente` + expectation line `แอดมินตอบกลับในเวลาทำการ` with `sample-badge`, secondary `ดูบริการของเรา`, 3 trust chips with verifiable-style placeholder text marked `data-ph="sample"`, `.ph-img` 4:3 on the right, one accent phrase `Your Smile, Our Care` (`aria-hidden="true"`).
- [ ] **Step 4: Build mobile action bar** per MASTER §14.1.2 D: [โทร] [LINE] [นัดหมายผ่าน LINE], hidden ≥1024px, body `padding-bottom` and `scroll-padding-bottom` = bar height + safe-area; `scroll-padding-top` = header height.
- [ ] **Step 5: Implement `initCtaPreview()`** (reads `?cta=a`, sets `document.documentElement.dataset.cta`) and `initMenu()`.
- [ ] **Step 6: Run checks** — Expected: PASS. Then Playwright MCP: screenshot 360×640 and 1440×900 to `for-claude/screenshots/task2-*.png`; at 360×640 confirm logo, H1, one reassurance line and the primary CTA are visible without scrolling (MASTER §1.2.5). Tab through the header at 390px and confirm no focused element is hidden by the action bar.
- [ ] **Step 7: Commit** — `git commit -m "feat: header, hero, mobile action bar"`

---

### Task 3: Services, Why Dente, First-visit strip

**Files:** Modify `index.html`, `assets/css/components.css`

**Interfaces:**
- Consumes: `.section-head`, `.ph-img`, `.btn-pill-link` from Task 2.
- Produces: `.service-list`/`.service-item`, `.feature-tile`, `.steps`.

- [ ] **Step 1: Add checks**: `.service-list` is a `<ul>` with exactly 7 `.service-item` links; `.feature-tile` count = 6 and none is an `<a>`/`<button>`; a `.steps` list with 3 items exists. Run — Expected: FAIL.
- [ ] **Step 2: Services** per MASTER §6.2.4 and §2.2.4 (7 in a row ≥1024, 4 per row below), section title `บริการทันตกรรมของเรา`, link `ดูบริการทั้งหมด`, section `data-ph="list"` comment `[PH - confirm list]`. Circle `.ph-img` 1:1, image `alt=""`.
- [ ] **Step 3: Why Dente** per MASTER §6.2.5: clinic `.ph-img` 4:3 + 6 tiles (icon + ≤2 lines, no superlatives), one quote with accent font only if no other accent phrase is in the same viewport, mascot slot.
- [ ] **Step 4: First-visit strip** `มาครั้งแรก ทำอะไรบ้าง` — 3 numbered steps (นัดหมาย → ตรวจและอธิบายแผน → แจ้งค่าใช้จ่ายก่อนเริ่ม), copy per MASTER §4.4.4, marked `data-ph="sample"`.
- [ ] **Step 5: Run checks + screenshots** at 360, 768, 1440 to `for-claude/screenshots/task3-*.png`. Expected: PASS; service circles ≥ 96px at 360.
- [ ] **Step 6: Commit** — `git commit -m "feat: services, why dente, first-visit"`

---

### Task 4: Promotions and Reviews carousels

**Files:** Modify `index.html`, `assets/css/components.css`, `assets/js/main.js`

**Interfaces:**
- Consumes: `.section-head`, `.ph-img`, `.sample-badge`.
- Produces: `.carousel` (`[data-carousel]`, `.carousel__track`, `.carousel__prev`, `.carousel__next`), `.promo-card`, `.review-card`, `.stars`; JS `initCarousels()` (inside the same IIFE).

- [ ] **Step 1: Add checks**: each `[data-carousel]` has `aria-roledescription="carousel"` and `aria-label`; arrow buttons have `aria-label` `เลื่อนไปก่อนหน้า` / `เลื่อนไปถัดไป`; 4 `.promo-card` and 3 `.review-card`, all `<article>`; each `.stars` has `role="img"` and an `aria-label` matching `คะแนน \d จาก 5`; every promo and review card has `data-ph="sample"`. Run — Expected: FAIL.
- [ ] **Step 2: Carousel base** per MASTER §6.2.8: native horizontal scroll + `scroll-snap-type: x mandatory`, mobile peek ~15%, no autoplay, no dots. `initCarousels()` scrolls by one card width and sets `aria-disabled` at the ends; arrows hidden when JS is off.
- [ ] **Step 3: Promo cards** per MASTER §6.2.6 and §14.3.2 C: identical structure, price in `--text-price` + condition line always adjacent, validity `ถึง {date}` placeholder, `ดูเงื่อนไข` link, badge with gift icon + text, button accessible name includes the promo title. Use mockup titles: รากฟันเทียม (39,999 บาท), โปรแกรมฟันเด็ก, จัดฟัน (X,XXX บาท), ฟอกสีฟัน.
- [ ] **Step 4: Review cards** per MASTER §6.2.7 and §14.2.2 D: stars + text score, quote clamped to 3 lines, initials avatar on `--peach-100`, display name, source + month/year, section note `รีวิวเป็นประสบการณ์เฉพาะบุคคล`. Vary quote lengths.
- [ ] **Step 5: Run checks + screenshots** at 360 and 1440; test with JS disabled (Playwright: `javaScriptEnabled: false` or load with scripts blocked) — cards still scrollable, arrows absent.
- [ ] **Step 6: Commit** — `git commit -m "feat: promotions and reviews carousels"`

---

### Task 5: Articles, Contact, Footer

**Files:** Modify `index.html`, `assets/css/components.css`, `assets/css/layout.css`

**Interfaces:**
- Consumes: `.section-head`, `.ph-img`, `.sample-badge`.
- Produces: `.article-card`, `.contact-block`, `.site-footer`.

- [ ] **Step 1: Add checks**: 3 `.article-card` each a single link; `.contact-block` contains `<address>`, a `tel:+66918242256` link showing `091 824 2256` as text, and hours as text; footer contains the full disclaimer from MASTER §8.2 (TH) and a privacy link. Run — Expected: FAIL.
- [ ] **Step 2: Articles + Contact** per MASTER §6.2.9, §6.2.10, §2.2.4 (contact block comes FIRST in the DOM so mobile shows contact before articles; at ≥1024 a 6/12 + 6/12 grid places articles left and contact right as in the mockup — accepted minor tab-order difference, note it in progress.md). Map = static `.ph-img` + `ดูเส้นทางใน Google Maps` link (`data-ph`). Hours `data-ph="sample"`. LINE ID text + QR slot for desktop.
- [ ] **Step 3: Footer** per MASTER §1.2.2 row 8: legal name, license no. `[PH]`, address, phone, LINE, nav repeat, privacy link, disclaimer.
- [ ] **Step 4: Run checks + screenshots** at 320, 360, 1440, 1920.
- [ ] **Step 5: Commit** — `git commit -m "feat: articles, contact, footer"`

---

### Task 6: QA pass against the mockup and MASTER gates

**Files:** Modify only what the QA finds. Also add a favicon (from `dente-logo-120.png`, linked in `<head>`) — MASTER §10.4 requires one. Create `for-claude/screenshots/qa-*.png`, update `for-claude/progress.md`.

- [ ] **Step 1: Full-page screenshots** at 320, 360, 390, 768, 1024, 1440, 1920 and landscape 740×360. Compare 1440 side by side with `dente-mockup-v1.png`; list every intentional difference (MASTER §13 fixes) and every unintentional one.
- [ ] **Step 2: Review Focus checks** (top of this plan), each with result in `progress.md`: 320px `document.documentElement.scrollWidth <= innerWidth`; keyboard tab-through at 390 with the action bar; JS disabled; 200% zoom at 1280; accent/decoration overlap at 768 and 1024. Also the Thai tone-mark test string `ฟั่น ญี่ปุ่น ปุ๋ย` in H1/H2/body sizes.
- [ ] **Step 3: `?cta=a`** — screenshot hero with and without; run contrast check for both options.
- [ ] **Step 4: Run `node .claude/skills/hallmark/scripts/sloplint.mjs index.html --render`** — fix FAIL items unless they conflict with MASTER; write each waiver with the MASTER section that overrides it into `progress.md`.
- [ ] **Step 5: `ui-ux-pro-max` review** — run `search.py "healthcare clinic landing" --domain landing` and `search.py "focus not obscured" --domain ux` (no `--stack`: plain HTML/CSS is not in its stack list). Apply findings that do not conflict with MASTER.
- [ ] **Step 6: Answer MASTER §10.0 Mockup Gate** item by item in `progress.md` (mark the ones that need the client).
- [ ] **Step 7: Run checks** — all PASS. **Commit** — `git commit -m "chore: phase 0 QA pass"`
