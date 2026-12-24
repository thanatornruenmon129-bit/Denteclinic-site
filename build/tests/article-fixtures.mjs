// TEST DATA ONLY (Task 7): invented articles, questions and reviewer for the tests and the fixture sites of the layout check.
// Nobody wrote or reviewed these texts and no such dentist exists. Never copy any of this into content/.
import { mkdtempSync, cpSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const t = (th) => ({ th, en: null });
const OK = { th: true, en: false };

export const REVIEWER = { id: 'dentist-3', name: 'ทพญ.ทดสอบ สมมุติสาม', licence_no: 'ท.90003' };

export const article = (over = {}) => ({
  id: 'fx-one', image: 'article-brushing', title: t('บทความทดสอบที่หนึ่ง'), lead: t('ย่อหน้าเปิดของบทความทดสอบ <b>&'),
  sections: [
    { heading: t('หัวข้อทดสอบหนึ่ง'), paragraphs: t(['ย่อหน้าทดสอบหนึ่ง', 'ย่อหน้าทดสอบสอง']), list: null },
    { heading: t('หัวข้อทดสอบสอง'), paragraphs: t(['ย่อหน้าทดสอบสาม']), list: t(['ข้อทดสอบหนึ่ง', 'ข้อทดสอบสอง']) },
  ],
  service: 'whitening', sources: [{ name: 'Test source: one', url: 'https://example.org/one' }],
  reviewer: null, reviewed: null, approved: { th: false, en: false }, ...over,
});

// Three test articles: the first one reviewed by the invented dentist.
export const THREE = [
  article({ reviewer: REVIEWER.id, reviewed: '2026-12-20' }),
  article({ id: 'fx-two', image: 'article-whitening', title: t('บทความทดสอบที่สอง ชื่อยาวขึ้นอีกหน่อย') }),
  article({ id: 'fx-three', image: 'article-kids', title: t('บทความทดสอบที่สาม') }),
];

export const question = (over = {}) => ({
  id: 'q1', question: t('คำถามทดสอบ'), answer: t('คำตอบทดสอบ <b>&'), link: null, approved: { th: false, en: false }, ...over,
});

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

// A copy of content/ with these lists (a list left out keeps the real one), and changes to clinic.json. With test articles the
// real questions lose their links to real articles, which are not there any more (an unknown id stops the build).
export function contentWithArticles({ articles, faq, reviews, clinic }) {
  const dir = mkdtempSync(join(tmpdir(), 'dente-article-content-'));
  cpSync(join(ROOT, 'content'), dir, { recursive: true });
  if (articles && !faq) faq = readJson(join(dir, 'faq.json')).map((q) => (q.link?.article ? { ...q, link: null } : q));
  for (const [name, list] of Object.entries({ articles, faq, reviews })) if (list) writeFileSync(join(dir, `${name}.json`), JSON.stringify(list));
  if (clinic) writeFileSync(join(dir, 'clinic.json'), JSON.stringify({ ...readJson(join(dir, 'clinic.json')), ...clinic }));
  return dir;
}

// A private folder with seven invented dentists, without photos.
export function privateWithReviewer({ approved = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'dente-article-private-'));
  writeFileSync(join(dir, 'dentists.json'), JSON.stringify(Array.from({ length: 7 }, (_, i) => ({
    id: `dentist-${i + 1}`, name: t(i === 2 ? REVIEWER.name : `ทพ.สมมุติ คนที่${i + 1}`), licence_no: `ท.9000${i + 1}`, qualification: null, photo: null,
    approved: approved ? OK : { th: false, en: false },
  }))));
  return dir;
}
