// How the toy teeth look (Phase 2, P2-A10): smooth white with a soft peach shade, a brown outline, clear gleams at the upper left, a round stand with one
// short soft shadow. Classic script, after three.min.js and toy-shapes.js; asked for by toy.js. The colours of the models stand here.
(function () {
  'use strict';
  const toy = window.DenteToy, T = window.THREE, INK = '#5b3420';
  const LOOKS = {                                      // light, middle, shade; root = the tint low down, 0 = none
    tooth: { light: '#FFF9F0', middle: '#FBE8D4', shade: '#EDC7A4', root: 1, gleam: 1 },
    core: { light: '#FFF5E6', middle: '#FBE6CF', shade: '#EAC39C', root: 1, gleam: 0 },
    crown: { light: '#FFF9F0', middle: '#FBEAD9', shade: '#EFCDAE', root: 0, gleam: 1 },
    stand: { light: '#FFC48E', middle: '#FFAF6B', shade: '#EE8F48', root: 0, gleam: 0 },
  };
  const VERTEX = [
    'attribute float inner; uniform float lift; varying vec3 n, p, v; varying vec2 flat2; varying float face;',
    'void main() { n = normalize(normalMatrix * normal); p = position; face = inner; vec4 w = modelMatrix * vec4(position, 1.); flat2 = w.xy - vec2(0., lift);',
    'vec4 q = viewMatrix * w; v = normalize(-q.xyz); gl_Position = projectionMatrix * q; }',
  ].join('\n');
  const FRAGMENT = [
    'uniform vec3 light, middle, shade, rootTint, rim, ink, innerLight, innerShade; uniform float root, gleam, wide, hasInner; varying vec3 n, p, v; varying vec2 flat2; varying float face;',
    'float spot(vec2 c, vec2 r, float a) { vec2 q = flat2 - vec2(c.x * wide, c.y); q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; return length(q / r); }',
    'void main() { vec3 N = normalize(n); float d = dot(N, normalize(vec3(-.55, .6, .58)));',
    'float k = smoothstep(-.4, .4, d), k2 = smoothstep(.18, .86, d); vec3 c = mix(mix(shade, middle, k), light, k2);',
    'c = mix(c, c * rootTint, smoothstep(2.2, -2.6, p.y) * root);',
    'float fork = smoothstep(3.2, .2, length((p.xy - vec2(0., .3)) * vec2(.75, 1.))); c = mix(c, shade, fork * .38 * root);',
    'float edge = pow(1. - max(dot(N, v), 0.), 3.); c = mix(c, rim, edge * .5 * step(d, .2));',
    // the face of a break: a warmer white, and a fine line where it meets the outside
    'float w = max(fwidth(face), .0001), on = hasInner * smoothstep(-w, w, face); c = mix(c, mix(innerShade, innerLight, smoothstep(-.1, .85, d)), on);',
    'float dot1 = max(abs(dFdx(flat2.x)), .0001), far = abs(face) / max(length(vec2(dFdx(face), dFdy(face))), .4 * dot1), thick = .075 / dot1;',   // in points of the screen
    'float line = hasInner * (1. - smoothstep(thick - .5, thick + .7, far)) * step(abs(face), .1);',
    // two gleams, painted where the light stands: they stay at the upper left while the tooth turns
    'float g = min(spot(vec2(-3.3, 6.95), vec2(.62, 1.35), .42), spot(vec2(-4.05, 4.45), vec2(.34, .4), 0.)), s = max(fwidth(g), .02);',
    'c = mix(c, vec3(1.), gleam * (1. - on) * (1. - smoothstep(1. - s, 1. + s, g)) * smoothstep(.02, .3, N.z) * .97);',
    'c = mix(c, ink, line); gl_FragColor = vec4(c, 1.);',
    '#include <colorspace_fragment>',
    '}',
  ].join('\n');
  const colour = (hex) => ({ value: new T.Color(hex) });
  function candy(look, hasInner) {
    const l = LOOKS[look];
    return new T.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: {
      light: colour(l.light), middle: colour(l.middle), shade: colour(l.shade), root: { value: l.root }, gleam: { value: l.gleam }, rootTint: colour('#FBE3C2'), rim: colour('#FFF3E4'), ink: colour(INK),
      innerLight: colour('#FFEDCB'), innerShade: colour('#F8D9AC'), hasInner: { value: hasInner ? 1 : 0 }, lift: { value: 0 }, wide: { value: 1 },
    } });
  }
  // The outline: the same shape, a little larger, seen from inside. In the sharp valleys of a break the larger shape would fold over and come through as
  // broken lines, so there it draws back under the surface.
  function outline(geometry, width) {
    const p = geometry.attributes.position.array, n = geometry.attributes.normal.array, face = geometry.attributes.inner.array, idx = geometry.index.array;
    const q = new Float32Array(p.length), hollow = new Float32Array(p.length / 3), count = new Float32Array(p.length / 3);
    if (face.some((v) => v > 0)) {
      for (let i = 0; i < idx.length; i += 1) {
        const a = idx[i] * 3, b = idx[i % 3 === 2 ? i - 2 : i + 1] * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2];
        hollow[a / 3] += 2 * (n[a] * x + n[a + 1] * y + n[a + 2] * z) / (x * x + y * y + z * z || 1);
        count[a / 3] += 1;
      }
    }
    // and it stands further from the eye there, so that what is only just in front of the surface does not show: little on the ridges, which need their line,
    // more on the flat parts, which are seen from the side; nothing low down, where the roots stand on something
    const back = new Float32Array(hollow.length), top = (v) => Math.max(0, Math.min(1, (p[v * 3 + 1] - 1) / 2));
    for (let v = 0; v < back.length; v += 1) if (count[v]) back[v] = top(v) * (face[v] < 0.25 ? 0.45 : hollow[v] / count[v] > -0.12 ? 1.9 : 0.95);
    for (let v = 0; v < hollow.length; v += 1) hollow[v] = count[v] && face[v] > -0.1 ? Math.max(0, Math.min(1, (hollow[v] / count[v] - 0.2) / 0.4)) : 0;
    const wide = hollow.slice();                       // and one point further on each side
    if (count[0]) for (let i = 0; i < idx.length; i += 1) { const a = idx[i], b = idx[i % 3 === 2 ? i - 2 : i + 1]; if (hollow[b] > wide[a] && face[a] > 0.12) wide[a] = hollow[b]; }
    for (let i = 0; i < p.length; i += 1) {
      const deep = wide[Math.floor(i / 3)];
      q[i] = p[i] + n[i] * (width * (1 - deep) - 0.05 * deep);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(q, 3));
    g.setAttribute('back', new T.BufferAttribute(back, 1));
    g.setIndex(geometry.index);
    return new T.Mesh(g, new T.ShaderMaterial({ side: T.BackSide, uniforms: { ink: colour(INK) },
      vertexShader: 'attribute float back; void main() { vec4 q = modelViewMatrix * vec4(position, 1.); q.xyz += normalize(q.xyz) * back; gl_Position = projectionMatrix * q; }',
      fragmentShader: 'uniform vec3 ink; void main() { gl_FragColor = vec4(ink, 1.);\n#include <colorspace_fragment>\n}' }));
  }
  function geometryOf(data) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(data.position, 3));
    g.setAttribute('normal', new T.BufferAttribute(data.normal, 3));
    g.setAttribute('inner', new T.BufferAttribute(data.inner || new Float32Array(data.position.length / 3), 1));
    g.setIndex(new T.BufferAttribute(data.index, 1));
    return g;
  }
  // One shape of toy-shapes.js, ready to stand in the scene: a group with the shape and its outline.
  async function part(name, look, step) {
    const data = await toy.meshSoon(name, step), g = geometryOf(data), o = new T.Group(), body = new T.Mesh(g, candy(look, !!data.inner));
    o.add(body, outline(g, 0.15));
    o.look = body.material.uniforms;
    return o;
  }
  function stand() {
    const o = new T.Group(), ring = [[0, -1.5], [6.35, -1.5], [6.62, -1.38], [6.74, -1.14], [7.36, -0.34], [7.4, -0.12], [7.26, 0], [0, 0]];
    const g = new T.LatheGeometry(ring.map((r) => new T.Vector2(r[0], r[1])), 96);
    g.setAttribute('inner', new T.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
    const rim = new T.LatheGeometry(ring.map((r) => new T.Vector2(r[0] ? r[0] + 0.15 : 0, r[1] > -0.7 ? r[1] + 0.15 : r[1] - 0.15)), 96);
    o.add(new T.Mesh(g, candy('stand', false)), new T.Mesh(rim, new T.MeshBasicMaterial({ color: INK, side: T.BackSide, toneMapped: false })));
    // the short soft shadow of the tooth on it
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const x = c.getContext('2d'), soft = x.createRadialGradient(64, 64, 8, 64, 64, 62);
    soft.addColorStop(0, 'rgba(120,52,14,.42)'); soft.addColorStop(0.55, 'rgba(120,52,14,.2)'); soft.addColorStop(1, 'rgba(120,52,14,0)');
    x.fillStyle = soft; x.fillRect(0, 0, 128, 128);
    const shadow = new T.Mesh(new T.PlaneGeometry(13.4, 8.6), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.set(0.5, 0.02, 0.2);
    o.add(shadow);
    return o;
  }
  Object.assign(toy, { part: part, stand: stand, candy: candy, outline: outline, geometryOf: geometryOf, INK: INK });
}());
