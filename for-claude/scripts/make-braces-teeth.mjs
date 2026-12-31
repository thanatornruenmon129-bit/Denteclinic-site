// P2-A9: writes the cartoon teeth of /services/braces/: assets/img/braces-*.svg, templates/partials/braces-tooth.html, braces-feel.html, paper-tears.html.
// The outlines (p2-a9-trace.json) were traced from the sample Pao approved; bracket, elastic, wire and torn edges are drawn here.
// Usage: node for-claude/scripts/make-braces-teeth.mjs (from the project root), then build
import { readFileSync, writeFileSync } from 'node:fs';
const D = JSON.parse(readFileSync('for-claude/scripts/p2-a9-trace.json', 'utf8')), INK = '#5b3420';
const near = (d, k = 1) => d.replace(/-?\d+\.\d+/g, (n) => String(+(+n).toFixed(k)));
let n = 0;
const tooth = (t, w, pre) => {
  const i = `${pre}${++n}`, line = `x1="${t.from[0]}" y1="${t.from[1]}" x2="${t.to[0]}" y2="${t.to[1]}"`, body = near(t.body[0]);
  return `<linearGradient id="${i}a" gradientUnits="userSpaceOnUse" ${line}><stop stop-color="#fffdf8"/><stop offset="1" stop-color="#fff0da"/></linearGradient><linearGradient id="${i}b" gradientUnits="userSpaceOnUse" ${line}><stop stop-color="#fbe3cb"/><stop offset="1" stop-color="#f6d2ae"/></linearGradient>`
    + `<clipPath id="${i}c"><path id="${i}d" d="${body}"/></clipPath><use href="#${i}d" fill="${INK}" stroke="${INK}" stroke-width="${w * 2}" stroke-linejoin="round"/><use href="#${i}d" fill="url(#${i}a)"/><path clip-path="url(#${i}c)" fill="url(#${i}b)" fill-rule="evenodd" d="${near(t.shade.join(''), 0)}"/>`;
};
const sorted = (l) => [...l].sort((a, b) => a.z - b.z);
const picture = (k, box, w) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" width="${box[2]}" height="${box[3]}">${sorted(D[k]).map((t) => tooth(t, w, k)).join('')}</svg>\n`;
writeFileSync('assets/img/braces-crowded.svg', picture('a', [148, 150, 848, 286], 4.8));
writeFileSync('assets/img/braces-bite.svg', picture('b', [38, 8, 948, 722], 5.7));

// the bracket, seen a little from the left: plate, elastic, four wings. Middle of the wire = 0 0
const RING = 'M-33 -56H20C46 -56 63 -34 63 0S46 56 20 56H-33C-62 56 -78 34 -78 0S-62 -56 -33 -56Z';
const wing = (x, y) => `<rect x="${x}" y="${y}" width="51" height="48" rx="11"/>`, WINGS = [[-68, -64], [6, -64], [-68, 16], [6, 16]];
const plate = `<rect x="-73" y="-69" width="146" height="138" rx="10" fill="#d5dbe3" stroke="${INK}" stroke-width="4.5"/><path fill="#a3acba" d="M58 -66.7H63a8 8 0 0 1 7.7 8V58.7a8 8 0 0 1 -7.7 8H-58c40 -3 116 0 116 -16z"/><path fill="none" stroke="${INK}" stroke-width="2" d="M-14 -38H3M-14 38H3"/>`;
const front = `<g fill="none"><path stroke="${INK}" stroke-width="25" d="${RING}"/><path class="elastic-shade" stroke-width="17" d="${RING}"/><path class="elastic" stroke-width="11.5" transform="translate(-1.8 -2.2)" d="${RING}"/></g>`
  + `<g fill="#a3acba" stroke="${INK}" stroke-width="4.5">${WINGS.map((w) => wing(...w)).join('')}</g><g fill="#d5dbe3">${WINGS.map(([x, y]) => `<path d="M${x + 11} ${y + 2.2}H${x + 40}a5 5 0 0 1 5 5V${y + 31}c0 7-3 9-9 9H${x + 7}c-3 0-4.8-2-4.8-5V${y + 11}a8.8 8.8 0 0 1 8.8-8.8z"/>`).join('')}</g><g fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round">${WINGS.map(([x, y]) => `<path d="M${x + 10} ${y + 19}v-3c0-4 2-6 6-6"/>`).join('')}</g>`;
// Back to front: plate | wire | elastic and wings, whole: the wire runs through the bracket, also where the bracket is turned
const SEAT = [404, 192.5];

// ---------- torn edges of a band: a line of white paper and, a little lower, the next colour ----------
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const edge = (base) => { let x = 0, d = `M0 ${base}`; const w = [1, 2.3, 3.7].map((f) => [f, rnd() * 6.283]); while (x < 1440) { x = Math.min(1446, x + 8 + rnd() * 9); const y = base + 6 * Math.sin(x / 1440 * 6.283 * w[0][0] + w[0][1]) + 2.2 * Math.sin(x / 1440 * 6.283 * w[1][0] + w[1][1]) + (rnd() - .5) * 5.4; d += `L${x.toFixed(0)} ${y.toFixed(1)}`; } return `${d}V86H0Z`; };
seed = 11; const white = edge(36); seed = 11; rnd(); seed = 11; const next = edge(47).replace(/L(\d+) ([\d.]+)/g, (m, a, y) => `L${a} ${(+y + (rnd() - .5) * 4).toFixed(1)}`);
writeFileSync('templates/partials/paper-tears.html', `    <!-- The torn edge of a band (service-paper.css, .paper-band; written by for-claude/scripts/make-braces-teeth.mjs): the white paper and the colour of the next section. Once on a page; drawn by paper-band-top.html and paper-band-end.html -->
    <svg class="paper-defs" width="0" height="0" aria-hidden="true" focusable="false"><path id="tear-white" d="${white}"/><path id="tear-next" d="${next}"/></svg>
`);
writeFileSync('templates/partials/braces-tooth.html', `    <!-- P2-A9: the cartoon tooth of /services/braces/, written by for-claude/scripts/make-braces-teeth.mjs. #tooth: the tooth with the plate of its bracket; #tooth-over: elastic and wings, which lie over the wire. The colour of the elastic comes from braces-lower.css (--elastic) -->
    <svg class="paper-defs" width="0" height="0" aria-hidden="true" focusable="false"><symbol id="tooth" viewBox="220 26 400 450">${tooth(D.t[0], 6, 't')}<g id="bracket" transform="translate(${SEAT})">${plate}</g></symbol><symbol id="tooth-over" viewBox="220 26 400 450"><g id="bracket-over" transform="translate(${SEAT})">${front}</g></symbol></svg>
`);
// ---------- how it feels: two teeth, pulled by the wire ----------
const [L, R] = D.mac, Y = 274, at = (t, turn, flip) => `translate(${t.seat[0].toFixed(0)} ${Y}) rotate(${turn}) scale(${flip ? -1.15 : 1.15} 1.15) translate(${-SEAT[0]} ${-SEAT[1]})`;
const both = (id) => `<g class="elastic-1" transform="${at(L, 5, false)}"><use href="#${id}"/></g><g class="elastic-2" transform="${at(R, -6, true)}"><use href="#${id}"/></g>`;
writeFileSync('templates/partials/braces-feel.html', `<svg class="feel__pic" viewBox="90 -4 1120 660" aria-hidden="true" focusable="false"><defs><linearGradient id="feel-dim" gradientUnits="userSpaceOnUse" x1="20" y1="0" x2="190" y2="0"><stop stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="feel-fade" maskUnits="userSpaceOnUse" x="-200" y="200" width="4000" height="150"><path fill="url(#feel-dim)" d="M-200 200H3800V350H-200z"/></mask></defs>${tooth(L, 6.8, 'f')}${tooth(R, 6.8, 'f')}${both('bracket')}<g class="feel__wire" mask="url(#feel-fade)"><g class="wire" transform="translate(0 ${Y}) scale(1.15)"><path stroke="#5b3420" stroke-width="30" d="M-3000 0H3000"/><path stroke="#d5dbe3" stroke-width="21" d="M-3000 0H3000"/><path stroke="#a3acba" stroke-width="6.6" d="M-3000 7.2H3000"/></g></g>${both('bracket-over')}<path class="feel__lines" d="M604 88c26-30 76-30 102 0M577 38c38-46 118-46 156 0M604 566c26 30 76 30 102 0M577 616c38 46 118 46 156 0"/></svg>
`);
for (const f of ['assets/img/braces-crowded.svg', 'assets/img/braces-bite.svg', 'templates/partials/paper-tears.html', 'templates/partials/braces-tooth.html', 'templates/partials/braces-feel.html']) console.log(f, readFileSync(f).length);
