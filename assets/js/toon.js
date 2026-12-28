// Drawn look for 3D pieces (Phase 2, P2-A3): flat light in steps with warm shade, a brown outline, soft round shapes with their colours in the
// corners of the mesh, and hair locks. Knows nothing about children or pages: the kids corner uses it, the games can use the same parts.
// No pictures are read (a page opened by double-click could not give them to WebGL); textures are drawn on a canvas.
(function () {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, RAD = PI / 180;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

  // A smooth line through points of any dimension, t from 0 to 1.
  function spline(p) {
    const n = p.length - 1;
    return (t) => {
      const x = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, at = (k) => p[clamp(k, 0, n)];
      const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
      return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
    };
  }
  // Rounded at both ends, for the radius of a tube: 0 at t = 0 and 1, full after `r` of the length.
  const pill = (t, r, r2) => Math.sqrt(clamp(1 - Math.pow(clamp(1 - t / r, 0, 1), 2), 0, 1)) * Math.sqrt(clamp(1 - Math.pow(clamp(1 - (1 - t) / (r2 || r), 0, 1), 2), 0, 1));

  // ---------- shapes ----------
  // A soup collects shapes in one mesh. Inside part(...) the shapes share their normals where they touch, so a change of colour is a clean
  // edge without a fold. Everything is a sheet of nu × nv points; which side is outside is found by itself for a closed part.
  // detail < 1: fewer points (phones).
  function Soup(THREE, detail) {
    const pos = [], nor = [], col = [], gls = [], uvs = [], idx = [], c3 = new THREE.Color();
    let from = 0, fromIdx = 0, open = false, move = null;
    const self = {
      sheet: (across, down, at, colour, o) => {
        const less = o && o.exact ? 1 : detail || 1, nu = Math.max(Math.min(across, 8), Math.round(across * less)), nv = Math.max(Math.min(down, 6), Math.round(down * less));
        const s = pos.length / 3, opt = o || {}, one = typeof colour === 'function' ? null : c3.set(colour).toArray();
        if (!open) { from = s; fromIdx = idx.length; }
        for (let j = 0; j <= nv; j += 1) {
          for (let i = 0; i <= nu; i += 1) {
            const p = at(i / nu, j / nv), q = move ? move(p) : p;
            pos.push(q[0], q[1], q[2]); nor.push(0, 0, 0); uvs.push(i / nu, j / nv);
            const k = one || c3.set(colour(i / nu, j / nv, p)).toArray();
            col.push(k[0], k[1], k[2]); gls.push(opt.gloss || 0);
          }
        }
        for (let j = 0; j < nv; j += 1) for (let i = 0; i < nu; i += 1) { const a = s + j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
        if (!open) close(opt.flip);
        return self;
      },
      part: (fn, flip) => { from = pos.length / 3; fromIdx = idx.length; open = true; fn(self); open = false; close(flip); return self; },
      // single points with their triangles; gloss -1 = not in the outline (a thin triangle would fold over and show as a hairline)
      patch: (points, tri, colour) => {
        const s = pos.length / 3, k = c3.set(colour).toArray();
        points.forEach((p) => { const q = move ? move(p) : p; pos.push(q[0], q[1], q[2]); nor.push(0, 0, 0); uvs.push(0, 0); col.push(k[0], k[1], k[2]); gls.push(-1); });
        tri.forEach((t) => idx.push(s + t[0], s + t[1], s + t[2]));
        return self;
      },
      // every shape made inside is moved: at [x, y, z], turn [x, y, z] in degrees, size (one number or three)
      put: (o, fn) => {
        const m = new THREE.Matrix4().compose(new THREE.Vector3().fromArray(o.at || [0, 0, 0]), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.turn || [0, 0, 0]).map((v) => v * RAD), o.order || 'YXZ')),
          new THREE.Vector3().fromArray(Array.isArray(o.size) ? o.size : [o.size || 1, o.size || 1, o.size || 1])), v = new THREE.Vector3(), before = move;
        move = (p) => { v.set(p[0], p[1], p[2]).applyMatrix4(m); const q = [v.x, v.y, v.z]; return before ? before(q) : q; };
        fn(self);
        move = before;
        return self;
      },
      // round body: points [radius, y] from top to bottom; colour: one, or bands [[to, colour], ...] with `to` from 0 to 1
      lathe: (points, colour, o) => {
        const opt = Object.assign({ x: 1, z: 1, nu: 36, nv: 28 }, o), line = opt.straight ? (t) => { const x = t * (points.length - 1), i = Math.min(points.length - 2, Math.floor(x)); return [mix(points[i][0], points[i + 1][0], x - i), mix(points[i][1], points[i + 1][1], x - i)]; } : spline(points);
        return bands(colour, opt.nv, (a, b, n, c) => self.sheet(opt.nu, n, (u, v) => {
          const t = mix(a, b, v), p = line(t), g = u * TAU, r = Math.max(0, p[0]) * (opt.wave ? opt.wave(g, t) : 1), y = p[1] + (opt.lift ? opt.lift(g, t) : 0);
          const q = [Math.sin(g) * r * opt.x, y, Math.cos(g) * r * opt.z];
          return opt.warp ? opt.warp(q, g, t) : q;
        }, c, opt));
      },
      ball: (r, colour, o) => { const s = Array.isArray(r) ? r : [r, r, r], opt = Object.assign({ nu: 28, nv: 18 }, o); return bands(colour, opt.nv, (a, b, n, c) => self.sheet(opt.nu, n, (u, v) => { const g = u * TAU, h = mix(a, b, v) * PI, d = [Math.sin(g) * Math.sin(h), Math.cos(h), Math.cos(g) * Math.sin(h)], q = [d[0] * s[0], d[1] * s[1], d[2] * s[2]]; return opt.warp ? opt.warp(q, d) : q; }, c, opt)); },
      // tube along points [x, y, z]; radius(t); flat < 1 presses it along `up`
      tube: (points, radius, colour, o) => {
        const opt = Object.assign({ nu: 16, nv: 26, flat: 1, up: [0, 0, 1], cut: 0.12 }, o), line = spline(points), r = typeof radius === 'function' ? radius : (t) => radius * pill(t, opt.cut);
        return bands(colour, opt.nv, (a, b, n, c) => self.sheet(opt.nu, n, (u, v) => {
          let t = mix(a, b, v);
          t = opt.even ? t : 0.5 - 0.5 * Math.cos(t * PI);                 // closer together at the round ends
          const p = line(t), T = unit(add(line(Math.min(1, t + 0.01)), line(Math.max(0, t - 0.01)), -1)), up = typeof opt.up === 'function' ? opt.up(p, t) : opt.up;
          const B = unit(cross(T, up)), N = cross(B, T), g = u * TAU, w = r(t);
          return add(add(p, B, Math.cos(g) * w), N, Math.sin(g) * w * (typeof opt.flat === 'function' ? opt.flat(t) : opt.flat));
        }, c, opt));
      },
      // box with round edges; size [x, y, z], r = radius of the edges
      box: (size, r, colour, q) => {
        const o = Object.assign({ exact: true }, q), n = o.n || 5, h = size.map((v) => v / 2), e = Math.min(r, ...h);
        return self.part(() => {
          [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]].forEach(([a, b, c, s], side) => {
            const place = (t, k) => { const w = t * (n * 2 + 1), l = Math.round(w); return l <= n ? -h[k] + e * (1 - Math.cos(l / n * PI / 2)) : h[k] - e * (1 - Math.cos((n * 2 + 1 - l) / n * PI / 2)); };
            self.sheet(n * 2 + 1, n * 2 + 1, (u, v) => {
              const q = [0, 0, 0];
              q[a] = place(s > 0 ? u : 1 - u, a); q[b] = place(1 - v, b); q[c] = s * h[c];
              const inner = q.map((w, k) => clamp(w, -h[k] + e, h[k] - e)), d = [q[0] - inner[0], q[1] - inner[1], q[2] - inner[2]], l = Math.hypot(...d);
              return l > 0 ? inner.map((w, k) => w + d[k] / l * e) : q;
            }, Array.isArray(colour) ? colour[side] : colour, o);
          });
        });
      },
      // flat outline [x, y] made thick (z from 0 to depth) with a round edge; for signs, stars, crowns
      plate: (outline, depth, r, colour, o) => {
        const opt = Object.assign({ steps: 4, exact: true }, o), n = outline.length;
        const norm = outline.map((p, i) => { const a = outline[(i + n - 1) % n], b = outline[(i + 1) % n], d = [b[1] - a[1], a[0] - b[0]], l = Math.hypot(...d) || 1; return [d[0] / l, d[1] / l]; });
        const area = outline.reduce((s, p, i) => { const q = outline[(i + 1) % n]; return s + p[0] * q[1] - p[1] * q[0]; }, 0), sg = area > 0 ? 1 : -1;
        const ring = (i, inset, z) => { const p = outline[i % n], m = norm[i % n]; return [p[0] - m[0] * sg * inset, p[1] - m[1] * sg * inset, z]; };
        return self.part(() => {
          const rows = [], k = opt.steps;
          for (let s = 0; s <= k; s += 1) { const g = s / k * PI / 2; rows.push([r * (1 - Math.sin(g)), r * (1 - Math.cos(g))]); }
          for (let s = 0; s <= k; s += 1) { const g = s / k * PI / 2; rows.push([r * (1 - Math.cos(g)), depth - r * (1 - Math.sin(g))]); }
          const put = (u, row) => ring(Math.round(u * n), row[0], row[1]);
          self.sheet(n, rows.length - 1, (u, v) => put(u, rows[Math.round(v * (rows.length - 1))]), opt.side || colour, opt);
          // also for shapes with a bay, like the roots of a tooth; turned so that they run the same way round as the edge
          const turn = (t) => { const [a, b, c] = t.map((i) => outline[i]); return ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * sg < 0 ? t : [t[0], t[2], t[1]]; };
          const tri = THREE.ShapeUtils.triangulateShape(outline.map((p) => new THREE.Vector2(p[0], p[1])), []).map(turn);
          [[0, 0], [depth, 1]].forEach(([z, top]) => self.patch(outline.map((_, i) => { const e = ring(i, r, z); return [e[0], e[1], z]; }), top ? tri : tri.map((t) => [t[0], t[2], t[1]]), colour));
        });
      },
      done: () => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        g.setAttribute('gloss', new THREE.Float32BufferAttribute(gls, 1));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        g.setIndex(idx);
        return g;
      },
    };
    function bands(colour, nv, fn) {
      if (!Array.isArray(colour)) return fn(0, 1, nv, colour);
      const all = () => { let a = 0; colour.forEach(([b, c]) => { fn(a, b, Math.max(2, Math.round(nv * (b - a))), c); a = b; }); };
      if (open) all(); else self.part(all);
      return self;
    }
    function close(flip) {
      let vol = 0;
      const seen = new Map(), sum = [], own = new Int32Array(pos.length / 3 - from);
      for (let i = from; i < pos.length / 3; i += 1) {
        const k = Math.round(pos[3 * i] * 2e4) + ',' + Math.round(pos[3 * i + 1] * 2e4) + ',' + Math.round(pos[3 * i + 2] * 2e4);
        if (!seen.has(k)) { seen.set(k, sum.length); sum.push([0, 0, 0]); }
        own[i - from] = seen.get(k);
      }
      for (let i = fromIdx; i < idx.length; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => { const v = idx[i + k] * 3; return [pos[v], pos[v + 1], pos[v + 2]]; }), n = cross(add(b, a, -1), add(c, a, -1));
        vol += a[0] * n[0] + a[1] * n[1] + a[2] * n[2];
        for (let k = 0; k < 3; k += 1) { const s = sum[own[idx[i + k] - from]]; s[0] += n[0]; s[1] += n[1]; s[2] += n[2]; }
      }
      const s = (vol < 0) !== !!flip ? -1 : 1;
      if (s < 0) for (let i = fromIdx; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
      for (let i = from; i < pos.length / 3; i += 1) { const n = unit(sum[own[i - from]]); nor[3 * i] = n[0] * s; nor[3 * i + 1] = n[1] * s; nor[3 * i + 2] = n[2] * s; }
    }
    return self;
  }

  // ---------- materials ----------
  // CURL bends a limb that hangs down from its origin like a rubber hose: uCurl = angle over the length uLong, forwards if positive.
  const CURL = ['uniform float uCurl;', 'uniform float uLong;',
    'void curl(inout vec3 p, inout vec3 n){ float s = -p.y; if (abs(uCurl) < 0.001 || s <= 0.0) return;',
    '  float a = uCurl * min(s, uLong) / uLong, r = uLong / uCurl, over = max(0.0, s - uLong), ca = cos(a), sa = sin(a), z = p.z;',
    '  p.y = -r * sa - over * ca + z * sa; p.z = r * (1.0 - ca) + over * sa + z * ca;',
    '  n = vec3(n.x, n.y * ca + n.z * sa, n.z * ca - n.y * sa); }'].join('\n');
  const TOON_V = ['varying vec3 vN;', 'varying vec3 vEye;', 'varying vec3 vInk;', 'varying float vGloss;', 'varying vec2 vAt;', 'attribute float gloss;', '#include <common>', '#include <shadowmap_pars_vertex>', CURL,
    'void main(){', '#include <beginnormal_vertex>', '#include <begin_vertex>', 'curl(transformed, objectNormal);', '#include <defaultnormal_vertex>', '#include <project_vertex>', '#include <worldpos_vertex>', '#include <shadowmap_vertex>',
    'vN = normalize(transformedNormal); vEye = -mvPosition.xyz; vInk = color; vGloss = gloss; vAt = uv; }'].join('\n');
  const TOON_F = ['uniform vec3 uShade;', 'uniform float uEdge;', 'uniform float uGlow;', 'uniform sampler2D uMap;', 'uniform float uHasMap;', 'varying vec3 vN;', 'varying vec3 vEye;', 'varying vec3 vInk;', 'varying float vGloss;', 'varying vec2 vAt;',
    '#include <common>', '#include <bsdfs>', '#include <lights_pars_begin>', '#include <shadowmap_pars_fragment>', '#include <shadowmask_pars_fragment>',
    'void main(){', '  vec3 n = normalize(vN), e = normalize(vEye), l = directionalLights[0].direction, base = vInk;',
    '  if (uHasMap > 0.5) base *= texture2D(uMap, vAt).rgb;',
    '  float d = dot(n, l), lit = min(smoothstep(uEdge - 0.035, uEdge + 0.035, d), smoothstep(0.3, 0.7, getShadowMask()));',
    '  vec3 shade = base * uShade, c = mix(shade, base, lit);',
    '  c *= mix(1.0, 0.93, smoothstep(-0.45, -0.55, d));',                                                   // third step, on the far side
    '  if (vGloss < 0.5) c = mix(c, min(vec3(1.0), base * 1.05 + 0.03), lit * smoothstep(0.80, 0.86, d) * 0.6);',   // where the light falls straight on
    // shine of hair: gloss 1 = a spot on every lock, gloss 2 = a ring round the head with a jagged edge (u = round, v = down)
    '  vec3 h = normalize(l + e * 0.9 + vec3(0.0, 0.25, 0.0)); float g = 0.0;',
    '  if (vGloss > 1.5) { float z = abs(fract(vAt.x * 17.0) - 0.5) * 0.05 + abs(fract(vAt.x * 11.0 + 0.3) - 0.5) * 0.04; g = smoothstep(0.0, 0.008, vAt.y - 0.37 - z) * smoothstep(0.0, 0.008, 0.52 - z - vAt.y) * smoothstep(0.25, 0.3, dot(n, h)) * lit * 0.8; }',
    '  else if (vGloss > 0.5) g = smoothstep(0.962, 0.974, dot(n, h)) * lit;',
    '  c = mix(c, base * 1.25 + vec3(0.16, 0.10, 0.07), g);',
    '  c += uGlow * base;', '  gl_FragColor = vec4(c, 1.0);', '#include <colorspace_fragment>', '}'].join('\n');
  const LINE_V = ['varying vec3 vInk;', 'attribute float gloss;', 'uniform float uWide;', 'uniform float uPixel;', '#include <common>', CURL,
    'void main(){', 'vec3 p = position, n = normal; curl(p, n);', 'vec4 mv = modelViewMatrix * vec4(p, 1.0); vec3 o = normalize(normalMatrix * n);',
    'float w = max(uWide, uPixel * -mv.z); mv.xyz += o * w; mv.z -= w * 0.6; vInk = color; gl_Position = projectionMatrix * mv; if (gloss < -0.5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0); }'].join('\n');
  // the line takes a little of the colour it goes round: dark brown at dark hair, light brown at a white wall
  const LINE_F = ['varying vec3 vInk;', 'uniform vec3 uInk;', 'uniform float uMix;', 'void main(){ gl_FragColor = vec4(mix(uInk, vInk * vInk * vec3(0.5, 0.33, 0.26), uMix), 1.0);', '#include <colorspace_fragment>', '}'].join('\n');

  // One pen for a whole scene: it knows the light, the width of the line and how large one point of the screen is.
  function pen(THREE, options) {
    const o = Object.assign({ line: 0.006, ink: '#6B3F2C', shade: '#E3BDB4' }, options), shared = { uWide: { value: o.line }, uPixel: { value: 0.001 }, uInk: { value: new THREE.Color(o.ink) } };
    const empty = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    empty.needsUpdate = true;
    function paint(p) {
      const q = p || {}, m = new THREE.ShaderMaterial({ vertexShader: TOON_V, fragmentShader: TOON_F, lights: true, vertexColors: true, side: q.side === undefined ? THREE.FrontSide : q.side,
        uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.lights, { uShade: { value: new THREE.Color(q.shade || o.shade) }, uEdge: { value: q.edge === undefined ? 0.02 : q.edge }, uGlow: { value: q.glow || 0 }, uMap: { value: null }, uHasMap: { value: q.map ? 1 : 0 }, uCurl: { value: 0 }, uLong: { value: q.long || 1 } }]) });
      m.uniforms.uMap.value = q.map || empty;
      return m;
    }
    function line(p) {
      const q = p || {};
      return new THREE.ShaderMaterial({ vertexShader: LINE_V, fragmentShader: LINE_F, vertexColors: true, side: THREE.BackSide,
        uniforms: { uWide: q.wide ? { value: q.wide } : shared.uWide, uPixel: shared.uPixel, uInk: q.ink ? { value: new THREE.Color(q.ink) } : shared.uInk, uMix: { value: q.mix === undefined ? 0.45 : q.mix }, uCurl: { value: 0 }, uLong: { value: q.long || 1 } } });
    }
    const plain = paint(), plainLine = line();
    // A mesh with its outline. curl: the length of a limb that bends; mesh.curl(angle) bends it.
    function draw(geometry, q) {
      const p = q || {}, own = p.curl || p.map || p.shade || p.edge !== undefined || p.glow || p.side !== undefined;
      const mat = p.paint || (own ? paint(Object.assign({}, p, { long: p.curl })) : plain), mesh = new THREE.Mesh(geometry, mat);
      mesh.castShadow = p.cast !== false;
      mesh.receiveShadow = p.receive !== false;
      if (p.line !== false) {
        const lm = p.curl || p.wide || p.mix !== undefined || p.ink ? line({ long: p.curl, wide: p.wide, mix: p.mix, ink: p.ink }) : plainLine, hull = new THREE.Mesh(geometry, lm);
        hull.raycast = () => {};
        mesh.add(hull);
        mesh.hull = hull;
        mesh.curl = (a) => { mat.uniforms.uCurl.value = a; lm.uniforms.uCurl.value = a; };
      }
      return mesh;
    }
    // before every picture: the line is never thinner than `least` points of the screen
    const fit = (camera, high, least) => { shared.uPixel.value = 2 * Math.tan(camera.fov * RAD / 2) / high * (least || 0.9); };
    return { paint: paint, line: line, draw: draw, fit: fit, shared: shared };
  }

  // Sunlight for a room about `size` wide, from the front, above left.
  function sun(THREE, size, map) {
    const s = new THREE.DirectionalLight('#FFFFFF', 1);
    s.castShadow = true;
    s.shadow.mapSize.set(map, map);
    s.shadow.radius = 1.6;
    s.shadow.bias = -0.0008;
    s.shadow.normalBias = 0.012;
    Object.assign(s.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.1, far: size * 6 });
    return s;
  }

  // A drawing as a texture: draw(pen, width, height).
  function picture(THREE, w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.flipY = false;
    return t;
  }

  window.DenteToon = { Soup: Soup, pen: pen, sun: sun, picture: picture, spline: spline, pill: pill, ease: ease, mix: mix, clamp: clamp, unit: unit, cross: cross, add: add, RAD: RAD };
})();
