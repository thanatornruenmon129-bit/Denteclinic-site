// Bilingual data → one language (Phase 1 build engine). Node built-ins only.
// A bilingual leaf is a plain object whose keys are only `th` and/or `en` and whose values are
// text (string, null or undefined) or, since Task 3b, a list of texts. Approval flags like
// { th: true, en: false } are booleans, so they are left as they are.

const LANG_KEYS = new Set(['th', 'en']);

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

const isText = (v) => typeof v === 'string';

// Nothing to show: not set, an empty text or an empty list.
export function isBlank(v) {
  return v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0);
}

function isBilingualLeaf(value) {
  if (!isPlainObject(value)) return false;
  const keys = Object.keys(value);
  if (keys.length === 0) return false;
  return keys.every((k) => LANG_KEYS.has(k) && (isBlank(value[k]) || isText(value[k]) || (Array.isArray(value[k]) && value[k].every(isText))));
}

function join(path, key) {
  return path ? `${path}.${key}` : String(key);
}

export function pickLang(node, lang, warn, path = '') {
  if (Array.isArray(node)) {
    return node.map((item, i) => pickLang(item, lang, warn, `${path}[${i}]`));
  }
  if (isBilingualLeaf(node)) {
    const text = node[lang];
    if (isBlank(text)) {
      warn(`Missing ${lang} text at ${path || '(root)'}`, path);
      return undefined;
    }
    return text;
  }
  if (isPlainObject(node)) {
    const out = {};
    for (const [key, value] of Object.entries(node)) {
      out[key] = pickLang(value, lang, warn, join(path, key));
    }
    return out;
  }
  return node;
}
