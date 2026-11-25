# Phase 0 — Task 7: Visual polish

Spec: Pao's Task 7A prompt (2026-11-25) + MASTER §2.2.3, §3.2.3, §5.2.2, §7.4, §13. MASTER and the mockup override every skill.

## Task 7A: Decoration layer (hearts, sparkles, blobs, one wave divider)

**Files:** `index.html` (4 inline SVG accents), `assets/css/semantic.css` (one token), `assets/css/components.css`, `for-claude/scripts/check-html.mjs`, `for-claude/scripts/layout-check.playwright.js`.

**Scope (only):**
- Hero blob: `.hero__media .ph-img::before`, `--color-decor-soft` (→ `--peach-200`). Extends right/down/slightly left of the photo slot, never up toward the accent phrase, never into `.hero__text`, no overflow.
- Hero wave: `.hero::after`, mask-shaped, filled `--color-bg` (Services background), height inside the hero's bottom padding.
- Hero accents: 2 hearts + 1 sparkle (inline SVG, `data-decor="accent"`, `--color-brand-decor`, 16–32px) around the photo slot near "Your Smile, Our Care".
- Why blob: `.why__media .ph-img::before`, same rules; peeks out top-left.
- Why sparkle: one accent above the quote's end, never on the quote text.
- Below 768px: blobs + wave only (accents `display: none`). Forced colours: all decoration hidden.
- No copy, content, layout-size, spacing or tab-order change; no images, JS, animation or new files.

**Steps:**
- [ ] 1. Checks first, watch them FAIL:
  - check-html: every `[data-decor]` is `aria-hidden="true"`, has no `tabindex`, is not an `<img>`; ≤ 3 accents per section; `[data-decor]` only inside the hero and Why sections.
  - layout-check (320/360/390 phone emulation; 768/1024/1440/1920): (a) no decoration box intersects a text box (exemption: the placeholder label inside the photo slot the blob sits behind); (b) no element overflows horizontally (element level, pseudo-element blobs included); (c) ≤ 3 accents visible in any viewport-height window; (d) every accent and blob is at least as far from the primary CTA as the hero sub-copy is; (e) no accent displayed below 768px.
- [ ] 2. Build; `node for-claude/scripts/check.mjs` 3/3 and layout-check PASS; check-contrast unchanged (no new pairs).
- [ ] 3. Sloplint on a copy in the system temp directory (outside the project); report only findings new since Task 6 (15 FAIL / 14 REFLEX / 2 WARN, all waived). Delete the copy.
- [ ] 4. Screenshots `for-claude/screenshots/task7a-{320,360,768,1440,1920}.png`; honest comparison with the mockup hero + Why crops in progress.md.
- [ ] 5. Housekeeping: commit `confirmed-facts.md` alone ("docs: confirm LINE ID @dente"); placeholder inventory question 12 answered (mascot stays open).
- [ ] 6. Commits: "test: task 7a decoration checks", "feat: decoration layer", "docs: task 7a progress and screenshots".

## Task 7B: Images, to be filled after the images exist

_Placeholder. Scope, sources (photographer / licensed / generated), sizes, `srcset`, alt text (MASTER §5.2) and checks are written once the image files exist._
