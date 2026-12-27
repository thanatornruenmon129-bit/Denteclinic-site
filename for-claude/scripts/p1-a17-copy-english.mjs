// P1-A17 (Task 9): copies the English texts word for word from specs/2026-12-25-phase1-task9-english.json into content/,
// to the place where the Thai twin of each text lives. It fills empty places only: a text that is there already and differs
// stops the script. It never touches an approval. Run: node for-claude/scripts/p1-a17-copy-english.mjs
// The test "every text of the source file is stored word for word" (build/tests/english.test.mjs) checks the result.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const json = (p) => JSON.parse(read(p));
const crlf = (s) => s.replace(/\r?\n/g, '\r\n');
const SOURCE = json('for-claude/specs/2026-12-25-phase1-task9-english.json');
const stop = (msg) => { console.error(`STOP: ${msg}`); process.exit(1); };

// ---------- en.json: "ui" and "home" ----------

// A key that is "<name>_html" in th.json is so here too. Tags only, no word is added:
const TAGS = {
  'home.services_title_html': (t) => `<span class="heading-mark">${t}</span>`,   // the marked heading, as in Thai
  'home.reviews_title_html': (t) => `<span class="heading-mark">${t}</span>`,
  'home.facts.weekend_label_html': (t) => `<br>${t}`,                            // English has no spacing units: a line of its own
};
// Thai texts that English pages would need and the source does not have: null, so that their element is left out.
const MISSING = { 'home.hero.photo_alt': null, 'home.reviews_subtitle': null, 'reviews.by': null, 'reviews.name': null };
// Patterns, not texts: the score in digits, and the title of a service page (brief, part D).
const PATTERNS = { 'reviews.rating_label': '{rating}/5', 'reviews.rating_text': '{rating}/5', 'meta.service_title': '{service}, Dente Clinic Nakhon Si Thammarat' };

const th = json('content/th.json'), en = json('content/en.json');
const at = (obj, path) => path.split('.').reduce((o, k) => o?.[k], obj);
function put(path, value) {
  const keys = path.split('.'), last = keys.pop();
  keys.reduce((o, k) => (o[k] ??= {}), en)[last] = value;
}
function copy(value, path) {
  if (Array.isArray(value)) return put(path, value.map((step) => Object.fromEntries(Object.entries(step).map(([k, t]) => [`${k}_html`, t]))));   // first_visit.steps
  if (typeof value === 'object') return Object.entries(value).forEach(([k, v]) => copy(v, path ? `${path}.${k}` : k));
  const to = at(th, `${path}_html`) !== undefined ? `${path}_html` : path;
  put(to, TAGS[to] ? TAGS[to](value) : value);
}
const { facts: { kids_alt, ...facts }, ...home } = SOURCE.home;
copy(SOURCE.ui, '');
copy({ home: { ...home, facts } }, '');
for (const [path, value] of Object.entries({ ...MISSING, ...PATTERNS })) put(path, value);
if (en._approved !== false) stop('en.json "_approved" must stay false');
writeFileSync(join(ROOT, 'content/en.json'), crlf(`${JSON.stringify(en, null, 2)}\n`));

// ---------- services.json, clinic.json, about.json: only the "en": null of a field, the rest of the file as it is ----------

// Fills the first `"en": null` after `"<field>": {` in text, from position `from` and before `end`.
function fill(text, field, value, from, end, where) {
  const start = text.indexOf(`"${field}": {`, from);
  if (start < 0 || start > end) stop(`${where}: no "${field}"`);
  const hole = text.indexOf('"en": null', start), next = text.slice(start + 1, end).search(/"\w+": (?:\{|null)/);
  if (hole < 0 || hole > end || (next >= 0 && start + 1 + next < hole && !text.slice(start + 1 + next).startsWith('"en"'))) stop(`${where}: "${field}" has an English text already`);
  const out = Array.isArray(value) ? `[\r\n${value.map((v) => `      ${JSON.stringify(v)}`).join(',\r\n')}\r\n    ]` : JSON.stringify(value);
  return text.slice(0, hole) + `"en": ${out}` + text.slice(hole + '"en": null'.length);
}
// Writes the file only when nothing but the wanted English sides changed.
function save(path, text, change) {
  const want = json(path);
  change(want);
  if (!isDeepStrictEqual(JSON.parse(text), want)) stop(`${path}: the result is not what was wanted`);
  writeFileSync(join(ROOT, path), text);
}

let services = crlf(read('content/services.json'));
for (const [id, texts] of Object.entries(SOURCE.services)) {
  for (const [field, value] of Object.entries(texts)) {
    const from = services.indexOf(`"id": "${id}"`), after = services.indexOf('"id": "', from + 1);
    services = fill(services, field, value, from, after < 0 ? services.length : after, `services.json ${id}`);
  }
}
save('content/services.json', services, (list) => { for (const s of list) for (const [f, v] of Object.entries(SOURCE.services[s.id])) s[f].en = v; });

const clinic = crlf(read('content/clinic.json'));
save('content/clinic.json', fill(clinic, 'address', SOURCE.clinic.address, 0, clinic.length, 'clinic.json'), (c) => { c.address.en = SOURCE.clinic.address; });
const about = crlf(read('content/about.json'));
save('content/about.json', fill(about, 'kids_alt', kids_alt, 0, about.length, 'about.json'), (a) => { a.kids_alt.en = kids_alt; });
console.log('Copied: en.json, services.json, clinic.json, about.json');
