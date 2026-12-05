/* mobile-audio.js — LastWave-style audio features for MusicAPI mobile (v3.3.0).
 *
 * Fresh code written for MusicAPI; nothing copied from LastWave-Native
 * (GPL-3.0). Additive only: wraps window.openSettings / nextTrack /
 * playTrack, never replaces the <audio> element or the 10-band EQ chain.
 * Every feature defaults OFF. Honest ceiling: 320kbps AAC max — no Hi-Res,
 * FLAC, USB DAC or Dolby Atmos in a web player.
 *
 * Bridge (optional, added by the integrator — see wiring/audio.md):
 *   window.LWBridge = { state, graph: { actx, analyser, eqIn }, ensureAudioGraph }
 * Without it, sleep timer / tempo+ pitch / volume sheet / skip-silence still
 * work; crossfade and loudness leveling show a "needs wiring" note.
 */
(function () {
  'use strict';

  /* ---------- tiny helpers (app.js consts are not on window) ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var audioEl = function () { return document.getElementById('audio'); };
  var isMobile = function () { return window.matchMedia('(max-width: 900px)').matches; };
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var fmtClock = function (sec) {
    sec = Math.max(0, Math.ceil(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    var mm = String(m).padStart(2, '0'), ss = String(s).padStart(2, '0');
    return h > 0 ? h + ':' + mm + ':' + ss : mm + ':' + ss;
  };
  var toast = function (msg, type) { if (typeof window.toast === 'function') window.toast(msg, type || 'info'); };
  var ic = function (name, size) { return (typeof window.ic === 'function') ? window.ic(name, size || 16) : ''; };
  var bridge = function () { return window.LWBridge || null; };
  var hasBridge = function () { var b = bridge(); return !!(b && b.state); };

  /* ---------- settings (localStorage wf_lw_audio) ---------- */
  var LS_KEY = 'wf_lw_audio';
  var DEF = {
    sleepMinutes: 0, sleepEndAt: 0,   // 0 = off
    crossfadeSecs: 0,                 // 0 = off, 1..12
    skipSilence: false,
    tempo: 1, tempoMode: 'linked',    // tempo 0.5..1.5; linked = pitch follows tempo
    normalize: false,
  };
  function loadSettings() {
    try {
      var v = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
      return Object.assign({}, DEF, v || {});
    } catch (e) { return Object.assign({}, DEF); }
  }
  function saveSettings() { try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) {} }
  var S = loadSettings();

  /* ================= sleep timer =================
   * Presets Off/15/30/45/60 min + custom minutes. At zero the player pauses.
   * endAt is persisted so a reload keeps the timer. While active a draggable
   * countdown pill floats above the mini player (mobile only): tap cycles
   * presets, drag-down (or the x) cancels. */
  var SLEEP_PRESETS = [15, 30, 45, 60];
  var sleepTimerId = 0, sleepTickId = 0;
  var sleepPill = null, sleepPillDrag = null;

  function sleepRemainingSec() { return S.sleepEndAt ? (S.sleepEndAt - Date.now()) / 1000 : 0; }
  function sleepSet(minutes, endAt) {
    sleepClear(false);
    minutes = Math.max(0, Math.min(480, Number(minutes) || 0));
    if (minutes <= 0) { S.sleepMinutes = 0; S.sleepEndAt = 0; saveSettings(); sleepHidePill(); sleepRefreshRow(); return; }
    S.sleepMinutes = minutes;
    S.sleepEndAt = endAt || (Date.now() + minutes * 60000);
    saveSettings();
    sleepShowPill();
    sleepTick();
    sleepTickId = sleepTickId || setInterval(sleepTick, 1000);
    sleepRefreshRow();
    toast('Sleep timer set — ' + minutes + ' min');
  }
  function sleepClear(silent) {
    S.sleepMinutes = 0; S.sleepEndAt = 0; saveSettings();
    sleepHidePill();
    if (!silent) sleepRefreshRow();
  }
  function sleepTick() {
    var rem = sleepRemainingSec();
    if (rem <= 0) {
      if (S.sleepEndAt) {
        sleepClear(true);
        var a = audioEl();
        if (a && !a.paused) a.pause();
        toast('Sleep timer — playback stopped', 'info');
        sleepRefreshRow();
      }
      return;
    }
    sleepUpdatePill(rem);
  }
  function sleepCycle() {
    // tap the pill: cycle 15 -> 30 -> 45 -> 60 -> Off (custom values go to 15)
    var cur = S.sleepMinutes;
    var idx = SLEEP_PRESETS.indexOf(cur);
    var next = idx === -1 ? 15 : (idx + 1 < SLEEP_PRESETS.length ? SLEEP_PRESETS[idx + 1] : 0);
    sleepSet(next);
  }
  function sleepRingHTML() {
    // 28px ring, r=12, circumference ~75.4
    return '<svg class="lw-sleep-ring" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">'
      + '<circle cx="14" cy="14" r="12" fill="none" stroke="currentColor" stroke-opacity="0.2" stroke-width="2.5"/>'
      + '<circle id="lwSleepRingFg" cx="14" cy="14" r="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="75.4" stroke-dashoffset="0" transform="rotate(-90 14 14)"/>'
      + '</svg>';
  }
  function sleepShowPill() {
    if (!isMobile()) return;
    if (!sleepPill) {
      sleepPill = document.createElement('div');
      sleepPill.id = 'lwSleepPill';
      sleepPill.className = 'lw-sleep-pill';
      sleepPill.setAttribute('role', 'timer');
      sleepPill.setAttribute('aria-label', 'Sleep timer — tap to change, drag down to cancel');
      sleepPill.innerHTML = sleepRingHTML()
        + '<span class="lw-sleep-ic">' + ic('clock', 15) + '</span>'
        + '<span class="lw-sleep-time" id="lwSleepTime">--:--</span>'
        + '<button class="lw-sleep-x" id="lwSleepX" aria-label="Cancel sleep timer">' + ic('x', 13) + '</button>';
      document.body.appendChild(sleepPill);
      var x = $('#lwSleepX', sleepPill);
      if (x) x.addEventListener('click', function (e) { e.stopPropagation(); sleepSet(0); toast('Sleep timer off', 'info'); });
      sleepPill.addEventListener('pointerdown', function (e) {
        sleepPillDrag = { x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, moved: false };
        sleepPill.setPointerCapture(e.pointerId);
      });
      sleepPill.addEventListener('pointermove', function (e) {
        if (!sleepPillDrag) return;
        sleepPillDrag.dx = e.clientX - sleepPillDrag.x0;
        sleepPillDrag.dy = e.clientY - sleepPillDrag.y0;
        if (Math.abs(sleepPillDrag.dx) + Math.abs(sleepPillDrag.dy) > 6) sleepPillDrag.moved = true;
        sleepPill.style.transform = 'translate(' + sleepPillDrag.dx + 'px,' + sleepPillDrag.dy + 'px)';
      });
      sleepPill.addEventListener('pointerup', function () {
        if (!sleepPillDrag) return;
        var d = sleepPillDrag; sleepPillDrag = null;
        sleepPill.style.transform = '';
        if (d.dy > 70) { sleepSet(0); toast('Sleep timer off', 'info'); return; }
        if (!d.moved) sleepCycle();
      });
    }
    sleepPill.style.display = '';
    sleepUpdatePill(sleepRemainingSec());
  }
  function sleepHidePill() { if (sleepPill) sleepPill.style.display = 'none'; }
  function sleepUpdatePill(remSec) {
    if (!sleepPill || sleepPill.style.display === 'none') return;
    var t = $('#lwSleepTime', sleepPill);
    if (t) t.textContent = fmtClock(remSec);
    var fg = $('#lwSleepRingFg', sleepPill);
    if (fg && S.sleepMinutes > 0) {
      var frac = clamp(remSec / (S.sleepMinutes * 60), 0, 1);
      fg.style.strokeDashoffset = String((75.4 * (1 - frac)).toFixed(1));
    }
  }
  function sleepRefreshRow() {
    var st = $('#lwSleepState');
    if (st) st.textContent = S.sleepMinutes > 0 ? ('On — ' + fmtClock(sleepRemainingSec()) + ' left') : 'Off';
    $$('#lwSleepSeg button').forEach(function (b) {
      b.classList.toggle('active', Number(b.dataset.min) === S.sleepMinutes);
    });
  }

  /* ================= crossfade =================
   * Dual-deck: when the current track has <= C seconds left, the next track
   * starts early on a second <audio> element (deck B, through the same EQ
   * graph when the bridge exposes it, otherwise direct output) while the
   * main element fades out. When the main element ends, app.js's own
   * 'ended' -> nextTrack(true) -> playTrack(next) runs; we then seek the
   * main element to deck B's position and fade B out, so playback continues
   * on the main element with queue/history/lyrics all in sync.
   * Needs the bridge (LWBridge.state) to know the next track. Default off. */
  var XF = {
    active: false, starting: false, expectHandoff: false, handedOff: false,
    seeking: false, deckB: null, deckBSrc: null, nextTrack: null,
    userVol: 0.8, rampSecs: 0, startAt: 0, raf: 0, badgeTimer: 0, safetyTimer: 0,
  };

  function xfResolveNext() {
    var b = bridge();
    if (!b || !b.state) return null;
    var st = b.state, q = st.queue || {};
    if (st.repeat === 'one') return null; // repeat-one restarts the same track
    if (q.user && q.user.length) return q.user[0];
    if (q.index >= 0 && q.context && q.index < q.context.length - 1) return q.context[q.index + 1];
    if (q.auto && q.auto.length) return q.auto[0];
    if (st.repeat === 'all' && q.context && q.context.length) return q.context[0];
    return null; // autoplay path is async — no deterministic next, skip crossfade
  }
  function xfMaybeStart() {
    if (!S.crossfadeSecs || XF.active || XF.starting) return;
    var a = audioEl();
    if (!a || a.paused || a.muted || !a.duration || a.duration < S.crossfadeSecs + 5) return;
    var remain = a.duration - a.currentTime;
    if (remain > S.crossfadeSecs || remain <= 0.2) return;
    var next = xfResolveNext();
    if (!next) return;
    xfStart(next, S.crossfadeSecs);
  }
  async function xfStart(next, secs) {
    var a = audioEl();
    if (!a) return;
    XF.starting = true; XF.active = true; XF.expectHandoff = false; XF.handedOff = false;
    XF.userVol = a.muted ? 0 : a.volume;
    XF.rampSecs = Math.min(secs, Math.max(0.5, a.duration - a.currentTime));
    XF.startAt = performance.now();
    var track = next;
    try {
      if (!track.play_url && !track.local && typeof window.api === 'function') {
        var full = await window.api('/api/songs/' + encodeURIComponent(track.id));
        track = (typeof window.normTrack === 'function') ? window.normTrack(full) : full;
      }
    } catch (e) { /* keep the partial track; pickUrl falls back to play_url */ }
    var url = '';
    try { url = (typeof window.pickUrl === 'function') ? window.pickUrl(track) : (track.play_url || ''); } catch (e) {}
    XF.starting = false;
    if (!url || !XF.active) { xfCancel('no-url'); return; }
    XF.nextTrack = track;
    var B = new Audio();
    B.preload = 'auto'; B.crossOrigin = 'anonymous'; B.volume = 0;
    B.playbackRate = S.tempo; B.preservesPitch = (S.tempoMode === 'free');
    B.src = url;
    XF.deckB = B;
    // Route deck B through the EQ graph when the bridge exposes it; else it
    // plays direct (un-EQ'd for the blend only). Never touch the main graph.
    try {
      var b2 = bridge();
      if (b2 && typeof b2.ensureAudioGraph === 'function') b2.ensureAudioGraph();
      var g = b2 && b2.graph;
      if (g && g.actx && g.eqIn) {
        if (g.actx.state === 'suspended') g.actx.resume().catch(function () {});
        var src = g.actx.createMediaElementSource(B);
        src.connect(g.eqIn);
        XF.deckBSrc = src;
      }
    } catch (e) { /* direct-output fallback */ }
    B.addEventListener('error', function () { if (XF.active) xfCancel('deck-error'); });
    B.play().catch(function () { if (XF.active) xfCancel('deck-play-failed'); });
    xfSetBadge(true);
    XF.raf = requestAnimationFrame(xfRamp);
    // Safety net: if the handoff never completes, restore the main volume.
    XF.safetyTimer = setTimeout(function () { if (XF.active && !XF.handedOff) xfCancel('safety-timeout'); }, (XF.rampSecs + 8) * 1000);
  }
  function xfRamp(now) {
    if (!XF.active) return;
    var a = audioEl(), B = XF.deckB;
    var p = clamp((now - XF.startAt) / (XF.rampSecs * 1000), 0, 1);
    if (a) { try { a.volume = XF.userVol * (1 - p); } catch (e) {} }
    if (B) { try { B.volume = XF.userVol * p; } catch (e) {} }
    if (p < 1) { XF.raf = requestAnimationFrame(xfRamp); return; }
    // Ramp done; deck B is at full volume and covers the handoff gap.
  }
  function xfSetBadge(on) {
    var q = $('#npQuality');
    if (on) {
      if (q) { q.style.display = ''; q.textContent = 'CROSSFADING'; q.classList.add('lw-crossfading'); }
      // syncNpMeta() rewrites the badge on track change; re-apply while fading.
      XF.badgeTimer = XF.badgeTimer || setInterval(function () {
        if (!XF.active) return;
        var el = $('#npQuality');
        if (el && el.textContent !== 'CROSSFADING') { el.textContent = 'CROSSFADING'; el.classList.add('lw-crossfading'); }
      }, 500);
    } else {
      if (XF.badgeTimer) { clearInterval(XF.badgeTimer); XF.badgeTimer = 0; }
      if (q) {
        q.classList.remove('lw-crossfading');
        if (typeof window.qualityLabel === 'function') { q.textContent = window.qualityLabel(); }
      }
    }
  }
  function xfArmHandoff() {
    // Called from the wrapped playTrack during the expected handoff.
    var a = audioEl(), B = XF.deckB;
    if (!a || !B) { xfCancel('handoff-no-deck'); return; }
    var done = false;
    var finish = function () {
      if (done) return; done = true;
      XF.handedOff = true;
      try { a.volume = XF.userVol; } catch (e) {}
      xfFadeDeckOut();
    };
    var onMeta = function () {
      var pos = 0;
      try { pos = B.currentTime || 0; } catch (e) {}
      var dur = a.duration || 0;
      if (pos > 0.3 && dur > 0) {
        XF.seeking = true;
        try { a.currentTime = Math.min(pos, dur - 0.5); } catch (e) {}
        var onSeeked = function () { XF.seeking = false; finish(); };
        a.addEventListener('seeked', onSeeked, { once: true });
        setTimeout(function () { if (!done) { XF.seeking = false; finish(); } }, 2500);
      } else {
        finish();
      }
    };
    a.addEventListener('loadedmetadata', onMeta, { once: true });
    // If metadata never arrives (stream error), the safety timeout in
    // xfStart still restores the volume and fades deck B out.
    setTimeout(function () { if (!done && XF.active) finish(); }, 6000);
  }
  function xfFadeDeckOut() {
    var B = XF.deckB;
    if (!B) { xfTeardown(); return; }
    var v0 = B.volume, t0 = performance.now();
    var step = function (now) {
      var p = clamp((now - t0) / 200, 0, 1);
      try { B.volume = v0 * (1 - p); } catch (e) {}
      if (p < 1) { requestAnimationFrame(step); return; }
      try { B.pause(); } catch (e) {}
      try { if (XF.deckBSrc) XF.deckBSrc.disconnect(); } catch (e) {}
      try { B.removeAttribute('src'); B.load(); } catch (e) {}
      xfTeardown();
    };
    requestAnimationFrame(step);
  }
  function xfTeardown() {
    if (XF.raf) cancelAnimationFrame(XF.raf);
    if (XF.safetyTimer) { clearTimeout(XF.safetyTimer); XF.safetyTimer = 0; }
    XF.raf = 0; XF.active = false; XF.starting = false; XF.expectHandoff = false;
    XF.deckB = null; XF.deckBSrc = null; XF.nextTrack = null;
    xfSetBadge(false);
  }
  function xfCancel(reason) {
    if (!XF.active && !XF.starting) return;
    var a = audioEl(), B = XF.deckB;
    if (XF.raf) cancelAnimationFrame(XF.raf);
    if (XF.safetyTimer) { clearTimeout(XF.safetyTimer); XF.safetyTimer = 0; }
    // Restore the main element's volume — it may have been faded down.
    if (a && !XF.handedOff) { try { a.volume = XF.userVol; } catch (e) {} }
    if (B) {
      try { B.pause(); } catch (e) {}
      try { if (XF.deckBSrc) XF.deckBSrc.disconnect(); } catch (e) {}
      try { B.removeAttribute('src'); B.load(); } catch (e) {}
    }
    XF.raf = 0; XF.active = false; XF.starting = false; XF.expectHandoff = false;
    XF.deckB = null; XF.deckBSrc = null; XF.nextTrack = null;
    xfSetBadge(false);
    if (reason && reason !== 'safety-timeout') { /* silent cancel; no toast spam */ }
  }
  function xfRefreshRow() {
    var st = $('#lwXfState');
    if (st) st.textContent = S.crossfadeSecs > 0 ? ('On — ' + S.crossfadeSecs + 's') : 'Off';
    var r = $('#lwXfRange'); if (r) r.value = String(S.crossfadeSecs);
    var v = $('#lwXfVal'); if (v) v.textContent = S.crossfadeSecs > 0 ? (S.crossfadeSecs + 's') : 'Off';
    var note = $('#lwXfNote');
    if (note) note.textContent = hasBridge() ? '' : 'Needs the v3.3.0 wiring (LWBridge) to know the next track — off until wired.';
  }

  /* ================= skip silence =================
   * Reads the app's existing analyser (via the global analyserData()) and
   * seeks past near-silent frames: +2s steps in the first 10s of a track
   * (leading silence), or to the end in the last 8s (trailing silence).
   * Threshold is strict (mean frequency byte < 2 = digital silence), so
   * quiet intros are not skipped. Stands down while crossfading. */
  var SS = { silentStreak: 0, lastSeekAt: 0 };
  function ssTick() {
    if (!S.skipSilence) return;
    var a = audioEl();
    if (!a || a.paused || a.seeking || !a.duration) return;
    if (XF.active) return;
    if (Date.now() - SS.lastSeekAt < 1000) return;
    var data = null;
    try { data = (typeof window.analyserData === 'function') ? window.analyserData() : null; } catch (e) {}
    if (!data || !data.length) return;
    var sum = 0;
    for (var i = 0; i < data.length; i++) sum += data[i];
    if (sum / data.length < 2) SS.silentStreak++;
    else { SS.silentStreak = 0; return; }
    if (SS.silentStreak < 6) return; // ~1.5s of silence at 250ms ticks
    SS.silentStreak = 0;
    if (a.currentTime < 10) {
      try { a.currentTime = Math.min(a.currentTime + 2, Math.min(10, a.duration - 5)); } catch (e) {}
      SS.lastSeekAt = Date.now();
    } else if (a.duration - a.currentTime < 8) {
      try { a.currentTime = Math.max(0, a.duration - 0.25); } catch (e) {}
      SS.lastSeekAt = Date.now();
    }
  }
  function ssSet(on) {
    if (on) {
      // The analyser only exists once the audio graph is built (playTrack
      // builds it on first play). Build it now so the toggle is honest.
      try { if (typeof window.ensureAudioGraph === 'function') window.ensureAudioGraph(); } catch (e) {}
      var data = null;
      try { data = (typeof window.analyserData === 'function') ? window.analyserData() : null; } catch (e) {}
      if (!data) { toast('Skip silence needs Web Audio — try again after playing a song', 'warning'); return false; }
    }
    S.skipSilence = !!on; saveSettings(); ssRefreshRow();
    return true;
  }
  function ssRefreshRow() {
    var b = $('#lwSsBtn');
    if (b) b.textContent = S.skipSilence ? 'On' : 'Off';
  }

  /* ================= tempo & pitch =================
   * playbackRate 0.5–1.5. Linked: preservesPitch=false, tempo and pitch
   * move together (classic varispeed). Free: preservesPitch=true, the
   * browser time-stretches so pitch stays at 1.00x (quality varies). */
  function applyTempo() {
    var a = audioEl();
    if (!a) return;
    try { a.playbackRate = S.tempo; } catch (e) {}
    try { a.preservesPitch = (S.tempoMode === 'free'); } catch (e) {}
    tempoRefreshRow();
  }
  function tempoSet(rate) {
    S.tempo = clamp(Math.round(Number(rate) * 100) / 100, 0.5, 1.5);
    saveSettings(); applyTempo();
    var r = $('#lwTempoRange'); if (r) r.value = String(S.tempo);
    var v = $('#lwTempoVal'); if (v) v.textContent = S.tempo.toFixed(2) + 'x';
    tempoRefreshRow();
  }
  function tempoModeSet(mode) {
    S.tempoMode = (mode === 'free') ? 'free' : 'linked';
    saveSettings(); applyTempo();
    var note = $('#lwPitchNote');
    if (note) note.textContent = S.tempoMode === 'linked'
      ? 'Linked — tempo and pitch change together.'
      : 'Free — pitch stays at 1.00x (browser time-stretch; quality varies).';
    $$('#lwTempoSeg button').forEach(function (b) { b.classList.toggle('active', b.dataset.mode === S.tempoMode); });
    tempoRefreshRow();
  }
  function tempoReset() { tempoSet(1); tempoModeSet('linked'); }
  function tempoRefreshRow() {
    var st = $('#lwTempoState');
    if (st) st.textContent = S.tempo.toFixed(2) + 'x · ' + (S.tempoMode === 'free' ? 'Free' : 'Linked');
  }

  /* ================= loudness leveling (normalization) =================
   * A DynamicsCompressor inserted between the analyser and the destination.
   * Honest label: in-browser leveling, approximate — NOT true ReplayGain /
   * LUFS metering (the browser hides the hardware path and per-track tags).
   * Needs the bridge (analyser node access). Reversible. */
  var NZ = { comp: null, on: false };
  function nzSet(on) {
    var b = bridge();
    if (on) {
      if (!b || !b.graph || !b.graph.actx || !b.graph.analyser) {
        toast('Loudness leveling needs the v3.3.0 wiring (LWBridge) — not active yet', 'warning');
        return false;
      }
      try {
        if (typeof b.ensureAudioGraph === 'function') b.ensureAudioGraph();
        var g = b.graph;
        if (!g.actx || !g.analyser) return false;
        var comp = g.actx.createDynamicsCompressor();
        comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 4;
        comp.attack.value = 0.003; comp.release.value = 0.25;
        g.analyser.disconnect();
        g.analyser.connect(comp);
        comp.connect(g.actx.destination);
        NZ.comp = comp; NZ.on = true;
      } catch (e) { return false; }
    } else {
      if (NZ.comp && b && b.graph && b.graph.analyser) {
        try {
          NZ.comp.disconnect();
          b.graph.analyser.disconnect();
          b.graph.analyser.connect(b.graph.actx.destination);
        } catch (e) {}
      }
      NZ.comp = null; NZ.on = false;
    }
    S.normalize = !!on; saveSettings(); nzRefreshRow();
    return true;
  }
  function nzRefreshRow() {
    var btn = $('#lwNzBtn');
    if (btn) { btn.textContent = S.normalize ? 'On' : 'Off'; btn.disabled = !S.normalize && !hasBridge(); }
    var note = $('#lwNzNote');
    if (note) note.textContent = hasBridge() ? '' : 'Needs the v3.3.0 wiring (LWBridge) — off until wired.';
  }

  /* ================= Audio & Playback sheet (mobile bottom sheet) =================
   * LastWave AudioControlsSheet layout: volume card, speed & pitch card,
   * crossfade + sleep quick rows, equalizer entry. Opened from the
   * Settings rows and from the NP Audio utility segment (bound in
   * mobile-player.js — the segment calls LWAudio.openAudioSheet()). */
  var sheetBuilt = false;
  function buildSheet() {
    if (sheetBuilt) return;
    sheetBuilt = true;
    var root = document.createElement('div');
    root.id = 'lwSheetRoot';
    root.className = 'lw-sheet-root';
    root.hidden = true;
    root.innerHTML =
      '<div class="lw-sheet-backdrop" onclick="LWAudio.closeAudioSheet()"></div>'
      + '<div class="lw-sheet" role="dialog" aria-label="Audio and Playback">'
      + '<div class="lw-sheet-handle"></div>'
      + '<div class="lw-sheet-head"><span class="lw-sheet-ic">' + ic('sliders', 20) + '</span>'
      + '<h3>Audio &amp; Playback</h3>'
      + '<button class="icon-btn lw-sheet-close" onclick="LWAudio.closeAudioSheet()" aria-label="Close">' + ic('x', 16) + '</button></div>'
      + '<div class="lw-sheet-sec"><div class="lw-sheet-label"><span>In-App Volume</span><span class="lw-sheet-val" id="lwVolVal">80%</span></div>'
      + '<input id="lwVolRange" type="range" min="0" max="100" step="1" value="80" aria-label="Volume"></div>'
      + '<div class="lw-sheet-sec"><div class="lw-sheet-label"><span>Speed &amp; Pitch</span><span class="lw-sheet-val" id="lwTempoVal">1.00x</span></div>'
      + '<input id="lwTempoRange" type="range" min="0.5" max="1.5" step="0.01" value="1" aria-label="Playback speed">'
      + '<div class="seg-tabs lw-seg" id="lwTempoSeg">'
      + '<button data-mode="linked" onclick="LWAudio.tempo.mode(\'linked\')">Linked</button>'
      + '<button data-mode="free" onclick="LWAudio.tempo.mode(\'free\')">Free</button></div>'
      + '<div class="lw-sheet-sub" id="lwPitchNote">Linked — tempo and pitch change together.</div>'
      + '<button class="btn-ghost" onclick="LWAudio.tempo.reset()">Reset speed</button></div>'
      + '<div class="lw-sheet-sec"><div class="lw-sheet-label"><span>Crossfade</span><span class="lw-sheet-val" id="lwSheetXfVal">Off</span></div>'
      + '<input id="lwSheetXfRange" type="range" min="0" max="12" step="1" value="0" aria-label="Crossfade seconds">'
      + '<div class="lw-sheet-sub">Fades into the next track. Needs the v3.3.0 wiring (LWBridge) to know the next track.</div></div>'
      + '<div class="lw-sheet-sec"><div class="lw-sheet-label"><span>Sleep timer</span><span class="lw-sheet-val" id="lwSheetSleepVal">Off</span></div>'
      + '<div class="seg-tabs lw-seg" id="lwSheetSleepSeg">'
      + [15, 30, 45, 60].map(function (m) { return '<button data-min="' + m + '" onclick="LWAudio.sleep.set(' + m + ')">' + m + 'm</button>'; }).join('')
      + '<button data-min="0" onclick="LWAudio.sleep.set(0)">Off</button></div></div>'
      + '<div class="lw-sheet-sec"><div class="lw-sheet-label"><span>Equalizer</span><span class="lw-sheet-val" id="lwSheetEqVal">Off</span></div>'
      + '<button class="btn-ghost" onclick="LWAudio.openEqFromSheet()">Open equalizer</button></div>'
      + '<div class="lw-sheet-note">320kbps AAC is the highest quality MusicAPI streams. No Hi-Res, FLAC, USB DAC or Dolby Atmos in a web player.</div>'
      + '</div>';
    document.body.appendChild(root);
    var vol = $('#lwVolRange', root);
    if (vol) vol.addEventListener('input', function () {
      var v = parseInt(vol.value, 10);
      if (typeof window.setVolume === 'function') window.setVolume(v);
      var val = $('#lwVolVal', root); if (val) val.textContent = v + '%';
    });
    var tempo = $('#lwTempoRange', root);
    if (tempo) tempo.addEventListener('input', function () { tempoSet(parseFloat(tempo.value)); });
    var xf = $('#lwSheetXfRange', root);
    if (xf) xf.addEventListener('input', function () {
      S.crossfadeSecs = parseInt(xf.value, 10) || 0; saveSettings(); xfRefreshRow();
      var v = $('#lwSheetXfVal', root); if (v) v.textContent = S.crossfadeSecs > 0 ? (S.crossfadeSecs + 's') : 'Off';
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeAudioSheet(); });
  }
  function openAudioSheet() {
    if (!isMobile()) return;
    buildSheet();
    var root = $('#lwSheetRoot');
    if (!root) return;
    var a = audioEl();
    var vol = $('#lwVolRange', root);
    if (vol && a) { vol.value = String(Math.round(a.volume * 100)); var vv = $('#lwVolVal', root); if (vv) vv.textContent = Math.round(a.volume * 100) + '%'; }
    var tempo = $('#lwTempoRange', root); if (tempo) tempo.value = String(S.tempo);
    var tv = $('#lwTempoVal', root); if (tv) tv.textContent = S.tempo.toFixed(2) + 'x';
    $$('#lwTempoSeg button', root).forEach(function (b) { b.classList.toggle('active', b.dataset.mode === S.tempoMode); });
    var xf = $('#lwSheetXfRange', root); if (xf) xf.value = String(S.crossfadeSecs);
    var xv = $('#lwSheetXfVal', root); if (xv) xv.textContent = S.crossfadeSecs > 0 ? (S.crossfadeSecs + 's') : 'Off';
    var sv = $('#lwSheetSleepVal', root); if (sv) sv.textContent = S.sleepMinutes > 0 ? (fmtClock(sleepRemainingSec()) + ' left') : 'Off';
    $$('#lwSheetSleepSeg button', root).forEach(function (b) { b.classList.toggle('active', Number(b.dataset.min) === S.sleepMinutes); });
    var eqv = $('#lwSheetEqVal', root);
    if (eqv) {
      try {
        var eq = (window.LWBridge && LWBridge.state && LWBridge.state.eq) || {};
        eqv.textContent = eq.on ? ('On — ' + (eq.preset || 'Custom')) : 'Off';
      } catch (e) { eqv.textContent = 'Off'; }
    }
    root.hidden = false;
  }
  function closeAudioSheet() { var root = $('#lwSheetRoot'); if (root) root.hidden = true; }
  /* EQ entry inside the sheet: same entry point the NP Audio segment used
     to open directly. Closes the sheet first, then opens the EQ panel. */
  function openEqFromSheet() {
    closeAudioSheet();
    try { if (typeof window.openEq === 'function') window.openEq(); } catch (e) {}
  }

  /* ================= Settings modal rows (mobile only) =================
   * Wraps window.openSettings: after the original renders, append the
   * LastWave audio section. Re-injected on every open (setTheme/setQuality
   * re-render the modal, which re-triggers the wrapper). */
  function injectSettingsRows() {
    if (!isMobile()) return;
    var modal = $('#modalRoot .modal');
    if (!modal || $('#lwAudioSettings', modal)) return;
    // Only the Settings modal — EQ / playlist / delete dialogs share .modal.
    var head = $('.modal-head h2', modal);
    if (!head || head.textContent.trim() !== 'Settings') return;
    var sec = document.createElement('div');
    sec.id = 'lwAudioSettings';
    sec.className = 'lw-audio-sec';
    sec.innerHTML =
      '<div class="lw-sec-title">Audio &amp; Playback — LastWave style</div>'
      + '<div class="set-row lw-row"><span>Sleep timer <em class="lw-sub" id="lwSleepState">Off</em></span>'
      + '<div class="seg-tabs" id="lwSleepSeg">'
      + [0, 15, 30, 45, 60].map(function (m) {
          return '<button data-min="' + m + '" onclick="LWAudio.sleep.set(' + m + ')">' + (m === 0 ? 'Off' : m + 'm') + '</button>';
        }).join('')
      + '</div></div>'
      + '<div class="set-row lw-row"><span>Custom minutes</span><div class="lw-inline">'
      + '<input id="lwSleepCustom" type="number" min="1" max="480" inputmode="numeric" placeholder="e.g. 90" aria-label="Custom sleep timer minutes">'
      + '<button class="btn-ghost" onclick="LWAudio.sleep.setCustom()">Set</button></div></div>'
      + '<div class="set-row lw-row"><span>Crossfade <em class="lw-sub" id="lwXfState">Off</em></span><div class="lw-inline">'
      + '<input id="lwXfRange" type="range" min="0" max="12" step="1" value="0" aria-label="Crossfade seconds">'
      + '<span class="lw-val" id="lwXfVal">Off</span></div></div>'
      + '<div class="lw-note" id="lwXfNote"></div>'
      + '<div class="set-row lw-row"><span>Skip silence</span><button class="btn-ghost" id="lwSsBtn" onclick="LWAudio.skipSilence.toggle()">Off</button></div>'
      + '<div class="set-row lw-row"><span>Tempo &amp; pitch <em class="lw-sub" id="lwTempoState">1.00x · Linked</em></span>'
      + '<button class="btn-ghost" onclick="LWAudio.openAudioSheetFromSettings()">Audio &amp; Playback</button></div>'
      + '<div class="set-row lw-row"><span>Loudness leveling <em class="lw-sub">In-browser compressor — approximate, not true ReplayGain / LUFS metering</em></span>'
      + '<button class="btn-ghost" id="lwNzBtn" onclick="LWAudio.normalize.toggle()">Off</button></div>'
      + '<div class="lw-note" id="lwNzNote"></div>'
      + '<div class="lw-note">320kbps AAC is the highest quality MusicAPI streams. No Hi-Res, FLAC, USB DAC or Dolby Atmos in a web player.</div>';
    var note = $(':scope > .modal-note', modal);
    if (note) modal.insertBefore(sec, note); else modal.appendChild(sec);
    var xf = $('#lwXfRange', sec);
    if (xf) xf.addEventListener('input', function () {
      S.crossfadeSecs = parseInt(xf.value, 10) || 0; saveSettings(); xfRefreshRow();
    });
    sleepRefreshRow(); xfRefreshRow(); ssRefreshRow(); tempoRefreshRow(); nzRefreshRow();
  }
  function openAudioSheetFromSettings() {
    if (typeof window.closeModal === 'function') window.closeModal();
    openAudioSheet();
  }

  /* ================= init ================= */
  function init() {
    if (window.LWAudio) return; // already loaded
    // Resume a persisted sleep timer (reload keeps it).
    if (S.sleepMinutes > 0 && S.sleepEndAt > Date.now()) {
      sleepShowPill();
      sleepTickId = sleepTickId || setInterval(sleepTick, 1000);
    } else if (S.sleepEndAt) {
      S.sleepMinutes = 0; S.sleepEndAt = 0; saveSettings();
    }
    var a = audioEl();
    if (a) {
      a.addEventListener('loadedmetadata', applyTempo);
      a.addEventListener('timeupdate', xfMaybeStart);
      a.addEventListener('pause', function () { if (XF.active && XF.deckB && !XF.deckB.paused) XF.deckB.pause(); });
      a.addEventListener('play', function () { if (XF.active && XF.deckB && XF.deckB.paused) XF.deckB.play().catch(function () {}); });
      a.addEventListener('seeking', function () {
        SS.lastSeekAt = Date.now();
        if (XF.active && !XF.seeking) xfCancel('user-seek');
      });
      applyTempo();
    }
    // Wrap app functions (all are global function declarations in app.js).
    if (typeof window.openSettings === 'function') {
      var _os = window.openSettings;
      window.openSettings = function () { var r = _os.apply(this, arguments); injectSettingsRows(); return r; };
    }
    // The two settings buttons bind openSettings DIRECTLY (addEventListener
    // 'click', openSettings), capturing the original reference — the wrapper
    // above never sees those clicks. A MutationObserver on #modalRoot
    // covers them (and every modal re-render) instead.
    (function observeModal() {
      var root = $('#modalRoot');
      if (!root || typeof MutationObserver === 'undefined') return;
      var obs = new MutationObserver(function () { injectSettingsRows(); });
      obs.observe(root, { childList: true, subtree: true });
    })();
    if (typeof window.nextTrack === 'function') {
      var _nt = window.nextTrack;
      window.nextTrack = function (auto) {
        if (XF.active && !auto) xfCancel('manual-next');
        if (XF.active && auto) XF.expectHandoff = true;
        return _nt.apply(this, arguments);
      };
    }
    if (typeof window.playTrack === 'function') {
      var _pt = window.playTrack;
      window.playTrack = function () {
        if (XF.active && !XF.expectHandoff) xfCancel('track-change');
        var r = _pt.apply(this, arguments);
        if (XF.active && XF.expectHandoff) xfArmHandoff();
        return r;
      };
    }
    setInterval(ssTick, 250);
    if (!sleepTickId) sleepTickId = setInterval(sleepTick, 1000);

    window.LWAudio = {
      version: '3.3.0-lw-audio',
      settings: function () { return Object.assign({}, S); },
      hasBridge: hasBridge,
      sleep: {
        set: function (m) { sleepSet(m); },
        setCustom: function () {
          var inp = $('#lwSleepCustom');
          var m = inp ? parseInt(inp.value, 10) : NaN;
          if (!Number.isFinite(m) || m < 1 || m > 480) { toast('Enter 1–480 minutes', 'warning'); return; }
          sleepSet(m);
        },
        clear: function () { sleepSet(0); },
        remainingSec: sleepRemainingSec,
      },
      crossfade: {
        set: function (secs) { S.crossfadeSecs = clamp(parseInt(secs, 10) || 0, 0, 12); saveSettings(); xfRefreshRow(); },
        active: function () { return XF.active; },
      },
      skipSilence: {
        toggle: function () { ssSet(!S.skipSilence); },
        enabled: function () { return S.skipSilence; },
      },
      tempo: {
        set: tempoSet,
        mode: tempoModeSet,
        reset: tempoReset,
        current: function () { return { rate: S.tempo, mode: S.tempoMode }; },
      },
      normalize: {
        toggle: function () { nzSet(!S.normalize); },
        enabled: function () { return S.normalize; },
      },
      openAudioSheet: openAudioSheet,
      closeAudioSheet: closeAudioSheet,
      openEqFromSheet: openEqFromSheet,
      openAudioSheetFromSettings: openAudioSheetFromSettings,
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
