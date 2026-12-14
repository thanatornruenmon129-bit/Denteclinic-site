// Pages registry (Phase 1 build engine). Task 1 registers only the home page.
// id: page name (matches nav.json "page" and clinic.json "en_pages");
// path: Thai site path (English lives under /en/); template: templates/pages/<template>.html;
// title_key: the nav label used as the page title (th.json / en.json "nav").

export const pages = [{ id: 'home', path: '/', template: 'home', title_key: 'home' }];
