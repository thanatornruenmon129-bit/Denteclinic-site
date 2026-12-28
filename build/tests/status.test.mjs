// Task 11 (P1-A19), section C: node build.mjs --status: everything still open in the data, in Thai, in three groups, each with the
// file and the field to change; never a dentist's name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../content.mjs';
import { openItems, statusReport } from '../open-items.mjs';
import { privateWithReviewer } from './article-fixtures.mjs';
import { LEAST_SERVICE } from './launch-fixtures.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TODAY = '2026-12-28';
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const seed = () => loadContent(join(ROOT, 'content')).content;
const at = (o, path) => path.split('.').reduce((x, k) => x?.[k], o);
const set = (o, path, v) => { const keys = path.split('.'), last = keys.pop(); at(o, keys.join('.'))[last] = v; };
const line = (i) => `${i.file} ${i.fields.join(' ')}`;
const privacyDone = () => ({ controller: 'x', retention: 'x', recipients: 'x', effective: '2026-12-28', approved: { th: true, en: false } });

// Everything answered, checked and approved: changed in memory only, never written.
function finished() {
  const c = seed(), OK = { th: true, en: true };
  Object.assign(c.clinic, { line_verified: true, line_icon_official: true, interior_photo_approved: true, site_url: 'https://www.example.com' });
  c.clinic.licence.verified = true;
  for (const f of Object.keys(c.clinic.confirmed)) c.clinic.confirmed[f] = true;
  Object.assign(c.clinic.hero_photo, { image: 'hero-real', approved: true, alt: { th: 'x', en: 'x' } });
  Object.assign(c.privacy, privacyDone());
  Object.assign(c.about, { approved: { th: true, en: false }, kids_photo_approved: true });
  c.en._approved = true;
  c.en.reviews.name = 'x';
  for (const s of c.services) { s.approved = { ...OK }; if ('meaning_verified' in s) s.meaning_verified = true; }
  for (const x of [...c.reviews, ...c.faq.questions]) x.approved = { ...OK };
  c.faq.reviewed = TODAY;
  for (const a of c.articles) Object.assign(a, { approved: { th: true, en: false }, reviewer: 'dentist-1', reviewed: TODAY, image: `real-${a.id}` });
  Object.assign(c.promotions[1], { image: 'promo-real', end: '2027-01-31', condition: { th: 'x', en: null }, approval_ref: 'x', approved: { th: true, en: false } });
  for (const d of c.dentists) Object.assign(d, { placeholder: false, approved: { th: true, en: false } });
  return c;
}

test('everything answered and approved: nothing is open', () => {
  assert.deepEqual(openItems(finished(), TODAY).map(line), []);
  assert.match(statusReport(finished(), TODAY).join('\n'), /ไม่มีอะไรค้าง/);
});

// [what is undone, its value, the file, the field, the group, whether a release stops on it]
const ONE_BY_ONE = [
  ['privacy.controller', null, 'content/privacy.json', 'controller', 'client', true],
  ['promotions.1.image', 'promo-whitening', 'content/promotions.json', 'image', 'pao', true],   // P2-A2: the AI picture is back, so it is open again
  ['privacy.retention', null, 'content/privacy.json', 'retention', 'client', true],
  ['privacy.recipients', null, 'content/privacy.json', 'recipients', 'client', true],
  ['privacy.approved.th', false, 'content/privacy.json', 'approved.th', 'client', true],
  ['privacy.effective', null, 'content/privacy.json', 'effective', 'pao', true],
  ['clinic.confirmed.hero_note', false, 'content/clinic.json', 'confirmed.hero_note', 'client', false],
  ['clinic.confirmed.chip_sterilise', false, 'content/clinic.json', 'confirmed.chip_sterilise', 'client', false],
  ['clinic.confirmed.sso_no_upfront', false, 'content/clinic.json', 'confirmed.sso_no_upfront', 'client', false],
  ['clinic.confirmed.first_visit', false, 'content/clinic.json', 'confirmed.first_visit', 'client', false],
  ['clinic.hero_photo.approved', false, 'content/clinic.json', 'hero_photo.approved', 'client', true],
  ['clinic.hero_photo.image', 'hero', 'content/clinic.json', 'hero_photo.image', 'client', true],
  ['clinic.hero_photo.alt.en', null, 'content/clinic.json', 'hero_photo.alt.en', 'client', false],
  ['clinic.interior_photo_approved', false, 'content/clinic.json', 'interior_photo_approved', 'client', false],
  ['clinic.address_verified', false, 'content/clinic.json', 'address_verified', 'client', false],
  ['clinic.site_url', null, 'content/clinic.json', 'site_url', 'pao', true],
  ['clinic.line_verified', false, 'content/clinic.json', 'line_verified', 'pao', true],
  ['clinic.line_icon_official', false, 'content/clinic.json', 'line_icon_official', 'pao', false],
  ['clinic.licence.verified', false, 'content/clinic.json', 'licence.verified', 'pao', false],
  ['clinic.maps_verified', false, 'content/clinic.json', 'maps_verified', 'pao', false],
  ['about.approved.th', false, 'content/about.json', 'approved.th', 'client', false],
  ['about.kids_photo_approved', false, 'content/about.json', 'kids_photo_approved', 'client', false],
  ['en._approved', false, 'content/en.json', '_approved', 'client', false],
  ['en.reviews.name', null, 'content/en.json', 'reviews.name', 'client', false],
  ['services.7.approved.th', false, 'content/services.json', 'approved.th', 'dentist', false],
  ['services.7.approved.en', false, 'content/services.json', 'approved.en', 'client', false],
  ['services.7.meaning_verified', false, 'content/services.json', 'meaning_verified', 'client', true],
  ['faq.questions.5.approved.th', false, 'content/faq.json', 'approved.th', 'dentist', false],
  ['faq.questions.0.approved.en', false, 'content/faq.json', 'approved.en', 'client', false],
  ['faq.reviewed', null, 'content/faq.json', 'reviewed', 'client', true],
  ['articles.1.approved.th', false, 'content/articles.json', 'approved.th', 'dentist', false],
  ['articles.1.reviewer', null, 'content/articles.json', 'reviewer', 'client', true],
  ['articles.1.reviewed', null, 'content/articles.json', 'reviewed', 'client', true],
  ['articles.1.image', 'article-whitening', 'content/articles.json', 'image', 'pao', true],
  ['reviews.2.approved.th', false, 'content/reviews.json', 'approved.th', 'client', false],
  ['reviews.5.approved.en', false, 'content/reviews.json', 'approved.en', 'client', false],
  ['dentists.3.approved.th', false, 'content-private/dentists.json', 'approved.th', 'client', false],
  ['dentists.0.approved.th', false, 'content-private/dentists.json', 'approved.th', 'client', true],   // the reviewer of an approved text
  ['promotions.1.approved.th', false, 'content/promotions.json', 'approved.th', 'client', false],
  ['promotions.1.approval_ref', null, 'content/promotions.json', 'approval_ref', 'pao', false],
  ['promotions.1.image', 'promo-kids', 'content/promotions.json', 'image', 'pao', true],
];
for (const [path, value, file, field, group, stops] of ONE_BY_ONE) {
  test(`one thing open: ${path} = one item, with its file and field`, () => {
    const c = finished();
    assert.notEqual(at(c, path), undefined, 'the field exists');
    set(c, path, value);
    const items = openItems(c, TODAY);
    assert.equal(items.length, 1, items.map(line).join('\n'));
    assert.equal(items[0].file, file);
    assert.ok(items[0].fields.includes(field), line(items[0]));
    assert.equal(items[0].group, group);
    assert.equal(items[0].stops, stops);
    assert.match(items[0].text, /[ก-๙]/);
    const text = statusReport(c, TODAY).join('\n');
    assert.ok(text.includes(items[0].text) && text.includes(file) && text.includes(field), text);
  });
}

test('a promotion that has ended is not waiting for anyone', () => {
  const c = finished();
  assert.equal(c.promotions[0].id, 'braces-2569-11');
  assert.equal(c.promotions[0].approved.th, false);
  assert.deepEqual(openItems(c, TODAY), []);
});

test('the seed: three groups in order, with the words of the brief; what stops a release is marked', () => {
  const text = statusReport(seed(), TODAY).join('\n');
  const [client, dentist, pao] = ['ลูกค้าต้องตอบ', 'ทันตแพทย์ต้องตรวจ', 'เปาต้องทำ'].map((g) => text.indexOf(`\n${g}`));
  assert.ok(client > 0 && client < dentist && dentist < pao, text);
  assert.ok(!text.includes('ชื่อเจ้าของคลินิก'), 'P2-A2b (Pao): no owner\'s name on the site, so nobody is asked for it');
  for (const q of ['เก็บข้อมูลนัดหมายและแชตของคนไข้ไว้นานเท่าไร', 'ส่งข้อมูลคนไข้ให้ใครบ้าง', '"ไม่ต้องสำรองจ่าย"', '"ฟันยาง"', 'บริการ 11 จาก 11', 'คำถามที่พบบ่อย 52 จาก 52', 'บทความ 3 จาก 3', 'รีวิว 6 จาก 6']) assert.ok(text.includes(q), q);
  assert.match(text, /\* [^\n]*ที่อยู่เว็บไซต์[^\n]*\n[^\n]*site_url/);
});

test('its stops are the stops of a release (launch.test.mjs builds the same approvals): the least release has none left', () => {
  const c = seed();
  Object.assign(c.privacy, privacyDone());
  Object.assign(c.clinic, { line_verified: true, site_url: 'https://www.example.com' });
  Object.assign(c.clinic.hero_photo, { image: 'hero-real', approved: true });
  const stops = () => openItems(c, TODAY).filter((i) => i.stops).map(line);
  assert.deepEqual(stops(), ['content/services.json approved.th']);
  c.services.find((s) => s.id === LEAST_SERVICE).approved.th = true;
  assert.deepEqual(stops(), []);
});

test('an approved article with an AI picture or without its reviewer stops a release; a waiting one is only left out', () => {
  const c = seed();
  const of = (field) => openItems(c, TODAY).find((i) => i.file === 'content/articles.json' && i.fields.includes(field));
  assert.deepEqual([of('image').stops, of('reviewer').stops], [false, false]);
  c.articles[0].approved.th = true;
  assert.deepEqual([of('image').stops, of('reviewer').stops], [true, true]);
});

test('never a dentist: no name and no licence number, of invented or of the real private data, and not the licensee', () => {
  const invented = json(join(privateWithReviewer(), 'dentists.json'));
  const secret = (list) => list.flatMap((d) => [d.name?.th, d.name?.en, d.licence_no]).filter(Boolean);
  assert.ok(secret(invented).length > 0);
  const realFile = join(ROOT, 'content-private/dentists.json');
  for (const list of [invented, ...(existsSync(realFile) ? [json(realFile)] : [])]) {
    const text = statusReport({ ...seed(), dentists: list }, TODAY).join('\n');
    assert.ok(secret(list).every((n) => !text.includes(n)), 'a name or a licence number is in the output');   // and it is not printed here
    assert.doesNotMatch(text, /ทพ\.|ทพญ\./);
  }
});

const cli = (...args) => spawnSync(process.execPath, [join(ROOT, 'build.mjs'), ...args], { encoding: 'utf8' });

test('node build.mjs --status prints the list, builds nothing, and stands alone', () => {
  const r = cli('--status');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ลูกค้าต้องตอบ/);
  assert.match(r.stdout, /content\/clinic\.json/);
  assert.doesNotMatch(r.stdout, /Wrote|ทพ\.|ทพญ\./);
  for (const args of [['--status', '--preview'], ['--status', '--out', 'x']]) {
    const bad = cli(...args);
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /Usage/);
  }
});
