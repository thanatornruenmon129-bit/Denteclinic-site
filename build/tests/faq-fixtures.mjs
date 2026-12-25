// TEST DATA ONLY (Task 8b): invented questions, categories and reviewer for the tests and the fixture sites of the layout check.
// Nobody wrote or reviewed these texts and no such dentist exists. Never copy any of this into content/.
const t = (th) => ({ th, en: null });

export const question = (over = {}) => ({
  id: 'q1', category: 'fx-general', service: null, home: null, source: 'client',
  question: t('คำถามทดสอบ'), answer: t('คำตอบทดสอบ <b>&'), approved: { th: false, en: false }, ...over,
});

export const CATEGORIES = [
  { id: 'fx-general', title: t('หมวดทดสอบหนึ่ง') },
  { id: 'fx-empty', title: t('หมวดทดสอบที่ว่าง') },
  { id: 'emergency', title: t('หมวดทดสอบฉุกเฉิน') },
];

// A whole faq.json. The reviewer is dentist-3, whose invented name comes from privateWithReviewer() of article-fixtures.mjs.
export const faqFile = (questions, over = {}) => ({ categories: CATEGORIES, reviewer: 'dentist-3', reviewed: null, questions, ...over });

// One category empty; braces has 5 questions, whitening 1, every other service none; three stand on the home, not in file order.
export const NINE = [
  question({ id: 'fx-braces-1', service: 'braces', home: 2, question: t('คำถามทดสอบจัดฟันหนึ่ง') }),
  question({ id: 'fx-braces-2', service: 'braces', question: t('คำถามทดสอบจัดฟันสอง') }),
  question({ id: 'fx-plain', home: 3, question: t('คำถามทดสอบไม่มีบริการ') }),
  question({ id: 'fx-braces-3', service: 'braces', question: t('คำถามทดสอบจัดฟันสาม') }),
  question({ id: 'fx-braces-4', service: 'braces', question: t('คำถามทดสอบจัดฟันสี่') }),
  question({ id: 'fx-braces-5', service: 'braces', question: t('คำถามทดสอบจัดฟันห้า') }),
  question({ id: 'fx-urgent-1', category: 'emergency', home: 1, question: t('คำถามทดสอบฉุกเฉินหนึ่ง') }),
  question({ id: 'fx-white', category: 'emergency', service: 'whitening', question: t('คำถามทดสอบฟอกสีฟัน') }),
  question({ id: 'fx-urgent-2', category: 'emergency', question: t('คำถามทดสอบฉุกเฉินสอง') }),
];
