// TEST DATA ONLY (Task 10): a release of the WHOLE site: every page approved in a copy of content/, a fixture address, invented
// dentists and promotions. The clinic has approved none of this: never copy an approval or the address into content/.
import { build } from '../build.mjs';
import { approvedContent, templatesWithoutMarkers } from './english-fixtures.mjs';
import { REVIEWER, privateWithReviewer } from './article-fixtures.mjs';
import { FOUR } from './promo-fixtures.mjs';

const ok = { th: true, en: false };

// english: false = only Thai is approved; more(edit): last changes to the copy, as in approvedContent
export function wholeSite({ outDir, english = true, siteUrl, more = () => {}, ...opts }) {
  const contentDir = approvedContent({
    english,
    ...(siteUrl === undefined ? {} : { siteUrl }),
    more: (edit) => {
      edit('about', (a) => ({ ...a, approved: ok, kids_photo_approved: true }));
      edit('articles', (list) => list.map((a) => ({ ...a, approved: ok, reviewer: REVIEWER.id, reviewed: '2026-12-20' })));
      edit('faq', (f) => ({ ...f, reviewer: REVIEWER.id }));
      edit('promotions', () => FOUR.map((p) => ({ ...p, price: p.price ?? { th: '3,456 บาท', en: null }, approved: ok })));
      more(edit);
    },
  });
  return build({ mode: 'release', outDir, contentDir, templatesDir: templatesWithoutMarkers(), privateDir: privateWithReviewer({ approved: true }), ...opts });
}
