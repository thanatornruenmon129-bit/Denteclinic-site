// Pages registry (Phase 1 build engine). Task 1 registered the home page; Task 2a gives it its full Thai body;
// Task 3a adds the services list and one page per service.
// id: page name (matches nav.json "page" and clinic.json "en_pages");
// path: Thai site path (English lives under /en/); template: templates/pages/<template>.html;
// template_by_lang (optional): a different template for one language. Task 2a: the English home keeps the
//   Task 1 stub body (home-en) until Task 9, because the home sample content is Thai;
// title_key: the nav label used as the page title (th.json / en.json "nav").
// Task 3a:
// collection (optional): the page expands to one page per published item of that content list, at
//   <path><item id>/, titled with the item's name (an article: its title); its instances are named "<id>:<item id>".
// needs (optional): the page is built only when that content list has at least one published item;
//   needs_why (optional): the reason printed when it has none.
// nav_parent (optional): the nav item of that page is aria-current on this page too.
// langs (optional): the languages the page is built in (default: all); later: why the other languages wait.
// Section partials of a page live in templates/pages/<template>/ and are included as {{> <template>/<name>}}.

export const NOT_FOUND_PATH = '/404.html';
const SERVICES_LATER = 'services English pages: Task 9';

export const pages = [
  { id: 'home', path: '/', template: 'home', template_by_lang: { en: 'home-en' }, title_key: 'home' },
  { id: 'services', path: '/services/', template: 'services', title_key: 'services', needs: 'services', langs: ['th'], later: SERVICES_LATER },
  { id: 'service', path: '/services/', template: 'service', collection: 'services', nav_parent: 'services', langs: ['th'], later: SERVICES_LATER },
  // Task 4a: Thai only (client answer 2026-11-29). Its title and h1 are th.json "dentists.title".
  { id: 'dentists', path: '/dentists/', template: 'dentists', title_key: 'dentists', needs: 'dentists', langs: ['th'], later: 'Thai only' },
  // Task 4b: Thai only. All its copy, its title and its one approval are in content/about.json.
  { id: 'about', path: '/about/', template: 'about', title_key: 'about', needs: 'about', needs_why: 'content/about.json is not approved', langs: ['th'], later: 'Thai only' },
  // Task 5: always built (no "needs"): with no active promotion it shows its empty state.
  { id: 'promotions', path: '/promotions/', template: 'promotions', title_key: 'promotions', langs: ['th'], later: 'Thai only' },
  // Task 6: built when at least one review is published.
  { id: 'reviews', path: '/reviews/', template: 'reviews', title_key: 'reviews', needs: 'reviews', langs: ['th'], later: 'Thai only' },
  // Task 7: the list with at least one published article, and one page per article.
  { id: 'articles', path: '/articles/', template: 'articles', title_key: 'articles', needs: 'articles', langs: ['th'], later: 'Thai only' },
  { id: 'article', path: '/articles/', template: 'article', collection: 'articles', nav_parent: 'articles', langs: ['th'], later: 'Thai only' },
  // Task 8b: every published question by category; not built without one.
  { id: 'faq', path: '/faq/', template: 'faq', title_key: 'faq', needs: 'faq', needs_why: 'no published question', langs: ['th'], later: 'Thai only' },
  // Task 8: always built. Its title is th.json "contact.title".
  { id: 'contact', path: '/contact/', template: 'contact', title_key: 'contact', langs: ['th'], later: 'contact English page: Task 9' },
  // Task 8: always built; a release also needs it approved and complete (build.mjs). Its title is in content/privacy.json.
  { id: 'privacy', path: '/privacy/', template: 'privacy', title_key: 'privacy', langs: ['th'], later: 'Thai only' },
  // Task 8: the host's error page, a file at the top of the output. The only page with root-absolute URLs and noindex.
  // Its title is th.json "not_found.title".
  { id: 'not_found', path: NOT_FOUND_PATH, template: '404', title_key: 'not_found', langs: ['th'], later: 'Thai only' },
];

export const templateFor = (page, lang) => page.template_by_lang?.[lang] ?? page.template;

// The pages of one language: page definitions expanded over the published items (published: list name → items
// already filtered and flattened for this language). Returns the instances and, per left-out page, why.
export function pageInstances(pageList, lang, published) {
  const instances = [];
  const leftOut = [];
  for (const page of pageList) {
    if (page.langs && !page.langs.includes(lang)) {
      leftOut.push({ id: page.id, why: page.later ?? `not built in ${lang}` });
      continue;
    }
    if (page.needs && !(published[page.needs]?.length > 0)) {
      leftOut.push({ id: page.id, why: page.needs_why ?? `no published ${page.needs.replace(/s$/, '')}` });
      continue;
    }
    if (!page.collection) {
      instances.push(page);
      continue;
    }
    for (const item of published[page.collection] ?? []) {
      instances.push({ ...page, id: `${page.id}:${item.id}`, path: `${page.path}${item.id}/`, title: item.name ?? item.title, item });
    }
  }
  return { instances, leftOut };
}
