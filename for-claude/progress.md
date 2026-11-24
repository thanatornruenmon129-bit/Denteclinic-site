# Dente Clinic — Phase 0 progress

## 2026-11-24 — Task 1: Project rules, scaffold, tokens and checks — DONE

### Decisions from Pao before starting (answers to the conflicts I raised)
1. Option A hover keeps the `--orange-500` fill (5.56:1); hover shown with a non-color cue. The plan's `--orange-600` hover is 4.19:1 and fails.
2. The six hex literals in MASTER §7.3's semantic block moved to `primitives.css` with unchanged values: `--white`, `--green-700`, `--amber-800`, `--red-700`, `--blue-700`. Semantic token names are unchanged.
3. The skeleton includes the hero `<section>` + H1 (and eyebrow) from MASTER §7.2 so the one-`<h1>` check passes.
4. `--text-body-lg`, `--text-accent` and `--text-price` use the MASTER §4.2.2 endpoints verbatim; the `clamp()` middle term is derived for a 360→1200px viewport range.
5. Spacing tokens use rem equivalents, with the px value in a comment.
6. Git identity for this repo only: `Pao <pao@local>`.

NOTE: Pao said the plan file was updated with these decisions, but `for-claude/plans/2026-11-24-phase0-homepage-plan.md` is unchanged on disk (last saved 21:51; line 18 still says hover `--orange-600`; Step 5 still says "empty landmarks"). I applied the decisions from chat and recorded them in `CLAUDE.md` §2. I did not edit the plan file.

### 1. Files created
| File | Purpose |
|---|---|
| `CLAUDE.md` | Project rules: read-first list, Global Constraints + Pao's 6 decisions, file rules, skill rules, session-end routine |
| `.gitignore` | Empty (plan: "empty is fine") |
| `index.html` | §7.2 skeleton: `lang="th"`, meta, fonts preconnect + link, main.css, motion.css linked last, module script, skip link, empty header/footer landmarks, hero section with eyebrow + the only H1 |
| `assets/css/main.css` | `@layer reset, tokens, base, layout, components, utilities;` + imports |
| `assets/css/primitives.css` | All raw hex (MASTER §7.3 block 1 verbatim + the 5 Decision-2 primitives). The only file with hex |
| `assets/css/semantic.css` | MASTER §7.3 semantic tokens, fonts, type scale, extra §4.2.2 type and line-height tokens, `--space-1…9`, `--container-max`, radius, shadow, target/header/action-bar sizes, zeroed motion tokens, `:root[data-cta="a"]` Option A override |
| `assets/css/base.css` | Reset, body/headings/links/address defaults, `:focus-visible` ring, `.skip-link`; `.visually-hidden` and `.nowrap` utilities |
| `assets/css/layout.css` | `.container` (1200px max, 16/32/48px side margins) and `.section` padding (48/64/96px) |
| `assets/css/components.css` | Header comment only; filled from Task 2 |
| `assets/css/motion.css` | Empty file (0 bytes), linked last |
| `assets/js/main.js` | Empty ES module (`export {}`) |
| `for-claude/scripts/lib.mjs` | Shared helpers: repo root (with `CHECK_ROOT` override for self-tests), file reading, PASS/FAIL reporter |
| `for-claude/scripts/check-tokens.mjs` | Fails on hex, `rgb()` or `hsl()` outside primitives.css (except the `--shadow-card` line); on a literal `font-family` outside semantic.css; on `transition: all`; on a missing CSS file |
| `for-claude/scripts/check-contrast.mjs` | Resolves tokens to hex from the real CSS and checks the plan's 42 WCAG pairs, including Option A and Option B CTA pairs |
| `for-claude/scripts/check-html.mjs` | Dependency-free HTML parser plus the plan's 8 rules: exactly one h1, `lang="th"`, skip link first, img alt/width/height, accessible names, no heading skips, banned copy / โปรโมชั่น, `data-ph="sample"` ⇒ `.sample-badge` |
| `for-claude/scripts/check.mjs` | Runs the three checks, PASS/FAIL per check, exit 1 on any FAIL |
| `for-claude/progress.md` | This file |

### 2. `node for-claude/scripts/check.mjs`
```
  7 CSS file(s) scanned
check-tokens: PASS
  42 pairs checked; tightest: [B] --color-rating on --color-surface-soft = 3.12 (min 3)
check-contrast: PASS
  21 elements parsed
check-html: PASS
---
RESULT: PASS (3 of 3 checks passed)
```
Step 4 (before CSS/HTML existed) printed `RESULT: FAIL (3 of 3 checks failed)`, as the plan expected.
Self-test: I pointed the checks at a broken copy in `for-claude/scratch/selftest` (since removed). Every injected violation was caught:
- tokens: hex, `rgb()`, a literal font-family and `transition: all` → 3 FAIL lines
- contrast: Option A hover set to `--orange-600` → `4.19 < 4.5`; muted text set to brand orange → 5 FAILs
- html: 12 FAILs covering all 8 rules; a `data-ph="sample"` element that has its badge correctly passed
Browser check (local HTTP server, Playwright): tokens resolve (bg `rgb(252,251,246)`, text `rgb(59,35,20)`, body 18px / line-height 1.7 at 1040px, H1 in Kanit), the skip link is off-screen until focused, no horizontal scroll. The only console error is a missing favicon (404).

### 3. `git log --oneline` (at the Task 1 commit)
```
afb6b2f feat: tokens, base styles, html skeleton, checks
f369118 chore: project rules and references
```
(followed by a small `docs: task 1 progress` commit for this file)

### 4. Decisions I made that the plan did not specify
- **`lib.mjs` helper + `CHECK_ROOT` env override.** This adds a fifth script beyond the plan's four, so the checks share one parser/reporter and can be tested against a broken copy.
- **English equivalents of the §8.1 banned list** (MASTER only says "and English equivalents"): the best, best in, no. 1, number one, only in thailand, permanent cure, completely cured, cured forever, painless/guaranteed painless, 100% painless, cheapest, most advanced, latest innovation, cleanest. The scan covers text and attributes but not HTML comments.
- **Line-height tokens** `--leading-display/h2/h3/body-lg/sm/label/accent/price`, with values verbatim from MASTER §4.2.2. Only `--leading-body` is in §7.3; the extras let base.css avoid literals.
- **Option A selector** is `:root[data-cta="a"]` instead of `[data-cta="a"]`. The higher specificity means it always wins over `:root` regardless of order.
- **Heading check:** the first heading must be an h1, and each later heading may go at most one level deeper.
- **Skeleton head:** the canonical link is left out (domain TBD) and recorded as an HTML comment. The title is `หน้าแรก | Dente Clinic นครศรีธรรมราช` (ย่าน TBD, marked `[PH]` in a comment). The meta description uses only confirmed facts (address, phone).
- **`base.css`** declares its own `reset` / `base` / `utilities` layers (one file per the plan's file list); the other files are imported into layers by `main.css`.
- **`.container`** uses `min(100% - 2×margin, 1200px)`, so content is ≤1200px with §2.2.2 side margins. `.section` padding follows §2.2.1.
- `--container-max`, the radii and `--target-min`/`--header-h`/`--action-bar-h` stay in px, as MASTER and the plan write them (Decision 5 covered spacing only).
- No `.btn-primary` component alias from MASTER §7.3 block 4 yet (it's optional; buttons come in Task 2).

### 5. Conflicts found (plan ↔ MASTER ↔ skills)
- Resolved by Pao: items 1–6 above.
- **Open — plan file not updated** (see NOTE above).
- **Open — `.playwright-mcp/` folder in the project root.** Playwright MCP wrote a console log and a page snapshot there during my browser check, which breaks the "no other folders" rule. Per your "do not delete any file" rule I left it in place; it is untracked. Pao: delete it, or add it to `.gitignore`, and decide whether future screenshots should go through `filename: for-claude/screenshots/...`.
- **Open — ES modules vs. "opens by double-click".** The spec (§5 A) says the page opens by double-click, but the plan specifies an ES-module `main.js`. Chromium-based browsers normally block `<script type="module">` on `file://`. I could not verify this because Playwright refuses `file:` URLs. Task 1's module is empty, so nothing breaks yet, but Task 2's `initCtaPreview`/`initMenu` would not run from a double-click. Options: a classic `<script defer>` (no import/export), or always preview through a local server.
- **Open — class naming.** MASTER §7.2/§7.3 write `.btn-primary`; the plan's Task 2 writes `.btn--primary`. This affects Task 2 only.
- **Skill vs. user rule:** superpowers:executing-plans wants a `.superpowers/sdd/` ledger folder and says to decide conflicts myself. Your session rules (no other folders; stop and ask) override it, so there is no ledger folder and this file is the record.
- **Untracked `.claude/`** (hallmark skill install) was left untracked and not committed; `.gitignore` is empty as the plan allows.

### Next
- Task 2: header, hero, mobile action bar. Resolve the module/double-click question and the `.btn--primary` naming first.

## 2026-11-24 — Task 1 follow-up: gitignore, classic script, CLAUDE.md aligned with plan — DONE
- Pao accepted Task 1 and re-saved the plan with all decisions (I did not edit it). The re-saved plan is included in this commit so the repo matches what is on disk.
- `CLAUDE.md` §2 is now plan lines 16–34 copied verbatim (checked with `diff`: identical). §4 adds: Pao's session rules win over skills; no `.superpowers/`; `progress.md` is the only ledger.
- `.gitignore`: `.playwright-mcp/` and `.claude/`. Neither folder was deleted.
- `assets/js/main.js` is now a classic script in an IIFE; `index.html` loads it with `<script defer src="assets/js/main.js">`. `node --check` parses it as a classic script. No check assumed a module, so no check changed.
- Button classes follow MASTER (`.btn`, `.btn-primary`, `.btn-secondary`, `.btn-pill-link`, `.btn-icon`); they are first used in Task 2.
- Checks: `RESULT: PASS (3 of 3 checks passed)`.

### Open question
- The plan's **Tech Stack** line (line 9) still says "vanilla JS (ES modules, no dependencies)". This contradicts its Architecture line and the JS Global Constraint. I followed the constraint, noted it in CLAUDE.md §2, and left the plan untouched for Pao to fix.

### Next
- Task 2 (header, hero, mobile action bar) — waiting for Pao's go.

## 2026-11-24 — Step 0 + Task 2: Header, hero, mobile action bar — DONE

Step 0: CLAUDE.md §2 checked against plan Global Constraints → identical (19 bullets, no extra lines). Committed Pao's two edits as `7a35645 docs: fix tech stack line, remove stale note`.

### 1. Files created / changed
| File | Change |
|---|---|
| `for-claude/scripts/check-html.mjs` | + Task 2 checks: header จองคิว; H1 lines; exactly one `.btn-primary` in `.hero`; `.action-bar` is a labelled `<nav>` with 3 items; 7 nav links + one `aria-current`; menu button `aria-expanded` + valid `aria-controls`; LINE button `aria-label="แชท LINE @dente"` + `data-ph`; logo 120/240 srcset, never `dente-logo.jpg`; 1–3 chips ≤ 18 chars inside `data-ph="sample"`; no "เชี่ยวชาญ"; main.js loaded with `defer`, not a module, no import/export |
| `for-claude/scripts/check-tokens.mjs` | + zero-motion rules: no `animation`/`@keyframes`/`scroll-behavior: smooth`; transitions only on color/outline properties; `motion.css` must stay empty |
| `assets/img/dente-logo-120.png`, `dente-logo-240.png` | Copied from `for-claude/reference/` (120×124, 240×248) |
| `index.html` | Header (logo badge, menu button, 7-link nav, จองคิว, LINE icon button), hero (eyebrow, 2-line H1, sub-copy, CTAs + expectation line, 3 chips, accent phrase, 4:3 `.ph-img`), action bar; inline one-liner adding the `js` class in `<head>` |
| `assets/css/components.css` | `.icon`, `.icon-line`, `.btn` / `.btn-primary` / `.btn-secondary` / `.btn-pill-link` / `.btn-icon`, `.sample-badge`, `.ph-img`, `.chip`, `.section-head`, header, nav + mobile menu panel, hero, action bar |
| `assets/css/layout.css` | Header row, hero grid (1 col → 1fr 1fr from 768), body `padding-block-end` + `scroll-padding-block-end` = bar height + safe-area below 1024 |
| `assets/css/semantic.css` | + `--color-line-brand: var(--line-green)` |
| `assets/css/base.css` | Focus ring 2px → **3px** (MASTER §6.2.2; my Task 1 value was wrong) |
| `assets/js/main.js` | `initCtaPreview()` + `initMenu()` inside the IIFE, called on DOMContentLoaded |
| `for-claude/screenshots/task2-*.png` | 360, 1440, hero CTA A/B, 390 menu open, 390 skip link, 360 no-JS |

### 2. `node for-claude/scripts/check.mjs`
```
  7 CSS file(s) scanned
check-tokens: PASS
  42 pairs checked; tightest: [B] --color-rating on --color-surface-soft = 3.12 (min 3)
check-contrast: PASS
  112 elements parsed
check-html: PASS
---
RESULT: PASS (3 of 3 checks passed)
```
Before building: check-html FAIL (9). The H1 and script checks already passed from Task 1. Self-test on a mutated copy: all 5 motion rules and all 3 script rules fired.

### Verification results
- **360×640 above the fold** (all fully above the action bar, which starts at y=576): logo 5–55, H1 125–210 (2 lines), sub-copy 226–320, primary CTA 344–392, reassurance line 400–426. No horizontal scroll.
- **Header height:** 72.0px at 1440 and 60.0px at 360. My first build measured 74.6px; fixed by shrinking the logo and drawing the hairline as a shadow.
- **Nav at 1024:** fits, with a 20px gap between nav and actions.
- **Keyboard at 390** (844 and 600 tall): skip link → logo → เมนู → hero CTA → ดูบริการของเรา → โทร → LINE → นัดหมายผ่าน LINE. No focused element is covered by the action bar or the header. The skip link is topmost when focused (elementFromPoint). The page is still short (hero only); Task 6 repeats this with the full page.
- **Menu:** Enter opens it (aria-expanded=true, focus on หน้าแรก, action bar hidden); Escape closes it (aria-expanded=false, focus back on the toggle, bar shown).
- **`?cta=a`** (measured from computed colors):

  | Mode | Fill / text | Text contrast | Hover |
  |---|---|---|---|
  | B (default) | `#B04E1C` / white | **5.31** | `#9A4316` / white **6.59** |
  | A (`?cta=a`) | `#EC844F` / `#3B2314` | **5.56** | same fill **5.56** + underline |
- **No JS:** nav shows inline (7 links visible), menu toggle hidden, header not sticky, CTA = Option B (even with `?cta=a`).
- **Accent phrase** at 360/768/820/900/1000/1024/1280/1440/1920: never overlaps text, CTAs or the photo (≥ 7px gap).
- **Classic script (Node):** 0 import/export, IIFE, one `<script defer src="assets/js/main.js">`, no `type="module"`, `node --check` OK.
- **ui-ux-pro-max** (`search.py "sticky header mobile action bar" --domain ux`): 3 generic results (fixed-nav padding, inputmode, mobile-first). No conflict with MASTER and nothing new: the header is sticky, not fixed, and scroll-padding already covers anchor offsets.

### 4. Decisions the plan did not specify
- **Logo inside the header, no overhang.** MASTER allows the mockup's badge overlap, but a sticky header with an overhanging badge would cover content while scrolling and break the ≤ 72/60px limit. Badge: white, `--radius-md`, `--shadow-card`, on a cream header so it stays visible. Logo shown at 52px wide (desktop) / 40px (mobile); the 1x/2x srcset still applies.
- **`.js` class set by an inline one-liner in `<head>`,** so the closed mobile menu never flashes open before the deferred main.js runs. Without JS: nav shown inline, toggle hidden, header not sticky (a tall sticky header would eat the screen).
- **`--color-line-brand` semantic alias** for `--line-green`, so components keep to semantic tokens only.
- **LINE stand-in icon:** green bubble with white dots inside a 44×44 button with a `--color-border-strong` border (4.58:1). The bare green is 2.26:1 on white, so the border gives the control a ≥ 3:1 boundary until the official (logotype-exempt) asset replaces it.
- **Bar LINE item → `https://line.me/R/ti/p/%40dente`** (profile/chat, MASTER §14.1.1); the bar's primary item, the header LINE button and the hero CTA use the pre-filled `oaMessage` link. This avoids two identical links side by side in the bar.
- **Bar layout:** โทร and LINE stacked (icon over label, ≥ 56px wide) so "นัดหมายผ่าน LINE" fits on one line at 320px. Accessible names: "โทร 091 824 2256" and "แชท LINE @dente" (both contain the visible label).
- **Trust chips:** "ใบอนุญาตเลขที่ XXX" (18), "ทันตแพทย์ X ท่าน" (15), "อบฆ่าเชื้ออุปกรณ์" (17). MASTER's example "ฆ่าเชื้ออุปกรณ์ทุกครั้ง" is 22 characters, over your 18 limit. One shared `ตัวอย่าง` badge for the group (`data-ph="sample"` on the wrapper) instead of three.
- **Sub-copy:** mockup text minus "ที่เชี่ยวชาญ": "ดูแลสุขภาพช่องปากของคุณและครอบครัว ในบรรยากาศที่อบอุ่นและเป็นกันเอง เพื่อให้ทุกการมาพบทันตแพทย์เป็นเรื่องสบายใจ" (2 lines at 1440, 3 at 360). Marked `[PH]` in a comment.
- **Accent phrase** in normal flow above the photo (right-aligned, −4°, `--color-text-accent`), not absolutely positioned, so it cannot overlap at any width.
- **Secondary CTA → `#services`** (the id Task 3's section will use). Nav links → `#` per spec; หน้าแรก → `index.html` (works for file:// and server).
- **Primary hover in Option A:** underline 2px (the non-color cue from the plan).
- **Extra checks** beyond Step 1 (nav count, aria-current, menu wiring, logo files, chips, script loading, motion rules) protect the details you specified for this task.

### 5. Conflicts found (none blocking)
- **MASTER §2.2.2/§6.2.2 "one primary per view"** vs. the mockup and MASTER §14.1.2 B (header button + hero primary + bottom bar all on Home). Desktop shows the header จองคิว and the hero CTA together; mobile shows the hero CTA and the bar's นัดหมายผ่าน LINE together. I followed the plan, the placement map and the mockup. §14.1.2 A says the sticky bar "counts as the persistent one". Pao: confirm, or tell me to make the header จองคิว a secondary style.
- **MASTER §6.2.1 bar labels** [โทร] [LINE] [จองคิว] vs. §14.1.2 D [โทร] [LINE] [นัดหมายผ่าน LINE]. I followed the plan, which uses D.
- **Option A fill vs. hero background = 2.38:1.** Not a WCAG failure (the 5.56:1 label identifies the button), but the Option A button reads softer than B. Worth showing the client next to B.
- **The focus ring snaps to whole device pixels** on 125%-scaled screens (measured as 2.38 CSS px for 3px). That's browser rendering, not a CSS bug.

### Request for Phase 1
- A transparent SVG or PNG logo (the current PNG has a white background, which only works inside the white badge), and confirmation of the "Denté" spelling.
- The official LINE button/icon asset from LINE Official Account Manager, the real LINE ID, and whether the OA accepts `oaMessage` links.

### Next
- Task 3 (services, why Dente, first-visit strip) — waiting for Pao's go.
