// TEST DATA ONLY (Task 5): invented promotions for the tests and the fixture sites of the layout check. Never copy any of
// this into content/. The end dates are far away, so a fixture site never runs out by itself.
import { mkdtempSync, cpSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const t = (th) => ({ th, en: null });

export const promo = (over = {}) => ({
  id: 'p1', service: null, title: t('โปรทดสอบ'), price: null, condition: null, includes: null, excludes: null, not_with: null,
  terms: null, start: null, end: null, image: null, featured: false, approval_ref: null, approved: { th: false, en: false }, ...over,
});

// Four promotions with the sample titles of the Phase 0 carousel; the ends are one day apart (2099-12-28 … 31).
export const FOUR = [
  promo({
    id: 'fx-implant', service: 'dental-implants', title: t('รากฟันเทียม'), price: t('1,234 บาท'), condition: t('เงื่อนไขทดสอบ หลังตรวจประเมิน'),
    includes: t('รายการทดสอบ ก'), excludes: t('รายการทดสอบ ข'), not_with: t('โปรทดสอบอื่น'),
    terms: { th: ['ข้อทดสอบที่หนึ่ง', 'ข้อทดสอบที่สอง'], en: null }, start: '2026-01-01', end: '2099-12-28', image: 'promo-implant', featured: true, approval_ref: 'TEST-1/2642',
  }),
  promo({ id: 'fx-kids', service: 'pediatric-dentistry', title: t('โปรแกรมฟันเด็ก'), condition: t('เงื่อนไขทดสอบ'), end: '2099-12-29', image: 'promo-kids' }),
  promo({ id: 'fx-braces', service: 'braces', title: t('จัดฟัน'), price: t('2,345 บาท'), condition: t('เงื่อนไขทดสอบ'), end: '2099-12-30', image: 'promo-braces' }),
  promo({ id: 'fx-whitening', service: 'whitening', title: t('ฟอกสีฟัน'), condition: t('เงื่อนไขทดสอบ'), end: '2099-12-31', image: 'promo-whitening' }),
];

// A copy of content/ with these promotions; edit(name, change) changes one more file.
export function contentWithPromos(promotions, edits = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'dente-promo-content-'));
  cpSync(join(ROOT, 'content'), dir, { recursive: true });
  writeFileSync(join(dir, 'promotions.json'), JSON.stringify(promotions));
  for (const [name, change] of Object.entries(edits)) {
    const file = join(dir, `${name}.json`);
    const data = JSON.parse(readFileSync(file, 'utf8'));
    writeFileSync(file, JSON.stringify(change(data) ?? data));
  }
  return dir;
}
