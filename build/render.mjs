// Tiny strict template renderer (Phase 1 build engine). Node built-ins only.
// Syntax: {{path}} escaped, {{{path}}} raw, {{> name}} partial,
// {{#each path}}…{{/each}} (inside: this, this.field, @index),
// {{#if path}}…{{else}}…{{/if}}.
// Strict: a path that does not exist throws "Missing value: <path> in <template>",
// so a typo never ships. The top-level template is named "template"; a partial by its name.

const TAG = /\{\{\{\s*([^{}]+?)\s*\}\}\}|\{\{\s*([^{}]+?)\s*\}\}/g;

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);
}

function parse(template, name) {
  const root = { children: [] };
  const stack = [{ node: root, list: root.children, kind: 'root' }];
  let last = 0;
  for (const m of template.matchAll(TAG)) {
    const top = stack[stack.length - 1];
    if (m.index > last) top.list.push({ type: 'text', text: template.slice(last, m.index) });
    last = m.index + m[0].length;

    if (m[1] !== undefined) {
      top.list.push({ type: 'var', path: m[1], raw: true });
      continue;
    }
    const body = m[2];
    if (body.startsWith('>')) {
      top.list.push({ type: 'partial', name: body.slice(1).trim() });
    } else if (body.startsWith('#each ') || body.startsWith('#if ')) {
      const kind = body.startsWith('#each ') ? 'each' : 'if';
      const node = { type: kind, path: body.slice(kind.length + 1).trim(), children: [], otherwise: [] };
      top.list.push(node);
      stack.push({ node, list: node.children, kind });
    } else if (body === 'else') {
      if (top.kind !== 'if' || top.list === top.node.otherwise) {
        throw new Error(`Unexpected {{else}} in ${name}`);
      }
      top.list = top.node.otherwise;
    } else if (body === '/each' || body === '/if') {
      const kind = body.slice(1);
      if (top.kind !== kind) throw new Error(`Unexpected {{/${kind}}} in ${name}`);
      stack.pop();
    } else {
      top.list.push({ type: 'var', path: body, raw: false });
    }
  }
  if (last < template.length) stack[stack.length - 1].list.push({ type: 'text', text: template.slice(last) });
  if (stack.length > 1) {
    const open = stack[stack.length - 1];
    throw new Error(`Unclosed {{#${open.kind} ${open.node.path}}} in ${name}`);
  }
  return root.children;
}

function walk(value, segments) {
  let current = value;
  for (const seg of segments) {
    if (current === null || typeof current !== 'object' || !(seg in current)) return { found: false };
    current = current[seg];
  }
  return { found: true, value: current };
}

// scopes: innermost last; each scope is { value, index? }.
function lookup(path, scopes) {
  const inner = scopes[scopes.length - 1];
  if (path === '@index') {
    for (let i = scopes.length - 1; i >= 0; i--) {
      if (scopes[i].index !== undefined) return { found: true, value: scopes[i].index };
    }
    return { found: false };
  }
  if (path === 'this') return { found: true, value: inner.value };
  if (path.startsWith('this.')) return walk(inner.value, path.slice(5).split('.'));
  const segments = path.split('.');
  for (let i = scopes.length - 1; i >= 0; i--) {
    const v = scopes[i].value;
    if (v !== null && typeof v === 'object' && segments[0] in v) return walk(v, segments);
  }
  return { found: false };
}

function missing(path, name) {
  return new Error(`Missing value: ${path} in ${name}`);
}

function run(nodes, scopes, partials, name) {
  let out = '';
  for (const node of nodes) {
    switch (node.type) {
      case 'text':
        out += node.text;
        break;
      case 'var': {
        const r = lookup(node.path, scopes);
        if (!r.found || r.value === null || r.value === undefined) throw missing(node.path, name);
        out += node.raw ? String(r.value) : escapeHtml(r.value);
        break;
      }
      case 'partial': {
        if (!partials || !Object.hasOwn(partials, node.name)) {
          throw new Error(`Unknown partial: ${node.name} in ${name}`);
        }
        out += run(parse(partials[node.name], node.name), scopes, partials, node.name);
        break;
      }
      case 'if': {
        const r = lookup(node.path, scopes);
        if (!r.found) throw missing(node.path, name);
        const truthy = Array.isArray(r.value) ? r.value.length > 0 : Boolean(r.value);
        out += run(truthy ? node.children : node.otherwise, scopes, partials, name);
        break;
      }
      case 'each': {
        const r = lookup(node.path, scopes);
        if (!r.found) throw missing(node.path, name);
        if (r.value === null || r.value === undefined) break;
        if (!Array.isArray(r.value)) throw new Error(`Not a list: ${node.path} in ${name}`);
        r.value.forEach((item, index) => {
          out += run(node.children, [...scopes, { value: item, index }], partials, name);
        });
        break;
      }
    }
  }
  return out;
}

export function render(template, ctx, partials) {
  return run(parse(template, 'template'), [{ value: ctx }], partials, 'template');
}
