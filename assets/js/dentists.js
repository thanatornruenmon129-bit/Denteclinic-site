// Dentists page (Phase 2, P2-A2): the stage. Classic script in an IIFE, asked for by /dentists/ only.
// All facts come from the plain list in the page (.dentist-list), which stays the page without JavaScript, in print and in forced
// colours. The drawing colours of the water, the wave and the paper stand here (Phase 2 rules).
// Back to front: water (WebGL) | sun | portrait | wave (2D canvas) | torn sheet | information.
(function () {
  'use strict';

  const root = document.querySelector('.dentists');
  const stage = root && root.querySelector('[data-stage]');
  if (!stage) return;
  const find = (sel) => stage.querySelector(sel);
  const move = find('.stage-move'), info = find('.stage-info'), bars = find('.stage-bars'), pick = find('.stage-pick');
  const steps = find('.stage-steps'), tear = find('.stage-tear'), sea = find('.stage-sea'), front = find('.stage-wave'), say = find('[data-say]');
  const label = root.querySelector('.page-header');
  const SVG = 'http://www.w3.org/2000/svg';
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const upright = window.matchMedia('(max-width: 767.98px), (max-aspect-ratio: 1/1)');   // the same words as in dentists.css
  const INK = '#3B2314', FLAME = '#BF4A0A', PAPER = '#FFFFFF', TANGERINE = '#EC6A1C', SUN = '#FFDA5C';

  // ---------- the people, from the list ----------
  const people = Array.prototype.map.call(root.querySelectorAll('.dentist-card'), (li) => {
    const d = li.dataset, cuts = d.outline ? d.outline.split(';').map((k) => k.split('|')) : null;
    return {
      name: li.querySelector('.dentist-card__name').textContent.trim(), title: d.title, first: d.first, last: d.last,
      parts: d.parts ? d.parts.split(';;') : [], licence: d.licence, licenceLabel: li.querySelector('.dentist-card__licence .nowrap').textContent,
      cutout: d.cutout, face: d.face, photo: d.print, white: cuts && cuts[0], orange: cuts && cuts[1], figure: null,
    };
  });
  const many = people.length > 1;
  if (!people.length) return;

  // ---------- small helpers ----------
  const make = (tag, attrs, into) => {
    const e = document.createElementNS(SVG, tag);
    Object.keys(attrs || {}).forEach((k) => e.setAttribute(k, attrs[k]));
    if (into) into.appendChild(e);
    return e;
  };
  const html = (tag, cls, into, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    if (into) into.appendChild(e);
    return e;
  };
  const random = (seed) => { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
  const px = (v) => v.toFixed(1);
  const points = (list) => list.map((p) => px(p[0]) + ' ' + px(p[1])).join('L');
  const style = (e) => window.getComputedStyle(e);

  // ---------- torn paper behind a line of text: cut on three sides, torn on the right ----------
  function paper(el, colour, seed, big) {
    const w = el.offsetWidth, h = el.offsetHeight, r = random(seed), off = (a) => (r() - 0.5) * a * (big ? 1.7 : 1);
    const cut = (d, rough) => {
      const p = [[off(6) - d, off(5) - d]];
      for (let x = 40; x < w - 20; x += 46 + r() * 40) p.push([x, off(4) - d]);
      let y = -d;
      p.push([w - 6 + off(8) + d, y]);
      while (y < h + d - 5) { y += 4 + r() * 6; p.push([w - 12 + off(rough) + d, Math.min(y, h + d)]); }
      for (let x = w - 40; x > 20; x -= 46 + r() * 40) p.push([x, h + off(4) + d]);
      p.push([off(8) - d, h + off(5) + d]);
      return 'M' + points(p) + 'Z';
    };
    const old = el.querySelector(':scope > .stage-paper');
    if (old) old.remove();
    const s = make('svg', { class: 'stage-paper', 'aria-hidden': 'true', focusable: 'false' });
    const edge = cut(colour === PAPER ? 0 : 5, 17);
    make('path', { d: edge, fill: INK, opacity: '.16', transform: 'translate(5 6)' }, s);
    make('path', { d: edge, fill: PAPER }, s);
    if (colour !== PAPER) make('path', { d: cut(0, 17), fill: colour }, s);
    el.insertBefore(s, el.firstChild);
  }

  // ---------- the portrait: orange edge, white edge, person ----------
  const FRAME = 'M96 128L372 118L628 130L622 520L634 1010L88 1004L100 560Z', FRAME_BACK = 'M70 96L380 84L660 104L650 540L664 1040L58 1036L72 540Z';
  const NOBODY = 'M360 150C450 150 500 220 494 318C490 400 450 462 414 480L416 540C520 566 612 604 640 720L652 1010L68 1010L80 720C108 604 200 566 304 540L306 480C270 462 230 400 226 318C220 220 270 150 360 150Z';
  function figureOf(p) {
    if (p.figure) return p.figure;
    const s = make('svg', { viewBox: '0 0 720 960', 'aria-hidden': 'true', focusable: 'false' });
    const back = make('path', { class: 'stage-fig__back', transform: 'translate(-9 7)' }, s), white = make('path', { class: 'stage-fig__white' }, s);
    if (p.cutout) {
      back.setAttribute('d', p.orange[0]);
      white.setAttribute('d', p.white[0]);
      make('image', { href: p.cutout, width: 720, height: 960 }, s);
    } else if (p.photo) {                         // no cut-out yet: the photo as a print
      back.setAttribute('d', FRAME_BACK);
      white.setAttribute('d', FRAME);
      make('image', { href: p.photo, x: 124, y: 156, width: 472, height: 840, preserveAspectRatio: 'xMidYMin slice' }, s);
    } else {                                      // no photo: a drawn silhouette, never a stock face
      back.setAttribute('d', NOBODY);
      back.setAttribute('stroke', TANGERINE);
      back.setAttribute('stroke-width', 62);
      white.setAttribute('d', NOBODY);
      white.setAttribute('class', 'stage-fig__nobody');
    }
    p.figure = { svg: s, back: back, white: white };
    return p.figure;
  }

  // ---------- the information ----------
  const ICONS = {
    study: 'M12 4L2 9l10 5 10-5-10-5zM6 11.500V17c3 2.600 9 2.600 12 0v-5.500M22 9v6',
    tooth: 'M12 5.500C9.500 3.500 5 3.300 4.500 8c-.3 3.200 1.600 4.500 2 8 .3 2.800.8 4.500 2 4.500 2 0 1.300-5.500 3.500-5.500s1.500 5.500 3.500 5.500c1.200 0 1.700-1.700 2-4.500.4-3.500 2.300-4.800 2-8C19 3.300 14.500 3.500 12 5.500z',
    card: 'M3 5.500h18v13H3zM6.500 11a2 2 0 1 0 4 0a2 2 0 1 0-4 0M5.500 15.500c.8-1.800 5.200-1.800 6 0M14.500 10h4M14.500 14h4',
  };
  function strip(cls, i, tilt, into, tag) {
    const e = html(tag || 'p', 'stage-bar' + (cls ? ' ' + cls : ''), into);
    e.style.setProperty('--i', i);
    e.style.setProperty('--r', tilt + 'deg');
    return e;
  }
  const icon = (d, into) => make('path', { d: d }, make('svg', { class: 'stage-bar__icon', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, into));
  // Words move to the next line whole; "|" is a further place where a line may break, and so is the place after a stroke.
  function words(text, into) {
    text.split(' ').forEach((w, i) => {
      if (i) into.appendChild(document.createTextNode(' '));
      w.split('/').join('/|').split('|').filter(Boolean).forEach((v) => html('span', 'stage-word', into, v));
    });
  }

  function fill(i) {
    const p = people[i], seed = i * 31;
    move.replaceChildren(figureOf(p).svg);
    bars.replaceChildren();
    const h2 = html('h2', 'stage-name', bars);
    const first = strip('stage-bar--first', 0, -3.2, h2, 'span');
    if (p.title) html('span', 'stage-bar__title', first, p.title);
    html('span', 'stage-bar__text', first, p.first);
    let last = null;
    if (p.last) {
      h2.appendChild(document.createTextNode(' '));
      last = strip('stage-bar--last', 1, -3.2, h2, 'span');
      html('span', 'stage-bar__text', last, p.last);
    }
    const lines = p.parts.map((t, k) => {
      const b = strip('', k + 2, [0.8, -0.9, 0.6][k % 3], bars);
      icon(k ? ICONS.tooth : ICONS.study, b);
      const text = html('span', 'stage-bar__text', b);
      words(t, text);
      return text;
    });
    const lic = strip('', p.parts.length + 2, 0.6, bars);
    icon(ICONS.card, lic);
    const text = html('span', 'stage-bar__text', lic);
    html('small', '', text, p.licenceLabel);
    text.appendChild(document.createTextNode(' '));
    html('span', 'stage-word', text, p.licence);
    lines.push(text);

    // a long name: first less shift to the right, then smaller letters, so that it never leaves the screen
    const room = stage.clientWidth - info.offsetLeft - (upright.matches ? 18 : 30);
    [first, last].forEach((b) => {
      if (!b) return;
      const shift = parseFloat(style(b).marginLeft) || 0;
      if (b.offsetWidth > room) { b.style.fontSize = Math.floor(parseFloat(style(b).fontSize) * room / b.offsetWidth) + 'px'; b.style.marginLeft = '0'; }
      else if (b.offsetWidth + shift > room) b.style.marginLeft = Math.max(0, room - b.offsetWidth) + 'px';
    });
    // a text on two lines: its strip as wide as the longest line, not as wide as the column (layout sizes: during a change the strip is folded to nothing)
    lines.forEach((t) => {
      const parts = Array.prototype.slice.call(t.querySelectorAll('.stage-word'));
      if (parts.length < 2) return;
      if (t.offsetHeight < parts[0].offsetHeight * 1.6) return;
      const rows = {};
      parts.forEach((q) => { const k = q.offsetTop, l = q.offsetLeft, r = l + q.offsetWidth; rows[k] = rows[k] ? [Math.min(rows[k][0], l), Math.max(rows[k][1], r)] : [l, r]; });
      t.style.width = Math.ceil(Math.max.apply(null, Object.keys(rows).map((k) => rows[k][1] - rows[k][0])) + 3) + 'px';
    });
    Array.prototype.forEach.call(bars.querySelectorAll('.stage-bar'), (b, k) => paper(b, b === first ? FLAME : b === last ? INK : PAPER, seed + k * 7 + 3, b === first || b === last));
    choose(i);
  }
  const choose = (i) => Array.prototype.forEach.call(pick.children, (b, k) => b.setAttribute('aria-pressed', String(k === i)));

  // ---------- the change of dentist ----------
  const COVER = 370, LEAVE = 310, END = 880;        // ms: the portrait is covered | the wave's back starts | it is over
  let cur = 0, job = 0, kick = 0, waves = [], drops = [];
  function go(to) {
    const i = (to + people.length) % people.length;
    if (i === cur) return;
    cur = i;
    job += 1;
    const mine = job;
    choose(i);
    say.textContent = people[i].name;
    if (calm.matches) { fill(i); return; }
    kick = 1;
    waves.push({ t: performance.now(), p: Math.random() * 6, n: 0 });
    if (waves.length > 3) waves.shift();
    wake();
    move.className = 'stage-move is-out';
    info.classList.remove('is-in', 'is-pre');
    info.classList.add('is-out');
    window.setTimeout(() => {
      if (mine !== job) return;                    // another dentist was chosen meanwhile
      fill(i);
      enter(mine);
    }, COVER + 6);
  }
  function enter(mine) {
    move.className = 'stage-move is-pre';
    info.classList.remove('is-out');
    info.classList.add('is-pre');
    move.getBoundingClientRect();                  // the start position counts before the way back begins
    window.requestAnimationFrame(() => {
      if (mine !== job) return;
      move.className = 'stage-move is-in';
      info.classList.remove('is-pre');
      info.classList.add('is-in');
    });
  }

  // ---------- the torn sheet with its screentone, and the stars ----------
  const STARS = {
    side: [[0.955, 0.30, 26, PAPER, 10], [0.835, 0.095, 15, TANGERINE, -14], [0.965, 0.47, 11, SUN, 20], [0.575, 0.93, 17, PAPER, -8], [0.60, 0.075, 13, SUN, 12]],
    top: [[0.93, 0.05, 15, PAPER, 12], [0.80, 0.025, 8, TANGERINE, -10]],
  };
  // Where a star may not stand: the row of portraits (the chosen one is larger) and the strips of every dentist. A star at the row moves
  // above or below it; with very large text one that finds no room is left out.
  let taken = [];
  function starPlaces(w, h, up, y0) {
    const s = pick.hidden ? 0 : pick.firstChild.offsetWidth, top = info.offsetTop + pick.offsetTop, left = info.offsetLeft + pick.offsetLeft;
    const row = s ? { l: left - 12, r: left + pick.offsetWidth + 12, t: top - s * 0.142 - 14, b: top + pick.offsetHeight + s * 0.142 + 3 } : null;
    return STARS[up ? 'top' : 'side'].map((q) => {
      const x = w * q[0], r = q[2] + 4;
      let y = (up ? (row ? row.b : y0) : 0) + h * q[1];
      if (!up && row && x + r > row.l && x - r < row.r && y + r > row.t && y - r < row.b) y = y < (row.t + row.b) / 2 ? row.t - r : row.b + r;
      const hits = () => taken.some((k) => x + r > k.l && x - r < k.r && y + r > k.t && y - r < k.b);
      for (let k = 0; k < 5 && hits(); k++) y += 3;         // a strip that ends just above it: a little lower
      return y < r || y + r > h || hits() ? null : [x, y];
    });
  }
  function star(size) {
    let d = '';
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, q = k % 2 ? size * 0.3 : size; d += (k ? 'L' : 'M') + px(Math.sin(a) * q) + ' ' + px(-Math.cos(a) * q); }
    return d + 'Z';
  }
  function gradient(kind, attrs, stops, defs) {
    const g = make(kind, attrs, defs);
    stops.forEach((s) => make('stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] }, g));
  }
  function drawTear() {
    const w = stage.clientWidth, h = stage.clientHeight, up = upright.matches, r = random(77), y0 = up ? info.offsetTop : 0, a = [], b = [];
    if (up) for (let x = -10; x < w + 14; x += 5 + r() * 7) {
      const y = y0 + 4 - Math.sin(x / w * 3.1) * 14 + Math.sin(x * 0.05) * 3;
      a.push([x, y + (r() - 0.5) * 8]);
      b.push([x, y + 13 + (r() - 0.5) * 9]);
    } else for (let y = -10; y < h + 14; y += 5 + r() * 8) {
      const t = Math.max(0, y / h), x = w * (0.385 + 0.085 * Math.pow(t, 0.62)) + Math.sin(y * 0.02) * 6;
      a.push([x + (r() - 0.5) * 10, y]);
      b.push([x + 20 + (r() - 0.5) * 13, y]);
    }
    const close = up ? 'L' + (w + 20) + ' ' + (h + 20) + 'L-20 ' + (h + 20) + 'Z' : 'L' + (w + 20) + ' ' + (h + 20) + 'L' + (w + 20) + ' -20Z';
    const edge = 'M' + points(a) + close, sheet = 'M' + points(b) + close;
    tear.replaceChildren();
    const defs = make('defs', {}, tear);
    [['tone-peach', '#FFB67C'], ['tone-orange', '#FA8A3A']].forEach((t) => make('circle', { cx: 8, cy: 8, r: 4.6, fill: t[1] }, make('pattern', { id: t[0], width: 16, height: 16, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(32)' }, defs)));
    const at = 'translate(' + px(w * 1.05) + ' ' + px(h * 1.08) + ') scale(' + px(up ? w * 0.8 : w * 0.36) + ' ' + px(up ? (h - y0) * 0.72 : h * 0.56) + ')';
    const round = { gradientUnits: 'userSpaceOnUse', cx: 0, cy: 0, r: 1, gradientTransform: at };
    gradient('linearGradient', { id: 'tone-grow', x1: up ? 0 : 0.35, y1: up ? 0.35 : 0, x2: 1, y2: 1 }, [[0.35, '#fff', 0], [1, '#fff', 1]], defs);
    gradient('radialGradient', Object.assign({ id: 'tone-corner' }, round), [[0.8, '#fff', 1], [1, '#fff', 0]], defs);
    gradient('radialGradient', Object.assign({ id: 'tone-warm' }, round), [[0.35, '#FFCB98', 1], [1, '#FFD9B8', 0]], defs);
    [['mask-grow', 'tone-grow'], ['mask-corner', 'tone-corner']].forEach((m) => make('rect', { width: '100%', height: '100%', fill: 'url(#' + m[1] + ')' }, make('mask', { id: m[0] }, defs)));
    make('path', { d: edge, fill: '#A0400C', opacity: '.18', transform: 'translate(' + (up ? '0 -6' : '-8 5') + ')' }, tear);
    make('path', { d: edge, fill: PAPER }, tear);
    make('path', { d: sheet, class: 'stage-sheet' }, tear);
    make('path', { d: sheet, fill: 'url(#tone-warm)' }, tear);
    make('path', { d: sheet, fill: 'url(#tone-peach)', opacity: '.62' }, make('g', { mask: 'url(#mask-grow)' }, tear));
    make('path', { d: sheet, fill: 'url(#tone-orange)' }, make('g', { mask: 'url(#mask-corner)' }, tear));
    const places = starPlaces(w, h, up, y0);
    STARS[up ? 'top' : 'side'].forEach((s, k) => {
      if (!places[k]) return;
      const g = make('g', { transform: 'translate(' + px(places[k][0]) + ' ' + px(places[k][1]) + ') rotate(' + s[4] + ')' }, tear);
      make('path', { class: 'stage-star', d: star(s[2]), fill: s[3], style: 'animation-delay:' + (-k * 0.7) + 's' }, g);
    });
  }

  // ---------- the water: seen from below the surface, in flat colours like a print ----------
  const SHADER = [
    'precision highp float;uniform vec2 R;uniform float T,K,S,C;',
    'float h(vec2 p){p=fract(p*vec2(127.31,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}',
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
    'float f(vec2 p){return n(p)*.62+n(p*2.03+7.1)*.27+n(p*4.1+3.)*.11;}',
    'float st(float e,float v,float w){return smoothstep(e-w,e+w,v);}',
    'void main(){vec2 u=gl_FragCoord.xy/S;float H=R.y/S,W=R.x/S;float t=T,A=1.+K*2.4;float x=u.x;',
    'float w1=(sin(x*.0125+t*1.15)*9.+sin(x*.027-t*1.7)*4.5+sin(x*.006+t*.55)*11.)*A;',
    'float w2=(sin(x*.010-t*.85+1.7)*12.+sin(x*.022+t*1.3)*6.)*A;',
    'float w3=(sin(x*.008+t*.6+4.)*16.+sin(x*.019-t*.95)*7.)*A;',
    'float top=H-min(H*.085,62.);float px=.8;',
    'vec3 deep=vec3(.933,.545,.275),mid=vec3(.973,.682,.439),pk=vec3(1.,.796,.616),lt=vec3(1.,.894,.792),hi=vec3(1.,.973,.937);',
    'float d=clamp((top-u.y)/H,0.,1.);',
    'vec3 c=mix(pk,mid,smoothstep(.08,.62,d));c=mix(c,deep,smoothstep(.55,1.05,d));',
    // the light on the surface seen from below: a net of patches, big above, small and thin below
    'float per=1./(d*1.5+.16);vec2 q=vec2((x-C)*.0021*(1.+d*5.),per*1.55);',
    'q+=vec2(f(q*1.3+t*.13)-.5,f(q*1.1-t*.11+9.)-.5)*.85*A;',
    'vec2 g=floor(q),z=q-g;float a1=9.,a2=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j));vec2 c0=g+o;vec2 rr=vec2(h(c0),h(c0+17.3));rr=.5+.38*sin(t*.55+6.2831*rr);float l=length(o+rr-z);if(l<a1){a2=a1;a1=l;}else if(l<a2)a2=l;}',
    'float net=a2-a1;float fade=smoothstep(.66,.10,d);',
    'c=mix(c,lt,st(.30+d*.55,net,.02)*fade*.85);c=mix(c,hi,st(.47+d*.62,net,.02)*fade);',
    // shafts of light
    'float s0=x*.0062+u.y*.0024;float sh=f(vec2(s0+t*.05,3.));c=mix(c,lt,st(.60,sh,.035)*.26*(1.-d));',
    // bands of the surface, back to front
    'c=mix(c,mix(pk,lt,.45),st(top-46.+w3,u.y,px));c=mix(c,lt,st(top-20.+w2,u.y,px));',
    'float s=top+w1;c=mix(c,hi,st(s,u.y,px));c=mix(c,vec3(1.,.945,.88),st(s+15.+w2*.5,u.y,px));',
    // bubbles
    'for(int i=0;i<16;i++){float k=float(i),a=h(vec2(k,3.7)),b=h(vec2(k,9.1));float sp=26.+a*46.;float y=mod(b*H*1.3+t*sp+K*30.*a,H*1.05)-20.;',
    'float X=a*W+sin(t*1.3+k)*9.;float r=(3.+b*b*13.)*(1.+.12*sin(t*3.+k));vec2 o=u-vec2(X,y);o.x*=1.+.12*sin(t*4.+k*2.);float l=length(o);',
    'if(y<top-14.){float ring=st(r-2.2,l,.7)*(1.-st(r,l,.7));c=mix(c,hi,ring);c=mix(c,hi,(1.-st(r*.24,length(o-vec2(-r*.36,r*.36)),.6)));}}',
    'gl_FragColor=vec4(c,1.);}',
  ].join('\n');
  let gl = null, uni = null;
  function startWater() {
    gl = sea.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return;
    const program = gl.createProgram();
    [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, SHADER]].forEach((p) => {
      const s = gl.createShader(p[0]);
      gl.shaderSource(s, p[1]);
      gl.compileShader(s);
      gl.attachShader(program, s);
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl = null; return; }   // the peach of the stage stays
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.bindAttribLocation(program, 0, 'a');
    gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
    uni = {};
    ['R', 'T', 'K', 'S', 'C'].forEach((k) => { uni[k] = gl.getUniformLocation(program, k); });
  }
  sea.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gl = null; sea.style.visibility = 'hidden'; });

  // ---------- the wave: from the upper right to the lower left, a slanting line of long round swells ----------
  const NX = -0.54, NY = 0.842;                     // its way
  const easeIn = (x) => (x < 0 ? 0 : x > 1 ? 1 : Math.pow(x, 1.35)), easeOut = (x) => (x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 2.3));
  // colour | how far behind its front runs | its back | where its swells lie
  const LAYERS = [['#FFEFDD', 0, 3, 0], ['#FFCB98', 1, 2, -0.5], ['#FFFFFF', 2, 1, -1.05], ['#F9A766', 2.25, 0.75, -1.05], ['#F18A41', 3, 0, -1.7]];
  const fx = front.getContext('2d');
  let view = { w: 0, h: 0, e: 1, dpr: 1 };
  function drawWave(now, dt) {
    const W = view.w, H = view.h, e = view.e;
    fx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    fx.clearRect(0, 0, W, H);
    waves = waves.filter((q) => now - q.t < END);
    const lo = NX * W, hi = NY * H, m = 88 * e, span = hi - lo + m * 2, v0 = -60, v1 = NY * W - NX * H + 60;
    // a line across the way, bent into long round swells
    const swell = (v, p) => (Math.sin(v * 0.0105 / e + p) * 30 + Math.sin(v * 0.0235 / e - p * 1.4 + 1) * 13 + Math.sin(v * 0.0052 / e + p * 0.5) * 22) * e;
    const edge = (s, p) => { const f = []; for (let v = v0; v <= v1; v += 9) { const b = s + swell(v, p); f.push([NX * b + NY * v, NY * b - NX * v]); } return f; };
    const between = (A, B) => {
      fx.beginPath();
      A.forEach((k, i) => { if (i) fx.lineTo(k[0], k[1]); else fx.moveTo(k[0], k[1]); });
      for (let i = B.length - 1; i >= 0; i--) fx.lineTo(B[i][0], B[i][1]);
      fx.closePath();
    };
    waves.forEach((q) => {
      const t = Math.max(0, now - q.t), p = q.p + t * 0.0048;
      const L = (k) => lo - m + span * easeIn((t - k * 34) / (COVER - 102)), B = (k) => lo - m + span * easeOut((t - LEAVE - k * 42) / (END - LEAVE - 126));
      LAYERS.forEach((l) => {
        const s1 = L(l[1]), s0 = B(l[2]);
        if (s1 - s0 < 2) return;
        between(edge(s1, p + l[3]), edge(s0, p + l[3] + 2.2));
        fx.fillStyle = l[0];
        fx.fill();
      });
      // streaks of light on the body of the wave, along the swell
      const s1 = L(3), s0 = B(0);
      if (s1 - s0 > 60) {
        fx.save();
        between(edge(s1 - 14 * e, p - 1.7), edge(s0 + 14 * e, p + 2.2));
        fx.clip();
        fx.lineCap = 'round';
        for (let k = 0; k < 22; k++) {
          const s = lo + ((k * 137 + t * 0.34) % (hi - lo + 80)), len = (60 + (k * 53) % 150) * e, v = v0 + ((k * 211) % 997) / 997 * (v1 - v0);
          fx.beginPath();
          for (let d = 0; d <= len; d += 8) {
            const b = s + (Math.sin((v + d) * 0.0105 / e + p - 1.7) * 30 + Math.sin((v + d) * 0.0235 / e - (p - 1.7) * 1.4 + 1) * 13) * e, x = NX * b + NY * (v + d), y = NY * b - NX * (v + d);
            if (d) fx.lineTo(x, y); else fx.moveTo(x, y);
          }
          fx.strokeStyle = k % 3 ? '#FDBE8B' : '#FFF1E2';
          fx.lineWidth = (k % 3 ? 9 : 5) * e;
          fx.stroke();
        }
        fx.restore();
      }
      // round drops thrown ahead of the foam
      while (q.n < 54 && t > 24 + q.n * 7) {
        q.n += 1;
        const v = v0 + Math.random() * (v1 - v0), b = L(0) + 20 * e, k = (220 + Math.random() * 420) * e;
        drops.push({ x: NX * b + NY * v, y: NY * b - NX * v, u: NX * k + (Math.random() - 0.5) * 160, v: NY * k * 0.6, r: (2 + Math.pow(Math.random(), 2) * 12) * e, l: 0.55 });
      }
    });
    drops = drops.filter((d) => d.l > 0 && d.y < H + 30);
    fx.fillStyle = PAPER;
    drops.forEach((d) => {
      d.v += 900 * dt;
      d.x += d.u * dt;
      d.y += d.v * dt;
      d.l -= dt;
      fx.beginPath();
      fx.arc(d.x, d.y, d.r * Math.max(0, Math.min(1, d.l * 5)), 0, 7);
      fx.fill();
    });
  }

  // ---------- one loop for everything that is drawn; it stops off screen, in a hidden tab and with reduced motion ----------
  let T = 8, last = 0, frame = 0, seen = true, tremble = 0, slow = 0, sharp = 1.5, wet = false;
  function drawWater() {
    if (!gl) return;
    gl.uniform2f(uni.R, sea.width, sea.height);
    gl.uniform1f(uni.S, sea.width / view.w);
    gl.uniform1f(uni.C, view.c);
    gl.uniform1f(uni.T, T);
    gl.uniform1f(uni.K, calm.matches ? 0 : kick);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now) {
    frame = 0;
    if (!seen || document.hidden || calm.matches) return;
    const gap = now - last, dt = Math.min(0.05, gap / 1000);
    last = now;
    if (waves.length || drops.length || wet) { drawWave(now, dt); wet = waves.length > 0 || drops.length > 0; }
    T += dt * (1 + kick * 1.6);
    kick *= Math.pow(0.12, dt);
    drawWater();
    // a computer that cannot keep up gets a coarser picture of the water, not a jerky page
    slow = gap > 26 && gap < 400 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 40 && sharp > 0.6) { sharp -= 0.45; slow = 0; sizeCanvas(); }
    const f = Math.floor(now / 190) % 3, p = people[cur];
    if (f !== tremble && p.orange && move.firstChild === p.figure.svg) {      // the hand-cut edges, about five times a second
      tremble = f;
      p.figure.back.setAttribute('d', p.orange[f]);
      p.figure.white.setAttribute('d', p.white[f]);
    }
    frame = window.requestAnimationFrame(loop);
  }
  function wake() {
    if (frame || !seen || document.hidden || calm.matches) return;
    last = performance.now();
    frame = window.requestAnimationFrame(loop);
  }

  // ---------- sizes ----------
  function sizeCanvas() {
    const up = upright.matches, w = stage.clientWidth, h = stage.clientHeight;
    view = { w: up ? w : Math.ceil(w * 0.52), h: up ? info.offsetTop + 30 : h, c: up ? w / 2 : w * 0.21, e: up && w < 600 ? 0.62 : 1, dpr: Math.min(window.devicePixelRatio || 1, 1.5) };
    const water = Math.min(view.dpr, sharp);
    [[sea, water], [front, view.dpr]].forEach((c) => {
      c[0].style.width = view.w + 'px';
      c[0].style.height = view.h + 'px';
      c[0].width = Math.round(view.w * c[1]);
      c[0].height = Math.round(view.h * c[1]);
    });
    if (gl) gl.viewport(0, 0, sea.width, sea.height);
    drawWater();
  }
  // The strips of the dentist with the most text set the height, so buttons and portraits stay in place for everyone.
  function size() {
    bars.style.minHeight = '';
    stage.style.minHeight = '';
    let most = 0;
    taken = [];
    people.forEach((p, i) => {
      fill(i);
      most = Math.max(most, bars.getBoundingClientRect().height);
      Array.prototype.forEach.call(bars.querySelectorAll('.stage-bar'), (b) => {      // its box with the tilt and the torn edge
        const x = b.offsetLeft - bars.offsetLeft, y = b.offsetTop - bars.offsetTop, rise = b.offsetWidth * Math.sin(parseFloat(b.style.getPropertyValue('--r')) * Math.PI / 180);
        taken.push({ l: x - 8, r: x + b.offsetWidth + 8, t: y + Math.min(0, rise) - 4, b: y + b.offsetHeight + Math.max(0, rise) + 4 });
      });
    });
    bars.style.minHeight = Math.ceil(most) + 'px';
    if (!upright.matches) {                        // very large text: the stage grows with it, or the portraits go under the header
      const need = most + (pick.hidden ? 0 : pick.offsetHeight + parseFloat(style(info).rowGap)) + 80;
      if (need > stage.clientHeight) stage.style.minHeight = Math.ceil(need) + 'px';
    }
    taken.forEach((k) => { const x = info.offsetLeft + bars.offsetLeft, y = info.offsetTop + bars.offsetTop; k.l += x; k.r += x; k.t += y; k.b += y; });
    fill(cur);
    stage.style.setProperty('--tear', info.offsetTop + 'px');
    paper(label.querySelector('.page-header__title'), PAPER, 11, false);
    sizeCanvas();
    drawTear();
  }

  // ---------- choosing ----------
  if (many) {
    people.forEach((p, i) => {
      const b = html('button', '', pick);
      b.type = 'button';
      b.setAttribute('aria-label', p.name);
      const print = html('span', 'stage-pick__print', b);
      if (p.face || p.photo) {
        print.innerHTML = '<img alt="" width="160" height="160" decoding="async">';
        print.firstChild.src = p.face || p.photo;
      } else make('path', { d: NOBODY }, make('svg', { viewBox: '60 90 600 600', 'aria-hidden': 'true', focusable: 'false' }, print));
      b.addEventListener('click', () => go(i));
    });
    pick.style.setProperty('--people', people.length);
    pick.hidden = false;
    steps.hidden = false;
    steps.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(cur + Number(b.dataset.step)); });
    document.addEventListener('keydown', (e) => {
      const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key], on = document.activeElement;
      if (!way || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !seen || !(on === document.body || stage.contains(on))) return;
      e.preventDefault();
      go(cur + way);
      if (pick.contains(on)) pick.children[cur].focus();
    });
    // a swipe sideways; up and down stays with the page (touch-action: pan-y)
    let from = null;
    stage.addEventListener('pointerdown', (e) => { from = e.isPrimary && !e.target.closest('button') ? [e.clientX, e.clientY] : null; });
    window.addEventListener('pointercancel', () => { from = null; });
    window.addEventListener('pointerup', (e) => {
      if (!from) return;
      const x = e.clientX - from[0], y = e.clientY - from[1], text = String(window.getSelection());
      from = null;
      if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.3 && !text) go(cur + (x < 0 ? 1 : -1));
      else if (Math.abs(x) < 8 && Math.abs(y) < 8) kick = Math.max(kick, 0.7);        // a tap stirs the water
    });
  }
  // The other portraits after the first page is there.
  function loadOthers() {
    const store = make('svg', { class: 'stage-store', 'aria-hidden': 'true', focusable: 'false' });
    people.forEach((p) => { if (p.cutout) make('image', { href: p.cutout, width: 1, height: 1 }, store); });
    stage.appendChild(store);
  }

  // ---------- start ----------
  function start() {
    startWater();
    size();
    root.classList.add('is-ready');
    if (!calm.matches) enter(job);
    wake();
    let width = stage.clientWidth, height = stage.clientHeight;
    new ResizeObserver(() => {
      if (stage.clientWidth === width && Math.abs(stage.clientHeight - height) < 2) return;
      size();
      width = stage.clientWidth;
      height = stage.clientHeight;
    }).observe(stage);
    new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; wake(); }).observe(stage);
    document.addEventListener('visibilitychange', wake);
    calm.addEventListener('change', () => { waves = []; drops = []; fx.clearRect(0, 0, view.w, view.h); move.className = 'stage-move'; info.classList.remove('is-pre', 'is-out', 'is-in'); fill(cur); drawWater(); wake(); });
    if (many) { if (document.readyState === 'complete') loadOthers(); else window.addEventListener('load', loadOthers); }
  }
  Promise.all(['500', '600'].map((w) => document.fonts.load(w + ' 20px Kanit', 'กa1'))).then(start, start);
})();
