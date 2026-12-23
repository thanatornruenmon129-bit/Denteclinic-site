# Phase 1 Task 4a: dentists page (brief)

Pao, 2026-12-23: dentists' names, licence numbers and portraits stay on this computer. They must never enter git.

## Private data (already prepared, gitignored)
- `content-private/dentists.json`: 7 entries, same schema as `content/dentists.json`; `qualification` is `{th, en}`; `photo` is a base name
- `content-private/dentists/<photo>-320.webp` and `-640.webp`, 3:4
This folder may be read by the build and by you. `for-claude/staff-photos/` stays closed.

## Engine
- `content/dentists.json` keeps its 7 empty skeleton entries; the seed tests that forbid names and licence numbers in `content/` stay.
- If `content-private/dentists.json` exists, it replaces the skeleton at build time and goes through the same validation. If it is missing, the build still works with the skeleton and warns once.
- Only photos of dentists shown on a built page are copied to `dist/`. A missing photo file is a clear error.
- Tests use invented fixture names, never real ones. No real name in tests, docs, reports, commit messages, or tracked screenshots.
- Add a check that fails if any tracked file contains a name or licence number from the private file. It reports file and line only, never the value. Known earlier exception, allowed by exact path: the licensee name in `content/clinic.json` and `confirmed-facts.md`, and the sample licence number in `build/tests/content.test.mjs` and the engine plan.

## Page `/dentists/` (Thai only)
- H1 "ทันตแพทย์ของเรา"; no lead text
- 7 dentists in file order: portrait, name, qualification, licence number. Text exactly as in the data. No titles such as "ผู้เชี่ยวชาญ", no bios, no claims
- Alt text = the dentist's name
- Every card has equal weight; the last row must not look broken with 7 people
- LINE button and phone at the end, same component as service pages
- One ตัวอย่าง badge while entries are unapproved. Release leaves unapproved dentists out; with none approved, no page and no link to it
- Link to the page from the footer menu ("ทันตแพทย์"). Header and home stay unchanged; About is Task 4b
- Existing tokens and components, hand-made Dente feel, no animation (Phase 2 may turn this into a wheel)

## Copy fix from Task 3b (tech lead's error)
In `general-dentistry`, three separate treatments read as consecutive steps. Replace:
- `subtitle`: "ดูแลฟันพื้นฐาน ตั้งแต่ตรวจฟันไปจนถึงรักษาฟันผุ"
- `steps`: "ตรวจช่องปาก แล้วบอกว่าต้องทำอะไรบ้าง" / "คุยทางเลือกและค่าใช้จ่ายก่อนเริ่ม" / "ทำการรักษาที่ตกลงกัน เช่น ขูดหินปูน อุดฟัน หรือถอนฟัน" / "แนะนำวิธีดูแล และนัดตรวจครั้งต่อไป"

## Pao's answers on Task 3b
LINE button in the page header: keep. Price fields as full sentences with their condition: keep. Licensee name already in confirmed-facts.md: leave.
