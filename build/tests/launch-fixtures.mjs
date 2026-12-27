// TEST DATA ONLY (Task 11): the least that can be released, with the REAL templates: a finished privacy page, the fixture address,
// LINE confirmed, a drawn test picture in the hero and one service. Everything else stays as it is in content/: not confirmed.
// The clinic has approved none of this: never copy an approval or the address into content/.
import { build } from '../build.mjs';
import { editJson, finishPrivacy, releaseAssets } from './release-fixtures.mjs';
import { privateWithReviewer } from './article-fixtures.mjs';

export const LEAST_SERVICE = 'general-dentistry';

export function leastRelease({ outDir, more = () => {}, pictures, ...opts }) {
  const contentDir = finishPrivacy();
  editJson(contentDir, 'services', (list) => list.map((s) => ({ ...s, approved: { th: s.id === LEAST_SERVICE, en: false } })));
  more((name, change) => editJson(contentDir, name, change));
  return build({ mode: 'release', outDir, contentDir, assetsDir: releaseAssets(pictures), privateDir: privateWithReviewer(), ...opts });
}
