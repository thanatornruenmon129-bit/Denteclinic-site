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

// Phase 2 (P2-A2, P2-A6): the half-length pictures, cut-outs, small portraits and outlines of the dentists page. The blob comparison in check-private.mjs finds
// an exact copy; these find one that was renamed into a text (base64), drawn as a path, saved again in another format, or named so.
export const PRIVATE_NAME = /(?:^|\/)[^/]*-(?:cutout|soft|face|outline)\.(?:webp|png|jpe?g|avif|gif|svg|json)$/i;

// Width and height of a WebP or PNG from its first bytes, or null.
export function pictureSize(b) {
  if (b.length > 30 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') {
    const kind = b.toString('latin1', 12, 16);
    if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (kind === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >>> 14) & 0x3fff)]; }
    if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  }
  if (b.length > 24 && b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  return null;
}

const RUN = 8;   // so many numbers in a row are the same line, whatever stands between them
const numbers = (text) => text.match(/-?\d+(?:\.\d+)?/g) ?? [];
// pictures: [Buffer]; outlines: [string]. → (text) => 'picture' | 'outline' | null
export function pictureFinder({ pictures = [], outlines = [] }) {
  const codes = [];
  for (const b of pictures) {
    for (const part of [0.1, 0.5, 0.9]) {
      const at = Math.floor(b.length * part);
      for (const shift of [0, 1, 2]) {
        const code = b.subarray(at + shift, at + shift + 48).toString('base64');
        if (code.length >= 60) codes.push(code);   // 3 bytes are 4 letters: one of the three shifts is in step with the file
      }
    }
  }
  const lines = new Set();
  for (const o of outlines) { const n = numbers(o); for (let i = 0; i + RUN <= n.length; i++) lines.add(n.slice(i, i + RUN).join(' ')); }
  return (text) => {
    if (codes.some((c) => text.includes(c))) return 'picture';
    if (lines.size) { const n = numbers(text); for (let i = 0; i + RUN <= n.length; i++) if (lines.has(n.slice(i, i + RUN).join(' '))) return 'outline'; }
    return null;
  };
}
