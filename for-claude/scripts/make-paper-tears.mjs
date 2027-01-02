// Writes templates/partials/paper-tears.html: the torn edges of a band (service-paper.css, .paper-band): a line of white paper and, a little lower,
// the next colour. P2-A9; on its own since P2-A10 (the drawn teeth beside it gave way to pictures: for-claude/reference/p2-a9-drawings/).
// Usage: node for-claude/scripts/make-paper-tears.mjs (from the project root), then build
import { writeFileSync } from 'node:fs';
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const edge = (base) => { let x = 0, d = `M0 ${base}`; const w = [1, 2.3, 3.7].map((f) => [f, rnd() * 6.283]); while (x < 1440) { x = Math.min(1446, x + 8 + rnd() * 9); const y = base + 6 * Math.sin(x / 1440 * 6.283 * w[0][0] + w[0][1]) + 2.2 * Math.sin(x / 1440 * 6.283 * w[1][0] + w[1][1]) + (rnd() - .5) * 5.4; d += `L${x.toFixed(0)} ${y.toFixed(1)}`; } return `${d}V86H0Z`; };
seed = 11; const white = edge(36); seed = 11; rnd(); seed = 11; const next = edge(47).replace(/L(\d+) ([\d.]+)/g, (m, a, y) => `L${a} ${(+y + (rnd() - .5) * 4).toFixed(1)}`);
writeFileSync('templates/partials/paper-tears.html', `    <!-- The torn edge of a band (service-paper.css, .paper-band; written by for-claude/scripts/make-paper-tears.mjs): the white paper and the colour of the next section. Once on a page; drawn by paper-band-top.html and paper-band-end.html -->
    <svg class="paper-defs" width="0" height="0" aria-hidden="true" focusable="false"><path id="tear-white" d="${white}"/><path id="tear-next" d="${next}"/></svg>
`);
