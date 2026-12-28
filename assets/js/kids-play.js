// What happens in the kids corner (Phase 2, P2-A3): the children play by themselves, walk round the things, climb and slide, can be carried and
// set down, and answer a tap. Knows the scene, not the page: about.js gives it the time, the camera and the hands.
(function () {
  'use strict';
  const T = window.DenteToon, K = window.DenteKids, R = window.DenteKidsRoom, RAD = T.RAD, TAU = Math.PI * 2;
  const clamp = T.clamp, mix = T.mix, ease = T.ease, sin = Math.sin, cos = Math.cos;
  const SIZE = { bow: 1.2, dungarees: 1.22, stripes: 1.18, hat: 1.08 }, HIP = 0.17;
  const SPOT = { bow: [1.24, -0.62], stripes: [0.12, 1.36] };                  // where they stand when they play nothing else
  const FOOT = [R.SLIDE.x, -1.62 + R.SLIDE.z], END = [R.SLIDE.x, 1.24], WAIT = [0.24, -1.28];
  const near = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const chance = (a, b) => a + Math.random() * (b - a);

  // ---------- ways round the slide and the caterpillar ----------
  const CELL = 0.1, SIDE = 32, LOW = -1.55, cell = (v) => clamp(Math.round((v - LOW) / CELL), 0, SIDE - 1), at = (i) => LOW + i * CELL;
  const free = (x, z) => !(Math.abs(x - R.SLIDE.x) < 0.44 && z > -1.33 && z < 1.04) && Math.hypot(x + 1.08, z - 1.02) > 0.54 && Math.abs(x) <= 1.56 && Math.abs(z) <= 1.56;
  const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.02); for (let i = 0; i <= n; i += 1) if (!free(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n))) return false; return true; };
  // The floor a child can walk to: not the closed corner behind the caterpillar.
  // reach: every cell and its neighbours, worked out once.
  const reach = new Map([[cell(SPOT.bow[0]) * SIDE + cell(SPOT.bow[1]), []]]);
  reach.forEach((list, c) => {
    const i = Math.floor(c / SIDE), j = c % SIDE;
    for (let p = -1; p < 2; p += 1) for (let q = -1; q < 2; q += 1) {
      const x = i + p, z = j + q, n = x * SIDE + z;
      if ((p || q) && x >= 0 && z >= 0 && x < SIDE && z < SIDE && clear([at(i), at(j)], [at(x), at(z)])) { list.push([n, Math.hypot(p, q)]); if (!reach.has(n)) reach.set(n, []); }
    }
  });
  function nearest(x, z) {
    if (free(x, z) && reach.has(cell(x) * SIDE + cell(z)) && clear([x, z], [at(cell(x)), at(cell(z))])) return [x, z];
    let best = null, d = 99;
    for (let i = 0; i < SIDE; i += 1) for (let j = 0; j < SIDE; j += 1) { const h = Math.hypot(at(i) - x, at(j) - z); if (h < d && reach.has(i * SIDE + j)) { d = h; best = [at(i), at(j)]; } }
    return best;
  }
  function way(from, to) {
    const a = nearest(from[0], from[1]), b = nearest(to[0], to[1]);
    if (clear(a, b)) return [a, b];
    const start = cell(b[0]) * SIDE + cell(b[1]), goal = cell(a[0]) * SIDE + cell(a[1]), far = new Array(SIDE * SIDE).fill(1e9), next = new Array(SIDE * SIDE).fill(-1), open = [start];
    far[start] = 0;
    while (open.length) {
      let k = 0;
      for (let i = 1; i < open.length; i += 1) if (far[open[i]] < far[open[k]]) k = i;
      const c = open.splice(k, 1)[0];
      if (c === goal) break;
      reach.get(c).forEach(([n, l]) => { const d = far[c] + l; if (d < far[n]) { if (far[n] > 1e8) open.push(n); far[n] = d; next[n] = c; } });
    }
    const all = [a];
    for (let c = next[goal]; c >= 0; c = next[c]) all.push([at(Math.floor(c / SIDE)), at(c % SIDE)]);
    all.push(b);
    const out = [a];                                   // only the corners
    for (let i = 0; i < all.length - 1;) { let j = all.length - 1; while (j > i + 1 && !clear(all[i], all[j])) j -= 1; out.push(all[j]); i = j; }
    return out;
  }

  // ---------- poses (see kids-model.js) ----------
  // An arm above the shoulder comes forward with a negative first angle: so the hands stay in front of the hair.
  const blank = () => ({ up: 0, squash: 1, lean: [0, 0, 0], head: [0, 0, 0], armL: [6, 30, 14], armR: [6, 30, 14], legL: [0, 0, 0], legR: [0, 0, 0], skirt: 0, tilt: [0, 0] });
  const POSE = {
    stand: (t) => { const p = blank(); p.lean = [0, 2.2 * sin(t * 1.3), 0]; p.armL[1] = 30 + 3 * sin(t * 1.9); p.armR[1] = 30 - 3 * sin(t * 1.9); return p; },
    walk: (f, run) => { const p = blank(), s = sin(f), k = run ? 1.35 : 1; p.legL = [30 * s * k, 2, s < 0 ? 24 : 6]; p.legR = [-30 * s * k, 2, s > 0 ? 24 : 6]; p.armL = [-34 * s * k, 24, 30]; p.armR = [34 * s * k, 24, 30]; p.lean = [run ? 12 : 5, 3.5 * s, 5 * s]; p.head = [run ? -8 : -3, -3 * s, -4 * s]; p.up = 0.03 * k * Math.abs(cos(f)); return p; },
    ride: (hop) => { const p = blank(); p.legL = [58 - 10 * hop, 50, 34]; p.legR = [58 - 10 * hop, 50, 34]; p.armL = [64 + 16 * hop, 16, 6]; p.armR = [64 + 16 * hop, 16, 6]; p.lean = [8 - 12 * hop, 0, 0]; p.head = [-6 + 8 * hop, 0, 0]; p.skirt = 1; p.up = 0; return p; },
    crawl: (f) => { const p = blank(), s = sin(f); p.up = -0.082; p.lean = [50, 4 * s, 3 * s]; p.head = [-60, 0, 0]; p.armR = [82 + 4 * s, 4, 0]; p.armL = [54 + 18 * s, 10, 8]; p.legL = [-52 - 16 * s, 8, 26]; p.legR = [-52 + 16 * s, 8, 26]; p.skirt = 0.5; return p; },
    climb: (f) => { const p = blank(), s = sin(f); p.lean = [10, 5 * s, 0]; p.armL = [112 + 26 * s, 8, 10]; p.armR = [112 - 26 * s, 8, 10]; p.legL = [38 + 30 * s, 3, 42 + 26 * s]; p.legR = [38 - 30 * s, 3, 42 - 26 * s]; p.head = [-14, 0, 0]; return p; },
    sit: () => { const p = blank(); p.legL = [84, 9, 4]; p.legR = [84, 9, 4]; p.armL = [40, 34, 10]; p.armR = [40, 34, 10]; p.lean = [-4, 0, 0]; p.skirt = 1; return p; },
    glide: (t) => { const p = POSE.sit(), s = sin(t * 17); p.armL = [-34, 134 + 10 * s, 8]; p.armR = [-34, 134 - 10 * s, 8]; p.lean = [-13, 3 * s, 0]; p.head = [-9, 0, 0]; p.legL[0] = 88 + 7 * s; p.legR[0] = 88 - 7 * s; return p; },
    cheer: (t) => { const p = blank(), h = Math.abs(sin(t * 6.4)); p.armL = [-30, 126 + 16 * h, 8]; p.armR = [-30, 126 + 16 * h, 8]; p.up = 0.09 * h; p.squash = 0.95 + 0.09 * h; p.head = [-6, 6 * sin(t * 6.4), 0]; p.legL = [0, 6 * h, 14 * h]; p.legR = [0, 6 * h, 14 * h]; return p; },
    wave: (t) => { const p = POSE.stand(t); p.armL = [-42, 138 + 17 * sin(t * 8.4), 10]; p.lean = [0, -4 + 2 * sin(t * 2.1), 0]; p.head = [-3, 7 + 3 * sin(t * 2.1), 0]; return p; },
    held: (t) => { const p = blank(), s = sin(t * 11), c = cos(t * 9); p.armL = [-22, 108 + 18 * s, 8]; p.armR = [-22, 108 - 18 * c, 8]; p.legL = [30 * s + 12, 8, 24 + 18 * c]; p.legR = [-30 * s + 12, 8, 24 - 18 * c]; p.head = [2, 5 * c, 0]; p.squash = 1.04; return p; },
    fall: () => { const p = blank(); p.armL = [-28, 134, 6]; p.armR = [-28, 134, 6]; p.legL = [18, 16, 20]; p.legR = [-8, 16, 20]; p.squash = 1.08; return p; },
  };

  // Built in small steps, so that the page stays quick to the touch meanwhile. Returns a promise.
  const breath = () => new Promise((done) => window.setTimeout(done, 0));
  async function create(THREE, options) {
    const o = Object.assign({ detail: 1, shadow: 2048 }, options), scene = new THREE.Scene(), pen = T.pen(THREE, { line: 0.0072 }), sun = T.sun(THREE, 2.9, o.shadow);
    sun.position.set(1.6, 6.2, 5.2);
    scene.add(sun, sun.target);
    await breath();
    const room = R.build(THREE, pen, o.detail), G = room.GROUND, V = (x, y, z) => new THREE.Vector3(x, y, z);
    scene.add(room.all);
    const eye = V(5, 3, 5);                             // where the visitor looks from

    // ---------- the children ----------
    const kids = [];
    for (const name of K.NAMES) {
      await breath();
      const model = K.child(THREE, pen, name, o.detail), place = new THREE.Group(), turn = new THREE.Group(), S = SIZE[name];
      place.scale.setScalar(S);
      turn.position.y = HIP;
      model.root.position.y = -HIP;
      turn.add(model.root); place.add(turn); scene.add(place);
      kids.push({ name: name, model: model, place: place, turn: turn, S: S, x: 0, y: G, z: 0, yaw: 0, t: chance(0, 9), mode: 'idle', path: null, step: 0, now: blank(), aim: blank(), rate: 14, look: { t: 0, at: null }, blink: chance(1, 4), react: -1, vy: 0, bump: 0, dbump: 0, face: { eyes: 1, mouth: 'smile' }, tail: [0, 0, 0, 0], was: [0, 0, 0] });
    }
    const by = {};
    kids.forEach((k) => { by[k.name] = k; });
    const car = { t: 0.02 }, crawler = { t: 0, power: 0, lift: 0, press: 1, rider: null, poke: 0 }, sign = { t: 9 };
    let onSlide = null, turnOf = 0, clock = 0;
    const events = {};

    const seat = () => { const a = room.crawler.rotation.y, s = 0.45 * crawler.press, z = -0.06; return [room.crawler.position.x + sin(a) * z, G + crawler.lift + s, room.crawler.position.z + cos(a) * z]; };
    const behind = () => R.road(car.t - 0.115);
    const set = (k, mode) => { k.mode = mode; k.t0 = 0; };
    const inTurn = (k) => ['toSlide', 'wait', 'climb', 'top', 'slide', 'off'].indexOf(k.mode) >= 0 || k.goal === 'slide';
    function leave(k) { if (onSlide === k) onSlide = null; if (crawler.rider === k) crawler.rider = null; k.path = null; k.goal = null; }

    function go(k, to, run, then) { k.path = way([k.x, k.z], to); k.leg = 1; k.run = !!run; k.then = then; set(k, 'walk'); }
    // a jump from here to there: over in `time`, `high` above the line
    function hop(k, to, high, time, then) { k.from = [k.x, k.y, k.z]; k.to = to; k.high = high; k.time = time; k.then = then; set(k, 'hop'); }
    function home(k, run) {
      leave(k);
      if (k.name === 'hat') go(k, [-0.48, 1.4], run, () => { crawler.rider = k; hop(k, () => { const s = seat(); return [s[0], s[1] - HIP * k.S + 0.03, s[2]]; }, 0.32, 0.5, () => { set(k, 'ride'); crawler.power = 1.3; }); });
      else if (k.name === 'dungarees') go(k, behind(), run, () => set(k, 'crawl'));
      else if (k.name === 'bow') go(k, SPOT.bow, run, () => set(k, 'wave'));
      else go(k, SPOT.stripes, run, () => { set(k, 'idle'); k.rest = chance(1.5, 4); });
    }
    function toSlide(k, run) {
      const start = () => { go(k, WAIT, run, () => set(k, 'wait')); k.goal = 'slide'; };
      const riding = k.mode === 'ride';
      leave(k);
      k.goal = 'slide';
      if (riding) hop(k, () => [-0.46, G, 1.36], 0.25, 0.42, start); else start();
    }

    // ---------- what they do, by the hour ----------
    const DO = {
      idle: (k, dt) => { k.aim = POSE.stand(k.t); k.wantYaw = Math.atan2(eye.x - k.x, eye.z - k.z) * 0.6 + 0.35; if (k.name === 'stripes') { k.rest -= dt; if (k.rest < 0) toSlide(k, false); } },
      wave: (k) => { const c = k.t0 % 7.5; k.wantYaw = Math.atan2(eye.x - k.x, eye.z - k.z); if (c < 3.4) { k.aim = POSE.wave(k.t0); k.look.at = 'eye'; k.look.t = 0.3; k.face = { eyes: c > 1.2 && c < 2.4 ? 'happy' : 1, mouth: 'open' }; } else if (c > 5.4 && c < 6.4) { k.aim = POSE.cheer(c - 5.4); k.face = { eyes: 1, mouth: 'open' }; } else k.aim = POSE.stand(k.t); },
      ride: (k) => {
        const s = seat(), h = clamp(crawler.lift / 0.16, 0, 1.4), over = Math.max(0, crawler.power - 1.35) * 0.16 * h;
        k.aim = POSE.ride(Math.min(1, h)); k.rate = 30;
        k.x = s[0]; k.y = s[1] - HIP * k.S + 0.03 + over; k.z = s[2]; k.yaw = k.wantYaw = room.crawler.rotation.y;
        k.face = h > 0.55 || over > 0.02 ? { eyes: crawler.power > 1.35 ? 'happy' : 1, mouth: 'open' } : { eyes: 1, mouth: 'smile' };
      },
      crawl: (k, dt) => {
        const c = k.t0 % 9, moving = c < 6.8;
        k.pace = mix(k.pace || 0, moving ? 1 : 0, 1 - Math.exp(-6 * dt));
        car.t = (car.t + dt * 0.088 * k.pace) % 1;
        k.step += dt * 8.5 * k.pace;
        const p = behind(), q = R.road(car.t);
        k.x = p[0]; k.z = p[1]; k.y = G; k.wantYaw = Math.atan2(q[0] - p[0], q[1] - p[1]);
        k.aim = POSE.crawl(k.step);
        if (moving) { const to = near(k.yaw, Math.atan2(eye.x - k.x, eye.z - k.z)) / RAD; k.look.at = null; k.look.t = 0.2; k.look.side = Math.abs(to) < 120 ? clamp(to * 0.6, -30, 30) : 0; k.face = { eyes: 1, mouth: c > 1 && c < 3 ? 'o' : 'smile' }; } else { k.look.at = 'eye'; k.look.t = 0.3; k.aim.head[1] = 8; k.face = { eyes: 1, mouth: 'open' }; }
      },
      walk: (k, dt) => {
        const p = k.path[k.leg], dx = p[0] - k.x, dz = p[1] - k.z, d = Math.hypot(dx, dz), v = (k.run ? 1.55 : 0.92) * dt;
        k.wantYaw = Math.atan2(dx, dz);
        k.y = G;
        if (d <= v + 0.01) { k.x = p[0]; k.z = p[1]; k.leg += 1; if (k.leg >= k.path.length) { k.path = null; const f = k.then; k.then = null; f(); return; } } else {
          const slow = clamp(1.25 - Math.abs(near(k.yaw, k.wantYaw)) / 1.6, 0.25, 1);
          k.x += dx / d * v * slow; k.z += dz / d * v * slow;
        }
        k.step += dt * (k.run ? 15 : 10.5);
        k.aim = POSE.walk(k.step, k.run); k.rate = 22;
        k.face = { eyes: 1, mouth: k.run ? 'open' : 'smile' };
      },
      wait: (k) => {
        k.aim = POSE.stand(k.t * 2); k.wantYaw = -Math.PI / 2; k.look.at = onSlide || null; k.look.t = 0.3;
        if (!onSlide) { onSlide = k; k.goal = 'slide'; go(k, FOOT, false, () => set(k, 'climb')); k.path = [[k.x, k.z], FOOT]; }
      },
      climb: (k) => {
        const time = 1.7, t = Math.min(1, k.t0 / time), f = t * 4, s = (Math.floor(f) + ease(0.15, 0.85, f % 1)) / 4;
        k.wantYaw = 0; k.x = FOOT[0]; k.z = mix(FOOT[1], -1.36 + R.SLIDE.z, s); k.y = mix(G, 0.92, s);
        k.aim = POSE.climb(f * Math.PI); k.rate = 20; k.face = { eyes: 1, mouth: 'smile' };
        if (t >= 1) set(k, 'top');
      },
      top: (k) => {                                    // up there: a step forward, a look at the visitor, down on the seat
        const t = k.t0, sat = ease(1.0, 1.35, t);
        k.x = R.SLIDE.x; k.z = mix(-1.36, -0.98, ease(0, 0.4, t)) + R.SLIDE.z; k.y = mix(0.92, bed(k, 0)[1], sat);
        k.wantYaw = t > 0.35 && t < 0.95 ? 0.6 : 0;
        k.aim = t < 0.4 ? POSE.walk(t * 14, false) : t < 1.0 ? POSE.cheer(t) : POSE.sit();
        k.look.at = 'eye'; k.look.t = 0.2; k.face = { eyes: 1, mouth: t > 0.4 ? 'open' : 'smile' };
        if (t > 1.45) { set(k, 'slide'); k.s = 0; k.v = 0.18; }
      },
      slide: (k, dt) => {
        const p = R.BED(k.s), q = R.BED(Math.min(1, k.s + 0.02)), steep = clamp((p[1] - q[1]) / Math.max(0.001, Math.hypot(q[0] - p[0], q[1] - p[1])), 0, 1);
        k.v = clamp(k.v + dt * (2.1 * steep - 0.55), 0.3, 1.5);
        k.s += k.v * dt;
        const b = bed(k, Math.min(1, k.s));
        k.x += (R.SLIDE.x - k.x) * (1 - Math.exp(-12 * dt)); k.y = b[1]; k.z = b[0]; k.wantYaw = 0;
        k.look.at = 'eye'; k.look.t = 0.3;
        k.aim = POSE.glide(k.t); k.aim.tilt[0] = Math.asin(steep) / RAD * 0.85; k.rate = 18;
        k.face = { eyes: 'happy', mouth: 'open' };
        if (k.s >= 1) { onSlide = onSlide === k ? null : onSlide; hop(k, () => [END[0], G, END[1]], 0.2, 0.34, () => { k.dbump = -3.2; stars(k.x, k.y + 0.9, k.z, 5); set(k, 'off'); k.slides = (k.slides || 0) + 1; if (events.slid) events.slid(k.name); }); k.goal = null; }
      },
      off: (k) => { k.wantYaw = 0.62; k.aim = POSE.cheer(k.t0); k.look.at = 'eye'; k.look.t = 0.3; k.face = { eyes: 'happy', mouth: 'open' }; if (k.t0 > 1.3) home(k, false); },
      hop: (k) => {
        const t = Math.min(1, k.t0 / k.time), to = k.to();
        k.x = mix(k.from[0], to[0], t); k.z = mix(k.from[2], to[2], t); k.y = mix(k.from[1], to[1], t) + k.high * 4 * t * (1 - t);
        k.aim = POSE.fall(); k.rate = 20;
        if (Math.hypot(to[0] - k.x, to[2] - k.z) > 0.05) k.wantYaw = Math.atan2(to[0] - k.from[0], to[2] - k.from[2]);
        if (t >= 1) { const f = k.then; k.then = null; k.dbump = -2; f(); }
      },
      held: (k, dt) => {
        const e = 1 - Math.exp(-15 * dt), old = [k.x, k.z];
        k.x += (k.want[0] - k.x) * e; k.y += (k.want[1] - k.y) * e; k.z += (k.want[2] - k.z) * e;
        const c = cos(k.yaw), s = sin(k.yaw), vx = (k.x - old[0]) / dt, vz = (k.z - old[1]) / dt;
        k.aim = POSE.held(k.t); k.aim.tilt = [clamp((vx * s + vz * c) * 13, -38, 38), clamp((vx * c - vz * s) * 13, -38, 38) + 5 * sin(k.t * 5)]; k.rate = 13;
        k.wantYaw = Math.atan2(eye.x - k.x, eye.z - k.z); k.look.at = 'eye'; k.look.t = 0.2;
        k.face = { eyes: 1, mouth: k.t0 < 0.5 ? 'o' : 'open' };
      },
      fall: (k, dt) => {
        k.vy -= 9.5 * dt; k.y += k.vy * dt;
        k.x += (k.land[0] - k.x) * (1 - Math.exp(-9 * dt)); k.z += (k.land[2] - k.z) * (1 - Math.exp(-9 * dt));
        k.aim = POSE.fall(); k.rate = 16; k.face = { eyes: 1, mouth: 'o' };
        if (k.land[3] !== undefined) k.aim = POSE.sit();
        if (k.y <= k.land[1]) {
          k.y = k.land[1]; k.dbump = clamp(k.vy * 1.5, -5, -2.4);
          if (k.land[3] !== undefined) { set(k, 'slide'); k.s = k.land[3]; k.v = 0.35; k.goal = 'slide'; } else { k.x = k.land[0]; k.z = k.land[2]; set(k, 'landed'); }
        }
      },
      landed: (k) => { k.aim = POSE.stand(k.t); k.wantYaw = Math.atan2(eye.x - k.x, eye.z - k.z); k.look.at = 'eye'; k.look.t = 0.2; k.face = { eyes: k.t0 > 0.25 ? 'happy' : 0, mouth: k.t0 > 0.25 ? 'open' : 'smile' }; if (k.t0 > 0.85) home(k, true); },
    };
    // where a child sits on the slide at s: [z, y of its feet as if it stood there]
    const bed = (k, s) => { const p = R.BED(s); return [p[0] + R.SLIDE.z, p[1] - HIP * k.S + 0.075]; };

    // ---------- small stars and hearts that jump up ----------
    const bits = Array.from({ length: 14 }, (_, i) => {
      const s = T.Soup(THREE), line = [], heart = i % 3 === 2;
      for (let j = 0; j < 40; j += 1) { const a = j / 40 * TAU, r = 0.062 * (0.74 + 0.26 * cos(5 * a)); line.push(heart ? [0.0042 * 16 * Math.pow(sin(a), 3) * 0.9, 0.0042 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) * 0.9] : [sin(a) * r, cos(a) * r]); }
      s.plate(line, 0.03, 0.012, heart ? '#FF8FA0' : ['#FFC83D', '#FFE08A'][i % 2]);
      const m = pen.draw(s.done(), { cast: false, receive: false });
      m.visible = false;
      scene.add(m);
      return { m: m, t: 9 };
    });
    function stars(x, y, z, n) { bits.filter((b) => b.t > 1).slice(0, n).forEach((b, i) => { const a = i / n * TAU + chance(0, 0.8); b.t = 0; b.p = [x + cos(a) * 0.12, y, z + sin(a) * 0.12]; b.v = [cos(a) * chance(0.35, 0.7), chance(1.3, 1.9), sin(a) * chance(0.35, 0.7)]; b.w = chance(-5, 5); }); }

    // ---------- one picture later ----------
    const head = V(), to = V();
    function lookAt(k, dt) {
      const l = k.look;
      l.t -= dt;
      if (l.t < 0) { l.t = chance(1.2, 3.6); const r = Math.random(); l.at = r < 0.35 ? 'eye' : r < 0.7 ? kids[Math.floor(Math.random() * kids.length)] : null; if (l.at === k) l.at = null; l.side = chance(-26, 26); }
      let yaw = l.at ? 0 : l.side || 0, pitch = 0;
      if (l.at) {
        k.model.head.getWorldPosition(head);
        if (l.at === 'eye') to.copy(eye); else to.set(l.at.x, l.at.y + 0.85, l.at.z);
        yaw = near(k.yaw, Math.atan2(to.x - head.x, to.z - head.z)) / RAD; pitch = -Math.atan2(to.y - head.y - 0.2, Math.hypot(to.x - head.x, to.z - head.z)) / RAD;
        if (Math.abs(yaw) > 100) yaw = pitch = 0;
      }
      const h = clamp(yaw, -48, 48), p = clamp(pitch, -20, 16);
      k.hy = mix(k.hy || 0, h, 1 - Math.exp(-7 * dt)); k.hp = mix(k.hp || 0, p, 1 - Math.exp(-7 * dt));
      k.gx = clamp((yaw - k.hy) / 26, -1, 1); k.gy = clamp(-(pitch - k.hp) / 20, -1, 1);
    }
    const FLAT = Object.keys(blank());
    function show(k, dt) {
      const a = k.aim, n = k.now, e = 1 - Math.exp(-k.rate * dt);
      FLAT.forEach((key) => { if (Array.isArray(a[key])) a[key].forEach((v, i) => { n[key][i] += (v - n[key][i]) * e; }); else n[key] += (a[key] - n[key]) * e; });
      let up = 0, spin = 0, face = k.face;
      if (k.react >= 0) {                              // tapped: two hops, a laugh; the girl who waves turns once round
        k.react += dt;
        const r = k.react;
        up = r < 0.42 ? 0.24 * sin(r / 0.42 * Math.PI) : r < 0.76 ? 0.11 * sin((r - 0.42) / 0.34 * Math.PI) : 0;
        if (r < 0.42 && r + dt >= 0.42) k.dbump = -2.2;
        if (k.mode === 'wave' || k.mode === 'idle') { spin = TAU * ease(0.02, 0.5, r); [n.armL, n.armR].forEach((m) => { m[0] = mix(m[0], -30, 0.4); m[1] = mix(m[1], 132, 0.4); }); }
        face = { eyes: 'happy', mouth: 'open' };
        if (r > 1.15) k.react = -1;
      }
      k.dbump += (-260 * k.bump - 15 * k.dbump) * dt; k.bump += k.dbump * dt;      // a soft spring: squashed when it lands
      k.yaw += near(k.yaw, k.wantYaw) * (1 - Math.exp(-9 * dt));
      k.place.position.set(k.x, k.y + up, k.z);
      // a child in the hand comes towards the visitor on the line of sight: same place on the screen, and nothing stands before it
      k.near = mix(k.near || 0, k.mode === 'held' ? 1 : 0, 1 - Math.exp(-(k.mode === 'held' ? 12 : 9) * dt));
      if (k.near > 0.004) k.place.position.add(to.copy(eye).sub(k.place.position).setLength(1.7 * k.near));
      k.place.rotation.y = k.yaw + spin;
      k.turn.rotation.set(n.tilt[0] * RAD, 0, -n.tilt[1] * RAD);
      const alive = 1 + 0.011 * sin(k.t * 2.6);
      k.model.pose(Object.assign({}, n, { squash: clamp(n.squash * alive + k.bump, 0.62, 1.3), head: [n.head[0] + k.hp, n.head[1], n.head[2] + k.hy] }));
      k.blink -= dt;
      if (k.blink < 0) k.blink = Math.random() < 0.2 ? 0.34 : chance(1.8, 5);
      const lid = k.blink < 0.16 ? Math.abs(k.blink - 0.08) / 0.08 : 1;
      k.model.express({ eyes: typeof face.eyes === 'number' ? face.eyes * (lid < 0.35 ? 0 : lid) : face.eyes, mouth: face.mouth, x: k.gx, y: k.gy });
      // tails swing after the head
      if (k.model.tails.length) {
        const w = k.tail, vy = (k.y + up + n.up - k.was[1]) / dt, ay = (k.yaw + spin + k.hy * RAD - k.was[2]) / dt;
        k.was = [0, k.y + up + n.up, k.yaw + spin + k.hy * RAD];
        w[1] += (-90 * w[0] - 7 * w[1] + clamp(vy, -3, 3) * -46) * dt; w[0] += w[1] * dt; w[3] += (-70 * w[2] - 6 * w[3] - clamp(ay, -8, 8) * 14) * dt; w[2] += w[3] * dt;
        k.model.tails.forEach((g, i) => { g.rotation.z = (i ? 1 : -1) * clamp(w[0], -0.7, 0.9); g.rotation.y = clamp(w[2], -0.8, 0.8); g.rotation.x = 0.08 * sin(k.t * 2.1 + i); });
      }
    }

    function step(dt, camera) {
      clock += dt;
      eye.copy(camera.position);
      // the caterpillar: jumps with a rider, only breathes without
      const want = crawler.rider && crawler.rider.mode === 'ride' ? 1 : 0.1;
      crawler.poke = Math.max(0, crawler.poke - dt);
      crawler.power += ((crawler.poke > 0 ? 1.9 : want) - crawler.power) * (1 - Math.exp(-(crawler.poke > 0 ? 9 : 2.4) * dt));
      crawler.t += dt / 0.66;
      const h = Math.abs(sin(crawler.t * Math.PI)), low = Math.pow(1 - h, 3);
      crawler.lift = 0.15 * crawler.power * h; crawler.press = 1 + 0.07 * crawler.power * h - 0.17 * Math.min(1.4, crawler.power) * low;
      room.bounce.position.y = crawler.lift;
      room.bounce.scale.set(1 / Math.sqrt(crawler.press), crawler.press, 1 / Math.sqrt(crawler.press));
      room.bounce.rotation.x = -0.07 * crawler.power * cos(crawler.t * Math.PI) * (h > 0 ? 1 : 0) * h;
      room.horns.forEach((g, i) => { g.rotation.z = (i ? -1 : 1) * 0.16 * crawler.power * sin(crawler.t * TAU + 0.6); g.rotation.x = 0.22 * crawler.power * cos(crawler.t * TAU); });

      kids.forEach((k) => { k.t += dt; k.t0 += dt; k.rate = 14; lookAt(k, dt); k.face = { eyes: 1, mouth: 'smile' }; DO[k.mode](k, dt); });
      // nobody walks through a child that stands
      // who stands on the road steps aside for the boy with the car; who walks goes round him
      const boy = by.dungarees;
      if (boy.mode === 'crawl') kids.forEach((k) => {
        const walks = k.mode === 'walk';
        if (!walks && k.mode !== 'idle' && k.mode !== 'wave' && k.mode !== 'off') return;
        [[boy.x, boy.z], R.road(car.t)].forEach((m) => {
          const dx = k.x - m[0], dz = k.z - m[1], d = Math.hypot(dx, dz) || 1;
          if (d > 0.52) return;
          const f = Math.min(walks ? 1.5 : 0.9, (0.52 - d) * (walks ? 14 : 9)) * dt / d, at = (walks ? [[dx + dz, dz - dx], [dx, dz]] : [[dx, dz], [dx + dz, dz - dx], [dx - dz, dz + dx]]).map((v) => [k.x + v[0] * f, k.z + v[1] * f]).find((p) => free(p[0], p[1]));
          if (at) { k.x = at[0]; k.z = at[1]; if (!walks) k.aim = POSE.walk(k.t * 9); }
        });
      });
      kids.forEach((k) => { if (k.mode === 'walk' && k.goal !== 'slide') kids.forEach((m) => { if (m !== k && m.y < G + 0.2 && m.mode !== 'held') { const dx = k.x - m.x, dz = k.z - m.z, d = Math.hypot(dx, dz) || 1; if (d < 0.42) { const f = (0.42 - d) * 3.2 * dt / d, x = k.x + (dx + dz * 0.8) * f, z = k.z + (dz - dx * 0.8) * f; if (free(x, z)) { k.x = x; k.z = z; } } } }); });
      kids.forEach((k) => show(k, dt));
      const c = R.road(car.t), n = R.road(car.t + 0.012);
      room.car.position.set(c[0], G, c[1]);
      room.car.rotation.y = Math.atan2(n[0] - c[0], n[1] - c[1]);

      // the sign: the tooth rocks and opens its other eye, the crown jumps
      sign.t += dt;
      const s = sign.t, d = Math.exp(-2.4 * s);
      room.tooth.rotation.z = s < 3 ? 0.26 * sin(s * 13) * d : 0;
      room.crown.position.y = 0.635 + (s < 1.2 ? 0.14 * Math.abs(sin(s * 7.5)) * d : 0);
      room.awake.visible = s < 1.3; room.wink.visible = s >= 1.3;
      bits.forEach((b) => { b.t += dt; const m = b.m; m.visible = b.t < 0.95; if (!m.visible) return; b.v[1] -= 3.4 * dt; [0, 1, 2].forEach((i) => { b.p[i] += b.v[i] * dt; }); m.position.fromArray(b.p); m.scale.setScalar(ease(0, 0.16, b.t) * ease(0.95, 0.55, b.t) * 1.25); m.rotation.set(0, Math.atan2(eye.x - b.p[0], eye.z - b.p[2]), b.w * b.t); });
      const held = kids.find((k) => k.mode === 'held'), over = held && held.want[3] === undefined;
      room.ring.material.opacity += ((over ? 0.55 : 0) - room.ring.material.opacity) * (1 - Math.exp(-14 * dt));
      if (over) { const f = nearest(clamp(held.x, -1.5, 1.5), clamp(held.z, -1.5, 1.5)); room.ring.position.set(f[0], G + 0.006, f[1]); }
    }

    // ---------- hands ----------
    // Simple bodies for the finger: two balls for a child, two for the caterpillar, a sheet over the slide, a box for the sign.
    const sheet = (() => { const s = T.Soup(THREE); s.sheet(1, 14, (u, v) => { const p = R.BED(v); return [R.SLIDE.x + (u - 0.5) * 0.62, p[1] + 0.05, p[0] + R.SLIDE.z]; }, '#FFFFFF', { exact: true }); s.sheet(1, 1, (u, v) => [R.SLIDE.x + (u - 0.5) * 0.62, 0.95, mix(-1.3, -1.0, v) + R.SLIDE.z], '#FFFFFF', { exact: true }); const m = new THREE.Mesh(s.done(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.updateMatrixWorld(); return m; })();
    const ray = new THREE.Raycaster(), ball = new THREE.Sphere(), hit = V(), board = new THREE.Box3(V(-1.7, 0.65, -1.18), V(-1.6, 2.28, 0.18)), sideBox = new THREE.Box3(V(R.SLIDE.x - 0.3, 0, -1.3), V(R.SLIDE.x + 0.3, 1.5, -0.8));
    function pick(point, camera, fat) {
      ray.setFromCamera(point, camera);
      let best = null, far = 1e9;
      const test = (x, y, z, r, what) => { ball.center.set(x, y, z); ball.radius = r * (fat || 1); if (ray.ray.intersectSphere(ball, hit)) { const d = hit.distanceTo(ray.ray.origin); if (d < far) { far = d; best = what; } } };
      kids.forEach((k) => { k.model.head.getWorldPosition(head); head.y += 0.0; k.place.updateWorldMatrix(true, false); const up = k.mode === 'crawl' ? 0.2 : 0.22; test(head.x, head.y + up * k.S, head.z, 0.29 * k.S, k); test(k.x, k.y + 0.27 * k.S, k.z, 0.2 * k.S, k); });
      const a = room.crawler.rotation.y, p = room.crawler.position;
      [0.3, -0.24].forEach((z) => test(p.x + sin(a) * z, G + 0.3, p.z + cos(a) * z, 0.26, 'crawler'));
      const s = ray.intersectObject(sheet, false)[0];
      if (s && s.distance < far) { far = s.distance; best = 'slide'; }
      if (ray.ray.intersectBox(sideBox, hit) && hit.distanceTo(ray.ray.origin) < far) { far = hit.distanceTo(ray.ray.origin); best = 'slide'; }
      if (ray.ray.intersectBox(board, hit) && hit.distanceTo(ray.ray.origin) < far) best = 'sign';
      return best;
    }
    // Where would the feet of a child be at this point of the picture? [x, y, z] and, on the slide, how far down it is.
    const ground = new THREE.Plane(V(0, 1, 0), -G), left = new THREE.Plane(V(1, 0, 0), 1.7), right = new THREE.Plane(V(0, 0, 1), 1.7);
    function surface(point, camera) {
      ray.setFromCamera(point, camera);
      const s = ray.intersectObject(sheet, false)[0];
      if (s) { let b = 0, d = 9; for (let i = 0; i <= 40; i += 1) { const e = Math.abs(R.BED(i / 40)[0] + R.SLIDE.z - s.point.z); if (e < d) { d = e; b = i / 40; } } return [s.point.x, s.point.y, s.point.z, Math.min(0.8, b)]; }
      let p = ray.ray.intersectPlane(ground, hit) ? hit.clone() : null;
      if (!p || p.x < -1.5 || p.z < -1.5) {            // a wall: in the air in front of it
        const wall = [left, right].map((w) => { const q = ray.ray.intersectPlane(w, V()); return q; }).filter((q) => q && q.y > 0 && q.x > -1.75 && q.z > -1.75).sort((a, b) => a.distanceTo(ray.ray.origin) - b.distanceTo(ray.ray.origin))[0];
        if (wall) p = V(Math.max(wall.x, -1.36), clamp(wall.y, G, 1.5), Math.max(wall.z, -1.36));
      }
      if (!p) return null;
      return [clamp(p.x, -1.5, 1.5), p.y, clamp(p.z, -1.5, 1.5)];
    }
    const feet = V();
    let grip = null;
    function grab(k, point, camera) {
      const riding = k.mode === 'slide' || k.mode === 'ride' ? 0.1 : 0;
      leave(k);
      feet.set(k.x, k.y + riding, k.z).project(camera);
      grip = { k: k, x: feet.x - point.x, y: feet.y - point.y };
      k.want = [k.x, k.y + 0.24, k.z];
      k.react = -1;
      set(k, 'held');
    }
    function carry(point, camera) {
      if (!grip) return;
      // the slide draws a child in as soon as its legs or its body cover it, not only its feet
      let p = null;
      [0, 0.28, 0.52].forEach((f) => { if (!p || p.length < 4) { const q = surface({ x: point.x + grip.x * (1 - f), y: point.y + grip.y * (1 - f) }, camera); if (!p || (q && q.length > 3)) p = q || p; } });
      if (p) grip.k.want = [p[0], p[1] + 0.24, p[2]].concat(p.length > 3 ? [p[3]] : []);
    }
    function drop() {
      if (!grip) return null;
      const k = grip.k, w = k.want;
      grip = null;
      // over the slide, or a little beside it: it goes down the slide
      let s = w[3];
      if (s === undefined && Math.abs(w[0] - R.SLIDE.x) < 0.4 && w[2] > -1.2 && w[2] < 0.86 && w[1] > 0.45) { let d = 9; for (let i = 0; i <= 40; i += 1) { const e = Math.abs(R.BED(i / 40)[0] + R.SLIDE.z - w[2]); if (e < d) { d = e; s = Math.min(0.8, i / 40); } } }
      k.vy = 0;
      if (s !== undefined) { const b = bed(k, s); k.land = [R.SLIDE.x, b[1], b[0], s]; } else { const f = nearest(k.x, k.z); k.land = [f[0], G, f[1]]; }
      set(k, 'fall');
      return s === undefined ? 'floor' : 'slide';
    }
    function tap(what) {
      if (!what) return null;
      if (what === 'crawler') { crawler.poke = 1.3; stars(room.crawler.position.x, 0.8, room.crawler.position.z, 4); if (crawler.rider) crawler.rider.react = -1; } else if (what === 'sign') sign.t = 0; else if (what === 'slide') return send(); else { if (what.react < 0) what.react = 0; what.model.head.getWorldPosition(head); stars(head.x, head.y + 0.45, head.z, 4); }
      return what.name || what;
    }
    // the next child that is not already on its way
    const ORDER = ['bow', 'hat', 'dungarees', 'stripes'];
    function send() {
      for (let i = 0; i < ORDER.length; i += 1) {
        const k = by[ORDER[(turnOf + i) % ORDER.length]];
        if (!inTurn(k) && k.mode !== 'held' && k.mode !== 'fall' && k.mode !== 'hop') { turnOf = (turnOf + i + 1) % ORDER.length; k.react = 0; toSlide(k, true); return k.name; }
      }
      return null;
    }

    // ---------- the first moment: everybody is already playing ----------
    function begin() {
      kids.forEach((k) => { leave(k); k.react = -1; k.y = G; k.goal = null; });
      const put = (k, p, mode) => { k.x = p[0]; k.z = p[1]; set(k, mode); };
      put(by.bow, SPOT.bow, 'wave'); put(by.dungarees, behind(), 'crawl');
      put(by.hat, [-1.08, 1.02], 'ride'); crawler.rider = by.hat; crawler.power = 1;
      put(by.stripes, FOOT, 'top'); by.stripes.t0 = 0.6; by.stripes.goal = 'slide'; by.stripes.y = 0.92; onSlide = by.stripes;
      kids.forEach((k) => { k.wantYaw = 0; });
      by.hat.look.at = 'eye'; by.hat.look.t = 3;
    }
    begin();
    return { scene: scene, room: room, kids: kids, by: by, pen: pen, sun: sun, step: step, pick: pick, grab: grab, carry: carry, drop: drop, tap: tap, send: send, begin: begin, events: events, crawler: crawler, sign: sign, car: car, set: set, bed: bed, seat: seat };
  }

  window.DenteKidsPlay = { create: create, way: way, free: free, nearest: nearest, FOOT: FOOT, END: END, SPOT: SPOT };
})();
