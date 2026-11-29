# Decisions log (Pao, with Claude as tech lead)

Newest first. Each entry: what was decided, by whom, why. Facts still come from `reference/confirmed-facts.md`; design rules from MASTER.

## 2026-11-29 (night) — Task 7M final Phase 0 QA
**Small QA fixes made by Claude (rules already in MASTER; no design change).** Report: `for-claude/qa-final-report.md`.
- The Why tagline and the service name ทันตกรรมความงาม keep whole words (no-wrap spans on ความใส่ใจ, ทุกขั้นตอน, ความงาม), as MASTER §4.2.3 and 7J-3. Text unchanged.
- The mobile menu closes when keyboard focus leaves it (Tab past the last item). Chosen instead of a focus trap: the menu is a disclosure panel, not a modal, and MASTER §6.2.1 rule 4 asks only for Esc + focus in/out. Tap and mouse behaviour unchanged.
- Menu targets that start at their heading (#articles, #contact) land 24px (`--space-5`) under the sticky header, so Thai tone marks are never under it (MASTER §6.2.1 rule 2).
- Review "อ่านต่อ" link at least 44px wide (MASTER §6.2).
**Left for Pao (design decisions, options in the report):** Why tile 1 is three lines at 1024–1250 (known issue b; options A keep / B equal rows / C icon on top at 1024–1279 / D different phrase / E grid 4fr 8fr — Claude recommends C if small laptops/iPad landscape matter, else A); large-text (200 %) layout of article cards and the Maps pill; Articles/Contact balance at 1024; footer at 768; `minmax(0, 1fr)` grid tracks (sloplint gate 50). MASTER unchanged (stays v1.8).

## 2026-11-29 (evening)
**Why photo hump removed (Pao, owner's decision; Task 7L).** After seeing it on desktop, Pao does not want the raised hump at the top of the Why clinic photo. The photo's top edge is straight at the section line again, as at the end of 7H/7I (commit a6e491c): the photo and the apricot paper layer start at the section line and nothing sticks up into the Promotions band. Removed: the 7J-2 hump (`--why-hump`, view `#top`) and the 7K-2 paper join (view `#top-back`), with their checks. Kept: 7J-1 file-open-safe masks, 7J-3 footer links and Thai phrase spans, 7K-1 footer (no operator line, Facebook row). Commits e7a01f7 (7J-2) and b7d3564 (7K-2) stay in git history if he wants the hump back.

## 2026-11-29 (afternoon)
**Client situation.** The client saw the mockup at 00:30 and liked it ("ชอบมาก"). She told Pao directly that she likes the mood in Pao's head and to build it his way: design calls are Pao's. Facts, legal items and consents still need the clinic's written confirmation (prices and what "เริ่มต้น 6,000" includes, promotion dates and terms, licence number, dentist and patient consents, address, FAQ and review text).

**Money and scope (Pao).** 3,000 baht = the website up to the end of Phase 2 (basic motion). +3,000 baht (6,000 total) = upgrade to the matcha-style animation theme. Friends: no formal contract; Pao decides what to put in writing.

**Phase 2 split (Pao: "ตามนี้").**
- Phase 2 basic (included): calm, safe motion: content reveals on scroll (fade/slide), hover lift on buttons and cards, smooth promotion/review scrolling, soft mobile menu open/close.
- Matcha upgrade (paid extra): spring overshoot at the end, staggered entrances, the Why photo wave / paper layer / droplets moving at different speeds, service-select scene change, other signature effects.
- Code structure: `motion.css` stays linked last. Basic motion goes in it; the matcha layer goes in separate files (e.g. `motion-matcha.css` / one classic deferred JS) that can be switched on or built later without rewriting the basic layer.
- Always: transform/opacity only, honour `prefers-reduced-motion`, nothing auto-moving > 5 s without a pause control (WCAG 2.2.2), never cover the orange CTA or the LINE button, lighter on phones.

**Design decisions that used to wait for the client (Pao: "ตามนี้").**
1. CTA colour: Option B (deep orange `#B04E1C`, white text, 5.31:1). Option A is dropped. (Inventory Q5.)
2. Fonts: keep the current trio (Kanit headings, Noto Sans Thai Looped body, Mali handwriting). Fallback font faces (size-adjust) come later to remove the font-swap shift, then restore the CLS cap to 0.00. A handwriting font from the client replaces Mali only if she sends one.
3. Service visuals: keep the icon circles until real service photos exist; no AI-generated service images. Halos come back with real photos (Q19). (Inventory Q6.)
4. Mascot (tooth with crown): ask the client for the file; we do not draw it. Until then use the logo.

**Other decisions today.**
- Footer: the "ดำเนินการโดย {ชื่อผู้ประกอบกิจการ}" line is removed (the owner's request); the licence line stays until the real number is verified. Facebook row under LINE: https://www.facebook.com/denteclinic.khon (confirmed by the client).
- FAQ section ("คำถามที่พบบ่อย") goes between Reviews and Articles + Contact, built in Phase 1 from `faq.json`; menu item wanted. Questions and answers come from the clinic, never invented.
- English only for home, services and contact (client answer). Narrows the 2026-11-28 "every page".
- Dentist portraits: Pao asked the client for NEW photos in the clinic uniform (1 normal, 1 optional posed). No AI retouching for now.
- Task 7K queued: footer change + smooth paper-layer join at the hump (desktop).
