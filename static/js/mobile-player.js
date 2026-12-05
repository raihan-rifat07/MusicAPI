/* ==========================================================================
   MusicAPI v3.3.0 — mobile Now Playing, LastWave style (additive layer).
   Contract: ~/workspace/.lw-test/contract.md §1.9, §2.5; parts/player.md.
   Source is GPL-3.0 Kotlin/Compose — NO code copied; fresh JS only.

   How it works: this file WRAPS app.js globals (renderNpPanel, syncLyrics,
   updatePlayButtons, syncNpMeta, updateTimeUI, openNowPlaying,
   closeNowPlaying, npLyricsMayAutoScroll) — the originals always run first,
   then this layer applies the mobile-only behaviour. It never edits app.js
   or index.html: the LastWave chrome (header buttons, utility group, title
   actions, lyric tools, seek pill) is created at runtime and moved back to
   its original home on desktop layout, so the desktop UI is byte-identical.

   Mobile-only behaviour (all gated on matchMedia('(max-width: 900px)')):
   - Cover gestures: swipe left/right (>88px) next/prev; double-tap center
     = like; double-tap left/right third = seek -/+5s (accumulating overlay
     pill, 700ms reset); swipe down = collapse (or back to lyrics from the
     queue tab); swipe up on the lyrics tab = queue tab.
   - Queue tab: header (Up next + count + Eye + Clear + Lock), pinned
     current track, drag reorder (long-press handle; same queue section
     only — cross-section moves snap back, the model has no merged order),
     swipe-left to remove + 3s undo snackbar, per-row track menu.
   - Lyrics tab: active line anchored at 18% of the lyrics panel, follow
     pauses 600ms while playing / 5000ms while paused after a manual
     scroll, tap a line seeks to it, font scale 0.7-1.5 (persisted).
   - Transport: Play pill gets a Play/Pause label; buffering shows a
     spinner; remaining time renders as -M:SS; quality badge opens an
     honest signal-path dialog (real stream quality + EQ state only —
     never Hi-Res/FLAC/DAC claims).

   Load AFTER app.js (and after comments.js): it wraps their globals.
   ========================================================================== */
'use strict';
(function () {
  /* app.js must have loaded first; without it there is nothing to wrap. */
  if (typeof state === 'undefined' || typeof audio === 'undefined') return;

  var MOBILE_MQ = '(max-width: 900px)';
  function lwMobile() {
    return window.matchMedia ? window.matchMedia(MOBILE_MQ).matches : window.innerWidth <= 900;
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* Own icons (fresh lucide-style paths — eye/lock/grip don't exist in
     app.js's IC map; trash/more/quote/chevD come from ic()). */
  function lwIc(name, size) {
    var paths = {
      eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
      lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
      lockOpen: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
      grip: '<circle cx="9" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.4" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.4" fill="currentColor" stroke="none"/>'
    };
    var s = size || 20;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || '') + '</svg>';
  }

  var LW_IDS = { collapse: 'lwNpCollapse', menu: 'lwNpMenu', lyricsBtn: 'lwLyricsBtn', utility: 'lwUtility', tools: 'lwLyricTools', seekPill: 'lwSeekPill' };
  function lwEl(id) { return document.getElementById(id); }

  var lwLastAnchorIdx = -1;          // last lyric index our 18% anchor handled
  var lwSuppressClickUntil = 0;      // suppress the tap-click after a swipe/drag
  var lwQueueLocked = false;         // persisted queue lock
  var lwBadgeOverride = null;        // quality-badge label override (crossfade etc.)
  var lwSnackTimer = null;
  var lwSeekAccum = { dir: 0, secs: 0, timer: null };
  var lwResizeTimer = null;
  try { lwQueueLocked = !!store.get('lw_queue_locked', false); } catch (e) {}

  function lwSuppressClick() { lwSuppressClickUntil = Date.now() + 350; }

  /* Wrap an app.js global: original runs first, then our hook (guarded so
     a failure here can never break playback). */
  function lwWrap(name, after) {
    try {
      if (typeof window[name] !== 'function') return false;
      var orig = window[name];
      window[name] = function () {
        var r = orig.apply(this, arguments);
        try { after.apply(this, arguments); } catch (e) { console.warn('[lw-player] ' + name + ' hook failed', e); }
        return r;
      };
      return true;
    } catch (e) { return false; }
  }

  /* ---------------- lyrics font scale (0.7-1.5, persisted) ---------------- */
  function lwLyricScale() {
    var s = 1;
    try { s = parseFloat(store.get('lw_lyrics_scale', 1)); } catch (e) {}
    if (!isFinite(s)) s = 1;
    return Math.max(0.7, Math.min(1.5, s));
  }
  function lwSetLyricScale(v) {
    v = Math.max(0.7, Math.min(1.5, Math.round(v * 100) / 100));
    try { store.set('lw_lyrics_scale', v); } catch (e) {}
    lwApplyLyricScale();
  }
  function lwApplyLyricScale() {
    var np = lwEl('nowPlaying'); if (!np) return;
    np.style.setProperty('--lw-lyric-scale', String(lwLyricScale()));
    var tools = lwEl(LW_IDS.tools);
    if (tools) {
      var range = tools.querySelector('input[type=range]');
      var val = tools.querySelector('.lw-lyric-scale-val');
      var reset = tools.querySelector('.lw-lyric-reset');
      if (range) range.value = String(lwLyricScale());
      if (val) val.textContent = Math.round(lwLyricScale() * 100) + '%';
      if (reset) reset.style.display = Math.abs(lwLyricScale() - 1) < 0.001 ? 'none' : '';
    }
  }

  /* ---------------- runtime chrome (created once, moved per layout) -------- */
  function lwEnsureChrome() {
    var np = lwEl('nowPlaying'); if (!np) return;
    if (!lwEl(LW_IDS.collapse)) {
      var c = document.createElement('button');
      c.id = LW_IDS.collapse; c.className = 'lw-np-collapse';
      c.title = 'Minimize player'; c.setAttribute('aria-label', 'Minimize player');
      c.innerHTML = ic('chevD', 24);
      c.addEventListener('click', function () { try { closeNowPlaying(); } catch (e) {} });
      np.appendChild(c);
    }
    if (!lwEl(LW_IDS.menu)) {
      var m = document.createElement('button');
      m.id = LW_IDS.menu; m.className = 'lw-np-menu';
      m.title = 'Song options'; m.setAttribute('aria-label', 'Song options');
      m.innerHTML = ic('more', 24);
      m.addEventListener('click', function () {
        try {
          if (!state.playing) return;
          ctxTrack({ clientX: window.innerWidth - 16, clientY: 64, preventDefault: function () {}, stopPropagation: function () {} }, state.playing.id);
        } catch (e) {}
      });
      np.appendChild(m);
    }
    var art = lwEl('npArt');
    if (art && !lwEl(LW_IDS.seekPill)) {
      var p = document.createElement('div');
      p.id = LW_IDS.seekPill; p.className = 'lw-seek-pill';
      art.appendChild(p);
    }
    var leftCol = $('.np-left-col', np);
    if (leftCol && !lwEl(LW_IDS.tools)) {
      var t = document.createElement('div');
      t.id = LW_IDS.tools; t.className = 'lw-lyric-tools';
      t.innerHTML = '<button type="button" data-lw-font="-" aria-label="Smaller lyrics">A−</button>' +
        '<input type="range" min="0.7" max="1.5" step="0.05" value="1" aria-label="Lyrics size">' +
        '<button type="button" data-lw-font="+" aria-label="Larger lyrics">A+</button>' +
        '<span class="lw-lyric-scale-val">100%</span>' +
        '<button type="button" class="lw-lyric-reset" style="display:none">Reset</button>';
      leftCol.insertBefore(t, leftCol.firstChild);
      t.querySelector('[data-lw-font="-"]').addEventListener('click', function () { lwSetLyricScale(lwLyricScale() - 0.05); });
      t.querySelector('[data-lw-font="+"]').addEventListener('click', function () { lwSetLyricScale(lwLyricScale() + 0.05); });
      t.querySelector('input[type=range]').addEventListener('input', function (ev) { lwSetLyricScale(parseFloat(ev.target.value)); });
      t.querySelector('.lw-lyric-reset').addEventListener('click', function () { lwSetLyricScale(1); });
    }
    var meta = $('.np-meta', np);
    if (meta && !$('.lw-title-actions', meta)) {
      var acts = document.createElement('div');
      acts.className = 'lw-title-actions';
      meta.appendChild(acts);
      var lb = document.createElement('button');
      lb.id = LW_IDS.lyricsBtn; lb.title = 'Show lyrics'; lb.setAttribute('aria-label', 'Show lyrics');
      lb.innerHTML = ic('quote', 22);
      lb.addEventListener('click', function () {
        try { state.npTab = 'lyrics'; renderNpPanel(); } catch (e) {}
      });
      acts.appendChild(lb);
    }
    var bar = lwEl('npBottomBar');
    if (bar && !lwEl(LW_IDS.utility)) {
      var u = document.createElement('div');
      u.id = LW_IDS.utility; u.className = 'lw-utility';
      bar.appendChild(u);
    }
  }

  /* Move the NP chrome between the LastWave mobile layout and the original
     desktop layout. Idempotent: every move checks the current parent. */
  function lwLayout() {
    var np = lwEl('nowPlaying'); if (!np) return;
    var bar = lwEl('npBottomBar');
    var heart = lwEl('npHeart');
    var shuffle = lwEl('npShuffle'), repeat = lwEl('npRepeat'), eqBtn = lwEl('npEqBtn');
    var quality = lwEl('npQuality');
    var mute = lwEl('npMute'), vol = lwEl('npVol'), dl = lwEl('npDownload'), transport = bar ? $('.np-transport', bar) : null;
    var meta = $('.np-meta', np);
    if (lwMobile()) {
      lwEnsureChrome();
      var acts = meta ? $('.lw-title-actions', meta) : null;
      if (acts && heart && heart.parentElement !== acts) acts.insertBefore(heart, acts.firstChild);
      var util = lwEl(LW_IDS.utility);
      if (util) {
        if (shuffle && shuffle.parentElement !== util) util.appendChild(shuffle);
        if (eqBtn && eqBtn.parentElement !== util) util.appendChild(eqBtn);
        if (repeat && repeat.parentElement !== util) util.appendChild(repeat);
      }
      if (quality && bar && quality.parentElement !== bar) bar.appendChild(quality);
      lwSyncPlayPill();
    } else {
      /* Restore the original bar order (seek, shuffle, transport, repeat,
         heart, mute, vol, eq, download) BEFORE removing injected nodes —
         the buttons must be back in the bar first, or removal would drop
         them from the DOM. */
      if (bar) {
        if (heart && mute) { try { bar.insertBefore(heart, mute); } catch (e) {} }
        if (repeat && heart) { try { bar.insertBefore(repeat, heart); } catch (e) {} }
        if (shuffle && transport) { try { bar.insertBefore(shuffle, transport); } catch (e) {} }
        if (eqBtn && dl) { try { bar.insertBefore(eqBtn, dl); } catch (e) {} }
      }
      var times = bar ? $('.np-times', bar) : null, dur = lwEl('npDur');
      if (quality && times && dur && quality.parentElement !== times) { try { times.insertBefore(quality, dur); } catch (e) {} }
      [LW_IDS.collapse, LW_IDS.menu, LW_IDS.utility, LW_IDS.tools].forEach(function (id) {
        var el = lwEl(id); if (el) el.remove();
      });
      var npPlay = lwEl('npPlay');
      if (npPlay) { var lab = $('.lw-play-label', npPlay); if (lab) lab.remove(); }
      np.classList.remove('lw-lyrics-tab', 'lw-hide-head', 'lw-q-locked', 'lw-playing');
    }
    lwApplyLyricScale();
  }

  /* ---------------- play pill label + cover scale ---------------- */
  function lwSyncPlayPill() {
    var npPlay = lwEl('npPlay'); if (!npPlay) return;
    // Label (visible pill text on mobile + title/aria-label everywhere)
    // follows play state on every updatePlayButtons call.
    var label = state.isPlaying ? 'Pause' : 'Play';
    npPlay.title = label;
    npPlay.setAttribute('aria-label', label);
    var np = lwEl('nowPlaying');
    if (!lwMobile()) return;
    var lab = $('.lw-play-label', npPlay);
    if (!lab) { lab = document.createElement('span'); lab.className = 'lw-play-label'; npPlay.appendChild(lab); }
    lab.textContent = label;
    if (np) np.classList.toggle('lw-playing', !!state.isPlaying);
  }

  /* ---------------- remaining time as -M:SS ---------------- */
  function lwSyncRemaining() {
    if (!lwMobile() || !state.npOpen) return;
    var nd = lwEl('npDur'); if (!nd) return;
    var dur = audio.duration || parseFloat(state.playing && state.playing.duration) || 0;
    var cur = audio.currentTime || 0;
    nd.textContent = dur ? '−' + fmtTime(Math.max(0, dur - cur)) : '--:--';
  }

  /* ---------------- quality badge ---------------- */
  function lwSyncBadge() {
    var q = lwEl('npQuality'); if (!q) return;
    if (lwBadgeOverride) q.textContent = lwBadgeOverride;
  }
  /* Future agents (crossfade/automix) can push a live badge label through
     this hook; pass null to restore the stream-quality label. */
  window.lwSetQualityBadge = function (label) {
    lwBadgeOverride = label || null;
    if (!lwBadgeOverride) {
      try { var q = lwEl('npQuality'); if (q) q.textContent = qualityLabel(); } catch (e) {}
    } else lwSyncBadge();
  };
  function lwOpenSignalPath() {
    if (!lwMobile()) return;
    try {
      var eq = state.eq || {};
      var rows = [
        ['Format', qualityLabel()],
        ['Source', state.playing && state.playing.local ? 'Local file' : 'JioSaavn stream'],
        ['Equalizer', eq.on ? ('On — ' + (eq.preset || 'Custom')) : 'Off'],
        ['Volume', Math.round((audio.muted ? 0 : audio.volume * 100)) + '%']
      ];
      openModal('<div class="modal-head"><h2>Signal path</h2><button class="icon-btn" onclick="closeModal()" aria-label="Close">' + ic('x', 16) + '</button></div>' +
        rows.map(function (r) {
          return '<div class="lw-sig-row"><span>' + r[0] + '</span><span>' + esc(r[1]) + '</span></div>';
        }).join('') +
        '<p class="lw-sig-note">Web playback tops out at 320kbps AAC stereo. There is no Hi-Res / FLAC tier and no hardware DAC path in a browser — the quality shown is the real stream quality.</p>');
    } catch (e) {}
  }

  /* ---------------- lyrics: 18% anchor + tap-to-seek ---------------- */
  function lwFindScroller(el) {
    var n = el.parentElement;
    while (n) {
      if (n.scrollHeight > n.clientHeight + 4) return n;
      n = n.parentElement;
    }
    return null;
  }
  function lwAnchorLyrics() {
    try {
      if (!lwMobile() || !state.npOpen || state.npTab !== 'lyrics') return;
      if (!state.lyrics || !state.lyrics.synced || !state.lyrics.synced.length) return;
      var lines = withDots(state.lyrics.synced);
      var idx = activeLyricIndex(lines);
      if (idx === lwLastAnchorIdx) return;
      /* Grace rules (contract §2.5 + the v3.2.2 guards): no jump right
         after a render, never for the first lines, and never shortly
         after the user scrolled by hand. */
      if (typeof npLyricsRenderedAt !== 'undefined' && Date.now() - npLyricsRenderedAt < 2500) return;
      if (idx <= 1) { lwLastAnchorIdx = idx; return; }
      var grace = audio.paused ? 5000 : 600;
      if (typeof npLyricsUserScrolledAt !== 'undefined' && Date.now() - npLyricsUserScrolledAt < grace) return;
      var act = $('#npPanel .lyric-line.active');
      if (!act) return;
      var scroller = lwFindScroller(act);
      if (!scroller) return;
      var jump = lwLastAnchorIdx >= 0 && Math.abs(idx - lwLastAnchorIdx) > 3;
      lwLastAnchorIdx = idx;
      try { npLyricsProgrammaticAt = Date.now(); } catch (e) {}
      var r = act.getBoundingClientRect(), sr = scroller.getBoundingClientRect();
      var target = scroller.scrollTop + (r.top - sr.top) - scroller.clientHeight * 0.18 + r.height / 2;
      scroller.scrollTo({ top: Math.max(0, target), behavior: jump ? 'auto' : 'smooth' });
    } catch (e) { /* never break playback UI */ }
  }
  function lwEnhanceLyrics() {
    var panel = lwEl('npPanel'); if (!panel) return;
    if ($('.lw-sync-pill', panel)) return;
    if (state.lyrics && state.lyrics.synced && state.lyrics.synced.length) {
      var pill = document.createElement('span');
      pill.className = 'lw-sync-pill';
      pill.textContent = 'Line sync'; /* LRCLib is line-level; never claim word sync */
      panel.insertBefore(pill, panel.firstChild);
    }
  }

  /* ---------------- queue: locate / move / remove / undo ----------------
     The queue is three arrays (user, context-after-index, auto). A merged
     index maps back to its source array; reorder stays inside one section
     (cross-section moves snap back — there is no merged order in the
     model to write back to). */
  function lwLocateUpcoming(i) {
    var q = state.queue;
    if (i < q.user.length) return { arr: 'user', idx: i, start: 0, len: q.user.length };
    i -= q.user.length;
    var ctxStart = q.index + 1;
    var ctxLen = Math.max(0, q.context.length - ctxStart);
    if (i < ctxLen) return { arr: 'context', idx: ctxStart + i, start: q.user.length, len: ctxLen };
    i -= ctxLen;
    return { arr: 'auto', idx: i, start: q.user.length + ctxLen, len: q.auto.length };
  }
  function lwMoveUpcoming(from, to) {
    try {
      var a = lwLocateUpcoming(from), b = lwLocateUpcoming(to);
      if (a.arr !== b.arr) return false;
      var arr = state.queue[a.arr];
      arr.splice(b.idx, 0, arr.splice(a.idx, 1)[0]);
      updateQueueUI();
      return true;
    } catch (e) { return false; }
  }
  function lwRemoveUpcoming(i) {
    try {
      var loc = lwLocateUpcoming(i);
      var arr = state.queue[loc.arr];
      var removed = arr.splice(loc.idx, 1)[0];
      if (!removed) return;
      updateQueueUI();
      lwShowUndo('“' + (removed.name || 'Track') + '” removed', function () {
        try {
          var a2 = state.queue[loc.arr];
          a2.splice(Math.min(loc.idx, a2.length), 0, removed);
          updateQueueUI();
        } catch (e) {}
      });
    } catch (e) {}
  }
  function lwShowUndo(text, onUndo) {
    try {
      lwDismissSnack();
      var bar = lwEl('npBottomBar');
      var bottom = bar ? Math.round(bar.offsetHeight) + 16 : 300;
      var el = document.createElement('div');
      el.className = 'lw-snackbar';
      el.style.bottom = bottom + 'px';
      var span = document.createElement('span');
      span.textContent = text;
      var btn = document.createElement('button');
      btn.type = 'button'; btn.textContent = 'Undo';
      btn.addEventListener('click', function () { lwDismissSnack(); try { onUndo(); } catch (e) {} });
      el.appendChild(span); el.appendChild(btn);
      document.body.appendChild(el);
      lwSnackTimer = setTimeout(lwDismissSnack, 3000);
    } catch (e) {}
  }
  function lwDismissSnack() {
    if (lwSnackTimer) { clearTimeout(lwSnackTimer); lwSnackTimer = null; }
    var el = $('.lw-snackbar'); if (el) el.remove();
  }

  function lwEnhanceQueue() {
    var panel = lwEl('npPanel'); if (!panel) return;
    var up = upcomingQueue();
    if (!up.length) return; /* empty state stays as app.js rendered it */
    var head = document.createElement('div');
    head.className = 'lw-q-head';
    head.innerHTML = '<div class="lw-q-title"><div class="lw-q-h1">Up next</div><div class="lw-q-sub">' + up.length + ' playing</div></div>';
    var eye = document.createElement('button');
    eye.type = 'button'; eye.title = 'Scroll to current song'; eye.setAttribute('aria-label', 'Scroll to current song');
    eye.innerHTML = lwIc('eye', 20);
    eye.addEventListener('click', function () { try { panel.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {} });
    var clear = document.createElement('button');
    clear.type = 'button'; clear.title = 'Clear queue except playing song'; clear.setAttribute('aria-label', 'Clear queue except playing song');
    clear.innerHTML = ic('trash', 20);
    clear.disabled = lwQueueLocked || up.length === 0;
    clear.addEventListener('click', function () {
      if (lwQueueLocked) return;
      try {
        state.queue.user = [];
        state.queue.auto = [];
        state.queue.context = state.queue.context.slice(0, state.queue.index + 1);
        updateQueueUI();
        toast('Queue cleared', 'info');
      } catch (e) {}
    });
    var lock = document.createElement('button');
    lock.type = 'button'; lock.title = lwQueueLocked ? 'Unlock queue' : 'Lock queue'; lock.setAttribute('aria-label', 'Lock queue');
    lock.innerHTML = lwIc(lwQueueLocked ? 'lock' : 'lockOpen', 20);
    lock.addEventListener('click', function () {
      lwQueueLocked = !lwQueueLocked;
      try { store.set('lw_queue_locked', lwQueueLocked); } catch (e) {}
      try { updateQueueUI(); } catch (e) {}
    });
    head.appendChild(eye); head.appendChild(clear); head.appendChild(lock);
    panel.insertBefore(head, panel.firstChild);

    /* Pinned current track (the upcoming list starts after it). */
    if (state.playing) {
      var cur = document.createElement('div');
      cur.className = 'q-row lw-current';
      cur.innerHTML = '<span class="q-num"><span class="eq-bars"><i></i><i></i><i></i></span></span>' +
        '<img src="' + esc(imgUrl(state.playing)) + '" alt="" loading="lazy" onerror="this.onerror=null;this.src=\'' + PH + '\'">' +
        '<span class="q-meta"><span class="q-name">' + esc(state.playing.name) + '</span><span class="q-artist">' + esc(state.playing.artist) + '</span></span>' +
        '<span class="q-dur">' + fmtDur(state.playing.duration) + '</span>';
      cur.addEventListener('click', function () { try { audio.currentTime = 0; audio.play(); } catch (e) {} });
      panel.insertBefore(cur, head.nextSibling);
    }

    var rows = $$('.q-row', panel).filter(function (r) { return !r.classList.contains('lw-current'); });
    rows.forEach(function (row, i) {
      var t = up[i]; if (!t) return;
      row.dataset.lwIdx = String(i);
      var del = document.createElement('div');
      del.className = 'lw-q-del';
      del.innerHTML = ic('trash', 18);
      row.appendChild(del);
      var handle = document.createElement('button');
      handle.type = 'button'; handle.className = 'lw-q-handle'; handle.title = 'Drag to reorder'; handle.setAttribute('aria-label', 'Drag to reorder');
      handle.innerHTML = lwIc('grip', 20);
      /* A tap on the handle must not bubble to the row's play handler. */
      handle.addEventListener('click', function (ev) { ev.stopPropagation(); });
      row.insertBefore(handle, row.firstChild);
      var menu = document.createElement('button');
      menu.type = 'button'; menu.className = 'lw-q-menu'; menu.title = 'Track options'; menu.setAttribute('aria-label', 'Track options');
      menu.innerHTML = ic('more', 20);
      menu.addEventListener('click', function (ev) {
        ev.stopPropagation();
        try {
          var r = row.getBoundingClientRect();
          ctxTrack({ clientX: window.innerWidth - 16, clientY: Math.round(r.top + 20), preventDefault: function () {}, stopPropagation: function () {} }, String(t.id));
        } catch (e) {}
      });
      row.appendChild(menu);
      lwBindRowGestures(row, i);
    });
  }

  function lwBindRowGestures(row, idx) {
    var panel = lwEl('npPanel');
    var startX = 0, startY = 0, swiping = false, dragging = false;
    var dragTimer = null, dragStartIdx = idx, dragTargetIdx = idx, rowH = 66, rafId = null, lastPointerY = 0;

    function stopEdgeScroll() { if (rafId) { cancelAnimationFrame(rafId); rafId = null; } }
    function edgeScrollLoop() {
      if (!dragging) return;
      var r = panel.getBoundingClientRect();
      if (lastPointerY < r.top + 90) panel.scrollTop -= 8;
      else if (lastPointerY > r.bottom - 90) panel.scrollTop += 8;
      rafId = requestAnimationFrame(edgeScrollLoop);
    }
    function clearRowTransform() {
      row.classList.remove('lw-dragging', 'lw-swiping');
      row.style.transform = '';
      var del = $('.lw-q-del', row); if (del) del.style.opacity = '0';
    }

    row.addEventListener('pointerdown', function (e) {
      if (lwQueueLocked) return;
      if (e.button !== undefined && e.button !== 0) return;
      if (e.target.closest('.lw-q-menu')) return;
      startX = e.clientX; startY = e.clientY;
      swiping = false; dragging = false;
      dragStartIdx = idx; dragTargetIdx = idx;
      rowH = row.offsetHeight || 66;
      if (e.target.closest('.lw-q-handle')) {
        /* Long-press (220ms, no move) starts a drag; a quick tap does nothing. */
        dragTimer = setTimeout(function () {
          dragTimer = null;
          dragging = true;
          row.classList.add('lw-dragging');
          try { e.target.setPointerCapture(e.pointerId); } catch (err) {}
          edgeScrollLoop();
        }, 220);
      }
    });
    row.addEventListener('pointermove', function (e) {
      if (lwQueueLocked) return;
      var dx = e.clientX - startX, dy = e.clientY - startY;
      if (dragTimer && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) { clearTimeout(dragTimer); dragTimer = null; }
      if (dragging) {
        lastPointerY = e.clientY;
        row.style.transform = 'translateY(' + dy + 'px)';
        var loc = lwLocateUpcoming(dragStartIdx);
        var target = Math.max(loc.start, Math.min(loc.start + loc.len - 1, dragStartIdx + Math.round(dy / rowH)));
        if (target !== dragTargetIdx) {
          dragTargetIdx = target;
          /* Live DOM reorder (the model commits on pointerup). The pinned
             current row is excluded, so DOM position == merged index. */
          var siblings = $$('.q-row', panel).filter(function (r) { return !r.classList.contains('lw-current'); });
          var curPos = siblings.indexOf(row);
          if (dragTargetIdx !== curPos) {
            var ref = siblings[dragTargetIdx];
            if (dragTargetIdx > curPos) panel.insertBefore(row, ref ? ref.nextSibling : null);
            else panel.insertBefore(row, ref);
          }
        }
        return;
      }
      if (!swiping && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) swiping = true;
      if (swiping) {
        var clamped = Math.max(-120, Math.min(0, dx));
        row.style.transform = 'translateX(' + clamped + 'px)';
        row.classList.add('lw-swiping');
        var del = $('.lw-q-del', row);
        if (del) del.style.opacity = String(Math.min(1, Math.abs(clamped) / 60));
      }
    });
    row.addEventListener('pointerup', function (e) {
      if (dragTimer) { clearTimeout(dragTimer); dragTimer = null; }
      if (dragging) {
        dragging = false;
        stopEdgeScroll();
        row.classList.remove('lw-dragging');
        row.style.transform = '';
        if (dragTargetIdx !== dragStartIdx) {
          lwSuppressClick();
          if (!lwMoveUpcoming(dragStartIdx, dragTargetIdx)) {
            /* Cross-section move: restore the DOM from the model. */
            try { renderNpPanel(); } catch (err) {}
          }
        }
        return;
      }
      if (swiping) {
        var dx = e.clientX - startX;
        if (dx < -80) {
          lwSuppressClick();
          clearRowTransform();
          lwRemoveUpcoming(idx);
        } else {
          clearRowTransform();
        }
      }
    });
    row.addEventListener('pointercancel', function () {
      if (dragTimer) { clearTimeout(dragTimer); dragTimer = null; }
      dragging = false; swiping = false;
      stopEdgeScroll();
      clearRowTransform();
    });
  }

  /* ---------------- cover gestures ---------------- */
  function lwDoubleTapLike() {
    try {
      if (!state.playing) return;
      toggleFav(state.playing.id);
      var heart = lwEl('npHeart');
      if (heart) { heart.classList.remove('lw-pop'); void heart.offsetWidth; heart.classList.add('lw-pop'); }
    } catch (e) {}
  }
  function lwDoubleTapSeek(dir) {
    try {
      if (!state.playing) return;
      audio.currentTime = Math.max(0, Math.min(audio.duration || 0, audio.currentTime + dir * 5));
      if (lwSeekAccum.dir !== dir) { lwSeekAccum.dir = dir; lwSeekAccum.secs = 0; }
      lwSeekAccum.secs += 5;
      var pill = lwEl(LW_IDS.seekPill);
      if (pill) {
        pill.classList.remove('lw-left', 'lw-right');
        pill.classList.add(dir < 0 ? 'lw-left' : 'lw-right');
        pill.innerHTML = (dir < 0 ? ic('chevL', 28) : ic('chevR', 28)) + '<span>' + (dir < 0 ? '−' : '+') + lwSeekAccum.secs + 's</span>';
        pill.classList.add('lw-show');
      }
      if (lwSeekAccum.timer) clearTimeout(lwSeekAccum.timer);
      lwSeekAccum.timer = setTimeout(function () {
        lwSeekAccum.dir = 0; lwSeekAccum.secs = 0;
        var p = lwEl(LW_IDS.seekPill); if (p) p.classList.remove('lw-show');
      }, 700);
    } catch (e) {}
  }
  function lwBindCover() {
    var art = lwEl('npArt'); if (!art || art.dataset.lwBound) return;
    art.dataset.lwBound = '1';
    var sx = 0, sy = 0, st = 0, moved = false, axis = null, lastTapAt = 0, lastTapThird = null;
    art.addEventListener('pointerdown', function (e) {
      if (!lwMobile() || !state.npOpen) return;
      sx = e.clientX; sy = e.clientY; st = Date.now(); moved = false; axis = null;
      try { art.setPointerCapture(e.pointerId); } catch (err) {}
    });
    art.addEventListener('pointermove', function (e) {
      if (!lwMobile() || !state.npOpen || !st) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (!axis && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (!axis) return;
      moved = true;
      var scale = state.isPlaying ? 1 : 0.88;
      if (axis === 'x') art.style.transform = 'translateX(' + dx + 'px) rotate(' + (dx / 80) + 'deg) scale(' + scale + ')';
      else art.style.transform = 'translateY(' + dy + 'px) scale(' + scale + ')';
      art.classList.add('lw-dragging');
    });
    function end(e) {
      if (!st) return;
      var dx = e.clientX - sx, dy = e.clientY - sy, dt = Date.now() - st;
      st = 0;
      art.classList.remove('lw-dragging');
      art.style.transform = '';
      if (!lwMobile() || !state.npOpen) return;
      if (axis === 'x' && Math.abs(dx) > 88) {
        if (dx < 0) { try { nextTrack(false); } catch (err) {} }
        else { try { prevTrack(); } catch (err) {} }
        return;
      }
      if (axis === 'y' && Math.abs(dy) > 88) {
        if (dy > 0) {
          /* Down: from the queue tab go back to lyrics; otherwise collapse. */
          if (state.npTab === 'queue') { try { state.npTab = 'lyrics'; renderNpPanel(); } catch (err) {} }
          else { try { closeNowPlaying(); } catch (err) {} }
        } else if (state.npTab === 'lyrics') {
          try { state.npTab = 'queue'; renderNpPanel(); } catch (err) {}
        }
        return;
      }
      if (!moved && dt < 300) {
        var r = art.getBoundingClientRect();
        var third = (e.clientX - r.left) < r.width / 3 ? 'left' : ((e.clientX - r.left) > (r.width * 2) / 3 ? 'right' : 'center');
        var now = Date.now();
        if (now - lastTapAt < 450 && lastTapThird === third) {
          lastTapAt = 0; lastTapThird = null;
          if (third === 'center') lwDoubleTapLike();
          else lwDoubleTapSeek(third === 'left' ? -1 : 1);
        } else { lastTapAt = now; lastTapThird = third; }
      }
    }
    art.addEventListener('pointerup', end);
    art.addEventListener('pointercancel', function () {
      st = 0; art.classList.remove('lw-dragging'); art.style.transform = '';
    });
  }

  /* ---------------- panel delegate: tap-to-seek + click suppression ------- */
  function lwBindPanel() {
    var panel = lwEl('npPanel'); if (!panel || panel.dataset.lwBound) return;
    panel.dataset.lwBound = '1';
    panel.addEventListener('click', function (e) {
      if (Date.now() < lwSuppressClickUntil) { e.stopPropagation(); e.preventDefault(); return; }
      if (!lwMobile() || !state.npOpen || state.npTab !== 'lyrics') return;
      var line = e.target.closest ? e.target.closest('.lyric-line[data-t]') : null;
      if (!line) return;
      try {
        var t = parseFloat(line.dataset.t);
        if (!isFinite(t)) return;
        var off = 0;
        try { off = (parseFloat(store.get('lw_lyrics_offset', 0)) || 0) / 1000; } catch (err) {}
        audio.currentTime = Math.max(0, t - off);
        lwLastAnchorIdx = -1; /* force the follow-scroll to re-anchor */
      } catch (err) {}
    }, true);
  }

  /* ---------------- render hook: tab classes + per-tab enhance ---------- */
  function lwAfterRenderPanel() {
    var np = lwEl('nowPlaying'); if (!np) return;
    if (!lwMobile() || !state.npOpen) {
      np.classList.remove('lw-lyrics-tab', 'lw-hide-head', 'lw-q-locked');
      return;
    }
    var isLyrics = state.npTab === 'lyrics';
    np.classList.toggle('lw-lyrics-tab', isLyrics);
    /* Hide the head on the lyrics AND queue tabs: on lyrics the title
       lives under the cover, on queue the pinned current row shows the
       track — the freed ~90px goes to the scrollable list. Comments /
       Similar keep the head for context. */
    np.classList.toggle('lw-hide-head', isLyrics || state.npTab === 'queue');
    np.classList.toggle('lw-q-locked', lwQueueLocked);
    var lb = lwEl(LW_IDS.lyricsBtn);
    if (lb) lb.classList.toggle('on', isLyrics);
    if (isLyrics) {
      lwLastAnchorIdx = -1;
      lwEnhanceLyrics();
    } else if (state.npTab === 'queue') {
      lwEnhanceQueue();
    }
    lwSyncPlayPill();
  }

  /* ---------------- wraps ---------------- */
  lwWrap('renderNpPanel', lwAfterRenderPanel);
  lwWrap('syncLyrics', lwAnchorLyrics);
  lwWrap('updatePlayButtons', lwSyncPlayPill);
  lwWrap('syncNpMeta', function () { lwSyncPlayPill(); lwSyncBadge(); });
  lwWrap('updateTimeUI', lwSyncRemaining);
  lwWrap('openNowPlaying', function () { lwLayout(); lwLastAnchorIdx = -1; });
  lwWrap('closeNowPlaying', function () { lwDismissSnack(); });
  /* app.js centers the active line with scrollIntoView; on mobile NP the
     18% anchor owns scrolling, so the app.js jump is disabled there. */
  try {
    if (typeof npLyricsMayAutoScroll === 'function') {
      var _npMay = npLyricsMayAutoScroll;
      window.npLyricsMayAutoScroll = function (idx) {
        if (lwMobile() && state.npOpen) return false;
        return _npMay(idx);
      };
    }
  } catch (e) {}

  /* ---------------- init ---------------- */
  function lwInit() {
    lwLayout();
    lwBindCover();
    lwBindPanel();
    lwApplyLyricScale();
    var q = lwEl('npQuality');
    if (q && !q.dataset.lwBound) {
      q.dataset.lwBound = '1';
      q.addEventListener('click', lwOpenSignalPath);
    }
    /* NP Audio utility segment: on mobile the moved #npEqBtn opens the
       Audio & Playback sheet (LWAudio) instead of the EQ panel. app.js
       bound openEq to this button at init; remove that listener and
       replace it with a guarded handler. If LWAudio is missing we keep
       the old EQ behavior — never throw. Desktop always keeps openEq. */
    var eqBtn = lwEl('npEqBtn');
    if (eqBtn && !eqBtn.dataset.lwAudioBound) {
      eqBtn.dataset.lwAudioBound = '1';
      try { if (typeof window.openEq === 'function') eqBtn.removeEventListener('click', window.openEq); } catch (e) {}
      eqBtn.addEventListener('click', function (ev) {
        try {
          if (lwMobile() && window.LWAudio && typeof window.LWAudio.openAudioSheet === 'function') {
            ev.preventDefault();
            if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
            window.LWAudio.openAudioSheet();
            return;
          }
        } catch (e) {}
        try { if (typeof window.openEq === 'function') window.openEq(); } catch (e2) {}
      });
    }
    audio.addEventListener('waiting', function () {
      var p = lwEl('npPlay'); if (p) p.classList.add('lw-buffering');
    });
    ['playing', 'canplay', 'pause'].forEach(function (ev) {
      audio.addEventListener(ev, function () {
        var p = lwEl('npPlay'); if (p) p.classList.remove('lw-buffering');
      });
    });
    window.addEventListener('resize', function () {
      if (lwResizeTimer) clearTimeout(lwResizeTimer);
      lwResizeTimer = setTimeout(lwLayout, 150);
    });
    if (window.matchMedia) {
      try { window.matchMedia(MOBILE_MQ).addEventListener('change', lwLayout); } catch (e) {}
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lwInit);
  else lwInit();
})();
