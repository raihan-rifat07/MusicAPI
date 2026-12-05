/* LastWave-style lyrics features for MusicAPI mobile (v3.3.0).
   Fresh code — no code copied from LastWave-Native (GPL-3.0).
   Additive only: wraps app.js globals, never edits them.
   Everything here uses real data: state.lyrics from /api/lyrics (LRCLib)
   and the real playing track. No fake timestamps, ever.
   - Quote card: up to 5 real lyric lines + cover + palette on a canvas,
     shared via Web Share API, downloaded as PNG otherwise.
   - .lrc sidecar: generated from the real synced lines. The button is
     HIDDEN (not disabled) when there are no synced lyrics. */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;
  // Bail out silently if app.js is not loaded (wrong script order).
  // NOTE: `state` is a top-level const in app.js — it lives in the
  // global lexical scope, NOT on window, so test the bare name.
  if (typeof state === 'undefined' || typeof renderNpLyrics !== 'function') return;

  var SHARE_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>';
  var FILE_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>';

  function $(s, r) { return (r || document).querySelector(s); }
  function sanitize(name) { return String(name || 'lyrics').replace(/[\\/:*?"<>|]/g, '').trim() || 'lyrics'; }
  function downloadBlob(blob, fname) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = fname;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  /* ---------- real synced lyrics only ---------- */
  function cleanSynced() {
    var l = state.lyrics;
    if (!l || !Array.isArray(l.synced)) return [];
    return l.synced.filter(function (x) {
      return x && typeof x.t === 'number' && isFinite(x.t)
        && typeof x.text === 'string' && x.text.trim() && x.text.trim() !== '• • •';
    });
  }
  function plainLines() {
    var l = state.lyrics;
    if (!l || typeof l.plain !== 'string') return [];
    return l.plain.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
  }

  /* ---------- .lrc sidecar ---------- */
  function fmtLrcTime(t) {
    var m = Math.floor(t / 60), s = t - m * 60;
    return '[' + String(m).padStart(2, '0') + ':' + s.toFixed(2).padStart(5, '0') + ']';
  }
  function buildLrc() {
    var lines = cleanSynced();
    if (!lines.length) return null;
    var t = state.playing || {};
    var head = [];
    if (t.name) head.push('[ti:' + t.name + ']');
    if (t.artist) head.push('[ar:' + t.artist + ']');
    if (t.album) head.push('[al:' + t.album + ']');
    head.push('[by:MusicAPI]');
    return head.concat(lines.map(function (l) { return fmtLrcTime(l.t) + l.text.trim(); })).join('\n') + '\n';
  }
  function downloadLrc() {
    var lrc = buildLrc();
    if (!lrc) { toast('No synced lyrics for this song', 'warning'); return; }
    var t = state.playing || {};
    downloadBlob(new Blob([lrc], { type: 'text/plain;charset=utf-8' }),
      sanitize((t.artist ? t.artist + ' - ' : '') + (t.name || 'lyrics')) + '.lrc');
    toast('Lyrics (.lrc) downloaded', 'success');
  }

  /* .lrc button next to the MP3 download in the NP bottom bar.
     On mobile the bar's MP3 button is hidden by design (fidelity.css),
     so mobile-lyrics.css hides this one there too — mobile uses the
     lyrics-toolbar button instead. */
  function ensureLrcBarButton() {
    var bar = $('#npBottomBar'), dl = $('#npDownload');
    if (!bar || !dl) return null;
    var b = $('#lwLrcBtn');
    if (!b) {
      b = document.createElement('button');
      b.id = 'lwLrcBtn';
      b.className = 'np-icon-btn';
      b.title = 'Download lyrics (.lrc)';
      b.setAttribute('aria-label', 'Download lyrics (.lrc)');
      b.innerHTML = FILE_SVG;
      b.addEventListener('click', function () { downloadLrc(); });
      dl.insertAdjacentElement('afterend', b);
    }
    return b;
  }
  function refreshLrcButtons() {
    var has = cleanSynced().length > 0;
    var bar = ensureLrcBarButton();
    if (bar) bar.style.display = has ? '' : 'none';
    Array.prototype.forEach.call(document.querySelectorAll('.lw-lrc-btn'), function (b) {
      b.style.display = has ? '' : 'none';
    });
  }

  /* ---------- lyric quote card ---------- */
  function quoteLines() {
    var synced = cleanSynced();
    if (synced.length) {
      var idx = (typeof activeLyricIndex === 'function') ? activeLyricIndex(synced) : -1;
      var start = idx <= 0 ? 0 : Math.min(Math.max(0, idx - 1), Math.max(0, synced.length - 5));
      return synced.slice(start, start + 5).map(function (l, i) {
        return { text: l.text.trim(), active: (start + i) === idx };
      });
    }
    return plainLines().slice(0, 5).map(function (text, i) {
      return { text: text, active: i === 0 };
    });
  }
  function loadImage(src) {
    return new Promise(function (resolve) {
      if (!src) return resolve(null);
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }
  function paletteAsync(src) {
    return new Promise(function (resolve) {
      try {
        if (typeof extractPalette === 'function') extractPalette(src, function (p) { resolve(p || null); });
        else resolve(null);
      } catch (e) { resolve(null); }
    });
  }
  function roundRectPath(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === 'function') { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function wrapText(ctx, text, maxW) {
    var words = String(text).split(/\s+/).filter(Boolean), lines = [], cur = '';
    words.forEach(function (w) {
      var test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
      else cur = test;
    });
    if (cur) lines.push(cur);
    return lines;
  }
  function hexA(hex, alpha) {
    var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return 'rgba(255,255,255,' + alpha + ')';
    var n = parseInt(m[1], 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + alpha + ')';
  }

  async function renderQuoteCard() {
    var t = state.playing;
    if (!t) return null;
    var lines = quoteLines();
    if (!lines.length) return null;
    var W = 1080, H = 1350;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    var pal = await paletteAsync(imgUrl(t));
    var dom = (pal && pal.dominant) || '#3a3a40';
    var dark = (pal && pal.dark) || '#141416';
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, dom); g.addColorStop(1, dark);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // soft vignette so white text stays readable on any cover color
    var vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    // cover
    var cs = 460, cx = (W - cs) / 2, cy = 110;
    var img = await loadImage(imgUrl(t));
    ctx.save();
    roundRectPath(ctx, cx, cy, cs, cs, 36); ctx.clip();
    if (img) ctx.drawImage(img, cx, cy, cs, cs);
    else {
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(cx, cy, cs, cs);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = '200px Archivo, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('♪', cx + cs / 2, cy + cs / 2 + 10);
    }
    ctx.restore();

    // title + artist
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 58px Archivo, sans-serif';
    var titleLines = wrapText(ctx, t.name || 'Unknown Song', W - 160);
    var y = cy + cs + 90;
    titleLines.slice(0, 2).forEach(function (ln) { ctx.fillText(ln, W / 2, y); y += 66; });
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '500 40px Archivo, sans-serif';
    var artistLines = wrapText(ctx, t.artist || 'Unknown Artist', W - 160);
    artistLines.slice(0, 1).forEach(function (ln) { ctx.fillText(ln, W / 2, y); y += 52; });

    // lyric lines — active line big + bright, neighbours dimmer
    y += 48;
    lines.forEach(function (ln) {
      ctx.font = ln.active ? '800 50px Archivo, sans-serif' : '500 42px Archivo, sans-serif';
      ctx.fillStyle = ln.active ? '#ffffff' : 'rgba(255,255,255,0.62)';
      var wrapped = wrapText(ctx, ln.text, W - 180);
      wrapped.slice(0, 2).forEach(function (wln) { ctx.fillText(wln, W / 2, y); y += ln.active ? 62 : 54; });
      y += 14;
    });

    // footer
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '700 30px Archivo, sans-serif';
    ctx.fillText('♪  MusicAPI', W / 2, H - 56);
    return new Promise(function (res) { cv.toBlob(function (b) { res(b); }, 'image/png'); });
  }

  async function shareLyrics() {
    if (!state.playing) { toast('Nothing playing', 'warning'); return; }
    if (!quoteLines().length) { toast('No lyrics to share', 'warning'); return; }
    toast('Making your lyric card…', 'info');
    var blob;
    try { blob = await renderQuoteCard(); } catch (e) { blob = null; }
    if (!blob) { toast('Could not make the card', 'error'); return; }
    var t = state.playing;
    var fname = sanitize((t.artist ? t.artist + ' - ' : '') + (t.name || 'song')) + ' — lyrics.png';
    var file = null;
    try { file = new File([blob], fname, { type: 'image/png' }); } catch (e) { file = null; }
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: t.name || 'Lyrics', text: 'Lyrics — ' + (t.name || '') + ' · ' + (t.artist || '') });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return; // user cancelled — not an error
      }
    }
    downloadBlob(blob, fname);
    toast('Lyric card downloaded', 'success');
  }

  /* ---------- NP lyrics toolbar (mobile) ---------- */
  function injectLyricsToolbar() {
    var panel = $('#npPanel');
    if (!panel) return;
    var old = panel.querySelector('.lw-lyr-tools');
    if (old) old.remove();
    var hasSynced = cleanSynced().length > 0;
    var hasPlain = plainLines().length > 0;
    if (!hasSynced && !hasPlain) return;
    var bar = document.createElement('div');
    bar.className = 'lw-lyr-tools';
    bar.innerHTML = '<button class="lw-lyr-btn" data-act="share" type="button">' + SHARE_SVG + '<span>Share lyrics</span></button>'
      + (hasSynced ? '<button class="lw-lyr-btn lw-lrc-btn" data-act="lrc" type="button">' + FILE_SVG + '<span>Download .lrc</span></button>' : '');
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      if (btn.dataset.act === 'share') shareLyrics();
      else downloadLrc();
    });
    panel.prepend(bar);
  }

  /* ---------- additive wrappers (app.js untouched) ---------- */
  function wrap(name, after) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__lwWrapped) return;
    var fn = function () {
      var args = arguments, self = this;
      var r = orig.apply(self, args);
      var done = function () { try { after(); } catch (e) { /* never break the player */ } };
      if (r && typeof r.then === 'function') return r.then(function (v) { done(); return v; }, function (e) { done(); throw e; });
      done();
      return r;
    };
    fn.__lwWrapped = true;
    window[name] = fn;
  }
  wrap('renderNpLyrics', function () { injectLyricsToolbar(); refreshLrcButtons(); });
  wrap('renderNowPlaying', function () { refreshLrcButtons(); });
  wrap('loadLyrics', function () { refreshLrcButtons(); });

  window.LWLyrics = {
    downloadLrc: downloadLrc,
    shareLyrics: shareLyrics,
    buildLrc: buildLrc,
    quoteLines: quoteLines,
    cleanSynced: cleanSynced,
    refresh: refreshLrcButtons,
  };
})();
