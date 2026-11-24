# Dente Clinic website — project rules for Claude Code

## 1. Read first

Before any work, read in this order:
1. `for-claude/reference/DENTE_CLINIC_MASTER_REFERENCE.md` — source of truth for every design rule (cited as MASTER §x).
2. `for-claude/reference/confirmed-facts.md` — real clinic facts (wins over MASTER on facts; MASTER wins on design rules).
3. `for-claude/reference/dente-mockup-v1.png` — the visual target (look at the image).
4. Current spec: `for-claude/specs/2026-11-24-phase0-homepage-design.md`
5. Current plan: `for-claude/plans/2026-11-24-phase0-homepage-plan.md`
6. `for-claude/progress.md` — what is done, what is next, open questions.

If anything in the plan is unclear or conflicts with MASTER, STOP and ask Pao. Do not guess.

## 2. Global Constraints (copied from the plan; amended by Pao's decisions 2026-11-24)

- Priority: MASTER + mockup override every skill's design opinion. If a skill conflicts, follow MASTER and note it in `progress.md`.
- Colors: hex values ONLY in `assets/css/primitives.css`. Components use semantic tokens only (MASTER §3.2.3, §7.3). Copy primitives and semantic tokens verbatim from MASTER §7.3.
  - *Decision 2:* the six hex literals MASTER §7.3 puts in the semantic layer live in `primitives.css` with the same hex values: `--white:#FFFFFF`, `--green-700:#2E6B3F`, `--amber-800:#8A5A00`, `--red-700:#B3261E`, `--blue-700:#1F5A85`. Semantic token names are unchanged (`--color-surface: var(--white)`, etc.). Only exception: the `--shadow-card` line in `semantic.css` (rgb literals verbatim from §7.3).
- CTA: default Option B (`--color-action: var(--orange-750)` + white). `?cta=a` sets `data-cta="a"` on `<html>` → `--color-action: var(--orange-500)`, `--color-on-action: var(--brown-900)`. Without JS the page shows Option B.
  - *Decision 1:* Option A hover keeps the `--orange-500` fill (`--color-action-hover: var(--orange-500)`, 5.56:1) and shows hover with a non-color cue (underline / inset outline). `--orange-600` + brown-900 is 4.19:1 and fails.
- Contrast: text ≥ 4.5:1, large text (≥24px, or ≥18.66px bold) and UI/icons/focus ≥ 3:1. `--color-display-accent` never on `--peach-100`. `--color-brand-decor` never as text.
- Type: Thai body ≥ 17px, nothing readable < 15px, body line-height 1.7, `rem` units, `max-inline-size: 68ch` on text blocks (MASTER §4.2.2). Fonts: `--font-heading` Kanit 500/600, `--font-body` Noto Sans Thai Looped 400/500, `--font-accent` Mali 400; `font-display: swap`.
  - *Decision 4:* tokens MASTER gives only as px endpoints (`--text-body-lg`, `--text-accent`, `--text-price`) use those endpoints verbatim; the `clamp()` middle term is derived for a 360px → 1200px viewport range (comment in `semantic.css`).
  - *Decision 5:* spacing tokens (MASTER §2.2.1) are written in rem equivalents (4px → 0.25rem), px value in a comment.
- Accent script phrases: max one per viewport, ≥ 20px, never overlapping text or faces (MASTER §4.2.1).
- Targets: 44×44px minimum; primary button min-height 48px (MASTER §6.2).
- Motion: none. `--motion-*` tokens = 0ms/linear. `assets/css/motion.css` exists, is linked last, and is empty. Never `transition: all`. No autoplay.
- Spelling: "โปรโมชัน" (never "โปรโมชั่น"). Banned copy from MASTER §8.1 rule 4 must not appear.
- Placeholders: every invented price, review, promotion, article, hour, LINE ID shows a visible badge `ตัวอย่าง` (class `sample-badge`) and carries `data-ph` in markup. Images are placeholder panels (`.ph-img`) with correct aspect ratio and a short label; no images cropped from the mockup.
- Services (Pao's decision): ทันตกรรมทั่วไป, ทันตกรรมเด็ก, จัดฟัน, รากฟันเทียม, จัดฟันใส, ฟอกสีฟัน, ทันตกรรมความงาม — section marked `[PH - confirm list]`.
- Real facts to use: phone `091 824 2256` (`tel:+66918242256`), address `175/165-166 ถ.ราชนิคม ต.ท่าวัง อ.เมือง นครศรีธรรมราช`.
- *Decision 3:* the HTML skeleton contains the hero `<section>` + H1 from MASTER §7.2 so the page always has exactly one `<h1>`.

## 3. File rules

- Website files go ONLY in the project root (`index.html`, `CLAUDE.md`, `.gitignore`) and `assets/` (`assets/css/`, `assets/js/`, `assets/img/`).
- Everything else — notes, plans, specs, scripts, scratch, screenshots, progress — goes in `for-claude/`. Nothing in `for-claude/` ships.
- Do not create any other top-level folder.
- Never delete files outside `for-claude/scratch/`.
- Git identity for this repo only: `Pao <pao@local>` (repo-local config).

## 4. Skill rules

- MASTER and the mockup override every skill's design opinion.
- `ui-ux-pro-max`: lookups and review only.
- `hallmark`: run `sloplint` only. Its design rules are overridden where they conflict with MASTER (e.g. the "DENTE CLINIC" eyebrow and multi-section density are intentional).
- `taste-skill`: disabled. Do not use it.
- `superpowers:verification-before-completion`: a step passes only after its check command ran in this session and printed PASS.
- One plan task per session prompt, then stop and report.

## 5. Session-end routine

1. Run `node for-claude/scripts/check.mjs` and read the output (must be all PASS).
2. Append to `for-claude/progress.md`: done / next / open questions / skill conflicts noted / decisions made.
3. Commit with the message the plan gives for the task.
