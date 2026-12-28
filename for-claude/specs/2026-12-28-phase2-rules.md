# Phase 2: what changes in the rules

Phase 1 is finished. Its rules were written to get a correct, calm, static site. Phase 2 is about character: Pao wants the site to be a showpiece. Several Phase 1 rules would now stop good work, so they end here. Where this file and CLAUDE.md, MASTER or an old brief differ, this file wins.

## Lifted
| Old rule | Now |
|---|---|
| "Motion: none", `motion.css` empty, `--motion-*` at 0, checks refuse `animation`, `@keyframes`, transform transitions, smooth scrolling | Motion is wanted. Change those checks to the new rule: motion only inside `prefers-reduced-motion: no-preference`, or stopped by script |
| 3D, canvas, micro-interactions, scroll effects out of scope (MASTER §0.1) | In scope |
| Zero dependencies | The build keeps none. The site may carry a library as a local file in `assets/vendor/` with its licence (three.js, for example), loaded only by the piece that needs it, never from another host. Fetching that one library is allowed; name and version in the report |
| Hex colours only in `primitives.css` | Stays for normal CSS. 3D materials, shaders and drawings keep their colours in their own file |
| Decoration limits (§5.2.2: 2 spots, 48px, "small spots only"), no shadows beyond 2 layers, no tilt | Do not apply to a Phase 2 piece. They stay for the plain sections around it |
| Design skills off, `ui-ux-pro-max` for lookups only | Use any installed design, SVG, motion or media skill you find useful, the video ones too |
| "Not covered: stop and ask" | Look, movement, materials, camera, timing and composition are yours to decide. Decide, and say what you chose. Ask only about facts, privacy or something that cannot be undone |
| No new copy | You may write short interface labels (buttons, hints, scores) in Thai, as drafts, listed in the report. Medical statements come only from texts already in `content/` |
| All layout groups while working | Only the affected groups, once, on the final code. Spend the time on looking at the result |

## Still fixed
1. Dentists' names, licence numbers and portraits never enter git, reports or tracked screenshots. The other private folders stay closed as before.
2. Never push, never publish, never set an approval, a flag or `site_url`.
3. No invented facts, prices or results. No existing game, film or brand artwork, characters or logos: Persona is a reference for technique only.
4. Every piece works by touch, mouse and keyboard, has a still version for reduced motion and without JavaScript, and never traps page scrolling on a phone.
5. The first view does not get slower: a heavy piece loads when it comes near the screen or when tapped, a picture holds its place, and it stops drawing when off screen or in a hidden tab.
6. Text stays readable (contrast, size) and the booking button is never covered.

## How to work on a visual piece
Quality is judged by eye, not by the number of passing tests. Build it, look at it large and close from several angles, write down what looks cheap or wrong, improve it, look again. At least three rounds. Stop when you would show it in your own portfolio.

## Order
1. This file into CLAUDE.md, MASTER and the checks + the braces model
2. Dentists page + service icons + promotion picture + "มาครั้งแรก"
3. The kids corner in 3D
4. One mini-game in each of the three articles
