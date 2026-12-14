// No-break units for facts (Phase 1 build engine, amendment 19). Node built-ins only.
// The Phase 0 P1-A1 fix keeps a phone number and a time range on one line with
// span.nowrap / span.nobreak. Generating them here from structured data means a data
// edit can never bring back a split "09.00–17.00 น." or phone number.

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (v) => String(v).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);

export function phoneHtml(phone) {
  return `<a class="nowrap" href="${esc(phone.tel)}">${esc(phone.display)}</a>`;
}

function hhmm(value, sep) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(value));
  if (!m) throw new Error(`Opening hours: ${JSON.stringify(value)} must be a time in HH:MM form, e.g. "09:00"`);
  return `${m[1]}${sep}${m[2]}`;
}

// th: "09.00–17.00 น." (Phase 0 form); en: "09:00–17:00" (24-hour, as stored; wording is Task 9).
export function timeRangeHtml(open, close, lang) {
  const text = lang === 'th' ? `${hhmm(open, '.')}–${hhmm(close, '.')} น.` : `${hhmm(open, ':')}–${hhmm(close, ':')}`;
  return `<span class="nobreak">${text}</span>`;
}
