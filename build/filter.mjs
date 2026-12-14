// What is published per build mode and language (Phase 1 build engine). Node built-ins only.
// Both modes: items before their start date (not-started) or after their end date (expired)
// are skipped; dates are inclusive. Release: only items approved for `lang` and not placeholders.
// Preview: unapproved and placeholder items are kept with `_preview: true`, so the layout
// shows the "ตัวอย่าง" badge.

import { isPromoActive } from './promos.mjs';

const MODES = new Set(['preview', 'release']);
const LANGS = new Set(['th', 'en']);

export function filterForMode(items, opts) {
  const { mode, lang, today } = opts;
  if (!MODES.has(mode)) throw new Error(`filterForMode: unknown mode: ${mode}`);
  if (!LANGS.has(lang)) throw new Error(`filterForMode: unknown lang: ${lang}`);

  const published = [];
  const skipped = [];
  for (const item of items) {
    if (item.start && today < item.start) {
      skipped.push({ id: item.id, reason: 'not-started' });
      continue;
    }
    if (!isPromoActive(item, today)) {
      skipped.push({ id: item.id, reason: 'expired' });
      continue;
    }
    const approved = item.approved?.[lang] === true;
    const placeholder = item.placeholder === true;
    if (mode === 'release') {
      if (placeholder) skipped.push({ id: item.id, reason: 'placeholder' });
      else if (!approved) skipped.push({ id: item.id, reason: 'unapproved' });
      else published.push({ ...item });
      continue;
    }
    published.push(placeholder || !approved ? { ...item, _preview: true } : { ...item });
  }
  return { published, skipped };
}
