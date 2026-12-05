/* MusicAPI 3.3.0 — LastWave-style offline cache (mobile only UI).
 *
 * Honest web subset of LastWave's "Download & cache for offline listening":
 * tracks the user explicitly caches are stored as audio bytes in IndexedDB
 * and play back from the local copy first (offline playback priority).
 * Nothing is cached implicitly and streamed-only songs are never presented
 * as offline — if it is not in the cache, it needs a connection.
 *
 * Fresh code only; nothing copied from LastWave-Native (GPL-3.0).
 * Loads AFTER app.js as a classic script. Desktop UI is untouched: every
 * visible element this module adds is gated to (max-width: 900px).
 * No localStorage keys are added; the only store is IndexedDB `wf_lw_offline`.
 */
'use strict';

(function () {
  var DB_NAME = 'wf_lw_offline';
  var DB_VERSION = 1;
  var MAX_BYTES = 500 * 1024 * 1024; // 500 MB offline cap
  var MOBILE_MQ = '(max-width: 900px)';

  var dbPromise = null;
  var readyPromise = null;
  var dbError = null;
  var initialized = false;
  var playTrackWrapped = false;
  var wrapTries = 0;

  /* id -> metadata (no blob); id -> blob: URL; id of the blob currently
     loaded in the <audio> element (revoked only once playback moves on). */
  var cachedMeta = new Map();
  var blobUrls = new Map();
  var activeBlob = null;
  var inFlight = new Set();
  var currentJob = null; // playlist cache job {label, done, total, cached, skipped, failed[]}
  var lastJobResult = null;

  /* ---------------- small helpers (no app.js dependency) ---------------- */

  function escHtml(s) {
    if (typeof esc === 'function') { try { return esc(s); } catch (e) {} }
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtBytes(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1024 * 1024 * 1024) return (n / 1048576).toFixed(1) + ' MB';
    return (n / 1073741824).toFixed(2) + ' GB';
  }
  function fmtDurLocal(d) {
    if (typeof fmtDur === 'function') { try { return fmtDur(d); } catch (e) {} }
    var n = parseInt(d, 10);
    if (!Number.isFinite(n) || n <= 0) return '—';
    return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  }
  function toastSafe(msg, type) {
    if (typeof toast === 'function') { try { toast(msg, type || 'info'); return; } catch (e) {} }
    try { console.log('[LWOffline]', msg); } catch (e) {}
  }
  function gState() {
    try { return (typeof state !== 'undefined') ? state : null; } catch (e) { return null; }
  }
  function gTrackById(id) {
    try {
      if (typeof trackById === 'function') return trackById(id) || null;
    } catch (e) {}
    return null;
  }
  function quality() {
    var st = gState();
    return (st && st.settings && st.settings.quality) || '320kbps';
  }
  function isMobile() {
    try { return window.matchMedia(MOBILE_MQ).matches; } catch (e) { return true; }
  }
  function phImg() {
    try { return (typeof PH === 'string') ? PH : ''; } catch (e) { return ''; }
  }

  var ICONS = {
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3" fill="currentColor" stroke="none"/>',
    wifiOff: '<line x1="2" y1="2" x2="22" y2="22"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 4.17-2.65"/><path d="M10.66 5c4.01-.36 8.14.9 11.34 3.76"/><path d="M16.85 11.25a10 10 0 0 1 2.22 1.68"/><path d="M5 13a10 10 0 0 1 5.24-2.76"/><line x1="12" y1="20" x2="12.01" y2="20"/>'
  };
  function icon(name, size) {
    var p = ICONS[name] || '';
    return '<svg width="' + (size || 15) + '" height="' + (size || 15) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  }

  /* ---------------- IndexedDB ---------------- */

  function idbReq(req) {
    return new Promise(function (res, rej) {
      req.onsuccess = function () { res(req.result); };
      req.onerror = function () { rej(req.error || new Error('IndexedDB request failed')); };
    });
  }
  function txDone(tx) {
    return new Promise(function (res, rej) {
      tx.oncomplete = function () { res(); };
      tx.onerror = function () { rej(tx.error || new Error('IndexedDB transaction failed')); };
      tx.onabort = function () { rej(tx.error || new Error('IndexedDB transaction aborted')); };
    });
  }
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB is not available in this browser'));
        return;
      }
      var req;
      try { req = indexedDB.open(DB_NAME, DB_VERSION); }
      catch (e) { reject(e); return; }
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains('tracks')) db.createObjectStore('tracks', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('Could not open the offline database')); };
      req.onblocked = function () { reject(new Error('The offline database is blocked by another tab')); };
    });
    return dbPromise;
  }
  function loadIndex() {
    return openDB().then(function (db) {
      return idbReq(db.transaction('tracks', 'readonly').objectStore('tracks').getAll());
    }).then(function (recs) {
      cachedMeta.clear();
      (recs || []).forEach(function (r) {
        if (!r || !r.id) return;
        var meta = Object.assign({}, r);
        delete meta.blob;
        cachedMeta.set(String(r.id), meta);
      });
    });
  }
  function totalBytes() {
    var n = 0;
    cachedMeta.forEach(function (m) { n += m.size || 0; });
    return n;
  }
  function effectiveCap() {
    var cap = MAX_BYTES;
    try {
      if (navigator.storage && navigator.storage.estimate) {
        return navigator.storage.estimate().then(function (est) {
          if (est && typeof est.quota === 'number' && est.quota > 0) {
            return Math.min(cap, Math.floor(est.quota * 0.9));
          }
          return cap;
        }).catch(function () { return cap; });
      }
    } catch (e) {}
    return Promise.resolve(cap);
  }

  /* ---------------- core cache API ---------------- */

  function resolveTrack(input) {
    if (!input) return null;
    if (typeof input === 'string') {
      var t = gTrackById(input);
      if (t) return normalizeMeta(t);
      var st = gState();
      if (st && st.playing && String(st.playing.id) === String(input)) return normalizeMeta(st.playing);
      var meta = cachedMeta.get(String(input));
      if (meta) return Object.assign({}, meta);
      return { id: String(input), name: 'Unknown Song', artist: 'Unknown Artist', album: '', image: '', duration: 0 };
    }
    return normalizeMeta(input);
  }
  function normalizeMeta(t) {
    return {
      id: String(t.id || ''),
      name: t.name || t.title || 'Unknown Song',
      artist: t.artist || t.artists || 'Unknown Artist',
      album: (t.album && typeof t.album === 'string') ? t.album : (t.albumName || ''),
      image: t.image || (typeof imgUrl === 'function' ? (function () { try { return imgUrl(t); } catch (e) { return ''; } })() : ''),
      duration: t.duration || 0
    };
  }

  function isCached(id) {
    if (!id) return Promise.resolve(false);
    return Promise.resolve(readyPromise).catch(function () {}).then(function () {
      return cachedMeta.has(String(id));
    });
  }
  function listCached() {
    return Promise.resolve(readyPromise).catch(function () {}).then(function () {
      return Array.from(cachedMeta.values()).sort(function (a, b) { return (b.addedAt || 0) - (a.addedAt || 0); });
    });
  }
  function getStats() {
    return listCached().then(function (list) {
      return {
        count: list.length,
        bytes: list.reduce(function (a, m) { return a + (m.size || 0); }, 0),
        cap: MAX_BYTES
      };
    });
  }
  function getCachedUrl(id) {
    if (!id) return Promise.resolve(null);
    id = String(id);
    if (blobUrls.has(id)) return Promise.resolve(blobUrls.get(id));
    return openDB().then(function (db) {
      return idbReq(db.transaction('tracks', 'readonly').objectStore('tracks').get(id));
    }).then(function (rec) {
      if (!rec || !rec.blob) return null;
      var url = URL.createObjectURL(rec.blob);
      blobUrls.set(id, url);
      return url;
    }).catch(function () { return null; });
  }

  function deleteRecord(id) {
    id = String(id);
    return openDB().then(function (db) {
      var tx = db.transaction('tracks', 'readwrite');
      tx.objectStore('tracks').delete(id);
      return txDone(tx);
    }).then(function () {
      cachedMeta.delete(id);
      if (activeBlob && activeBlob.id === id) {
        /* The track is playing right now: keep its blob URL alive until
           playback moves to another track (revoked then). Only drop it
           from the lookup map so it is never handed out again. */
        blobUrls.delete(id);
      } else {
        var u = blobUrls.get(id);
        if (u) { try { URL.revokeObjectURL(u); } catch (e) {} blobUrls.delete(id); }
      }
    });
  }
  function removeCached(id) {
    if (!id) return Promise.resolve(false);
    return deleteRecord(id).then(function () {
      refreshSection();
      updateBanner();
      return true;
    }).catch(function (e) {
      toastSafe('Could not remove offline copy: ' + (e && e.message ? e.message : 'unknown error'), 'error');
      return false;
    });
  }
  function clearAll() {
    return listCached().then(function (list) {
      var chain = Promise.resolve();
      list.forEach(function (m) { chain = chain.then(function () { return deleteRecord(m.id); }); });
      return chain.then(function () { return list.length; });
    }).then(function (n) {
      refreshSection();
      updateBanner();
      return n;
    });
  }

  function storeBlob(track, blob, mime) {
    return effectiveCap().then(function (cap) {
      var used = totalBytes();
      if (used + blob.size > cap) {
        var ordered = Array.from(cachedMeta.values()).sort(function (a, b) { return (a.addedAt || 0) - (b.addedAt || 0); });
        var evicted = [];
        var chain = Promise.resolve();
        ordered.forEach(function (m) {
          chain = chain.then(function () {
            if (used + blob.size <= cap) return;
            if (m.id === track.id) return;
            return deleteRecord(m.id).then(function () {
              used -= m.size || 0;
              evicted.push(m.name || m.id);
            });
          });
        });
        return chain.then(function () {
          if (evicted.length) {
            toastSafe('Offline space full — removed oldest offline song' + (evicted.length > 1 ? 's' : '') + ': ' + evicted.slice(0, 3).join(', ') + (evicted.length > 3 ? '…' : ''), 'warning');
          }
          if (blob.size > cap) throw new Error('This song (' + fmtBytes(blob.size) + ') is larger than the offline cap (' + fmtBytes(cap) + ')');
          if (totalBytes() + blob.size > cap) throw new Error('Not enough offline space (cap ' + fmtBytes(cap) + ')');
        });
      }
      if (blob.size > cap) throw new Error('This song (' + fmtBytes(blob.size) + ') is larger than the offline cap (' + fmtBytes(cap) + ')');
    }).then(function () {
      return openDB();
    }).then(function (db) {
      var rec = {
        id: track.id,
        name: track.name || 'Unknown Song',
        artist: track.artist || 'Unknown Artist',
        album: track.album || '',
        image: track.image || '',
        duration: track.duration || 0,
        quality: quality(),
        size: blob.size,
        mime: mime || 'audio/mpeg',
        addedAt: Date.now(),
        blob: blob
      };
      var tx = db.transaction('tracks', 'readwrite');
      tx.objectStore('tracks').put(rec);
      return txDone(tx).then(function () {
        var meta = Object.assign({}, rec);
        delete meta.blob;
        cachedMeta.set(rec.id, meta);
        return meta;
      });
    });
  }

  function cacheTrack(input, opts) {
    opts = opts || {};
    var track = resolveTrack(input);
    if (!track || !track.id) return Promise.resolve({ ok: false, reason: 'Unknown track' });
    if (track.local) return Promise.resolve({ ok: false, reason: 'Local files already live on your device — nothing to cache' });
    if (inFlight.has(track.id)) return Promise.resolve({ ok: false, reason: 'Already caching this song' });
    return isCached(track.id).then(function (cached) {
      if (cached) return { ok: true, already: true, size: (cachedMeta.get(track.id) || {}).size || 0 };
      inFlight.add(track.id);
      if (!opts.quiet) refreshCtxButtons();
      var url = '/api/download/' + encodeURIComponent(track.id) + '?quality=' + encodeURIComponent(quality());
      return fetch(url).then(function (res) {
        if (!res.ok) {
          var reason = 'Download failed (HTTP ' + res.status + ')';
          return res.clone().json().then(function (j) {
            if (j && j.error) reason = j.error;
            return { ok: false, reason: reason };
          }).catch(function () { return { ok: false, reason: reason }; });
        }
        var mime = res.headers.get('content-type') || 'audio/mpeg';
        if (res.body && typeof res.body.getReader === 'function') {
          var reader = res.body.getReader();
          var chunks = [];
          var received = 0;
          var pump = function () {
            return reader.read().then(function (r) {
              if (r.done) return new Blob(chunks, { type: mime });
              chunks.push(r.value);
              received += r.value.byteLength;
              if (typeof opts.onProgress === 'function') opts.onProgress({ received: received, total: null });
              return pump();
            });
          };
          return pump().then(function (blob) { return { blob: blob, mime: mime }; });
        }
        return res.blob().then(function (blob) {
          if (typeof opts.onProgress === 'function') opts.onProgress({ received: blob.size, total: blob.size });
          return { blob: blob, mime: mime };
        });
      }).then(function (r) {
        if (r && r.blob) {
          if (!r.blob.size) return { ok: false, reason: 'Downloaded file was empty' };
          return storeBlob(track, r.blob, r.mime).then(function () {
            return { ok: true, size: r.blob.size };
          });
        }
        return r; // already { ok: false, reason } from the fetch step
      }).catch(function (e) {
        if (e && e.message && e.message.indexOf('offline cap') === -1 && e.message.indexOf('offline space') === -1) {
          return { ok: false, reason: (e && e.message) ? e.message : 'Network error while downloading' };
        }
        return { ok: false, reason: e.message };
      }).then(function (r) {
        inFlight.delete(track.id);
        if (!opts.quiet) { refreshSection(); updateBanner(); refreshCtxButtons(); }
        return r;
      });
    });
  }

  function cachePlaylist(input, onProgress) {
    var st = gState();
    var pl = (typeof input === 'string')
      ? ((st && st.playlists) || []).find(function (p) { return p.id === input; })
      : input;
    if (!pl) return Promise.resolve({ ok: false, reason: 'Playlist not found' });
    var songs = (pl.songs || []).filter(Boolean);
    if (!songs.length) return Promise.resolve({ ok: true, total: 0, cached: 0, skipped: 0, failed: [] });
    var failed = [];
    var cached = 0;
    var skipped = 0;
    currentJob = { label: pl.name || 'Playlist', done: 0, total: songs.length, cached: 0, skipped: 0, failed: [] };
    lastJobResult = null;
    renderJob();
    var chain = Promise.resolve();
    songs.forEach(function (s, i) {
      chain = chain.then(function () {
        return cacheTrack(s, { quiet: true }).then(function (r) {
          if (r.ok && r.already) skipped++;
          else if (r.ok) cached++;
          else failed.push({ id: s.id, name: s.name || s.id, reason: r.reason });
          currentJob.done = i + 1;
          currentJob.cached = cached;
          currentJob.skipped = skipped;
          currentJob.failed = failed;
          if (typeof onProgress === 'function') onProgress({ done: i + 1, total: songs.length, cached: cached, skipped: skipped, failed: failed.length });
          renderJob();
        });
      });
    });
    return chain.then(function () {
      var result = { ok: true, total: songs.length, cached: cached, skipped: skipped, failed: failed };
      lastJobResult = result;
      currentJob = null;
      refreshSection();
      updateBanner();
      refreshCtxButtons();
      if (failed.length) {
        toastSafe('Cached ' + cached + ' of ' + songs.length + ' — ' + failed.length + ' failed' + (skipped ? ' (' + skipped + ' already offline)' : ''), 'warning');
      } else {
        toastSafe('Playlist cached for offline: ' + cached + ' new' + (skipped ? ', ' + skipped + ' already offline' : ''), 'success');
      }
      return result;
    });
  }

  /* ---------------- offline-first playback ----------------
     Wraps window.playTrack (zero app.js edits): when the track being
     played has a cached copy, playTrack receives a clone whose play_url
     is the local blob URL, so pickUrl() prefers it. The clone is repaired
     afterwards so history / state.playing never keep a session-only
     blob: URL (which would be dead after a reload). */

  function setActiveBlob(id, url) {
    if (activeBlob && activeBlob.id !== id && activeBlob.url !== url) {
      try { URL.revokeObjectURL(activeBlob.url); } catch (e) {}
      blobUrls.delete(activeBlob.id);
    }
    activeBlob = { id: id, url: url };
  }
  function repairTrack(origTrack) {
    try {
      var st = gState();
      if (!st) return;
      var id = String(origTrack.id);
      if (st.playing && String(st.playing.id) === id) {
        st.playing.play_url = origTrack.play_url || '';
        st.playing.downloadUrls = origTrack.downloadUrls || [];
      }
      if (st.queue && st.queue.current && String(st.queue.current.id) === id) {
        st.queue.current.play_url = origTrack.play_url || '';
        st.queue.current.downloadUrls = origTrack.downloadUrls || [];
      }
      var h = (st.historyList || []).find(function (x) { return x && x.track && String(x.track.id) === id; });
      if (h) {
        h.track.play_url = origTrack.play_url || '';
        h.track.downloadUrls = origTrack.downloadUrls || [];
        if (typeof saveHistory === 'function') saveHistory();
      }
    } catch (e) { /* repair is best-effort; playback already started */ }
  }
  function wrapPlayTrack() {
    if (playTrackWrapped) return true;
    if (typeof playTrack !== 'function') return false;
    var orig = playTrack;
    var wrapped = function (track, contextList, index) {
      var t = (track && typeof track === 'object') ? track : null;
      if (t && t.id && !t.local) {
        var idStr = String(t.id);
        return getCachedUrl(idStr).then(function (url) {
          if (url && url.indexOf('blob:') === 0) {
            var meta = cachedMeta.get(idStr) || {};
            var clone = Object.assign({}, meta, t, { play_url: url, downloadUrls: [] });
            setActiveBlob(idStr, url);
            return Promise.resolve(orig.call(this, clone, contextList, index)).then(function (out) {
              repairTrack(t);
              return out;
            });
          }
          return orig.call(this, track, contextList, index);
        }).catch(function () {
          return orig.call(this, track, contextList, index);
        });
      }
      return orig.call(this, track, contextList, index);
    };
    wrapped.__lwOfflineWrapped = true;
    try { window.playTrack = wrapped; } catch (e) { return false; }
    playTrackWrapped = true;
    return true;
  }

  /* ---------------- offline banner ---------------- */

  function ensureBanner() {
    if (document.getElementById('lwOfflineBanner')) return;
    var b = document.createElement('div');
    b.id = 'lwOfflineBanner';
    b.className = 'lw-offline-banner';
    b.setAttribute('role', 'status');
    document.body.appendChild(b);
  }
  function updateBanner() {
    var b = document.getElementById('lwOfflineBanner');
    if (!b) return;
    var offline = false;
    try { offline = !navigator.onLine; } catch (e) {}
    getStats().then(function (st) {
      var show = offline && isMobile();
      b.classList.toggle('on', show);
      b.innerHTML = show
        ? '<span class="lw-ob-ic">' + icon('wifiOff', 16) + '</span><span>You’re offline — ' + st.count + ' cached song' + (st.count === 1 ? '' : 's') + ' will still play.</span>'
        : '';
    }).catch(function () {
      b.classList.toggle('on', offline && isMobile());
    });
  }

  /* ---------------- context menu: "Cache for offline" ---------------- */

  function refreshCtxButtons() {
    document.querySelectorAll('#ctxRoot .ctx-menu [data-lw-cache]').forEach(function (btn) {
      refreshCtxButton(btn, btn.getAttribute('data-lw-cache'));
    });
  }
  function refreshCtxButton(btn, id) {
    if (!btn || !id) return;
    if (inFlight.has(id)) {
      btn.innerHTML = icon('clock') + ' Caching…';
      btn.disabled = true;
      return;
    }
    isCached(id).then(function (cached) {
      btn.disabled = false;
      btn.innerHTML = cached
        ? icon('check') + ' Remove offline copy'
        : icon('download') + ' Cache for offline';
    }).catch(function () {
      btn.disabled = false;
      btn.innerHTML = icon('download') + ' Cache for offline';
    });
  }
  function onCtxCacheClick(id, btn) {
    isCached(id).then(function (cached) {
      if (cached) {
        return removeCached(id).then(function () {
          toastSafe('Removed offline copy', 'info');
          if (typeof closeCtx === 'function') { try { closeCtx(); } catch (e) {} }
        });
      }
      btn.disabled = true;
      btn.innerHTML = icon('download') + ' Caching…';
      return cacheTrack(id, {
        onProgress: function (p) { btn.innerHTML = icon('download') + ' Caching… ' + fmtBytes(p.received); }
      }).then(function (r) {
        if (r.ok) {
          toastSafe('Saved for offline listening' + (r.size ? ' (' + fmtBytes(r.size) + ')' : ''), 'success');
        } else {
          toastSafe('Could not cache: ' + r.reason, 'error');
        }
        if (typeof closeCtx === 'function') { try { closeCtx(); } catch (e) {} }
      });
    }).catch(function (e) {
      toastSafe('Could not cache: ' + (e && e.message ? e.message : 'unknown error'), 'error');
    });
  }
  function injectCtxButton() {
    if (!isMobile()) return;
    var menu = document.querySelector('#ctxRoot .ctx-menu');
    if (!menu || menu.querySelector('[data-lw-cache]')) return;
    var dlBtn = null;
    menu.querySelectorAll('button').forEach(function (b) {
      var oc = b.getAttribute('onclick') || '';
      if (!dlBtn && oc.indexOf('downloadTrack(') !== -1) dlBtn = b;
    });
    if (!dlBtn) return;
    var m = (dlBtn.getAttribute('onclick') || '').match(/downloadTrack\('([^']+)'\)/);
    if (!m) return;
    var id = m[1];
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('data-lw-cache', id);
    btn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      onCtxCacheClick(id, btn);
    });
    dlBtn.after(btn);
    refreshCtxButton(btn, id);
  }
  function installCtxObserver() {
    var root = document.getElementById('ctxRoot');
    if (!root || !('MutationObserver' in window)) return;
    var obs = new MutationObserver(function () { injectCtxButton(); });
    obs.observe(root, { childList: true });
    injectCtxButton();
  }

  /* ---------------- Library: Offline Downloads section ---------------- */

  function onViewChanged() {
    var view = document.getElementById('view');
    if (!view) return;
    if (!view.querySelector('.lib-head')) {
      var old = document.getElementById('lwOfflineSection');
      if (old) old.remove();
      return;
    }
    if (isMobile()) {
      injectPlaylistCardButtons(view);
      ensureOfflineSection(view);
    } else {
      var sec = document.getElementById('lwOfflineSection');
      if (sec) sec.remove();
      view.querySelectorAll('[data-lw-plbtn]').forEach(function (c) {
        c.removeAttribute('data-lw-plbtn');
        var b = c.querySelector('.lw-pl-cache-btn');
        if (b) b.remove();
      });
    }
  }
  function installViewObserver() {
    var view = document.getElementById('view');
    if (!view || !('MutationObserver' in window)) return;
    var obs = new MutationObserver(function () { onViewChanged(); });
    obs.observe(view, { childList: true });
    onViewChanged();
  }
  function injectPlaylistCardButtons(view) {
    view.querySelectorAll('.card-grid .track-card[data-kind="playlist"]:not([data-lw-plbtn])').forEach(function (card) {
      var id = card.getAttribute('data-id');
      if (!id) return;
      card.setAttribute('data-lw-plbtn', '1');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'lw-pl-cache-btn';
      b.textContent = 'Cache offline';
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        onCachePlaylistClick(id, b);
      });
      card.appendChild(b);
    });
  }
  function onCachePlaylistClick(id, btn) {
    if (btn) { btn.disabled = true; btn.textContent = 'Caching…'; }
    cachePlaylist(id).then(function (r) {
      if (btn) { btn.disabled = false; btn.textContent = 'Cache offline'; }
      if (!r.ok) toastSafe('Could not cache playlist: ' + r.reason, 'error');
    }).catch(function (e) {
      if (btn) { btn.disabled = false; btn.textContent = 'Cache offline'; }
      toastSafe('Could not cache playlist: ' + (e && e.message ? e.message : 'unknown error'), 'error');
    });
  }
  function ensureOfflineSection(view) {
    if (view.querySelector('#lwOfflineSection')) return;
    var sec = document.createElement('section');
    sec.id = 'lwOfflineSection';
    sec.className = 'lw-offline-section';
    sec.setAttribute('aria-label', 'Offline downloads');
    sec.addEventListener('click', onSectionClick);
    view.appendChild(sec);
    renderOfflineSection();
  }
  function onSectionClick(ev) {
    var t = ev.target.closest('[data-lw-play], [data-lw-del], [data-lw-pl], [data-lw-clear]');
    if (!t) return;
    ev.stopPropagation();
    if (t.hasAttribute('data-lw-play')) {
      var id = t.getAttribute('data-lw-play');
      var meta = cachedMeta.get(String(id));
      if (!meta) return;
      if (typeof playTrackById === 'function') { try { playTrackById(id); return; } catch (e) {} }
      if (typeof playTrack === 'function') { try { playTrack(meta); } catch (e) {} }
    } else if (t.hasAttribute('data-lw-del')) {
      var delId = t.getAttribute('data-lw-del');
      removeCached(delId).then(function () { toastSafe('Removed offline copy', 'info'); });
    } else if (t.hasAttribute('data-lw-pl')) {
      var plId = t.getAttribute('data-lw-pl');
      t.disabled = true;
      cachePlaylist(plId).then(function () { /* toasts + refresh handled by cachePlaylist */ });
    } else if (t.hasAttribute('data-lw-clear')) {
      if (t.getAttribute('data-armed') === '1') {
        t.removeAttribute('data-armed');
        t.textContent = 'Delete all offline songs';
        clearAll().then(function (n) { toastSafe(n ? ('Removed ' + n + ' offline song' + (n === 1 ? '' : 's')) : 'Nothing to remove', 'info'); });
      } else {
        t.setAttribute('data-armed', '1');
        t.textContent = 'Tap again to confirm delete';
        setTimeout(function () {
          if (t.isConnected && t.getAttribute('data-armed') === '1') {
            t.removeAttribute('data-armed');
            t.textContent = 'Delete all offline songs';
          }
        }, 3000);
      }
    }
  }
  function renderJob() {
    var box = document.getElementById('lwOfflineJob');
    if (!box) return;
    var job = currentJob;
    var html = '';
    if (job) {
      var pct = job.total ? Math.round((job.done / job.total) * 100) : 0;
      html = '<div class="lw-job"><div class="lw-job-top"><span>Caching ' + escHtml(job.label) + '…</span><span>' + job.done + '/' + job.total + '</span></div>' +
        '<div class="lw-job-bar"><div class="lw-job-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="lw-job-sub">' + job.cached + ' cached' + (job.skipped ? ' • ' + job.skipped + ' already offline' : '') + (job.failed.length ? ' • ' + job.failed.length + ' failed' : '') + '</div></div>';
    } else if (lastJobResult) {
      var r = lastJobResult;
      html = '<div class="lw-job lw-job-done"><div class="lw-job-top"><span>' + escHtml('Playlist cache finished') + '</span><span>' + r.cached + '/' + r.total + '</span></div>' +
        '<div class="lw-job-sub">' + r.cached + ' new • ' + r.skipped + ' already offline' +
        (r.failed.length ? ' • ' + r.failed.length + ' failed: ' + escHtml(r.failed.slice(0, 3).map(function (f) { return f.name; }).join(', ')) + (r.failed.length > 3 ? '…' : '') : ' • nothing failed') + '</div></div>';
    }
    box.innerHTML = html;
  }
  function refreshSection() { renderOfflineSection(); }
  function renderOfflineSection() {
    var sec = document.getElementById('lwOfflineSection');
    if (!sec) return;
    if (dbError) {
      sec.innerHTML = '<div class="lw-off-head"><h2>Offline Downloads</h2></div>' +
        '<p class="lw-off-sub">Offline cache is unavailable in this browser: ' + escHtml(dbError.message || 'IndexedDB error') + '</p>';
      return;
    }
    Promise.all([getStats(), listCached()]).then(function (res) {
      var st = res[0];
      var list = res[1];
      if (!document.getElementById('lwOfflineSection')) return;
      var pct = st.cap ? Math.min(100, Math.round((st.bytes / st.cap) * 100)) : 0;
      var st0 = gState();
      var playlists = (st0 && st0.playlists) || [];
      var html = '<div class="lw-off-head"><h2>Offline Downloads</h2>' +
        '<span class="lw-off-count">' + st.count + ' song' + (st.count === 1 ? '' : 's') + ' • ' + fmtBytes(st.bytes) + '</span></div>' +
        '<p class="lw-off-sub">Songs saved on this device keep playing with no connection. Songs you only streamed are not offline.</p>' +
        '<div class="lw-storage"><div class="lw-storage-bar"><div class="lw-storage-fill" style="width:' + pct + '%"></div></div>' +
        '<div class="lw-storage-sub">' + fmtBytes(st.bytes) + ' of ' + fmtBytes(st.cap) + ' used</div></div>' +
        '<div id="lwOfflineJob"></div>';
      if (list.length) {
        html += '<div class="lw-off-list">' + list.map(function (m) {
          var img = m.image ? escHtml(m.image) : phImg();
          return '<div class="lw-off-row" data-lw-play="' + escHtml(m.id) + '" role="button" tabindex="0">' +
            '<img class="lw-off-cover" src="' + img + '" alt="" width="48" height="48" loading="lazy" onerror="this.onerror=null;this.src=\'' + phImg() + '\'">' +
            '<span class="lw-off-meta"><span class="lw-off-name">' + escHtml(m.name) + '</span>' +
            '<span class="lw-off-artist">' + escHtml(m.artist) + ' • ' + fmtBytes(m.size) + ' • ' + escHtml(m.quality || '') + '</span></span>' +
            '<span class="lw-off-right"><span class="lw-off-date">' + escHtml(new Date(m.addedAt || Date.now()).toLocaleDateString([], { month: 'short', day: 'numeric' })) + '</span>' +
            '<button type="button" class="lw-off-del" data-lw-del="' + escHtml(m.id) + '" aria-label="Remove offline copy">' + icon('trash', 16) + '</button></span></div>';
        }).join('') + '</div>';
      } else {
        html += '<p class="lw-off-empty">No offline songs yet. Open any track menu and tap “Cache for offline”.</p>';
      }
      if (playlists.length) {
        html += '<div class="lw-off-pl"><div class="lw-off-pl-title">Cache a playlist</div>' + playlists.map(function (p) {
          var total = (p.songs || []).length;
          var have = (p.songs || []).filter(function (s) { return s && cachedMeta.has(String(s.id)); }).length;
          return '<div class="lw-off-pl-row"><span class="lw-off-pl-meta"><span class="lw-off-pl-name">' + escHtml(p.name) + '</span>' +
            '<span class="lw-off-pl-sub">' + total + ' song' + (total === 1 ? '' : 's') + ' • ' + have + ' offline</span></span>' +
            '<button type="button" class="lw-pl-btn" data-lw-pl="' + escHtml(p.id) + '"' + (total === 0 ? ' disabled' : '') + '>' + (have === total && total > 0 ? 'All offline' : 'Cache') + '</button></div>';
        }).join('') + '</div>';
      }
      if (list.length) {
        html += '<button type="button" class="lw-off-clear" data-lw-clear>Delete all offline songs</button>';
      }
      sec.innerHTML = html;
      renderJob();
    }).catch(function () {
      sec.innerHTML = '<div class="lw-off-head"><h2>Offline Downloads</h2></div><p class="lw-off-sub">Could not read the offline cache.</p>';
    });
  }

  /* ---------------- init ---------------- */

  function init() {
    if (initialized) return;
    initialized = true;
    ensureBanner();
    window.addEventListener('online', updateBanner);
    window.addEventListener('offline', updateBanner);
    readyPromise = openDB().then(function () { return loadIndex(); }).then(function () {
      updateBanner();
      refreshSection();
    }).catch(function (e) {
      dbError = e;
      updateBanner();
      refreshSection();
    });
    var tryWrap = function () {
      if (wrapPlayTrack()) return;
      if (++wrapTries < 10) setTimeout(tryWrap, 500);
    };
    tryWrap();
    installCtxObserver();
    installViewObserver();
    if (window.matchMedia) {
      try {
        window.matchMedia(MOBILE_MQ).addEventListener('change', function () {
          onViewChanged();
          updateBanner();
        });
      } catch (e) {}
    }
  }

  window.LWOffline = {
    init: init,
    isCached: isCached,
    cacheTrack: cacheTrack,
    removeCached: removeCached,
    listCached: listCached,
    getCachedUrl: getCachedUrl,
    cachePlaylist: cachePlaylist,
    getStats: getStats,
    clearAll: clearAll,
    renderOfflineSection: renderOfflineSection,
    updateBanner: updateBanner,
    DB_NAME: DB_NAME,
    MAX_BYTES: MAX_BYTES
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
