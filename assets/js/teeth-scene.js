// The dental model as a 3D scene (Phase 2, P2-A1): materials, studio light and the two jaws of teeth.js, drawn with three.js
// (assets/vendor/three.min.js). Knows nothing about the page: braces.js moves it, the brushing game can use the same parts.
// The colours of the materials and the light stand here (Phase 2 rules).
(function () {
  'use strict';
  const T = window.DenteTeeth, FIT = window.DenteTeethFit;

  const COLOURS = {
    neck: '#F3E0C2', body: '#FAF8F3', tip: '#E9F0F4', groove: '#E2C3A2',
    gum: '#EC8580', gumLight: '#F6AAA0', gumDeep: '#D35F62',
    base: '#FFFCF7', steel: '#C9CED6', elastic: ['#F2701F', '#FFC83D'],
  };

  // Light of a small studio: a big soft window above left, a warm one on the right, a bright strip behind. Drawn as a room once, then
  // used for all reflections.
  function studio(THREE, renderer) {
    const room = new THREE.Scene(), add = (w, h, x, y, z, colour, power) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      room.add(m);
    };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: { a: { value: new THREE.Color('#FFFAF4') }, b: { value: new THREE.Color('#EFCDB8') } },
      vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float h; uniform vec3 a; uniform vec3 b; void main(){ gl_FragColor = vec4(mix(b * 0.85, a * 1.0, smoothstep(-0.8, 0.6, h)), 1.0); }',
    }));
    room.add(sky);
    add(15, 10, -13, 13, 18, '#FFFEFB', 21);
    add(5, 9, 16, 10, 18, '#FFF6E8', 9);
    add(7, 16, 21, 5, 9, '#FFE3C2', 3.2);
    add(26, 5, 0, 16, -20, '#FFF1DC', 5);
    add(5, 14, -23, 2, 2, '#FFF6EA', 2.4);
    add(30, 12, 0, -22, 8, '#FFC79F', 1.5);
    add(9, 3, 4, -1, 26, '#7A4A2E', 0.25);
    const maker = new THREE.PMREMGenerator(renderer), map = maker.fromScene(room, 0.025).texture;
    maker.dispose();
    return map;
  }

  function geometry(THREE, m, colour) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(m.nor, 3));
    if (colour) g.setAttribute('color', new THREE.BufferAttribute(colour, 3));
    g.setIndex(m.idx);
    return g;
  }

  // Built in small steps, so that the page stays quick to the touch meanwhile. Returns a promise.
  const breath = () => new Promise((done) => window.setTimeout(done, 0));
  async function build(THREE, renderer, options) {
    const o = Object.assign({ fine: true, shadow: 2048 }, options), scene = new THREE.Scene(), rgb = (c) => new THREE.Color(c);
    scene.environment = studio(THREE, renderer);
    await breath();
    scene.environmentIntensity = 0.66;
    const key = new THREE.DirectionalLight('#FFFAF3', 1.35);
    key.position.set(-36, 40, 74);
    key.shadow.intensity = 0.62;
    key.castShadow = true;
    key.shadow.mapSize.set(o.shadow, o.shadow);
    key.shadow.radius = 2.2;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.25;
    Object.assign(key.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 20, far: 170 });
    const rim = new THREE.DirectionalLight('#FFC58F', 0.9);
    rim.position.set(48, 18, -40);
    scene.add(key, key.target, rim);

    // ---------- materials ----------
    // Enamel and gum let some light through: the shaded side keeps a warm glow instead of going grey. Added to the light three.js works out.
    // skin: how fine (across, up) and how high the small unevenness of the surface is, so that a reflection breaks up a little.
    const glow = (mat, colour, wrap, edge, skin) => {
      mat.onBeforeCompile = (s) => {
        s.uniforms.uGlow = { value: rgb(colour) };
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSkin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkin = position;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', ['#include <common>', 'uniform vec3 uGlow;', 'varying vec3 vSkin;',
          'float chance(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
          'float bumps(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);',
          '  return mix(mix(mix(chance(i), chance(i + vec3(1,0,0)), f.x), mix(chance(i + vec3(0,1,0)), chance(i + vec3(1,1,0)), f.x), f.y),',
          '    mix(mix(chance(i + vec3(0,0,1)), chance(i + vec3(1,0,1)), f.x), mix(chance(i + vec3(0,1,1)), chance(i + vec3(1,1,1)), f.x), f.y), f.z); }'].join('\n'))
          .replace('#include <clearcoat_normal_fragment_maps>', ['#include <clearcoat_normal_fragment_maps>',
            '{ float h = bumps(vSkin * vec3(' + skin[0].toFixed(2) + ', ' + skin[1].toFixed(2) + ', ' + skin[0].toFixed(2) + ') + 40.0) * ' + skin[2].toFixed(3) + ';',
            '  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px);',
            '  float d = dot(px, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2);',
            '  normal = normalize(abs(d) * normal - g);',
            '  vec3 eye = normalize(vViewPosition); float nv = dot(normal, eye); if (nv < 0.16) normal = normalize(normal + eye * (0.16 - nv));',   // no dark line at the outline
            '#ifdef USE_CLEARCOAT', '  clearcoatNormal = normal;', '#endif', '}'].join('\n'))
          .replace('#include <lights_fragment_end>', ['#include <lights_fragment_end>',
            '#if NUM_DIR_LIGHTS > 0',
            '{ float soft = dot(normal, directionalLights[0].direction);',
            '  float in1 = clamp((soft + ' + wrap.toFixed(2) + ') / ' + (1 + wrap).toFixed(2) + ', 0.0, 1.0) - clamp(soft, 0.0, 1.0);',
            '  float side = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.5);',
            '  reflectedLight.directDiffuse += diffuseColor.rgb * uGlow * (in1 * 0.55 + side * ' + edge.toFixed(2) + '); }',
            '#endif'].join('\n'));
      };
      return mat;
    };
    const enamel = glow(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, ior: 1.5, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1 }), '#FFE4C8', 0.5, 0.1, [0.5, 1.9, 0.012]);
    const flesh = glow(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.9, clearcoatRoughness: 0.13, envMapIntensity: 1 }), '#FF8A78', 0.6, 0.16, [1.5, 1.5, 0.035]);
    const plaster = new THREE.MeshPhysicalMaterial({ color: COLOURS.base, roughness: 0.62, clearcoat: 0.15, clearcoatRoughness: 0.5 });
    const steel = new THREE.MeshStandardMaterial({ color: COLOURS.steel, metalness: 1, roughness: 0.19, envMapIntensity: 1.55 });
    const rubber = COLOURS.elastic.map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.25 }));

    // ---------- shared shapes ----------
    const [neck, body, tip, groove] = [COLOURS.neck, COLOURS.body, COLOURS.tip, COLOURS.groove].map(rgb);
    const crowns = {};
    for (const name of Object.keys(T.CROWNS)) {
      const c = T.CROWNS[name], m = o.fine ? T.crownMesh(c, 64, 26, c.back ? 18 : 9) : T.crownMesh(c, 44, 18, c.back ? 13 : 6), col = new Float32Array(m.pos.length), v = new THREE.Color();
      for (let i = 0; i < col.length; i += 3) {
        v.copy(neck).lerp(body, T.ease(0, 0.5, m.info[i])).lerp(tip, 0.75 * m.info[i + 1]).lerp(groove, 0.5 * m.info[i + 2]);
        const dark = 1 - 0.5 * T.ease(0.22, 0.02, m.info[i]);           // the light does not reach the line where the gum starts
        col[i] = v.r * dark; col[i + 1] = v.g * dark; col[i + 2] = v.b * dark;
      }
      crowns[name] = geometry(THREE, m, col);
      if (c.back) await breath();
    }
    const bracket = geometry(THREE, T.bracketMesh()), molar = geometry(THREE, T.tubeMesh()), ring = geometry(THREE, T.elasticMesh());

    // ---------- a jaw ----------
    const M4 = new THREE.Matrix4(), set = (obj, m) => { M4.set(m[0], m[3], m[6], m[9], m[1], m[4], m[7], m[10], m[2], m[5], m[8], m[11], 0, 0, 0, 1); obj.matrix.copy(M4); obj.matrixWorldNeedsUpdate = true; };
    const still = (mesh, parent, cast) => { mesh.matrixAutoUpdate = false; mesh.castShadow = cast !== false; mesh.receiveShadow = true; parent.add(mesh); return mesh; };
    function makeJaw(name, high) {
      const group = new THREE.Group(), fit = FIT[name], straight = T.poses(name, fit, 1), seats = T.bracketSeats(name, fit), J = T.JAWS[name];
      const teeth = straight.map((m, k) => still(new THREE.Mesh(crowns[J.teeth[k % 7]], enamel), group));
      const metal = straight.map((m, k) => still(new THREE.Mesh(k % 7 > 4 ? molar : bracket, steel), group));
      const rings = straight.map((m, k) => (k % 7 > 4 ? null : still(new THREE.Mesh(ring, rubber[(k % 7 + (k > 6 ? 1 : 0)) % 2]), group)));
      // the slot of a bracket on the other side runs the other way round (mirrored tooth), its elastic and metal are the same both ways
      const g = T.gumMesh(name, fit), col = new Float32Array(g.pos.length), v = new THREE.Color(), base = rgb(COLOURS.gum), light = rgb(COLOURS.gumLight), deep = rgb(COLOURS.gumDeep);
      for (let i = 0; i < col.length; i += 3) {
        const under = g.info[i];
        v.copy(base).lerp(light, 0.6 * T.ease(2.4, 0.5, under)).lerp(deep, 0.3 * T.ease(3, 9, under)).lerp(deep, 0.6 * g.info[i + 1]);
        col[i] = v.r; col[i + 1] = v.g; col[i + 2] = v.b;
      }
      const rest = { pos: g.pos.slice(), hang: g.hang, stiff: g.stiff }, gum = still(new THREE.Mesh(geometry(THREE, g, col), flesh), group);
      const foot = T.baseMesh(name, high), base3 = still(new THREE.Mesh(geometry(THREE, foot), plaster), group);
      const first = T.wirePoints(name, straight, seats, 9), wire = T.tube(first, T.WIRE, 8, false);
      const line = still(new THREE.Mesh(geometry(THREE, wire), steel), group);
      line.frustumCulled = false;
      return {
        group: group, teeth: teeth, gum: gum, foot: foot, base: base3,
        set: (t) => {
          const now = T.poses(name, fit, t);
          now.forEach((m, k) => { set(teeth[k], m); const b = T.times(m, seats[k].m); set(metal[k], b); if (rings[k]) set(rings[k], b); });
          T.gumFollow(rest, straight, now, g.pos);
          gum.geometry.attributes.position.needsUpdate = true;
          gum.geometry.attributes.normal.array.set(T.gumNormals(g, g.pos));
          gum.geometry.attributes.normal.needsUpdate = true;
          T.tube(T.wirePoints(name, now, seats, 9), T.WIRE, 8, false, wire);
          line.geometry.attributes.position.needsUpdate = true;
          line.geometry.attributes.normal.needsUpdate = true;
        },
      };
    }
    const lower = makeJaw('lower', 5);
    await breath();
    const upper = makeJaw('upper', 5);
    await breath();

    // ---------- together ----------
    // tilt (up / down) > spin (round) > the jaws. The upper jaw is the same kind of jaw turned over and hangs on a hinge at the back.
    const tilt = new THREE.Group(), spin = new THREE.Group(), hinge = new THREE.Group(), high = new THREE.Group(), low = new THREE.Group();
    const MID = -20, HINGE = [0, 6, -58];
    upper.group.rotation.z = Math.PI;
    hinge.position.set(HINGE[0], HINGE[1], HINGE[2] - MID);
    high.position.set(-HINGE[0], -HINGE[1], -HINGE[2]);
    high.add(upper.group);
    hinge.add(high);
    low.position.z = -MID;
    low.add(lower.group);
    spin.add(hinge, low);
    tilt.add(spin);
    scene.add(tilt);

    // the soft shadow under the base: the outline of the base, blurred, on a plane
    const paper = document.createElement('canvas'), size = 256, pen = paper.getContext('2d');
    paper.width = size; paper.height = size;
    pen.filter = 'blur(13px)';
    pen.fillStyle = '#7A3410';
    pen.beginPath();
    lower.foot.line.forEach((p, i) => pen[i ? 'lineTo' : 'moveTo'](size / 2 + p[0] * 1.9, size / 2 + (p[1] - MID) * 1.9));
    pen.fill();
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(size / 1.9, size / 1.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(paper), transparent: true, depthWrite: false, opacity: 0.5 }));
    shade.material.map.colorSpace = THREE.SRGBColorSpace;
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = lower.foot.bottom - 0.6;
    spin.add(shade);

    const state = { t: -1 };
    return {
      scene: scene, tilt: tilt, spin: spin, hinge: hinge, low: low, shade: shade, key: key, upper: upper, lower: lower,
      rubber: rubber,                                // the two materials of the elastics, in turn round each jaw (braces.js gives them their colour)
      // t: slider 0-1 | open: degrees the jaw is open
      set: (t, open) => {
        if (t !== state.t) { upper.set(t); lower.set(t); state.t = t; }
        upper.group.position.y = T.fitAt(FIT.close.map((v) => [v]), t)[0] + 0.05;
        hinge.rotation.x = -open * Math.PI / 180;
      },
    };
  }

  window.DenteTeethScene = { build: build, COLOURS: COLOURS };
})();
