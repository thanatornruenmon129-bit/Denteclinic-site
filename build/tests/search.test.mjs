// Task 10 (P1-A18): what search engines read: canonical, hreflang, sitemap.xml, robots.txt, noindex and JSON-LD, on a release of
// the whole site with a fixture address, with and without English, and on the preview. JSON-LD is checked against the schema.org
// fields the site uses, and its values against the content files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from '../build.mjs';
import { loadContent } from '../content.mjs';
import { releaseGate } from '../gate.mjs';
import { addressParts, openDays } from '../search.mjs';
import { SITE_URL } from './english-fixtures.mjs';
import { privateWithReviewer } from './article-fixtures.mjs';
import { wholeSite } from './search-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const NOW = new Date('2026-12-27T05:00:00Z');
const C = loadContent(join(ROOT, 'content')).content;
const once = (fn) => { let v; return () => (v ??= fn()); };
const at = (result, outDir) => ({ result, outDir, read: (p) => readFileSync(join(outDir, p), 'utf8') });
const out = (label) => join(mkdtempSync(join(tmpdir(), `dente-search-${label}-`)), 'dist');
const whole = (opts) => { const outDir = out('rel'), result = wholeSite({ outDir, now: NOW, ...opts }); return at(result, outDir); };
const both = once(() => whole());
const thai = once(() => whole({ english: false }));
const preview = once(() => { const outDir = out('pre'); return at(build({ mode: 'preview', outDir, now: NOW, privateDir: privateWithReviewer() }), outDir); });
const pages = (site) => site.result.written;
const address = (p) => `${SITE_URL}/${p.replace(/index\.html$/, '')}`;
const unesc = (s) => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, k) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[k]);
const has = (lines, ...parts) => lines.some((l) => parts.every((p) => l.includes(p)));
const tag = (html, re) => [...html.matchAll(re)].map((m) => m[1]);
const jsonLd = (html) => tag(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).map((s) => JSON.parse(s));
const ofType = (html, type) => jsonLd(html).filter((o) => o['@type'] === type);

// ---------- addresses ----------

test('release: builds with the fixture address, with and without English', () => {
  for (const site of [both(), thai()]) assert.equal(site.result.exitCode, 0, site.result.report.join('\n'));
  assert.equal(pages(both()).length, 39);
  assert.ok(!existsSync(join(thai().outDir, 'en')));
});

test('canonical: every page names its own address, one time; 404 none; the preview none', () => {
  const canonical = (html) => tag(html, /<link rel="canonical" href="([^"]*)">/g);
  for (const site of [both(), thai()]) for (const p of pages(site)) assert.deepEqual(canonical(site.read(p)), p === '404.html' ? [] : [address(p)], p);
  for (const p of pages(preview())) assert.deepEqual(canonical(preview().read(p)), [], p);
});

test('sitemap.xml: the address of every published page and nothing else, no 404; release only', () => {
  for (const site of [both(), thai()]) {
    const xml = site.read('sitemap.xml');
    assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">\n/);
    assert.deepEqual(tag(xml, /<loc>([^<]*)<\/loc>/g).sort(), pages(site).filter((p) => p !== '404.html').map(address).sort());
    assert.doesNotMatch(xml, /404|<lastmod>|<priority>/);
  }
  assert.ok(!existsSync(join(preview().outDir, 'sitemap.xml')) && !existsSync(join(preview().outDir, 'robots.txt')));
});

test('robots.txt: allows everything and names the sitemap', () => {
  for (const site of [both(), thai()]) assert.equal(site.read('robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
});

// ---------- noindex ----------

test('noindex: on every preview page; in a release on 404 only', () => {
  const robots = (html) => tag(html, /<meta name="robots" content="([^"]*)">/g);
  for (const p of pages(preview())) assert.deepEqual(robots(preview().read(p)), ['noindex'], p);
  for (const site of [both(), thai()]) for (const p of pages(site)) assert.deepEqual(robots(site.read(p)), p === '404.html' ? ['noindex'] : [], p);
});

test('gate: a release page with noindex stops the release; 404 may have it', () => {
  const html = '<meta name="robots" content="noindex">';
  assert.equal(releaseGate([{ path: '404.html', html }]).ok, true);
  assert.ok(has(releaseGate([{ path: 'index.html', html }]).problems, 'index.html', 'noindex'));
});

test('release without site_url: it stops and says so, also with Thai alone', () => {
  for (const english of [true, false]) {
    const site = whole({ english, siteUrl: null });
    assert.equal(site.result.exitCode, 1);
    assert.ok(has(site.result.report, 'site_url', 'canonical', 'sitemap'), site.result.report.join('\n'));
    assert.ok(!existsSync(site.outDir));
  }
  assert.ok(has(preview().result.report, 'site_url', 'a release stops on it'));
});

// ---------- JSON-LD ----------

// The schema.org types and fields the site may use, with the kind of value each takes. Dentist is a LocalBusiness.
const text = (v) => typeof v === 'string' && v.trim() !== '';
const url = (v) => text(v) && /^https:\/\/\S+$/.test(v);
const nested = (type) => (v) => v?.['@type'] === type;
const listOf = (type) => (v) => Array.isArray(v) && v.length > 0 && v.every(nested(type));
const time = (v) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'PublicHolidays'];
const SCHEMA = {
  Dentist: { need: ['name', 'alternateName', 'address', 'telephone', 'openingHoursSpecification', 'hasMap', 'sameAs'], fields: { '@id': url, name: text, alternateName: text, address: nested('PostalAddress'), telephone: (v) => /^\+66\d{8,9}$/.test(v), openingHoursSpecification: listOf('OpeningHoursSpecification'), hasMap: url, sameAs: url, url, logo: url } },
  PostalAddress: { need: ['streetAddress', 'addressCountry'], fields: { streetAddress: text, addressLocality: text, addressRegion: text, addressCountry: (v) => v === 'TH' } },
  OpeningHoursSpecification: { need: ['dayOfWeek', 'opens', 'closes'], fields: { dayOfWeek: (v) => Array.isArray(v) && v.length > 0 && v.every((d) => DAYS.includes(d)), opens: time, closes: time } },
  BreadcrumbList: { need: ['itemListElement'], fields: { itemListElement: listOf('ListItem') } },
  ListItem: { need: ['position', 'name', 'item'], fields: { position: Number.isInteger, name: text, item: url } },
  FAQPage: { need: ['mainEntity'], fields: { mainEntity: listOf('Question') } },
  Question: { need: ['name', 'acceptedAnswer'], fields: { name: text, acceptedAnswer: nested('Answer') } },
  Answer: { need: ['text'], fields: { text } },
};
function schemaProblems(o, where = o['@type']) {
  const type = SCHEMA[o['@type']];
  if (!type) return [`${where}: unknown type ${o['@type']}`];
  const problems = type.need.filter((f) => !(f in o)).map((f) => `${where}: no ${f}`);
  for (const [f, v] of Object.entries(o)) {
    if (f === '@type' || f === '@context') continue;
    if (!type.fields[f]) problems.push(`${where}: unknown field ${f}`);
    else if (!type.fields[f](v)) problems.push(`${where}.${f}: wrong value ${JSON.stringify(v)}`);
    for (const x of [v].flat()) if (x && typeof x === 'object') problems.push(...schemaProblems(x, `${where}.${f}`));
  }
  return problems;
}

test('JSON-LD: valid JSON, only known types and fields, right kinds of values, on every page', () => {
  for (const site of [both(), thai(), preview()]) for (const p of pages(site)) for (const o of jsonLd(site.read(p))) {
    assert.equal(o['@context'], 'https://schema.org', p);
    assert.deepEqual(schemaProblems(o), [], p);
  }
  // the check itself finds mistakes
  assert.equal(schemaProblems({ '@type': 'Answer', text: '', rating: 5 }).length, 2);
});

test('JSON-LD: which page has what', () => {
  const site = both();
  for (const p of pages(site)) {
    const types = jsonLd(site.read(p)).map((o) => o['@type']);
    const want = /^(?:en\/)?(?:contact\/)?index\.html$/.test(p) ? ['Dentist'] : /^(?:en\/)?services\/[^/]+\/|^articles\/[^/]+\/index/.test(p) ? ['BreadcrumbList'] : p === 'faq/index.html' ? ['FAQPage'] : [];
    assert.deepEqual(types, want, p);
  }
});

test('Dentist: every value is the one in clinic.json; name in both languages', () => {
  const c = C.clinic, site = both();
  for (const [p, lang, other] of [['index.html', 'th', 'en'], ['contact/index.html', 'th', 'en'], ['en/index.html', 'en', 'th'], ['en/contact/index.html', 'en', 'th']]) {
    const [d] = ofType(site.read(p), 'Dentist');
    assert.equal(d.name, c.name[lang], p);
    assert.equal(d.alternateName, c.name[other], p);
    assert.equal(`tel:${d.telephone}`, c.phone.tel);
    assert.equal(d.hasMap, c.maps_url);
    assert.equal(d.sameAs, c.facebook_url);
    const a = d.address, sep = lang === 'th' ? ' ' : ', ';
    assert.equal([a.streetAddress, a.addressLocality, a.addressRegion].join(sep), c.address[lang], p);
    assert.deepEqual(d.openingHoursSpecification.map((h) => [h.opens, h.closes]), c.hours.map((h) => [h.open, h.close]));
    assert.deepEqual(d.openingHoursSpecification.map((h) => h.dayOfWeek), [['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], ['Saturday', 'Sunday', 'PublicHolidays']]);
    assert.equal(d.url, `${SITE_URL}/${lang === 'en' ? 'en/' : ''}`);
    assert.equal(d.logo, `${SITE_URL}/assets/img/icon-512.png`);
    assert.equal(d['@id'], `${SITE_URL}/#clinic`);
  }
});

test('Dentist: nothing unknown is said (postcode, coordinates, prices, founding date), and no person', () => {
  for (const p of ['index.html', 'en/contact/index.html']) assert.doesNotMatch(JSON.stringify(ofType(both().read(p), 'Dentist')), /postalCode|geo|latitude|priceRange|foundingDate|employee|founder/);
});

test('Dentist without an address of the site: the fields that need it are left out', () => {
  const [d] = ofType(preview().read('index.html'), 'Dentist');
  for (const f of ['@id', 'url', 'logo']) assert.ok(!(f in d), f);
  assert.equal(d.name, C.clinic.name.th);
});

test('openDays: ranges, single days and public holidays; anything else is an error, never a guess', () => {
  assert.deepEqual(openDays('Monday–Friday'), DAYS.slice(0, 5));
  assert.deepEqual(openDays('Saturday–Sunday and public holidays'), DAYS.slice(5));
  assert.deepEqual(openDays('Saturday–Monday'), ['Saturday', 'Sunday', 'Monday']);
  assert.deepEqual(openDays('Tuesday and Thursday'), ['Tuesday', 'Thursday']);
  assert.throws(() => openDays('Weekdays'), /opening hours/i);
});

test('addressParts: street, district and province; an address in another form stays whole', () => {
  assert.deepEqual(addressParts('12 ถ.ทดสอบ ต.หนึ่ง อ.สอง จังหวัดสาม', 'th'), { streetAddress: '12 ถ.ทดสอบ', addressLocality: 'ต.หนึ่ง อ.สอง', addressRegion: 'จังหวัดสาม' });
  assert.deepEqual(addressParts('ที่ไหนสักแห่ง', 'th'), { streetAddress: 'ที่ไหนสักแห่ง' });
  assert.deepEqual(addressParts('12 Test Road, One, Two, Three', 'en'), { streetAddress: '12 Test Road', addressLocality: 'One, Two', addressRegion: 'Three' });
  assert.deepEqual(addressParts('Somewhere', 'en'), { streetAddress: 'Somewhere' });
});

test('BreadcrumbList: home, the list, the page; addresses of published pages', () => {
  const site = both(), trail = (p) => ofType(site.read(p), 'BreadcrumbList')[0].itemListElement.map((i) => [i.position, i.name, i.item]);
  const s = C.services.find((x) => x.id === 'braces'), a = C.articles[0];
  assert.deepEqual(trail('services/braces/index.html'), [[1, C.th.nav.home, `${SITE_URL}/`], [2, C.th.nav.services, `${SITE_URL}/services/`], [3, s.name.th, `${SITE_URL}/services/braces/`]]);
  assert.deepEqual(trail('en/services/braces/index.html'), [[1, C.en.nav.home, `${SITE_URL}/en/`], [2, C.en.nav.services, `${SITE_URL}/en/services/`], [3, s.name.en, `${SITE_URL}/en/services/braces/`]]);
  assert.deepEqual(trail(`articles/${a.id}/index.html`).map((x) => x[2]), [`${SITE_URL}/`, `${SITE_URL}/articles/`, `${SITE_URL}/articles/${a.id}/`]);
  assert.equal(trail(`articles/${a.id}/index.html`)[2][1], a.title.th);
  for (const p of pages(preview())) assert.deepEqual(ofType(preview().read(p), 'BreadcrumbList'), [], p);
});

test('FAQPage: the published questions only, word for word, in the order of the page', () => {
  const hidden = C.faq.questions[2].id;
  const site = whole({ english: false, more: (edit) => edit('faq', (f) => ({ ...f, questions: f.questions.map((q) => (q.id === hidden ? { ...q, approved: { th: false, en: false } } : q)) })) });
  const html = site.read('faq/index.html'), [f] = ofType(html, 'FAQPage');
  const want = C.faq.categories.flatMap((c) => C.faq.questions.filter((q) => q.category === c.id && q.id !== hidden)).map((q) => [q.question.th, q.answer.th]);
  assert.deepEqual(f.mainEntity.map((q) => [q.name, q.acceptedAnswer.text]), want);
  assert.equal([...html.matchAll(/<summary/g)].length, want.length);
});

test('no review or rating markup, and no dentist in any markup', () => {
  const names = ['ทดสอบ สมมุติสาม', 'สมมุติ คนที่', 'ท.9000', C.clinic.licensee.replace(/^ทพ(?:ญ)?\./, '')];
  for (const site of [both(), preview()]) for (const p of pages(site)) {
    const html = site.read(p), data = JSON.stringify(jsonLd(html));
    assert.doesNotMatch(html, /itemprop|itemscope|vocab="|aggregateRating/i, p);
    assert.doesNotMatch(data, /review|rating/i, p);
    for (const n of names) assert.ok(!data.includes(n), `${p}: a dentist's name or number in the markup`);
  }
});

test('JSON-LD: a text cannot close the script element', () => {
  const site = whole({ english: false, more: (edit) => edit('faq', (f) => ({ ...f, questions: f.questions.map((q, i) => (i ? q : { ...q, answer: { th: 'ก </script><b>&', en: null } })) })) });
  const html = site.read('faq/index.html');
  assert.equal([...html.matchAll(/<script\b/g)].length, [...html.matchAll(/<\/script>/g)].length);
  assert.ok(ofType(html, 'FAQPage')[0].mainEntity.some((q) => q.acceptedAnswer.text === 'ก </script><b>&'));
});

// ---------- links ----------

test('every published page can be reached from the home of its language in at most three steps', () => {
  for (const site of [both(), thai()]) for (const start of ['index.html', 'en/index.html'].filter((p) => pages(site).includes(p))) {
    const steps = new Map([[start, 0]]);
    for (const from of steps.keys()) {
      for (const href of tag(site.read(from), /<a\b[^>]*\shref="([^"#]*)(?:#[^"]*)?"/g).map(unesc)) {
        if (href === '' || /^(?:https?:|tel:)/.test(href)) continue;
        const to = posix.join(posix.dirname(from), href, href.endsWith('/') ? 'index.html' : '').replace(/^\.\//, '');
        if (!steps.has(to)) steps.set(to, steps.get(from) + 1);
      }
    }
    const far = pages(site).filter((p) => p !== '404.html' && p.startsWith('en/') === start.startsWith('en/') && !(steps.get(p) <= 3));
    assert.deepEqual(far, [], `from ${start}`);
  }
});
