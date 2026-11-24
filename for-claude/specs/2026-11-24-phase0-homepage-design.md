# Phase 0 — Homepage Coded Mockup: Design

Status: APPROVED by Pao 2026-11-24
Date: 2026-11-24

## 1. Intent (why)
Turn client mockup v1 into a working, responsive homepage in code, so the client can open it on a phone and a computer and decide the open questions (CTA color A/B, fonts, service list, real content). Quality first: correct > beautiful > fast. It must not look AI-made or templated.

## 2. Goals
1. Homepage matches mockup v1 in section order, layout and mood (MASTER §1.2.2, §2.2.4).
2. Every rule in MASTER applies: tokens only, WCAG 2.2 AA contrast, 44px targets, Thai typography, zero motion.
3. Works at 360, 390, 768, 1024, 1440, 1920 px.
4. Every placeholder is visibly marked "ตัวอย่าง" and tagged `[PH]` in code.

## 3. Non-goals (this round)
- Other pages (/services, /promotions, /reviews, /contact...). Links point to `#` for now.
- CMS, forms, booking backend, analytics, SEO JSON-LD, deployment.
- Any animation (MASTER Phase 2).

## 4. Anti-goals (failure even if it "works")
- Looks like a template or AI slop.
- Copies the mockup's accessibility faults (pale gray text, white text on bright orange, 11–12px text).
- Invented facts presented as real (prices, reviews, dentists, hours).
- Files scattered: notes or experiments mixed with website files.

## 5. Approaches considered
| Approach | Trade-off | Decision |
|---|---|---|
| A. Static HTML + CSS + small vanilla JS | Opens by double-click, tokens map 1:1 to MASTER §7.3, zero setup. Phase 1 may need porting. | **Chosen** |
| B. Astro / Next.js now | Closer to final build, but stack is still [TBD] and adds setup before the client has approved anything. | Rejected for Phase 0 |
| C. Figma/Design artifact instead of code | Faster to iterate visuals, but doesn't prove responsive behavior or contrast in a real browser. | Rejected |

## 6. Decisions (Claude's calls — Pao may correct)
1. **Stack:** static HTML/CSS/JS, no build step, no framework.
2. **CTA color:** Option B (`#B04E1C`, white text) as default. Add a preview switch `?cta=a` that swaps to Option A so the client can compare both on the same page.
3. **Fonts:** MASTER defaults — Kanit (heading), Noto Sans Thai Looped (body), Mali (accent), via Google Fonts.
4. **Services:** client mockup v1 list (Pao's decision 2026-11-24): ทันตกรรมทั่วไป, ทันตกรรมเด็ก, จัดฟัน, รากฟันเทียม, จัดฟันใส, ฟอกสีฟัน, ทันตกรรมความงาม. Marked `[PH - confirm list]`; Facebook list differs, see `confirmed-facts.md`.
5. **Facts:** use confirmed phone + address. Everything else `[PH]` / "ตัวอย่าง".
6. **Images (Pao approved):** no cropping from the mockup (too low resolution). Use correctly-sized placeholder panels (right aspect ratio, peach tint, label). Real or generated images come in a later step.
7. **Logo:** real logo file `for-claude/reference/dente-logo.jpg` (white background JPEG) shown in a white badge as in the mockup. Transparent SVG/PNG needed for Phase 1. Wordmark on the logo reads "Denté Clinic" (with é) — spelling to confirm with the clinic.
8. **Additions from MASTER not in mockup:** footer (legal placeholders + disclaimer), mobile bottom action bar, "มาครั้งแรก ทำอะไรบ้าง" 3-step strip.
9. **Skill roles:** MASTER + mockup override every skill. `ui-ux-pro-max` = lookup + review. `hallmark` = run `sloplint` only, do not follow its design opinions where they conflict with MASTER (e.g. eyebrow, 80-word limit). `taste-skill` = disabled by Pao via /skills (conflicts: one-section-per-screen, motion, stop-hook).

## 7. Folder structure
```
dente web/
├── CLAUDE.md                 ← rules Claude Code reads automatically every session
├── index.html
├── assets/
│   ├── css/  (primitives.css, semantic.css, base.css, layout.css, components.css, motion.css[empty])
│   ├── js/   (main.js — menu + carousel arrows only)
│   └── img/
└── for-claude/               ← Claude Code's working area, never shipped
    ├── reference/  (MASTER, mockup PNG, confirmed-facts.md)
    ├── specs/      (this file)
    ├── plans/
    ├── scratch/    (experiments; safe to delete)
    └── progress.md (done / next / open questions — updated at the end of every session)
```

## 8. Verification (before calling it done)
1. Screenshot at 390 and 1440 px, compared side by side with the mockup.
2. Contrast of every text/background pair checked against MASTER §3.2.3.
3. Keyboard walkthrough (Tab order, visible focus, skip link).
4. `hallmark` sloplint run, FAIL items fixed or waived with a written reason.
5. MASTER §10.0 Mockup Gate checklist answered in `progress.md`.

## 9. Left to the builder
Exact CSS file split, class naming, carousel arrow JS, placeholder panel styling — within MASTER rules.
