# Task 7F - Cards that stand out + attached depth - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (Claude Code runs it itself, no subagents). Steps use `- [ ]`.

**Goal:** One card recipe across steps, reviews, articles (promotions one level higher), attached depth (row panels, service halos), tighter section gaps on wide screens, max 3 decorations below the hero.
**Architecture:** CSS in `components.css` (one new block "Card recipe (Task 7F)" + edits to existing card rules), one new semantic token, MASTER v1.4, layout-check 7F block. HTML only if Task 3 proves it necessary.
**Tech Stack:** static HTML, layered CSS, Node checks (`check.mjs`), Playwright layout-check.
**Spec:** `for-claude/specs/2026-11-28-task7f-cards-depth-design.md` (approved by Pao 2026-11-28 23:46).

## Global Constraints
- Hex only in `primitives.css`; semantic tokens elsewhere. No new primitive colour.
- Shadows: max 2 layers, brown-tinted (rgb 59 35 20), never grey/black.
- Any new fill: chroma <= CTA 59.4; text contrast rendered-pixel checks at 360m/768/900/1024/1100/1280/1440/1920 stay PASS.
- No peach-100 band directly above/below the apricot Why band.
- MASTER v1.3 shape rule: every background shape attached to one element, no straight visible edge, never under text, clear of hero curve and section boundaries, hidden in forced colours and print, pointer-events none.
- No motion (no transition/animation added). No change to hero, logo, header, orange CTA, LINE button, copy, photos, links.
- Keep each file's line endings; stage only real changes (`git diff --ignore-space-at-eol --stat`). Never loosen a limit. Do not push. Do not start Phase 1.
- Known issue: intermittent/consistent "740x360 blob-girl" hero check. Do not dig into it; report it as is.

## Review Focus
1. Layout shift: before/after box dump (all `main > .section`, header, action bar, cards) must diff empty in Tasks 1-4; in Task 5 only section heights change, and only at >= 1024px. Report the measured change.
2. Card borders/shadows must not make text or focus rings less visible: focus ring on card links (articles, promotions) stays >= 3:1 against both card and section.
3. 44px targets and keyboard order unchanged on card links and buttons.
4. Forced colours: cards keep a visible border (system colour), panels/halos/decor hidden.
5. 320px: cards don't overflow; no horizontal scroll.

---

### Task 1: Card recipe tokens + MASTER v1.4
**Files:** `assets/css/semantic.css`, `assets/css/components.css` (new block "Card recipe (Task 7F)" just before "Accent positions (Task 7C)"), `for-claude/scripts/check-tokens.mjs`, `for-claude/scripts/layout-check.playwright.js` (new 7F block), `for-claude/reference/DENTE_CLINIC_MASTER_REFERENCE.md`.
**Produces:** `--shadow-raised` (semantic.css, next to `--shadow-card`); `--color-card-border` (semantic, a peach primitive); layout-check helper `cardStyle(selector)` returning bg, border, shadow, radius, padding.
- [ ] Write failing tests: check-tokens asserts `--shadow-raised` and `--color-card-border` exist and use no hex outside primitives; layout-check 7F asserts at 8 widths that `.step`, `.review-card`, `.article-card` share bg = `--color-surface`, border 1px `--color-card-border`, shadow = `--shadow-card`, same radius and padding; `.promo-card` uses `--shadow-raised`. Run: tokens fail, layout 7F fails.
- [ ] Add the two tokens and the card-recipe block (shared rule for the three card selectors). Promotions get `--shadow-raised` only.
- [ ] Forced colours: cards keep `border: 1px solid CanvasText` (or equivalent system colour).
- [ ] MASTER v1.4: §card section (or §6 components) records the recipe and the promotions top level; changelog row `1.4 | 2026-11-28 | Task 7F (Pao): one card recipe, --shadow-raised, decoration below hero (max 3), section gap 72px >= 1024.` (decoration and gap text land now, used in Task 5).
- [ ] Run check.mjs 3/3; layout 7F recipe checks still FAIL only for selectors Tasks 2-3 finish (log which). Commit `7F-1: card recipe tokens + MASTER v1.4`.

### Task 2: Reviews + First-visit steps
**Files:** `components.css` (`.review-card`, `.step`, `.step__num` if needed), layout-check 7F.
- [ ] Before-dump boxes (throwaway script in /tmp).
- [ ] Apply recipe: reviews white cards (`.review-card` currently surface-warm), steps get border + shadow. Avatar circle and apricot quote mark stay.
- [ ] Tests: recipe checks PASS for `.step`, `.review-card`; per-section text contrast PASS; card-vs-section ΔE76 reported (INFO).
- [ ] After-dump: diff empty. Commit `7F-2: reviews + steps use the card recipe`.

### Task 3: Article cards
**Files:** `components.css` (`.article-card`, `__link`, `__img`, `__title`); `index.html` only if CSS cannot do it.
- [ ] Try CSS only: card surface on `.article-card` (or `__link`), image top corners follow card radius, title padded inside. If markup blocks it, add the smallest wrapper; same text, same link, same alt; log why.
- [ ] Tests: recipe check PASS for `.article-card`; whole card remains one link, target >= 44px; focus ring >= 3:1 on card and section; no horizontal scroll at 320.
- [ ] Box diff: report changes (articles may grow by the card padding; that's expected, report px). Commit `7F-3: article cards`.

### Task 4: Promotions top level + row panels + service halos
**Files:** `components.css` (new block "Attached shapes (Task 7F)" — the only place panels/halos are positioned/sized/coloured), layout-check 7F.
- [ ] Failing tests at 8 widths: reviews row has a panel (pseudo-element behind `.review-list` or its container) whose box contains the card row plus >= 16px each side, radius >= 24px; every halo sits behind one `.service-item__circle` and its centre is within 4px of that circle's centre; halos on alternating items (max half of items); panels/halos z-index -1, pointer-events none, hidden in forced colours/print; ΔE76 6-12 vs section bg; chroma <= CTA; no shape pixel within 4px of text.
- [ ] Implement: panel fill peach-50/peach-100 or apricot-100 lightened, choose by ΔE target and the Why-neighbour rule; halos apricot-300 or peach-200 lightened, size ~115-125% of the circle. Builder decides whether other rows also need a panel; log it.
- [ ] Run all; commit `7F-4: promotions raised, row panel, service halos`.

### Task 5: Section gaps, decoration, screenshots, docs
**Files:** `assets/css/layout.css` (`.section` padding at >= 1024), `components.css` ("Accent positions (Task 7C)" block extended), `index.html` (decor `<img>` only: `alt=""`, `aria-hidden="true"`, existing files), layout-check, `for-claude/progress.md`, `for-claude/phase0-placeholder-inventory.md`, screenshots.
- [ ] Gap: at >= 1024 section padding-block 96px -> 72px (use an existing space token or the nearest; log it). Test: visible gap between consecutive lower sections' content at 1024/1440/1920 is 144px ± 8 (was ~192). Phones and 768-1023 unchanged (box diff empty there).
- [ ] Decoration: max 3 below the hero, existing heart/sparkle files, near section headers (suggested promotions, reviews, articles or contact). Tests: count <= 3 below hero; none within 4px of text, none within 48px of any `.btn-primary` or LINE button, inside viewport, hidden at < 768 unless clearly clear (log), hidden in forced colours.
- [ ] Full run: check.mjs 3/3; layout check all PASS except the known 740x360 blob-girl. Record totals.
- [ ] Screenshots `task7f-{360,768,1440,1920}.png` + `task7f-vs-mockup-1440.png` (ours left, mockup right). One-line verdict: do all card sets stand out from their section?
- [ ] progress.md: section "Task 7F", every builder call with reason, totals, gap change in px. Inventory: client question 18 (white cards with soft shadows, article cards, tighter gaps, small decorations).
- [ ] Commit `7F-5: section gaps, decoration, screenshots + docs`. Do not push.
