# Pre-launch checklist

Items to check on real devices before the site goes live.

- [ ] Check the hero image on a real phone in landscape (~740x360) for flicker at load. Note (Task 7G): the intermittent "blob-girl" check failure was a test artifact (Playwright's full-page capture briefly resized the emulated window to 6×6, so the hero re-picked its srcset file mid-capture), not a page bug; the real-phone check stays as a final confirmation.
- [ ] Why photo (Task 7I): if Pao supplies a final reception photo or her own drawn edge, swap `assets/img/why-interior-*.webp` / `assets/img/shape-why-edge.svg` (keep the `#side`, `#bottom` and `#top` views; then `node for-claude/scripts/make-why-edge.mjs --from-svg` to rebuild `assets/css/why-edge-data.css`), then re-run layout-check 7I and 7J: the mask safe zone, the counter/sign/name area visible through the mask (≥ 85 %), text ≥ 24px from the shapes, no straight stretch, no sharp tip.
- [ ] Open the site once by double-click on Windows Chrome (`file:///…/index.html`) and once on a real phone: the Why photo, its apricot paper layer, the droplets and (desktop) the raised top edge all show (Task 7J: masks are data: URIs because Chrome blocks mask files on `file://`).
- [ ] Footer Facebook link (Task 7K): tap "Facebook Dente Clinic" once on a real phone — it must open the clinic's page https://www.facebook.com/denteclinic.khon (in the Facebook app or the browser). Also replace the footer licence placeholder `XXXXXXXXXXX` with the verified number and remove its ตัวอย่าง badge.
