// The stage of the article games (Phase 2, P2-A4): the picture, the light, the camera and the drawn materials. Knows no game and no page: it
// gets a canvas. Needs three.js and toon.js. Classic script (window.DenteGameWorld). Lengths in millimetres, as in teeth.js.
// Screen places are in CSS pixels of the canvas. The camera keeps what matters inside the part of the frame that no panel covers (room).
(function () {
  'use strict';
  const PI = Math.PI;

  // The toon light of the site, with a light edge on the shaded side; for teeth also: yellow plaque with a drawn border (dirt, per point),
  // a white flash (flash, per point), a yellow natural colour (uStain); for gum: a red tint (uTint).
  const NOISE = ['float h1(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
    'float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);',
    ' return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y),',
    ' mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }'].join('\n');
  const PLAQUE = ['float dk = vDirt + (ns(vPos * 0.95 + 9.0) - 0.5) * 0.62, dm = smoothstep(0.47, 0.50, dk), de = dm * (1.0 - smoothstep(0.50, 0.565, dk));',
    'if (vDirt < 0.02) { dm = 0.0; de = 0.0; }',
    'vec3 pq = mix(vec3(0.93, 0.62, 0.13), vec3(0.98, 0.76, 0.27), step(0.40, ns(vPos * 0.8 + 3.0)));',
    'base = mix(base, pq, dm); base = mix(base, vec3(0.42, 0.2, 0.05), de);'].join('\n');
  const swap = (text, from, to) => { if (!text.includes(from)) throw new Error('game-world: toon.js has changed, not found: ' + from); return text.replace(from, () => to); };
  function rim(m, o) {
    m.uniforms.uTint = { value: 0 }; m.uniforms.uStain = { value: 0 }; m.uniforms.uRim = { value: o.rim };
    m.vertexShader = 'attribute float dirt; attribute float flash; varying float vDirt; varying float vFlash; varying vec3 vPos;\n' + swap(m.vertexShader, 'vAt = uv; }', 'vAt = uv; vDirt = dirt; vFlash = flash; vPos = position; }');
    let f = swap(m.fragmentShader, 'base = vInk;', 'base = vInk;\n' + (o.dirt ? PLAQUE : '') + ' base = mix(base, vec3(0.95, 0.12, 0.09), uTint); base *= mix(vec3(1.0), vec3(0.97, 0.80, 0.42), uStain);');
    f = swap(f, '  c += uGlow * base;', '  { float f = 1.0 - max(dot(n, e), 0.0); c = mix(c, min(vec3(1.0), c * 1.18 + vec3(0.10, 0.09, 0.08)), smoothstep(0.66, 0.70, f) * step(0.12, d) * uRim); }\n  c = mix(c, vec3(1.0), vFlash); c += uGlow * base;');
    m.fragmentShader = 'uniform float uTint; uniform float uStain; uniform float uRim; varying float vDirt; varying float vFlash; varying vec3 vPos;\n' + (o.dirt ? NOISE + '\n' : '') + f;
    return m;
  }

  function create(canvas, options) {
    const THREE = window.THREE, TN = window.DenteToon, mix = TN.mix;
    const o = Object.assign({ detail: 1, shadow: 2048, light: 46, line: 0.17, ink: '#4a1c2a', shade: '#e2b3b9' }, options);
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const pen3 = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!o.still });
    pen3.shadowMap.enabled = true;
    pen3.shadowMap.type = THREE.PCFShadowMap;
    pen3.toneMapping = THREE.NoToneMapping;
    pen3.setClearColor(0, 0);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 20, 900), pen = TN.pen(THREE, { line: o.line, ink: o.ink, shade: o.shade });
    const sun = TN.sun(THREE, o.light, o.shadow);
    Object.assign(sun.shadow, { bias: -0.0006, normalBias: 0.35 });
    Object.assign(sun.shadow.camera, { near: 10, far: 300 });
    scene.add(sun, sun.target);
    const thing = rim(pen.paint({ shade: '#c99fb4', edge: 0.02 }), { rim: 0.6 });

    // ---------- meshes ----------
    const Soup = () => TN.Soup(THREE, o.detail);
    // a mesh with its outline, standing in `parent`
    function put(geometry, paint, line, parent, cast) {
      const m = new THREE.Mesh(geometry, paint);
      m.castShadow = cast !== false;
      m.receiveShadow = true;
      if (line) { const h = new THREE.Mesh(geometry, line); h.raycast = () => {}; m.add(h); m.hull = h; }
      parent.add(m);
      return m;
    }
    const soup = (fill, line, parent, paint) => { const s = Soup(); fill(s); return put(s.done(), paint || thing, pen.line(line), parent || scene); };

    // ---------- camera ----------
    const view = { p: V(0, 0, 200), t: V(0, 0, 0), tp: V(0, 0, 200), tt: V(0, 0, 0), dx: 0, dy: 0, tdx: 0, tdy: 0 };
    const room = { left: 0, right: 0, top: 0, bottom: 0 };        // what the panels cover on each side, in CSS pixels
    let W = 1, H = 1, ratio = 1;
    // Look at `target` from `dir`, so near that a box of wide × high just fits into the free part of the frame.
    function frame(target, dir, wide, high, snap) {
      const tan = Math.tan(camera.fov * PI / 360), fw = Math.max(80, W - room.left - room.right), fh = Math.max(80, H - room.top - room.bottom);
      view.tt.copy(target);
      view.tp.copy(target).addScaledVector(V(dir.x, dir.y, dir.z).normalize(), H / 2 / tan / Math.min(fh / high, fw / wide));
      view.tdx = (room.left - room.right) / 2; view.tdy = (room.top - room.bottom) / 2;
      if (snap) { view.t.copy(view.tt); view.p.copy(view.tp); view.dx = view.tdx; view.dy = view.tdy; }
    }
    const tmp = V(0, 0, 0), up = V(0, 1, 0);
    function place(sway) {
      camera.position.copy(view.p);
      camera.lookAt(view.t);
      camera.setViewOffset(W, H, -view.dx - (sway ? sway.x : 0), -view.dy - (sway ? sway.y : 0), W, H);
      camera.updateMatrixWorld();
      // the light stays above the left shoulder of whoever looks
      sun.position.copy(view.t).add(tmp.set(-46, 70, 84).applyAxisAngle(up, Math.atan2(view.p.x - view.t.x, view.p.z - view.t.z)));
      sun.target.position.copy(view.t);
    }
    function render(dt, snap, sway) {
      const f = snap ? 1 : 1 - Math.pow(0.004, dt);
      view.p.lerp(view.tp, f); view.t.lerp(view.tt, f);
      view.dx = mix(view.dx, view.tdx, f); view.dy = mix(view.dy, view.tdy, f);
      place(sway);
      pen3.render(scene, camera);
    }
    function size(w, h, r) {
      W = w; H = h; ratio = r;
      pen3.setPixelRatio(r);
      pen3.setSize(w, h, false);
      camera.aspect = w / h;
      pen.fit(camera, h, h > w ? 1.2 : 1.35);
      place();
    }

    // ---------- between the picture and the screen ----------
    const at = (v) => { tmp.copy(v).project(camera); return { x: (tmp.x + 1) / 2 * W, y: (1 - tmp.y) / 2 * H }; };
    const ray = new THREE.Raycaster(), spot = new THREE.Vector2(), sheet = new THREE.Plane(V(0, 0, 1), 0);
    const cast = (x, y) => ray.setFromCamera(spot.set(x / W * 2 - 1, 1 - y / H * 2), camera);
    const plane = (x, y, out) => { cast(x, y); return ray.ray.intersectPlane(sheet, out); };        // where the finger is on the sheet z = 0
    const hit = (x, y, list) => { cast(x, y); return ray.intersectObjects(list, false)[0] || null; };

    // Gives all graphics memory back. The canvas cannot be used again.
    function close() {
      const paints = new Set(), shapes = new Set();
      scene.traverse((m) => { if (m.geometry) shapes.add(m.geometry); if (m.material) paints.add(m.material); });
      shapes.forEach((g) => g.dispose());
      paints.forEach((m) => { Object.values(m.uniforms || {}).forEach((u) => { if (u.value && u.value.isTexture) u.value.dispose(); }); m.dispose(); });
      if (sun.shadow.map) sun.shadow.map.dispose();
      pen3.dispose();
      pen3.forceContextLoss();
    }

    return {
      THREE: THREE, V: V, Soup: Soup, pen: pen, rim: rim, put: put, soup: soup, thing: thing, scene: scene, camera: camera, renderer: pen3, sun: sun, view: view, room: room, detail: o.detail,
      frame: frame, place: place, render: render, size: size, at: at, plane: plane, hit: hit, close: close,
      get W() { return W; }, get H() { return H; }, get ratio() { return ratio; }, get tall() { return W / H < 1.05; }, get low() { return H < 340; },
    };
  }

  window.DenteGameWorld = { create: create };
})();
