// Page "ครอบฟัน" (Phase 2, P2-A10): what its toy model does. A tap: the broken tooth -> prepared, with the crown in the air above it -> the crown drops
// on, bounces once softly, and a few lines flash -> from the start. Classic script, after toy-stage.js; asked for by toy.js on /services/crowns/ only.
(function () {
  'use strict';
  const AIR = 6, FALL = 95, BOUNCE = 0.28;             // how high the crown waits; how fast it falls; how much of that is left after the bounce
  window.DenteToy.pages.crowns = async function (kit) {
    const toy = window.DenteToy, broken = await toy.part('broken', 'tooth', kit.step), stump = await toy.part('stump', 'core', kit.step), crown = await toy.part('crown', 'crown', kit.step);
    kit.turn.add(broken, stump, crown);
    let n = 0, high = AIR, speed = 0, bounced = false, grown = 1, grow = 0, shake = 0, clock = 0;
    function show() {
      broken.visible = n === 0;
      stump.visible = crown.visible = n > 0;
      kit.on(n === 2);
    }
    function tap() {
      n = (n + 1) % 3;
      const calm = kit.calm();
      if (n === 1) { high = calm ? AIR : AIR + 1.6; grown = calm ? 1 : 0.35; grow = 0; clock = 0; }
      if (n === 2) { speed = 0; bounced = false; grown = 1; if (calm) high = 0; }   // whole at once: a smaller crown would not fit over the tooth
      shake = calm || n === 2 ? 0 : 0.55;
      show();
    }
    function step(dt) {
      let busy = false;
      clock += dt;
      if (n === 1 && !kit.calm()) {
        high += (AIR + 0.32 * Math.sin(clock * 2.1) - high) * (1 - Math.exp(-6 * dt));
        grow += ((1 - grown) * 260 - grow * 21) * dt;
        grown += grow * dt;
        busy = true;
      }
      if (n === 2 && (high > 0 || speed)) {
        speed -= FALL * dt;
        high += speed * dt;
        if (high <= 0) {
          high = 0;
          if (bounced) speed = 0;
          else { bounced = true; shake = Math.min(1, -speed / 30); speed *= -BOUNCE; kit.flash(); }
        }
        busy = true;
      }
      if (shake) { shake *= Math.exp(-5.5 * dt); if (shake < 0.01) shake = 0; busy = true; }
      const q = Math.sin(clock * 26) * shake * 0.075;
      kit.turn.scale.set(1 + q, 1 - q, 1 + q);
      kit.turn.position.y = -3.1 * q;                  // the roots stay on the stand
      crown.scale.setScalar(grown);
      crown.position.y = high + 6 * (1 - grown);       // it grows round its own middle
      return busy;
    }
    show();
    return { tap: tap, step: step, state: () => n, parts: { broken: broken, stump: stump, crown: crown }, high: () => high };
  };
}());
