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
