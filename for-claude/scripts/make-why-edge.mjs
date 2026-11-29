// Task 7I: writes assets/img/shape-why-edge.svg, the ONE replaceable mask file for the Why photo's soft water edge.
// Two views in one file (CSS uses url(...#side) on desktop, url(...#bottom) on phones/tablet):
//   #side   viewBox 0 0 1000 1000    : opaque LEFT of a diagonal soft edge (Pao's pink line: ~x194 → ~x344 → ~x402 of
//                                       the 680×360 sketch = from ~47 % at the top to ~96 % near the bottom of the box)
//   #bottom viewBox 1100 0 1000 1000 : opaque ABOVE a soft wave along the bottom (depth 13 % of the height)
//   #top    viewBox 2200 0 1000 100  : Task 7J, desktop only: the hump cap ABOVE the #side box. CSS stretches it to the photo
//                                       width × --why-hump (16–30px): opaque below a soft crest that starts at 63/100 of
//                                       the cap height at the screen's left edge, peaks at 18 % of the width and rolls into
//                                       a vertical tangent at x 470 / y 100, exactly where #side's edge starts (470, 0)
//                                       going straight down, so the two layers join without a corner at every width.
// The edge is a Catmull-Rom spline through the points below, converted to cubic Béziers: every join is
// tangent-continuous (no corners, no sharp tips), and the ends meet the box sides at 90° like a normal photo corner.
// Pao can replace the file with her own drawing: keep the three <view> ids (#top since Task 7J), black = photo shows, nothing = cut away.
// Task 7J: ALSO writes assets/css/why-edge-data.css (generated, do not edit by hand): each view as a standalone SVG in a
// data: URI custom property (--why-edge-side, --why-edge-bottom). CSS masks use those, because Chrome blocks mask images
// loaded from another file when the page is opened by double-click (file://) and a failed mask hides the whole photo.
// Usage: node for-claude/scripts/make-why-edge.mjs              (regenerate the shape below, then the CSS data)
//        node for-claude/scripts/make-why-edge.mjs --from-svg   (keep shape-why-edge.svg as it is, e.g. Pao's own drawing,
//                                                                 and only rebuild the CSS data from it)
// check-tokens.mjs fails when why-edge-data.css differs from what cssFromSvg() builds from the SVG.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const r = (v) => Math.round(v * 10) / 10;
// Catmull-Rom through pts; start/end tangents given (unit-ish vectors scaled by the neighbouring chord / 3).
const spline = (pts, t0, t1) => {
  let d = '';
  for (let i = 0; i + 1 < pts.length; i++) {
    const p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 3;
    const c1 = p0 ? [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6] : [p1[0] + t0[0] * len, p1[1] + t0[1] * len];
    const c2 = p3 ? [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6] : [p2[0] - t1[0] * len, p2[1] - t1[1] * len];
    d += ` C${r(c1[0])} ${r(c1[1])} ${r(c2[0])} ${r(c2[1])} ${r(p2[0])} ${r(p2[1])}`;
  }
  return d;
};

// Side edge, top → bottom. Bulges (outward, to the right) grow down the diagonal and never repeat a size:
// a soft one (y≈150), a large one (y≈420), then the big rolled one near the bottom (y≈850); shallow dips between.
// Mid-height sits at ~0.80 of the box (sketch: ~344 of ~402 = 0.86 of the bottom reach), which keeps the counter clear.
const SIDE = [[470, 0], [588, 150], [604, 272], [812, 420], [800, 600], [850, 724], [968, 850], [930, 1000]];
// Bottom wave, right → left (x offset +1100 for the second view: a 100-unit gap keeps one drawing's anti-aliasing
// from bleeding into the other view's edge, seen as a 1px line at 1024 before the gap). Crests reach the bottom; the deepest dip (y 868)
// sits at the left, over the waiting chairs, not over the counter (image x 0.34–0.89).
const BOTTOM = [[1000, 962], [862, 998], [744, 934], [598, 984], [452, 948], [318, 990], [176, 868], [70, 930], [0, 906]];

// Task 7J cap (units: x 0–1000 = photo width, y 0–100 = hump height), left → right. Found by a search over the five
// desktop widths (1024/1100/1280/1440/1920, and the paper layer's 4.6 % wider copy): tightest bend ≥ 13.6px, longest
// flat run ≤ 29px (simulated; the check allows 40), peak at 19 %, the top
// rises to the peak and then only falls. The start tangent rises to the right; the end tangent is straight down.
const TOP = [[0, 63], [130, 28], [180, 0], [266, 13], [399, 27], [440, 37], [460, 67], [470, 100]];

const side = `M0 0H${SIDE[0][0]}${spline(SIDE, [0, 1], [0, 1])}H0Z`;
const bottomPts = BOTTOM.map(([x, y]) => [x + 1100, y]);
const bottom = `M1100 0H2100V${bottomPts[0][1]}${spline(bottomPts, [-1, 0], [-1, 0])}Z`;
const topPts = TOP.map(([x, y]) => [x + 2200, y]);
const top = `M2200 100V${topPts[0][1]}${spline(topPts, [1, -0.6], [0, 1])}Z`;

export function buildSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2100 1000" preserveAspectRatio="none">
  <!-- Task 7I: Why photo soft water edge (mask). Replaceable: keep the view ids. Generated by for-claude/scripts/make-why-edge.mjs -->
  <view id="side" viewBox="0 0 1000 1000" preserveAspectRatio="none"/>
  <view id="bottom" viewBox="1100 0 1000 1000" preserveAspectRatio="none"/>
  <view id="top" viewBox="2200 0 1000 100" preserveAspectRatio="none"/>
  <path id="side-edge" d="${side}"/>
  <path id="bottom-edge" d="${bottom}"/>
  <path id="top-edge" d="${top}"/>
</svg>
`;
}

// Each <view> becomes a standalone SVG: the view's viewBox + every drawing element of the file (whatever lies outside
// the viewBox is clipped away). Root attributes are written with single quotes and a data-view marker (the layout
// check reads it from the computed mask); characters that break a CSS url("…") or a data: URI are percent-encoded.
const VIEWS = ['side', 'bottom', 'top'];
const enc = (t) => t.replace(/[%#<>"{}\\\n\r\t]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'));
export function cssFromSvg(svgText) {
  const text = svgText.replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '').replace(/<\?xml[^>]*\?>/g, '');
  const open = text.match(/<svg\b[^>]*>/), close = text.lastIndexOf('</svg>');
  if (!open || close < 0) throw new Error('shape-why-edge.svg: no <svg> root');
  let body = text.slice(open.index + open[0].length, close);
  const boxes = {};
  for (const id of VIEWS) {
    const v = body.match(new RegExp(`<view\\b[^>]*\\bid=["']${id}["'][^>]*>`));
    const vb = v && v[0].match(/viewBox=["']([^"']+)["']/);
    if (!vb) throw new Error(`shape-why-edge.svg: <view id="${id}" viewBox="…"> missing (keep the view ids side, bottom, top)`);
    boxes[id] = vb[1].trim().replace(/[\s,]+/g, ' ');
  }
  body = body.replace(/<view\b[^>]*\/>/g, '').replace(/<view\b[^>]*>\s*<\/view>/g, '').replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim();
  if (/(fill|stroke|stop-color|flood-color|color)\s*(=\s*["']|:\s*)#/i.test(body)) throw new Error('shape-why-edge.svg: hex colour found; use black (photo shows) or leave unfilled (hex lives only in primitives.css)');
  const xlink = /xlink:/.test(body) ? " xmlns:xlink='http://www.w3.org/1999/xlink'" : '';
  const uri = (id) => `url("data:image/svg+xml,${enc(`<svg xmlns='http://www.w3.org/2000/svg'${xlink} data-view='${id}' viewBox='${boxes[id]}' preserveAspectRatio='none'>${body}</svg>`)}")`;
  return `/* GENERATED by for-claude/scripts/make-why-edge.mjs from assets/img/shape-why-edge.svg. Do not edit by hand.
   Regenerate: node for-claude/scripts/make-why-edge.mjs   (or --from-svg to keep a hand-made SVG and rebuild only this file)
   Task 7J (MASTER §5.2.2): the Why photo edge masks as data: URIs, so they also work when index.html is opened by
   double-click (file://), where Chrome blocks mask images from other files. One standalone SVG per <view> of the file. */
:root {
${VIEWS.map((id) => `  --why-edge-${id}: ${uri(id)};`).join('\n')}
}
`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
  const svgPath = join(root, 'assets', 'img', 'shape-why-edge.svg');
  const cssPath = join(root, 'assets', 'css', 'why-edge-data.css');
  let svg;
  if (process.argv.includes('--from-svg')) {
    svg = readFileSync(svgPath, 'utf8');
    console.log(`read ${svgPath} (kept as it is)`);
  } else {
    svg = buildSvg();
    writeFileSync(svgPath, svg);
    console.log(`wrote ${svgPath} (${svg.length} bytes)`);
  }
  const css = cssFromSvg(svg);
  writeFileSync(cssPath, css);
  console.log(`wrote ${cssPath} (${css.length} bytes)`);
}
