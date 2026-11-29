# Pre-launch checklist

Items to check on real devices before the site goes live.

- [ ] Check the hero image on a real phone in landscape (~740x360) for flicker at load. Note (Task 7G): the intermittent "blob-girl" check failure was a test artifact (Playwright's full-page capture briefly resized the emulated window to 6×6, so the hero re-picked its srcset file mid-capture), not a page bug; the real-phone check stays as a final confirmation.
