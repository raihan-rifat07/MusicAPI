/* MusicAPI — frontend. Apple Music-style shell,
   music from the app's own JioSaavn backend, MSM search splash animation. */
'use strict';

/* ---------------- icons (lucide-style, stroke) ---------------- */
const IC = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-6h6v6"/>',
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  radio: '<circle cx="12" cy="12" r="2"/><path d="M4.93 19.07a10 10 0 0 1 0-14.14"/><path d="M7.76 16.24a6 6 0 0 1 0-8.49"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  disc: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="2"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  drive: '<line x1="22" y1="12" x2="2" y2="12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/><line x1="6" y1="16" x2="6.01" y2="16"/><line x1="10" y1="16" x2="10.01" y2="16"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  listMusic: '<path d="M21 15V6"/><path d="M18.5 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/><path d="M12 12H3"/><path d="M16 6H3"/><path d="M12 18H3"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="2" y1="14" x2="6" y2="14"/><line x1="10" y1="8" x2="14" y2="8"/><line x1="18" y1="16" x2="22" y2="16"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  sparkles: '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>',
  play: '<polygon points="6 3 20 12 6 21 6 3" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6" y="4" width="4" height="16" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" fill="currentColor" stroke="none"/>',
  prev: '<polygon points="19 20 9 12 19 4 19 20" fill="currentColor" stroke="none"/><line x1="5" y1="19" x2="5" y2="5" stroke-width="2.5"/>',
  next: '<polygon points="5 4 15 12 5 20 5 4" fill="currentColor" stroke="none"/><line x1="19" y1="5" x2="19" y2="19" stroke-width="2.5"/>',
  shuffle: '<path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.6-8.6c.8-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4"/><path d="M2 6h1.9c1.5 0 2.9.9 3.6 2.2"/><path d="M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/><path d="m18 14 4 4-4 4"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  repeat1: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/><path d="M11 10h1v4"/>',
  volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  volumeX: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>',
  quote: '<path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/>',
  queue: '<path d="M21 15V6"/><path d="M18.5 18a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"/><path d="M12 12H3"/><path d="M16 6H3"/><path d="M12 18H3"/>',
  expand: '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/>',
  chevL: '<path d="m15 18-6-6 6-6"/>',
  chevR: '<path d="m9 18 6-6-6-6"/>',
  chevD: '<path d="m6 9 6 6 6-6"/>',
  chevU: '<path d="m18 15-6-6-6 6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  panelLClose: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><path d="M9 3v18"/><path d="m16 15-3-3 3-3"/>',
  panelLOpen: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/>',
  more: '<circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="19" cy="12" r="1" fill="currentColor"/><circle cx="5" cy="12" r="1" fill="currentColor"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  grid: '<rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/>',
  box3d: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
  minimize: '<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
};
function ic(name, size = 16, sw = 2) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[name] || ''}</svg>`;
}

/* ---------------- helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTime = (s) => { s = Math.max(0, Math.round(Number(s) || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const fmtDur = (d) => { const n = parseInt(d, 10); return Number.isFinite(n) && n > 0 ? fmtTime(n) : '—'; };
const PH = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FA2D48"/><stop offset="1" stop-color="#1C1C1E"/></linearGradient></defs><rect width="500" height="500" fill="url(#g)"/><text x="250" y="290" font-size="180" text-anchor="middle" fill="rgba(255,255,255,0.75)" font-family="sans-serif">♪</text></svg>');
function imgUrl(t) { const u = (t && (t.image || t.cover)) || ''; return (u && u !== '/static/default-album.png' && !u.includes('default-album')) ? u : PH; }
function imgTag(t, cls = '') { return `<img src="${esc(imgUrl(t))}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${PH}'" class="${cls}">`; }
async function api(path) {
  const r = await fetch(path);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
/* Sileo toasts: every call gets a unique id (the lib defaults all toasts to
   'sileo-default', which would replace instead of stack). 'msg — detail'
   splits into title + expanding description. Falls back to the old DOM
   toast if the lib failed to load. */
let toastSeq = 0;
function toast(msg, type = 'info') {
  if (window.sileo) {
    const kind = type === 'success' ? 'success' : type === 'error' ? 'error' : type === 'warning' ? 'warning' : 'info';
    const parts = String(msg).split(' — ');
    const opts = { title: parts[0], id: 'toast-' + (++toastSeq) + '-' + Date.now() };
    if (parts.length > 1) opts.description = parts.slice(1).join(' — ');
    window.sileo[kind](opts);
    return;
  }
  const w = $('#toastWrap');
  const el = document.createElement('div');
  el.className = 'toast liquid-glass';
  el.textContent = msg;
  w.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 300ms'; setTimeout(() => el.remove(), 320); }, 2600);
}
const store = {
  get(k, d) { try { const v = localStorage.getItem('wf_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('wf_' + k, JSON.stringify(v)); } catch { } },
};

/* ---------------- state ---------------- */
const state = {
  route: { type: 'home' },
  history: [], hIndex: -1,
  home: null, homeLoading: false,
  search: { q: '', filter: 'all', results: null, loading: false },
  libraryTab: 'Recently Added',
  coverMode: 'flow',
  localSongs: [],
  favorites: new Set(store.get('favorites', [])),
  playlists: store.get('playlists', []), // {id, name, songs: [track]}
  historyList: store.get('history', []), // {track, at}
  settings: Object.assign({ theme: 'dark', quality: '320kbps', volume: 80, autoplay: true }, store.get('settings', {})),
  eq: Object.assign({ on: false, preset: 'Flat', gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }, store.get('eq', {})),
  viz: (() => { const v = store.get('viz', 'classic'); return ['classic', 'bars', 'particles', 'starfield', 'scope'].includes(v) ? v : 'classic'; })(),
  npOpen: false,
  sidecar: null, // 'lyrics' | 'queue' | null
  scTab: 'lyrics',
  playing: null, // track
  isPlaying: false,
  shuffle: false,
  repeat: 'off', // off | all | one
  queue: { user: [], context: [], auto: [], index: -1, current: null },
  lyrics: null, // {synced: [{t,text}], plain}
  lyricsLoading: false,
  discoverCache: null,
};
const audio = $('#audio');
audio.volume = state.settings.volume / 100;

function saveFavs() { store.set('favorites', [...state.favorites]); }
function savePlaylists() { store.set('playlists', state.playlists); }
function saveHistory() { store.set('history', state.historyList.slice(0, 200)); }
function saveSettings() { store.set('settings', state.settings); }

/* track normalization — local files + API tracks share this shape */
function normTrack(t) {
  return {
    id: String(t.id || ''),
    name: t.name || t.title || 'Unknown Song',
    artist: t.artist || t.artists || 'Unknown Artist',
    album: t.album || (t.albumName) || '',
    albumId: t.albumId || (t.album && t.album.id) || '',
    artistId: t.artistId || '',
    image: imgUrl(t),
    duration: t.duration || 0,
    play_url: t.play_url || t.url || '',
    downloadUrls: t.downloadUrls || [],
    local: !!t.local,
    localUrl: t.localUrl || '',
  };
}
function artistNames(t) { return String(t.artist || '').split(',').map((s) => s.trim()).filter(Boolean); }

/* ---------------- audio engine: EQ (10-band SVF-style peaking) + analyser ---------------- */
const EQ_FREQS = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
const EQ_PRESETS = {
  'Flat': [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  'Bass Boost': [6, 5, 4, 2, 0, 0, 0, 0, 0, 0],
  'Treble': [0, 0, 0, 0, 0, 1, 2, 4, 5, 6],
  'Vocal': [-2, -1, 0, 1, 3, 4, 3, 1, 0, -1],
  'Rock': [4, 3, 2, 0, -1, 1, 3, 4, 4, 3],
  'Pop': [2, 3, 3, 2, 0, 0, 1, 2, 3, 3],
  'Jazz': [3, 2, 1, 1, 0, 0, 1, 2, 3, 4],
  'Lo-Fi': [4, 3, 2, 1, 0, -1, -2, -3, -4, -5],
};
let actx = null, eqNodes = [], analyser = null, audioSrc = null, eqReady = false;
function ensureAudioGraph() {
  if (eqReady) return true;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    audioSrc = actx.createMediaElementSource(audio);
    let node = audioSrc;
    eqNodes = EQ_FREQS.map((f) => {
      const b = actx.createBiquadFilter();
      b.type = 'peaking'; b.frequency.value = f; b.Q.value = 1.1; b.gain.value = 0;
      node.connect(b); node = b; return b;
    });
    analyser = actx.createAnalyser();
    analyser.fftSize = 256; analyser.smoothingTimeConstant = 0.82;
    node.connect(analyser);
    analyser.connect(actx.destination);
    eqReady = true;
    applyEq();
    return true;
  } catch (e) { console.warn('WebAudio unavailable', e); return false; }
}
function applyEq() {
  if (!eqReady) return;
  const gains = state.eq.on ? state.eq.gains : EQ_PRESETS.Flat;
  eqNodes.forEach((b, i) => { try { b.gain.setTargetAtTime(gains[i], actx.currentTime, 0.02); } catch { } });
}
function analyserData() {
  if (!analyser) return null;
  const arr = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(arr);
  return arr;
}

/* seeded 68-bar audio buckets, one per seekbar segment */
const seekCache = {};
function seekBuckets(track) {
  const key = track ? track.id || track.name : 'empty';
  if (seekCache[key]) return seekCache[key];
  let h = 2166136261;
  const s = String(key);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  const bars = [];
  let prev = 0.5;
  for (let i = 0; i < 68; i++) {
    h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); h ^= h >>> 16;
    const r = (h >>> 0) / 4294967295;
    const v = Math.min(1, Math.max(0.12, prev * 0.55 + r * 0.6));
    bars.push(v); prev = v;
  }
  seekCache[key] = bars;
  return bars;
}
function drawSeek(canvas, track, progress, live = false) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth, hgt = canvas.clientHeight;
  if (!w || !hgt) return;
  if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = hgt * dpr; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, hgt);
  const bars = seekBuckets(track);
  const gap = 2, bw = (w - gap * (bars.length - 1)) / bars.length;
  let liveBars = null;
  if (live && state.isPlaying) {
    const data = analyserData();
    if (data) {
      liveBars = [];
      for (let i = 0; i < 68; i++) {
        const idx = Math.floor(Math.pow(i / 68, 1.6) * (data.length * 0.72));
        liveBars.push(0.15 + (data[idx] / 255) * 0.85);
      }
    }
  }
  bars.forEach((v, i) => {
    const x = i * (bw + gap);
    const val = liveBars ? (v * 0.35 + liveBars[i] * 0.65) : v;
    const bh = Math.max(2, val * (hgt - 4));
    const y = (hgt - bh) / 2;
    const played = (i / bars.length) <= progress;
    ctx.fillStyle = played ? '#FA2D48' : 'rgba(255,255,255,0.32)';
    ctx.beginPath();
    ctx.roundRect(x, y, bw, bh, bw / 2);
    ctx.fill();
  });
  // playhead
  const px = progress * w;
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.roundRect(Math.min(px - 1, w - 2), 2, 2, hgt - 4, 1); ctx.fill();
}
function drawAllSeeks() {
  const t = state.playing;
  const dur = audio.duration || parseFloat(t?.duration) || 0;
  const p = dur ? (audio.currentTime || 0) / dur : 0;
  const live = state.npOpen;
  drawSeek($('#audioCanvas'), t, p, false);
  if (state.npOpen) drawSeek($('#npAudioCanvas'), t, p, live);
}

/* ---------------- player ---------------- */
function pickUrl(track) {
  if (track.local) return track.localUrl;
  const q = state.settings.quality;
  const urls = (track.downloadUrls || []).slice().sort((a, b) => parseInt(a.quality) - parseInt(b.quality));
  const hit = urls.find((u) => String(u.quality).includes(String(parseInt(q))));
  if (hit) return hit.url;
  return track.play_url || (urls.length ? urls[urls.length - 1].url : '');
}
async function playTrack(track, contextList = null, index = -1) {
  track = normTrack(track);
  if (!track.play_url && !track.local) {
    try {
      const full = await api('/api/songs/' + encodeURIComponent(track.id));
      track = normTrack(full);
    } catch { }
  }
  const url = pickUrl(track);
  if (!url) { toast('No stream available for this track', 'error'); return; }
  if (contextList && contextList.length) {
    state.queue.context = contextList.map(normTrack);
    state.queue.index = index >= 0 ? index : state.queue.context.findIndex((t) => t.id === track.id);
    state.queue.auto = [];
  }
  state.queue.current = track;
  state.playing = track;
  state.lyrics = null;
  ensureAudioGraph();
  if (actx && actx.state === 'suspended') actx.resume();
  audio.src = url;
  audio.play().catch((e) => { console.warn('play failed', e); toast('Playback blocked — tap play again', 'warning'); });
  recordHistory(track);
  loadLyrics(track);
  updatePlayerUI();
  if (state.npOpen) renderNowPlaying();
  if (state.sidecar) renderSidecar();
}
function recordHistory(track) {
  state.historyList = state.historyList.filter((h) => h.track.id !== track.id);
  state.historyList.unshift({ track: normTrack(track), at: Date.now() });
  state.historyList = state.historyList.slice(0, 200);
  saveHistory();
  renderSidebarCounts();
}
function togglePlay() {
  if (!state.playing) {
    const first = state.queue.context[0] || state.historyList[0]?.track;
    if (first) playTrack(first, state.queue.context.length ? state.queue.context : null, 0);
    return;
  }
  if (audio.paused) audio.play().catch(() => { });
  else audio.pause();
}
function nextTrack(auto = false) {
  const q = state.queue;
  if (state.repeat === 'one' && auto) { audio.currentTime = 0; audio.play(); return; }
  if (q.user.length) { const t = q.user.shift(); playTrack(t); updateQueueUI(); return; }
  if (q.index >= 0 && q.index < q.context.length - 1) { q.index++; playTrack(q.context[q.index]); return; }
  if (q.auto.length) { const t = q.auto.shift(); q.context.push(t); q.index = q.context.length - 1; playTrack(t); return; }
  if (state.repeat === 'all' && q.context.length) { q.index = 0; playTrack(q.context[0]); return; }
  if (state.playing && state.settings.autoplay) {
    loadAutoplay(state.playing).then((list) => {
      if (list.length) { q.auto = list; const t = q.auto.shift(); q.context.push(t); q.index = q.context.length - 1; playTrack(t); }
      else if (q.context.length) { q.index = 0; playTrack(q.context[0]); }
    });
    return;
  }
  if (q.context.length) { q.index = 0; playTrack(q.context[0]); }
}
function prevTrack() {
  if (audio.currentTime > 3) { audio.currentTime = 0; return; }
  const q = state.queue;
  if (q.index > 0) { q.index--; playTrack(q.context[q.index]); }
  else if (q.context.length) { q.index = q.context.length - 1; playTrack(q.context[q.index]); }
}
async function loadAutoplay(track) {
  try {
    const recs = await api('/api/recommendations/' + encodeURIComponent(track.id));
    const list = (Array.isArray(recs) ? recs : []).filter((t) => t.id !== track.id).map(normTrack);
    return list;
  } catch { return []; }
}
async function loadLyrics(track) {
  state.lyricsLoading = true;
  try {
    const artist = artistNames(track)[0] || track.artist;
    const d = await api('/api/lyrics?artist=' + encodeURIComponent(artist) + '&title=' + encodeURIComponent(track.name));
    state.lyrics = d.success ? d : null;
  } catch { state.lyrics = null; }
  state.lyricsLoading = false;
  if (state.sidecar === 'lyrics') renderSidecar();
  if (state.npOpen) renderNpLyrics();
}

/* audio events */
audio.addEventListener('play', () => { state.isPlaying = true; updatePlayButtons(); });
audio.addEventListener('pause', () => { state.isPlaying = false; updatePlayButtons(); });
audio.addEventListener('ended', () => nextTrack(true));
audio.addEventListener('loadedmetadata', () => { updateTimeUI(); drawAllSeeks(); });
audio.addEventListener('timeupdate', () => { updateTimeUI(); drawAllSeeks(); syncLyrics(); });
audio.addEventListener('error', () => { if (audio.src) toast('Stream failed — try another track', 'error'); });
setInterval(() => { if (state.isPlaying) drawAllSeeks(); }, 250);

function updateTimeUI() {
  const dur = audio.duration || parseFloat(state.playing?.duration) || 0;
  const cur = audio.currentTime || 0;
  $('#tCur').textContent = fmtTime(cur);
  $('#tDur').textContent = fmtTime(dur);
  if (state.npOpen) { $('#npCur').textContent = fmtTime(cur); $('#npDur').textContent = fmtTime(dur); }
}
function updatePlayButtons() {
  const playIco = state.isPlaying ? ic('pause', 15) : ic('play', 15);
  $('#btnPlay').innerHTML = playIco;
  const np = $('#npPlay'); if (np) np.innerHTML = state.isPlaying ? ic('pause', 24) : ic('play', 24);
  $$('.tt-row.playing .tt-num').forEach((el) => { el.innerHTML = state.isPlaying ? '<span class="eq-bars"><i></i><i></i><i></i></span>' : ic('play', 12); });
  $$('.card-playing').forEach((el) => { el.classList.toggle('is-playing', state.isPlaying); });
}
function qualityLabel() {
  const q = state.settings.quality;
  return q === '320kbps' ? '320kbps AAC' : q === '160kbps' ? '160kbps AAC' : q;
}
function updatePlayerUI() {
  const t = state.playing;
  const art = $('#pdArt');
  if (t) {
    art.innerHTML = `<img src="${esc(imgUrl(t))}" alt="" onerror="this.onerror=null;this.src='${PH}'">`;
    $('#pdTitle').textContent = t.name;
    const sub = $('#pdSub');
    sub.innerHTML = '';
    const a = document.createElement('a');
    a.href = 'javascript:void(0)';
    a.textContent = t.artist;
    a.onclick = (e) => { e.stopPropagation(); openArtistByName(t.artist); };
    sub.appendChild(a);
    sub.appendChild(document.createTextNode(t.album ? ' • ' + t.album : ''));
    const q = $('#pdQuality'); q.style.display = ''; q.textContent = qualityLabel();
    const heart = $('#pdHeart');
    heart.innerHTML = ic('heart', 16);
    heart.classList.toggle('liked', state.favorites.has(t.id));
    $('#pdTrack').style.cursor = 'pointer';
  } else {
    art.innerHTML = '<div class="ph">' + ic('music', 22) + '</div>';
    $('#pdTitle').textContent = 'Nothing playing';
    $('#pdSub').textContent = 'Pick a song to start listening';
    $('#pdQuality').style.display = 'none';
    $('#pdHeart').innerHTML = ic('heart', 16);
    $('#pdHeart').classList.remove('liked');
  }
  $('#btnShuffle').classList.toggle('on', state.shuffle);
  const rep = $('#btnRepeat');
  rep.classList.toggle('on', state.repeat !== 'off');
  rep.innerHTML = state.repeat === 'one' ? ic('repeat1', 16) : ic('repeat', 16);
  updateTimeUI(); updatePlayButtons(); drawAllSeeks();
  if (state.npOpen) syncNpMeta();
}
function syncNpMeta() {
  const t = state.playing; if (!t) return;
  $('#npTitle').textContent = t.name;
  const sub = $('#npSub');
  sub.innerHTML = '';
  const a = document.createElement('a');
  a.href = 'javascript:void(0)'; a.textContent = t.artist;
  a.onclick = () => { closeNowPlaying(); openArtistByName(t.artist); };
  sub.appendChild(a);
  sub.appendChild(document.createTextNode(t.album ? ' • ' + t.album : ''));
  const q = $('#npQuality'); q.style.display = ''; q.textContent = qualityLabel();
  const heart = $('#npHeart');
  heart.innerHTML = ic('heart', 18);
  heart.classList.toggle('liked', state.favorites.has(t.id));
  $('#npHeart').classList.toggle('liked', state.favorites.has(t.id));
  $('#npShuffle').classList.toggle('on', state.shuffle);
  const r = $('#npRepeat'); r.classList.toggle('on', state.repeat !== 'off');
  r.innerHTML = state.repeat === 'one' ? ic('repeat1', 20) : ic('repeat', 20);
  const art = $('#npArt');
  const old = art.querySelector('img'); if (old) old.remove();
  const img = document.createElement('img');
  img.src = imgUrl(t); img.alt = '';
  img.onerror = function () { this.onerror = null; this.src = PH; };
  art.prepend(img);
  $('#npBlurBg').style.backgroundImage = `url("${imgUrl(t)}")`;
  $('#npPlay').innerHTML = state.isPlaying ? ic('pause', 24) : ic('play', 24);
}

/* ---------------- navigation / router ---------------- */
function navigate(route, push = true) {
  state.route = route;
  if (push) {
    state.history = state.history.slice(0, state.hIndex + 1);
    state.history.push(route);
    state.hIndex = state.history.length - 1;
  }
  $('#btnBack').disabled = state.hIndex <= 0;
  $('#btnForward').disabled = state.hIndex >= state.history.length - 1;
  renderView();
  $('#main').scrollTop = 0;
  markNav();
}
function goBack() { if (state.hIndex > 0) { state.hIndex--; state.route = state.history[state.hIndex]; $('#btnBack').disabled = state.hIndex <= 0; $('#btnForward').disabled = false; renderView(); $('#main').scrollTop = 0; markNav(); } }
function goForward() { if (state.hIndex < state.history.length - 1) { state.hIndex++; state.route = state.history[state.hIndex]; $('#btnForward').disabled = state.hIndex >= state.history.length - 1; $('#btnBack').disabled = false; renderView(); $('#main').scrollTop = 0; markNav(); } }
function markNav() {
  const r = state.route;
  $$('.nav-item[data-nav]').forEach((el) => {
    const nav = el.dataset.nav, sub = el.dataset.sub;
    let on = false;
    if (r.type === 'tab') {
      if (nav === 'home' && r.tab === 'home') on = true;
      if (nav === 'explore' && r.tab === 'explore') on = true;
      if (nav === 'radio' && r.tab === 'radio') on = true;
      if (nav === 'library' && r.tab === 'library' && (!sub || r.sub === sub || (sub === 'CoverFlow' && (r.sub === 'CoverFlow' || r.sub === 'Albums')))) on = true;
      if (nav === 'replay' && r.tab === 'replay') on = true;
      if (nav === 'equalizer' && r.tab === 'equalizer') on = true;
      if (nav === 'settings' && r.tab === 'settings') on = true;
    }
    if (r.type === 'release' && nav === 'library' && sub === 'Playlists') on = true;
    el.classList.toggle('active', on);
  });
  const titles = { home: 'Home', explore: 'Explore', radio: 'Radio & Party', library: 'Your Library', search: 'Search', replay: '2026 Replay', equalizer: 'Equalizer & DSP', settings: 'Settings' };
  $('#tbTitle').textContent = r.type === 'tab' ? (titles[r.tab] || 'MusicAPI') : (r.type === 'release' ? (r.kind === 'album' ? 'Album' : 'Playlist') : r.type === 'artist' ? 'Artist' : 'MusicAPI');
}
function openArtistByName(name) {
  const first = (name || '').split(',')[0].trim();
  if (!first) return;
  navigate({ type: 'search', q: first, filter: 'artists' });
  doSearch(first, 'artists');
}

/* ---------------- shared renderers ---------------- */
function trackRow(t, i, ctx) {
  const playing = state.playing && state.playing.id === t.id;
  const liked = state.favorites.has(t.id);
  return `<tr class="tt-row ${playing ? 'playing' : ''}" data-id="${esc(t.id)}" data-idx="${i}">
    <td class="tt-num">${playing ? (state.isPlaying ? '<span class="eq-bars"><i></i><i></i><i></i></span>' : ic('play', 12)) : (i + 1)}</td>
    <td class="tt-art"><img src="${esc(imgUrl(t))}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${PH}'"></td>
    <td class="tt-title" style="max-width:280px"><span>${esc(t.name)}</span></td>
    <td class="tt-artist" style="max-width:180px"><a href="javascript:void(0)" data-artist="${esc(t.artist)}">${esc(t.artist)}</a></td>
    <td class="tt-album" style="max-width:180px"><a href="javascript:void(0)" data-album="${esc(t.albumId || '')}" data-albumname="${esc(t.album)}">${esc(t.album || '')}</a></td>
    <td class="tt-dur">${fmtDur(t.duration)}</td>
    <td class="tt-heart"><button data-like="${esc(t.id)}" aria-label="Favorite">${ic('heart', 15)}</button></td>
    <td class="tt-more"><button data-more="${esc(t.id)}" aria-label="More">${ic('more', 16)}</button></td>
  </tr>`;
}
function trackTable(tracks, ctx) {
  if (!tracks.length) return '<div class="empty"><div class="big">No tracks here yet</div>Play something and it will show up.</div>';
  const rows = tracks.map((t, i) => trackRow(normTrack(t), i, ctx)).join('');
  return `<table class="track-table"><thead><tr><th>#</th><th></th><th>Title</th><th>Artist</th><th>Album</th><th style="text-align:right">Time</th><th></th><th></th></tr></thead><tbody>${rows}</tbody></table>`;
}
function card(item, kind) {
  const t = normTrack(item);
  const round = kind === 'artist';
  const name = item.name || t.name;
  const sub = kind === 'artist' ? (item.followers ? item.followers + ' followers' : 'Artist') : (t.artist || item.artist || '');
  return `<div class="card" data-kind="${kind}" data-id="${esc(item.id)}">
    <div class="art ${round ? 'round' : ''}">${imgTag(item)}
      <button class="card-play" data-play="${esc(item.id)}" data-kind="${kind}" aria-label="Play">${ic('play', 15)}</button>
    </div>
    <div class="t">${esc(name)}</div>
    <div class="s">${esc(sub)}</div>
  </div>`;
}
function shelf(title, sub, itemsHtml, key) {
  return `<section class="shelf"><div class="shelf-head"><div><h2>${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>
    <div class="shelf-nav"><button data-shelf="${esc(key)}" data-dir="-1" aria-label="Previous">${ic('chevL', 15)}</button><button data-shelf="${esc(key)}" data-dir="1" aria-label="Next">${ic('chevR', 15)}</button></div></div>
    <div class="shelf-row" id="shelf-${esc(key)}">${itemsHtml}</div></section>`;
}
function bindTableEvents(root, tracks) {
  const list = tracks.map(normTrack);
  $$('tr.tt-row', root).forEach((row) => {
    row.addEventListener('click', (e) => {
      const like = e.target.closest('[data-like]');
      const more = e.target.closest('[data-more]');
      const artist = e.target.closest('[data-artist]');
      const album = e.target.closest('[data-album]');
      if (like) { e.stopPropagation(); toggleFavorite(list[+row.dataset.idx]); return; }
      if (more) { e.stopPropagation(); openCtxMenu(e.clientX, e.clientY, list[+row.dataset.idx], list); return; }
      if (artist) { e.stopPropagation(); openArtistByName(artist.dataset.artist); return; }
      if (album && album.dataset.album) { e.stopPropagation(); navigate({ type: 'release', kind: 'album', id: album.dataset.album }); return; }
      playTrack(list[+row.dataset.idx], list, +row.dataset.idx);
    });
    row.addEventListener('contextmenu', (e) => { e.preventDefault(); openCtxMenu(e.clientX, e.clientY, list[+row.dataset.idx], list); });
  });
}
function bindCardEvents(root) {
  $$('.card', root).forEach((el) => {
    el.addEventListener('click', (e) => {
      const playBtn = e.target.closest('[data-play]');
      const kind = el.dataset.kind, id = el.dataset.id;
      if (playBtn) { e.stopPropagation(); playCard(kind, id, el); return; }
      if (kind === 'album') navigate({ type: 'release', kind: 'album', id });
      else if (kind === 'playlist') navigate({ type: 'release', kind: 'playlist', id });
      else if (kind === 'artist') navigate({ type: 'artist', id });
      else if (kind === 'song') { const t = findTrackById(id); if (t) playTrack(t); }
    });
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const kind = el.dataset.kind, id = el.dataset.id;
      if (kind === 'song') { const t = findTrackById(id); if (t) openCtxMenu(e.clientX, e.clientY, t, null); }
    });
  });
}
const trackIndex = {};
function indexTracks(list) { (list || []).forEach((t) => { const n = normTrack(t); trackIndex[n.id] = n; }); }
function findTrackById(id) { return trackIndex[id] || null; }
async function playCard(kind, id, el) {
  if (kind === 'song') { const t = findTrackById(id); if (t) playTrack(t); return; }
  try {
    if (kind === 'album') {
      const tracks = (await api('/api/albums/' + encodeURIComponent(id))).map(normTrack);
      indexTracks(tracks);
      if (tracks.length) playTrack(tracks[0], tracks, 0);
    } else if (kind === 'playlist') {
      const tracks = (await api('/api/playlists/' + encodeURIComponent(id))).map(normTrack);
      indexTracks(tracks);
      if (tracks.length) playTrack(tracks[0], tracks, 0);
    } else if (kind === 'artist') {
      const d = await api('/api/artists/' + encodeURIComponent(id));
      const tracks = (d.top_songs || d.topSongs || []).map(normTrack);
      indexTracks(tracks);
      if (tracks.length) playTrack(tracks[0], tracks, 0);
    }
  } catch { toast('Could not load that', 'error'); }
}

/* ---------------- views ---------------- */
const view = $('#view');
function renderView() {
  const r = state.route;
  closeCtxMenu();
  if (r.type === 'tab') {
    if (r.tab === 'home') return renderHome();
    if (r.tab === 'explore') return renderExplore();
    if (r.tab === 'search') return renderSearch();
    if (r.tab === 'library') return renderLibrary(r.sub || 'Recently Added');
    if (r.tab === 'radio') return renderRadio();
    if (r.tab === 'replay') return renderReplay();
    if (r.tab === 'equalizer') return openEqModal(), renderHome();
    if (r.tab === 'settings') return openSettingsModal(), renderHome();
  }
  if (r.type === 'release') return renderRelease(r.kind, r.id);
  if (r.type === 'artist') return renderArtist(r.id);
  renderHome();
}

async function loadHome() {
  if (state.home) return state.home;
  if (state.homeLoading) return null;
  state.homeLoading = true;
  try {
    state.home = await api('/api/discover');
    return state.home;
  } catch (e) { console.warn(e); return null; }
  finally { state.homeLoading = false; }
}
const MOODS = ['ALL', 'Energize', 'Relax', 'Workout', 'Commute', 'Focus'];
let homeChip = 'ALL';
async function renderHome() {
  view.innerHTML = `<div class="loading"><span class="spinner"></span>Loading your music…</div>`;
  const d = await loadHome();
  if (!d) { view.innerHTML = '<div class="empty"><div class="big">Could not reach the music service</div>Check your connection and try again.</div>'; return; }
  indexTracks([...d.trending_songs, ...d.new_releases]);
  const hero = d.trending_songs[0];
  const recent = state.historyList.slice(0, 12).map((h) => h.track);
  const chips = MOODS.map((m) => `<button class="chip ${homeChip === m ? 'active' : ''}" data-chip="${m}">${m}</button>`).join('');
  let shelvesHtml = '';
  if (recent.length) shelvesHtml += shelf('Recently Played', '', recent.map((t) => card(t, 'song')).join(''), 'recent');
  shelvesHtml += shelf('Trending Now', 'What everyone is listening to', d.trending_songs.map((t) => card(t, 'song')).join(''), 'trending');
  shelvesHtml += shelf('New Releases', '', d.new_releases.map((t) => card(t, 'song')).join(''), 'new');
  shelvesHtml += shelf('Featured Albums', '', d.featured_albums.map((a) => card(a, 'album')).join(''), 'albums');
  shelvesHtml += shelf('Featured Playlists', '', d.featured_playlists.map((p) => card(p, 'playlist')).join(''), 'playlists');
  shelvesHtml += shelf('Top Artists', '', d.top_artists.map((a) => card(a, 'artist')).join(''), 'artists');
  view.innerHTML = `
    <div class="hero" id="heroCard">
      ${hero ? `<img class="bg" src="${esc(imgUrl(hero))}" alt="" onerror="this.style.display='none'">` : ''}
      <div class="hero-inner">
        <div class="hero-kicker">Featured Pick</div>
        <div class="hero-title">${esc(hero ? hero.name : 'MusicAPI')}</div>
        <div class="hero-sub">${esc(hero ? (hero.artist + ' • ' + (hero.album || 'Single')) : 'Your music, beautifully played')}</div>
        <div class="hero-actions">
          <button class="btn-play" id="heroPlay">${ic('play', 14)} Play</button>
          <button class="btn-ghost" id="heroShuffle">${ic('shuffle', 14)} Shuffle</button>
        </div>
      </div>
    </div>
    <div class="chip-row" id="moodChips">${chips}</div>
    ${shelvesHtml}`;
  bindCardEvents(view);
  $$('[data-shelf]', view).forEach((b) => b.addEventListener('click', () => {
    const row = $('#shelf-' + b.dataset.shelf);
    if (row) row.scrollBy({ left: (+b.dataset.dir) * 560, behavior: 'smooth' });
  }));
  $$('#moodChips .chip', view).forEach((c) => c.addEventListener('click', () => { homeChip = c.dataset.chip; $$('#moodChips .chip').forEach((x) => x.classList.toggle('active', x === c)); }));
  const hp = $('#heroPlay');
  if (hp && hero) hp.onclick = () => playTrack(hero, d.trending_songs, 0);
  const hs = $('#heroShuffle');
  if (hs && hero) hs.onclick = () => { const list = d.trending_songs.slice().sort(() => Math.random() - 0.5); playTrack(list[0], list, 0); };
  const hc = $('#heroCard');
  if (hc && hero) hc.onclick = (e) => { if (!e.target.closest('button')) playTrack(hero, d.trending_songs, 0); };
}

async function renderExplore() {
  view.innerHTML = `<div class="loading"><span class="spinner"></span>Loading explore…</div>`;
  const d = await loadHome();
  if (!d) { view.innerHTML = '<div class="empty"><div class="big">Could not reach the music service</div></div>'; return; }
  view.innerHTML = `
    <div class="view-head"><div><div class="view-title">Explore</div><div class="view-sub">New music, top charts and editors' picks</div></div></div>
    <div class="chip-row">${['Top Charts', 'New Music', 'Moods', 'Genres', 'Decades'].map((c, i) => `<button class="chip ${i === 0 ? 'active' : ''}">${c}</button>`).join('')}</div>
    ${shelf('Top Albums', '', d.featured_albums.map((a) => card(a, 'album')).join(''), 'albums')}
    ${shelf('Top Playlists', '', d.featured_playlists.map((p) => card(p, 'playlist')).join(''), 'playlists')}
    ${shelf('Top Artists', '', d.top_artists.map((a) => card(a, 'artist')).join(''), 'artists')}
    ${shelf('Trending Songs', '', d.trending_songs.map((t) => card(t, 'song')).join(''), 'trending')}`;
  bindCardEvents(view);
  $$('[data-shelf]', view).forEach((b) => b.addEventListener('click', () => {
    const row = $('#shelf-' + b.dataset.shelf);
    if (row) row.scrollBy({ left: (+b.dataset.dir) * 560, behavior: 'smooth' });
  }));
}

/* ---- search + MSM splash ---- */
const MSM_FACTS = [
  '“Tum Hi Ho” from Aashiqui 2 is one of the most-streamed Hindi songs of all time.',
  'Arijit Singh has over 110 million followers on JioSaavn.',
  'JioSaavn streams go up to 320kbps AAC — the same quality as the desktop app.',
  'The first song ever recorded in India was in 1902, by Gauhar Jaan.',
  'Lata Mangeshkar recorded over 25,000 songs in 36 languages.',
  '“Chaiyya Chaiyya” was shot on top of a moving train — no green screen.',
  'A. R. Rahman won two Academy Awards for Slumdog Millionaire.',
  'Kishore Kumar never took formal music lessons.',
];
const MSM_STATUS = ['Searching JioSaavn…', 'Matching tracks…', 'Fetching covers…', 'Ranking results…', 'Almost there…'];
let msmTimers = [], msmSearchId = 0, msmShownAt = 0, msmDeckTracks = [], msmDeckIdx = 0;
/* MSM deck poses: left / center / right fan — same values as music-search-mate */
const MSM_POSES = [
  { tx: '-34px', ty: '6px', rot: '-14deg', ry: '-18deg', sc: 0.9, op: 0.85, bl: '1px' },
  { tx: '0px', ty: '0px', rot: '0deg', ry: '0deg', sc: 1, op: 1, bl: '0px' },
  { tx: '34px', ty: '6px', rot: '14deg', ry: '18deg', sc: 0.9, op: 0.85, bl: '1px' },
];
const MSM_PARKED = { tx: '0px', ty: '26px', rot: '0deg', ry: '0deg', sc: 0.82, op: 0, bl: '2px' };
function msmApplyPose(card, p) { Object.entries(p).forEach(([k, v]) => card.style.setProperty('--' + k, v)); }
function msmShowSplash(q) {
  const sp = $('#msmSplash');
  sp.hidden = false;
  sp.classList.remove('is-out');
  msmShownAt = Date.now();
  msmDeckTracks = []; msmDeckIdx = 0;
  $('#msmQuery').textContent = q;
  $('#msmCap').textContent = '';
  $('#msmStatus').textContent = MSM_STATUS[0];
  const deck = $('#msmDeck');
  deck.innerHTML = '';
  MSM_POSES.forEach(() => {
    const c = document.createElement('div');
    c.className = 'msm-splash__card';
    msmApplyPose(c, MSM_PARKED);
    c.innerHTML = `<img src="${PH}" alt="">`;
    deck.appendChild(c);
  });
  // fan-in: cards start parked, then fan out on the next frame so the 750ms transition runs
  requestAnimationFrame(() => requestAnimationFrame(() => {
    $$('#msmDeck .msm-splash__card').forEach((c, i) => msmApplyPose(c, MSM_POSES[i]));
  }));
  msmTimers.forEach(clearInterval);
  msmTimers = [];
  let si = 0;
  msmTimers.push(setInterval(() => { si = (si + 1) % MSM_STATUS.length; const s = $('#msmStatus'); if (s) s.textContent = MSM_STATUS[si]; }, 1600));
  let fi = Math.floor(Math.random() * MSM_FACTS.length);
  const factEl = $('#msmFact');
  const showFact = () => { factEl.textContent = MSM_FACTS[fi]; factEl.classList.add('is-on'); fi = (fi + 1) % MSM_FACTS.length; };
  showFact();
  msmTimers.push(setInterval(showFact, 8000));
  // deck keeps shuffling (MSM splashTick) while results load
  msmTimers.push(setInterval(msmCycleDeck, 1900));
}
function msmCycleDeck() {
  const cards = $$('#msmDeck .msm-splash__card');
  if (cards.length < 3 || $('#msmSplash').hidden) return;
  const keys = ['tx', 'ty', 'rot', 'ry', 'sc', 'op', 'bl'];
  const poses = cards.map((c) => keys.map((k) => c.style.getPropertyValue('--' + k)));
  cards.forEach((c, i) => {
    const p = poses[(i + 1) % 3];
    keys.forEach((k, j) => c.style.setProperty('--' + k, p[j]));
  });
  // the card that just fanned into the center gets the next cover
  const center = cards.find((c) => (c.style.getPropertyValue('--tx') || '').trim() === '0px');
  if (center && msmDeckTracks.length) {
    const t = msmDeckTracks[msmDeckIdx % msmDeckTracks.length]; msmDeckIdx++;
    const img = center.querySelector('img');
    if (img) img.src = imgUrl(t);
    $('#msmCap').textContent = t.name + ' • ' + t.artist;
  }
}
function msmUpdateDeck(tracks) {
  msmDeckTracks = (tracks || []).slice();
  const cards = $$('#msmDeck .msm-splash__card');
  tracks.slice(0, 3).forEach((t, i) => {
    const img = cards[i]?.querySelector('img');
    if (img) img.src = imgUrl(t);
    if (i === 0) $('#msmCap').textContent = t.name + ' • ' + t.artist;
  });
  // flash sweep across the deck when real covers land, like MSM
  const deck = $('#msmDeck');
  if (deck && tracks.length) {
    deck.querySelector('.msm-splash__flash')?.remove();
    const f = document.createElement('div');
    f.className = 'msm-splash__flash';
    deck.appendChild(f);
    setTimeout(() => f.remove(), 800);
  }
}
function msmHideSplash(flyOut = true) {
  msmTimers.forEach(clearInterval);
  msmTimers = [];
  const sp = $('#msmSplash');
  if (!sp || sp.hidden) return;
  if (flyOut) {
    sp.classList.add('is-out');
    setTimeout(() => { sp.hidden = true; sp.classList.remove('is-out'); }, 340);
  } else { sp.hidden = true; }
  $('#msmChip').classList.remove('show');
}
async function doSearch(q, filter = 'all') {
  q = (q || '').trim();
  if (!q) return;
  state.search.q = q;
  state.search.filter = filter;
  state.search.loading = true;
  const myId = ++msmSearchId;
  msmShowSplash(q);
  $('#msmChip').classList.add('show');
  try {
    const res = await api('/api/search?query=' + encodeURIComponent(q));
    if (myId !== msmSearchId) return; // superseded / cancelled
    state.search.results = res;
    state.search.loading = false;
    indexTracks([...(res.songs || []), ...(res.topQuery || [])]);
    msmUpdateDeck(res.songs || []);
    // MSM beat: the splash is the show — never flash it away. Keep it on screen
    // at least 2.8s so the fan-in, deck cycle and covers are actually seen, then fly out.
    const wait = Math.max(650, 2800 - (Date.now() - msmShownAt));
    setTimeout(() => {
      if (myId === msmSearchId && state.route.type === 'tab' && state.route.tab === 'search') {
        msmHideSplash(true);
        const r = state.search.results || {};
        if (!((r.songs || []).length || (r.albums || []).length || (r.artists || []).length || (r.playlists || []).length || (r.topQuery || []).length)) {
          toast(`No results for “${q}”`, 'warning');
        }
        renderSearch();
      }
    }, wait);
  } catch (e) {
    if (myId !== msmSearchId) return;
    state.search.loading = false;
    msmHideSplash(false);
    toast('Search failed — check your connection', 'error');
    renderSearch();
  }
}
/* Gooey search tabs instance mounted in the search view; destroyed on every
   renderSearch() because view.innerHTML wipes its DOM. Tabs are the app's
   real search scopes (same values doSearch/renderSearch already use). */
let gooeySearch = null;
function mountGooeySearch() {
  if (!window.GooeySearchTabs) return;
  const host = $('#gooeySearch');
  if (!host) return;
  if (gooeySearch) { try { gooeySearch.destroy(); } catch { /* already gone */ } gooeySearch = null; }
  gooeySearch = GooeySearchTabs.mount(host, {
    tabs: [
      { label: 'All', value: 'all' },
      { label: 'Songs', value: 'songs' },
      { label: 'Albums', value: 'albums' },
      { label: 'Artists', value: 'artists' },
      { label: 'Playlists', value: 'playlists' },
    ],
    activeTab: state.search.filter,
    placeholder: 'Search songs, albums, artists…',
    defaultValue: state.search.q || '',
    // Collapsed by default: the collapsed bar shows the search trigger AND
    // the scope tabs. (Expanded hides the tabs behind the input — that is
    // the component's design — so defaultExpanded must stay false here,
    // otherwise the tabs could never be clicked.)
    defaultExpanded: false,
    preset: 'smooth',
    gooey: true,
    gooeyIntensity: 0.5,
    theme: state.settings.theme,
    searchPosition: 'left',
    onSearch: (value) => {
      const v = (value || '').trim();
      if (v) doSearch(v, gooeySearch ? gooeySearch.getActiveTab() : state.search.filter);
    },
    onTabChange: (value) => {
      state.search.filter = value;
      renderSearch();
    },
  });
}
function renderSearch() {
  const s = state.search;
  const q = s.q;
  let body = '';
  if (!q) {
    const recent = [...new Set(state.historyList.map((h) => h.track.name))].slice(0, 8);
    body = `<div class="empty"><div class="big">Search MusicAPI</div>Find songs, albums, artists and playlists.<div style="margin-top:16px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap">${recent.map((r) => `<button class="chip" data-recent="${esc(r)}">${esc(r)}</button>`).join('')}</div></div>`;
  } else if (s.loading || !s.results) {
    body = '<div class="loading"><span class="spinner"></span>Searching…</div>';
  } else {
    const r = s.results;
    const f = s.filter;
    if (f === 'all' || f === 'songs') {
      const top = (r.topQuery && r.topQuery[0]) || (r.songs && r.songs[0]);
      const songs = r.songs || [];
      if (f === 'all' && top) {
        const topTrack = top.play_url || top.id ? top : null;
        body += `<div class="search-top">
          <div class="top-result liquid-glass-card" id="topResult">
            <div class="tr-kicker">Top Result</div>
            <div class="tr-art">${imgTag(top)}</div>
            <div class="tr-name">${esc(top.name || top.title || '')}</div>
            <div class="tr-sub">${esc(top.artist || '')}${top.album ? ' • ' + esc(top.album) : ''}</div>
            <button class="tr-play" id="topPlay" aria-label="Play">${ic('play', 18)}</button>
          </div>
          <div><div class="section-title" style="margin-top:0">Top Songs</div>${songs.length ? trackTable(songs.slice(0, 5), 'search') : '<div class="empty">No songs found</div>'}</div>
        </div>`;
        body += `<div class="section-title">Songs</div>${trackTable(songs, 'search')}`;
      } else {
        body += `<div class="section-title" style="margin-top:0">Songs</div>${trackTable(songs, 'search')}`;
      }
      if (f === 'all') {
        if ((r.albums || []).length) body += `<div class="section-title">Albums</div><div class="card-grid">${r.albums.slice(0, 8).map((a) => card(a, 'album')).join('')}</div>`;
        if ((r.artists || []).length) body += `<div class="section-title">Artists</div><div class="card-grid">${r.artists.slice(0, 8).map((a) => card(a, 'artist')).join('')}</div>`;
        if ((r.playlists || []).length) body += `<div class="section-title">Playlists</div><div class="card-grid">${r.playlists.slice(0, 8).map((p) => card(p, 'playlist')).join('')}</div>`;
      }
    } else if (f === 'albums') {
      body += `<div class="section-title" style="margin-top:0">Albums</div><div class="card-grid">${(r.albums || []).map((a) => card(a, 'album')).join('') || '<div class="empty">No albums found</div>'}</div>`;
    } else if (f === 'artists') {
      body += `<div class="section-title" style="margin-top:0">Artists</div><div class="card-grid">${(r.artists || []).map((a) => card(a, 'artist')).join('') || '<div class="empty">No artists found</div>'}</div>`;
    } else if (f === 'playlists') {
      body += `<div class="section-title" style="margin-top:0">Playlists</div><div class="card-grid">${(r.playlists || []).map((p) => card(p, 'playlist')).join('') || '<div class="empty">No playlists found</div>'}</div>`;
    }
  }
  view.innerHTML = `
    <div class="view-head"><div><div class="view-title">Search</div><div class="view-sub">${q ? `Results for “${esc(q)}”` : 'Type in the sidebar search, or press Ctrl+K'}</div></div></div>
    <div class="gooey-search-host" id="gooeySearch"></div>
    ${body}`;
  mountGooeySearch();
  $$('[data-recent]', view).forEach((b) => b.addEventListener('click', () => doSearch(b.dataset.recent)));
  bindCardEvents(view);
  if (s.results && s.results.songs) bindTableEvents(view, s.results.songs);
  const tp = $('#topPlay');
  if (tp && s.results) {
    const top = (s.results.topQuery && s.results.topQuery[0]) || s.results.songs[0];
    const go = () => {
      if (!top) return;
      if (top.type === 'album') navigate({ type: 'release', kind: 'album', id: top.id });
      else if (top.type === 'artist') navigate({ type: 'artist', id: top.id });
      else if (top.type === 'playlist') navigate({ type: 'release', kind: 'playlist', id: top.id });
      else playTrack(top, s.results.songs, 0);
    };
    tp.onclick = (e) => { e.stopPropagation(); go(); };
    const tr = $('#topResult');
    if (tr) tr.onclick = go;
  }
}

/* ---- library ---- */
function libSongs() {
  const favs = [...state.favorites].map((id) => findTrackById(id)).filter(Boolean);
  const hist = state.historyList.map((h) => h.track);
  const seen = new Set();
  const out = [];
  [...hist, ...favs, ...state.localSongs].forEach((t) => { if (t && !seen.has(t.id)) { seen.add(t.id); out.push(t); } });
  return out;
}
function libArtists() {
  const map = new Map();
  libSongs().forEach((t) => {
    artistNames(t).forEach((a) => {
      if (!map.has(a)) map.set(a, { name: a, image: t.image, count: 0, id: '' });
      map.get(a).count++;
    });
  });
  return [...map.values()].sort((a, b) => b.count - a.count);
}
function libAlbums() {
  const map = new Map();
  libSongs().forEach((t) => {
    const key = (t.album || 'Unknown') + '|' + t.artist;
    if (!map.has(key)) map.set(key, { name: t.album || 'Unknown Album', artist: t.artist, image: t.image, id: t.albumId, count: 0 });
    map.get(key).count++;
  });
  return [...map.values()].sort((a, b) => b.count - a.count);
}
let cfIndex = 0;
function renderLibrary(sub) {
  state.libraryTab = sub;
  const tabs = ['Recently Added', 'Artists', 'Albums', 'Songs', 'Favorites', 'Local Media', 'Radio', 'Playlists', 'History'];
  let body = '';
  if (sub === 'Recently Added') {
    const items = state.historyList.slice(0, 24).map((h) => h.track);
    body = items.length ? `<div class="card-grid">${items.map((t) => card(t, 'song')).join('')}</div>` : '<div class="empty"><div class="big">Nothing here yet</div>Play some music and your recent tracks will appear here.</div>';
  } else if (sub === 'Artists') {
    const arts = libArtists();
    body = arts.length ? `<div class="card-grid">${arts.map((a) => card({ id: a.id, name: a.name, image: a.image, followers: a.count + ' track' + (a.count > 1 ? 's' : '') }, 'artist')).join('')}</div>` : '<div class="empty"><div class="big">No artists yet</div>Play some music first.</div>';
  } else if (sub === 'Albums' || sub === 'CoverFlow') {
    const albums = libAlbums();
    const hasOnline = state.home && state.home.featured_albums.length;
    const all = [...albums, ...(hasOnline ? state.home.featured_albums.map((a) => ({ name: a.name, artist: a.artist, image: a.image, id: a.id, count: 0 })) : [])];
    if (!all.length) { body = '<div class="empty"><div class="big">No albums yet</div>Play some music first.</div>'; }
    else if (state.coverMode === 'flow') {
      cfIndex = Math.min(cfIndex, all.length - 1);
      const cardsHtml = all.map((a, i) => {
        const off = i - cfIndex;
        const abs = Math.abs(off);
        const x = off * 150, ry = off * -38, sc = 1 - Math.min(abs * 0.14, 0.5), op = abs > 3 ? 0 : 1 - abs * 0.18;
        return `<div class="cf-card" data-cf="${i}" style="transform:translateX(${x}px) translateZ(${-abs * 120}px) rotateY(${ry}deg) scale(${sc});opacity:${op};z-index:${20 - abs}">
          <img src="${esc(a.image || PH)}" alt="" onerror="this.onerror=null;this.src='${PH}'">
          <div class="cf-cap"><div class="t">${esc(a.name)}</div><div class="s">${esc(a.artist || '')}</div></div>
        </div>`;
      }).join('');
      const cur = all[cfIndex];
      body = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <div style="font-size:12px;letter-spacing:0.06em;color:var(--color-text-tertiary);font-weight:700">${all.length} ALBUMS IN COLLECTION</div>
          <div style="display:flex;gap:8px;align-items:center">
            <div class="seg-tabs"><button data-src="all" class="active">All</button><button data-src="local">Local</button><button data-src="online">Online</button></div>
            <div class="cf-toggle"><button data-cfmode="grid">${ic('grid', 13)} Grid</button><button data-cfmode="flow" class="active">${ic('box3d', 13)} Flow</button></div>
          </div>
        </div>
        <div class="coverflow" id="coverflow">${cardsHtml}
          <button class="cf-arrow left" id="cfPrev" aria-label="Previous">${ic('chevL', 18)}</button>
          <button class="cf-arrow right" id="cfNext" aria-label="Next">${ic('chevR', 18)}</button>
        </div>
        <div class="cf-detail"><div class="t">${esc(cur.name)}</div><div class="s">${esc(cur.artist || '')}${cur.count ? ' • ' + cur.count + ' track' + (cur.count > 1 ? 's' : '') : ''}</div>
        <div style="margin-top:12px"><button class="btn-play" id="cfPlay">${ic('play', 14)} Play Album</button></div></div>`;
    } else {
      body = `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <div style="font-size:12px;letter-spacing:0.06em;color:var(--color-text-tertiary);font-weight:700">${all.length} ALBUMS IN COLLECTION</div>
          <div class="cf-toggle"><button data-cfmode="grid" class="active">${ic('grid', 13)} Grid</button><button data-cfmode="flow">${ic('box3d', 13)} Flow</button></div>
        </div>
        <div class="card-grid">${all.map((a) => card({ id: a.id, name: a.name, artist: a.artist, image: a.image }, 'album')).join('')}</div>`;
    }
  } else if (sub === 'Songs') {
    const songs = libSongs();
    body = trackTable(songs, 'library');
    setTimeout(() => bindTableEvents(view, songs), 0);
  } else if (sub === 'Favorites') {
    const favs = [...state.favorites].map((id) => findTrackById(id)).filter(Boolean);
    body = trackTable(favs, 'favorites');
    setTimeout(() => bindTableEvents(view, favs), 0);
  } else if (sub === 'Local Media') {
    body = `<div style="display:flex;gap:10px;align-items:center;margin-bottom:16px">
        <button class="btn-play" id="btnAddLocal">${ic('upload', 14)} Add audio files</button>
        <span style="font-size:12px;color:var(--color-text-secondary)">Local files play in this session only — they are never uploaded.</span>
      </div>
      ${trackTable(state.localSongs, 'local')}`;
    setTimeout(() => bindTableEvents(view, state.localSongs), 0);
  } else if (sub === 'Radio') {
    return renderRadio();
  } else if (sub === 'Playlists') {
    body = state.playlists.length ? `<div class="card-grid">${state.playlists.map((p) => `<div class="card" data-kind="userpl" data-id="${esc(p.id)}"><div class="art">${p.songs[0] ? imgTag(p.songs[0]) : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,0.3)">${ic('listMusic', 40)}</div>`}<button class="card-play" data-playpl="${esc(p.id)}" aria-label="Play">${ic('play', 15)}</button></div><div class="t">${esc(p.name)}</div><div class="s">${p.songs.length} song${p.songs.length === 1 ? '' : 's'}</div></div>`).join('')}</div>`
      : '<div class="empty"><div class="big">No playlists yet</div>Create one from the sidebar, or right-click a song → Add to playlist.</div>';
  } else if (sub === 'History') {
    const items = state.historyList;
    body = items.length ? `<table class="track-table"><thead><tr><th>#</th><th></th><th>Title</th><th>Artist</th><th>Album</th><th>Played</th><th></th></tr></thead><tbody>${items.map((h, i) => {
      const t = normTrack(h.track);
      return `<tr class="tt-row" data-id="${esc(t.id)}" data-idx="${i}"><td class="tt-num">${i + 1}</td><td class="tt-art"><img src="${esc(imgUrl(t))}" alt="" onerror="this.onerror=null;this.src='${PH}'"></td><td class="tt-title">${esc(t.name)}</td><td class="tt-artist">${esc(t.artist)}</td><td class="tt-album">${esc(t.album || '')}</td><td class="tt-dur">${new Date(h.at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td><td class="tt-more"><button data-more="${esc(t.id)}">${ic('more', 16)}</button></td></tr>`;
    }).join('')}</tbody></table>` : '<div class="empty"><div class="big">No listening history yet</div></div>';
    setTimeout(() => {
      $$('tr.tt-row', view).forEach((row) => {
        row.addEventListener('click', (e) => {
          const more = e.target.closest('[data-more]');
          const t = state.historyList[+row.dataset.idx].track;
          if (more) { e.stopPropagation(); openCtxMenu(e.clientX, e.clientY, t, null); return; }
          playTrack(t);
        });
      });
    }, 0);
  }
  view.innerHTML = `
    <div class="view-head"><div><div class="view-title">Your Library</div>
    <div class="view-sub">${libSongs().length} tracks • ${libAlbums().length} albums • ${libArtists().length} artists</div></div></div>
    <div class="seg-tabs" style="margin-bottom:20px;flex-wrap:wrap">${tabs.map((t) => `<button class="${sub === t || (sub === 'CoverFlow' && t === 'Albums') ? 'active' : ''}" data-libtab="${t}">${t}</button>`).join('')}</div>
    ${body}`;
  $$('[data-libtab]', view).forEach((b) => b.addEventListener('click', () => navigate({ type: 'tab', tab: 'library', sub: b.dataset.libtab })));
  $$('[data-cfmode]', view).forEach((b) => b.addEventListener('click', () => { state.coverMode = b.dataset.cfmode; renderLibrary('CoverFlow'); }));
  $$('[data-cf]', view).forEach((el) => el.addEventListener('click', () => { cfIndex = +el.dataset.cf; renderLibrary('CoverFlow'); }));
  const cfPrev = $('#cfPrev'), cfNext = $('#cfNext');
  if (cfPrev) cfPrev.onclick = () => { cfIndex = Math.max(0, cfIndex - 1); renderLibrary('CoverFlow'); };
  if (cfNext) cfNext.onclick = () => { const n = libAlbums().length + (state.home?.featured_albums.length || 0); cfIndex = Math.min(n - 1, cfIndex + 1); renderLibrary('CoverFlow'); };
  const cfPlay = $('#cfPlay');
  if (cfPlay) cfPlay.onclick = async () => {
    const albums = libAlbums();
    const all = [...albums, ...(state.home ? state.home.featured_albums.map((a) => ({ name: a.name, artist: a.artist, image: a.image, id: a.id })) : [])];
    const cur = all[cfIndex];
    if (cur && cur.id) { const tracks = (await api('/api/albums/' + encodeURIComponent(cur.id))).map(normTrack); if (tracks.length) playTrack(tracks[0], tracks, 0); }
    else if (cur) { const songs = libSongs().filter((t) => (t.album || '') === cur.name); if (songs.length) playTrack(songs[0], songs, 0); }
  };
  const addLocal = $('#btnAddLocal');
  if (addLocal) addLocal.onclick = () => $('#localFileInput').click();
  bindCardEvents(view);
  $$('[data-playpl]', view).forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    const p = state.playlists.find((x) => x.id === b.dataset.playpl);
    if (p && p.songs.length) playTrack(p.songs[0], p.songs, 0);
  }));
  $$('.card[data-kind="userpl"]', view).forEach((el) => el.addEventListener('click', (e) => {
    if (e.target.closest('[data-playpl]')) return;
    const p = state.playlists.find((x) => x.id === el.dataset.id);
    if (p) openPlaylistDetail(p);
  }));
}
function openPlaylistDetail(p) {
  const songs = p.songs.map(normTrack);
  view.innerHTML = `
    <div class="detail-head">
      <div class="art">${songs[0] ? imgTag(songs[0]) : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,0.3)">${ic('listMusic', 48)}</div>`}</div>
      <div class="meta">
        <div class="kicker">Playlist</div>
        <h1>${esc(p.name)}</h1>
        <div class="sub">${songs.length} song${songs.length === 1 ? '' : 's'} • Created by you</div>
        <div class="actions">
          <button class="btn-play" id="plPlay">${ic('play', 14)} Play</button>
          <button class="btn-ghost" id="plShuffle">${ic('shuffle', 14)} Shuffle</button>
          <button class="btn-secondary" id="plDelete" style="color:#FF8FA3">${ic('trash', 14)} Delete</button>
        </div>
      </div>
    </div>
    ${trackTable(songs, 'userpl')}`;
  bindTableEvents(view, songs);
  $('#plPlay').onclick = () => { if (songs.length) playTrack(songs[0], songs, 0); };
  $('#plShuffle').onclick = () => { const l = songs.slice().sort(() => Math.random() - 0.5); if (l.length) playTrack(l[0], l, 0); };
  $('#plDelete').onclick = () => {
    state.playlists = state.playlists.filter((x) => x.id !== p.id);
    savePlaylists(); renderSidebarPlaylists(); toast('Playlist deleted');
    navigate({ type: 'tab', tab: 'library', sub: 'Playlists' });
  };
}

/* ---- release (album / playlist) detail ---- */
async function renderRelease(kind, id) {
  view.innerHTML = `<div class="loading"><span class="spinner"></span>Loading…</div>`;
  try {
    const tracks = (await api(kind === 'album' ? '/api/albums/' + encodeURIComponent(id) : '/api/playlists/' + encodeURIComponent(id))).map(normTrack);
    indexTracks(tracks);
    const first = tracks[0] || {};
    // meta from search cache / home if possible
    let meta = { name: first.album || 'Playlist', artist: first.artist || '', image: first.image || PH };
    if (state.home) {
      const all = [...state.home.featured_albums, ...state.home.featured_playlists];
      const hit = all.find((a) => String(a.id) === String(id));
      if (hit) meta = { name: hit.name, artist: hit.artist || hit.description || '', image: hit.image };
    }
    if (kind === 'album' && first.album) meta.name = first.album;
    view.innerHTML = `
      <div class="detail-head">
        <div class="art">${imgTag(meta)}</div>
        <div class="meta">
          <div class="kicker">${kind === 'album' ? 'Album' : 'Playlist'}</div>
          <h1>${esc(meta.name)}</h1>
          <div class="sub">${esc(meta.artist)}</div>
          <div class="meta-line">${tracks.length} songs</div>
          <div class="actions">
            <button class="btn-play" id="relPlay">${ic('play', 14)} Play</button>
            <button class="btn-ghost" id="relShuffle">${ic('shuffle', 14)} Shuffle</button>
          </div>
        </div>
      </div>
      ${trackTable(tracks, 'release')}`;
    bindTableEvents(view, tracks);
    $('#relPlay').onclick = () => { if (tracks.length) playTrack(tracks[0], tracks, 0); };
    $('#relShuffle').onclick = () => { const l = tracks.slice().sort(() => Math.random() - 0.5); if (l.length) playTrack(l[0], l, 0); };
  } catch {
    view.innerHTML = '<div class="empty"><div class="big">Could not load this</div>Try again later.</div>';
  }
}

/* ---- artist detail ---- */
async function renderArtist(id) {
  view.innerHTML = `<div class="loading"><span class="spinner"></span>Loading artist…</div>`;
  try {
    const d = await api('/api/artists/' + encodeURIComponent(id));
    const topSongs = (d.top_songs || d.topSongs || []).map(normTrack);
    const topAlbums = d.top_albums || d.topAlbums || [];
    indexTracks(topSongs);
    const followers = d.follower_count || d.followerCount || d.followers;
    view.innerHTML = `
      <div class="detail-head">
        <div class="art round">${imgTag(d)}</div>
        <div class="meta">
          <div class="kicker">Artist</div>
          <h1>${esc(d.name || 'Artist')}</h1>
          <div class="sub">${followers ? Number(followers).toLocaleString() + ' followers' : ''}${d.language ? ' • ' + esc(d.language) : ''}</div>
          <div class="actions">
            <button class="btn-play" id="artPlay">${ic('play', 14)} Play</button>
            <button class="btn-ghost" id="artRadio">${ic('radio', 14)} Start Radio</button>
          </div>
        </div>
      </div>
      ${d.bio ? `<div class="bio">${esc(d.bio)}</div>` : ''}
      <div class="section-title">Top Songs</div>
      ${trackTable(topSongs, 'artist')}
      ${topAlbums.length ? `<div class="section-title">Albums</div><div class="card-grid">${topAlbums.map((a) => card(a, 'album')).join('')}</div>` : ''}`;
    bindTableEvents(view, topSongs);
    bindCardEvents(view);
    $('#artPlay').onclick = () => { if (topSongs.length) playTrack(topSongs[0], topSongs, 0); };
    $('#artRadio').onclick = () => startRadio(d.name, topSongs[0]);
  } catch {
    view.innerHTML = '<div class="empty"><div class="big">Could not load this artist</div></div>';
  }
}

/* ---- radio ---- */
function renderRadio() {
  const seeds = [];
  const d = state.home;
  if (d) d.top_artists.forEach((a) => seeds.push({ name: a.name + ' Radio', sub: 'Inspired by ' + a.name, seed: a.name, c1: '#FA2D48', c2: '#3A1019' }));
  seeds.push(
    { name: 'Romantic Radio', sub: 'Slow, soulful Hindi classics', seed: 'romantic hindi', c1: '#B5179E', c2: '#1C1C1E' },
    { name: 'Workout Radio', sub: 'High-energy beats', seed: 'workout hits', c1: '#F77F00', c2: '#1C1C1E' },
    { name: 'Focus Radio', sub: 'Calm instrumentals', seed: 'focus instrumental', c1: '#4361EE', c2: '#1C1C1E' },
    { name: 'Party Radio', sub: 'Dance all night', seed: 'party hits', c1: '#06D6A0', c2: '#1C1C1E' },
  );
  view.innerHTML = `
    <div class="view-head"><div><div class="view-title">Radio &amp; Party</div><div class="view-sub">Infinite stations — pick one and it keeps playing</div></div></div>
    <div class="station-grid">${seeds.map((s, i) => `<div class="station-card" data-station="${i}" style="--sc1:${s.c1};--sc2:${s.c2}">
      <button class="st-play" aria-label="Play">${ic('play', 15)}</button>
      <div class="t">${esc(s.name)}</div><div class="s">${esc(s.sub)}</div></div>`).join('')}</div>
    <div class="section-title">Listen Together</div>
    <div class="empty" style="padding:30px"><div class="big">PartySync is desktop-only</div>Real-time shared listening needs the Electron app. On the web, start a station above — it plays endlessly on its own.</div>`;
  $$('[data-station]', view).forEach((el) => el.addEventListener('click', () => {
    const s = seeds[+el.dataset.station];
    startRadio(s.seed, null, s.name);
  }));
}
async function startRadio(seed, seedTrack, label) {
  toast('Starting ' + (label || seed + ' Radio') + '…');
  let first = seedTrack;
  try {
    if (!first) {
      const res = await api('/api/search/songs?query=' + encodeURIComponent(seed) + '&limit=5');
      first = (res[0] && normTrack(res[0])) || null;
    }
    if (!first) { toast('No station found for that', 'warning'); return; }
    const recs = await loadAutoplay(first);
    const list = [first, ...recs];
    playTrack(first, list, 0);
    state.queue.auto = recs.slice(1);
  } catch { toast('Radio failed to start', 'error'); }
}

/* ---- 2026 replay ---- */
function renderReplay() {
  const hist = state.historyList;
  const totalMin = Math.round(hist.reduce((a, h) => a + (parseFloat(h.track.duration) || 180), 0) / 60);
  const plays = hist.length;
  const artistCount = {};
  hist.forEach((h) => artistNames(h.track).forEach((a) => { artistCount[a] = (artistCount[a] || 0) + 1; }));
  const topArtist = Object.entries(artistCount).sort((a, b) => b[1] - a[1])[0];
  const trackCount = {};
  hist.forEach((h) => { trackCount[h.track.id] = (trackCount[h.track.id] || 0) + 1; });
  const topTracks = Object.entries(trackCount).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id]) => findTrackById(id)).filter(Boolean);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const perMonth = new Array(12).fill(0);
  hist.forEach((h) => perMonth[new Date(h.at).getMonth()]++);
  const maxM = Math.max(1, ...perMonth);
  view.innerHTML = `
    <div class="view-head"><div><div class="view-title">2026 Replay</div><div class="view-sub">Your year in music — from what you actually played here</div></div>
    <button class="btn-ghost" id="replayShare">${ic('copy', 14)} Copy summary</button></div>
    ${plays ? `
    <div class="stat-grid">
      <div class="stat-card liquid-glass-card"><div class="n">${totalMin.toLocaleString()}</div><div class="l">minutes listened</div></div>
      <div class="stat-card liquid-glass-card"><div class="n">${plays.toLocaleString()}</div><div class="l">plays</div></div>
      <div class="stat-card liquid-glass-card"><div class="n">${esc(topArtist ? topArtist[0] : '—')}</div><div class="l">top artist${topArtist ? ' • ' + topArtist[1] + ' plays' : ''}</div></div>
    </div>
    <div class="section-title">Listening by month</div>
    ${months.map((m, i) => `<div class="replay-bar-row"><span class="m">${m}</span><div class="bar"><i style="width:${Math.round(perMonth[i] / maxM * 100)}%"></i></div><span class="v">${perMonth[i]} plays</span></div>`).join('')}
    <div class="section-title">Your top tracks</div>
    ${trackTable(topTracks, 'replay')}`
    : '<div class="empty"><div class="big">Your 2026 Replay is waiting</div>Play some music and your stats will build up here.</div>'}`;
  const share = $('#replayShare');
  if (share) share.onclick = () => {
    const txt = `My 2026 MusicAPI Replay: ${totalMin} minutes, ${plays} plays. Top artist: ${topArtist ? topArtist[0] : '—'}.`;
    navigator.clipboard?.writeText(txt).then(() => toast('Replay summary copied', 'success'));
  };
  if (topTracks.length) bindTableEvents(view, topTracks);
}

/* ---------------- favorites ---------------- */
function toggleFavorite(track) {
  track = normTrack(track);
  if (state.favorites.has(track.id)) { state.favorites.delete(track.id); toast('Removed from Favorites', 'info'); }
  else { state.favorites.add(track.id); indexTracks([track]); toast('Added to Favorites', 'success'); }
  saveFavs();
  updatePlayerUI();
  if (state.route.type === 'tab' && state.route.tab === 'library' && (state.route.sub === 'Favorites' || state.route.sub === 'Songs')) renderView();
  renderSidebarCounts();
}

/* ---------------- context menu ---------------- */
function closeCtxMenu() { const r = $('#ctxRoot'); if (r) r.innerHTML = ''; }
function openCtxMenu(x, y, track, list) {
  track = normTrack(track);
  const root = $('#ctxRoot');
  const plItems = state.playlists.map((p) => `<button data-addpl="${esc(p.id)}">${ic('plus', 14)} ${esc(p.name)}</button>`).join('');
  root.innerHTML = `<div class="ctx-menu liquid-glass" id="ctxMenu" style="left:${Math.min(x, innerWidth - 250)}px;top:${Math.min(y, innerHeight - 320)}px">
    <div class="ctx-head">${esc(track.name)}<div class="s">${esc(track.artist)}</div></div>
    <button data-act="play">${ic('play', 14)} Play</button>
    <button data-act="next">${ic('next', 14)} Play Next</button>
    <button data-act="queue">${ic('queue', 14)} Add to Up Next</button>
    <div class="sep"></div>
    <div class="ctx-sub"><button data-act="pl">${ic('listMusic', 14)} Add to Playlist ${ic('chevR', 13)}</button>
      <div class="ctx-submenu liquid-glass">${plItems || '<button disabled style="opacity:0.5">No playlists yet</button>'}<div class="sep"></div><button data-act="newpl">${ic('plus', 14)} New Playlist…</button></div>
    </div>
    <button data-act="fav">${ic('heart', 14)} ${state.favorites.has(track.id) ? 'Remove from Favorites' : 'Add to Favorites'}</button>
    <button data-act="artist">${ic('users', 14)} Go to Artist</button>
    <button data-act="album">${ic('disc', 14)} Go to Album</button>
    <div class="sep"></div>
    <button data-act="dl">${ic('download', 14)} Download</button>
    <button data-act="copy">${ic('copy', 14)} Copy Link</button>
  </div>`;
  const menu = $('#ctxMenu');
  menu.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const addpl = btn.dataset.addpl;
    if (addpl) {
      const p = state.playlists.find((x) => x.id === addpl);
      if (p && !p.songs.some((s) => s.id === track.id)) { p.songs.push(track); savePlaylists(); toast(`Added to ${p.name}`, 'success'); }
      else toast('Already in that playlist', 'warning');
      closeCtxMenu(); return;
    }
    const act = btn.dataset.act;
    closeCtxMenu();
    if (act === 'play') playTrack(track, list || null, list ? list.findIndex((t) => t.id === track.id) : -1);
    else if (act === 'next') { state.queue.user.unshift(track); toast('Will play next', 'success'); updateQueueUI(); }
    else if (act === 'queue') { state.queue.user.push(track); toast('Added to Up Next', 'success'); updateQueueUI(); }
    else if (act === 'fav') toggleFavorite(track);
    else if (act === 'artist') openArtistByName(track.artist);
    else if (act === 'album') { if (track.albumId) navigate({ type: 'release', kind: 'album', id: track.albumId }); else toast('Album not available', 'warning'); }
    else if (act === 'dl') {
      const w = window.open('/api/download/' + encodeURIComponent(track.id) + '?quality=' + state.settings.quality, '_blank');
      if (!w) toast('Download blocked — allow popups for this site', 'warning');
      else toast('Download started', 'success');
    }
    else if (act === 'copy') navigator.clipboard?.writeText(location.origin + '/?track=' + track.id).then(() => toast('Link copied', 'success'));
    else if (act === 'newpl') openCreatePlaylistModal(track);
  });
  setTimeout(() => document.addEventListener('mousedown', function h(ev) {
    if (!menu.contains(ev.target)) { closeCtxMenu(); document.removeEventListener('mousedown', h); }
  }), 0);
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCtxMenu(); });

/* ---------------- sidebar ---------------- */
function renderSidebarPlaylists() {
  const nav = $('#plNav');
  nav.innerHTML = `<button class="nav-item" data-nav="library" data-sub="Favorites">${ic('heart', 16)}<span class="lbl">Favorites</span><span class="nav-count">${state.favorites.size}</span></button>` +
    state.playlists.map((p) => `<button class="nav-item" data-nav="userpl" data-id="${esc(p.id)}">
      ${p.songs[0] ? `<img src="${esc(imgUrl(p.songs[0]))}" style="width:22px;height:22px;border-radius:5px;object-fit:cover;flex:none" onerror="this.style.display='none'">` : ic('listMusic', 16)}
      <span class="lbl">${esc(p.name)}</span><span class="nav-count">${p.songs.length}</span>
      <span class="nav-play" data-playpl="${esc(p.id)}">${ic('play', 11)}</span></button>`).join('');
  $$('.nav-item[data-nav="userpl"]', nav).forEach((el) => {
    el.addEventListener('click', (e) => {
      const playBtn = e.target.closest('[data-playpl]');
      const p = state.playlists.find((x) => x.id === el.dataset.id);
      if (playBtn && p && p.songs.length) { e.stopPropagation(); playTrack(p.songs[0], p.songs, 0); return; }
      if (p) openPlaylistDetail(p);
    });
  });
  const favBtn = $('.nav-item[data-sub="Favorites"]', nav);
  if (favBtn) favBtn.addEventListener('click', () => navigate({ type: 'tab', tab: 'library', sub: 'Favorites' }));
  renderSidebarCounts();
}
function renderSidebarCounts() {
  const fav = $('#plNav .nav-item[data-sub="Favorites"] .nav-count');
  if (fav) fav.textContent = state.favorites.size;
}
function initSidebar() {
  const icons = { home: 'home', explore: 'compass', radio: 'radio' };
  $$('.nav-item[data-nav]').forEach((el) => {
    const nav = el.dataset.nav;
    if (icons[nav]) el.insertAdjacentHTML('afterbegin', ic(icons[nav], 17));
    if (nav === 'library') {
      const sub = el.dataset.sub;
      const map = { 'Recently Added': 'clock', 'Artists': 'users', 'CoverFlow': 'disc', 'Songs': 'music', 'Local Media': 'drive', 'Favorites': 'heart' };
      if (map[sub]) el.insertAdjacentHTML('afterbegin', ic(map[sub], 16));
    }
    if (nav === 'replay') el.insertAdjacentHTML('afterbegin', ic('sparkles', 16));
    if (nav === 'equalizer') el.insertAdjacentHTML('afterbegin', ic('sliders', 16));
    if (nav === 'settings') el.insertAdjacentHTML('afterbegin', ic('settings', 16));
    el.addEventListener('click', () => {
      const n = el.dataset.nav;
      if (n === 'home') navigate({ type: 'tab', tab: 'home' });
      else if (n === 'explore') navigate({ type: 'tab', tab: 'explore' });
      else if (n === 'radio') navigate({ type: 'tab', tab: 'radio' });
      else if (n === 'library') navigate({ type: 'tab', tab: 'library', sub: el.dataset.sub || 'Recently Added' });
      else if (n === 'replay') navigate({ type: 'tab', tab: 'replay' });
      else if (n === 'equalizer') openEqModal();
      else if (n === 'settings') openSettingsModal();
    });
  });
  $('#lblLibrary').innerHTML = `${ic('chevD', 13)}<span class="lbl-text">Library</span>`;
  $('#lblLibrary').addEventListener('click', () => {
    const lib = $('#libNav');
    const hidden = lib.style.display === 'none';
    lib.style.display = hidden ? '' : 'none';
    $('#lblLibrary').classList.toggle('closed', !hidden);
  });
  $('#btnImportPl').innerHTML = ic('link', 13);
  $('#btnNewPl').innerHTML = ic('plus', 13);
  $('#btnNewPl').addEventListener('click', () => openCreatePlaylistModal(null));
  $('#btnImportPl').addEventListener('click', () => openImportPlaylistModal());
  const sb = $('#sidebar');
  const collapseBtn = $('#btnCollapse');
  const setCollapseIcon = () => { collapseBtn.innerHTML = sb.classList.contains('collapsed') ? ic('panelLOpen', 15) : ic('panelLClose', 15); };
  collapseBtn.addEventListener('click', () => {
    sb.classList.toggle('collapsed');
    store.set('sidebar_collapsed', sb.classList.contains('collapsed'));
    setCollapseIcon();
    $('#sbSearchWrap').classList.toggle('sb-search-collapsed', sb.classList.contains('collapsed'));
    $('#sbSearchForm').style.display = sb.classList.contains('collapsed') ? 'none' : '';
  });
  if (store.get('sidebar_collapsed', false)) { sb.classList.add('collapsed'); $('#sbSearchWrap').classList.add('sb-search-collapsed'); $('#sbSearchForm').style.display = 'none'; }
  if (window.innerWidth <= 900 && store.get('sidebar_collapsed', null) === null) sb.classList.add('collapsed');
  setCollapseIcon();
  sb.addEventListener('mouseenter', () => { if (sb.classList.contains('collapsed')) { sb.classList.add('hover-expand'); } });
  sb.addEventListener('mouseleave', () => { sb.classList.remove('hover-expand'); });

  // search input + autocomplete popover
  const input = $('#sbSearchInput');
  const form = $('#sbSearchForm');
  const kbd = $('#sbKbd'), clearBtn = $('#sbClear');
  clearBtn.innerHTML = ic('x', 12);
  let sugTimer = null, sugOpen = false;
  const pop = document.createElement('div');
  pop.className = 'suggest-pop liquid-glass';
  pop.style.display = 'none';
  form.appendChild(pop);
  const closeSug = () => { pop.style.display = 'none'; sugOpen = false; };
  input.addEventListener('input', () => {
    const v = input.value;
    kbd.style.display = v ? 'none' : '';
    clearBtn.style.display = v ? '' : 'none';
    clearTimeout(sugTimer);
    if (!v.trim()) { closeSug(); return; }
    sugTimer = setTimeout(async () => {
      try {
        const sugs = await api('/api/suggest?query=' + encodeURIComponent(v.trim()));
        if (!sugs.length || document.activeElement !== input) { closeSug(); return; }
        pop.innerHTML = sugs.map((s) => `<button type="button" data-sug="${esc(s)}">${ic('search', 12)}<span>${esc(s)}</span></button>`).join('');
        pop.style.display = '';
        sugOpen = true;
        $$('[data-sug]', pop).forEach((b) => b.addEventListener('mousedown', (e) => { e.preventDefault(); input.value = b.dataset.sug; closeSug(); submitSearch(); }));
      } catch { closeSug(); }
    }, 200);
  });
  const submitSearch = () => {
    closeSug();
    const q = input.value.trim();
    if (!q) return;
    navigate({ type: 'tab', tab: 'search' });
    doSearch(q, 'all');
    input.blur();
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); submitSearch(); });
  clearBtn.addEventListener('click', () => { input.value = ''; input.focus(); kbd.style.display = ''; clearBtn.style.display = 'none'; closeSug(); });
  document.addEventListener('mousedown', (e) => { if (!form.contains(e.target)) closeSug(); });
  renderSidebarPlaylists();
}

/* ---------------- sidecar (lyrics / queue) ---------------- */
function setSidecar(tab) {
  state.sidecar = tab;
  state.scTab = tab;
  $('#sidecar').classList.toggle('open', !!tab);
  $('#scTabLyrics').classList.toggle('active', tab === 'lyrics');
  $('#scTabQueue').classList.toggle('active', tab === 'queue');
  $('#btnLyrics').classList.toggle('on', tab === 'lyrics');
  $('#btnQueue').classList.toggle('on', tab === 'queue');
  if (tab) renderSidecar();
}
function updateQueueUI() { if (state.sidecar === 'queue') renderSidecar(); }
function lyricsLinesHtml(lines, activeIdx) {
  return lines.map((l, i) => {
    const d = Math.abs(i - activeIdx);
    const cls = i === activeIdx ? 'active' : d === 1 ? 'near1' : d === 2 ? 'near2' : 'far';
    return `<div class="lyr-line ${cls}" data-lyr="${l.t}">${esc(l.text) || '&nbsp;'}</div>`;
  }).join('');
}
function renderSidecar() {
  const body = $('#scBody');
  if (state.scTab === 'lyrics') {
    const t = state.playing;
    if (!t) { body.innerHTML = '<div class="empty"><div class="big">No song playing</div>Lyrics will appear here.</div>'; return; }
    const art = `<div class="sc-art"><img src="${esc(imgUrl(t))}" alt="" onerror="this.onerror=null;this.src='${PH}'"></div>`;
    if (state.lyricsLoading) { body.innerHTML = art + '<div class="loading"><span class="spinner"></span>Loading lyrics…</div>'; return; }
    if (!state.lyrics || !state.lyrics.success) { body.innerHTML = art + '<div class="empty"><div class="big">No lyrics found</div>Try another track.</div>'; return; }
    if (state.lyrics.synced && state.lyrics.synced.length) {
      const lines = withDots(state.lyrics.synced);
      const idx = activeLyricIndex(lines);
      body.innerHTML = art + `<div class="sc-lyrics" id="scLyrics">${lyricsLinesHtml(lines, idx)}</div>`;
      bindLyricClicks(body);
    } else {
      body.innerHTML = art + `<div class="sc-lyrics" style="font-size:15px;font-weight:500;color:var(--color-text-secondary);white-space:pre-line">${esc(state.lyrics.plain || '')}</div>`;
    }
  } else {
    const q = state.queue;
    const cur = q.current;
    const rows = [];
    if (cur) rows.push(`<div class="section-title" style="margin-top:4px">Playing Now</div>` + queueRow(cur, 'Now'));
    if (q.user.length) rows.push(`<div class="section-title">Up Next — Yours</div>` + q.user.map((t) => queueRow(t, 'Next')).join(''));
    const ctx = q.context.filter((t, i) => i > q.index);
    if (ctx.length) rows.push(`<div class="section-title">Up Next — ${esc(cur ? 'From ' + (cur.album || cur.artist) : 'Queue')}</div>` + ctx.map((t) => queueRow(t, '')).join(''));
    if (q.auto.length) rows.push(`<div class="section-title">Autoplay</div>` + q.auto.slice(0, 8).map((t) => queueRow(t, 'Auto')).join(''));
    body.innerHTML = rows.length ? rows.join('') : '<div class="empty"><div class="big">Queue is empty</div>Play a song to start a queue.</div>';
    $$('.q-row', body).forEach((el) => el.addEventListener('click', () => {
      const t = findTrackById(el.dataset.id);
      if (t) playTrack(t);
    }));
  }
}
function queueRow(t, badge) {
  const playing = state.playing && state.playing.id === t.id;
  return `<div class="q-row ${playing ? 'playing' : ''}" data-id="${esc(t.id)}">
    <img src="${esc(imgUrl(t))}" alt="" onerror="this.onerror=null;this.src='${PH}'">
    <div style="min-width:0;flex:1"><div class="t">${esc(t.name)}</div><div class="s">${esc(t.artist)}</div></div>
    ${badge ? `<span class="q-badge">${badge}</span>` : ''}
  </div>`;
}
function withDots(lines) {
  // insert instrumental dot rows for gaps > 4s (desktop InstrumentalDotsRow parity)
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (i > 0 && lines[i].t - lines[i - 1].t > 4) out.push({ t: lines[i - 1].t + 0.5, text: '• • •', dots: true });
    out.push(lines[i]);
  }
  return out;
}
function activeLyricIndex(lines) {
  const cur = audio.currentTime || 0;
  let idx = -1;
  for (let i = 0; i < lines.length; i++) { if (lines[i].t <= cur + 0.15) idx = i; else break; }
  return idx;
}
function bindLyricClicks(root) {
  $$('[data-lyr]', root).forEach((el) => el.addEventListener('click', () => {
    audio.currentTime = parseFloat(el.dataset.lyr);
    audio.play().catch(() => { });
  }));
}
let lastLyricIdx = -2;
function syncLyrics() {
  if (!state.lyrics || !state.lyrics.synced || !state.lyrics.synced.length) return;
  const lines = withDots(state.lyrics.synced);
  const idx = activeLyricIndex(lines);
  if (idx === lastLyricIdx) return;
  lastLyricIdx = idx;
  const apply = (root, big) => {
    if (!root) return;
    const els = $$('.lyr-line', root);
    els.forEach((el, i) => {
      const d = Math.abs(i - idx);
      el.classList.remove('active', 'near1', 'near2', 'far', 'd1', 'd2', 'd3');
      if (i === idx) el.classList.add('active');
      else if (d === 1) el.classList.add(big ? 'd1' : 'near1');
      else if (d === 2) el.classList.add(big ? 'd2' : 'near2');
      else el.classList.add(big ? 'd3' : 'far');
    });
    const active = els[idx];
    if (active) active.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  if (state.sidecar === 'lyrics') apply($('#scLyrics'), false);
  if (state.npOpen) apply($('#npLyrics'), true);
}

/* ---------------- Now Playing ---------------- */
let meshRAF = null, vizRAF = null, npHideTimer = null;
function openNowPlaying() {
  if (!state.playing) { toast('Play a song first', 'warning'); return; }
  state.npOpen = true;
  $('#nowPlaying').classList.add('open');
  renderVizPicker();
  syncNpMeta();
  renderNpLyrics();
  drawAllSeeks();
  startMesh();
  if (typeof npBgStart === 'function') npBgStart();
  resetNpChromeTimer();
}
function closeNowPlaying() {
  state.npOpen = false;
  $('#nowPlaying').classList.remove('open');
  cancelAnimationFrame(meshRAF); cancelAnimationFrame(vizRAF);
  meshRAF = vizRAF = null;
  if (typeof npBgStop === 'function') npBgStop();
}
function renderVizPicker() {
  const styles = [['classic', 'Classic'], ['bars', 'Bars'], ['particles', 'Particles'], ['starfield', 'Starfield'], ['scope', 'Scope']];
  $('#vizPicker').innerHTML = styles.map(([k, l]) => `<button data-viz="${k}" class="${state.viz === k ? 'active' : ''}">${l}</button>`).join('');
  $$('#vizPicker button').forEach((b) => b.addEventListener('click', () => {
    state.viz = b.dataset.viz;
    store.set('viz', state.viz);
    renderVizPicker();
    startMesh();
  }));
}
function renderNpLyrics() {
  const box = $('#npLyrics');
  const t = state.playing;
  if (!t) { box.innerHTML = '<div class="lyr-empty">Nothing playing</div>'; return; }
  if (state.lyricsLoading) { box.innerHTML = '<div class="lyr-empty">Loading lyrics…</div>'; return; }
  if (!state.lyrics || !state.lyrics.success) { box.innerHTML = '<div class="lyr-empty">No lyrics found for this track</div>'; return; }
  if (state.lyrics.synced && state.lyrics.synced.length) {
    const lines = withDots(state.lyrics.synced);
    const idx = activeLyricIndex(lines);
    lastLyricIdx = -2;
    box.innerHTML = lines.map((l, i) => {
      const d = Math.abs(i - idx);
      const cls = l.dots ? 'lyr-dots' : i === idx ? 'active' : d === 1 ? 'd1' : d === 2 ? 'd2' : 'd3';
      return `<div class="lyr-line ${cls}" data-lyr="${l.t}">${esc(l.text) || '&nbsp;'}</div>`;
    }).join('');
    bindLyricClicks(box);
    syncLyrics();
  } else {
    box.innerHTML = `<div style="font-size:19px;font-weight:600;line-height:1.8;color:rgba(255,255,255,0.8);white-space:pre-line;padding-top:16vh">${esc(state.lyrics.plain || '')}</div>`;
  }
}
function renderNowPlaying() { if (state.npOpen) { syncNpMeta(); renderNpLyrics(); } }
let lastMouse = { x: -1, y: -1 };
document.addEventListener('mousemove', (e) => { lastMouse = { x: e.clientX, y: e.clientY }; });
function resetNpChromeTimer() {
  const chrome = $('#npChrome');
  chrome.classList.remove('hidden');
  clearTimeout(npHideTimer);
  npHideTimer = setTimeout(() => {
    // don't hide under a stationary cursor resting on the chrome — the
    // mouseenter event never fires for an element that un-hides under a
    // motionless pointer, so check the last known position instead
    const r = chrome.getBoundingClientRect();
    const over = lastMouse.x >= r.left && lastMouse.x <= r.right && lastMouse.y >= r.top && lastMouse.y <= r.bottom;
    if (over && state.npOpen) { resetNpChromeTimer(); return; }
    chrome.classList.add('hidden');
  }, 3000);
}
/* fluid mesh: animated gradient blobs tinted by the artwork palette */
let meshT = 0, meshPalette = ['#FA2D48', '#7B2FF7', '#2E5CFF', '#FF6B35'];
function startMesh() {
  cancelAnimationFrame(meshRAF); cancelAnimationFrame(vizRAF);
  const mesh = $('#npMesh'), viz = $('#npViz');
  const showViz = state.viz !== 'classic';
  mesh.style.display = showViz ? 'none' : '';
  viz.style.display = showViz ? '' : 'none';
  $('#npBlurBg').style.display = showViz ? 'none' : '';
  extractPalette();
  const draw = () => {
    if (!state.npOpen) return;
    meshT += state.isPlaying ? 0.008 : 0.002;
    const w = mesh.clientWidth, h = mesh.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    if (mesh.width !== w * dpr) { mesh.width = w * dpr; mesh.height = h * dpr; }
    const ctx = mesh.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const blobs = [
      { x: 0.28 + 0.10 * Math.sin(meshT * 0.9), y: 0.30 + 0.08 * Math.cos(meshT * 0.7), r: 0.55, c: meshPalette[0] },
      { x: 0.72 + 0.08 * Math.cos(meshT * 0.6), y: 0.24 + 0.10 * Math.sin(meshT * 0.8), r: 0.5, c: meshPalette[1] },
      { x: 0.60 + 0.09 * Math.sin(meshT * 0.5 + 2), y: 0.78 + 0.07 * Math.cos(meshT * 0.9 + 1), r: 0.55, c: meshPalette[2] },
      { x: 0.20 + 0.07 * Math.cos(meshT * 0.8 + 3), y: 0.75 + 0.09 * Math.sin(meshT * 0.6), r: 0.45, c: meshPalette[3] },
    ];
    ctx.globalCompositeOperation = 'lighter';
    blobs.forEach((b) => {
      const g = ctx.createRadialGradient(b.x * w, b.y * h, 0, b.x * w, b.y * h, b.r * Math.max(w, h) * 0.5);
      g.addColorStop(0, b.c + 'CC');
      g.addColorStop(1, b.c + '00');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
    ctx.globalCompositeOperation = 'source-over';
    meshRAF = requestAnimationFrame(draw);
    if (showViz) drawViz();
  };
  draw();
  if (showViz) { const loop = () => { if (!state.npOpen || state.viz === 'classic') return; drawViz(); vizRAF = requestAnimationFrame(loop); }; loop(); }
}
function drawViz() {
  const cv = $('#npViz');
  const w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  const dpr = window.devicePixelRatio || 1;
  if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const data = analyserData();
  const energy = data ? data.slice(0, 40).reduce((a, b) => a + b, 0) / (40 * 255) : (state.isPlaying ? 0.4 : 0.05);
  if (state.viz === 'bars') {
    const n = 64, bw = w / n;
    for (let i = 0; i < n; i++) {
      const v = data ? data[Math.floor(i / n * data.length * 0.7)] / 255 : 0.1 + 0.1 * Math.sin(i + meshT * 3);
      const bh = Math.max(4, v * h * 0.7);
      const g = ctx.createLinearGradient(0, h, 0, h - bh);
      g.addColorStop(0, '#FA2D48'); g.addColorStop(1, '#FF8FA3');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.roundRect(i * bw + 2, h - bh, bw - 4, bh, 4); ctx.fill();
    }
  } else if (state.viz === 'scope') {
    ctx.strokeStyle = '#FA2D48'; ctx.lineWidth = 2.5; ctx.beginPath();
    const arr = new Uint8Array(analyser ? analyser.fftSize : 256);
    if (analyser) analyser.getByteTimeDomainData(arr);
    for (let x = 0; x < w; x += 3) {
      const v = arr.length ? (arr[Math.floor(x / w * arr.length)] - 128) / 128 : Math.sin(x * 0.02 + meshT * 4) * 0.3;
      const y = h / 2 + v * h * 0.42;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else if (state.viz === 'particles') {
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * Math.PI * 2 + meshT * 0.2;
      const r = (0.12 + ((i * 37) % 100) / 100 * 0.35) * Math.min(w, h) * (1 + energy * 0.6);
      const x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r * 0.7;
      ctx.fillStyle = `rgba(255,${120 + (i % 60)},${140 + (i % 80)},${0.25 + energy * 0.6})`;
      ctx.beginPath(); ctx.arc(x, y, 1.5 + energy * 5 * (((i * 13) % 10) / 10), 0, Math.PI * 2); ctx.fill();
    }
  } else if (state.viz === 'starfield') {
    for (let i = 0; i < 160; i++) {
      const sx = ((i * 97) % 1000) / 1000 * w;
      const sy = (((i * 57) % 1000) / 1000 * h + meshT * (20 + (i % 5) * 22) * (0.3 + energy * 2)) % h;
      ctx.fillStyle = `rgba(255,255,255,${0.2 + ((i * 31) % 100) / 130})`;
      ctx.beginPath(); ctx.arc(sx, sy, 0.6 + (i % 3) * 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}
function extractPalette() {
  const t = state.playing;
  if (!t) return;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 24;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, 24, 24);
      const d = ctx.getImageData(0, 0, 24, 24).data;
      const cols = [];
      for (let i = 0; i < 4; i++) {
        let r = 0, g = 0, b = 0, n = 0;
        for (let p = i * 144; p < (i + 1) * 144 && p < 576; p++) { r += d[p * 4]; g += d[p * 4 + 1]; b += d[p * 4 + 2]; n++; }
        cols.push(`#${[r / n, g / n, b / n].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`);
      }
      meshPalette = cols;
      document.documentElement.style.setProperty('--artwork-vibrant', cols[0]);
    } catch { /* cross-origin blocked: keep default palette */ }
  };
  img.onerror = () => { };
  img.src = imgUrl(t);
}

/* ---------------- modals ---------------- */
function openModal(html) {
  const root = $('#modalRoot');
  root.innerHTML = `<div class="modal-backdrop" id="modalBackdrop"><div class="modal liquid-glass modal-wrap">${html}</div></div>`;
  $('#modalBackdrop').addEventListener('mousedown', (e) => { if (e.target.id === 'modalBackdrop') closeModal(); });
  return root;
}
function closeModal() { $('#modalRoot').innerHTML = ''; }

function openEqModal() {
  ensureAudioGraph();
  const root = openModal(`
    <button class="m-close" id="mClose">${ic('x', 15)}</button>
    <h2>Equalizer &amp; DSP</h2>
    <div class="m-sub">10-band equalizer, applied live through Web Audio. ${actx ? '' : 'Start playback once to enable the audio graph.'}</div>
    <div style="display:flex;align-items:center;gap:10px;margin-bottom:6px">
      <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600"><input type="checkbox" id="eqOn" ${state.eq.on ? 'checked' : ''} style="accent-color:var(--color-accent)"> Enable EQ</label>
      <span style="flex:1"></span>
      <button class="btn-secondary" id="eqReset" style="padding:6px 12px">Reset</button>
    </div>
    <div class="eq-grid" id="eqGrid">
      ${EQ_FREQS.map((f, i) => `<div class="eq-band"><span class="v" id="eqV${i}">${state.eq.gains[i] > 0 ? '+' : ''}${state.eq.gains[i]}dB</span>
        <input type="range" min="-12" max="12" step="0.5" value="${state.eq.gains[i]}" data-band="${i}" aria-label="${f} Hz">
        <span class="f">${f >= 1000 ? (f / 1000) + 'k' : f}</span></div>`).join('')}
    </div>
    <div class="section-title" style="margin:14px 0 8px">Presets</div>
    <div class="eq-presets">${Object.keys(EQ_PRESETS).map((p) => `<button class="chip ${state.eq.preset === p ? 'active' : ''}" data-preset="${p}">${p}</button>`).join('')}</div>
    <div class="m-sub" style="margin-bottom:0">Desktop-only in the original app: AutoEQ headphone profiles (17,703), Mid/Side spatial audio and the Rust DSP core.</div>`);
  $('#mClose').onclick = closeModal;
  $('#eqOn').onchange = (e) => { state.eq.on = e.target.checked; store.set('eq', state.eq); applyEq(); };
  $('#eqReset').onclick = () => { state.eq.gains = EQ_PRESETS.Flat.slice(); state.eq.preset = 'Flat'; store.set('eq', state.eq); applyEq(); closeModal(); openEqModal(); };
  $$('#eqGrid input[type=range]').forEach((r) => r.addEventListener('input', () => {
    const i = +r.dataset.band;
    state.eq.gains[i] = parseFloat(r.value);
    state.eq.preset = 'Custom';
    $('#eqV' + i).textContent = (state.eq.gains[i] > 0 ? '+' : '') + state.eq.gains[i] + 'dB';
    store.set('eq', state.eq);
    applyEq();
  }));
  $$('[data-preset]', root).forEach((b) => b.addEventListener('click', () => {
    state.eq.gains = EQ_PRESETS[b.dataset.preset].slice();
    state.eq.preset = b.dataset.preset;
    state.eq.on = true;
    store.set('eq', state.eq); applyEq();
    closeModal(); openEqModal();
  }));
}

function openSettingsModal() {
  const root = openModal(`
    <button class="m-close" id="mClose">${ic('x', 15)}</button>
    <h2>Settings</h2>
    <div class="m-sub">MusicAPI 3.1.0 — Apple Music-style web player</div>
    <div style="display:grid;gap:14px">
      <label style="display:flex;align-items:center;gap:10px;font-size:13px">Theme
        <span style="flex:1"></span>
        <div class="seg-tabs"><button data-theme="dark" class="${state.settings.theme === 'dark' ? 'active' : ''}">Dark</button><button data-theme="light" class="${state.settings.theme === 'light' ? 'active' : ''}">Light</button></div>
      </label>
      <label style="display:flex;align-items:center;gap:10px;font-size:13px">Stream quality
        <span style="flex:1"></span>
        <div class="seg-tabs">${['320kbps', '160kbps', '96kbps'].map((q) => `<button data-q="${q}" class="${state.settings.quality === q ? 'active' : ''}">${q}</button>`).join('')}</div>
      </label>
      <label style="display:flex;align-items:center;gap:10px;font-size:13px"><input type="checkbox" id="setAutoplay" ${state.settings.autoplay ? 'checked' : ''} style="accent-color:var(--color-accent)"> Autoplay similar songs when the queue ends (Infinite Radio)</label>
      <div style="font-size:12px;color:var(--color-text-secondary);line-height:1.6">Music: JioSaavn, streamed directly by this app — no third-party API, no account. Lyrics: LRCLib. Library, favorites and playlists live in this browser only.</div>
      <div style="display:flex;gap:8px">
        <button class="btn-secondary" id="setExport">Export library (JSON)</button>
        <button class="btn-secondary" id="setClear" style="color:#FF8FA3">Clear library data</button>
      </div>
    </div>`);
  $('#mClose').onclick = closeModal;
  $$('[data-theme]', root).forEach((b) => b.addEventListener('click', () => { applyTheme(b.dataset.theme); closeModal(); }));
  $$('[data-q]', root).forEach((b) => b.addEventListener('click', () => {
    state.settings.quality = b.dataset.q; saveSettings(); updatePlayerUI();
    $$('[data-q]', root).forEach((x) => x.classList.toggle('active', x === b));
    toast('Quality set to ' + b.dataset.q + ' — applies to the next track');
  }));
  $('#setAutoplay').onchange = (e) => { state.settings.autoplay = e.target.checked; saveSettings(); };
  $('#setExport').onclick = () => {
    const blob = new Blob([JSON.stringify({ favorites: [...state.favorites], playlists: state.playlists, history: state.historyList }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'musicapi-library.json'; a.click();
  };
  $('#setClear').onclick = () => {
    if (!confirm('Clear favorites, playlists and history?')) return;
    state.favorites.clear(); state.playlists = []; state.historyList = [];
    saveFavs(); savePlaylists(); saveHistory(); renderSidebarPlaylists(); closeModal(); renderView(); toast('Library cleared');
  };
}

function openCreatePlaylistModal(track) {
  const root = openModal(`
    <button class="m-close" id="mClose">${ic('x', 15)}</button>
    <h2>New Playlist</h2>
    <div class="m-sub">Give it a name${track ? ` — “${esc(track.name)}” will be added to it` : ''}.</div>
    <input class="form-input" id="plName" placeholder="Playlist name" maxlength="60">
    <div class="form-row"><button class="btn-secondary" id="plCancel">Cancel</button><button class="btn-play" id="plCreate">Create</button></div>`);
  $('#mClose').onclick = closeModal;
  $('#plCancel').onclick = closeModal;
  const nameInput = $('#plName');
  nameInput.focus();
  const create = () => {
    const name = nameInput.value.trim();
    if (!name) { nameInput.focus(); return; }
    const p = { id: 'pl_' + Date.now(), name, songs: track ? [normTrack(track)] : [] };
    state.playlists.push(p);
    savePlaylists(); renderSidebarPlaylists(); closeModal();
    toast('Playlist created', 'success');
  };
  $('#plCreate').onclick = create;
  nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') create(); });
}

function openImportPlaylistModal() {
  const root = openModal(`
    <button class="m-close" id="mClose">${ic('x', 15)}</button>
    <h2>Import Playlist</h2>
    <div class="m-sub">Paste a JioSaavn playlist link or ID (e.g. https://www.jiosaavn.com/featured/…/154546814 or just 154546814).</div>
    <input class="form-input" id="plImport" placeholder="Playlist link or ID">
    <div class="form-row"><button class="btn-secondary" id="plCancel">Cancel</button><button class="btn-play" id="plGo">Import</button></div>`);
  $('#mClose').onclick = closeModal;
  $('#plCancel').onclick = closeModal;
  const go = async () => {
    const v = $('#plImport').value.trim();
    const m = v.match(/(\d{6,})/);
    if (!m) { toast('Could not find a playlist ID in that', 'error'); return; }
    closeModal();
    toast('Importing playlist…');
    try {
      const tracks = (await api('/api/playlists/' + encodeURIComponent(m[1]))).map(normTrack);
      if (!tracks.length) { toast('Playlist is empty or not found', 'warning'); return; }
      const p = { id: 'pl_' + Date.now(), name: tracks[0].album || 'Imported Playlist', songs: tracks };
      state.playlists.push(p);
      savePlaylists(); renderSidebarPlaylists();
      toast(`Imported ${tracks.length} songs`, 'success');
      openPlaylistDetail(p);
    } catch { toast('Import failed', 'error'); }
  };
  $('#plGo').onclick = go;
  $('#plImport').addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  $('#plImport').focus();
}

/* ---------------- local files ---------------- */
function initLocalFiles() {
  const input = $('#localFileInput');
  input.addEventListener('change', async () => {
    const files = [...input.files];
    if (!files.length) return;
    let added = 0;
    for (const f of files) {
      if (!f.type.startsWith('audio') && !/\.(mp3|m4a|flac|ogg|wav|aac)$/i.test(f.name)) continue;
      const url = URL.createObjectURL(f);
      const base = f.name.replace(/\.[^.]+$/, '');
      const parts = base.split(' - ');
      const track = {
        id: 'local_' + Date.now() + '_' + added,
        name: parts.length > 1 ? parts.slice(1).join(' - ') : base,
        artist: parts.length > 1 ? parts[0] : 'Local File',
        album: 'Local Media',
        duration: 0,
        local: true,
        localUrl: url,
        image: PH,
      };
      await new Promise((res) => {
        const a = new Audio(url);
        a.addEventListener('loadedmetadata', () => { track.duration = Math.round(a.duration || 0); res(); });
        a.addEventListener('error', res);
        setTimeout(res, 3000);
      });
      state.localSongs.push(normTrack(track));
      added++;
    }
    input.value = '';
    toast(added + ' local file' + (added === 1 ? '' : 's') + ' added');
    if (state.route.type === 'tab' && state.route.tab === 'library') renderView();
  });
}

function downloadCurrent() {
  const t = state.playing;
  if (!t) { toast('Play a song first', 'warning'); return; }
  if (t.local) { toast('Local file — already on your device'); return; }
  const w = window.open('/api/download/' + encodeURIComponent(t.id) + '?quality=' + state.settings.quality, '_blank');
  if (!w) toast('Download blocked — allow popups for this site', 'warning');
  else toast('Download started', 'success');
}

/* ---------------- player chrome wiring ---------------- */
function seekFromEvent(e, el) {
  const r = el.getBoundingClientRect();
  const frac = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
  const dur = audio.duration || parseFloat(state.playing?.duration) || 0;
  if (dur) audio.currentTime = frac * dur;
}
function initPlayerChrome() {
  $('#btnBack').innerHTML = ic('chevL', 15);
  $('#btnForward').innerHTML = ic('chevR', 15);
  $('#btnTheme').innerHTML = state.settings.theme === 'dark' ? ic('sun', 14) : ic('moon', 14);
  $('#btnBack').onclick = goBack;
  $('#btnForward').onclick = goForward;
  $('#btnTheme').onclick = () => applyTheme(state.settings.theme === 'dark' ? 'light' : 'dark');
  $('#pdHeart').innerHTML = ic('heart', 16);
  $('#btnShuffle').innerHTML = ic('shuffle', 16);
  $('#btnPrev').innerHTML = ic('prev', 16);
  $('#btnPlay').innerHTML = ic('play', 15);
  $('#btnNext').innerHTML = ic('next', 16);
  $('#btnRepeat').innerHTML = ic('repeat', 16);
  $('#btnEq').innerHTML = ic('sliders', 16);
  $('#btnLyrics').innerHTML = ic('quote', 16);
  $('#btnQueue').innerHTML = ic('queue', 16);
  $('#btnMute').innerHTML = ic('volume', 16);
  $('#btnExpand').innerHTML = ic('expand', 16);
  $('#btnDownload').innerHTML = ic('download', 16);
  $('#scClose').innerHTML = ic('x', 15);
  $('#pdArtPh').innerHTML = ic('music', 22);

  $('#btnPlay').onclick = togglePlay;
  $('#btnPrev').onclick = prevTrack;
  $('#btnNext').onclick = () => nextTrack(false);
  $('#btnShuffle').onclick = () => {
    state.shuffle = !state.shuffle;
    if (state.shuffle && state.queue.context.length > 1) {
      const cur = state.queue.context[state.queue.index];
      const rest = state.queue.context.filter((t) => t.id !== cur?.id).sort(() => Math.random() - 0.5);
      state.queue.context = cur ? [cur, ...rest] : rest;
      state.queue.index = 0;
    }
    updatePlayerUI(); toast(state.shuffle ? 'Shuffle on' : 'Shuffle off');
  };
  $('#btnRepeat').onclick = () => {
    state.repeat = state.repeat === 'off' ? 'all' : state.repeat === 'all' ? 'one' : 'off';
    updatePlayerUI();
    toast(state.repeat === 'off' ? 'Repeat off' : state.repeat === 'one' ? 'Repeat one' : 'Repeat all');
  };
  $('#pdHeart').onclick = () => { if (state.playing) toggleFavorite(state.playing); };
  $('#pdTrack').onclick = () => { if (state.playing) openNowPlaying(); };
  $('#btnEq').onclick = openEqModal;
  $('#btnLyrics').onclick = () => setSidecar(state.sidecar === 'lyrics' ? null : 'lyrics');
  $('#btnQueue').onclick = () => setSidecar(state.sidecar === 'queue' ? null : 'queue');
  $('#btnExpand').onclick = openNowPlaying;
  $('#btnDownload').onclick = downloadCurrent;
  $('#scTabLyrics').onclick = () => setSidecar('lyrics');
  $('#scTabQueue').onclick = () => setSidecar('queue');
  $('#scClose').onclick = () => setSidecar(null);
  const setVol = (v) => {
    state.settings.volume = v; saveSettings();
    audio.volume = v / 100;
    audio.muted = v === 0;
    $('#volRange').value = v; $('#npVol').value = v;
    $('#btnMute').innerHTML = ic(v === 0 ? 'volumeX' : 'volume', 16);
    $('#npMute').innerHTML = ic(v === 0 ? 'volumeX' : 'volume', 16);
  };
  $('#volRange').value = state.settings.volume;
  $('#volRange').addEventListener('input', (e) => setVol(+e.target.value));
  $('#npVol').value = state.settings.volume;
  $('#npVol').addEventListener('input', (e) => setVol(+e.target.value));
  $('#btnMute').onclick = () => setVol(audio.volume > 0 && !audio.muted ? 0 : (state.settings.volume || 80));
  $('#npMute').onclick = () => setVol(audio.volume > 0 && !audio.muted ? 0 : (state.settings.volume || 80));
  $('#audioSeek').addEventListener('click', (e) => seekFromEvent(e, e.currentTarget));
  $('#npAudioSeek').addEventListener('click', (e) => seekFromEvent(e, e.currentTarget));

  // Now Playing chrome
  $('#npClose').innerHTML = ic('chevD', 18);
  $('#npQueue').innerHTML = ic('queue', 16);
  $('#npExpand').innerHTML = ic('maximize', 16);
  $('#npShuffle').innerHTML = ic('shuffle', 20);
  $('#npPrev').innerHTML = ic('prev', 22);
  $('#npPlay').innerHTML = ic('play', 24);
  $('#npNext').innerHTML = ic('next', 22);
  $('#npRepeat').innerHTML = ic('repeat', 20);
  $('#npEq').innerHTML = ic('sliders', 16);
  $('#npMute').innerHTML = ic('volume', 16);
  $('#npLyricsBtn').innerHTML = ic('quote', 16);
  $('#npQueueBtn').innerHTML = ic('queue', 16);
  $('#npDownload').innerHTML = ic('download', 16);
  $('#npHeart').innerHTML = ic('heart', 18);
  $('#npClose').onclick = closeNowPlaying;
  $('#npPlay').onclick = togglePlay;
  $('#npPrev').onclick = prevTrack;
  $('#npNext').onclick = () => nextTrack(false);
  $('#npShuffle').onclick = () => $('#btnShuffle').click();
  $('#npRepeat').onclick = () => $('#btnRepeat').click();
  $('#npHeart').onclick = () => { if (state.playing) toggleFavorite(state.playing); };
  $('#npEq').onclick = openEqModal;
  $('#npLyricsBtn').onclick = () => { closeNowPlaying(); setSidecar('lyrics'); };
  $('#npQueueBtn').onclick = () => { closeNowPlaying(); setSidecar('queue'); };
  $('#npDownload').onclick = downloadCurrent;
  $('#npQueue').onclick = () => { closeNowPlaying(); setSidecar('queue'); };
  $('#npExpand').onclick = () => {
    const el = document.getElementById('nowPlaying');
    if (document.fullscreenElement) document.exitFullscreen();
    else el.requestFullscreen?.();
  };
  $('#nowPlaying').addEventListener('mousemove', resetNpChromeTimer);
  // keep the chrome visible while the pointer rests on it — otherwise it can
  // auto-hide under a hovering cursor and the click lands on the lyrics below
  $('#npChrome').addEventListener('mouseenter', () => clearTimeout(npHideTimer));
  $('#npChrome').addEventListener('mouseleave', () => resetNpChromeTimer());
  $('#nowPlaying').addEventListener('click', (e) => { if (e.target.id === 'nowPlaying') resetNpChromeTimer(); });
  // artwork 3D tilt + sheen (desktop useTiltTransform parity)
  const art = $('#npArt');
  art.addEventListener('mousemove', (e) => {
    const r = art.getBoundingClientRect();
    const rx = ((e.clientY - r.top) / r.height - 0.5) * -10;
    const ry = ((e.clientX - r.left) / r.width - 0.5) * 12;
    art.style.transform = `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    art.style.setProperty('--sheen', Math.abs(rx) / 10 + 0.4);
    $('#npSheen').style.opacity = String(Math.min(1, Math.abs(rx) / 10 + 0.3));
  });
  art.addEventListener('mouseleave', () => { art.style.transform = ''; $('#npSheen').style.opacity = '0'; });

  // MSM floating chip (back to the search while it runs in background)
  $('#msmChip').onclick = () => { msmShowSplash(state.search.q || ''); };
  $('#msmCancel').onclick = () => { msmSearchId++; msmHideSplash(false); state.search.loading = false; renderSearch(); };
  window.addEventListener('resize', drawAllSeeks);
}
function applyTheme(theme) {
  state.settings.theme = theme; saveSettings();
  document.documentElement.classList.toggle('light', theme === 'light');
  $('#btnTheme').innerHTML = theme === 'dark' ? ic('sun', 14) : ic('moon', 14);
  // keep toasts + gooey search bar on the app's current theme
  if (window.sileo) window.sileo.init({ theme });
  if (gooeySearch) gooeySearch.setTheme(theme);
}

/* ---------------- keyboard ---------------- */
document.addEventListener('keydown', (e) => {
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea';
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    const sb = $('#sidebar');
    if (sb.classList.contains('collapsed')) sb.classList.remove('collapsed');
    $('#sbSearchInput').focus(); $('#sbSearchInput').select();
    return;
  }
  if (typing) return;
  if (e.key === ' ') { e.preventDefault(); togglePlay(); }
  else if (e.key === 'ArrowRight') audio.currentTime = Math.min((audio.duration || 0), audio.currentTime + 10);
  else if (e.key === 'ArrowLeft') audio.currentTime = Math.max(0, audio.currentTime - 10);
  else if (e.key === 'ArrowUp') { e.preventDefault(); audio.volume = Math.min(1, audio.volume + 0.05); $('#volRange').value = audio.volume * 100; }
  else if (e.key === 'ArrowDown') { e.preventDefault(); audio.volume = Math.max(0, audio.volume - 0.05); $('#volRange').value = audio.volume * 100; }
  else if (e.key.toLowerCase() === 'm') audio.muted = !audio.muted;
  else if (e.key.toLowerCase() === 'l') setSidecar(state.sidecar === 'lyrics' ? null : 'lyrics');
  else if (e.key.toLowerCase() === 'n') state.npOpen ? closeNowPlaying() : openNowPlaying();
  else if (e.key === 'Escape' && state.npOpen) closeNowPlaying();
  else if (e.altKey && e.key === 'ArrowLeft') goBack();
  else if (e.altKey && e.key === 'ArrowRight') goForward();
});

/* ---------------- init ---------------- */
function init() {
  document.documentElement.classList.toggle('light', state.settings.theme === 'light');
  // Sileo toasts: bottom-center above the player dock (where the old toasts
  // sat), theme follows the app. Gooey bar theme is set per-mount.
  if (window.sileo) window.sileo.init({ position: 'bottom-center', theme: state.settings.theme });
  initSidebar();
  initPlayerChrome();
  initLocalFiles();
  updatePlayerUI();
  // restore queue context from history for a warm start
  if (state.historyList.length) indexTracks(state.historyList.map((h) => h.track));
  navigate({ type: 'tab', tab: 'home' }, true);
  loadHome().then(() => { if (state.route.type === 'tab' && state.route.tab === 'home') renderHome(); });
  // deep link: ?track=<id>
  const params = new URLSearchParams(location.search);
  const tid = params.get('track');
  if (tid) {
    api('/api/songs/' + encodeURIComponent(tid)).then((t) => { if (t) playTrack(t); }).catch(() => { });
  }
}
init();
