// Private dentist data must never enter git (Task 4a, Pao 2026-12-23). Node built-ins only.
// findPrivate({ files, dentists, licensee?, allow? }) → [{ path, line, kind }], never the value itself.
//   files: [{ path, text }]; dentists: the private list; line 0 = the file name.
//   kind: "name" (full name, first name or surname, Thai or English) or "licence number" (with or without "ท.").
//   allow: { "<exact path>": [kinds] }: covers only the values of the licensee's own entry (matched by full name).

// Same text whatever the spacing, invisible joiners, letter case or Unicode form.
const squash = (s) => s.normalize('NFKC').replace(/[\s\u200b-\u200d\u2060\ufeff]+/g, '').toLowerCase();
const TITLE = /^(?:ทพญ|ทพ)\.\s*/;

// value → { kind, licensee, hit(squashed line) }
function needlesOf(dentists, licensee) {
  const needles = new Map();
  const add = (kind, value, isLicensee, hit) => {
    const key = `${kind} ${value}`;
    const old = needles.get(key);
    needles.set(key, { kind, licensee: isLicensee || old?.licensee === true, hit });
  };
  for (const d of dentists) {
    const names = [d.name?.th, d.name?.en].filter((n) => typeof n === 'string' && n.trim() !== '');
    const isLicensee = !!licensee && names.some((n) => squash(n) === squash(licensee));
    for (const name of names) {
      const bare = name.replace(TITLE, '').trim();
      for (const part of [bare, ...bare.split(/\s+/)]) {
        const value = squash(part);
        add('name', value, isLicensee, (line) => line.includes(value));
      }
    }
    if (typeof d.licence_no === 'string') {
      const digits = d.licence_no.replace(/\D/g, '');
      const re = new RegExp(`(?<!\\d)${digits}(?!\\d)`);
      if (digits) add('licence number', digits, isLicensee, (_line, raw) => re.test(raw));
    }
  }
  return [...needles.values()];
}

export function findPrivate({ files, dentists, licensee, allow = {} }) {
  const needles = needlesOf(dentists, licensee);
  const found = [];
  for (const { path, text } of files) {
    const exempt = new Set(allow[path] ?? []);
    [path, ...text.split('\n')].forEach((raw, line) => {
      const line1 = squash(raw);
      const kinds = new Set(needles.filter((n) => !(n.licensee && exempt.has(n.kind)) && n.hit(line1, raw)).map((n) => n.kind));
      for (const kind of kinds) found.push({ path, line, kind });
    });
  }
  return found;
}
