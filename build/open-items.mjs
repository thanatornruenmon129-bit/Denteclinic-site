// Task 11 (P1-A19): everything that is still open in the data, in one place. Node built-ins only.
// openItems(content, today) → [{ stops, out }]
//   stops  a release stops on it
//   out    what a release leaves out because of it, in plain English; null = nothing
// content: as loadContent gives it, with the private dentists when there are any. Only ids and numbers of dentists are used here,
// never a name, a licence number or a photo.
import { isBlank } from './lang.mjs';

// The AI picture of Phase 0: it carries the "ตัวอย่าง" badge whatever its flag says, so a release stops on it. A real photo gets
// a new name.
export const AI_HERO_IMAGES = new Set(['hero']);
export const heroPhotoReady = (photo) => photo.approved === true && !AI_HERO_IMAGES.has(photo.image);

const okTh = (x) => x.approved.th === true;

export function openItems(content, today) {
  const { clinic, about, services, dentists, reviews, articles, faq, promotions, en } = content;
  const items = [];
  const add = (open, item) => { if (open) items.push({ stops: false, out: null, ...item }); };
  const partOf = (list, name, rest = '') => {
    const n = list.filter((x) => !okTh(x)).length;
    return `${n} of ${list.length} ${name}${rest && n === list.length ? rest : ''}`;
  };

  add(!heroPhotoReady(clinic.hero_photo), { stops: true });
  add(!clinic.confirmed.hero_note, { out: 'the note under the booking button of the home ("replies in opening hours")' });
  add(!clinic.confirmed.chip_sterilise, { out: 'the small label about sterilised instruments on the home' });
  add(!clinic.confirmed.sso_no_upfront, { out: '"no advance payment", the second line of the social security badge on the home' });
  add(!clinic.confirmed.first_visit, { out: 'the "First visit" section of the home (three steps)' });
  add(!clinic.interior_photo_approved, { out: 'the reception photo, on the home and the contact page' });
  add(!about.kids_photo_approved, { out: 'the play corner photo, on the home and the about page (the text about the play corner stays)' });
  add(!services.every(okTh), { stops: !services.some(okTh), out: `${partOf(services, 'services')}, each with its own page` });
  add(!okTh(about), { out: 'the about page' });
  add(!dentists.every(okTh), { out: partOf(dentists, 'dentists', ', so the whole dentists page') });
  add(!reviews.every(okTh), { out: partOf(reviews, 'reviews', ', so the reviews page and the section on the home') });
  add(!articles.every(okTh), { out: partOf(articles, 'articles', ', so the articles page and the section on the home') });
  add(!faq.questions.every(okTh), { out: partOf(faq.questions, 'questions', ', so the questions page and the section on the home') });
  const waiting = promotions.filter((p) => !okTh(p) && (isBlank(p.end) || p.end >= today));
  add(waiting.length > 0, { out: `${waiting.length} promotion${waiting.length === 1 ? '' : 's'} that ${waiting.length === 1 ? 'has' : 'have'} not ended` });
  add(!en._approved, { out: 'the English pages' });
  return items;
}

export const leftOut = (content, today) => openItems(content, today).map((i) => i.out).filter(Boolean);
