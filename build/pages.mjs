// Pages registry (Phase 1 build engine). Task 1 registered the home page; Task 2a gives it its full Thai body.
// id: page name (matches nav.json "page" and clinic.json "en_pages");
// path: Thai site path (English lives under /en/); template: templates/pages/<template>.html;
// template_by_lang (optional): a different template for one language. Task 2a: the English home keeps the
//   Task 1 stub body (home-en) until Task 9, because the home sample content is Thai;
// title_key: the nav label used as the page title (th.json / en.json "nav").
// Section partials of a page live in templates/pages/<template>/ and are included as {{> <template>/<name>}}.

export const pages = [{ id: 'home', path: '/', template: 'home', template_by_lang: { en: 'home-en' }, title_key: 'home' }];

export const templateFor = (page, lang) => page.template_by_lang?.[lang] ?? page.template;
