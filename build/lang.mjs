// Bilingual data → one language (Phase 1 build engine). Node built-ins only.
// A bilingual leaf is a plain object whose keys are only `th` and/or `en`
// and whose values are text (string, null or undefined). Approval flags like
// { th: true, en: false } are booleans, so they are left as they are.

const LANG_KEYS = new Set(['th', 'en']);

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isBilingualLeaf(value) {
  if (!isPlainObject(value)) return false;
  const keys = Object.keys(value);
  if (keys.length === 0) return false;
  return keys.every((k) => LANG_KEYS.has(k) && (value[k] === null || value[k] === undefined || typeof value[k] === 'string'));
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
    if (text === null || text === undefined || text === '') {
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
