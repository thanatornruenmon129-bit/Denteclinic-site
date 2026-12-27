// TEST DATA ONLY (Task 10): a release of the WHOLE site: every page approved in a copy of content/, a fixture address, invented
// dentists and promotions. The clinic has approved none of this: never copy an approval or the address into content/.
import { build } from '../build.mjs';
import { approvedContent } from './english-fixtures.mjs';
import { releaseAssets } from './release-fixtures.mjs';
import { REVIEWER, privateWithReviewer } from './article-fixtures.mjs';
import { FOUR } from './promo-fixtures.mjs';

const ok = { th: true, en: false };

// english: false = only Thai is approved; more(edit): last changes to the copy, as in approvedContent; pictures: releaseAssets.
// Task 11: with the real templates (before: a copy without its placeholder markers) and test pictures in place of the AI ones.
export function wholeSite({ outDir, english = true, siteUrl, more = () => {}, pictures, ...opts }) {
  const contentDir = approvedContent({
    english,
    ...(siteUrl === undefined ? {} : { siteUrl }),
    more: (edit) => {
      edit('about', (a) => ({ ...a, approved: ok }));
      edit('articles', (list) => list.map((a, i) => ({ ...a, image: `article-fixture-${i + 1}`, approved: ok, reviewer: REVIEWER.id, reviewed: '2026-12-20' })));
      edit('faq', (f) => ({ ...f, reviewer: REVIEWER.id }));
      edit('promotions', () => FOUR.map((p, i) => ({ ...p, image: `promo-fixture-${i + 1}`, price: p.price ?? { th: '3,456 บาท', en: null }, approval_ref: 'TEST-1/2642', approved: ok })));
      more(edit);
    },
  });
  return build({ mode: 'release', outDir, contentDir, assetsDir: releaseAssets(pictures), privateDir: privateWithReviewer({ approved: true }), ...opts });
}
