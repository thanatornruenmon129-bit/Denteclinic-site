// Dates for promotions (Phase 1 build engine). Node built-ins only.
// Dates are ISO YYYY-MM-DD; the clinic's day is Asia/Bangkok; start and end are inclusive.
// Month names come from fixed tables (no locale data); Intl is used only for the Bangkok date.

const TH_MONTHS = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const BANGKOK = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Bangkok',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function todayBangkok(now) {
  const parts = {};
  for (const p of BANGKOK.formatToParts(now)) parts[p.type] = p.value;
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function isPromoActive(promo, today) {
  if (promo.start && today < promo.start) return false;
  if (promo.end && today > promo.end) return false;
  return true;
}

// Task 6: the month of a review, "YYYY-MM" → "มีนาคม 2563" / "March 2020".
export function formatMonth(ym, lang) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) throw new Error(`Not a month (YYYY-MM): ${ym}`);
  return formatDate(`${ym}-01`, lang).replace(/^1 /, '');
}

export function formatDate(iso, lang) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const month = m ? Number(m[2]) : 0;
  const day = m ? Number(m[3]) : 0;
  if (!m || month < 1 || month > 12 || day < 1 || day > 31) {
    throw new Error(`Not an ISO date (YYYY-MM-DD): ${iso}`);
  }
  const year = Number(m[1]);
  if (lang === 'th') return `${day} ${TH_MONTHS[month - 1]} ${year + 543}`;
  if (lang === 'en') return `${day} ${EN_MONTHS[month - 1]} ${year}`;
  throw new Error(`Unknown language: ${lang}`);
}
