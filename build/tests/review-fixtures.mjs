// TEST DATA ONLY (Task 6): invented texts for the tests and the fixture sites of the layout check. Nobody wrote these reviews.
// Never copy any of this into content/.
import { mkdtempSync, cpSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));

export const review = (over = {}) => ({
  id: 'r1', source: 'google', initial: 'ท', rating: 5, recommends: false, date: null, service: null, lang: 'th',
  text: 'ข้อความทดสอบ', home: null, approved: { th: false, en: false }, ...over,
});

// Six test reviews: long, short, medium, with line breaks, 4 stars with a date, English. The first three are on the home.
export const SIX = [
  review({ id: 'fx-long', initial: 'A', service: 'braces', home: 1, text: 'ข้อความทดสอบยาว ใช้ดูว่าการ์ดใหญ่ตัดข้อความอย่างไร '.repeat(6).trim() }),
  review({ id: 'fx-short', source: 'facebook', initial: 'ข', rating: null, recommends: true, date: '2020-03', home: 2, text: 'ข้อความทดสอบสั้น' }),
  review({ id: 'fx-medium', initial: 'C', home: 3, text: 'ข้อความทดสอบยาวปานกลาง ใช้ดูการ์ดเล็ก ข้อความทดสอบยาวปานกลาง ใช้ดูการ์ดเล็ก' }),
  review({ id: 'fx-lines', initial: 'ง', text: 'บรรทัดทดสอบที่หนึ่ง😊\nบรรทัดทดสอบที่สอง <b>&\nบรรทัดทดสอบที่สาม' }),
  review({ id: 'fx-four', initial: 'จ', rating: 4, date: '2024-06', text: 'ข้อความทดสอบสี่ดาว' }),
  review({ id: 'fx-english', initial: 'F', lang: 'en', service: 'general-dentistry', text: 'Test text in English.\nSecond test line.' }),
];

// A copy of content/ with these reviews.
export function contentWithReviews(reviews) {
  const dir = mkdtempSync(join(tmpdir(), 'dente-review-content-'));
  cpSync(join(ROOT, 'content'), dir, { recursive: true });
  writeFileSync(join(dir, 'reviews.json'), JSON.stringify(reviews));
  return dir;
}
