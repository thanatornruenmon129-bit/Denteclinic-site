// P2-A3b: how the blocks stand, and the camera. look(): one or more blocks large; stand(): a whole side; bake(): the pictures for the page.
(function () {
  'use strict';
  const T = window.DenteToon, RAD = Math.PI / 180, YAW = 22, PITCH = 15;
  // left and right side: block, place [x, z] of its middle, its own turn, what it stands on
  const SIDES = {
    tower: [
      { id: 'arch', at: [0, 0], turn: 0 },
      { id: 'E2', at: [0.06, 0.02], turn: -4, on: ['arch'] }, { id: 'T', at: [-0.09, 0], turn: 5, on: ['E2'] }, { id: 'N', at: [0.09, -0.02], turn: -5, on: ['T'] }, { id: 'E1', at: [-0.05, 0.02], turn: 3, on: ['N'] }, { id: 'D', at: [0.06, 0], turn: -7, on: ['E1'] },
    ],
    loose: [{ id: 'star', at: [0, 0], turn: 9 }, { id: 'half', at: [-0.02, 0.02], turn: -3, on: ['star'] }, { id: 'ball', at: [0.84, 0.44], turn: 0 }],
    castle: [
      { id: 'plank', at: [0, 0], turn: 0 }, { id: 'heart', at: [-0.56, 0.02], turn: 4, on: ['plank'] }, { id: 'tooth', at: [0.52, 0], turn: -4, on: ['plank'] },
      { id: 'bridge', at: [0, 0], turn: 1.5, on: ['heart', 'tooth'] }, { id: 'towerL', at: [-0.72, 0.05], turn: 0, on: ['bridge'] }, { id: 'mint', at: [0.02, 0], turn: -5, on: ['bridge'] }, { id: 'towerR', at: [0.73, 0.02], turn: 0, on: ['bridge'] }, { id: 'roof', at: [0.02, 0], turn: 3, on: ['mint'] },
    ],
  };
  const canvas = document.getElementById('c'), r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; r.setPixelRatio(1); r.setClearColor('#FFE3C6', 1);
  const scene = new THREE.Scene(), pen = T.pen(THREE, { line: 0.0095, shade: '#ECC8B8' }), sun = T.sun(THREE, 5, 4096), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60), have = {};
  pen.shared.uPixel.value = 0;
  scene.add(sun, sun.target);
  let blocks = null;
  // the light of the room as the visitor sees it there: from the left, above, in front; a little more from the left, so that a block may be
  // turned a few degrees and its right side still lies in the shade
  function face(yaw, pitch, x, y) {
    const a = yaw * RAD, p = pitch * RAD, side = [Math.cos(a), 0, -Math.sin(a)], ahead = [Math.sin(a), 0, Math.cos(a)];
    cam.position.set(x * side[0] + 20 * ahead[0] * Math.cos(p), y + 20 * Math.sin(p), x * side[2] + 20 * ahead[2] * Math.cos(p));
    cam.lookAt(x * side[0], y, x * side[2]); cam.updateMatrixWorld();
    const s = [-3.6, 6, 4.6].map((v) => v * 1.5);
    sun.target.position.set(x * side[0], y, x * side[2]);
    sun.position.set(x * side[0] + s[0] * side[0] + s[2] * ahead[0], y + s[1], x * side[2] + s[0] * side[2] + s[2] * ahead[2]);
  }
  let ink = 0.0095;
  function setInk(v) { ink = v; pen.shared.uWide.value = v; Object.keys(have).forEach((k) => { scene.remove(have[k]); delete have[k]; }); blocks = null; }
  function get(id) { if (!blocks) blocks = window.DenteBlocks.make(THREE, pen, { ink: ink }); if (!have[id]) { have[id] = blocks[id](); scene.add(have[id]); } return have[id]; }
  function hide() { Object.values(have).forEach((b) => { b.visible = false; }); }
  function place(side) {
    hide();
    const top = {};
    SIDES[side].forEach((q) => { const b = get(q.id), y = q.on ? Math.max(...q.on.map((o) => top[o])) : 0; b.visible = true; b.position.set(q.at[0], y, q.at[1]); b.rotation.y = q.turn * RAD; q.y = y; top[q.id] = y + b.userData.h; });
  }
  function shoot(w, h, x, y, unit, yaw, pitch) {         // unit: points of the screen for one unit
    r.setSize(w, h, false); canvas.style.cssText = `width:${w}px;height:${h}px`;
    Object.assign(cam, { left: -w / 2 / unit, right: w / 2 / unit, top: h / 2 / unit, bottom: -h / 2 / unit }); cam.updateProjectionMatrix();
    face(yaw === undefined ? YAW : yaw, pitch === undefined ? PITCH : pitch, x, y); r.render(scene, cam);
  }
  const ready = Promise.all([document.fonts.load('600 40px Kanit', 'DENTE')]);
  window.look = async (ids, o) => { await ready; const q = Object.assign({ w: 420, h: 420, unit: 260, yaw: YAW, pitch: PITCH }, o); hide(); const n = ids.length; ids.forEach((id, i) => { const b = get(id); b.visible = true; const a = q.yaw * RAD, x = (i - (n - 1) / 2) * q.w / q.unit; b.position.set(x * Math.cos(a), 0, -x * Math.sin(a)); b.rotation.y = 0; }); shoot(q.w * n, q.h, 0, 0.5, q.unit, q.yaw, q.pitch); };
  window.stand = async (side, o) => { await ready; const q = Object.assign({ w: 560, h: 900, unit: 130, x: 0.6, y: 3 }, o); place(side); shoot(q.w, q.h, q.x, q.y, q.unit); };

  // ---------- the pictures for the page ----------
  // A block and what darkens it are two pictures: the shadow of the blocks above fades while they are in the air.
  const each = (b, fn) => b.traverse((m) => { if (m.isMesh) fn(m); });
  const NOTHING = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const count = pen.paint({ side: THREE.DoubleSide });   // red: light kept away by others, green: light that could come
  count.fragmentShader = count.fragmentShader.replace(/gl_FragColor = vec4\(c, 1\.0\);\s*#include <colorspace_fragment>/, 'float k = max(0.0, d); gl_FragColor = vec4((1.0 - getShadowMask()) * k, k, 0.0, 1.0);');
  const AROUND = []; for (let i = 0; i < 64; i += 1) { const y = (i + 0.5) / 64, a = i * 2.39996; AROUND.push([Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)]); }
  const SUN = [-3.6, 6, 4.6];
  function bounds(b) {                                   // on the screen, in units, from the middle of the group
    b.updateMatrixWorld(true); const v = new THREE.Vector3(), o = [1e9, 1e9, -1e9, -1e9];
    each(b, (m) => { if (!m.geometry.attributes.gloss || m.material.side === THREE.BackSide) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse); o[0] = Math.min(o[0], v.x); o[1] = Math.min(o[1], v.y); o[2] = Math.max(o[2], v.x); o[3] = Math.max(o[3], v.y); } });
    return o;
  }
  function frame(q, ppu, dir, mid) {                     // camera on the box q; the light comes from dir (as the visitor sees it) onto mid
    const a = YAW * RAD, side = [Math.cos(a), 0, -Math.sin(a)], ahead = [Math.sin(a), 0, Math.cos(a)], l = Math.hypot(...dir), at = (k) => dir[0] / l * side[k] + dir[2] / l * ahead[k];
    r.setSize(Math.round((q[2] - q[0]) * ppu), Math.round((q[3] - q[1]) * ppu), false);
    Object.assign(cam, { left: q[0], right: q[2], bottom: q[1], top: q[3] }); cam.updateProjectionMatrix();
    sun.target.position.copy(mid); sun.position.set(mid.x + at(0) * 12, mid.y + dir[1] / l * 12, mid.z + at(2) * 12);
  }
  function pixels() { const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; const k = c.getContext('2d', { willReadFrequently: true }); k.drawImage(canvas, 0, 0); return k.getImageData(0, 0, c.width, c.height); }
  const toCanvas = (img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').putImageData(img, 0, 0); return c; };
  const less = (c, w, h) => { const o = document.createElement('canvas'); o.width = w; o.height = h; const k = o.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(c, 0, 0, w, h); return o; };
  function shade(receiver, others, q, ppu, mid, sunny) { // what the others keep from it: the sun (one step, like in the room) and the light all around (soft)
    const keep = new Map(); each(receiver, (m) => { keep.set(m, [m.material, m.castShadow, m.visible]); });
    const cast = (on) => others.forEach((b) => { b.visible = on; each(b, (m) => { if (!keep.has(m)) keep.set(m, [m.material, m.castShadow, m.visible]); m.material = NOTHING; }); });
    const own = (count2) => each(receiver, (m) => { const [mat] = keep.get(m), real = m.geometry.attributes.gloss && mat.side !== THREE.BackSide; if (count2) { m.visible = !!real; m.material = count; } m.castShadow = false; });
    cast(true); own(true);
    let sum = null, w = 0, h = 0;
    AROUND.forEach((d) => { frame(q, ppu, d, mid); r.render(scene, cam); const p = pixels(); if (!sum) { w = p.width; h = p.height; sum = new Float32Array(w * h * 2); } for (let i = 0; i < w * h; i += 1) { sum[2 * i] += p.data[4 * i]; sum[2 * i + 1] += p.data[4 * i + 1]; } });
    frame(q, ppu, SUN, mid); r.render(scene, cam); const s = pixels(), out = new ImageData(w, h);
    for (let i = 0; i < w * h; i += 1) {
      const soft = sum[2 * i + 1] ? sum[2 * i] / sum[2 * i + 1] : 0, hard = s.data[4 * i + 1] > 8 ? s.data[4 * i] / s.data[4 * i + 1] : 0;
      out.data.set([142, 62, 28, Math.round(255 * Math.min(0.62, 0.5 * Math.max(0, soft - 0.07) + sunny * hard))], 4 * i);
    }
    keep.forEach(([mat, c, v], m) => { m.material = mat; m.castShadow = c; m.visible = v; }); others.forEach((b) => { b.visible = false; });
    return toCanvas(out);
  }
  // unit: points for one unit in the file; wide: width of the drawn line in units
  window.bake = async ({ unit, wide, width }) => {
    await ready; setInk(wide); r.setClearColor('#000000', 0);
    const items = [], SS = unit > 150 ? 3 : 5, FAR = 24, GRID = 27, gap = unit / GRID, SOFT = 4;   // a grid of 1/27 unit: the same places in every size; shadows at a quarter of the size
    for (const [group, list] of Object.entries(SIDES)) {
      place(group); face(YAW, PITCH, 0, 0); cam.position.multiplyScalar(FAR / 20); cam.updateMatrixWorld();
      const by = Object.fromEntries(list.map((q) => [q.id, have[q.id]]));
      for (const q of list) {
        const b = by[q.id], pad = 0.035, raw = bounds(b), box = [Math.floor((raw[0] - pad) * GRID) / GRID, Math.floor((raw[1] - pad) * GRID) / GRID, Math.ceil((raw[2] + pad) * GRID) / GRID, Math.ceil((raw[3] + pad) * GRID) / GRID], size = [Math.round((box[2] - box[0]) * unit), Math.round((box[3] - box[1]) * unit)];
        const mid = new THREE.Vector3(b.position.x, b.position.y + 0.5, b.position.z);
        hide(); b.visible = true; frame(box, unit * SS, SUN, mid); r.render(scene, cam);
        const it = { group, id: q.id, on: q.on || [], box, size, pic: less(canvas, ...size), raw };
        const above = list.filter((x) => x.on && x.on.includes(q.id)).map((x) => by[x.id]);
        if (above.length) { b.visible = true; const c = shade(b, above, box, unit, mid, 0.2); it.dark = less(c, size[0] / SOFT, size[1] / SOFT); }
        items.push(it);
        if (!q.on) {                                     // on the floor: a sheet that only takes the shadow
          const sheet = pen.draw(new THREE.PlaneGeometry(9, 9), { line: false, cast: false }), g = sheet.geometry, n = g.attributes.position.count;
          g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n * 3).fill(1), 3)); g.setAttribute('gloss', new THREE.Float32BufferAttribute(new Array(n).fill(0), 1));
          sheet.rotation.x = -Math.PI / 2; const holder = new THREE.Group(); holder.add(sheet); scene.add(holder); holder.updateMatrixWorld(true);
          const f = [raw[0] - 0.3, raw[1] - 0.18, raw[2] + 0.75, raw[1] + (raw[3] - raw[1]) * 0.8 + 0.2].map((v) => Math.round(v * GRID) / GRID), sz = [Math.round((f[2] - f[0]) * unit / SOFT), Math.round((f[3] - f[1]) * unit / SOFT)];
          hide(); holder.visible = true; const c = shade(holder, [b], f, unit / 2, mid, 0.22); scene.remove(holder);
          items.push({ group, id: q.id + '-floor', floor: true, on: [], box: f, size: sz, half: true, pic: less(c, ...sz) });
        }
      }
    }
    // into one picture, tall ones first
    const all = items.flatMap((i) => [{ i, key: 'pic', c: i.pic }].concat(i.dark ? [{ i, key: 'dark', c: i.dark }] : [])).map((a, n) => Object.assign(a, { n })).sort((a, b) => b.c.height - a.c.height || a.n - b.n), W = Math.round(width * unit);
    let x = 0, y = 0, row = 0;
    all.forEach((a) => { if (x + a.c.width > W) { x = 0; y += row + gap; row = 0; } a.i[a.key + 'At'] = [x, y]; x += a.c.width + gap; row = Math.max(row, a.c.height); a.y = y; });
    const sheet = document.createElement('canvas'); sheet.width = W; sheet.height = y + row; const k = sheet.getContext('2d'); all.forEach((a) => k.drawImage(a.c, ...a.i[a.key + 'At']));
    return { data: sheet.toDataURL('image/png'), unit, w: W, h: y + row, items: items.map((i) => ({ group: i.group, id: i.id, on: i.on, floor: !!i.floor, half: !!i.half, box: i.box, size: i.size, raw: i.raw, at: i.picAt, dark: i.darkAt, darkSize: i.dark && [i.dark.width, i.dark.height] })) };
  };
  window.blocksReady = true;
  window.DenteBlocksScene = { SIDES, r, scene, pen, sun, cam, have, get, hide, place, shoot, face, YAW, PITCH, ready, canvas };
})();
