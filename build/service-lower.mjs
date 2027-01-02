// P2-A10 (from P2-A9): what the lower part of a service page in the toy-model style needs beside its texts: which picture stands beside which entry,
// line breaks, the aftercare drawings. Used by braces-lower.mjs and toy-pages.mjs. No texts here: they come from content/.
import { keepPhrases } from './units.mjs';

// A picture says what its entry says, so it stands only beside an entry with that meaning, each once; any other entry shows its text alone.
export const drawn = (pictures, texts) => { const free = [...pictures]; return texts.map((text) => { const at = free.findIndex((d) => d.for.test(text)); return at < 0 ? null : free.splice(at, 1)[0]; }); };

// Phrases a browser cuts in two at the end of a line, in the parts every service page has; each page adds its own.
export const COMMON_PHRASES = [
  'ค่าใช้จ่ายและเวลา', 'ค่าใช้จ่าย', 'ได้ทาง LINE', 'หรือโทร',
  // the notice at the end
  'ไม่ใช่การวินิจฉัย', 'หรือการรักษา', 'ผลการรักษา', 'ขึ้นอยู่กับ', 'แต่ละบุคคล', 'กรุณาปรึกษาทันตแพทย์', 'เพื่อรับการตรวจ', 'และคำแนะนำ', 'คำแนะนำ', 'ที่เหมาะสม',
  'การรักษา', 'เครื่องมือ', 'ทันตแพทย์',
];
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// → { html: for a text that is markup already, text: for a plain text (null stays null) }
export function wholePhrases(phrases) {
  const html = keepPhrases(phrases);
  return { html, text: (t) => (t ? html(esc(t)) : null) };
}

// look: { suits: [{ file, for, width, height, spot? }], aftercare: [{ icon, for }], whole }. ui: the texts of the page's language.
export function serviceLower(s, look, { icons, asset, ui, cost, css = '' }) {
  const { whole } = look, suits = s.suits ?? [], steps = s.steps ?? [], care = s.aftercare ?? [];
  const suitPictures = drawn(look.suits, suits), careDrawings = drawn(look.aftercare, care);
  return {
    css,
    subtitle_html: whole(s.subtitle),               // stands in the header
    suits_n: suits.length,
    suits: suits.map((text, i) => { const d = suitPictures[i]; return { text_html: whole(text), tear: i % 2 ? 'end' : 'side', picture: d && { src: asset(`img/${d.file}.webp`), width: d.width, height: d.height, spot: d.spot ?? 'wide' } }; }),
    steps_n: steps.length,
    steps: steps.map((text, i) => ({ n: i + 1, text_html: whole(text) })),
    feel_html: whole(s.feel),
    hygiene_html: whole(s.hygiene),
    hygiene_icon_html: icons?.get('aftercare-clean') ?? '',
    aftercare_icons: careDrawings.some(Boolean),
    aftercare: care.map((text, i) => ({ text_html: whole(text), icon_html: careDrawings[i] ? icons?.get(careDrawings[i].icon) ?? '' : '' })),
    cost_title_html: whole(ui.service?.cost),
    cost: (cost.length ? cost : [ui.service?.cost_ask]).map(whole),   // facts the clinic has approved, else one neutral line, never a number (MASTER §8.1)
    disclaimer_html: whole(ui.disclaimer),
  };
}
