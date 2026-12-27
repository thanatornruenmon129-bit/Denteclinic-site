// What search engines read (Task 10, P1-A18). Node built-ins only; pure functions.
// sitemapXml(urls), robotsTxt(siteUrl) → the two files of a release
// dentistData, breadcrumbData, faqData → JSON-LD objects; jsonLdHtml(object) → text that is safe inside a <script>
// Only confirmed facts from clinic.json. Never here: postcode, coordinates, price range, founding date (unknown), a review or a
// rating, and any dentist's name.

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const xml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export const sitemapXml = (urls) => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${xml(u)}</loc></url>\n`).join('')}</urlset>\n`;

export const robotsTxt = (siteUrl) => `User-agent: *\nAllow: /\n\nSitemap: ${new URL('/sitemap.xml', siteUrl).href}\n`;

// Every "<" is written as its JSON escape, so a text can never close the script element.
export const jsonLdHtml = (data) => JSON.stringify(data).replace(/</g, '\\u003c');

// The English day names of clinic.json as schema.org days: "Saturday–Sunday and public holidays". Another form is an error: wrong
// hours in a search result are worse than a build that stops.
export function openDays(text) {
  return String(text).split(/\s*,\s*|\s+and\s+/).flatMap((part) => {
    if (/^public holidays$/i.test(part)) return ['PublicHolidays'];
    const [from, to = from] = part.split(/\s*–\s*/).map((d) => DAYS.indexOf(d));
    if (from < 0 || to < 0 || part.split('–').length > 2) throw new Error(`Opening hours: cannot read the days "${text}" (clinic.json hours "days.en"; write e.g. "Monday–Friday and public holidays")`);
    return Array.from({ length: ((to - from + 7) % 7) + 1 }, (_, i) => DAYS[(from + i) % 7]);
  });
}

// street, district and province of the one address line; an address in another form stays whole
export function addressParts(text, lang) {
  const m = (lang === 'th' ? /^(.+?) (ต\.\S+ อ\.\S+) (\S+)$/ : /^([^,]+), (.+), ([^,]+)$/).exec(text);
  return m ? { streetAddress: m[1], addressLocality: m[2], addressRegion: m[3] } : { streetAddress: text };
}

const SCHEMA = { '@context': 'https://schema.org' };

// clinic: clinic.json as stored. Fields that need the address of the site are left out while there is none.
export function dentistData(clinic, lang) {
  const other = lang === 'th' ? 'en' : 'th', at = (path) => new URL(path, clinic.site_url).href;
  return {
    ...SCHEMA,
    '@type': 'Dentist',
    ...(clinic.site_url ? { '@id': at('/#clinic') } : {}),
    name: clinic.name[lang],
    ...(clinic.name[other] ? { alternateName: clinic.name[other] } : {}),
    ...(clinic.site_url ? { url: at(lang === 'en' ? '/en/' : '/'), logo: at('/assets/img/icon-512.png') } : {}),
    telephone: clinic.phone.tel.replace(/^tel:/, ''),
    address: { '@type': 'PostalAddress', ...addressParts(clinic.address[lang] ?? clinic.address.th, clinic.address[lang] ? lang : 'th'), addressCountry: 'TH' },
    openingHoursSpecification: clinic.hours.map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: openDays(h.days.en), opens: h.open, closes: h.close })),
    ...(clinic.maps_verified === true ? { hasMap: clinic.maps_url } : {}),
    ...(clinic.facebook_url ? { sameAs: clinic.facebook_url } : {}),
  };
}

// trail: [{ name, url }] from the home to the page itself
export const breadcrumbData = (trail) => ({
  ...SCHEMA, '@type': 'BreadcrumbList',
  itemListElement: trail.map(({ name, url }, i) => ({ '@type': 'ListItem', position: i + 1, name, item: url })),
});

// questions: [{ question, answer }] as shown on the page, in its order
export const faqData = (questions) => ({
  ...SCHEMA, '@type': 'FAQPage',
  mainEntity: questions.map(({ question, answer }) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })),
});
