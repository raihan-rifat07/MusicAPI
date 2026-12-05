/* LastWave-style library features for MusicAPI mobile (v3.3.0).
   Fresh code — no code copied from LastWave-Native (GPL-3.0).
   Additive only: wraps app.js globals, never edits them.
   All data is real: local play events recorded on this device, real
   history/favorites from localStorage, real JioSaavn tracks.
   - Listening stats: per-play events (plays, listened seconds, skips)
     recorded from the <audio> element. One-time migration seeds one
     event per existing history entry (1 play each, listened time
     unknown -> 0s — never invented). Listening time is therefore
     counted only from this update; the UI says so.
   - Quick Picks: taste score over real history + favorites + stats
     (plays, recency, skip penalty). Hidden when there is no history.
   - Playlist drag reorder: long-press (350ms) a row, drag vertically,
     drop to reorder. Only for the user's own playlists, only in the
     default sort with no search filter (sorted/filtered views have no
     meaningful order to drag). Order persists to wf_playlists. */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  // NOTE: `state` is a top-level const in app.js — it lives in the
  // global lexical scope, NOT on window, so test the bare name.
  if (typeof state === 'undefined' || typeof renderHome !== 'function') return;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function isMobile() { return window.matchMedia('(max-width: 900px)').matches; }

  /* ================= listening stats ================= */
  var STATS_KEY = 'listen_stats';
  var STATS_CAP = 800;      // events kept; oldest dropped first
  var MIN_SESSION_SEC = 2;  // ignore sub-2s blips (accidental taps)
  var SKIP_SEC = 30;        // abandoned before 30s and <50% played = skip
  var stats = loadStats();
  var session = null;       // {id,name,artist,image,duration,startedAt,listenedMs,completed}

  function loadStats() {
    var s = null;
    try { s = store.get(STATS_KEY, null); } catch (e) { s = null; }
    if (!s || !Array.isArray(s.events)) {
      s = { v: 1, seeded: false, events: [] };
      try {
        (state.historyList || []).forEach(function (h) {
          var t = normTrack(h.track);
          if (!t.id) return;
          s.events.push({
            id: t.id, name: t.name, artist: t.artist, image: imgUrl(t),
            duration: t.duration || 0, at: h.at || Date.now(),
            sec: 0, skip: false, seeded: true,
          });
        });
        s.seeded = true;
      } catch (e) { /* history unreadable — start empty, still real */ }
      saveStats(s);
    }
    return s;
  }
  function saveStats(s) { try { store.set(STATS_KEY, s); } catch (e) { /* storage full/blocked */ } }

  function sessionTrack() {
    var t = state.playing;
    if (!t) return null;
    return { id: String(t.id), name: t.name, artist: t.artist, image: imgUrl(t), duration: t.duration || 0 };
  }
  function startSession() {
    var t = sessionTrack();
    if (!t) return;
    if (session && session.id === t.id && !session.completed) {
      session.startedAt = Date.now(); // resume after pause — paused time is not listened time
      return;
    }
    finalizeSession(false); // track changed while a session was open
    session = { id: t.id, name: t.name, artist: t.artist, image: t.image, duration: t.duration, startedAt: Date.now(), listenedMs: 0, completed: false };
  }
  function accumulate() {
    if (!session || session.completed) return;
    session.listenedMs += Date.now() - session.startedAt;
    session.startedAt = Date.now();
  }
  function finalizeSession(completed) {
    if (!session) return;
    accumulate();
    var sec = Math.round(session.listenedMs / 1000);
    if (sec >= MIN_SESSION_SEC || completed) {
      var skip = !completed && sec < SKIP_SEC && sec < (session.duration || 0) * 0.5;
      stats.events.push({
        id: session.id, name: session.name, artist: session.artist, image: session.image,
        duration: session.duration, at: Date.now(), sec: sec, skip: skip,
      });
      if (stats.events.length > STATS_CAP) stats.events.splice(0, stats.events.length - STATS_CAP);
      saveStats(stats);
    }
    session = null;
  }
  try {
    audio.addEventListener('play', function () { try { startSession(); } catch (e) {} });
    audio.addEventListener('pause', function () { try { accumulate(); } catch (e) {} });
    audio.addEventListener('ended', function () { try { finalizeSession(true); } catch (e) {} });
    window.addEventListener('pagehide', function () { try { finalizeSession(false); } catch (e) {} });
  } catch (e) { /* audio element not ready — stats stay empty, UI hides */ }

  function fmtListened(sec) {
    if (sec < 60) return sec + 's';
    var m = Math.floor(sec / 60), h = Math.floor(m / 60);
    if (h) return h + 'h ' + (m % 60) + 'm';
    return m + 'm';
  }
  function aggStats(rangeDays) {
    var from = rangeDays ? Date.now() - rangeDays * 864e5 : 0;
    var evs = stats.events.filter(function (e) { return e.at >= from; });
    var byTrack = new Map(), byArtist = new Map(), secs = 0;
    evs.forEach(function (e) {
      secs += e.sec || 0;
      var bt = byTrack.get(e.id) || { id: e.id, name: e.name, artist: e.artist, image: e.image, plays: 0, sec: 0 };
      bt.plays++; bt.sec += e.sec || 0; byTrack.set(e.id, bt);
      var nm = String(e.artist || 'Unknown Artist').split(',')[0].trim() || 'Unknown Artist';
      var ba = byArtist.get(nm) || { name: nm, plays: 0, sec: 0 };
      ba.plays++; ba.sec += e.sec || 0; byArtist.set(nm, ba);
    });
    var topTracks = Array.from(byTrack.values()).sort(function (a, b) { return b.plays - a.plays || b.sec - a.sec; }).slice(0, 5);
    var topArtists = Array.from(byArtist.values()).sort(function (a, b) { return b.plays - a.plays || b.sec - a.sec; }).slice(0, 5);
    return { plays: evs.length, secs: secs, topTracks: topTracks, topArtists: topArtists };
  }

  var statsRange = 0; // 0 = all time, 7 / 30 = days
  function statsSectionHTML() {
    var a = aggStats(statsRange);
    if (!a.plays) return '';
    indexTracks(a.topTracks.map(function (t) { return { id: t.id, name: t.name, artist: t.artist, image: t.image, duration: 0 }; }));
    var rangeBtn = function (days, label) {
      return '<button class="lw-stat-chip' + (statsRange === days ? ' active' : '') + '" data-range="' + days + '" type="button">' + label + '</button>';
    };
    var trackRows = a.topTracks.map(function (t, i) {
      return '<div class="lw-top-row" role="button" tabindex="0" data-play="' + esc(t.id) + '">'
        + '<span class="lw-top-num">' + (i + 1) + '</span>'
        + '<img src="' + esc(t.image || PH) + '" alt="" loading="lazy" onerror="this.onerror=null;this.src=\'' + PH + '\'">'
        + '<span class="lw-top-meta"><span class="lw-top-name">' + esc(t.name) + '</span>'
        + '<span class="lw-top-sub">' + esc(t.artist) + '</span></span>'
        + '<span class="lw-top-plays">' + t.plays + ' play' + (t.plays === 1 ? '' : 's') + '</span></div>';
    }).join('');
    var artistRows = a.topArtists.map(function (t) {
      return '<div class="lw-top-row"><span class="lw-top-num">♪</span>'
        + '<span class="lw-top-meta"><span class="lw-top-name">' + esc(t.name) + '</span>'
        + '<span class="lw-top-sub">' + t.plays + ' play' + (t.plays === 1 ? '' : 's') + ' · ' + fmtListened(t.sec) + '</span></span></div>';
    }).join('');
    return '<div class="lw-stats-head"><h2 class="lw-stats-title">Your stats</h2>'
      + '<div class="lw-stat-chips">' + rangeBtn(0, 'All time') + rangeBtn(7, '7 days') + rangeBtn(30, '30 days') + '</div></div>'
      + '<div class="lw-stat-grid">'
      + '<div class="lw-stat-card"><div class="lw-stat-num">' + a.plays + '</div><div class="lw-stat-label">Plays</div></div>'
      + '<div class="lw-stat-card"><div class="lw-stat-num">' + fmtListened(a.secs) + '</div><div class="lw-stat-label">Time listened</div></div>'
      + '</div>'
      + (trackRows ? '<h3 class="lw-stats-sub">Top tracks</h3>' + trackRows : '')
      + (artistRows ? '<h3 class="lw-stats-sub">Top artists</h3>' + artistRows : '')
      + '<div class="lw-stat-note">Plays include your earlier history. Listening time is counted from this update.</div>';
  }
  function renderStatsInto(sec) {
    var html = statsSectionHTML();
    if (!html) { sec.remove(); return; }
    sec.innerHTML = html;
  }
  function injectStats() {
    var view = $('#view');
    if (!view) return;
    var old = view.querySelector('.lw-stats');
    if (old) old.remove();
    if (!isMobile()) return;
    var head = view.querySelector('.lib-head');
    if (!head) return;
    var sec = document.createElement('section');
    sec.className = 'lw-stats';
    head.insertAdjacentElement('afterend', sec);
    renderStatsInto(sec);
  }

  /* ================= Quick Picks (taste score) ================= */
  function tasteScore(meta) {
    var days = Math.max(0, (Date.now() - (meta.lastAt || 0)) / 864e5);
    var s = Math.min(meta.plays, 5) * 2;          // real play count, capped
    s += 10 * Math.exp(-days / 21);               // recency, ~15-day half-life
    if (meta.fav) s += 8;                         // favorited
    s -= Math.min(meta.skips, 2) * 3;             // skip penalty
    return s;
  }
  function quickPicks() {
    var map = new Map();
    var add = function (t, play) {
      var nt;
      try { nt = normTrack(t); } catch (e) { return; }
      if (!nt.id) return;
      var m = map.get(nt.id) || { track: nt, plays: 0, skips: 0, lastAt: 0, fav: false };
      m.plays += play.plays || 0;
      m.skips += play.skips || 0;
      m.lastAt = Math.max(m.lastAt, play.at || 0);
      if (play.fav) m.fav = true;
      map.set(nt.id, m);
    };
    stats.events.forEach(function (e) { add(e, { plays: 1, skips: e.skip ? 1 : 0, at: e.at }); });
    (state.historyList || []).forEach(function (h) { add(h.track, { plays: 0, skips: 0, at: h.at }); });
    (state.favTracks || []).forEach(function (t) { add(t, { plays: 0, skips: 0, at: 0, fav: true }); });
    return Array.from(map.values())
      .map(function (m) { m.score = tasteScore(m); return m; })
      .filter(function (m) { return m.score >= 1; })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, 12)
      .map(function (m) { return m.track; });
  }
  function injectQuickPicks() {
    var view = $('#view');
    if (!view) return;
    var old = view.querySelector('.lw-quick-picks');
    if (old) old.remove();
    if (!isMobile()) return;
    var picks = quickPicks();
    if (!picks.length) return; // no history/favorites -> section stays hidden
    indexTracks(picks);
    var anchor = view.querySelector('.home-hero') || view.querySelector('.home-head');
    if (!anchor) return;
    var sec = document.createElement('section');
    sec.className = 'shelf lw-quick-picks';
    sec.innerHTML = '<div class="shelf-head"><h2 class="shelf-title">Quick Picks</h2>'
      + '<span class="shelf-sub">From your listening</span></div>'
      + '<div class="shelf-row">' + picks.map(function (t) { return cardHTML(t, 'song'); }).join('') + '</div>';
    anchor.insertAdjacentElement('afterend', sec);
  }

  /* ================= playlist drag reorder ================= */
  function currentUserPlaylist() {
    if (!state.route || state.route.type !== 'playlist') return null;
    var id = state.route.id;
    if (!String(id).startsWith('user:')) return null;
    return state.playlists.find(function (p) { return p.id === id; }) || null;
  }
  function dragEnabled() {
    return isMobile() && !!currentUserPlaylist()
      && state.plView.sort === 'default' && !(state.plView.q || '').trim();
  }
  var drag = null;            // active/long-press-pending drag state
  var suppressClickUntil = 0; // set after a drag so the row does not also play

  function point(e) {
    if (e.touches && e.touches.length) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    if (e.changedTouches && e.changedTouches.length) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
    return { x: e.clientX, y: e.clientY };
  }
  function cancelDrag() {
    if (!drag) return;
    if (drag.timer) clearTimeout(drag.timer);
    if (drag.active) cleanupDragVisual();
    drag = null;
  }
  function cleanupDragVisual() {
    $$('.pl-row.lw-dragging').forEach(function (r) { r.classList.remove('lw-dragging'); r.style.transform = ''; });
    $$('.pl-row.lw-drop-before, .pl-row.lw-drop-after').forEach(function (r) { r.classList.remove('lw-drop-before', 'lw-drop-after'); });
    document.body.classList.remove('lw-dragging');
  }
  function pressStart(e, row) {
    if (drag) return;
    if (e.type === 'mousedown' && e.button !== 0) return;
    var p = point(e);
    drag = {
      row: row, id: row.dataset.id, x0: p.x, y0: p.y, dy: 0,
      fromIdx: parseInt(row.dataset.num, 10) || 0, toIdx: null, active: false, rowH: 0,
      timer: setTimeout(function () { startDrag(); }, 350),
    };
  }
  function startDrag() {
    if (!drag || drag.active) return;
    drag.active = true;
    drag.rowH = drag.row.getBoundingClientRect().height || 56;
    drag.row.classList.add('lw-dragging');
    document.body.classList.add('lw-dragging');
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch (err) {} }
  }
  function pressMove(e) {
    if (!drag) return;
    var p = point(e);
    if (!drag.active) {
      if (Math.hypot(p.x - drag.x0, p.y - drag.y0) > 12) cancelDrag(); // it was a scroll/tap
      return;
    }
    if (e.cancelable) e.preventDefault(); // touchmove is non-passive: stops page scroll mid-drag
    drag.dy = p.y - drag.y0;
    drag.row.style.transform = 'translateY(' + drag.dy + 'px) scale(1.02)';
    updateDropTarget();
  }
  function updateDropTarget() {
    var host = $('#plRows');
    if (!host) return;
    var rows = $$('.pl-row', host).filter(function (r) { return r !== drag.row; });
    $$('.pl-row.lw-drop-before, .pl-row.lw-drop-after', host).forEach(function (r) { r.classList.remove('lw-drop-before', 'lw-drop-after'); });
    // getBoundingClientRect already includes the drag translate, so do
    // NOT add drag.dy again here (that would double-count the offset).
    var center = drag.row.getBoundingClientRect().top + drag.rowH / 2;
    var to = rows.length;
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i].getBoundingClientRect();
      if (center < r.top + r.height / 2) { to = i; break; }
    }
    drag.toIdx = to;
    if (rows.length) {
      if (to < rows.length) rows[to].classList.add('lw-drop-before');
      else rows[rows.length - 1].classList.add('lw-drop-after');
    }
  }
  function pressEnd() {
    if (!drag) return;
    if (drag.timer) clearTimeout(drag.timer);
    if (!drag.active) { drag = null; return; } // plain tap — let the row's click play
    var from = drag.fromIdx, to = drag.toIdx;
    var draggedRow = drag.row;
    cleanupDragVisual();
    drag = null;
    suppressClickUntil = Date.now() + 400;
    if (to == null || to === from) return;
    commitReorder(from, to);
    void draggedRow;
  }
  function commitReorder(from, to) {
    var p = currentUserPlaylist();
    if (!p) return;
    var ids = plSongs.map(function (t) { return t.id; });
    if (from < 0 || from >= ids.length || to < 0 || to > ids.length - 1) return;
    var moved = ids.splice(from, 1)[0];
    ids.splice(to, 0, moved);
    var byId = new Map();
    p.songs.forEach(function (s) { try { byId.set(String(normTrack(s).id), s); } catch (e) {} });
    var reordered = ids.map(function (id) { return byId.get(String(id)); }).filter(Boolean);
    if (reordered.length !== p.songs.length) return; // safety: never lose a song
    p.songs = reordered;
    savePlaylists();
    plSongs = ids.map(function (id) { return plSongs.find(function (t) { return t.id === id; }); }).filter(Boolean);
    renderPlRows();
    toast('Playlist order saved', 'success');
  }
  function attachPlDrag() {
    var host = $('#plRows');
    if (!host) return;
    var hint = host.parentElement ? host.parentElement.querySelector('.lw-drag-hint') : null;
    if (hint) hint.remove();
    if (!dragEnabled()) return;
    var rows = $$('.pl-row', host);
    if (rows.length < 2) return;
    var toolbar = host.parentElement ? host.parentElement.querySelector('.pl-toolbar') : null;
    if (toolbar) {
      var h = document.createElement('div');
      h.className = 'lw-drag-hint';
      h.textContent = 'Long-press a row to reorder';
      toolbar.insertAdjacentElement('afterend', h);
    }
    if (host.dataset.lwDragBound) return;
    host.dataset.lwDragBound = '1';
    host.addEventListener('touchstart', function (e) {
      var row = e.target.closest('.pl-row');
      if (row) pressStart(e, row);
    }, { passive: true });
    host.addEventListener('touchmove', function (e) { pressMove(e); }, { passive: false });
    host.addEventListener('touchend', function () { pressEnd(); });
    host.addEventListener('touchcancel', function () { cancelDrag(); });
    host.addEventListener('mousedown', function (e) {
      var row = e.target.closest('.pl-row');
      if (row) pressStart(e, row);
    });
    window.addEventListener('mousemove', function (e) { pressMove(e); });
    window.addEventListener('mouseup', function () { pressEnd(); });
    // a drag must not also trigger the row's inline onclick (play)
    host.addEventListener('click', function (e) {
      if (Date.now() < suppressClickUntil) { e.stopPropagation(); e.preventDefault(); }
    }, true);
    host.addEventListener('contextmenu', function (e) {
      if (drag && drag.active) { e.stopPropagation(); e.preventDefault(); }
    }, true);
  }

  /* ================= additive wrappers (app.js untouched) ================= */
  function wrap(name, after) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__lwWrapped) return false;
    var fn = function () {
      var args = arguments, self = this;
      var r = orig.apply(self, args);
      var done = function () { try { after(); } catch (e) { /* never break the app */ } };
      if (r && typeof r.then === 'function') return r.then(function (v) { done(); return v; }, function (e) { done(); throw e; });
      done();
      return r;
    };
    fn.__lwWrapped = true;
    window[name] = fn;
    return true;
  }
  function wireAll() {
    wrap('renderHome', function () { injectQuickPicks(); });
    wrap('renderLibrary', function () { injectStats(); });
    wrap('renderPlRows', function () { attachPlDrag(); });
    // app.js already rendered the first view before this file loaded
    // (scripts run in document order). Re-render once so the injections
    // appear without the user having to navigate away and back.
    try {
      var rt = state.route && state.route.type;
      if (rt === 'home' || rt === 'library' || rt === 'playlist') renderView();
    } catch (e) { /* first paint already happened — injections apply on next navigate */ }
  }
  wireAll();

  // stats section: range chips + top-track rows (delegated, survives re-render)
  document.addEventListener('click', function (e) {
    var chip = e.target.closest('.lw-stat-chip');
    if (chip) {
      statsRange = parseInt(chip.dataset.range, 10) || 0;
      var sec = chip.closest('.lw-stats');
      if (sec) renderStatsInto(sec);
      return;
    }
    var row = e.target.closest('.lw-top-row[data-play]');
    if (row) playTrackById(row.dataset.play);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var row = e.target.closest && e.target.closest('.lw-top-row[data-play]');
    if (row) playTrackById(row.dataset.play);
  });

  window.LWLibrary = {
    stats: {
      get events() { return stats.events; },
      agg: aggStats,
      finalize: function () { finalizeSession(false); },
    },
    quickPicks: quickPicks,
    tasteScore: tasteScore,
    dragEnabled: dragEnabled,
    injectStats: injectStats,
    injectQuickPicks: injectQuickPicks,
  };
})();
