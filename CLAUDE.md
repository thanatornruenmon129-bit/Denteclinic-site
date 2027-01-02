# Dente Clinic website — project rules for Claude Code

## 1. Read first

Before any work, read in this order:
1. `for-claude/reference/DENTE_CLINIC_MASTER_REFERENCE.md` — source of truth for every design rule (cited as MASTER §x).
2. `for-claude/reference/confirmed-facts.md` — real clinic facts (wins over MASTER on facts; MASTER wins on design rules).
3. `for-claude/reference/dente-mockup-v1.png` — the visual target (look at the image).
4. Current spec: `for-claude/specs/2026-11-24-phase0-homepage-design.md`
5. Current plan: `for-claude/plans/2026-11-24-phase0-homepage-plan.md`
6. `for-claude/progress.md` — what is done, what is next, open questions.
7. **Phase 2 (now):** `for-claude/specs/2026-12-28-phase2-rules.md`. It wins over this file, MASTER and older briefs. Short form: "Phase 2 rules" in §3.

If anything in the plan is unclear or conflicts with MASTER, STOP and ask Pao. Do not guess.

## 2. Global Constraints (copied verbatim from the plan — the plan wins if they ever differ)

- Priority: MASTER + mockup override every skill's design opinion. If a skill conflicts, follow MASTER and note it in `progress.md`.
- Colors: hex values ONLY in `assets/css/primitives.css` (MASTER §7.3's semantic-layer hex values move there as `--white`, `--green-700`, `--amber-800`, `--red-700`, `--blue-700`; semantic token names unchanged). Components use semantic tokens only (MASTER §3.2.3, §7.3). Copy primitives and semantic tokens verbatim from MASTER §7.3.
- CTA: default Option B (`--color-action: var(--orange-750)` + white). `?cta=a` sets `data-cta="a"` on `<html>` → `--color-action: var(--orange-500)`, `--color-on-action: var(--brown-900)`, hover keeps `--orange-500` fill and adds a non-color cue (underline or inset outline) — `--orange-600` hover fails at 4.19:1 (decision 2026-11-24). Without JS the page shows Option B.
- Contrast: text ≥ 4.5:1, large text (≥24px, or ≥18.66px bold) and UI/icons/focus ≥ 3:1. `--color-display-accent` never on `--peach-100`. `--color-brand-decor` never as text.
- Units: spacing and type in `rem` (px value in a comment). Fluid sizes missing from MASTER §7.3 (`--text-body-lg`, `--text-accent`, `--text-price`) use clamp() over a 360→1200px viewport, endpoints exactly as MASTER §4.2.2.
- Type: Thai body ≥ 17px, nothing readable < 15px, body line-height 1.7, `rem` units, `max-inline-size: 68ch` on text blocks (MASTER §4.2.2). Fonts: `--font-heading` Kanit 500/600, `--font-body` Noto Sans Thai Looped 400/500, `--font-accent` Mali 400; `font-display: swap`.
- Accent script phrases: max one per viewport, ≥ 20px, never overlapping text or faces (MASTER §4.2.1).
- Targets: 44×44px minimum; primary button min-height 48px (MASTER §6.2).
- Motion (Phase 2, replaces "none"): wanted. In CSS only inside `@media (prefers-reduced-motion: no-preference)`; in a script only after asking the same question. `assets/css/motion.css` holds the motion of shared parts and is joined in last; a page's own piece keeps its motion in its own file. Never `transition: all`.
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


## 3. File rules

- Website files go ONLY in the project root (`index.html`, `CLAUDE.md`, `.gitignore`) and `assets/` (`assets/css/`, `assets/js/`, `assets/img/`).
- Everything else — notes, plans, specs, scripts, scratch, screenshots, progress — goes in `for-claude/`. Nothing in `for-claude/` ships.
- Do not create any other top-level folder.
- Never delete files outside `for-claude/scratch/`.
- Git identity for this repo only: `Pao <pao@local>` (repo-local config).

### Phase 1 rules

- Exception to "Do not create any other top-level folder": Phase 1 may use exactly these top-level entries, and nothing else: `build/` (pure modules and their tests in `build/tests/`), `build.mjs` (the CLI), `content/` (the data files, the single source of facts), `templates/` (layout, partials, page templates) and `dist/` (generated output, gitignored).
- `content-private/` is also allowed at the top level (gitignored): the real dentists' names, licence numbers and portraits. It may be read (by the build and by Claude), never committed, and nothing from it may be copied into a tracked file, a commit message or a report. `check-private.mjs` guards this.
- `dist/` is generated: never edit it by hand. `node build.mjs --preview | --release [--out <folder>]` may delete and recreate its output folder (`dist/` by default; `for-claude/scratch/...` for smoke runs) and nothing else. It writes a temp folder first and replaces the output only on success.
- Placeholders exist only in preview builds. A release build must fail (exit 1) on any placeholder marker (`data-ph`, `sample-badge`, `[PH`, an unreplaced `{{`, the "ตัวอย่าง" badge). Never weaken the release gate to make a release pass; replace the placeholder with approved data instead.
- Only `dist/` contents are ever uploaded. `content/`, `build/`, `templates/` and `for-claude/` never appear in `dist/`.
- Services: for new Phase 1 work the list is the client's 11 services in `content/services.json` (replaces the Phase 0 7-item list in the Global Constraints above; `index.html` keeps its 7 as the Phase 0 reference).
- Phase 1 pages are generated from `content/` + `templates/`. `templates/` holds `layout.html`, `partials/`, `pages/<page>.html` and, for a page split into sections, `pages/<page>/<section>.html` (e.g. `templates/pages/home/`, included as `{{> home/<section>}}`). Since P1-A7 (Task 3a): a collection page has one template for all its items (`pages/service.html` renders every `/services/<id>/`; `pages/services.html` is the list), shared item markup is a partial (`partials/service-item.html`), and `partials/icons/<icon>.svg` holds one inline SVG per service icon (named by `services.json` `icon`).
- Since Task 2a (P1-A5) the checks run against the BUILT site: `check-html.mjs` checks a fresh preview build in a temp folder; the layout check and box diffs run on `dist/` served by `node for-claude/scripts/serve.mjs` (dist/ at `http://127.0.0.1:8123/`, `for-claude/` at `/for-claude/`). Run `node build.mjs --preview` first. Since P1-A11 (Task 5) the layout blocks before 9D need four promotions: run `node for-claude/scripts/promo-fixtures.mjs`, then serve `for-claude/scratch/promo-4` for them (`node for-claude/scripts/serve.mjs 8123 for-claude/scratch/promo-4`); blocks 9D–9M run on `dist/` (9M, the English pages, since P1-A17; 9I, reviews, also needs `node for-claude/scripts/review-fixtures.mjs`; 9J, articles and FAQ, and 9L, the page /faq/, need `node for-claude/scripts/article-fixtures.mjs`). The root `index.html` stays in place, untouched, as the frozen Phase 0 reference (Pao decides later whether to move it); `assets/` stays the source copied into `dist/assets/`.
- English (P1-A17, MASTER §1.2.1 rule 6): only home, services and contact. English texts live in `content/` beside the Thai ones and are never written or changed by Claude; a missing one is left out. After a text change run `node for-claude/scripts/review-sheet.mjs`: it writes `for-claude/review-sheets/th-en-review.html`, the sheet on which the clinic checks them.
- Search, sharing, speed (P1-A18, MASTER §7.5, §7.6): the build joins `assets/css/` into one `main.css` (`motion.css` last, no own link any more) and shrinks `main.js` (`build/bundle.mjs`); edit the sources, never the built files. Fonts are the site's own (`assets/fonts/`, `assets/css/fonts.css`); no page may contact another host. Titles and descriptions live in `content/seo.json`. Every release needs `site_url` in `content/clinic.json`. All layout groups in one call, three side by side: `node for-claude/scripts/lc-all.mjs <prefix>` (its header names the servers it needs).
- Release with what is confirmed (P1-A19, MASTER §8.5): `node build.mjs --status` prints everything still open, in Thai, with file and field. Flags and approvals in `content/` are set only after the person named there has confirmed; Claude never sets one to true by itself. A photo or statement without its flag is left out of a release whole. After a change of a Thai text run `node for-claude/scripts/th-review-sheet.mjs` (writes `for-claude/review-sheets/th-review.html`). HTML comments may stand in templates: a release removes them after the gate has read them. Thai words a browser cuts in two: `KEEP_WORDS` in `build/units.mjs`. Launch and rollback, for Pao: `for-claude/launch-steps.md`.
- Build code: Node 22+ built-ins only (Pao's machine runs Node 24.16.0; use no feature missing from Node 22), zero dependencies, no npm install, no package.json dependencies. Tests: `node --test "build/tests/*.test.mjs"`.
- Design: `for-claude/specs/2026-11-28-phase1-design.md`; plan: `for-claude/plans/2026-11-28-phase1-task1-engine.md` (read its amendments first).

### Phase 2 rules

- Source: `for-claude/specs/2026-12-28-phase2-rules.md` ("Lifted", "Still fixed"). Look, movement, materials and timing are Claude's to decide; ask only about facts, privacy or what cannot be undone.
- Every visual piece: build it, look at it large and close, write down what looks cheap, improve it; at least three rounds.
- A piece works by touch, mouse and keyboard, has a still version (reduced motion) and works without JavaScript, never traps page scrolling, never covers the booking button, stops drawing off screen and in a hidden tab, and does not slow the first view.
- A piece used on one page has its own `assets/css/<page>.css` and `assets/js/<page>.js`, asked for by that page only. A library goes to `assets/vendor/` with its licence. The build itself keeps zero dependencies.
- Home facts section: `assets/css/home.css`, `assets/js/home.js`; after a change of the photo's edge run `node for-claude/scripts/make-photo-edge.mjs`. `phase0.css` and `why-edge-data.css` serve only the frozen root `index.html`; the build leaves them out.
- Braces model (P2-A1): shapes `assets/js/teeth.js`, materials and light `teeth-scene.js`, page `braces.js`, `braces.css`, `templates/partials/braces-stage.html`; `SERVICE_PIECES` in `build/build.mjs` names the service pages with such a piece (Thai page only until English words exist). After a change of a shape, place or bracket: `node for-claude/scripts/make-teeth-fit.mjs`, then `p2-a1-look.playwright.js`, `p2-a1-still.playwright.js` (the still picture) and the build again. Library: `make-three.mjs`; its checksum stands in `build/tests/site-claims.mjs`.
- Kids corner on /about/ (P2-A3): `assets/js/toon.js` (shapes, flat shading, outline; for the games too), `kids-model.js` (children), `kids-room.js`, `kids-play.js` (behaviour), page `about.js`, `about.css`, `templates/partials/kids-stage.html`; `PAGE_PIECES` in `build/build.mjs` names the later scripts. After a change of a child or the room: preview build, `p2-a3-still.playwright.js` (the still picture), build again, then `p2-a3-moves.playwright.js` (movement on file://) and `p2-a3-apart.playwright.js`. To look close: `p2-a3-look.html`, `p2-a3-room.html`.
- Toy blocks round it (P2-A3b): shapes `for-claude/scripts/p2-a3b-blocks.js`, places and light `p2-a3b-scene.js`; the page gets one picture. After a change: `serve.mjs 8126 .`, `p2-a3b-bake.playwright.js`, `python for-claude/scripts/make-kids-blocks.py` (writes the two pictures and `templates/partials/kids-blocks.html`, never edit that by hand), build, `p2-a3b-moves.playwright.js`. No sun and no screentone in later pieces unless Pao asks.
- Games in the articles (P2-A4): `game` in `content/articles.json` holds kind and words; markup `templates/partials/article-game.html` and `game-<kind>.html`; `game.css` (before the start), `game-play.css` (while playing), `game.js` (start button, asks for the rest), `game-kit.js` (panels, clock, pause, keys, sound), `game-world.js` (scene, camera), `game-brush.js`, `game-mouth.js`, `game-children.js`, one `game-<kind>.js` each; `GAME_PIECES` in `build/build.mjs`. After a change of a shape, material or child: preview build, `p2-a4-stills.playwright.js` (pictures in the frame and on the cards), build again, then `p2-a4-play.playwright.js` (plays to the end, counts the stars; some minutes) and `p2-a4-checks.playwright.js` (keys, pause, finger, turned phone). Never build while they run. After a change of words: `th-review-sheet.mjs`.
- Home page (P2-A5): `assets/js/home.js` (clock, water at the lower edge of the hero, buttons, photo edge), `home.css`; `templates/partials/tide.html` is the still water, written by `node for-claude/scripts/make-tide.mjs` after a change of the water, never by hand. The wave that washed over the hero and the paper that tore are gone (Pao, 2026-12-29): no section of the home page may stay in place or be covered while scrolling, unless Pao asks. After a change: preview build, then `p2-a5-moves.playwright.js` (whole page down and up, links, Tab, shift, water, still versions), `p2-a5-questions.playwright.js`, `p2-a5-fps.playwright.js`.
- Children's dentistry, /services/pediatric-dentistry/ in both languages (P2-A8): `templates/pages/service/pediatric-dentistry.html`, `build/kids-care.mjs` (which child, which drawing, line breaks), `pediatric-dentistry.css` (with Mali 500/700, this page only), `pediatric-dentistry.js` (page), `kids-friend.js` (the girl: poses, movement; body from `kids-model.js`, which the kids corner and the games share). Drawn pictures `assets/img/kids-care-*.webp`, boxes `assets/img/care/`. After a change of the girl or a pose: `serve.mjs 8126 .`, `p2-a8-through.playwright.js` (no part through another), `p2-a8-face.playwright.js` (face free in six poses, mouse at eight places), `p2-a8-still.playwright.js` (the pictures), build, `p2-a8-moves.playwright.js`. After a change of `kids-model.js` also `p2-a4-corner-same.mjs`. After a change of the page: `p2-a8-variants.mjs` and `p2-a8-look.playwright.js` (2 to 5 entries, long lines, missing texts, 200 % text). After a change of a Thai text there: `PHRASES` in `build/kids-care.mjs`, then `p2-a8-lines.playwright.js` (reads every broken line at 320, 360, 390, 430).
- Braces page below its header, /services/braces/ in both languages (P2-A9, pictures since P2-A10): `templates/pages/service/braces.html`, `build/braces-lower.mjs` (which picture beside which entry, line breaks `PHRASES`, the switch), `braces-lower.css` and `.js` (teeth on one wire); the build writes the styles into the page and joins the scripts to `braces.js`, because every further file makes the model of the header come later. Pictures `assets/img/braces-*.webp`: `python for-claude/scripts/make-braces-pictures.py` (needs the originals in scratch). Five buttons "เลือกสียาง" under the model colour the model and the four teeth; switch: `elastics` in `content/services.json` (false = orange and yellow in turn, no buttons). The drawings of P2-A9 lie in `for-claude/reference/p2-a9-drawings/`. After a change: preview build, `p2-a10-look.playwright.js`, `p2-a10-braces.playwright.js`, `p2-a10-lines.playwright.js`; other numbers of entries, switch off: `p2-a10-variants.mjs`, `serve.mjs 8128 for-claude/scratch/p2-a10/variants`, `p2-a10-variants.playwright.js`.
- Lower part of every service page with a model (P2-A10): `build/service-lower.mjs`, `templates/partials/lower-suits.html`, `lower-end.html`, `paper-*.html` (edges: `make-paper-tears.mjs`), `service-paper.css`, `service-waits.js` (parts below the first view wait, so the model is not late). No full walls of gums, no realistic teeth, no live 3D below the header.
- Sample badges are in the page but not drawn (Pao, P2-A5); `?badges` in the address shows them. Marks and release gate unchanged.
- `@keyframes` never inside a style rule: the browser drops them silently (`check-tokens` and 9F look).
- Hex colours: `primitives.css` for normal CSS; shaders, 3D materials and drawings keep theirs in their own file.
- New interface labels are drafts and are listed in the report. Medical statements only from `content/`.
- Checks while working: only the affected layout groups, once, on the final code.
- Dentists: cut-outs, small portraits and outlines are `content-private/dentists/<photo>-cutout.webp`, `-face.webp`, `-outline.json`, made by `python for-claude/scripts/dentist-outlines.py`. Dentist no. 2 is shown as a drawing only: all five files of `dentist-2` hold the drawing, never a photo; it may be exchanged under the same names. The page keeps the P2-A2 look (water, sun, torn paper, strips, the wave at each change, peach and orange) in the layout Pao approved on 29 Dec; the soft look of P2-A6 was withdrawn by Pao on 31 Dec. The `-soft` files lie unused. Screenshots of that page only in `for-claude/scratch/`.

## 4. Skill rules

- MASTER and the mockup override every skill's design opinion.
- Phase 2: any installed design, SVG, motion or media skill may be used; the three rules below were for Phases 0 and 1.
- `ui-ux-pro-max`: lookups and review only.
- `hallmark`: run `sloplint` only. Its design rules are overridden where they conflict with MASTER (e.g. the "DENTE CLINIC" eyebrow and multi-section density are intentional).
- `taste-skill`: disabled. Do not use it.
- `superpowers:verification-before-completion`: a step passes only after its check command ran in this session and printed PASS.
- One plan task per session prompt, then stop and report.
- Pao's session rules win over any skill's process rules: do not create `.superpowers/` (or any other folder); `for-claude/progress.md` is the only progress ledger; on conflicts STOP and ask instead of ruling alone.

## 5. Session-end routine

1. Run `node for-claude/scripts/check.mjs` and read the output (must be all PASS).
2. Append to `for-claude/progress.md`: done / next / open questions / skill conflicts noted / decisions made.
3. Commit with the message the plan gives for the task.
