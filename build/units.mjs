// No-break units for facts (Phase 1 build engine, amendment 19). Node built-ins only.
// The Phase 0 P1-A1 fix keeps a phone number and a time range on one line with
// span.nowrap / span.nobreak. Generating them here from structured data means a data
// edit can never bring back a split "09.00–17.00 น." or phone number.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (v) => String(v).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);

export function phoneHtml(phone) {
  return `<a class="nowrap" href="${esc(phone.tel)}">${esc(phone.display)}</a>`;
}

// A title of several phrases (Task 3b, service page h1): each phrase is one span.nowrap, so a line never breaks inside
// a word of it, "(ขูด|หินปูน"; a phrase wider than its line still wraps (base.css). One phrase stays plain text.
export function phrasesHtml(text) {
  const parts = String(text).split(/(?<!(?:^| )\+) /);   // Task 4a: a lone "+" stays with the phrase after it
  return parts.length === 1 ? esc(text) : parts.map((p) => `<span class="nowrap">${esc(p)}</span>`).join(' ');
}

// Running text (Task 4b): each listed word is one span.nobreak, because the browser's Thai line breaking splits some
// compounds ("แพ้|ยา"). The words are hand-written data (about.json "keep_together"); the text itself never changes.
export function keepTogether(text, words) {
  return words.reduce((html, word) => html.replaceAll(esc(word), `<span class="nobreak">${esc(word)}</span>`), esc(text));
}

// Task 11: Thai words the browser cut in two at the end of a line somewhere on the site ("ฟลู|ออไรด์", "กรอก|ระดูก", "ราช|นิคม"),
// kept whole on every page. Only single words; between words a line may always break. Text only: never a tag, comment, script or
// drawing, and nothing in a link or button (many are flex boxes, where each span would become a part with a gap),
// nor in the page title (its units are set by hand, and at 200 % text on a small phone one word can be wider than the screen). To find new ones: for-claude/scripts/p1-a19-breaks.playwright.js.
export const KEEP_WORDS = ['ฟลูออไรด์', 'รีเทนเนอร์', 'ขากรรไกร', 'กระดูก', 'ทันตกรรม', 'โรงพยาบาล', 'เจ้าหน้าที่', 'เครื่องมือ',
  'ราชนิคม', 'เหมาะสม', 'หลีกเลี่ยง', 'ต่อเนื่อง', 'ร่วมมือ', 'ร้องเรียน', 'ล่วงหน้า', 'สูญเสีย', 'แข็งแรง', 'เท่าไหร่', 'อ้าปาก', 'น่ารัก', 'ดูแล', 'ยาชา', 'นครศรีธรรมราช'];
const KEEP = new RegExp(`<!--[\\s\\S]*?-->|<(script|style|svg|a|button|h1)\\b[\\s\\S]*?</\\1>|<span class="nobreak">[^<]*</span>|<[^>]+>|(${KEEP_WORDS.join('|')})`, 'g');
export function keepWords(html) {
  const at = Math.max(0, html.indexOf('<body'));   // the head has no lines; a fragment has no head
  if (!at && html.startsWith('<head')) return html;
  return html.slice(0, at) + html.slice(at).replace(KEEP, (m, _, word) => (word ? `<span class="nobreak">${word}</span>` : m));
}

// P2-A8, P2-A9: phrases kept whole on one page; each such page has a list of its own (kids-care.mjs, braces-lower.mjs). The text stays as it is, only
// the break is moved. The first phrase that fits wins, so a longer one stands before its parts. The result takes a text that is markup already:
// tags and what is kept together before stay as they are.
export function keepPhrases(phrases) {
  const whole = new RegExp(`<span class="nobreak">[^<]*</span>|<[^>]+>|(${phrases.map((p) => p.replace('?', '\\?')).join('|')})`, 'g');
  return (html) => html.replace(whole, (m, phrase) => (phrase ? `<span class="nobreak">${phrase}</span>` : m));
}

function hhmm(value, lang) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value));
  if (!m) throw new Error(`Opening hours: ${JSON.stringify(value)} must be a time in HH:MM form, e.g. "09:00"`);
  return lang === 'th' ? `${m[1]}.${m[2]}` : `${m[1] % 12 || 12}:${m[2]} ${m[1] < 12 ? 'am' : 'pm'}`;
}

// th: "09.00–17.00 น." (Phase 0 form); en: "9:00 am–5:00 pm" (12-hour, Task 9).
// The plain text is what the Phase 0 contact table prints (its cell is narrow enough to need no unit).
export function timeRangeText(open, close, lang) {
  return `${hhmm(open, lang)}–${hhmm(close, lang)}${lang === 'th' ? ' น.' : ''}`;
}

export function timeRangeHtml(open, close, lang) {
  return `<span class="nobreak">${timeRangeText(open, close, lang)}</span>`;
}

// Day labels (Task 2a). Thai has no spaces between words, so the units are hand-written data
// (clinic.json hours[].units_th; no segmentation library): a list of groups, each a list of words.
// Groups are separated by a space. Inside a group the first word joins the text before it and every
// later word is one span.nobreak (one Thai word held whole at large text, MASTER v1.21 §4.2.3).
const groupHtml = (words) => esc(words[0]) + words.slice(1).map((w) => `<span class="nobreak">${esc(w)}</span>`).join('');

// Contact table: each group is also one span.nowrap ("เสาร์–อาทิตย์" | "และวันหยุดนักขัตฤกษ์").
export function daysHtml(groups) {
  return groups.map((g) => `<span class="nowrap">${groupHtml(g)}</span>`).join(' ');
}

// Hero (short labels): the groups are not wrapped.
export function daysShortHtml(groups) {
  return groups.map(groupHtml).join(' ');
}
