// P2-A8: what the page /services/pediatric-dentistry/ needs beside its texts: which child stands beside which entry, the drawings of the
// steps, the pictures of the girl. No texts here: they come from content/ (services.json, th.json).

// The child with the aching cheek stands beside the entry about pain, the one who brushes beside the one for parents (the picture shows the
// child who is cared for); entries that name neither get the next free child. Up to five entries have a child of their own.
const CHILDREN = [
  { file: 'kids-care-hat', for: /ครั้งแรก|first/i },
  { file: 'kids-care-dungarees', for: /ปวด|ผุ|ache|decay|pain/i },
  { file: 'kids-care-bow', for: /ผู้ปกครอง|พ่อแม่|parent/i },
  { file: 'kids-care-stripes', for: null },
  { file: 'kids-care-hat-sits', for: null },
];
const STEPS = ['step-card', 'step-exam', 'step-decide', 'pediatric', 'step-calendar'];
// the poses in the order of the presses; the page opens with the last one
export const POSES = ['cheer', 'brush', 'star', 'sit', 'shy', 'wave'];

// Words a browser cuts in two at the end of a line on this page. The text stays as it is; only the break is moved (as KEEP_WORDS in units.mjs).
const WHOLE = /บอกทันตแพทย์ได้|ทันตแพทย์นัด|ทันตแพทย์|ช่วยลูก|แปรงฟันทุกวัน|การแปรงฟัน|แปรงฟัน|การรักษา|อยากรู้วิธี|ดูแลฟันลูก|หาหมอฟัน|หมอฟัน|ครั้งแรก|ปวดฟัน|ฟันผุ|หรือโทร/g;
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const whole = (t) => (t ? esc(t).replace(WHOLE, (w) => `<span class="nobreak">${w}</span>`) : null);

export function childrenFor(entries) {
  const free = [...CHILDREN], got = entries.map(() => null);
  entries.forEach((text, i) => { const at = free.findIndex((c) => c.for?.test(text)); if (at >= 0) [got[i]] = free.splice(at, 1); });
  return got.map((c, i) => (c ?? free.shift() ?? CHILDREN[i % CHILDREN.length]).file);
}

// ui: the texts of the page's language; thai: th.json, for the name of the button while the English one is missing (marked as Thai then)
export function kidsCare(s, { icons, asset, ui, thai, cost }) {
  const img = (name) => asset(`img/${name}.webp`), who = childrenFor(s.suits ?? []), named = ui.service?.kid_next;
  return {
    still: { src: img('kids-care-wave-640'), srcset: `${img('kids-care-wave-640')} 640w, ${img('kids-care-wave-1140')} 1140w` },
    poses: POSES.map((p) => img(p === 'wave' ? 'kids-care-wave-1140' : `kids-care-${p}`)).join(' '),
    press: ui.service?.kid_press ?? null,
    next: named ?? thai.service.kid_next,
    next_lang: named ? '' : ' lang="th"',
    suits_n: s.suits?.length ?? 0,
    suits: (s.suits ?? []).map((text, i) => ({ text_html: whole(text), picture: img(who[i]) })),
    steps_n: s.steps?.length ?? 0,
    steps: (s.steps ?? []).map((text, i) => ({ n: i + 1, text_html: whole(text), art_html: icons?.get(STEPS[i % STEPS.length]) ?? '', road: i < s.steps.length - 1 })),
    feel_html: whole(s.feel),
    hygiene_html: whole(s.hygiene),
    aftercare: (s.aftercare ?? []).map(whole),
    cost: (cost.length ? cost : [ui.service?.cost_ask]).map(whole),   // facts the clinic has approved, else one neutral line, never a number (MASTER §8.1)
    shy: img('kids-care-shy-bow'),
  };
}
