// Now Playing pixel-dither layer — HolyArrs hero effect, fresh implementation.
//
// The effect: a grid of 8x8 media symbols (film frame / music note / play)
// lights up where the pointer moves across the player, fades with a 0.3 s
// decay, and expands into rings on click + once when Now Playing opens.
// It runs ABOVE the WebGL wave (#npBgCanvas) and BELOW the content.
//
// Values measured from the live site (holyarrs.com/hero-effects.js,
// fetched 2026-12-05) and the app's own port of the same effect
// (HolyArrs/app/frontend/src/lib/accounts/pixel-trail.ts):
//   grid columns by width: >=1280 -> 36, >=992 -> 30, >=768 -> 22, else 12
//   spray: pointer cell 1.0, 4 neighbours 0.4; path stamped in half-cell
//   steps (max 30); decay exp(-dt/0.3), floor 0.04; symbol alpha
//   min(0.65, energy*0.65); pixel size clamp(round(cell/10), 3, 5)
//   click ring: amplitude 1, reach 10 cells, speed 18*cell px/s,
//   wave exp(-d/(cell*1.05)) cut off < 0.06, gap 3.2*cell, echo 0.45x,
//   max 6 rings; intro ring: amplitude 0.6, delay 0.5 s, reach 14
//   symbol colour on the site: #f7f4ef
// HolyArrs is AGPL-3.0: NO code was copied — only the measured numbers and
// the three 8x8 symbol patterns (the symbols themselves) are reused as data.
// MusicAPI is MIT; see README "Attribution". No equaliser-bar visualiser
// exists in HolyArrs (repo + live site checked): the music-note symbols
// lighting up under the cursor ARE the music visualiser here.
(function () {
  'use strict';

  // ---- measured values (see header) ----
  var COLS_FOR_WIDTH = [[1280, 36], [992, 30], [768, 22], [0, 12]];
  var DECAY_TAU = 0.3;
  var ENERGY_FLOOR = 0.04;
  var ALPHA_CAP = 0.65;
  var SPRAY_CORE = 1;
  var SPRAY_SIDE = 0.4;
  var MAX_PATH_STEPS = 30;
  var RING_SPEED = 18;
  var RING_MAX = 6;
  var RING_GAP = 3.2;
  var RING_ECHO = 0.45;
  var RING_FALLOFF = 1.05;
  var RING_CUTOFF = 0.06;
  var INTRO_AMP = 0.6;
  var INTRO_DELAY = 0.5;
  var INTRO_REACH = 14;
  var CLICK_AMP = 1;
  var CLICK_REACH = 10;
  var SYMBOL_DARK = '#f7f4ef'; // measured site colour
  var SYMBOL_LIGHT = '#17171c'; // MusicAPI light theme: dark symbols on the pale field
  // 8x8 media symbols: film frame, music note, play (patterns as measured).
  var SYMBOLS = [
    ['11111111', '10100101', '10000001', '10011001',
     '10011001', '10000001', '10100101', '11111111'],
    ['00111110', '00111110', '00100010', '00100010',
     '00100010', '11100110', '11101110', '01001100'],
    ['00100000', '00110000', '00111000', '00111100',
     '00111100', '00111000', '00110000', '00100000']
  ];

  var host = null;      // #nowPlaying
  var canvas = null;    // #npDither
  var ctx = null;
  var cols = 0, rows = 0, cell = 0;
  var energy = new Float32Array(0);
  var painted = new Float32Array(0);
  var rings = [];
  var frame = 0;
  var lastPaint = 0;
  var lastPointer = null;
  var running = false;
  var introDone = false;
  var ro = null;

  function reducedMotion() {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (e) {
      return false;
    }
  }

  function finePointer() {
    try {
      return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    } catch (e) {
      return false;
    }
  }

  function symbolColour() {
    try {
      return document.documentElement.classList.contains('light')
        ? SYMBOL_LIGHT : SYMBOL_DARK;
    } catch (e) {
      return SYMBOL_DARK;
    }
  }

  function columnsFor(width) {
    for (var i = 0; i < COLS_FOR_WIDTH.length; i++) {
      if (width >= COLS_FOR_WIDTH[i][0]) return COLS_FOR_WIDTH[i][1];
    }
    return 12;
  }

  function resize() {
    if (!host || !canvas) return;
    var w = Math.round(host.clientWidth || 0);
    var h = Math.round(host.clientHeight || 0);
    if (!w || !h) return;
    if (canvas.width === w && canvas.height === h && cell) return;
    cols = columnsFor(w);
    cell = w / cols;
    rows = Math.ceil(h / cell);
    if (energy.length !== cols * rows) {
      energy = new Float32Array(cols * rows);
      painted = new Float32Array(cols * rows);
    }
    canvas.width = w;
    canvas.height = h;
  }

  function clearAll() {
    if (frame) { window.cancelAnimationFrame(frame); frame = 0; }
    lastPaint = 0;
    lastPointer = null;
    rings.length = 0;
    energy.fill(0);
    painted.fill(0);
    if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function ignite(x, y, value) {
    var c = Math.floor(x / cell);
    var r = Math.floor(y / cell);
    if (c < 0 || r < 0 || c >= cols || r >= rows || !cell) return;
    var i = r * cols + c;
    if (value > energy[i]) energy[i] = value;
  }

  // Cross-shaped spray: full on the pointer cell, 0.4 on its neighbours.
  function spray(x, y) {
    ignite(x, y, SPRAY_CORE);
    ignite(x - cell, y, SPRAY_SIDE);
    ignite(x + cell, y, SPRAY_SIDE);
    ignite(x, y - cell, SPRAY_SIDE);
    ignite(x, y + cell, SPRAY_SIDE);
  }

  function stampPath(x, y) {
    var prev = lastPointer || { x: x, y: y };
    var dist = Math.hypot(x - prev.x, y - prev.y);
    var steps = Math.min(MAX_PATH_STEPS, Math.ceil(dist / (cell * 0.5)) || 1);
    for (var s = 1; s <= steps; s++) {
      var k = s / steps;
      spray(prev.x + (x - prev.x) * k, prev.y + (y - prev.y) * k);
    }
    lastPointer = { x: x, y: y };
  }

  function addRipple(x, y, amp, delay, reach) {
    if (!canvas || !cell || !enabled()) return;
    var corner = Math.max(
      Math.hypot(x, y), Math.hypot(canvas.width - x, y),
      Math.hypot(x, canvas.height - y),
      Math.hypot(canvas.width - x, canvas.height - y));
    var bounded = reach * cell < corner;
    rings.push({
      x: x, y: y, amp: amp,
      start: performance.now() / 1000 + delay,
      limit: bounded ? reach * cell : corner,
      bounded: bounded
    });
    if (rings.length > RING_MAX) rings.shift();
    queue();
  }

  function waveProfile(d) {
    if (d < 0) return -d < cell * 0.6 ? 1 + d / (cell * 0.6) : 0;
    var v = Math.exp(-d / (cell * RING_FALLOFF));
    return v < RING_CUTOFF ? 0 : v;
  }

  function enabled() {
    return running && !reducedMotion() && !document.hidden;
  }

  function paint(now) {
    frame = 0;
    if (!canvas || !enabled()) { clearAll(); return; }
    var dt = lastPaint ? Math.min(0.05, (now - lastPaint) / 1000) : 1 / 60;
    lastPaint = now;
    var context = ctx;
    if (!context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);

    var active = false;
    var decay = Math.exp(-dt / DECAY_TAU);
    for (var i = 0; i < energy.length; i++) {
      var v = energy[i] * decay;
      energy[i] = v < ENERGY_FLOOR ? 0 : v;
      painted[i] = energy[i];
      if (energy[i]) active = true;
    }

    // Expanding rings (click + intro): a wave band travelling outward.
    var gap = cell * RING_GAP;
    for (var ri = rings.length - 1; ri >= 0; ri--) {
      var ring = rings[ri];
      var radius = (now / 1000 - ring.start) * RING_SPEED * cell;
      var progress = Math.max(0, radius) / ring.limit;
      var amp = ring.amp * Math.max(0, ring.bounded ? 1 - progress * progress : 1 - 0.55 * progress);
      if (amp < 0.02 || radius - gap - cell * 4 > ring.limit) { rings.splice(ri, 1); continue; }
      active = true;
      if (radius < 0) continue;
      var r0 = Math.max(0, Math.floor((ring.y - radius - cell) / cell));
      var r1 = Math.min(rows - 1, Math.floor((ring.y + radius + cell) / cell));
      for (var r = r0; r <= r1; r++) {
        for (var c = 0; c < cols; c++) {
          var dx = (c + 0.5) * cell - ring.x;
          var dy = (r + 0.5) * cell - ring.y;
          var d = radius - Math.sqrt(dx * dx + dy * dy);
          if (d < -cell || d > gap + cell * 4) continue;
          var val = Math.max(waveProfile(d), d > gap ? RING_ECHO * waveProfile(d - gap) : 0) * amp;
          var ci = r * cols + c;
          if (val > painted[ci]) painted[ci] = val;
        }
      }
    }

    var px = Math.max(3, Math.min(5, Math.round(cell / 10)));
    var half = 4 * px;
    context.fillStyle = symbolColour();
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var e = painted[y * cols + x];
        if (!e) continue;
        var left = Math.round((x + 0.5) * cell) - half;
        var top = Math.round((y + 0.5) * cell) - half;
        var mask = SYMBOLS[(x + y) % SYMBOLS.length];
        context.globalAlpha = Math.min(ALPHA_CAP, e * ALPHA_CAP);
        for (var my = 0; my < 8; my++) {
          for (var mx = 0; mx < 8; mx++) {
            if (mask[my][mx] === '1') context.fillRect(left + mx * px, top + my * px, px, px);
          }
        }
      }
    }
    context.globalAlpha = 1;
    if (active) frame = window.requestAnimationFrame(paint);
    else lastPaint = 0;
  }

  function queue() {
    if (!frame && enabled()) frame = window.requestAnimationFrame(paint);
  }

  function introRipple() {
    if (introDone || !host || !enabled()) return;
    introDone = true;
    var art = null;
    try { art = host.querySelector('#npArt:not([hidden])'); } catch (e) { /* no art */ }
    var rect = host.getBoundingClientRect();
    var cx = rect.width / 2, cy = rect.height / 2;
    if (art) {
      var ar = art.getBoundingClientRect();
      cx = ar.left - rect.left + ar.width / 2;
      cy = ar.top - rect.top + ar.height / 2;
    }
    addRipple(cx, cy, INTRO_AMP, INTRO_DELAY, INTRO_REACH);
  }

  function onPointerMove(e) {
    if (!finePointer() || !enabled()) return;
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    var rect = host.getBoundingClientRect();
    stampPath(e.clientX - rect.left, e.clientY - rect.top);
    queue();
  }

  function onPointerLeave() { lastPointer = null; }

  function onClick(e) {
    if (!e.detail || !enabled()) return;
    var rect = host.getBoundingClientRect();
    addRipple(e.clientX - rect.left, e.clientY - rect.top, CLICK_AMP, 0, CLICK_REACH);
  }

  function onVisibility() {
    if (document.hidden) clearAll();
    else queue();
  }

  function bind() {
    if (!host || host.dataset.ditherBound) return;
    host.dataset.ditherBound = '1';
    host.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('pointerleave', onPointerLeave);
    host.addEventListener('click', onClick);
    document.addEventListener('visibilitychange', onVisibility);
    if (window.ResizeObserver) {
      ro = new window.ResizeObserver(function () { resize(); queue(); });
      ro.observe(host);
    }
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    var onMotion = function () { if (mq.matches) clearAll(); else queue(); };
    if (mq.addEventListener) mq.addEventListener('change', onMotion);
    else if (mq.addListener) mq.addListener(onMotion);
  }

  function start() {
    if (reducedMotion()) return;
    host = document.getElementById('nowPlaying');
    canvas = document.getElementById('npDither');
    if (!host || !canvas) return;
    ctx = canvas.getContext('2d');
    if (!ctx) return;
    running = true;
    resize();
    bind();
    introRipple();
    queue();
  }

  function stop() {
    running = false;
    clearAll();
  }

  // Exposed for app.js: openNowPlaying() -> npDitherStart(), close -> npDitherStop().
  window.npDitherStart = start;
  window.npDitherStop = stop;
})();
