/* MusicAPI 3.3.0 — frontend. YPM-style shell (72px icon rail, segmented
   floating player, cover-color Now Playing), music from the app's own
   JioSaavn backend, MSM search splash animation. */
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
  /* ±10s skip + retry — same glyphs as BeegAPI's player (user's own repo). */
  back10: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/><text x="12" y="16" text-anchor="middle" font-size="8" font-weight="700" fill="currentColor" stroke="none">10</text>',
  fwd10: '<polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/><text x="12" y="16" text-anchor="middle" font-size="8" font-weight="700" fill="currentColor" stroke="none">10</text>',
  retry: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
  minimize: '<path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
};
function ic(name, size = 16, sw = 2) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[name] || ''}</svg>`;
}

/* ---------------- helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* JioSaavn payloads carry HTML entities in text fields (e.g. album
   'Tu Mil Jaaye (From &quot;KING&quot;)'). esc() would re-escape the &
   and the entity would then show literally, so decode entities at the
   data boundary first; esc() re-escapes the real characters safely. */
const _ENT = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: '\u00a0' };
function decodeEntities(s) {
  if (typeof s !== 'string' || s.indexOf('&') === -1) return s;
  let out = s;
  for (let pass = 0; pass < 3; pass++) {
    const next = out.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|quot|apos|lt|gt|nbsp);/g, (m, e) => {
      if (e[0] === '#') {
        const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(n) && n >= 0 && n <= 0x10FFFF ? String.fromCodePoint(n) : m;
      }
      return _ENT[e] ?? m;
    });
    if (next === out) break;
    out = next;
  }
  return out;
}
function decodeDeep(v) {
  if (typeof v === 'string') return decodeEntities(v);
  if (Array.isArray(v)) return v.map(decodeDeep);
  if (v && typeof v === 'object') { for (const k of Object.keys(v)) v[k] = decodeDeep(v[k]); return v; }
  return v;
}
const fmtTime = (s) => { s = Math.max(0, Math.round(Number(s) || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const fmtDur = (d) => { const n = parseInt(d, 10); return Number.isFinite(n) && n > 0 ? fmtTime(n) : '—'; };
const PH = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#242428"/><stop offset="1" stop-color="#0B0B0D"/></linearGradient></defs><rect width="500" height="500" fill="url(#g)"/><text x="250" y="290" font-size="180" text-anchor="middle" fill="rgba(255,255,255,0.35)" font-family="sans-serif">♪</text></svg>');
function imgUrl(t) { const u = (t && (t.image || t.cover)) || ''; return (u && u !== '/static/default-album.png' && !u.includes('default-album')) ? u : PH; }
function imgTag(t, cls = '') { return `<img src="${esc(imgUrl(t))}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${PH}'" class="${cls}">`; }
/* Artist letter avatar: the API often returns no artist image (imgUrl falls
   back to the generic ♪ placeholder). A coloured circle with the artist's
   first letter reads as an identity, not a broken image. Hue is a stable
   hash of the name, so the same artist always gets the same colour. */
function hasRealImage(t) { return imgUrl(t) !== PH; }
function artistAvatar(name, size) {
  const n = String(name || '?').trim() || '?';
  const ch = (n[0] || '?').toUpperCase();
  let h = 0; for (const c of n) h = (h * 31 + c.codePointAt(0)) % 360;
  const px = size ? `width:${size}px;height:${size}px;font-size:${Math.round(size * 0.42)}px;` : '';
  return `<span class="artist-avatar-letter" style="background:hsl(${h} 60% 42%);${px}" aria-hidden="true">${esc(ch)}</span>`;
}
async function api(path) {
  const r = await fetch(path);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return decodeDeep(await r.json());
}
/* App version: live from /api/health (single source of truth in app.py);
   falls back to the release constant until the first health response. */
let APP_VERSION = '3.3.0';
function fetchAppVersion() {
  api('/api/health').then((h) => { if (h && h.version) APP_VERSION = String(h.version); }).catch(() => { /* keep the fallback */ });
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
  const w = $('#toasts');
  if (!w) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  w.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 2600);
}
const store = {
  get(k, d) { try { const v = localStorage.getItem('wf_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('wf_' + k, JSON.stringify(v)); } catch { } },
};

/* ---------------- accents ---------------- */
const ACCENTS = [
  { key: 'lilac', name: 'Lilac' },
  { key: 'sky', name: 'Sky' },
  { key: 'mint', name: 'Mint' },
  { key: 'sun', name: 'Sun' },
  { key: 'rose', name: 'Rose' },
  { key: 'flame', name: 'Flame' },
];

/* ---------------- state ---------------- */
const state = {
  route: { type: 'home' },
  history: [], hIndex: -1,
  home: null, homeLoading: false,
  search: { q: '', filter: 'all', results: null, loading: false, viewAll: null },
  libraryTab: 'Recently Added',
  libSort: 'date', // 'date' (release/added date) | 'title' (A–Z)
  libExpandedAlbum: null, // albumId whose spine is expanded in the Albums view
  favArtists: new Set(store.get('fav_artists', [])),
  favAlbums: new Set(store.get('fav_albums', [])),
  cfTab: 'songs', // coverflow deck kind: songs | albums | playlists | artists
  plView: { q: '', sort: 'default' }, // playlist detail search + sort
  coverMode: 'flow',
  localSongs: [],
  favorites: new Set(store.get('favorites', [])),
  // Normalized metadata of favorited tracks (wf_fav_tracks). wf_favorites
  // stores ids only, and trackIndex is in-memory — without this, a
  // favorited-but-never-played track is not re-indexed after a cold reload
  // (it is in neither history nor discover) and vanishes from Favorites.
  favTracks: store.get('fav_tracks', []),
  playlists: store.get('playlists', []), // {id, name, songs: [track]}
  historyList: store.get('history', []), // {track, at}
  settings: Object.assign({ theme: 'dark', accent: 'lilac', quality: '320kbps', volume: 80, autoplay: true }, store.get('settings', {})),
  // Music source: 'jiosaavn' | 'spotify' | 'gaana' | 'both' (default both —
  // JioSaavn + Spotify + Gaana). Persisted in localStorage as 'source'.
  // fixes searches like Starboy that JioSaavn misses).
  source: store.get('source', 'both'),
  // Now Playing mode: 'audio' (default) | 'video' (custom video player).
  // Persisted in localStorage as 'avMode'.
  avMode: (() => { const m = store.get('avMode', 'audio'); return m === 'video' ? 'video' : 'audio'; })(),
  eq: Object.assign({ on: false, preset: 'Flat', gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }, store.get('eq', {})),
  viz: (() => { const v = store.get('viz', 'classic'); return ['classic', 'bars', 'particles', 'starfield', 'scope'].includes(v) ? v : 'classic'; })(),
  npOpen: false,
  npTab: 'lyrics',
  sidecar: null, // 'lyrics' | 'queue' | null
  scTab: 'lyrics',
  playing: null, // track
  isPlaying: false,
  shuffle: false,
  repeat: 'off', // off | all | one
  queue: { user: [], context: [], auto: [], index: -1, current: null },
  lyrics: null, // {synced: [{t,text}], plain}
  lyricsLoading: false,
  similar: null, // recommendations for NP Similar tab
  similarLoading: false,
  discoverCache: null,
};
const audio = $('#audio');
audio.volume = state.settings.volume / 100;

function saveFavs() { store.set('favorites', [...state.favorites]); }
function saveFavTracks() { store.set('fav_tracks', state.favTracks.slice(0, 200)); }
function saveFavArtists() { store.set('fav_artists', [...state.favArtists]); }
function saveFavAlbums() { store.set('fav_albums', [...state.favAlbums]); }
function toggleFavAlbum(id) {
  if (state.favAlbums.has(id)) { state.favAlbums.delete(id); toast('Removed from favorites', 'info'); }
  else { state.favAlbums.add(id); toast('Album saved to favorites', 'success'); }
  saveFavAlbums();
  if (state.route.type === 'album') renderView();
}
function toggleFavArtist(id, name) {
  if (state.favArtists.has(id)) { state.favArtists.delete(id); toast('Unfollowed ' + name, 'info'); }
  else { state.favArtists.add(id); toast('Following ' + name, 'success'); }
  saveFavArtists();
  if (state.route.type === 'search') renderView();
}
function savePlaylists() { store.set('playlists', state.playlists); }
function saveHistory() { store.set('history', state.historyList.slice(0, 200)); }
function saveSettings() { store.set('settings', state.settings); }

/* track normalization — local files + API tracks share this shape */
function normTrack(t) {
  return {
    id: String(t.id || ''),
    name: decodeEntities(t.name || t.title || 'Unknown Song'),
    artist: decodeEntities(t.artist || t.artists || 'Unknown Artist'),
    album: decodeEntities(t.album || (t.albumName) || ''),
    albumId: t.albumId || (t.album && t.album.id) || (t.album && typeof t.album === 'string' ? 'album:' + t.album : ''),
    // ^ the API song payload carries no album id (backend flattens album to
    // a name string), so group by album name with an 'album:' prefix.
    // loadExpandedAlbum resolves those locally from history.
    artistId: t.artistId || '',
    image: imgUrl(t),
    duration: t.duration || 0,
    year: t.year || '',
    releaseDate: t.releaseDate || '',
    play_url: t.play_url || '',
    // NOTE: do NOT fall back to t.url here — for both sources t.url is a
    // web-page URL (open.spotify.com/track/… / jiosaavn.com/song/…), not
    // audio. Falling back to it made the <audio> element load an HTML
    // page and stall. Spotify tracks play via preview_url (pickUrl).
    preview_url: t.preview_url || '',
    source: t.source || '',
    audio_source: t.audio_source || '',
    downloadUrls: t.downloadUrls || [],
    local: !!t.local,
    localUrl: t.localUrl || '',
  };
}
function artistNames(t) { return String(t.artist || '').split(',').map((s) => s.trim()).filter(Boolean); }

/* ---------------- audio engine: EQ (10-band peaking) + analyser ---------------- */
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

/* LastWave audio bridge (v3.3.0): read-only exposure for mobile-audio.js.
   Crossfade needs the queue; loudness leveling needs the analyser node. */
window.LWBridge = {
  get state() { return state; },
  get graph() {
    if (!eqReady) return null;
    return { actx: actx, analyser: analyser, eqIn: eqNodes[0] };
  },
  ensureAudioGraph: ensureAudioGraph,
};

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

/* ---------------- player ---------------- */
function pickUrl(track) {
  if (track.local) return track.localUrl;
  const q = state.settings.quality;
  const urls = (track.downloadUrls || []).slice().sort((a, b) => parseInt(a.quality) - parseInt(b.quality));
  const hit = urls.find((u) => String(u.quality).includes(String(parseInt(q))));
  if (hit) return hit.url;
  // Spotify tracks have no full stream (DRM): play_url is "" and the
  // 30s preview_url is the playable URL. Full (YouTube) audio, when
  // resolved, lands in play_url — so it still wins here. A web-page URL
  // (open.spotify.com/track/… etc.) is never audio — skip it.
  const pu = track.play_url || '';
  if (pu && !/open\.spotify\.com|jiosaavn\.com\/song/.test(pu)) return pu;
  return track.preview_url || (urls.length ? urls[urls.length - 1].url : '');
}
/* ---------------- HLS playback (Gaana) ----------------
   Gaana streams are HLS (.m3u8). Safari plays them natively; Chromium /
   Firefox need hls.js (vendored: /static/js/vendor/hls.min.js, v1.7.4).
   One shared Hls instance, destroyed when the source changes. Never
   invents a URL — only attaches what pickUrl returned. */
let hls = null;
function loadAudioUrl(url) {
  if (hls) { try { hls.destroy(); } catch { } hls = null; }
  const isHls = /\.m3u8(\?|$)/i.test(url || '');
  if (isHls && window.Hls && window.Hls.isSupported()) {
    hls = new window.Hls({ maxBufferLength: 30 });
    hls.loadSource(url);
    hls.attachMedia(audio);
    hls.on(window.Hls.Events.ERROR, (_e, data) => {
      if (data && data.fatal) console.warn('hls fatal', data.type, data.details);
    });
  } else if (isHls && audio.canPlayType('application/vnd.apple.mpegurl')) {
    audio.src = url; // Safari native HLS
  } else if (isHls) {
    toast('HLS not supported in this browser — try Safari', 'error');
    audio.removeAttribute('src');
    try { audio.load(); } catch { }
  } else {
    audio.src = url;
  }
}

/* ---------------- Custom video player: Audio / Video toggle ----------------
   Video mode plays a YouTube video's DIRECT streams in our own <video>
   (no embed, no YouTube branding). YouTube serves no combined
   video+audio format for these videos (verified live), so the player
   plays TWO streams in sync: video-only mp4 in #mvVideo + audio-only
   m4a in the hidden #mvAudio (see video.py). Controls follow the
   BeegAPI player pattern (user's own repo): centre play button,
   hover controls auto-hiding after ~2.6s, bottom progress bar with
   drag-seek, centred timecode, ±10s skip, volume, fullscreen, error
   overlay + Retry, and an honest "Switch to audio" fallback. */
let mvBound = false;
let mvData = null;      // last /api/video/resolve payload for this track
let mvTrackId = null;   // track.id the resolve belongs to
let mvQuality = null;   // chosen height, null = server default (720p)
let mvRetried = false;  // one fresh-URL retry per load, BeegAPI-style
let mvCtrlTimer = null;
let mvWasPlaying = false; // audio was playing when entering video mode
const mvV = () => $('#mvVideo');
const mvA = () => $('#mvAudio');
const mvWrap = () => $('#mvWrap');

function mvFmt(s) {
  if (!Number.isFinite(s) || s < 0) return '0:00';
  return fmtTime(Math.floor(s));
}
function mvShowControls() {
  const w = mvWrap(); if (!w) return;
  w.classList.add('show-ctrl');
  clearTimeout(mvCtrlTimer);
  mvCtrlTimer = setTimeout(() => w.classList.remove('show-ctrl'), 2600);
}
function mvSyncCentre() {
  const v = mvV(), c = $('#mvCentre'), w = mvWrap();
  if (!v || !c) return;
  c.innerHTML = v.paused ? ic('play', 40) : ic('pause', 40);
  c.classList.toggle('faint', !v.paused);
  if (w) w.classList.toggle('is-paused', v.paused);
  const pp = $('#mvPlayPause');
  if (pp) { pp.innerHTML = v.paused ? ic('play', 20) : ic('pause', 20); pp.setAttribute('aria-label', v.paused ? 'Play' : 'Pause'); }
}
function mvUpdateTime() {
  const v = mvV(); if (!v) return;
  const t = $('#mvTime'); if (t) t.textContent = mvFmt(v.currentTime) + ' / ' + mvFmt(v.duration);
  const f = $('#mvProgressFill'), k = $('#mvProgressKnob');
  if (v.duration && f && k) {
    const p = (v.currentTime / v.duration) * 100;
    f.style.width = p + '%'; k.style.left = p + '%';
  }
}
function mvShowError(msg) {
  const e = $('#mvError'); if (e) e.hidden = false;
  const s = $('#mvErrSub'); if (s) s.textContent = msg;
  const c = $('#mvCentre'); if (c) c.style.display = 'none';
  const sp = $('#mvSpinner'); if (sp) sp.style.display = 'none';
  mvSyncCentre();
}
function mvHideError() {
  const e = $('#mvError'); if (e) e.hidden = true;
  const c = $('#mvCentre'); if (c) c.style.display = '';
}
function mvSetTitle() {
  const t = $('#mvTitle');
  if (t) t.textContent = mvData ? ('Video · ' + (mvData.title || '')) : '';
}
function mvFillQuality() {
  const sel = $('#mvQuality'); if (!sel || !mvData) return;
  sel.innerHTML = mvData.video.map((f) => `<option value="${f.height}"${f.height === (mvQuality || mvData.default_quality) ? ' selected' : ''}>${f.height}p</option>`).join('');
}
function mvAttach(quality, resumeAt = 0, wasPaused = false) {
  const v = mvV(), a = mvA();
  if (!v || !a || !mvData) return;
  const fmt = (quality ? mvData.video.find((f) => f.height === quality) : null)
    || mvData.video.find((f) => f.height === mvData.default_quality)
    || mvData.video[0];
  mvQuality = fmt.height;
  mvHideError();
  const sp = $('#mvSpinner'); if (sp) sp.style.display = 'flex';
  v.muted = true; // video-only stream carries no audio track anyway
  v.src = fmt.url;
  a.src = mvData.audio.url;
  a.volume = parseFloat($('#mvVol')?.value ?? 0.8);
  a.muted = false;
  mvRetried = false;
  const playBoth = () => {
    const p1 = a.play().catch(() => null);
    const p2 = v.play().catch(() => null);
    Promise.all([p1, p2]).then(() => {
      if (resumeAt > 0.5) { try { v.currentTime = resumeAt; a.currentTime = resumeAt; } catch { } }
      if (wasPaused) { v.pause(); a.pause(); }
      mvSyncCentre();
    });
  };
  if (resumeAt > 0.5) {
    // Seek after metadata loads so the seek lands on the new stream.
    const onMeta = () => {
      try { v.currentTime = resumeAt; a.currentTime = resumeAt; } catch { }
      if (!wasPaused) playBoth(); else { v.pause(); a.pause(); }
      mvSyncCentre();
    };
    v.addEventListener('loadedmetadata', onMeta, { once: true });
  } else {
    playBoth();
  }
  mvFillQuality();
  mvSetTitle();
}
async function loadVideoForTrack(track) {
  const v = mvV(); if (!v || !track) return;
  mvTrackId = track.id;
  mvData = null;
  mvHideError();
  const sp = $('#mvSpinner'); if (sp) sp.style.display = 'flex';
  const titleEl = $('#mvTitle'); if (titleEl) titleEl.textContent = 'Finding video…';
  try {
    const artist = artistNames(track)[0] || track.artist || '';
    const d = await api('/api/video/resolve?title=' + encodeURIComponent(track.name) + '&artist=' + encodeURIComponent(artist));
    if (mvTrackId !== track.id) return; // superseded by a newer track
    if (!d || !d.video || !d.audio) throw new Error('no video');
    mvData = d;
    mvQuality = null;
    mvAttach(null);
  } catch (e) {
    if (mvTrackId !== track.id) return;
    if (sp) sp.style.display = 'none';
    mvShowError('No playable video was found for this song. The audio version still works.');
  }
}
function mvTogglePlay() {
  const v = mvV(), a = mvA(); if (!v || !a) return;
  if (v.paused) { a.play().catch(() => { }); v.play().catch(() => { }); }
  else { v.pause(); a.pause(); }
  mvSyncCentre(); mvShowControls();
}
function mvSeekTo(clientX) {
  const v = mvV(), a = mvA(), p = $('#mvProgress');
  if (!v || !p || !v.duration) return;
  const r = p.getBoundingClientRect();
  const t = Math.max(0, Math.min(v.duration, ((clientX - r.left) / r.width) * v.duration));
  try { v.currentTime = t; a.currentTime = t; } catch { }
  mvUpdateTime();
}
function mvSkip(sec) {
  const v = mvV(), a = mvA(); if (!v) return;
  const t = Math.max(0, Math.min(v.duration || 0, (v.currentTime || 0) + sec));
  try { v.currentTime = t; a.currentTime = t; } catch { }
  mvUpdateTime(); mvShowControls();
}
function bindVideoPlayer() {
  if (mvBound) return; mvBound = true;
  const v = mvV(), a = mvA(), w = mvWrap();
  if (!v || !a || !w) return;
  $('#mvPlayPause').innerHTML = ic('play', 20);
  $('#mvMute').innerHTML = ic('volume', 20);
  $('#mvBack10').innerHTML = ic('back10', 20);
  $('#mvFwd10').innerHTML = ic('fwd10', 20);
  $('#mvFs').innerHTML = ic('expand', 20);
  $('#mvVol').value = (state.settings.volume ?? 80) / 100;
  // Play state + spinner + drift sync (video clock is the master).
  v.addEventListener('play', () => { state.isPlaying = true; mvSyncCentre(); mvShowControls(); updatePlayButtons(); });
  v.addEventListener('pause', () => { state.isPlaying = false; mvSyncCentre(); updatePlayButtons(); });
  v.addEventListener('playing', () => { const sp = $('#mvSpinner'); if (sp) sp.style.display = 'none'; });
  v.addEventListener('canplay', () => { const sp = $('#mvSpinner'); if (sp) sp.style.display = 'none'; });
  v.addEventListener('waiting', () => { const sp = $('#mvSpinner'); if (sp) sp.style.display = 'flex'; });
  v.addEventListener('timeupdate', () => {
    mvUpdateTime();
    // Keep the separate audio stream glued to the video clock.
    if (a && !a.paused && Math.abs((v.currentTime || 0) - (a.currentTime || 0)) > 0.35) {
      try { a.currentTime = v.currentTime; } catch { }
    }
  });
  v.addEventListener('loadedmetadata', mvUpdateTime);
  v.addEventListener('ended', () => {
    a.pause();
    if (state.repeat === 'one') { try { v.currentTime = 0; a.currentTime = 0; } catch { } v.play().catch(() => { }); a.play().catch(() => { }); }
    else nextTrack(true);
  });
  a.addEventListener('waiting', () => { const sp = $('#mvSpinner'); if (sp) sp.style.display = 'flex'; });
  // Fatal error: once with a FRESH url via /api/video/stream, then overlay.
  const onErr = () => {
    const sp = $('#mvSpinner'); if (sp) sp.style.display = 'none';
    if (!mvRetried && mvData) {
      mvRetried = true;
      const q = mvQuality || mvData.default_quality;
      v.src = '/api/video/stream?id=' + encodeURIComponent(mvData.video_id) + '&quality=' + q;
      a.src = '/api/video/stream?id=' + encodeURIComponent(mvData.video_id) + '&kind=audio';
      v.play().catch(() => { }); a.play().catch(() => { });
      return;
    }
    mvShowError('This video could not be played. Check your connection and try again.');
  };
  v.addEventListener('error', onErr);
  a.addEventListener('error', onErr);
  // Controls auto-hide + tap behaviour (BeegAPI pattern).
  w.addEventListener('mousemove', mvShowControls);
  w.addEventListener('touchstart', mvShowControls, { passive: true });
  mvShowControls();
  let lastTapAt = 0, lastTapX = 0;
  v.addEventListener('click', (e) => {
    const now = Date.now();
    const touchUI = window.matchMedia('(hover:none)').matches;
    if (touchUI && now - lastTapAt < 300) {
      const r = v.getBoundingClientRect();
      const x = (e.clientX || 0) - r.left;
      if (Math.abs(x - lastTapX) < 80) {
        mvSkip(x < r.width / 2 ? -10 : 10);
        lastTapAt = 0;
        return;
      }
    }
    lastTapAt = now;
    lastTapX = (e.clientX || 0) - v.getBoundingClientRect().left;
    mvTogglePlay();
  });
  const prog = $('#mvProgress');
  if (prog) prog.addEventListener('pointerdown', (e) => {
    mvSeekTo(e.clientX);
    try { prog.setPointerCapture(e.pointerId); } catch { }
    mvShowControls();
    const mv = (ev) => mvSeekTo(ev.clientX);
    const up = () => { prog.removeEventListener('pointermove', mv); prog.removeEventListener('pointerup', up); prog.removeEventListener('pointercancel', up); };
    prog.addEventListener('pointermove', mv);
    prog.addEventListener('pointerup', up);
    prog.addEventListener('pointercancel', up);
  });
  $('#mvPlayPause').addEventListener('click', (e) => { e.stopPropagation(); mvTogglePlay(); });
  $('#mvMute').addEventListener('click', (e) => {
    e.stopPropagation();
    a.muted = !a.muted;
    $('#mvMute').innerHTML = a.muted ? ic('volumeX', 20) : ic('volume', 20);
    $('#mvVol').value = a.muted ? 0 : (a.volume || 0.8);
  });
  $('#mvVol').addEventListener('input', (e) => {
    a.volume = parseFloat(e.target.value);
    a.muted = a.volume === 0;
    $('#mvMute').innerHTML = a.muted ? ic('volumeX', 20) : ic('volume', 20);
  });
  $('#mvBack10').addEventListener('click', (e) => { e.stopPropagation(); mvSkip(-10); });
  $('#mvFwd10').addEventListener('click', (e) => { e.stopPropagation(); mvSkip(10); });
  $('#mvQuality').addEventListener('change', (e) => {
    if (!mvData) return;
    const t = v.currentTime || 0, wasPaused = v.paused;
    mvAttach(parseInt(e.target.value, 10), t, wasPaused);
  });
  $('#mvFs').addEventListener('click', (e) => {
    e.stopPropagation();
    if (document.fullscreenElement) document.exitFullscreen();
    else if (w.requestFullscreen) w.requestFullscreen();
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); // iOS Safari
  });
  $('#mvRetry').addEventListener('click', () => {
    mvHideError();
    if (state.playing) loadVideoForTrack(state.playing);
  });
  $('#mvToAudio').addEventListener('click', () => setAvMode('audio'));
}
function setAvMode(mode) {
  if (mode !== 'audio' && mode !== 'video') return;
  if (state.avMode === mode) return;
  state.avMode = mode;
  try { store.set('avMode', mode); } catch { }
  const np = $('#nowPlaying');
  if (np) np.classList.toggle('av-video', mode === 'video');
  $$('#avToggle .av-btn').forEach((b) => b.classList.toggle('active', b.dataset.av === mode));
  const w = mvWrap();
  if (w) w.hidden = mode !== 'video';
  if (mode === 'video') {
    mvWasPlaying = !audio.paused;
    audio.pause();
    bindVideoPlayer();
    mvSyncCentre();
    if (state.playing) loadVideoForTrack(state.playing);
    else toast('Play a song first, then switch to Video', 'warning');
  } else {
    const v = mvV(), a = mvA();
    if (v) v.pause();
    if (a) a.pause();
    if (state.playing && mvWasPlaying) audio.play().catch(() => { });
    mvWasPlaying = false;
  }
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
  state.similar = null;
  ensureAudioGraph();
  if (actx && actx.state === 'suspended') actx.resume();
  loadAudioUrl(url); // HLS (Gaana) goes through hls.js, everything else direct
  audio.play().catch((e) => {
    // only autoplay blocks get a toast; network failures are reported
    // by the audio 'error' handler instead
    if (e && e.name === 'NotAllowedError') toast('Playback blocked — tap play again', 'warning');
    else console.warn('play failed', e);
  });
  recordHistory(track);
  loadLyrics(track);
  updatePlayerUI();
  if (state.avMode === 'video') loadVideoForTrack(track);
  if (state.npOpen) renderNowPlaying();
  if (state.sidecar) renderSidecar();
}
function recordHistory(track) {
  state.historyList = state.historyList.filter((h) => h.track.id !== track.id);
  state.historyList.unshift({ track: normTrack(track), at: Date.now() });
  state.historyList = state.historyList.slice(0, 200);
  saveHistory();
}
function togglePlay() {
  if (state.avMode === 'video' && state.playing) { mvTogglePlay(); return; }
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
  const cur = state.avMode === 'video' ? (mvV()?.currentTime || 0) : audio.currentTime;
  if (cur > 3) {
    if (state.avMode === 'video') { try { mvV().currentTime = 0; mvA().currentTime = 0; } catch { } }
    else audio.currentTime = 0;
    return;
  }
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
    const p = new URLSearchParams({ artist, title: track.name });
    if (track.duration > 0) p.set('duration', Math.round(track.duration));
    // LiriQo also resolves by Spotify URL when the track is a Spotify one.
    if (track.id && String(track.id).startsWith('sp:')) p.set('url', 'https://open.spotify.com/track/' + String(track.id).slice(3));
    const d = await api('/api/lyrics?' + p.toString());
    state.lyrics = d.success ? d : null;
  } catch { state.lyrics = null; }
  state.lyricsLoading = false;
  if (state.sidecar === 'lyrics') renderSidecar();
  if (state.npOpen) renderNpPanel();
}
async function loadSimilar(track) {
  if (!track || state.similar) return;
  state.similarLoading = true;
  try {
    const recs = await api('/api/recommendations/' + encodeURIComponent(track.id));
    state.similar = (Array.isArray(recs) ? recs : []).filter((t) => t.id !== track.id).map(normTrack);
    indexTracks(state.similar);
  } catch { state.similar = []; }
  state.similarLoading = false;
  if (state.npOpen && state.npTab === 'similar') renderNpPanel();
}

/* ---------------- Spotify full audio (YouTube via spotDL) ----------------
   Spotify tracks play the 30s preview by default. This resolves the full
   track (YouTube-matched audio — NOT Spotify audio) on demand and swaps
   the player source, keeping the current position. Failure just keeps
   the preview playing; nothing fake is ever substituted. */
let fullAudioLoading = false;
async function fetchFullAudio(trackId) {
  const id = trackId || state.playing?.id;
  if (!id || !String(id).startsWith('sp:') || fullAudioLoading) return;
  fullAudioLoading = true;
  toast('Resolving full audio via YouTube…', 'info');
  try {
    const d = await api('/api/spotify/full-audio/' + encodeURIComponent(id));
    if (d && d.play_url) {
      if (state.playing && state.playing.id === id) {
        // Swap the live player source, keeping position.
        const pos = audio.currentTime || 0;
        const t = normTrack(state.playing);
        t.play_url = d.play_url;
        t.audio_source = 'youtube';
        state.playing = t;
        loadAudioUrl(d.play_url);
        audio.currentTime = Math.min(pos, 5);
        audio.play().catch(() => { });
      } else {
        // Not playing yet — resolve first, then play the full track.
        let t = trackById(id);
        if (!t) { try { t = normTrack(await api('/api/songs/' + encodeURIComponent(id))); } catch { t = null; } }
        if (t) { t = normTrack(t); t.play_url = d.play_url; t.audio_source = 'youtube'; playTrack(t); }
      }
      toast('Full audio (YouTube)', 'success');
    } else {
      toast('Full audio unavailable — playing 30s preview', 'warning');
    }
  } catch { toast('Full audio unavailable — playing 30s preview', 'warning'); }
  fullAudioLoading = false;
  updatePlayerUI();
}

/* audio events */
audio.addEventListener('play', () => { state.isPlaying = true; updatePlayButtons(); });
audio.addEventListener('pause', () => { state.isPlaying = false; updatePlayButtons(); });
audio.addEventListener('ended', () => nextTrack(true));
audio.addEventListener('loadedmetadata', () => { updateTimeUI(); });
audio.addEventListener('timeupdate', () => { updateTimeUI(); syncLyrics(); });
audio.addEventListener('error', () => { if (audio.src) toast('Stream failed — try another track', 'error'); });

function updateTimeUI() {
  const dur = audio.duration || parseFloat(state.playing?.duration) || 0;
  const cur = audio.currentTime || 0;
  const frac = dur ? Math.min(1, cur / dur) : 0;
  const curEl = $('#mpCur'), durEl = $('#mpDur');
  if (curEl) curEl.textContent = fmtTime(cur);
  if (durEl) durEl.textContent = fmtTime(dur);
  const fill = $('#mpFill'), edge = $('#mpEdge');
  if (fill) fill.style.width = (frac * 100) + '%';
  if (edge) edge.style.left = (frac * 100) + '%';
  if (state.npOpen) {
    const nc = $('#npCur'), nd = $('#npDur');
    if (nc) nc.textContent = fmtTime(cur);
    if (nd) nd.textContent = fmtTime(dur);
    const nf = $('#npFill'), ne = $('#npEdge');
    if (nf) nf.style.width = (frac * 100) + '%';
    if (ne) ne.style.left = (frac * 100) + '%';
  }
  // progress segment hover lyric line
  const lyr = $('#mpLyric');
  if (lyr) {
    if (state.lyrics && state.lyrics.synced && state.lyrics.synced.length) {
      const lines = withDots(state.lyrics.synced);
      const idx = activeLyricIndex(lines);
      lyr.textContent = idx >= 0 ? lines[idx].text : '';
    } else {
      lyr.textContent = '';
    }
  }
}
function updatePlayButtons() {
  // Icon AND label stay in sync: the static title="Play" in the template
  // used to survive every state change, so tooltips/screen readers always
  // read "Play" even while the pause icon showed.
  const label = state.isPlaying ? 'Pause' : 'Play';
  const playIco = state.isPlaying ? ic('pause', 15) : ic('play', 15);
  const mp = $('#mpPlay'); if (mp) { mp.innerHTML = playIco; mp.title = label; mp.setAttribute('aria-label', label); }
  const np = $('#npPlay'); if (np) { np.innerHTML = state.isPlaying ? ic('pause', 24) : ic('play', 24); np.title = label; np.setAttribute('aria-label', label); }
  $$('.tt-row.playing .tt-num').forEach((el) => { el.innerHTML = state.isPlaying ? '<span class="eq-bars"><i></i><i></i><i></i></span>' : ic('play', 12); });
  $$('.track-card.playing').forEach((el) => { el.classList.toggle('is-playing', state.isPlaying); });
  syncDetailRows();
}
/* Keep album (.detail-row) and playlist (.pl-row) rows in sync with the
   playing track: those views render once, so the .playing class and the
   number / equalizer icon would otherwise go stale when another row
   starts playing. Called from updatePlayButtons() on every track change
   and on play/pause. */
function syncDetailRows() {
  const id = state.playing ? state.playing.id : null;
  const eq = '<span class="eq-bars"><i></i><i></i><i></i></span>';
  $$('.detail-row').forEach((el) => {
    const on = el.dataset.id === id;
    el.classList.toggle('playing', on);
    const num = el.querySelector('.detail-num');
    if (num) num.innerHTML = on ? (state.isPlaying ? eq : ic('play', 12)) : (Number(el.dataset.num) + 1);
  });
  $$('.pl-row').forEach((el) => {
    const on = el.dataset.id === id;
    el.classList.toggle('playing', on);
    const num = el.querySelector('.pl-num');
    if (num) num.innerHTML = on ? (state.isPlaying ? eq : ic('play', 12)) : (Number(el.dataset.num) + 1);
  });
}
function qualityLabel() {
  const q = state.settings.quality;
  return q === '320kbps' ? '320kbps AAC' : q === '160kbps' ? '160kbps AAC' : q;
}
function updatePlayerUI() {
  const t = state.playing;
  // keep the coverflow center play/pause overlay in sync
  if (state.route.type === 'library' && state.libraryTab === 'Cover Flow' && document.querySelector('.cf-card')) cfGo(cfIndex, true);
  const art = $('#mpArt');
  if (t) {
    art.innerHTML = `<img src="${esc(imgUrl(t))}" alt="" onerror="this.onerror=null;this.src='${PH}'">`;
    $('#mpTitle').textContent = t.name;
    const sub = $('#mpSub');
    // plain text, not a link: the whole #mpNow segment opens Now Playing,
    // and a nested link would swallow the center click
    sub.textContent = t.artist + (t.album ? ' • ' + t.album : '')
      + (t.audio_source === 'spotify-preview' ? ' • Preview 30s'
        : t.audio_source === 'youtube' ? ' • YouTube audio'
        : t.audio_source === 'gaana-hls' ? ' • Gaana HLS'
        : t.audio_source === 'gaana' ? ' • Gaana' : '');
    const heart = $('#mpHeart');
    heart.innerHTML = ic('heart', 16);
    heart.classList.toggle('liked', state.favorites.has(t.id));
    $('#mpNow').style.cursor = 'pointer';
  } else {
    art.innerHTML = '<div class="ph">' + ic('music', 22) + '</div>';
    $('#mpTitle').textContent = 'Nothing playing';
    $('#mpSub').textContent = 'Pick a song to start listening';
    const heart = $('#mpHeart');
    heart.innerHTML = ic('heart', 16);
    heart.classList.remove('liked');
  }
  const sh = $('#mpShuffle');
  if (sh) sh.classList.toggle('on', state.shuffle);
  const rep = $('#mpRepeat');
  if (rep) {
    rep.classList.toggle('on', state.repeat !== 'off');
    rep.innerHTML = state.repeat === 'one' ? ic('repeat1', 16) : ic('repeat', 16);
  }
  updateTimeUI(); updatePlayButtons();
  if (state.npOpen) syncNpMeta();
}
function syncNpMeta() {
  const t = state.playing; if (!t) return;
  $('#npTitle').textContent = t.name;
  // lyrics-column header (left): "From {album}" + big title + artist
  const from = $('#npFrom'); if (from) from.textContent = t.album ? 'From ' + t.album : '';
  const lt = $('#npLyricsTitle'); if (lt) lt.textContent = t.name;
  const la = $('#npLyricsArtist'); if (la) la.textContent = t.artist;
  const sub = $('#npSub');
  sub.innerHTML = '';
  const a = document.createElement('a');
  a.href = 'javascript:void(0)'; a.textContent = t.artist;
  a.onclick = () => { closeNowPlaying(); openArtistByName(t.artist); };
  sub.appendChild(a);
  sub.appendChild(document.createTextNode(t.album ? ' • ' + t.album : ''));
  const q = $('#npQuality'); q.style.display = ''; q.textContent = qualityLabel();
  // Spotify preview tracks: the quality pill becomes the full-audio action.
  if (t.audio_source === 'spotify-preview') {
    q.textContent = 'Preview • 30s — tap for full audio';
    q.style.cursor = 'pointer';
    q.onclick = fetchFullAudio;
  } else if (t.audio_source === 'youtube') {
    q.textContent = 'Full audio • YouTube';
    q.style.cursor = '';
    q.onclick = null;
  } else if (t.audio_source === 'gaana-hls') {
    q.textContent = 'Gaana HLS • 128kbps';
    q.style.cursor = '';
    q.onclick = null;
  } else { q.style.cursor = ''; q.onclick = null; }
  const heart = $('#npHeart');
  heart.innerHTML = ic('heart', 18);
  heart.classList.toggle('liked', state.favorites.has(t.id));
  $('#npShuffle').classList.toggle('on', state.shuffle);
  const r = $('#npRepeat'); r.classList.toggle('on', state.repeat !== 'off');
  r.innerHTML = state.repeat === 'one' ? ic('repeat1', 20) : ic('repeat', 20);
  const art = $('#npArt');
  const old = art.querySelector('img'); if (old) old.remove();
  const img = document.createElement('img');
  img.src = imgUrl(t); img.alt = '';
  img.onerror = function () { this.onerror = null; this.src = PH; };
  art.prepend(img);
  const npPlayEl = $('#npPlay');
  npPlayEl.innerHTML = state.isPlaying ? ic('pause', 24) : ic('play', 24);
  npPlayEl.title = state.isPlaying ? 'Pause' : 'Play';
  npPlayEl.setAttribute('aria-label', state.isPlaying ? 'Pause' : 'Play');
}

/* ---------------- lyrics helpers ---------------- */
function withDots(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (i > 0 && (l.t - lines[i - 1].t) > 4) {
      out.push({ t: (l.t + lines[i - 1].t) / 2, text: '• • •', dot: true });
    }
    out.push(l);
  }
  return out;
}
function activeLyricIndex(lines) {
  const t = audio.currentTime || 0;
  let idx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].t <= t + 0.15) idx = i; else break;
  }
  return idx;
}
let lastLyricIdx = -1;
// NP lyrics auto-scroll guards (v3.2.2 lyrics-scroll fix).
// Root cause of the "top lines missing" bug: renderNpLyrics() calls
// syncLyrics() right after injecting the lines, and syncLyrics() called
// act.scrollIntoView({block:'center'}) unconditionally. Opening NP mid-song
// (or the async lyrics load finishing while NP is open) therefore centred
// the current line at once and pushed the first lyric lines above the
// visible area. The header sits outside the scroll container, so this jump
// -- not the top tabs overlapping the content -- hid the top lines.
let npLyricsRenderedAt = 0; // last time NP lyrics HTML was (re)built
let npLyricsUserScrolledAt = 0; // last manual scroll inside #npPanel
let npLyricsProgrammaticAt = 0; // last scrollIntoView we triggered ourselves
let npLyricsScrollBound = false;
function resetNpLyricsScroll() {
  // #npPanel persists across opens; .np-lyrics is recreated per render.
  // Reset both so the first lines are visible when NP opens.
  const panel = $('#npPanel');
  if (panel) panel.scrollTop = 0;
  const inner = panel && panel.querySelector('.np-lyrics');
  if (inner) inner.scrollTop = 0;
}
function bindNpLyricsScroll() {
  if (npLyricsScrollBound) return;
  const panel = $('#npPanel');
  if (!panel) return;
  npLyricsScrollBound = true;
  // capture phase: scroll events from the inner .np-lyrics don't bubble
  panel.addEventListener('scroll', () => {
    if (Date.now() - npLyricsProgrammaticAt < 800) return; // our own smooth scroll
    npLyricsUserScrolledAt = Date.now();
  }, true);
}
function npLyricsMayAutoScroll(idx) {
  // Don't jump on open / right after a (re)render: the user should see the
  // top of the lyrics first.
  if (Date.now() - npLyricsRenderedAt < 2500) return false;
  // Still in the first lines: they are already visible at the top.
  if (idx <= 1) return false;
  // The user scrolled by hand recently: don't yank the view away.
  if (Date.now() - npLyricsUserScrolledAt < 5000) return false;
  return true;
}
function syncLyrics() {
  if (!state.lyrics || !state.lyrics.synced || !state.lyrics.synced.length) return;
  const lines = withDots(state.lyrics.synced);
  const idx = activeLyricIndex(lines);
  if (idx === lastLyricIdx) return;
  lastLyricIdx = idx;
  // sidecar lyrics
  if (state.sidecar === 'lyrics') {
    $$('#scBody .lyric-line').forEach((el, i) => {
      const d = Math.abs(i - idx);
      el.classList.toggle('active', i === idx);
      el.classList.toggle('d1', d === 1);
      el.classList.toggle('d2', d === 2);
      el.classList.toggle('d3', d > 2);
    });
    const act = $('#scBody .lyric-line.active');
    if (act) act.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  // NP lyrics
  if (state.npOpen && state.npTab === 'lyrics') {
    $$('#npPanel .lyric-line').forEach((el, i) => {
      const d = Math.abs(i - idx);
      el.classList.toggle('active', i === idx);
      el.classList.toggle('d1', d === 1);
      el.classList.toggle('d2', d === 2);
      el.classList.toggle('d3', d > 2);
    });
    const act = $('#npPanel .lyric-line.active');
    if (act && npLyricsMayAutoScroll(idx)) {
      npLyricsProgrammaticAt = Date.now();
      act.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }
}

/* ---------------- cover-color palette ---------------- */
function extractPalette(imgSrc, cb) {
  const fallback = { dominant: '#3a3a40', dark: '#18181b', light: '#8a8a92' };
  if (!imgSrc || imgSrc.startsWith('data:')) { cb(fallback); return; }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const c = document.createElement('canvas');
      c.width = 24; c.height = 24;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, 24, 24);
      const d = ctx.getImageData(0, 0, 24, 24).data;
      let r = 0, g = 0, b = 0, n = 0;
      const buckets = {};
      for (let i = 0; i < d.length; i += 4) {
        const a = d[i + 3];
        if (a < 128) continue;
        const rr = d[i], gg = d[i + 1], bb = d[i + 2];
        r += rr; g += gg; b += bb; n++;
        const key = [rr >> 5, gg >> 5, bb >> 5].join(',');
        buckets[key] = (buckets[key] || 0) + 1;
      }
      if (!n) { cb(fallback); return; }
      let best = null, bestN = 0;
      for (const k in buckets) if (buckets[k] > bestN) { bestN = buckets[k]; best = k; }
      const dom = best ? best.split(',').map((v) => (parseInt(v) * 32 + 16)) : [r / n, g / n, b / n];
      const hex = (v) => '#' + v.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
      const avg = [r / n, g / n, b / n];
      cb({ dominant: hex(dom), dark: hex(avg.map((x) => x * 0.35)), light: hex(avg.map((x) => x * 0.7 + 70)) });
    } catch { cb(fallback); }
  };
  img.onerror = () => cb(fallback);
  img.src = imgSrc;
}
function setCoverColor(color) {
  const bg = $('#npBg');
  if (bg) bg.style.setProperty('--cover-color', color);
  $('#nowPlaying').style.setProperty('--cover-color', color);
}
function tintHero(el, imgSrc) {
  if (!el) return;
  extractPalette(imgSrc, (p) => el.style.setProperty('--cover-color', p.dominant));
}

/* ---------------- track index (lookup for generated HTML) ---------------- */
const trackIndex = new Map();
function indexTracks(list) {
  (list || []).forEach((t) => { const nt = normTrack(t); trackIndex.set(nt.id, nt); });
}
function trackById(id) { return trackIndex.get(String(id)); }

/* ---------------- routing ---------------- */
function navigate(route, push = true) {
  state.route = route;
  if (push) {
    state.history = state.history.slice(0, state.hIndex + 1);
    state.history.push(route);
    state.hIndex = state.history.length - 1;
    try { history.pushState({ i: state.hIndex }, '', '#' + routeKey(route)); } catch { }
  }
  markNav(route);
  renderView();
  $('#main').scrollTop = 0;
}
function routeKey(r) {
  return r.type + (r.id ? '/' + r.id : '') + (r.q ? '?q=' + encodeURIComponent(r.q) : '');
}
function goBack() {
  if (state.hIndex > 0) {
    state.hIndex--;
    state.route = state.history[state.hIndex];
    markNav(state.route);
    renderView();
    $('#main').scrollTop = 0;
    try { history.replaceState({ i: state.hIndex }, '', '#' + routeKey(state.route)); } catch { }
  }
}
function goForward() {
  if (state.hIndex < state.history.length - 1) {
    state.hIndex++;
    state.route = state.history[state.hIndex];
    markNav(state.route);
    renderView();
    $('#main').scrollTop = 0;
    try { history.replaceState({ i: state.hIndex }, '', '#' + routeKey(state.route)); } catch { }
  }
}
window.addEventListener('popstate', () => {
  // browser back/forward buttons walk our history stack
  if (state.hIndex > 0) { state.hIndex--; state.route = state.history[state.hIndex]; markNav(state.route); renderView(); }
});
function markNav(route) {
  const nav = route.nav || ({ home: 'home', explore: 'explore', library: 'library', search: 'search', release: 'search', artist: 'search', playlist: 'library', radio: 'library', replay: 'library' }[route.type] || 'home');
  $$('.rail-btn[data-nav]').forEach((b) => b.classList.toggle('active', b.dataset.nav === nav));
  syncAbbNav(nav);
}
/* ---------------- mobile AnimatedBottomBar ----------------
   The liquid hill glides under the active icon (JS sets left; CSS animates
   it) and a droplet rises + fades on every tab change. Desktop hides the
   bar entirely (CSS), so all three helpers no-op there. */
function syncAbbNav(navName, animate = true) {
  const nav = $('#mobileNav');
  if (!nav) return;
  $$('.abb-btn[data-nav]', nav).forEach((b) => b.classList.toggle('active', b.dataset.nav === navName));
  positionAbbHill();
  if (animate) fireAbbDroplet();
}
function positionAbbHill() {
  const nav = $('#mobileNav'), hill = $('#abbHill');
  if (!nav || !hill || !nav.offsetWidth) return; // hidden on desktop
  const active = nav.querySelector('.abb-btn.active') || nav.querySelector('.abb-btn[data-nav="home"]');
  if (!active) return;
  const cx = active.offsetLeft + active.offsetWidth / 2;
  hill.style.left = Math.max(0, cx - 24) + 'px';
}
function fireAbbDroplet() {
  const nav = $('#mobileNav'), drop = $('#abbDroplet');
  if (!nav || !drop || !nav.offsetWidth) return;
  const active = nav.querySelector('.abb-btn.active');
  if (!active) return;
  drop.style.left = (active.offsetLeft + active.offsetWidth / 2) + 'px';
  drop.classList.remove('droplet-go');
  void drop.offsetWidth;
  drop.classList.add('droplet-go');
}
function openArtistByName(name) {
  const first = String(name || '').split(',')[0].trim();
  if (!first) return;
  state.search.q = first;
  state.search.filter = 'artists';
  state.search.results = null;
  navigate({ type: 'search', q: first, nav: 'search' });
  doSearch(first, true);
}
function openArtist(id) { navigate({ type: 'artist', id, nav: 'search' }); }
function openRelease(id) { navigate({ type: 'release', id, nav: 'search' }); }
function openPlaylist(id) { navigate({ type: 'playlist', id, nav: 'library' }); }
function openRadio() { navigate({ type: 'radio', nav: 'library' }); }
function openReplay() { navigate({ type: 'replay', nav: 'library' }); }

/* ---------------- shared renderers ---------------- */
function cardHTML(t, kind) {
  const nt = normTrack(t);
  if (kind === 'playlist') cachePlMeta(t);
  const sub = kind === 'artist' ? 'Artist'
    : kind === 'album' ? esc(nt.artist || 'Album')
    : kind === 'playlist' ? esc(t.song_count ? t.song_count + ' songs' : 'Playlist')
    : esc(nt.artist || '');
  const click = kind === 'artist' ? `openArtist('${esc(nt.id)}')`
    : kind === 'album' ? `openRelease('${esc(nt.id)}')`
    : kind === 'playlist' ? `openPlaylist('${esc(nt.id)}')`
    : `playTrackById('${esc(nt.id)}')`;
  const playing = state.playing && state.playing.id === nt.id;
  return `<div class="track-card card${playing ? ' playing' : ''}" data-kind="${kind}" data-id="${esc(nt.id)}" onclick="${click}" role="button" tabindex="0" oncontextmenu="event.preventDefault();ctxTrack(event,'${esc(nt.id)}')">
    <div class="card-cover${kind === 'artist' ? ' round' : ''}">${kind === 'artist' && !hasRealImage(nt) ? artistAvatar(nt.name) : imgTag(nt)}<button class="card-play" aria-label="Play" onclick="event.stopPropagation();${click}">${ic('play', 18)}</button></div>
    <div class="card-title">${esc(nt.name)}</div>
    <div class="card-sub">${sub}</div>
  </div>`;
}
function shelfHTML(title, inner, sub) {
  return `<section class="shelf"><div class="shelf-head"><h2 class="shelf-title">${esc(title)}</h2>${sub ? `<span class="shelf-sub">${esc(sub)}</span>` : ''}</div><div class="card-grid">${inner}</div></section>`;
}
function trackTableHTML(list, opts = {}) {
  const rows = list.map((t, i) => {
    const nt = normTrack(t);
    const playing = state.playing && state.playing.id === nt.id;
    const liked = state.favorites.has(nt.id);
    return `<tr class="tt-row${playing ? ' playing' : ''}" data-id="${esc(nt.id)}" onclick="playTrackById('${esc(nt.id)}', ${opts.context ? 'true' : 'false'})">
      <td class="tt-num">${playing ? (state.isPlaying ? '<span class="eq-bars"><i></i><i></i><i></i></span>' : ic('play', 12)) : (i + 1)}</td>
      <td class="tt-title"><img src="${esc(imgUrl(nt))}" alt="" width="36" height="36" loading="lazy" onerror="this.onerror=null;this.src='${PH}'"><span><span class="tt-name">${esc(nt.name)}</span><span class="tt-artist">${esc(nt.artist)}</span></span></td>
      ${opts.album !== false ? `<td class="tt-album">${esc(nt.album || '—')}</td>` : ''}
      <td class="tt-heart"><button class="icon-btn${liked ? ' liked' : ''}" onclick="event.stopPropagation();toggleFav('${esc(nt.id)}')" aria-label="Favorite">${ic('heart', 15)}</button></td>
      <td class="tt-dur">${fmtDur(nt.duration)}</td>
      <td class="tt-more"><button class="icon-btn" onclick="event.stopPropagation();ctxTrack(event,'${esc(nt.id)}')" aria-label="More">${ic('more', 16)}</button></td>
    </tr>`;
  }).join('');
  return `<table class="track-table"><tbody>${rows}</tbody></table>`;
}
function emptyHTML(icon, title, sub) {
  return `<div class="empty">${ic(icon, 34)}<div class="empty-t">${esc(title)}</div>${sub ? `<div class="empty-s">${esc(sub)}</div>` : ''}</div>`;
}
function playTrackById(id, useContext = false) {
  const t = trackById(id);
  if (!t) return;
  if (useContext && state.queue.context.length) {
    const idx = state.queue.context.findIndex((x) => x.id === id);
    if (idx >= 0) { state.queue.index = idx; playTrack(t); return; }
  }
  playTrack(t, null, -1);
}
function toggleFav(id) {
  const t = trackById(id) || (state.playing && state.playing.id === id ? state.playing : null);
  if (state.favorites.has(id)) {
    state.favorites.delete(id);
    state.favTracks = state.favTracks.filter((x) => String(x.id) !== String(id));
    saveFavTracks();
    toast('Removed from Favorites', 'info');
  } else {
    if (t) {
      state.favorites.add(id); indexTracks([t]);
      state.favTracks = state.favTracks.filter((x) => String(x.id) !== String(id));
      state.favTracks.unshift(normTrack(t)); saveFavTracks();
    }
    else state.favorites.add(id);
    toast('Added to Favorites', 'success');
  }
  saveFavs();
  updatePlayerUI();
  if (state.route.type === 'library' && state.libraryTab === 'Favorites') renderView();
  if (state.sidecar) renderSidecar();
}

/* ---------------- view router ---------------- */
function renderView() {
  const v = $('#view');
  const r = state.route;
  ensureDetailRowStyles();
  // leaving search wipes the gooey host: destroy its instance first
  if (r.type !== 'search' && gooeySearch) { try { gooeySearch.destroy(); } catch { /* already gone */ } gooeySearch = null; }
  if (r.type === 'home') renderHome(v);
  else if (r.type === 'explore') renderExplore(v);
  else if (r.type === 'search') renderSearch(v);
  else if (r.type === 'library') renderLibrary(v);
  else if (r.type === 'release') renderRelease(v, r.id);
  else if (r.type === 'artist') renderArtist(v, r.id);
  else if (r.type === 'playlist') renderPlaylist(v, r.id);
  else if (r.type === 'radio') renderRadio(v);
  else if (r.type === 'replay') renderReplay(v);
  else renderHome(v);
  v.classList.remove('fade-in');
  void v.offsetWidth;
  v.classList.add('fade-in');
}
async function loadHome() {
  if (state.home || state.homeLoading) return;
  state.homeLoading = true;
  try {
    const d = await api('/api/discover?source=' + encodeURIComponent(state.source || 'both'));
    state.home = d;
    state.discoverCache = d;
    indexTracks([...(d.trending_songs || []), ...(d.new_releases || [])]);
    if (state.route.type === 'home' || (state.route.type === 'library' && state.libraryTab === 'Albums')) renderView();
  } catch (e) { console.warn('discover failed', e); }
  state.homeLoading = false;
}
/* Spotify Top Charts rail (verified charts only) — fetched once, then the
   Home shelf renders from state.spotifyCharts. */
async function loadSpotifyCharts() {
  if (state.spotifyCharts || state.spotifyChartsLoading) return;
  state.spotifyChartsLoading = true;
  try {
    const d = await api('/api/spotify/charts');
    state.spotifyCharts = Array.isArray(d) ? d : [];
    state.spotifyCharts.forEach((c) => cachePlMeta(c));
    if (state.route.type === 'home') renderView();
  } catch (e) { console.warn('spotify charts failed', e); }
  state.spotifyChartsLoading = false;
}
/* ---------------- Apple Music: live radio + charts + browse ----------------
   All data is live from the free iTunes RSS/Search APIs (charts, genres)
   and TuneIn's public OPML (radio streams, resolved fresh per play).
   No fake playlists: curated Apple playlists need a paid MusicKit token,
   so Browse shows genres + charts only, labelled as such. */
async function loadAppleRadio() {
  if (state.appleRadio || state.appleRadioLoading) return;
  state.appleRadioLoading = true;
  try {
    const d = await api('/api/apple/radio');
    state.appleRadio = Array.isArray(d) ? d : [];
    if (state.route.type === 'explore') renderView();
  } catch (e) { console.warn('apple radio failed', e); }
  state.appleRadioLoading = false;
}
async function loadAppleCharts() {
  if (state.appleCharts || state.appleChartsLoading) return;
  state.appleChartsLoading = true;
  try {
    const d = await api('/api/apple/charts?kind=songs&country=us&limit=10');
    state.appleCharts = d && Array.isArray(d.entries) ? d.entries : [];
    if (state.route.type === 'explore') renderView();
  } catch (e) { console.warn('apple charts failed', e); }
  state.appleChartsLoading = false;
}
async function loadAppleBrowse() {
  if (state.appleBrowse || state.appleBrowseLoading) return;
  state.appleBrowseLoading = true;
  try {
    const d = await api('/api/apple/browse?limit=10');
    state.appleBrowse = d || null;
    if (state.route.type === 'explore') renderView();
  } catch (e) { console.warn('apple browse failed', e); }
  state.appleBrowseLoading = false;
}
/* Play a live Apple Music radio station. The track's play_url is our own
   /api/apple/radio/<id>/stream endpoint, which 302s to a freshly resolved
   signed HLS URL — the existing HLS path (loadAudioUrl + hls.js) plays it.
   duration 0 = live stream (no seek bar meaning); title carries LIVE. */
function playAppleRadio(id) {
  const st = (state.appleRadio || []).find((s) => s.id === id);
  if (!st) return;
  const t = { id: 'amr:' + st.id, name: st.name, artist: (st.tagline || 'Apple Music Radio') + ' • LIVE',
    album: '', image: st.image, duration: 0, play_url: st.stream_endpoint,
    preview_url: '', audio_source: 'apple-radio-live', source: 'apple' };
  indexTracks([t]);
  playTrack(t, [t], 0);
  toast('Playing ' + st.name + ' — live radio', 'success');
}
function appleRadioCardsHTML() {
  const list = state.appleRadio || [];
  return list.map((st) => {
    const playing = state.playing && state.playing.id === 'amr:' + st.id;
    return `<div class="track-card card${playing ? ' playing' : ''}" onclick="playAppleRadio('${esc(st.id)}')" role="button" tabindex="0">
      <div class="card-cover"><img src="${esc(st.image || '')}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${PH}'"><span class="am-live">LIVE</span><button class="card-play" aria-label="Play ${esc(st.name)}" onclick="event.stopPropagation();playAppleRadio('${esc(st.id)}')">${ic(playing && state.isPlaying ? 'pause' : 'play', 18)}</button></div>
      <div class="card-title">${esc(st.name)}</div>
      <div class="card-sub">${esc(st.tagline || 'Apple Music Radio')}</div>
    </div>`;
  }).join('');
}
async function loadAppleGenre(id, name) {
  const box = $('#appleGenreBox');
  if (box) box.innerHTML = `<div class="loading">${ic('music', 22)}<span>Loading ${esc(name)}…</span></div>`;
  try {
    const d = await api('/api/apple/browse/genre/' + encodeURIComponent(id) + '?limit=10');
    state.appleGenre = d;
    state.appleGenreName = name;
    if (state.route.type === 'explore') renderView();
  } catch (e) { if (box) box.innerHTML = ''; toast('Could not load genre', 'error'); }
}
function appleGenreBoxHTML() {
  const d = state.appleGenre;
  if (!d) return '';
  const songs = (d.songs || []).map(normTrack);
  if (songs.length) indexTracks(songs);
  const albums = d.albums || [];
  return `<div class="am-genre-head"><h3 class="shelf-title">${esc(state.appleGenreName || d.genre.name)} — Top Songs</h3></div>
    ${songs.length ? trackTableHTML(songs, { context: true }) : '<div class="empty-s">No songs in this genre chart.</div>'}
    ${albums.length ? shelfHTML('Top Albums', albums.map((t) => cardHTML(t, 'album')).join('')) : ''}`;
}
function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
}
const MOODS = ['All', 'Energize', 'Relax', 'Workout', 'Commute', 'Focus'];
/* Home shelves share tracks: the same song can appear as both Trending and
   New Release, and the API can even list it twice under different ids
   ("Gehra Hua (From \"Dhurandhar\")" vs "Gehra Hua"). Dedupe by id AND by
   normalised title + first artist (parentheticals like "(From …)" /
   "[Remix]" stripped), so the same song never renders twice on Home. */
function dedupeTracks(list, seen = new Set()) {
  // Title + the full artist SET (sorted — the API lists the same artists
  // in different orders for the same song, e.g. both Gehra Hua versions).
  const nameKey = (t) => 'n:' + String(t.name || '').toLowerCase().replace(/\s*\([^)]*\)/g, '').replace(/\s*\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim()
    + '|' + String(t.artist || '').split(',').map((a) => a.trim().toLowerCase()).filter(Boolean).sort().join('+');
  return (list || []).filter((t) => {
    const nt = normTrack(t);
    const id = String(nt.id);
    const nk = nameKey(nt);
    if (!id || seen.has('i:' + id) || seen.has(nk)) return false;
    seen.add('i:' + id); seen.add(nk);
    return true;
  });
}
function renderHome(v) {
  loadHome();
  const d = state.home;
  const recent = state.historyList.slice(0, 8).map((h) => h.track);
  const today = new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  let html = `<div class="home-head"><div class="home-date">${esc(today)}</div><h1 class="home-greet">${greeting()}</h1>
    <div class="mood-chips">${MOODS.map((m, i) => `<button class="chip${i === 0 ? ' active' : ''}" data-mood="${m}" onclick="moodSearch('${m}')">${m}</button>`).join('')}</div></div>`;
  if (d) {
    const tr = dedupeTracks((d.trending_songs || []).slice(0, 8));
    const fp = (d.featured_playlists || []).slice(0, 8);
    if (tr.length) html += homeHeroHTML(tr);
    if (fp.length) {
      html += `<div class="hero-minis">${fp.slice(0, 3).map((p) => {
        const nt = normTrack(p);
        cachePlMeta(p);
        return `<div class="hero-mini" onclick="openPlaylist('${esc(nt.id)}')" role="button" tabindex="0">
          <img class="hero-mini-cover" src="${esc(imgUrl(nt))}" alt="" width="64" height="64" loading="lazy" onerror="this.onerror=null;this.src='${PH}'">
          <span class="hero-mini-meta"><span class="hero-mini-title">${esc(nt.name)}</span><span class="hero-mini-sub">${esc(p.description || 'Playlist')}</span></span>
          <button class="hero-mini-play" aria-label="Play ${esc(nt.name)}" onclick="event.stopPropagation();playPlaylistFirst('${esc(nt.id)}')">${ic('play', 16)}</button></div>`;
      }).join('')}</div>`;
      html += `<section class="shelf shelf-scroll"><div class="shelf-head"><h2 class="shelf-title">Playlists for You</h2>
        <span class="shelf-arrows"><button class="shelf-arrow" aria-label="Previous" onclick="scrollShelf(this,-1)">${ic('chevL', 16)}</button><button class="shelf-arrow" aria-label="Next" onclick="scrollShelf(this,1)">${ic('chevR', 16)}</button></span></div>
        <div class="shelf-row">${fp.map((t) => cardHTML(t, 'playlist')).join('')}</div></section>`;
    }
  }
  if (recent.length) {
    indexTracks(recent);
    html += shelfHTML('Recently Played', recent.map((t) => cardHTML(t, 'song')).join(''));
  }
  // Spotify Top Charts (only when the source includes Spotify).
  if (state.source === 'spotify' || state.source === 'both') {
    loadSpotifyCharts();
    const ch = state.spotifyCharts || [];
    if (ch.length) {
      ch.forEach((c) => cachePlMeta(c));
      html += shelfHTML('Spotify Top Charts', ch.map((t) => cardHTML(t, 'playlist')).join(''));
    }
  }
  if (d) {
    const seenHome = new Set();
    const tr = dedupeTracks((d.trending_songs || []).slice(0, 8), seenHome);
    const nr = dedupeTracks((d.new_releases || []).slice(0, 8), seenHome);
    const fa = (d.featured_albums || []).slice(0, 8);
    const ta = (d.top_artists || []).slice(0, 8);
    if (tr.length) html += shelfHTML('Trending Now', tr.map((t) => cardHTML(t, 'song')).join(''));
    if (nr.length) html += shelfHTML('New Releases', nr.map((t) => cardHTML(t, 'song')).join(''));
    if (fa.length) html += shelfHTML('Featured Albums', fa.map((t) => cardHTML(t, 'album')).join(''));
    if (ta.length) {
      indexTracks(ta);
      html += shelfHTML('Top Artists', ta.map((t) => cardHTML({ id: t.artistId || t.id, name: t.name, artist: 'Artist', image: t.image }, 'artist')).join(''));
    }
  } else {
    html += `<div class="loading">${ic('music', 22)}<span>Loading your music…</span></div>`;
  }
  v.innerHTML = html;
}
/* Daily Mix + Personal Radio hero cards, built from live /api/discover data.
   Daily Mix plays the trending list as context; Personal Radio seeds from
   the first trending track and keeps going via endless autoplay. */
function homeHeroHTML(tr) {
  indexTracks(tr);
  const first = normTrack(tr[0]);
  const fan = tr.slice(0, 3).map(normTrack);
  const radioPlaying = state.playing && state.playing.id === first.id && state.isPlaying;
  return `<div class="home-hero">
    <div class="hero-card hero-daily">
      <div class="hero-kicker">Updated daily at 6:00</div>
      <div class="hero-title">Daily Mix</div>
      <div class="hero-sub">Starting with ‘${esc(first.name)}’</div>
      <button class="hero-play" onclick="playDailyMix()">${ic('play', 15)} Play</button>
      <div class="hero-fan">${fan.map((t, i) => `<img src="${esc(imgUrl(t))}" alt="" loading="lazy" style="transform:rotate(${[-8, 2, 12][i] || 0}deg) translateX(${i * 14}px)" onerror="this.onerror=null;this.src='${PH}'">`).join('')}</div>
    </div>
    <div class="hero-card hero-radio" style="background-image:url('${esc(imgUrl(first))}')">
      <div class="hero-radio-top"><span class="hero-kicker">Personal Radio</span><span class="hero-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div>
      <div class="hero-title">${esc(first.name)}</div>
      <div class="hero-sub">${esc(first.artist)}</div>
      <div class="hero-radio-actions">
        <button class="hero-play" onclick="togglePersonalRadio('${esc(first.id)}')">${ic(radioPlaying ? 'pause' : 'play', 15)} ${radioPlaying ? 'Pause' : 'Play'}</button>
        <button class="hero-next" aria-label="Next track" onclick="nextTrack(false)">${ic('next', 16)}</button>
      </div>
    </div>
  </div>`;
}
function playDailyMix() {
  const d = state.home;
  const list = ((d && d.trending_songs) || []).map(normTrack);
  if (!list.length) { toast('Daily Mix is not ready yet', 'warning'); return; }
  indexTracks(list);
  playTrack(list[0], list, 0);
  toast('Playing Daily Mix', 'success');
}
function togglePersonalRadio(id) {
  const t = trackById(id);
  if (!t) return;
  if (state.playing && state.playing.id === id && state.isPlaying) { togglePlay(); renderView(); return; }
  const d = state.home;
  const list = ((d && d.trending_songs) || []).map(normTrack);
  indexTracks(list);
  const idx = Math.max(0, list.findIndex((x) => x.id === id));
  playTrack(list[idx], list, idx);
  renderView();
}
function playPlaylistFirst(id) {
  api('/api/playlists/' + encodeURIComponent(id)).then((d) => {
    const songs = (d.songs || []).map(normTrack);
    if (!songs.length) { toast('This playlist is empty', 'warning'); return; }
    indexTracks(songs);
    playTrack(songs[0], songs, 0);
  }).catch(() => toast('Could not load playlist', 'error'));
}
function scrollShelf(btn, dir) {
  const row = btn.closest('.shelf')?.querySelector('.shelf-row');
  if (row) row.scrollBy({ left: dir * 640, behavior: 'smooth' });
}
function moodSearch(mood) {
  const q = mood === 'All' ? '' : mood.toLowerCase();
  if (!q) { navigate({ type: 'home', nav: 'home' }); return; }
  state.search.q = q;
  state.search.filter = 'all';
  state.search.results = null;
  navigate({ type: 'search', q, nav: 'search' });
  doSearch(q);
}
function renderExplore(v) {
  loadHome();
  const d = state.home;
  const genres = ['Romantic', 'Bollywood', 'Punjabi', 'Workout', 'Party', 'Chill', 'Sad', 'Dance', 'Devotional', 'Focus', '90s', 'Lo-Fi'];
  let html = `<div class="home-head"><h1 class="home-greet">Explore</h1>
    <div class="mood-chips">${genres.map((g) => `<button class="chip" onclick="genreSearch('${g}')">${g}</button>`).join('')}</div></div>`;
  if (d) {
    const tr = (d.trending_songs || []).slice(0, 8);
    const fa = (d.featured_albums || []).slice(0, 8);
    const fp = (d.featured_playlists || []).slice(0, 8);
    const nr = (d.new_releases || []).slice(0, 8);
    if (tr.length) html += shelfHTML('Top Charts', tr.map((t) => cardHTML(t, 'song')).join(''));
    if (fp.length) html += shelfHTML('Playlists for you', fp.map((t) => cardHTML(t, 'playlist')).join(''));
    if (fa.length) html += shelfHTML('Albums to hear', fa.map((t) => cardHTML(t, 'album')).join(''));
    if (nr.length) html += shelfHTML('Fresh releases', nr.map((t) => cardHTML(t, 'song')).join(''));
  } else {
    html += `<div class="loading">${ic('music', 22)}<span>Loading…</span></div>`;
  }
  // Apple Music (free iTunes RSS + TuneIn radio) — always shown, even
  // before JioSaavn discover loads: live radio, US top-10 chart, genres.
  loadAppleRadio();
  loadAppleCharts();
  loadAppleBrowse();
  if ((state.appleRadio || []).length) {
    html += shelfHTML('Apple Music Radio — Live', appleRadioCardsHTML(), 'Free · no subscription · via TuneIn');
  }
  if ((state.appleCharts || []).length) {
    const ch = state.appleCharts.map(normTrack);
    indexTracks(ch);
    html += `<section class="shelf"><div class="shelf-head"><h2 class="shelf-title">Apple Top Songs — US</h2><span class="shelf-sub">iTunes chart · 30s previews</span></div>${trackTableHTML(ch, { context: true })}</section>`;
  }
  const br = state.appleBrowse;
  if (br && (br.genres || []).length) {
    const show = br.genres.filter((g) => ['Pop', 'Rock', 'Hip-Hop/Rap', 'R&B/Soul', 'Country', 'Electronic', 'Dance', 'Latin', 'Jazz', 'Classical', 'Alternative', 'Korean'].includes(g.name));
    html += `<section class="shelf"><div class="shelf-head"><h2 class="shelf-title">Browse Apple Music by Genre</h2><span class="shelf-sub">iTunes genre charts</span></div>
      <div class="mood-chips">${show.map((g) => `<button class="chip${state.appleGenre && state.appleGenre.genre.id === g.id ? ' active' : ''}" onclick="loadAppleGenre('${esc(g.id)}','${esc(g.name.replace(/'/g, "\\'"))}')">${esc(g.name)}</button>`).join('')}</div>
      <div id="appleGenreBox">${appleGenreBoxHTML()}</div></section>`;
  }
  if (br) {
    html += `<div class="am-note">Apple Music curated playlists need a paid MusicKit developer token — no free endpoint returns them, so Browse shows genre charts + radio instead.</div>`;
  }
  v.innerHTML = html;
}
function genreSearch(g) {
  state.search.q = g;
  state.search.filter = 'all';
  state.search.results = null;
  navigate({ type: 'search', q: g, nav: 'search' });
  doSearch(g);
}

/* ---------------- MSM search splash (our own feature) ---------------- */
const MSM_FACTS = [
  'JioSaavn streams over 80 million songs.',
  'The first recorded song was made in 1860.',
  'Arijit Singh is the most-streamed Indian artist.',
  '320kbps is the highest quality MusicAPI streams.',
  'Your playlists live in this browser — no account needed.',
  'The sitar has 18–21 strings.',
  'Lata Mangeshkar recorded over 25,000 songs.',
  'Music can lower stress hormones in minutes.',
];
const MSM_STATUS = ['Searching JioSaavn…', 'Matching songs…', 'Fetching covers…', 'Sorting results…'];
const MSM_POSES = [
  ['rotate(-14deg) translate(-46px, 6px)', 'rotate(0deg) translate(0, -6px)', 'rotate(14deg) translate(46px, 6px)'],
  ['rotate(12deg) translate(-40px, 10px)', 'rotate(-8deg) translate(4px, -10px)', 'rotate(-18deg) translate(48px, 4px)'],
  ['rotate(-6deg) translate(-52px, -4px)', 'rotate(16deg) translate(-2px, 8px)', 'rotate(6deg) translate(44px, -8px)'],
];
const MSM_PARKED = ['rotate(0deg) translate(0, 0)', 'rotate(0deg) translate(0, 0)', 'rotate(0deg) translate(0, 0)'];
let msmSearchId = 0;
let msmShownAt = 0;
let msmDeckTimer = null;
let msmFactTimer = null;
let msmStatusTimer = null;
let msmPoseIdx = 0;
let msmDeckCovers = [];
function msmBuildDeck() {
  const deck = $('#msmDeck');
  if (!deck) return;
  deck.innerHTML = [0, 1, 2].map((i) => `<div class="msm-splash__card" data-card="${i}"><img src="${esc(msmDeckCovers[i] || PH)}" alt="" onerror="this.onerror=null;this.src='${PH}'"></div>`).join('');
  msmApplyPose(MSM_PARKED);
}
function msmApplyPose(pose) {
  $$('#msmDeck .msm-splash__card').forEach((el, i) => { el.style.transform = pose[i] || ''; });
}
function msmCycleDeck() {
  msmPoseIdx = (msmPoseIdx + 1) % MSM_POSES.length;
  msmApplyPose(MSM_POSES[msmPoseIdx]);
}
function msmUpdateDeck(covers) {
  msmDeckCovers = covers && covers.length ? covers : [];
  $$('#msmDeck .msm-splash__card img').forEach((img, i) => {
    if (msmDeckCovers[i]) img.src = msmDeckCovers[i];
  });
  const deck = $('#msmDeck');
  if (deck) {
    deck.classList.remove('flash');
    void deck.offsetWidth;
    deck.classList.add('flash');
  }
}
function msmShowSplash(q) {
  const s = $('#msmSplash');
  if (!s) return;
  $('#msmQuery').textContent = q;
  msmDeckCovers = [];
  msmBuildDeck();
  msmShownAt = Date.now();
  msmPoseIdx = 0;
  $('#msmStatus').textContent = MSM_STATUS[0];
  $('#msmFact').textContent = MSM_FACTS[Math.floor(Math.random() * MSM_FACTS.length)];
  $('#msmCap').textContent = 'Searching…';
  s.hidden = false;
  s.classList.add('show');
  $('#msmChip').classList.remove('show');
  clearInterval(msmDeckTimer); clearInterval(msmFactTimer); clearInterval(msmStatusTimer);
  msmDeckTimer = setInterval(msmCycleDeck, 1900);
  msmFactTimer = setInterval(() => { $('#msmFact').textContent = MSM_FACTS[Math.floor(Math.random() * MSM_FACTS.length)]; }, 4000);
  let si = 0;
  msmStatusTimer = setInterval(() => { si = (si + 1) % MSM_STATUS.length; $('#msmStatus').textContent = MSM_STATUS[si]; }, 1600);
  // fan-in from parked pose
  setTimeout(() => msmApplyPose(MSM_POSES[0]), 60);
}
function msmHideSplash() {
  const s = $('#msmSplash');
  if (!s || s.hidden) return;
  const elapsed = Date.now() - msmShownAt;
  const wait = Math.max(650, 2800 - elapsed);
  setTimeout(() => {
    clearInterval(msmDeckTimer); clearInterval(msmFactTimer); clearInterval(msmStatusTimer);
    s.classList.remove('show');
    s.hidden = true;
    $('#msmChip').classList.remove('show');
  }, wait);
}
/* In-flight search fetch — aborted by msmCancelSearch (inline Cancel
   button / Esc) so a cancelled search stops on the wire, not just in the
   UI. The sid check in doSearch still guards late responses. */
let searchAbort = null;
function msmCancelSearch() {
  msmSearchId++;
  if (searchAbort) { try { searchAbort.abort(); } catch { /* already done */ } }
  clearInterval(msmDeckTimer); clearInterval(msmFactTimer); clearInterval(msmStatusTimer);
  const s = $('#msmSplash');
  if (s) { s.classList.remove('show'); s.hidden = true; }
  $('#msmChip').classList.remove('show');
  state.search.loading = false;
  toast('Search cancelled');
}

/* ---------------- search ---------------- */
/* v3.3.1: NO blocking splash anymore — the old msmSplash overlay froze
   the page for the whole 15-23s search. Instead the results area shows
   inline skeleton rows + a small non-blocking progress note with a
   Cancel button (msmCancelSearch, also on Esc) while the fetch runs, and
   the page stays usable. msmShowSplash/msmHideSplash still exist for the
   chip flow, but doSearch never calls them now. #msmChip is never shown
   from search (nothing adds .show to it anymore). */
async function doSearch(q, keepFilter = false) {
  q = (q || '').trim();
  if (!q) return;
  hideSuggest();
  state.search.q = q;
  if (!keepFilter) state.search.filter = 'all';
  state.search.viewAll = null;
  state.search.loading = true;
  const sid = ++msmSearchId;
  if (searchAbort) { try { searchAbort.abort(); } catch { /* already done */ } }
  searchAbort = new AbortController();
  // Show the inline skeleton + progress note immediately (search view only).
  if (state.route.type === 'search') renderView();
  try {
    // Abortable fetch (api() has no signal param) — same JSON decoding.
    const r = await fetch('/api/search?query=' + encodeURIComponent(q) + '&source=' + encodeURIComponent(state.source || 'both'), { signal: searchAbort.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const res = decodeDeep(await r.json());
    if (sid !== msmSearchId) return;
    state.search.results = res;
    indexTracks(res.songs || []);
    indexTracks(res.albums || []);
    indexTracks(res.artists || []);
    indexTracks(res.playlists || []);
    if (!((res.songs || []).length || (res.albums || []).length || (res.artists || []).length || (res.playlists || []).length)) {
      toast(`No results for “${q}”`, 'warning');
    }
  } catch (e) {
    if (sid !== msmSearchId) return; // cancelled / superseded — stay quiet
    if (e && e.name === 'AbortError') return;
    toast('Search failed — try again', 'error');
    state.search.results = { songs: [], albums: [], artists: [], playlists: [] };
  } finally {
    state.search.loading = false;
    if (state.route.type === 'search') renderView();
  }
}
let suggestTimer = null;
function hideSuggest() {
  const pop = $('#suggestPop');
  if (!pop) return;
  pop.innerHTML = ''; pop.classList.remove('show');
}
/* Suggest/autocomplete for the gooey search input (the ONLY search input
   since v3.2.1 — the old standalone #searchInput was removed). Called from
   the gooey component's onChange with the current query text.
   v3.3.1: rich dropdown — small thumb + type label + artist name per row.
   /api/suggest returns structured [{title, type, artist, image, id}]
   (max 7); bare arrays of strings still work (backward compat). Song /
   album / playlist rows run doSearch; artist rows open the artist page.
   Hides on outside click / Esc (bound once in mountGooeySearch) and on
   search (doSearch calls hideSuggest). */
async function updateSuggest(q) {
  q = (q || '').trim();
  const pop = $('#suggestPop');
  if (!pop) return;
  clearTimeout(suggestTimer);
  if (q.length < 2) { hideSuggest(); return; }
  suggestTimer = setTimeout(async () => {
    try {
      const d = await api('/api/suggest?query=' + encodeURIComponent(q) + '&source=' + encodeURIComponent(state.source || 'both'));
      // Stale guard: the user may have typed on — only render for the
      // query that is still in the input.
      const gi = $('#gooeySearch .gooey-search-tabs-input');
      if (gi && gi.value.trim() !== q) return;
      // /api/suggest returns structured objects; bare strings also work.
      const items = (Array.isArray(d) ? d : (d.suggestions || d.results || [])).slice(0, 7);
      if (!items.length) { hideSuggest(); return; }
      pop.innerHTML = items.map((s) => {
        if (typeof s === 'string') {
          return `<button class="sug-item" onclick="doSearch('${esc(s.replace(/'/g, "\\'"))}')">${ic('search', 13)}<span>${esc(s)}</span></button>`;
        }
        const title = s.title || s.name || '';
        if (!title) return '';
        const type = String(s.type || 'song').toLowerCase();
        const artist = s.artist || '';
        const img = s.image || '';
        const id = String(s.id || '');
        const click = (type === 'artist' && id)
          ? `openArtist('${esc(id)}')`
          : `doSearch('${esc(title.replace(/'/g, "\\'"))}')`;
        const icon = type === 'artist' ? 'users' : type === 'album' ? 'disc' : type === 'playlist' ? 'listMusic' : 'music';
        const thumb = img
          ? `<img class="sug-thumb${type === 'artist' ? ' round' : ''}" src="${esc(img)}" alt="" loading="lazy" onerror="this.style.display='none'">`
          : `<span class="sug-ic">${ic(icon, 14)}</span>`;
        return `<button class="sug-item sug-rich" onclick="hideSuggest();${click}">${thumb}<span class="sug-meta"><span class="sug-title">${esc(title)}</span>${artist ? `<span class="sug-sub">${esc(artist)}</span>` : ''}</span><span class="sug-type">${esc(type)}</span></button>`;
      }).join('');
      if (!pop.innerHTML) { hideSuggest(); return; }
      pop.classList.add('show');
    } catch { hideSuggest(); }
  }, 300);
}
/* Scope tabs row below the search pill (v3.2.2): the gooey component no
   longer renders tabs (see mountGooeySearch), so these plain buttons are
   the 5 search scopes, with real result counts, wired to setSearchFilter.
   Styled by .scope-tabs in fidelity.css (its border-bottom is the divider
   under the tabs, so renderSearch no longer emits .search-tabs-divider). */
/* Source switcher (3 sources): JioSaavn / Spotify / Gaana / Both.
   Reuses the existing .chip style — no new design. Switching re-runs the
   current search (if any) under the new source. */
function sourceTabsHTML() {
  const src = state.source || 'both';
  const label = { jiosaavn: 'JioSaavn', spotify: 'Spotify', gaana: 'Gaana', apple: 'Apple', both: 'Both' };
  return `<div class="mood-chips source-tabs" role="tablist" aria-label="Music source">${['jiosaavn', 'spotify', 'gaana', 'apple', 'both'].map((s) => `<button class="chip${src === s ? ' active' : ''}" data-source="${s}" onclick="setSource('${s}')">${label[s]}</button>`).join('')}</div>`;
}
function setSource(s) {
  if (!['jiosaavn', 'spotify', 'gaana', 'apple', 'both'].includes(s)) return;
  state.source = s;
  try { store.set('source', s); } catch { }
  if (state.search.q) doSearch(state.search.q, true);
  else renderView();
}
function sourceLabel() {
  return state.source === 'spotify' ? 'Spotify' : state.source === 'jiosaavn' ? 'JioSaavn' : state.source === 'gaana' ? 'Gaana' : state.source === 'apple' ? 'Apple Music' : 'JioSaavn + Spotify + Gaana';
}
function scopeTabsHTML() {
  const r = state.search.results;
  const n = (a) => (a || []).length;
  const total = r ? n(r.songs) + n(r.albums) + n(r.artists) + n(r.playlists) : 0;
  const cnt = (v) => r ? ' ' + n(r[v]) : '';
  const tabs = [
    { label: r ? 'All ' + total : 'All', value: 'all' },
    { label: 'Songs' + cnt('songs'), value: 'songs' },
    { label: 'Albums' + cnt('albums'), value: 'albums' },
    { label: 'Artists' + cnt('artists'), value: 'artists' },
    { label: 'Playlists' + cnt('playlists'), value: 'playlists' },
  ];
  return `<div class="scope-tabs" role="tablist" aria-label="Search scope">${tabs.map((t) =>
    `<button type="button" role="tab" aria-selected="${state.search.filter === t.value}" class="${state.search.filter === t.value ? 'active' : ''}" onclick="setSearchFilter('${t.value}')">${esc(t.label)}</button>`
  ).join('')}</div>`;
}
function renderSearch(v) {
  const s = state.search;
  // v3.2.2: no standalone search box — the gooey component's own input
  // inside #gooeySearch is the only search input (see mountGooeySearch).
  // The scope tabs are a separate .scope-tabs row BELOW the pill (see
  // scopeTabsHTML): the gooey component used to render its tabs inside the
  // same goo-filtered wrapper as the bar, and the goo filter merged bar +
  // tabs into one blob overlapping the input.
  let html = `<div class="search-head">
    <button class="search-back" onclick="goBack()" aria-label="Back">${ic('chevL', 18)}</button>
    <div class="suggest-pop" id="suggestPop"></div>
    <div class="gooey-search-host" id="gooeySearch"></div>
  </div>
  ${sourceTabsHTML()}
  ${scopeTabsHTML()}`;
  // v3.3.1: non-blocking progress — a slim note above the results with a
  // Cancel button (no overlay; the page stays usable while searching).
  if (s.loading) {
    html += `<div class="search-progress" role="status"><span class="sp-dot" aria-hidden="true"></span><span>Searching ${esc(sourceLabel())} for “${esc(s.q)}”…</span><button class="sp-cancel" type="button" onclick="msmCancelSearch()">Cancel</button></div>`;
  }
  const res = s.results;
  if (!res) {
    // While the first search for this query is in flight, show skeleton
    // rows in place of the empty state.
    if (s.loading) {
      html += `<div class="sr-skel-list" aria-hidden="true">${[0, 1, 2, 3, 4, 5].map(() => `<div class="sr-row sr-skel"><span class="sk-cover"></span><span class="sk-meta"><span class="sk-line"></span><span class="sk-line short"></span></span><span class="sk-album"></span><span class="sk-dur"></span></div>`).join('')}</div>`;
    } else {
      html += emptyHTML('search', 'Search MusicAPI', 'Type a song, album or artist above — results come live from JioSaavn and Spotify.');
    }
  } else {
    const songs = res.songs || [];
    const albums = res.albums || [];
    const artists = res.artists || [];
    const playlists = res.playlists || [];
    const show = (k) => s.filter === 'all' || s.filter === k;
    if (!songs.length && !albums.length && !artists.length && !playlists.length) {
      html += emptyHTML('search', 'No results', `Nothing found for “${s.q}”. Try another spelling.`);
    }
    // Two-column results: songs + albums on the left, artists + playlists
    // on the right. Years render only when the API provides one
    // (srRowHTML omits the year cell entirely otherwise).
    let left = '';
    if (show('songs') && songs.length) {
      indexTracks(songs);
      state.queue.context = songs.map(normTrack);
      const list = s.viewAll === 'songs' ? songs : songs.slice(0, 6);
      left += `<section class="sr-songs"><div class="sr-head"><h2 class="shelf-title">Songs</h2></div>
        ${list.map((t) => srRowHTML(t)).join('')}
        ${songs.length > 6 && s.viewAll !== 'songs' ? `<button class="sr-viewall" onclick="setSearchViewAll('songs')">View all ${songs.length} songs</button>` : ''}</section>`;
    }
    if (show('albums') && albums.length) {
      const list = s.viewAll === 'albums' ? albums : albums.slice(0, 8);
      left += `<section class="sr-albums"><div class="sr-head"><h2 class="shelf-title">Albums</h2></div>
        <div class="card-grid">${list.map((t) => cardHTML(t, 'album')).join('')}</div>
        ${albums.length > 8 && s.viewAll !== 'albums' ? `<button class="sr-viewall" onclick="setSearchViewAll('albums')">View all ${albums.length} albums</button>` : ''}</section>`;
    }
    let right = '';
    if (show('artists') && artists.length) {
      right += `<section class="sr-artists"><div class="sr-head"><h2 class="shelf-title">Artists</h2><button class="sr-all" onclick="setSearchFilter('artists')">All ${artists.length} &gt;</button></div>
        ${artists.slice(0, 5).map((t) => {
          const id = String(t.artistId || t.id);
          // Upstream sometimes joins names with '|' ("Sachin-Jigar|Arijit
          // Singh") — display as a normal comma list.
          const name = (t.name || t.title || 'Artist').replace(/\|/g, ', ');
          const following = state.favArtists.has(id);
          return `<div class="sr-artist-row" onclick="openArtist('${esc(id)}')" role="button" tabindex="0">
            ${hasRealImage(t) ? `<img class="sr-avatar" src="${esc(imgUrl(t))}" alt="" width="48" height="48" loading="lazy" onerror="this.onerror=null;this.src='${PH}'">` : artistAvatar(name, 48)}
            <span class="sr-artist-name">${esc(name)}</span>
            <button class="sr-follow${following ? ' following' : ''}" onclick="event.stopPropagation();toggleFavArtist('${esc(id)}','${esc(name.replace(/'/g, "\\'"))}')">${following ? 'Following' : 'Follow'}</button></div>`;
        }).join('')}</section>`;
    }
    if (show('playlists') && playlists.length) {
      right += `<section class="sr-playlists"><div class="sr-head"><h2 class="shelf-title">Playlists</h2><button class="sr-all" onclick="setSearchFilter('playlists')">All ${playlists.length} &gt;</button></div>
        ${playlists.slice(0, 5).map((t) => {
          const nt = normTrack(t);
          cachePlMeta(t);
          return `<div class="sr-pl-row" onclick="openPlaylist('${esc(nt.id)}')" role="button" tabindex="0">
            <img class="sr-cover" src="${esc(imgUrl(nt))}" alt="" width="48" height="48" loading="lazy" onerror="this.onerror=null;this.src='${PH}'">
            <span class="sr-pl-meta"><span class="sr-pl-title">${esc(nt.name)}</span><span class="sr-pl-sub">${esc(t.description || 'Playlist')}</span></span></div>`;
        }).join('')}</section>`;
    }
    html += `<div class="search-cols"><div class="search-col-main">${left}</div><div class="search-col-side">${right}</div></div>`;
  }
  v.innerHTML = html;
  mountGooeySearch();
}
/* 48px-cover song row for search results: title+artist, album, year, heart,
   duration. The year cell is omitted entirely when the API provides no
   year (no '—' placeholder) — the grid columns in search.css keep
   rows aligned with or without it. */
function srRowHTML(t) {
  const nt = normTrack(t);
  const playing = state.playing && state.playing.id === nt.id;
  const liked = state.favorites.has(nt.id);
  const year = nt.year ? String(nt.year).slice(0, 4) : '';
  return `<div class="sr-row${playing ? ' playing' : ''}" data-id="${esc(nt.id)}" onclick="playTrackById('${esc(nt.id)}', true)" oncontextmenu="event.preventDefault();ctxTrack(event,'${esc(nt.id)}')">
    <img class="sr-cover" src="${esc(imgUrl(nt))}" alt="" width="48" height="48" loading="lazy" onerror="this.onerror=null;this.src='${PH}'">
    <span class="sr-meta"><span class="sr-title">${esc(nt.name)}</span><span class="sr-artist">${esc(nt.artist)}</span></span>
    <span class="sr-album">${esc(nt.album || '—')}</span>
    ${year ? `<span class="sr-year">${esc(year)}</span>` : ''}
    <button class="sr-heart icon-btn${liked ? ' liked' : ''}" onclick="event.stopPropagation();toggleFav('${esc(nt.id)}')" aria-label="Favorite">${ic('heart', 15)}</button>
    <span class="sr-dur">${fmtDur(nt.duration)}</span>
  </div>`;
}
function setSearchFilter(f) {
  state.search.filter = f;
  state.search.viewAll = null;
  renderView();
}
function setSearchViewAll(k) {
  state.search.viewAll = k;
  renderView();
}
/* Gooey search bar mounted in the search view; destroyed on every
   renderSearch() because renderView() wipes the view's innerHTML.
   v3.2.2: mounted WITHOUT tabs — the component renders bar + tabs in one
   goo-filtered wrapper, so the goo filter merged them into a single blob
   overlapping the input. The 5 scope tabs now live in scopeTabsHTML(), a
   plain .scope-tabs row below the pill; the filter state lives in
   state.search.filter (set by setSearchFilter). v3.3.1: ALWAYS EXPANDED
   (defaultExpanded: true + lockExpanded: true) — the collapsed pill hid
   typed text (0-width, opacity-0 input), so the bar stays open, keeps
   its value on blur, and Esc / X never collapse it (Esc hides the
   dropdown / cancels a running search instead; X clears the query).
   Since v3.2.1 the gooey bar's input is the ONLY search input: its
   onChange drives the suggest popover and its Enter (onSearch)
   runs doSearch. */
let gooeySearch = null;
/* Focus the gooey search input (used by Ctrl+K): expand the bar first —
   the component focuses its input itself once expanded. */
function focusGooeyInput() {
  if (gooeySearch) { try { gooeySearch.expand(); } catch { /* already open */ } return; }
  const gi = $('#gooeySearch .gooey-search-tabs-input');
  if (gi) gi.focus();
}
/* Suggest popover hide triggers bound once (not per mount — the bar is
   re-mounted on every renderSearch): outside click and Esc anywhere. */
let suggestHideBound = false;
function bindSuggestHideOnce() {
  if (suggestHideBound) return;
  suggestHideBound = true;
  document.addEventListener('click', (e) => {
    const pop = $('#suggestPop');
    if (pop && pop.classList.contains('show') && !e.target.closest('.search-head')) hideSuggest();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideSuggest();
  });
}
function mountGooeySearch() {
  if (!window.GooeySearchTabs) return;
  const host = $('#gooeySearch');
  if (!host) return;
  bindSuggestHideOnce();
  if (gooeySearch) { try { gooeySearch.destroy(); } catch { /* already gone */ } gooeySearch = null; }
  // v3.2.2: NO tabs here — see the header comment above. The component
  // renders bar + tabs in one goo-filtered wrapper; with tabs it merged
  // them into a single blob over the input. Tabs now live in scopeTabsHTML().
  gooeySearch = GooeySearchTabs.mount(host, {
    tabs: [],
    placeholder: 'Search songs, albums, artists…',
    defaultValue: state.search.q || '',
    defaultExpanded: true,
    lockExpanded: true,
    preset: 'smooth',
    gooey: true,
    gooeyIntensity: 0.5,
    theme: state.settings.theme,
    searchPosition: 'left',
    onChange: (value) => { updateSuggest(value); },
    onEscape: () => {
      hideSuggest();
      if (state.search.loading) msmCancelSearch();
    },
    onSearch: (value) => {
      const v = (value || '').trim();
      if (v) {
        hideSuggest();
        // filter is owned by the scope-tabs row (setSearchFilter), not by
        // the gooey instance (it has no tabs now — getActiveTab() is '').
        doSearch(v, true);
      }
    },
  });
}

/* ---------------- library ---------------- */
/* Recently Added, YesPlayMusic-style: compact 56px rows grouped by the month
   each track was added (newest month first). Group key = history entry's
   added date; fallback = the track's release date/year when present.
   ROOT-CAUSE NOTE (v3.2.0 bug): the old rows reused trackTableHTML, whose
   bare <img> inside .tt-title had no width/height and no matching CSS rule
   (the stylesheet only sized .tt-art img), so covers rendered at their
   natural 500px and the row-number column ("2", …) floated free. These rows
   carry explicit 56x56 attrs + .lib-cover, and have no number column.
   grouped=false renders a flat A–Z list (used by Songs with Title sort). */
function libRowsHTML(entries, grouped = true) {
  const rowHTML = (t) => {
    const playing = state.playing && state.playing.id === t.id;
    const liked = state.favorites.has(t.id);
    return `<div class="lib-row${playing ? ' playing' : ''}" data-id="${esc(t.id)}" onclick="playTrackById('${esc(t.id)}', true)" oncontextmenu="event.preventDefault();ctxTrack(event,'${esc(t.id)}')">
      <div class="lib-cover"><img src="${esc(imgUrl(t))}" alt="" width="56" height="56" loading="lazy" onerror="this.onerror=null;this.src='${PH}'"></div>
      <div class="lib-meta"><div class="lib-title">${esc(t.name)}</div><div class="lib-artist">${esc(t.artist)}</div></div>
      <span class="lib-dur">${fmtDur(t.duration)}</span>
      <button class="lib-heart icon-btn${liked ? ' liked' : ''}" onclick="event.stopPropagation();toggleFav('${esc(t.id)}')" aria-label="Favorite">${ic('heart', 15)}</button>
    </div>`;
  };
  if (!grouped) {
    // Title A–Z: unique tracks only (history can hold the same song several
    // times), sorted by TRACK title, locale-aware, case-insensitive.
    const seen = new Set();
    const items = entries.map((h) => normTrack(h.track))
      .filter((t) => { if (seen.has(t.id)) return false; seen.add(t.id); return true; })
      .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), undefined, { sensitivity: 'base' }));
    return `<div class="lib-rows">${items.map(rowHTML).join('')}</div>`;
  }
  const groups = new Map();
  entries.forEach((h) => {
    const t = normTrack(h.track);
    let d = (h.at && !isNaN(new Date(h.at))) ? new Date(h.at) : null;
    if (!d && h.track.date && !isNaN(new Date(h.track.date))) d = new Date(h.track.date);
    if (!d && h.track.year) d = new Date(Number(h.track.year), 0, 1);
    const key = d ? d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') : 'earlier';
    const label = d ? d.toLocaleDateString([], { month: 'long', year: 'numeric' }) : 'Earlier';
    if (!groups.has(key)) groups.set(key, { label, sort: d ? d.getTime() : 0, items: [] });
    groups.get(key).items.push(t);
  });
  const sorted = [...groups.values()].sort((a, b) => b.sort - a.sort);
  return sorted.map((g) => `<div class="lib-month">${esc(g.label)}</div><div class="lib-rows">${g.items.map(rowHTML).join('')}</div>`).join('');
}
/* Counts for the Library's counted tab bar — all from real local data:
   unique songs/albums/artists in history + user playlists. */
function libCounts() {
  const songs = new Set(state.historyList.map((h) => h.track.id)).size;
  const albums = new Set(state.historyList.map((h) => h.track.albumId).filter(Boolean)).size;
  const artists = new Set(state.historyList.flatMap((h) => artistNames(h.track))).size;
  return { songs, albums, playlists: state.playlists.length, artists };
}
function setLibSort(s) { state.libSort = s; renderView(); }
function openCoverFlow() {
  state.libraryTab = 'Cover Flow';
  if (state.route.type === 'library') renderView();
  else navigate({ type: 'library', nav: 'library' });
}
/* Record shelf: spine colors come from each album's cover dominant color
   (extractPalette), applied to the live DOM element once computed. */
const spineColors = {};
function tintSpines() {
  $$('.lib-spine').forEach((el) => {
    const id = el.dataset.album;
    if (spineColors[id]) { el.style.background = spineColors[id]; return; }
    const img = el.querySelector('.lib-spine-thumb img');
    extractPalette(img ? img.src : '', (p) => {
      spineColors[id] = p.dominant;
      const live = document.querySelector(`.lib-spine[data-album="${CSS.escape(id)}"]`);
      if (live) live.style.background = p.dominant;
    });
  });
}
/* Album detail cache for the expanded spine card (real /api/albums data:
   year + track list for Play). */
const albumDetailCache = {};
function toggleAlbumSpine(albumId) {
  state.libExpandedAlbum = state.libExpandedAlbum === albumId ? null : albumId;
  renderView();
}
function loadExpandedAlbum(albumId) {
  if (albumDetailCache[albumId]) { renderExpandedAlbum(albumId); return; }
  if (String(albumId).startsWith('album:')) {
    // name-grouped album (no real album id in the API song payload):
    // build the detail from local history tracks of that album.
    const name = albumId.slice(6);
    const songs = state.historyList.filter((h) => h.track.album === name).map((h) => normTrack(h.track));
    const first = songs[0] || {};
    albumDetailCache[albumId] = { name, artist: first.artist || '', year: '', image: first.image || '', songs };
    if (state.route.type === 'library' && state.libraryTab === 'Albums' && state.libExpandedAlbum === albumId) renderExpandedAlbum(albumId);
    return;
  }
  api('/api/albums/' + encodeURIComponent(albumId)).then((d) => {
    albumDetailCache[albumId] = d;
    if (state.route.type === 'library' && state.libraryTab === 'Albums' && state.libExpandedAlbum === albumId) renderExpandedAlbum(albumId);
  }).catch(() => { /* keep the placeholder card */ });
}
function renderExpandedAlbum(albumId) {
  const host = $('#libExpanded');
  const d = albumDetailCache[albumId];
  if (!host || !d) return;
  const songs = (d.songs || []).map(normTrack);
  indexTracks(songs);
  host.innerHTML = `<div class="lib-expanded-card">
    <img class="lib-cover" src="${esc(imgUrl(d))}" alt="" width="200" height="200" loading="lazy" onerror="this.onerror=null;this.src='${PH}'">
    <div class="lib-expanded-meta">
      <div class="lib-title">${esc(d.name || 'Album')}</div>
      <div class="lib-artist">${esc(d.artist || '')}${d.year ? ' · ' + esc(d.year) : ''}${songs.length ? ' · ' + songs.length + ' songs' : ''}</div>
      <div class="lib-expanded-actions">
        <button class="hero-play" onclick="playAlbumSongs('${esc(albumId)}')">${ic('play', 15)} Play</button>
        <button class="detail-round-btn" aria-label="Copy album link" title="Copy album link" onclick="copyAlbumLink('${esc(albumId)}')">${ic('more', 16)}</button>
      </div>
    </div></div>`;
  // tint the expanded card from the album's dominant color (same palette
  // cache as the record-shelf spines), instead of plain surface
  const card = host.querySelector('.lib-expanded-card');
  if (card) {
    const applyTint = (c) => { if (c) card.style.background = c; };
    if (spineColors[albumId]) applyTint(spineColors[albumId]);
    else extractPalette(imgUrl(d), (p) => { spineColors[albumId] = p.dominant; applyTint(p.dominant); });
  }
}
function playAlbumSongs(albumId) {
  const d = albumDetailCache[albumId];
  const songs = d ? (d.songs || []).map(normTrack) : [];
  if (!songs.length) { toast('No playable songs', 'warning'); return; }
  indexTracks(songs);
  playTrack(songs[0], songs, 0);
}
function copyAlbumLink(albumId) {
  if (String(albumId).startsWith('album:')) { toast('No shareable link for this album', 'warning'); return; }
  const url = location.origin + '/#album/' + albumId;
  const done = () => toast('Album link copied', 'success');
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(done, () => toast(url, 'info'));
  else toast(url, 'info');
}
/* Release-date timeline under the record shelf: years from real album data
   available in the app (discover featured albums + any album detail already
   fetched). History albums carry no year in the API song payload, so they
   cannot contribute — nothing invented. */
function libTimelineHTML() {
  const byYear = new Map();
  const add = (a) => { const y = parseInt(a && a.year, 10); if (y) byYear.set(y, (byYear.get(y) || 0) + 1); };
  if (state.discoverCache) [...(state.discoverCache.featured_albums || []), ...(state.discoverCache.new_releases || [])].forEach(add);
  Object.values(albumDetailCache).forEach(add);
  if (!byYear.size) return '';
  const years = [...byYear.keys()].sort((a, b) => a - b);
  const max = Math.max(...byYear.values());
  // mark the expanded album's year (fidelity.css styles .active)
  const expanded = albumDetailCache[state.libExpandedAlbum];
  const expandedYear = expanded ? parseInt(expanded.year, 10) || null : null;
  return `<div class="lib-timeline">${years.map((y) => `<div class="lib-timeline-item${y === expandedYear ? ' active' : ''}"><div class="lib-timeline-bar" style="height:${Math.max(8, Math.round(byYear.get(y) / max * 48))}px"></div><div class="lib-timeline-year">${y}</div></div>`).join('')}</div>`;
}
function renderLibrary(v) {
  const tab = state.libraryTab;
  const counts = libCounts();
  const OTHER_TABS = ['Recently Added', 'Favorites', 'History', 'Radio', 'Local Media', 'Replay'];
  // NOTE: 'Cover Flow' is deliberately NOT in OTHER_TABS — it already has
  // its own toolbar button (.lib-cf-btn above); listing it twice showed
  // two "Cover Flow" entries in the library toolbar.
  let html = `<div class="lib-head"><h1 class="home-greet">Your Library</h1>
    <div class="lib-bar">
      <div class="lib-count-tabs">${[['Songs', counts.songs], ['Albums', counts.albums], ['Playlists', counts.playlists], ['Artists', counts.artists]].map(([t, n]) => `<button class="lib-count-tab${tab === t ? ' active' : ''}" onclick="setLibTab('${t}')">${t} <span class="count">${n}</span></button>`).join('')}</div>
      <div class="lib-sort"><button class="lib-sort-btn${state.libSort === 'title' ? ' active' : ''}" onclick="setLibSort('title')">Title A–Z</button><span class="lib-sort-sep">|</span><button class="lib-sort-btn${state.libSort === 'date' ? ' active' : ''}" onclick="setLibSort('date')">Release Date</button></div>
      <button class="lib-cf-btn" onclick="openCoverFlow()" aria-label="Cover Flow" title="Cover Flow">${ic('box3d', 18)}</button>
    </div>
    <div class="lib-subtabs">${OTHER_TABS.map((t) => `<button class="chip${tab === t ? ' active' : ''}" data-tab="${t}" onclick="setLibTab('${t}')">${t}</button>`).join('')}</div></div>`;
  if (tab === 'Recently Added') {
    const entries = state.historyList.slice(0, 20);
    indexTracks(entries.map((h) => h.track));
    state.queue.context = entries.map((h) => normTrack(h.track));
    // ROOT-CAUSE FIX (v3.3.1): this branch used to ignore state.libSort
    // entirely and always rendered month-grouped (recency) rows, so the
    // "Title A–Z" button lit up but the order never changed — and this is
    // the DEFAULT library tab, so that is what users saw. Now Title A–Z
    // renders the flat title-sorted list, Release Date the month groups
    // (newest first), same as the Songs tab.
    html += entries.length ? libRowsHTML(entries, state.libSort !== 'title') : emptyHTML('clock', 'Nothing yet', 'Songs you play will show up here.');
  } else if (tab === 'Artists') {
    const map = new Map();
    state.historyList.forEach((h) => artistNames(h.track).forEach((a) => { if (!map.has(a)) map.set(a, h.track); }));
    const items = [...map.values()].slice(0, 12);
    html += items.length ? `<div class="artist-bubble-row">${items.map((t) => {
      const name = artistNames(t)[0];
      return `<div class="artist-bubble" onclick="openArtist('${esc(t.artistId || t.id)}')" role="button" tabindex="0">
        <div class="lib-cover"><img src="${esc(imgUrl(t))}" alt="" width="120" height="120" loading="lazy" onerror="this.onerror=null;this.src='${PH}'"></div>
        <div class="lib-name">${esc(name)}</div></div>`;
    }).join('')}</div>` : emptyHTML('users', 'No artists yet', 'Play some music first.');
  } else if (tab === 'Albums') {
    // Record shelf: vertical spines (cover dominant color bg, vertical
    // title + artist, small cover thumb at the bottom). Click a spine to
    // expand it into a big center card above the shelf.
    const map = new Map();
    state.historyList.forEach((h) => { if (h.track.albumId && !map.has(h.track.albumId)) map.set(h.track.albumId, h.track); });
    let items = [...map.values()].slice(0, 12);
    if (state.libSort === 'title') items.sort((a, b) => (a.album || a.name || '').localeCompare(b.album || b.name || '', undefined, { sensitivity: 'base' })); // album name IS the displayed title on a spine, so this is title sort for albums
    if (state.libExpandedAlbum) html += `<div id="libExpanded"><div class="lib-expanded-card"><div class="loading">${ic('music', 20)}<span>Loading album…</span></div></div></div>`;
    html += items.length ? `<div class="lib-shelf">${items.map((t) => {
      const nt = normTrack(t);
      const expanded = state.libExpandedAlbum === nt.albumId;
      return `<div class="lib-spine${expanded ? ' expanded' : ''}" data-album="${esc(nt.albumId)}" onclick="toggleAlbumSpine('${esc(nt.albumId)}')" role="button" tabindex="0">
        <div class="lib-spine-text"><span class="lib-spine-title">${esc(nt.album || nt.name)}</span><span class="lib-spine-artist">${esc(nt.artist)}</span></div>
        <div class="lib-spine-thumb"><img src="${esc(imgUrl(nt))}" alt="" width="48" height="48" loading="lazy" onerror="this.onerror=null;this.src='${PH}'"></div></div>`;
    }).join('')}</div>` : emptyHTML('disc', 'No albums yet', 'Play an album track first.');
    if (!state.discoverCache) loadHome();
    html += libTimelineHTML();
  } else if (tab === 'Songs') {
    const list = state.historyList;
    indexTracks(list.map((h) => h.track));
    state.queue.context = list.map((h) => normTrack(h.track));
    html += list.length ? libRowsHTML(list, state.libSort !== 'title') : emptyHTML('music', 'No songs yet', 'Play some music first.');
  } else if (tab === 'Favorites') {
    const list = [...state.favorites].map((id) => trackById(id)).filter(Boolean);
    state.queue.context = list.map(normTrack);
    html += list.length ? trackTableHTML(list, { context: true }) : emptyHTML('heart', 'No favorites yet', 'Tap the heart on any song to save it here.');
  } else if (tab === 'Playlists') {
    html += `<div class="lib-actions"><button class="btn-primary" onclick="createPlaylist()">${ic('plus', 15)} New playlist</button></div>`;
    if (state.playlists.length) {
      html += `<div class="card-grid">${state.playlists.map((p) => `<div class="track-card card" data-kind="playlist" data-id="${esc(p.id)}" onclick="openPlaylist('${esc(p.id)}')" role="button" tabindex="0">
        <div class="card-cover"><div class="pl-cover">${ic('listMusic', 30)}</div></div>
        <div class="card-title">${esc(p.name)}</div><div class="card-sub">${p.songs.length} song${p.songs.length === 1 ? '' : 's'}</div></div>`).join('')}</div>`;
    } else {
      html += emptyHTML('listMusic', 'No playlists yet', 'Create one and add songs from any context menu.');
    }
  } else if (tab === 'History') {
    const list = state.historyList.slice(0, 50);
    html += list.length ? `<table class="track-table"><tbody>${list.map((h, i) => {
      const nt = normTrack(h.track);
      return `<tr class="tt-row" onclick="playTrackById('${esc(nt.id)}')"><td class="tt-num">${i + 1}</td>
        <td class="tt-title"><img src="${esc(imgUrl(nt))}" alt="" width="36" height="36" loading="lazy" onerror="this.onerror=null;this.src='${PH}'"><span><span class="tt-name">${esc(nt.name)}</span><span class="tt-artist">${esc(nt.artist)}</span></span></td>
        <td class="tt-album">${new Date(h.at).toLocaleDateString([], { month: 'short', day: 'numeric' })}</td>
        <td class="tt-dur">${fmtDur(nt.duration)}</td></tr>`;
    }).join('')}</tbody></table>` : emptyHTML('history', 'No history yet', 'Songs you play will show up here.');
  } else if (tab === 'Radio') {
    html += `<div class="card-grid">${['Romantic', 'Workout', 'Focus', 'Party', 'Chill', 'Sad'].map((m) => `<div class="track-card card" role="button" tabindex="0" onclick="startRadio('${m}')">
      <div class="card-cover"><div class="pl-cover">${ic('radio', 30)}</div></div>
      <div class="card-title">${m} Radio</div><div class="card-sub">Endless ${m.toLowerCase()} picks</div></div>`).join('')}</div>`;
  } else if (tab === 'Local Media') {
    html += `<div class="lib-actions"><button class="btn-primary" onclick="pickLocalFiles()">${ic('upload', 15)} Add audio files</button></div>`;
    if (state.localSongs.length) {
      indexTracks(state.localSongs);
      html += trackTableHTML(state.localSongs, { context: true });
    } else {
      html += emptyHTML('drive', 'No local files', 'Add MP3, M4A, FLAC or WAV files from your device. Files never leave your browser.');
    }
  } else if (tab === 'Replay') {
    html += `<div class="lib-actions"><button class="btn-primary" onclick="openReplay()">Open your Replay</button></div>`;
    html += replaySummaryHTML();
  } else if (tab === 'Cover Flow') {
    html += coverFlowHTML();
    // fill the deck from live discover data if local history is thin
    if (coverDeck().length < 3 && !state.discoverCache) {
      loadHome().then(() => { if (state.route.type === 'library' && state.libraryTab === 'Cover Flow') renderView(); });
    }
  }
  v.innerHTML = html;
  if (tab === 'Cover Flow') initCoverFlow();
  if (tab === 'Albums') {
    tintSpines();
    if (state.libExpandedAlbum) loadExpandedAlbum(state.libExpandedAlbum);
  }
}
function setLibTab(t) {
  state.libraryTab = t;
  if (t !== 'Albums') state.libExpandedAlbum = null;
  renderView();
}
/* Coverflow deck per kind: songs from history/favorites/trending, albums
   from history + featured albums, playlists from user + featured playlists,
   artists from history + top artists. Each item carries deckTarget — the id
   to open/play when the card is tapped. */
function coverDeck(kind = state.cfTab) {
  const seen = new Map();
  const add = (t, target) => {
    const nt = normTrack(t);
    if (nt.image && nt.image !== PH && !seen.has(nt.id)) { nt.deckTarget = target(nt); seen.set(nt.id, nt); }
  };
  const d = state.discoverCache;
  if (kind === 'songs') {
    state.historyList.forEach((h) => add(h.track, (nt) => nt.id));
    [...state.favorites].map((id) => trackById(id)).filter(Boolean).forEach((t) => add(t, (nt) => nt.id));
    if (d) [...(d.trending_songs || []), ...(d.new_releases || [])].forEach((t) => add(t, (nt) => nt.id));
  } else if (kind === 'albums') {
    const map = new Map();
    state.historyList.forEach((h) => { if (h.track.albumId && !map.has(h.track.albumId)) map.set(h.track.albumId, h.track); });
    [...map.values()].forEach((t) => add(t, (nt) => nt.albumId || nt.id));
    if (d) (d.featured_albums || []).forEach((a) => add(a, (nt) => nt.id));
  } else if (kind === 'playlists') {
    state.playlists.forEach((p) => { const t = p.songs[0]; if (t) add(t, () => p.id); });
    if (d) (d.featured_playlists || []).forEach((p) => add(p, (nt) => nt.id));
  } else if (kind === 'artists') {
    const map = new Map();
    state.historyList.forEach((h) => artistNames(h.track).forEach((a) => { if (!map.has(a)) map.set(a, h.track); }));
    [...map.values()].forEach((t) => add(t, (nt) => nt.artistId || nt.id));
    if (d) (d.top_artists || []).forEach((a) => add(a, (nt) => nt.artistId || nt.id));
  }
  return [...seen.values()].slice(0, 12);
}
function setCfTab(k) { state.cfTab = k; cfIndex = 0; renderView(); }
function cfActivate(target) {
  const kind = state.cfTab;
  if (kind === 'songs') playTrackById(target);
  else if (kind === 'albums') openRelease(target);
  else if (kind === 'playlists') openPlaylist(target);
  else openArtist(target);
}
function cfToggleCenter() {
  const item = cfDeck[cfIndex];
  if (!item) return;
  if (state.cfTab === 'songs' && state.playing && state.playing.id === item.id) { togglePlay(); return; }
  cfActivate(item.deckTarget || item.id);
}
let cfDeck = [];
function coverFlowHTML() {
  const deck = coverDeck();
  cfDeck = deck;
  if (deck.length < 3) return emptyHTML('box3d', 'Not enough covers yet', 'Play a few songs and come back — the flow fills from your history and trending.');
  indexTracks(deck);
  const tabs = [['songs', 'Songs'], ['albums', 'Albums'], ['playlists', 'Playlists'], ['artists', 'Artists']];
  return `<div class="cf-tabs">${tabs.map(([k, l]) => `<button class="cf-tab${state.cfTab === k ? ' active' : ''}" onclick="setCfTab('${k}')">${l}<span class="count">${coverDeck(k).length}</span></button>`).join('')}</div>
  <div class="cf-stage" id="cfStage">
    <button class="cf-nav cf-prev" id="cfPrev" aria-label="Previous">${ic('chevL', 20)}</button>
    <div class="cf-track" id="cfTrack">${deck.map((t, i) => `<div class="cf-card" data-id="${esc(t.id)}" data-i="${i}" onclick="cfGo(${i});cfActivate('${esc(t.deckTarget || t.id)}')">
      <img src="${esc(imgUrl(t))}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${PH}'">
      <button class="cf-center-play" aria-label="Play" onclick="event.stopPropagation();cfToggleCenter()">${ic('play', 18)}</button>
      </div>`).join('')}</div>
    <button class="cf-nav cf-next" id="cfNext" aria-label="Next">${ic('chevR', 20)}</button>
  </div>
  <div class="cf-floor"></div>
  <div class="cf-caption"><div class="cf-caption-title" id="cfCapTitle"></div><div class="cf-caption-artist" id="cfCapArtist"></div></div>
  <div class="cf-hint">Tap a cover to play it</div>`;
}
let cfIndex = 0;
function initCoverFlow() {
  const track = $('#cfTrack');
  if (!track) return;
  cfIndex = Math.min(cfIndex, Math.max(0, $$('.cf-card', track).length - 1));
  const prev = $('#cfPrev'), next = $('#cfNext');
  if (prev) prev.onclick = () => cfGo(cfIndex - 1);
  if (next) next.onclick = () => cfGo(cfIndex + 1);
  cfGo(cfIndex, true);
}
function cfGo(i, instant = false) {
  const cards = $$('.cf-card');
  if (!cards.length) return;
  cfIndex = Math.max(0, Math.min(cards.length - 1, i));
  cards.forEach((el, j) => {
    const off = j - cfIndex;
    // Cards share one centered absolute origin (see coverflow.css:
    // left:50% + margin-left:-160px), so translateX fans them out from the
    // middle. Step 170px leaves a readable sliver of each neighbour beside
    // the 320px center cover. The angle is CONSTANT (±45°) for every side
    // card — the old off*-45° accumulated, so cards at |off|=2 sat edge-on
    // (invisible slivers) and |off|=4 faced backwards.
    el.style.transform = `translateX(${off * 170}px) translateZ(${-Math.abs(off) * 150}px) rotateY(${off === 0 ? 0 : (off > 0 ? -45 : 45)}deg)`;
    el.style.opacity = Math.abs(off) > 3 ? '0' : String(1 - Math.abs(off) * 0.22);
    el.style.zIndex = String(100 - Math.abs(off));
    el.classList.toggle('active', j === cfIndex);
  });
  // caption below the center cover + play/pause icon on the center overlay
  const item = cfDeck[cfIndex];
  const capT = $('#cfCapTitle'), capA = $('#cfCapArtist');
  if (item) {
    if (capT) capT.textContent = item.name || '';
    if (capA) capA.textContent = item.artist || '';
  }
  const btn = document.querySelector('.cf-card.active .cf-center-play');
  if (btn) {
    const isPlaying = state.cfTab === 'songs' && state.playing && item && state.playing.id === item.id && state.isPlaying;
    btn.innerHTML = ic(isPlaying ? 'pause' : 'play', 18);
  }
}
function replaySummaryHTML() {
  const h = state.historyList;
  if (!h.length) return emptyHTML('history', 'No Replay yet', 'Play music and your year in review will build itself.');
  const totalSec = h.reduce((s, x) => s + (parseInt(x.track.duration, 10) || 0), 0);
  const counts = {};
  h.forEach((x) => { counts[x.track.id] = (counts[x.track.id] || 0) + 1; });
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id]) => trackById(id)).filter(Boolean);
  const mins = Math.round(totalSec / 60);
  return `<div class="replay-stats">
    <div class="stat"><div class="stat-n">${h.length}</div><div class="stat-l">Plays</div></div>
    <div class="stat"><div class="stat-n">${mins}</div><div class="stat-l">Minutes</div></div>
    <div class="stat"><div class="stat-n">${top.length}</div><div class="stat-l">Top tracks</div></div>
  </div>${top.length ? trackTableHTML(top, { context: true }) : ''}`;
}

/* ---------------- detail views ---------------- */
/* Honest track totals: minutes only when EVERY track has a known
   duration; otherwise '—' — never an invented number. */
function totalText(list) {
  const n = list.length;
  const label = n + ' track' + (n === 1 ? '' : 's');
  if (!n) return label + ' · —';
  const known = list.filter((t) => Number(t.duration) > 0);
  if (known.length !== n) return label + ' · —';
  return label + ' · ' + Math.round(known.reduce((a, t) => a + Number(t.duration), 0) / 60) + ' min';
}
/* Hover affordances for album rows (play triangle + heart) and the
   playlist total line. Injected once from here so this stays
   self-contained in app.js; fidelity.css may take these rules over. */
function ensureDetailRowStyles() {
  if (document.getElementById('detailRowHoverCss')) return;
  const st = document.createElement('style');
  st.id = 'detailRowHoverCss';
  st.textContent = [
    '.detail-row:not(.playing):hover .detail-num{font-size:0}',
    '.detail-row:not(.playing):hover .detail-num::after{content:"▶";font-size:12px;color:var(--ink)}',
    '.detail-row-heart{flex:none;width:32px;opacity:0;pointer-events:none}',
    '.detail-row:hover .detail-row-heart,.detail-row-heart.liked{opacity:1;pointer-events:auto}',
    '.detail-sub{font-size:13px;color:var(--muted);margin-top:6px}',
  ].join('\n');
  document.head.appendChild(st);
}
async function renderRelease(v, id) {
  v.innerHTML = `<div class="loading">${ic('music', 22)}<span>Loading album…</span></div>`;
  try {
    const d = await api('/api/albums/' + encodeURIComponent(id));
    // NOTE: /api/albums/<id> returns a bare LIST of song objects, not
    // {name, songs, ...} — album name/artist/cover come from the songs.
    const songs = (Array.isArray(d) ? d : (d.songs || [])).map(normTrack);
    indexTracks(songs);
    state.queue.context = songs;
    const fav = state.favAlbums.has(String(id));
    const albumName = Array.isArray(d) ? (songs[0]?.album || 'Album') : (d.name || 'Album');
    const albumArtist = Array.isArray(d) ? (songs[0]?.artist || '') : (d.artist || '');
    const albumYear = Array.isArray(d) ? '' : (d.year || '');
    const albumCover = Array.isArray(d) ? (songs[0] ? imgUrl(songs[0]) : PH) : imgUrl(d);
    v.innerHTML = `<div class="detail-cols">
      <div class="detail-left">
        <button class="search-back" onclick="goBack()" aria-label="Back">${ic('chevL', 18)}</button>
        <img class="detail-cover" src="${esc(albumCover)}" alt="" onerror="this.onerror=null;this.src='${PH}'">
        <div class="detail-kicker">Album${albumYear ? ' · ' + esc(albumYear) : ''}</div>
        <h1 class="detail-title">${esc(albumName)}</h1>
        <div class="detail-artist-row">
          <img class="detail-avatar" src="${esc(albumCover)}" alt="" width="32" height="32" onerror="this.onerror=null;this.src='${PH}'">
          <span>${esc(albumArtist)}</span>
        </div>
        <div class="detail-actions">
          <button class="hero-play" onclick="playReleaseSongs()">${ic('play', 15)} Play</button>
          <button class="detail-round-btn" onclick="shuffleReleaseSongs()" aria-label="Shuffle" title="Shuffle">${ic('shuffle', 16)}</button>
          <button class="detail-round-btn${fav ? ' liked' : ''}" onclick="toggleFavAlbum('${esc(id)}')" aria-label="Favorite" title="Favorite">${ic('heart', 16)}</button>
          <button class="detail-round-btn" onclick="copyAlbumLink('${esc(id)}')" aria-label="Copy link" title="Copy link">${ic('more', 16)}</button>
        </div>
      </div>
      <div class="detail-right">
        <div class="detail-tracks-head"><h2>Tracks</h2><span>${totalText(songs)}</span></div>
        ${songs.length ? songs.map((t, i) => detailRowHTML(t, i)).join('') : emptyHTML('disc', 'No songs', 'This album has no playable songs.')}
      </div>
    </div>`;
  } catch { v.innerHTML = emptyHTML('disc', 'Album not found', 'It may have been removed.'); }
}
/* Album track row: number (equalizer bars + accent when playing, play
   triangle on hover, heart on hover for favorites), title (+ feat.
   muted), duration ('—' when unknown). */
function detailRowHTML(t, i) {
  const playing = state.playing && state.playing.id === t.id;
  const names = (t.artist || '').split(',').map((s) => s.trim()).filter(Boolean);
  const feat = names.length > 1 ? names.slice(1).join(', ') : '';
  const liked = state.favorites.has(t.id);
  return `<div class="detail-row${playing ? ' playing' : ''}" data-id="${esc(t.id)}" data-num="${i}" onclick="playTrackById('${esc(t.id)}', true)" oncontextmenu="event.preventDefault();ctxTrack(event,'${esc(t.id)}')">
    <span class="detail-num">${playing ? (state.isPlaying ? '<span class="eq-bars"><i></i><i></i><i></i></span>' : ic('play', 12)) : (i + 1)}</span>
    <span class="detail-row-meta"><span class="detail-row-title">${esc(t.name)}</span>${feat ? `<span class="detail-row-feat">feat. ${esc(feat)}</span>` : ''}</span>
    <button class="detail-row-heart icon-btn${liked ? ' liked' : ''}" onclick="event.stopPropagation();toggleFav('${esc(t.id)}');this.classList.toggle('liked')" aria-label="Favorite">${ic('heart', 15)}</button>
    <span class="detail-dur">${fmtDur(t.duration)}</span>
  </div>`;
}
function playReleaseSongs() {
  if (state.queue.context.length) playTrack(state.queue.context[0], state.queue.context, 0);
}
function shuffleReleaseSongs() {
  const list = state.queue.context;
  if (!list.length) return;
  const shuffled = [...list].sort(() => Math.random() - 0.5);
  playTrack(shuffled[0], shuffled, 0);
}
/* ---------------- artist page (YPM fidelity) ----------------
   Layout: back button, round avatar + "Artist" + huge name, Play pill +
   Follow/Following + "..." (copy link). Below: Latest Release card (left)
   + Top Tracks (right, "All" expands). Then Albums tab + grid.
   The API returns only top_songs + top_albums (+ bio, follower_count) —
   there is NO Singles & EPs / Appears On data, so those tabs are omitted
   rather than faked. All counts come from the real arrays only. */
let artistTopSongs = [];
let artistTopExpanded = false;
let artistLatestTracks = null;
let artistLatestId = '';

async function renderArtist(v, id) {
  v.innerHTML = `<div class="loading">${ic('music', 22)}<span>Loading artist…</span></div>`;
  artistTopExpanded = false;
  artistLatestTracks = null;
  artistLatestId = '';
  try {
    const d = await api('/api/artists/' + encodeURIComponent(id));
    const topSongs = (d.top_songs || d.topSongs || []).map(normTrack);
    const topAlbums = (d.top_albums || d.topAlbums || []).map(normTrack);
    const related = (d.related_artists || []).map((a) => ({ id: a.id, name: a.name, artist: 'Artist', image: a.image }));
    indexTracks(topSongs); indexTracks(topAlbums);
    artistTopSongs = topSongs;
    state.queue.context = topSongs;
    const artistId = String(d.id || id);
    const artistName = d.name || 'Artist';
    // NOTE: the API field is follower_count (the old code read d.followers,
    // which the API never sends, so followers never showed).
    const followers = d.follower_count || d.followers || '';
    const following = state.favArtists.has(artistId);
    const latest = pickLatestAlbum(topAlbums);
    if (latest) artistLatestId = String(latest.id);
    v.innerHTML = `<div class="artist-page">
      <button class="search-back artist-back" onclick="goBack()" aria-label="Back">${ic('chevL', 18)}</button>
      <header class="artist-hero">
        <img class="artist-avatar round" src="${esc(imgUrl(d))}" alt="" onerror="this.onerror=null;this.src='${PH}'">
        <div class="artist-hero-meta">
          <div class="artist-kicker">Artist</div>
          <h1 class="artist-name">${esc(artistName)}</h1>
          ${followers ? `<div class="artist-sub">${esc(String(followers))} followers</div>` : ''}
        </div>
        <div class="artist-hero-actions">
          <button class="hero-play artist-play" onclick="playArtistTop()">${ic('play', 15)} Play</button>
          <button class="sr-follow${following ? ' following' : ''}" onclick="toggleFavArtist('${esc(artistId)}','${esc(artistName.replace(/'/g, "\\'"))}');this.classList.toggle('following');this.textContent=this.classList.contains('following')?'Following':'Follow'">${following ? 'Following' : 'Follow'}</button>
          <button class="detail-round-btn" onclick="copyArtistLink('${esc(artistId)}')" aria-label="Copy artist link" title="Copy artist link">${ic('more', 16)}</button>
        </div>
      </header>
      <div class="artist-cols">
        ${latest ? `<section class="artist-latest" id="artistLatest">
          <div class="artist-latest-label">Latest Release</div>
          <div class="artist-latest-body">
            <img class="artist-latest-cover" src="${esc(imgUrl(latest))}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${PH}'">
            <div class="artist-latest-info">
              <div class="artist-latest-meta" id="artistLatestMeta">Album${latest.year ? ' · ' + esc(String(latest.year)) : ''}</div>
              <div class="artist-latest-title">${esc(latest.name)}</div>
            </div>
            <button class="artist-latest-play" onclick="playArtistLatest()" aria-label="Play latest release">${ic('play', 18)}</button>
          </div>
        </section>` : ''}
        ${topSongs.length ? `<section class="artist-top">
          <div class="artist-top-head"><h2 class="artist-top-title">Top Tracks</h2>${topSongs.length > 5 ? `<button class="artist-top-all" onclick="toggleArtistTopAll()">${artistTopExpanded ? 'Show less' : 'All'}</button>` : ''}</div>
          <div id="artistTopTracks"></div>
        </section>` : ''}
      </div>
      ${topAlbums.length ? `<section class="artist-discog">
        <div class="artist-tabs"><button class="artist-tab active">Albums <span class="count">${topAlbums.length}</span></button></div>
        <div class="card-grid">${topAlbums.map((t) => cardHTML(t, 'album')).join('')}</div>
      </section>` : ''}
      ${related.length ? shelfHTML('Related Artists', related.map((t) => cardHTML(t, 'artist')).join('')) : ''}
    </div>`;
    renderArtistTopTracks();
    if (latest) {
      tintHero($('#artistLatest'), imgUrl(latest));
      loadArtistLatestTracks();
    }
  } catch { v.innerHTML = emptyHTML('users', 'Artist not found', 'It may have been removed.'); }
}
function playArtistTop() {
  if (state.queue.context.length) playTrack(state.queue.context[0], state.queue.context, 0);
}
/* Latest release = the album with the newest year; falls back to the first
   album when the API gives no years at all. */
function pickLatestAlbum(albums) {
  let best = null, bestYear = -1;
  (albums || []).forEach((a) => {
    const y = parseInt(a && a.year, 10);
    const year = Number.isNaN(y) ? 0 : y;
    if (!best || year > bestYear) { best = a; bestYear = year; }
  });
  return best;
}
function renderArtistTopTracks() {
  const host = $('#artistTopTracks');
  if (!host) return;
  const list = artistTopExpanded ? artistTopSongs : artistTopSongs.slice(0, 5);
  host.innerHTML = trackTableHTML(list, { context: true });
}
function toggleArtistTopAll() {
  artistTopExpanded = !artistTopExpanded;
  renderArtistTopTracks();
  const btn = $('.artist-top-all');
  if (btn) btn.textContent = artistTopExpanded ? 'Show less' : 'All';
}
/* Fetches the latest release's real track list (bare list from
   /api/albums/<id>) so the card can show the true song count and the Play
   button can play it. On failure the "Album · year" line stays as-is —
   the count is never guessed. */
async function loadArtistLatestTracks() {
  const id = artistLatestId;
  if (!id || String(id).startsWith('album:')) return;
  try {
    const d = await api('/api/albums/' + encodeURIComponent(id));
    const songs = (Array.isArray(d) ? d : (d.songs || [])).map(normTrack);
    if (!songs.length || artistLatestId !== id) return;
    artistLatestTracks = songs;
    indexTracks(songs);
    const meta = $('#artistLatestMeta');
    if (meta) meta.textContent = meta.textContent + ' · ' + songs.length + (songs.length === 1 ? ' song' : ' songs');
  } catch { /* count stays unknown */ }
}
function playArtistLatest() {
  if (artistLatestTracks && artistLatestTracks.length) { playTrack(artistLatestTracks[0], artistLatestTracks, 0); return; }
  if (artistLatestId) openRelease(artistLatestId);
}
function copyArtistLink(artistId) {
  const url = location.origin + '/#artist/' + artistId;
  const done = () => toast('Artist link copied', 'success');
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(done, () => toast(url, 'info'));
  else toast(url, 'info');
}
async function renderPlaylist(v, id) {
  if (String(id).startsWith('user:')) { renderUserPlaylist(v, id); return; }
  v.innerHTML = `<div class="loading">${ic('music', 22)}<span>Loading playlist…</span></div>`;
  try {
    const d = await api('/api/playlists/' + encodeURIComponent(id));
    // NOTE: /api/playlists/<id> returns a bare LIST of song objects, like
    // the album endpoint. Playlist name/creator come from plMetaCache
    // (populated wherever a playlist is listed) or the current search
    // results; a deep link with no cached name honestly shows 'Playlist'.
    const songs = (Array.isArray(d) ? d : (d.songs || [])).map(normTrack);
    indexTracks(songs);
    state.queue.context = songs;
    plSongs = songs;
    plAdded = {}; // API playlists carry no per-song added date — '—' is honest
    state.plView = { q: '', sort: 'default' };
    const fromSearch = (state.search.results?.playlists || []).find((p) => String(p.id) === String(id));
    const cached = plMetaCache[String(id)];
    const plName = Array.isArray(d) ? (cached?.name || fromSearch?.name || 'Playlist') : (d.name || 'Playlist');
    const plImage = Array.isArray(d) ? (cached?.image || (fromSearch ? imgUrl(fromSearch) : (songs[0] ? imgUrl(songs[0]) : PH))) : imgUrl(d);
    const plCreator = Array.isArray(d) ? (cached?.creator || fromSearch?.description || '') : (d.description || '');
    if (plName !== 'Playlist') plMetaCache[String(id)] = { name: plName, image: plImage, creator: plCreator };
    v.innerHTML = playlistDetailHTML({
      name: plName, image: plImage, kicker: 'Playlist',
      // API description is the curator name ('Saavn Editor'), shown as
      // creator; there is no separate description text or tags in the data.
      creator: plCreator, id,
    });
    renderPlRows();
    tintHero($('.pl-card'), plImage);
  } catch { v.innerHTML = emptyHTML('listMusic', 'Playlist not found', 'It may have been removed.'); }
}
function renderUserPlaylist(v, pid) {
  const p = state.playlists.find((x) => x.id === pid);
  if (!p) { v.innerHTML = emptyHTML('listMusic', 'Playlist not found', ''); return; }
  const songs = p.songs.map(normTrack);
  indexTracks(songs);
  state.queue.context = songs;
  plSongs = songs;
  plAdded = p.added || {};
  state.plView = { q: '', sort: 'default' };
  v.innerHTML = playlistDetailHTML({
    name: p.name, image: p.songs.length ? imgUrl(p.songs[0]) : PH, kicker: 'Your playlist',
    creator: '', id: pid, isUser: true,
  });
  renderPlRows();
  if (p.songs.length) tintHero($('.pl-card'), imgUrl(p.songs[0]));
}
/* Playlist detail: left cover-color card + right search/sort + table.
   Tag pills and description render ONLY when real data exists (the API
   returns neither for playlists, so they are omitted). */
let plSongs = [];
let plAdded = {};
/* Playlist metadata cache: name/image/creator recorded wherever a
   playlist is listed (search, home heroes, cards), so opening it later —
   even after the search results are gone — keeps the real name instead
   of falling back to 'Playlist'. */
const plMetaCache = {};
function cachePlMeta(p) {
  if (!p || p.id == null) return;
  const nt = normTrack(p);
  if (!nt.name) return;
  plMetaCache[String(nt.id)] = { name: nt.name, image: imgUrl(nt), creator: p.description || '' };
}
function playlistDetailHTML(o) {
  return `<div class="detail-cols">
    <div class="detail-left pl-card" id="plCard">
      <button class="search-back" onclick="goBack()" aria-label="Back">${ic('chevL', 18)}</button>
      <img class="detail-cover" src="${esc(o.image)}" alt="" onerror="this.onerror=null;this.src='${PH}'">
      <div class="detail-kicker">${esc(o.kicker)}</div>
      <h1 class="detail-title">${esc(o.name)}</h1>
      ${o.creator ? `<div class="detail-artist-row"><img class="detail-avatar" src="${esc(o.image)}" alt="" width="32" height="32" onerror="this.onerror=null;this.src='${PH}'"><span>${esc(o.creator)}</span></div>` : ''}
      <div class="detail-sub">${esc(totalText(plSongs))}</div>
      ${o.description ? `<div class="detail-desc">${esc(o.description)}</div>` : ''}
      ${o.tags && o.tags.length ? `<div class="detail-tags">${o.tags.map((t) => `<span class="detail-tag">${esc(t)}</span>`).join('')}</div>` : ''}
      <div class="detail-actions">
        <button class="hero-play" onclick="playReleaseSongs()">${ic('play', 15)} Play</button>
        <button class="detail-round-btn" onclick="shuffleReleaseSongs()" aria-label="Shuffle" title="Shuffle">${ic('shuffle', 16)}</button>
        ${o.isUser ? `<button class="detail-round-btn" onclick="deletePlaylist('${esc(o.id)}')" aria-label="Delete" title="Delete">${ic('trash', 16)}</button>` : `<button class="detail-round-btn" onclick="copyAlbumLink('${esc(o.id)}')" aria-label="Copy link" title="Copy link">${ic('more', 16)}</button>`}
      </div>
    </div>
    <div class="detail-right">
      <div class="pl-toolbar">
        <input class="pl-search" id="plSearch" type="text" placeholder="Search in playlist" value="${esc(state.plView.q)}" oninput="setPlQuery(this.value)">
        <div class="pl-sort"><button class="pl-sort-btn${state.plView.sort === 'default' ? ' active' : ''}" data-sort="default" onclick="setPlSort('default')">Default</button><span class="pl-sort-sep">|</span><button class="pl-sort-btn${state.plView.sort === 'title' ? ' active' : ''}" data-sort="title" onclick="setPlSort('title')">Title A–Z</button><span class="pl-sort-sep">|</span><button class="pl-sort-btn${state.plView.sort === 'album' ? ' active' : ''}" data-sort="album" onclick="setPlSort('album')">Album A–Z</button></div>
      </div>
      <div class="pl-head-row"><span class="pl-h-num">#</span><span class="pl-h-title">Title</span><span class="pl-h-album">Album</span><span class="pl-h-date">Date Added</span><span class="pl-h-clock">${ic('clock', 14)}</span></div>
      <div id="plRows"></div>
    </div>
  </div>`;
}
function renderPlRows() {
  const host = $('#plRows');
  if (!host) return;
  let list = [...plSongs];
  const q = (state.plView.q || '').toLowerCase();
  if (q) list = list.filter((t) => (t.name + ' ' + t.artist + ' ' + (t.album || '')).toLowerCase().includes(q));
  if (state.plView.sort === 'title') list.sort((a, b) => a.name.localeCompare(b.name));
  else if (state.plView.sort === 'album') list.sort((a, b) => (a.album || '').localeCompare(b.album || ''));
  host.innerHTML = list.length ? list.map((t, i) => {
    const playing = state.playing && state.playing.id === t.id;
    const added = plAdded[t.id];
    return `<div class="pl-row${playing ? ' playing' : ''}" data-id="${esc(t.id)}" data-num="${i}" onclick="playTrackById('${esc(t.id)}', true)" oncontextmenu="event.preventDefault();ctxTrack(event,'${esc(t.id)}')">
      <span class="pl-num">${playing ? (state.isPlaying ? '<span class="eq-bars"><i></i><i></i><i></i></span>' : ic('play', 12)) : (i + 1)}</span>
      <img class="pl-cover" src="${esc(imgUrl(t))}" alt="" width="48" height="48" loading="lazy" onerror="this.onerror=null;this.src='${PH}'">
      <span class="pl-meta"><span class="pl-title">${esc(t.name)}</span><span class="pl-artist">${esc(t.artist)}</span></span>
      <span class="pl-album">${esc(t.album || '—')}</span>
      <span class="pl-date">${added ? new Date(added).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</span>
      <span class="pl-dur">${fmtDur(t.duration)}</span>
    </div>`;
  }).join('') : emptyHTML('listMusic', 'No matches', 'Try a different search.');
}
function setPlQuery(q) { state.plView.q = q; renderPlRows(); }
function setPlSort(s) {
  state.plView.sort = s;
  $$('.pl-sort-btn').forEach((b) => b.classList.toggle('active', b.dataset.sort === s));
  renderPlRows();
}
function renderRadio(v) {
  const stations = ['Romantic', 'Workout', 'Focus', 'Party', 'Chill', 'Sad'];
  v.innerHTML = `<div class="home-head"><h1 class="home-greet">Radio</h1><div class="shelf-sub">Endless autoplay — pick a mood and it keeps going.</div></div>
  <div class="card-grid">${stations.map((m) => `<div class="track-card card" role="button" tabindex="0" onclick="startRadio('${m}')">
    <div class="card-cover"><div class="pl-cover">${ic('radio', 30)}</div></div>
    <div class="card-title">${m} Radio</div><div class="card-sub">Endless ${m.toLowerCase()} picks</div></div>`).join('')}</div>`;
}
async function startRadio(mood) {
  toast(`Starting ${mood} Radio…`);
  try {
    const d = await api('/api/search/songs?query=' + encodeURIComponent(mood));
    const list = (d.songs || d.results || []).map(normTrack);
    if (!list.length) { toast('No songs for this station', 'warning'); return; }
    indexTracks(list);
    playTrack(list[0], list, 0);
  } catch { toast('Radio failed — try again', 'error'); }
}
function renderReplay(v) {
  v.innerHTML = `<div class="home-head"><h1 class="home-greet">Your Replay</h1><div class="shelf-sub">Built from what you actually played — nothing invented.</div></div>` + replaySummaryHTML();
}

/* ---------------- sidecar ---------------- */
function openSidecar(tab) {
  state.sidecar = tab || 'lyrics';
  state.scTab = state.sidecar;
  renderSidecar();
}
function closeSidecar() { state.sidecar = null; renderSidecar(); }
function upcomingQueue() {
  const q = state.queue;
  return [...q.user, ...q.context.slice(q.index + 1), ...q.auto];
}
function updateQueueUI() {
  if (state.sidecar === 'queue') renderSidecar();
  if (state.npOpen && state.npTab === 'queue') renderNpPanel();
}
/* Lyrics source attribution (LiriQo first, LRCLib fallback) — shown
   above the lines in both the sidecar and the Now Playing lyrics tab. */
function lyricsSrcHTML() {
  const d = state.lyrics;
  if (!d || !d.provider) return '';
  const via = d.source === 'liriqo' ? 'LiriQo' : d.source === 'lrclib' ? 'LRCLib' : '';
  const lvl = d.syncLevel ? ' · ' + esc(d.syncLevel) + '-synced' : '';
  return `<div class="lyrics-src">Lyrics · ${esc(d.provider)}${lvl}${via ? ' · via ' + via : ''}</div>`;
}
function renderSidecar() {
  const sc = $('#sidecar');
  // drives the desktop shrink: .page / .miniplayer / .page-fade give the
  // sidecar room instead of sliding under it (see styles.css body.sc-open)
  document.body.classList.toggle('sc-open', !!state.sidecar);
  if (!state.sidecar) { sc.classList.remove('open'); return; }
  sc.classList.add('open');
  $('#scTabLyrics').classList.toggle('active', state.sidecar === 'lyrics');
  $('#scTabQueue').classList.toggle('active', state.sidecar === 'queue');
  const body = $('#scBody');
  if (state.sidecar === 'lyrics') {
    if (state.lyricsLoading) {
      body.innerHTML = `<div class="loading">${ic('quote', 20)}<span>Loading lyrics…</span></div>`;
    } else if (state.lyrics && state.lyrics.synced && state.lyrics.synced.length) {
      const lines = withDots(state.lyrics.synced);
      body.innerHTML = lyricsSrcHTML() + `<div class="sc-lyrics">${lines.map((l) => `<div class="lyric-line${l.dot ? ' lyr-dot' : ''}" data-t="${l.t}">${esc(l.text)}</div>`).join('')}</div>`;
      lastLyricIdx = -1; syncLyrics();
    } else if (state.lyrics && state.lyrics.plain) {
      body.innerHTML = lyricsSrcHTML() + `<div class="sc-lyrics">${String(state.lyrics.plain).split('\n').filter((x) => x.trim()).map((l) => `<div class="lyric-line">${esc(l)}</div>`).join('')}</div>`;
    } else {
      body.innerHTML = emptyHTML('quote', 'No lyrics', state.playing ? 'No synced lyrics found for this song.' : 'Play a song to see its lyrics.');
    }
  } else {
    const up = upcomingQueue();
    if (!up.length) { body.innerHTML = emptyHTML('queue', 'Nothing up next', 'Add songs from any context menu, or keep playing — autoplay fills the queue.'); return; }
    body.innerHTML = up.slice(0, 30).map((t, i) => {
      const nt = normTrack(t);
      return `<div class="q-row" onclick="playTrackById('${esc(nt.id)}')"><span class="q-num">${i + 1}</span>
        <img src="${esc(imgUrl(nt))}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${PH}'">
        <span class="q-meta"><span class="q-name">${esc(nt.name)}</span><span class="q-artist">${esc(nt.artist)}</span></span>
        <span class="q-dur">${fmtDur(nt.duration)}</span></div>`;
    }).join('');
  }
}

/* ---------------- Now Playing ---------------- */
let vizRaf = null;
let npChromeTimer = null;
let npChromeHover = false;
function openNowPlaying() {
  if (!state.playing) { toast('Play a song first', 'warning'); return; }
  state.npOpen = true;
  const np = $('#nowPlaying');
  np.classList.add('open');
  document.body.classList.add('np-open');
  $('#npChrome').style.opacity = '';
  syncNpMeta();
  renderNpPanel();
  // Video mode persisted across reloads: (re)load the video for the
  // current track when NP opens and nothing is loaded for it yet.
  if (state.avMode === 'video' && mvTrackId !== state.playing.id) loadVideoForTrack(state.playing);
  // Start at the top: the first lyric lines (and the header above them)
  // must be visible on open, not the mid-song active line.
  resetNpLyricsScroll();
  bindNpLyricsScroll();
  extractPalette(imgUrl(state.playing), (p) => setCoverColor(p.dominant));
  armNpChromeHide();
  startViz();
  // animated WebGL field behind the content (now-playing-bg.js); stops on close
  if (typeof npBgStart === 'function') npBgStart();
  // HolyArrs pixel-dither layer (np-dither.js): symbols light up under the
  // cursor over the wave; stops on close
  if (typeof npDitherStart === 'function') npDitherStart();
}
function closeNowPlaying() {
  state.npOpen = false;
  if (state.avMode === 'video') setAvMode('audio'); // video lives in NP; closing returns to audio
  const np = $('#nowPlaying');
  np.classList.remove('open');
  document.body.classList.remove('np-open');
  $('#npChrome').style.opacity = '';
  clearTimeout(npChromeTimer);
  cancelAnimationFrame(vizRaf);
  if (typeof npBgStop === 'function') npBgStop();
  if (typeof npDitherStop === 'function') npDitherStop();
}
function renderNowPlaying() {
  if (!state.npOpen) return;
  syncNpMeta();
  renderNpPanel();
  if (state.playing) extractPalette(imgUrl(state.playing), (p) => setCoverColor(p.dominant));
}
function renderNpPanel() {
  const panel = $('#npPanel');
  if (!panel) return;
  $$('#npTopTabs .np-tab').forEach((b) => b.classList.toggle('active', b.dataset.nptab === state.npTab));
  if (state.npTab === 'lyrics') {
    renderNpLyrics();
  } else if (state.npTab === 'comments') {
    if (typeof renderNpComments === 'function') renderNpComments();
  } else if (state.npTab === 'queue') {
    const up = upcomingQueue();
    panel.innerHTML = up.length
      ? up.slice(0, 30).map((t, i) => {
        const nt = normTrack(t);
        return `<div class="q-row" onclick="playTrackById('${esc(nt.id)}')"><span class="q-num">${i + 1}</span>
          <img src="${esc(imgUrl(nt))}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${PH}'">
          <span class="q-meta"><span class="q-name">${esc(nt.name)}</span><span class="q-artist">${esc(nt.artist)}</span></span>
          <span class="q-dur">${fmtDur(nt.duration)}</span></div>`;
      }).join('')
      : emptyHTML('queue', 'Nothing up next', 'Add songs from any context menu, or keep playing — autoplay fills the queue.');
  } else if (state.npTab === 'similar') {
    if (state.similarLoading) {
      panel.innerHTML = `<div class="loading">${ic('music', 20)}<span>Finding similar songs…</span></div>`;
    } else if (state.similar && state.similar.length) {
      panel.innerHTML = state.similar.slice(0, 12).map((t) => {
        const nt = normTrack(t);
        return `<div class="q-row" onclick="playTrackById('${esc(nt.id)}')"><span class="q-num">${ic('music', 13)}</span>
          <img src="${esc(imgUrl(nt))}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${PH}'">
          <span class="q-meta"><span class="q-name">${esc(nt.name)}</span><span class="q-artist">${esc(nt.artist)}</span></span>
          <span class="q-dur">${fmtDur(nt.duration)}</span></div>`;
      }).join('');
    } else {
      panel.innerHTML = emptyHTML('sparkles', 'No similar songs', 'Play a song and similar picks will appear here.');
    }
  }
}
function renderNpLyrics() {
  const panel = $('#npPanel');
  if (state.lyricsLoading) {
    panel.innerHTML = `<div class="loading">${ic('quote', 20)}<span>Loading lyrics…</span></div>`;
    return;
  }
  if (state.lyrics && state.lyrics.synced && state.lyrics.synced.length) {
    const lines = withDots(state.lyrics.synced);
    panel.innerHTML = lyricsSrcHTML() + `<div class="np-lyrics">${lines.map((l) => `<div class="lyric-line${l.dot ? ' lyr-dot' : ''}" data-t="${l.t}">${esc(l.text)}</div>`).join('')}</div>`;
    // Fresh render (open / track change / lyrics just loaded): stamp it so
    // the syncLyrics() below doesn't jump to the mid-song active line, and
    // make sure the container starts at the very top.
    npLyricsRenderedAt = Date.now();
    resetNpLyricsScroll();
    lastLyricIdx = -1;
    syncLyrics();
  } else if (state.lyrics && state.lyrics.plain) {
    panel.innerHTML = lyricsSrcHTML() + `<div class="np-lyrics">${String(state.lyrics.plain).split('\n').filter((x) => x.trim()).map((l) => `<div class="lyric-line">${esc(l)}</div>`).join('')}</div>`;
  } else {
    panel.innerHTML = emptyHTML('quote', 'No lyrics', state.playing ? 'No synced lyrics found for this song.' : 'Play a song to see its lyrics.');
  }
}
function armNpChromeHide() {
  clearTimeout(npChromeTimer);
  npChromeTimer = setTimeout(() => {
    // Fade only (inline opacity): the stylesheet's .np-chrome.hidden also
    // sets pointer-events:none, which makes the hidden bar unclickable —
    // a hit-test deadlock for anything that clicks #npClose without first
    // moving the mouse over the player. Opacity keeps it the hit target.
    if (!npChromeHover && state.npOpen) $('#npChrome').style.opacity = '0';
  }, 3000);
}

/* ---------------- visualizers ---------------- */
const VIZ_MODES = [
  ['classic', 'Classic'],
  ['bars', 'Bars'],
  ['particles', 'Particles'],
  ['starfield', 'Starfield'],
  ['scope', 'Scope'],
];
function renderVizPicker() {
  const w = $('#vizPicker');
  if (!w) return;
  w.innerHTML = VIZ_MODES.map(([k, label]) => `<button class="viz-btn${state.viz === k ? ' active' : ''}" data-viz="${k}" title="${label} visualizer">${label}</button>`).join('');
  $$('.viz-btn', w).forEach((b) => b.addEventListener('click', () => {
    state.viz = b.dataset.viz;
    store.set('viz', state.viz);
    renderVizPicker();
    if (state.viz !== 'classic') ensureAudioGraph();
  }));
}
function startViz() {
  cancelAnimationFrame(vizRaf);
  const loop = () => {
    if (!state.npOpen) return;
    drawViz();
    vizRaf = requestAnimationFrame(loop);
  };
  loop();
}
function drawViz() {
  const cv = $('#npViz');
  if (!cv) return;
  if (state.viz === 'classic') { cv.style.display = 'none'; return; }
  cv.style.display = '';
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  if (cv.width !== w * dpr || cv.height !== h * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.save();
  ctx.scale(dpr, dpr);
  const data = analyserData();
  const accent = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#D6B0FA';
  if (state.viz === 'bars') {
    const n = 48, bw = w / n;
    for (let i = 0; i < n; i++) {
      const v = data ? data[Math.floor(i * data.length / n / 1.6)] / 255 : 0.08 + 0.05 * Math.sin(Date.now() / 500 + i);
      const bh = Math.max(3, v * h * 0.5);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.25 + v * 0.75;
      ctx.beginPath();
      ctx.roundRect(i * bw + 2, h - bh - 8, bw - 4, bh, 3);
      ctx.fill();
    }
  } else if (state.viz === 'scope') {
    ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.globalAlpha = 0.9;
    ctx.beginPath();
    if (analyser) {
      const td = new Uint8Array(analyser.fftSize);
      analyser.getByteTimeDomainData(td);
      for (let i = 0; i < td.length; i++) {
        const x = (i / td.length) * w;
        const y = h / 2 + ((td[i] - 128) / 128) * (h * 0.42);
        i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
    } else {
      for (let x = 0; x <= w; x += 4) {
        const y = h / 2 + Math.sin(x / 40 + Date.now() / 400) * h * 0.12;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
    }
    ctx.stroke();
  } else if (state.viz === 'particles') {
    const bass = data ? data.slice(0, 8).reduce((a, b) => a + b, 0) / 8 / 255 : 0.2;
    const n = 70;
    for (let i = 0; i < n; i++) {
      const t = Date.now() / 1000 + i * 1.7;
      const x = ((Math.sin(t * 0.7 + i) * 0.5 + 0.5) * w);
      const y = ((Math.cos(t * 0.5 + i * 2.3) * 0.5 + 0.5) * h);
      const r = 1.5 + bass * 5 * (0.5 + 0.5 * Math.sin(t * 3 + i));
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.15 + 0.5 * (0.5 + 0.5 * Math.sin(t + i));
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (state.viz === 'starfield') {
    const energy = data ? data.slice(0, 16).reduce((a, b) => a + b, 0) / 16 / 255 : 0.2;
    const n = 120;
    for (let i = 0; i < n; i++) {
      const t = Date.now() / 1000;
      const speed = 0.02 + energy * 0.25;
      const x = ((i * 137.5 + t * speed * 100 * (1 + (i % 5))) % w);
      const y = ((i * 89.3) % h);
      const r = 0.6 + (i % 3) * 0.7;
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.2 + 0.6 * ((i % 7) / 7);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

/* ---------------- context menu ---------------- */
function ctxTrack(e, id) {
  e.preventDefault();
  e.stopPropagation();
  const t = trackById(id);
  const root = $('#ctxRoot');
  const fav = state.favorites.has(id);
  root.innerHTML = `<div class="ctx-menu" style="left:${e.clientX}px;top:${e.clientY}px">
    <button onclick="playTrackById('${esc(id)}');closeCtx()">${ic('play', 14)} Play</button>
    <button onclick="queueNext('${esc(id)}');closeCtx()">${ic('plus', 14)} Play next</button>
    <button onclick="queueEnd('${esc(id)}');closeCtx()">${ic('queue', 14)} Add to Up Next</button>
    <button onclick="toggleFav('${esc(id)}');closeCtx()">${ic('heart', 14)} ${fav ? 'Remove from Favorites' : 'Add to Favorites'}</button>
    <button onclick="ctxAddToPlaylist(event,'${esc(id)}')">${ic('listMusic', 14)} Add to playlist</button>
    ${t && t.artist ? `<button onclick="openArtistByName('${esc(t.artist.replace(/'/g, "\\'"))}');closeCtx()">${ic('users', 14)} Go to artist</button>` : ''}
    ${t && t.albumId ? `<button onclick="openRelease('${esc(t.albumId)}');closeCtx()">${ic('disc', 14)} Go to album</button>` : ''}
    <button onclick="downloadTrack('${esc(id)}');closeCtx()">${ic('download', 14)} Download</button>
    ${String(id).startsWith('sp:') ? `<button onclick="fetchFullAudio('${esc(id)}');closeCtx()">${ic('music', 14)} Full audio (YouTube)</button>` : ''}
    <button onclick="copyTrackLink('${esc(id)}');closeCtx()">${ic('copy', 14)} Copy link</button>
  </div>`;
  const menu = root.firstElementChild;
  const r = menu.getBoundingClientRect();
  if (r.right > innerWidth) menu.style.left = Math.max(8, innerWidth - r.width - 8) + 'px';
  if (r.bottom > innerHeight) menu.style.top = Math.max(8, innerHeight - r.height - 8) + 'px';
  setTimeout(() => document.addEventListener('click', closeCtx, { once: true }), 0);
}
function closeCtx() { $('#ctxRoot').innerHTML = ''; }
function ctxAddToPlaylist(e, id) {
  e.stopPropagation();
  const root = $('#ctxRoot');
  const items = state.playlists.map((p) => `<button onclick="addToPlaylist('${esc(id)}','${esc(p.id)}');closeCtx()">${ic('listMusic', 14)} ${esc(p.name)}</button>`).join('');
  root.innerHTML = `<div class="ctx-menu" style="left:${e.clientX}px;top:${e.clientY}px">
    ${items || '<div class="ctx-empty">No playlists yet</div>'}
    <button onclick="closeCtx();createPlaylist('${esc(id)}')">${ic('plus', 14)} New playlist</button>
  </div>`;
}
function queueNext(id) {
  const t = trackById(id);
  if (!t) return;
  state.queue.user.unshift(t);
  toast('Will play next', 'success');
  updateQueueUI();
}
function queueEnd(id) {
  const t = trackById(id);
  if (!t) return;
  state.queue.user.push(t);
  toast('Added to Up Next', 'success');
  updateQueueUI();
}
function addToPlaylist(trackId, playlistId) {
  const p = state.playlists.find((x) => x.id === playlistId);
  const t = trackById(trackId);
  if (!p || !t) return;
  if (p.songs.some((s) => s.id === t.id)) { toast('Already in ' + p.name, 'warning'); return; }
  p.songs.push(t);
  // Date Added for the playlist detail table (goes forward only; older
  // entries show '—' — nothing invented).
  p.added = p.added || {};
  p.added[t.id] = Date.now();
  savePlaylists();
  toast('Added to ' + p.name, 'success');
}
function copyTrackLink(id) {
  const url = location.origin + '/?track=' + encodeURIComponent(id);
  if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('Link copied', 'success')).catch(() => toast(url));
  else toast(url);
}

/* ---------------- download ---------------- */
function downloadTrack(id) {
  // Spotify tracks have no downloadable stream (DRM) — server 404s too;
  // stop here so the browser never saves the error JSON as an .mp3.
  if (String(id).startsWith('sp:')) { toast('Download is not available for Spotify tracks', 'warning'); return; }
  const t = trackById(id) || state.playing;
  if (!t) return;
  if (t.local) {
    const a = document.createElement('a');
    a.href = t.localUrl;
    a.download = (t.name || 'song') + '.mp3';
    document.body.appendChild(a); a.click(); a.remove();
    return;
  }
  const fname = `${t.artist} - ${t.name}.mp3`.replace(/[\\/:*?"<>|]/g, '');
  const a = document.createElement('a');
  a.href = '/api/download/' + encodeURIComponent(t.id) + '?quality=' + encodeURIComponent(state.settings.quality);
  a.download = fname;
  document.body.appendChild(a); a.click(); a.remove();
  toast('Download started', 'success');
}
function downloadCurrent() {
  if (!state.playing) { toast('Nothing playing', 'warning'); return; }
  downloadTrack(state.playing.id);
}

/* ---------------- modals: EQ / settings / playlists ---------------- */
function openModal(html) {
  $('#modalRoot').innerHTML = `<div class="modal-backdrop" onclick="if(event.target===this)closeModal()"><div class="modal">${html}</div></div>`;
}
function closeModal() { $('#modalRoot').innerHTML = ''; }
/* The stylesheet treats #eqPanel as a standalone floating panel
   (position:fixed, display:none until .open) — so render it that way,
   not inside a modal. */
function openEq() {
  ensureAudioGraph();
  if ($('#eqPanel')) { closeEq(); return; }
  renderEqPanel();
}
function closeEq() { $('#eqPanel')?.remove(); }
function renderEqPanel() {
  closeEq();
  const presets = Object.keys(EQ_PRESETS);
  const el = document.createElement('div');
  el.id = 'eqPanel';
  el.className = 'open';
  el.innerHTML = `<div class="modal-head"><h2>Equalizer</h2><button class="icon-btn" id="eqClose" aria-label="Close">${ic('x', 16)}</button></div>
  <div class="eq-top">
    <button class="btn-ghost" id="eqToggleBtn">${state.eq.on ? 'Turn off' : 'Turn on'}</button>
    <div class="eq-presets">${presets.map((p) => `<button class="chip${state.eq.preset === p ? ' active' : ''}" onclick="setEqPreset('${p}')">${p}</button>`).join('')}</div>
  </div>
  <div class="eq-grid">${EQ_FREQS.map((f, i) => `<div class="eq-band">
    <span class="eq-v v" data-v="${i}">${state.eq.gains[i] > 0 ? '+' : ''}${state.eq.gains[i]}dB</span>
    <input type="range" min="-12" max="12" step="1" value="${state.eq.gains[i]}" data-band="${i}" orient="vertical" aria-label="${f} Hz">
    <span class="eq-f f">${f >= 1000 ? (f / 1000) + 'k' : f}</span>
  </div>`).join('')}</div>
  <div class="modal-note">10-band EQ, applied live through Web Audio. Presets are stored on this device.</div>`;
  document.body.appendChild(el);
  $('#eqClose').addEventListener('click', closeEq);
  $('#eqToggleBtn').addEventListener('click', () => {
    state.eq.on = !state.eq.on;
    store.set('eq', state.eq);
    applyEq();
    renderEqPanel();
  });
  $$('#eqPanel input[type=range]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const i = parseInt(inp.dataset.band, 10);
      state.eq.gains[i] = parseInt(inp.value, 10);
      state.eq.preset = 'Custom';
      store.set('eq', state.eq);
      applyEq();
      const v = $(`.eq-v[data-v="${i}"]`);
      if (v) v.textContent = (state.eq.gains[i] > 0 ? '+' : '') + state.eq.gains[i] + 'dB';
    });
  });
}
function setEqPreset(name) {
  state.eq.preset = name;
  state.eq.gains = EQ_PRESETS[name].slice();
  state.eq.on = true;
  store.set('eq', state.eq);
  applyEq();
  renderEqPanel();
}
function openSettings() {
  const dots = ACCENTS.map((a) => `<button class="accent-dot${state.settings.accent === a.key ? ' active' : ''}" data-accent="${a.key}" title="${a.name}" style="--dot:${a.key === 'lilac' ? '#D6B0FA' : a.key === 'sky' ? '#8EC5FF' : a.key === 'mint' ? '#8FE3C0' : a.key === 'sun' ? '#F6C453' : a.key === 'rose' ? '#FF9EB5' : '#FF9A5C'}" onclick="setAccent('${a.key}')"></button>`).join('');
  openModal(`<div class="modal-head"><h2>Settings</h2><button class="icon-btn" onclick="closeModal()" aria-label="Close">${ic('x', 16)}</button></div>
  <div class="set-row"><span>Theme</span><div class="seg-tabs">
    <button class="${state.settings.theme === 'dark' ? 'active' : ''}" onclick="setTheme('dark')">Dark</button>
    <button class="${state.settings.theme === 'light' ? 'active' : ''}" onclick="setTheme('light')">Light</button>
  </div></div>
  <div class="set-row"><span>Accent</span><div class="accent-dots">${dots}</div></div>
  <div class="set-row"><span>Audio quality</span><div class="seg-tabs">
    ${['96kbps', '160kbps', '320kbps'].map((q) => `<button class="${state.settings.quality === q ? 'active' : ''}" onclick="setQuality('${q}')">${q}</button>`).join('')}
  </div></div>
  <div class="set-row"><span>Autoplay similar songs</span><button class="btn-ghost" onclick="toggleAutoplay()">${state.settings.autoplay ? 'On' : 'Off'}</button></div>
  <div class="modal-note">MusicAPI ${esc(APP_VERSION)} — YPM-style UI, JioSaavn backend. Playlists, favorites and history are stored only in this browser.</div>`);
}
function setTheme(theme) {
  state.settings.theme = theme;
  saveSettings();
  applyTheme();
  if ($('#modalRoot').innerHTML) openSettings();
}
function setAccent(key) {
  state.settings.accent = key;
  saveSettings();
  document.body.dataset.accent = key;
  $$('.accent-dot').forEach((d) => d.classList.toggle('active', d.dataset.accent === key));
}
function setQuality(q) {
  state.settings.quality = q;
  saveSettings();
  if ($('#modalRoot').innerHTML) openSettings();
  toast('Quality set to ' + q);
}
function toggleAutoplay() {
  state.settings.autoplay = !state.settings.autoplay;
  saveSettings();
  if ($('#modalRoot').innerHTML) openSettings();
}
function applyTheme() {
  document.body.dataset.theme = state.settings.theme;
  const rt = $('#railTheme');
  if (rt) rt.innerHTML = state.settings.theme === 'dark' ? ic('sun', 20) : ic('moon', 20);
  const mt = $('#mThemeBtn');
  if (mt) mt.innerHTML = state.settings.theme === 'dark' ? ic('sun', 18) : ic('moon', 18);
  // keep toasts + gooey search bar on the app's current theme (gooey accent
  // follows var(--accent) in CSS, so no accent sync is needed here)
  if (window.sileo) window.sileo.init({ theme: state.settings.theme });
  if (gooeySearch) gooeySearch.setTheme(state.settings.theme);
}
function createPlaylist(prefillTrackId) {
  openModal(`<div class="modal-head"><h2>New playlist</h2><button class="icon-btn" onclick="closeModal()" aria-label="Close">${ic('x', 16)}</button></div>
  <div class="form-row"><input id="newPlName" type="text" placeholder="Playlist name" maxlength="60" autocomplete="off"></div>
  <div class="modal-actions"><button class="btn-ghost" onclick="closeModal()">Cancel</button>
  <button class="btn-primary" id="createPlBtn">Create</button></div>`);
  const inp = $('#newPlName');
  inp.focus();
  const submit = () => {
    const name = inp.value.trim();
    if (!name) { inp.focus(); return; }
    const p = { id: 'user:' + Date.now(), name, songs: [] };
    if (prefillTrackId) {
      const t = trackById(prefillTrackId);
      if (t) p.songs.push(t);
    }
    state.playlists.push(p);
    savePlaylists();
    closeModal();
    toast('Playlist created', 'success');
    state.libraryTab = 'Playlists';
    navigate({ type: 'library', nav: 'library' });
  };
  $('#createPlBtn').addEventListener('click', submit);
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
}
function deletePlaylist(id) {
  const p = state.playlists.find((x) => x.id === id);
  if (!p) return;
  openModal(`<div class="modal-head"><h2>Delete playlist?</h2><button class="icon-btn" onclick="closeModal()" aria-label="Close">${ic('x', 16)}</button></div>
  <div class="modal-note">“${esc(p.name)}” will be deleted from this browser.</div>
  <div class="modal-actions"><button class="btn-ghost" onclick="closeModal()">Cancel</button>
  <button class="btn-primary" onclick="confirmDeletePlaylist('${esc(id)}')">Delete</button></div>`);
}
function confirmDeletePlaylist(id) {
  state.playlists = state.playlists.filter((x) => x.id !== id);
  savePlaylists();
  closeModal();
  toast('Playlist deleted', 'info');
  state.libraryTab = 'Playlists';
  navigate({ type: 'library', nav: 'library' });
}
function openUserPlaylist(pid) {
  navigate({ type: 'playlist', id: String(pid).startsWith('user:') ? pid : 'user:' + pid, nav: 'library' });
}

/* ---------------- local files ---------------- */
function pickLocalFiles() { $('#localFileInput').click(); }
function handleLocalFiles(files) {
  const list = [...files].filter((f) => f.type.startsWith('audio/') || /\.(mp3|m4a|flac|ogg|wav|aac)$/i.test(f.name));
  if (!list.length) { toast('No audio files selected', 'warning'); return; }
  list.forEach((f) => {
    const url = URL.createObjectURL(f);
    const t = {
      id: 'local-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      name: f.name.replace(/\.[^.]+$/, ''),
      artist: 'Local file',
      album: '',
      image: PH,
      duration: 0,
      local: true,
      localUrl: url,
    };
    const probe = new Audio();
    probe.preload = 'metadata';
    probe.onloadedmetadata = () => { t.duration = probe.duration; };
    probe.src = url;
    state.localSongs.push(t);
    indexTracks([t]);
  });
  toast(list.length + ' file' + (list.length === 1 ? '' : 's') + ' added', 'success');
  if (state.route.type === 'library' && state.libraryTab === 'Local Media') renderView();
}

/* ---------------- volume / scrub ---------------- */
function setVolume(v) {
  v = Math.max(0, Math.min(100, Math.round(v)));
  audio.volume = v / 100;
  audio.muted = false;
  state.settings.volume = v;
  saveSettings();
  const fill = $('#mpVolFill');
  if (fill) fill.style.height = v + '%';
  const vn = document.querySelector('#mpVolPop .mp-vol-num');
  if (vn) vn.textContent = v + '%';
  const npVol = $('#npVol');
  if (npVol) npVol.value = String(v);
  updateMuteIcons();
}
function updateMuteIcons() {
  const muted = audio.muted || audio.volume === 0;
  const m = $('#mpMute');
  if (m) m.innerHTML = ic(muted ? 'volumeX' : 'volume', 16);
  const nm = $('#npMute');
  if (nm) nm.innerHTML = ic(muted ? 'volumeX' : 'volume', 18);
}
function bindScrub(trackEl) {
  if (!trackEl) return;
  const seek = (e) => {
    const r = trackEl.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const dur = audio.duration || parseFloat(state.playing?.duration) || 0;
    if (dur) audio.currentTime = frac * dur;
  };
  trackEl.addEventListener('pointerdown', (e) => {
    if (!state.playing) return;
    trackEl.setPointerCapture(e.pointerId);
    seek(e);
    const mv = (ev) => seek(ev);
    const up = () => { trackEl.removeEventListener('pointermove', mv); trackEl.removeEventListener('pointerup', up); };
    trackEl.addEventListener('pointermove', mv);
    trackEl.addEventListener('pointerup', up);
  });
}

/* ---------------- keyboard shortcuts ---------------- */
function isTyping() {
  const el = document.activeElement;
  return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const mpVolEsc = $('#mpVolume');
    if (mpVolEsc && mpVolEsc.classList.contains('open')) { mpVolEsc.classList.remove('open'); return; }
    if ($('#eqPanel')) { closeEq(); return; }
    if ($('#modalRoot').innerHTML) { closeModal(); return; }
    if ($('#ctxRoot').innerHTML) { closeCtx(); return; }
    if (state.npOpen) { closeNowPlaying(); return; }
    if (state.sidecar) { closeSidecar(); return; }
    if (isTyping()) { document.activeElement.blur(); return; }
    return;
  }
  if (isTyping()) return;
  if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
    e.preventDefault();
    navigate({ type: 'search', nav: 'search' });
    setTimeout(focusGooeyInput, 50);
    return;
  }
  if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); goBack(); return; }
  if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); goForward(); return; }
  if (e.key === ' ') { e.preventDefault(); togglePlay(); return; }
  if (e.key === 'ArrowRight') { if (state.playing) audio.currentTime = Math.min((audio.duration || 0), audio.currentTime + 10); return; }
  if (e.key === 'ArrowLeft') { if (state.playing) audio.currentTime = Math.max(0, audio.currentTime - 10); return; }
  if (e.key === 'ArrowUp') { e.preventDefault(); setVolume((audio.muted ? 0 : audio.volume * 100) + 5); return; }
  if (e.key === 'ArrowDown') { e.preventDefault(); setVolume((audio.muted ? 0 : audio.volume * 100) - 5); return; }
  if (e.key === 'm' || e.key === 'M') { audio.muted = !audio.muted; updateMuteIcons(); return; }
  if (e.key === 'l' || e.key === 'L') { state.sidecar === 'lyrics' ? closeSidecar() : openSidecar('lyrics'); return; }
  if (e.key === 'n' || e.key === 'N') { state.npOpen ? closeNowPlaying() : openNowPlaying(); return; }
});

/* ---------------- init / wiring ---------------- */
// Rail expand/collapse toggle (floating rail, 2026-12-04). The button is
// created here (no template change); its label lives in data-label and is
// rendered by CSS .rail-btn::after, so icon rewrites never wipe it.
function syncRailExpandBtn() {
  const ex = $('#railExpand');
  if (!ex) return;
  const expanded = document.body.classList.contains('rail-expanded');
  ex.innerHTML = ic(expanded ? 'chevL' : 'chevR', 20);
  ex.dataset.label = expanded ? 'Collapse' : 'Expand';
  ex.title = expanded ? 'Collapse menu' : 'Expand menu';
  ex.setAttribute('aria-label', expanded ? 'Collapse menu' : 'Expand menu');
}
function wireChrome() {
  // rail icons
  const navIcons = { home: 'home', explore: 'compass', library: 'listMusic', search: 'search' };
  const navLabels = { home: 'Home', explore: 'Explore', library: 'Library', search: 'Search' };
  $$('.rail-btn[data-nav]').forEach((b) => { b.innerHTML = ic(navIcons[b.dataset.nav] || 'music', 20); b.dataset.label = navLabels[b.dataset.nav] || b.dataset.nav; });
  // mobile AnimatedBottomBar icons (same set as the rail)
  $$('.abb-btn[data-nav]').forEach((b) => { b.innerHTML = ic(navIcons[b.dataset.nav] || 'music', 22); });
  $('#railEq').innerHTML = ic('sliders', 20);
  $('#railEq').dataset.label = 'Equalizer';
  $('#railTheme').dataset.label = 'Theme';
  $('#railSettings').innerHTML = ic('settings', 20);
  $('#railSettings').dataset.label = 'Settings';
  if (!$('#railExpand')) {
    const ex = document.createElement('button');
    ex.id = 'railExpand';
    ex.className = 'rail-btn';
    const bottom = document.querySelector('.rail-bottom');
    if (bottom) bottom.prepend(ex);
  }
  syncRailExpandBtn();
  $('#mSettingsBtn').innerHTML = ic('settings', 20);
  $('#railAvatar').innerHTML = ic('music', 18);
  applyTheme();
  // mini player icons
  $('#mpHeart').innerHTML = ic('heart', 16);
  $('#mpDownload').innerHTML = ic('download', 16);
  $('#mpShuffle').innerHTML = ic('shuffle', 16);
  $('#mpRepeat').innerHTML = ic('repeat', 16);
  $('#mpPrev').innerHTML = ic('prev', 16);
  // Audio / Video toggle (Now Playing) + video player wiring.
  $$('#avToggle .av-btn').forEach((b) => b.addEventListener('click', () => setAvMode(b.dataset.av)));
  $$('#avToggle .av-btn').forEach((b) => b.classList.toggle('active', b.dataset.av === state.avMode));
  if (state.avMode === 'video') $('#nowPlaying').classList.add('av-video');
  $('#mvWrap').hidden = state.avMode !== 'video';
  bindVideoPlayer();
  $('#mpPlay').innerHTML = ic('play', 15);
  $('#mpNext').innerHTML = ic('next', 16);
  $('#mpMute').innerHTML = ic('volume', 16);
  $('#mpQueue').innerHTML = ic('queue', 16);
  // NP icons
  $('#npClose').innerHTML = ic('chevD', 20);
  $('#npQueueTop').innerHTML = ic('queue', 18);
  $('#npExpand').innerHTML = ic('maximize', 18);
  $('#npHeart').innerHTML = ic('heart', 18);
  $('#npShuffle').innerHTML = ic('shuffle', 20);
  $('#npRepeat').innerHTML = ic('repeat', 20);
  $('#npPrev').innerHTML = ic('prev', 22);
  $('#npPlay').innerHTML = ic('play', 24);
  $('#npNext').innerHTML = ic('next', 22);
  $('#npEqBtn').innerHTML = ic('sliders', 18);
  $('#npMute').innerHTML = ic('volume', 18);
  $('#npDownload').innerHTML = ic('download', 18);
  $('#scClose').innerHTML = ic('x', 16);
  $('#mpArtPh').innerHTML = ic('music', 22);
  renderVizPicker();
  setVolume(state.settings.volume);
}
function wireEvents() {
  $$('.rail-btn[data-nav]').forEach((b) => b.addEventListener('click', () => {
    const nav = b.dataset.nav;
    // top-level nav lands on the library home, not whatever sub-tab was open
    if (nav === 'library') state.libraryTab = 'Recently Added';
    navigate({ type: nav, nav });
  }));
  // mobile AnimatedBottomBar nav + iOS header theme toggle
  $$('.abb-btn[data-nav]').forEach((b) => b.addEventListener('click', () => {
    const nav = b.dataset.nav;
    if (nav === 'library') state.libraryTab = 'Recently Added';
    navigate({ type: nav, nav });
  }));
  $('#mThemeBtn').addEventListener('click', () => setTheme(state.settings.theme === 'dark' ? 'light' : 'dark'));
  $('#mSettingsBtn').addEventListener('click', openSettings);
  let abbResizeT = null;
  window.addEventListener('resize', () => { clearTimeout(abbResizeT); abbResizeT = setTimeout(positionAbbHill, 120); });
  $('#railLogo').addEventListener('click', () => navigate({ type: 'home', nav: 'home' }));
  $('#railExpand').addEventListener('click', () => {
    document.body.classList.toggle('rail-expanded');
    syncRailExpandBtn();
  });
  $('#railEq').addEventListener('click', openEq);
  $('#railTheme').addEventListener('click', () => setTheme(state.settings.theme === 'dark' ? 'light' : 'dark'));
  $('#railSettings').addEventListener('click', openSettings);
  $('#railAvatar').addEventListener('click', () => { state.libraryTab = 'Recently Added'; navigate({ type: 'library', nav: 'library' }); });
  // mini player
  $('#mpPlay').addEventListener('click', togglePlay);
  $('#mpPrev').addEventListener('click', prevTrack);
  $('#mpNext').addEventListener('click', () => nextTrack(false));
  $('#mpShuffle').addEventListener('click', () => {
    state.shuffle = !state.shuffle;
    if (state.shuffle && state.queue.context.length) {
      const cur = state.queue.current;
      const rest = state.queue.context.filter((t) => t.id !== cur?.id);
      for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[rest[i], rest[j]] = [rest[j], rest[i]]; }
      state.queue.context = cur ? [cur, ...rest] : rest;
      state.queue.index = 0;
    }
    updatePlayerUI();
    toast(state.shuffle ? 'Shuffle on' : 'Shuffle off');
  });
  $('#mpRepeat').addEventListener('click', () => {
    state.repeat = state.repeat === 'off' ? 'all' : state.repeat === 'all' ? 'one' : 'off';
    updatePlayerUI();
    toast('Repeat ' + state.repeat);
  });
  $('#mpHeart').addEventListener('click', (e) => { e.stopPropagation(); if (state.playing) toggleFav(state.playing.id); });
  $('#mpDownload').addEventListener('click', (e) => { e.stopPropagation(); downloadCurrent(); });
  $('#mpNow').addEventListener('click', openNowPlaying);
  $('#mpQueue').addEventListener('click', () => { state.sidecar === 'queue' ? closeSidecar() : openSidecar('queue'); });
  // Volume: click toggles the slider popover (hover alone never worked on
  // touch, and the old click only muted with no slider). Mute lives on the
  // slider itself (drag to 0 = muted icon), the "m" key, and NP mute.
  const mpVol = $('#mpVolume');
  const mpVolPop = $('#mpVolPop');
  if (mpVolPop && !mpVolPop.querySelector('.mp-vol-num')) {
    const vn = document.createElement('div');
    vn.className = 'mp-vol-num';
    vn.textContent = Math.round((audio.muted ? 0 : audio.volume) * 100) + '%';
    mpVolPop.appendChild(vn);
  }
  $('#mpMute').addEventListener('click', (e) => {
    e.stopPropagation();
    if (!mpVol) return;
    mpVol.classList.toggle('open');
    $('#mpMute').setAttribute('aria-expanded', mpVol.classList.contains('open') ? 'true' : 'false');
  });
  document.addEventListener('click', (e) => {
    if (mpVol && mpVol.classList.contains('open') && !mpVol.contains(e.target)) {
      mpVol.classList.remove('open');
      $('#mpMute').setAttribute('aria-expanded', 'false');
    }
  });
  const volTrack = $('#mpVolTrack');
  const volSeek = (e) => {
    const r = volTrack.getBoundingClientRect();
    const frac = Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height));
    setVolume(frac * 100);
  };
  volTrack.addEventListener('pointerdown', (e) => {
    volTrack.setPointerCapture(e.pointerId);
    volSeek(e);
    const mv = (ev) => volSeek(ev);
    const up = () => { volTrack.removeEventListener('pointermove', mv); volTrack.removeEventListener('pointerup', up); };
    volTrack.addEventListener('pointermove', mv);
    volTrack.addEventListener('pointerup', up);
  });
  bindScrub($('#mpTrack'));
  bindScrub($('#npTrack'));
  // Now Playing
  $('#npClose').addEventListener('click', closeNowPlaying);
  $('#npPlay').addEventListener('click', togglePlay);
  $('#npPrev').addEventListener('click', prevTrack);
  $('#npNext').addEventListener('click', () => nextTrack(false));
  $('#npShuffle').addEventListener('click', () => { state.shuffle = !state.shuffle; updatePlayerUI(); });
  $('#npRepeat').addEventListener('click', () => {
    state.repeat = state.repeat === 'off' ? 'all' : state.repeat === 'all' ? 'one' : 'off';
    updatePlayerUI();
  });
  $('#npHeart').addEventListener('click', () => { if (state.playing) toggleFav(state.playing.id); });
  $('#npDownload').addEventListener('click', downloadCurrent);
  $('#npEqBtn').addEventListener('click', openEq);
  $('#npMute').addEventListener('click', () => { audio.muted = !audio.muted; updateMuteIcons(); });
  $('#npVol').addEventListener('input', (e) => setVolume(parseInt(e.target.value, 10)));
  $('#npExpand').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else $('#nowPlaying').requestFullscreen?.();
  });
  $('#npQueueTop').addEventListener('click', () => { state.npTab = 'queue'; renderNpPanel(); });
  $$('#npTopTabs .np-tab').forEach((b) => b.addEventListener('click', () => {
    state.npTab = b.dataset.nptab;
    if (state.npTab === 'similar' && state.playing) loadSimilar(state.playing);
    renderNpPanel();
  }));
  $('#nowPlaying').addEventListener('mousemove', () => {
    $('#npChrome').style.opacity = '';
    armNpChromeHide();
  });
  $('#npChrome').addEventListener('mouseenter', () => { npChromeHover = true; });
  $('#npChrome').addEventListener('mouseleave', () => { npChromeHover = false; });
  // sidecar
  $('#scTabLyrics').addEventListener('click', () => openSidecar('lyrics'));
  $('#scTabQueue').addEventListener('click', () => openSidecar('queue'));
  $('#scClose').addEventListener('click', closeSidecar);
  // MSM splash
  $('#msmCancel').addEventListener('click', msmCancelSearch);
  $('#msmChip').addEventListener('click', () => {
    navigate({ type: 'search', nav: 'search' });
  });
  // local files
  $('#localFileInput').addEventListener('change', (e) => { handleLocalFiles(e.target.files); e.target.value = ''; });
  // volume icon sync
  audio.addEventListener('volumechange', updateMuteIcons);
  window.addEventListener('resize', () => { if (state.npOpen) drawViz(); });
}
function init() {
  document.body.dataset.theme = state.settings.theme;
  document.body.dataset.accent = state.settings.accent || 'lilac';
  // Sileo toasts: bottom-center above the floating segmented player bar,
  // theme follows the app. Gooey bar theme is set per-mount.
  if (window.sileo) window.sileo.init({ position: 'bottom-center', theme: state.settings.theme });
  wireChrome();
  wireEvents();
  updatePlayerUI();
  loadHome();
  // Rehydrate the track index from stored favorite metadata, so
  // favorited-but-never-played tracks survive a cold reload (they are in
  // neither persisted history nor discover). Must run before first render.
  indexTracks(state.favTracks);
  fetchAppVersion();
  // deep link: ?track=<id>
  const params = new URLSearchParams(location.search);
  const trackId = params.get('track');
  // hash route: #type/id
  const hash = location.hash.replace(/^#/, '');
  let startRoute = { type: 'home', nav: 'home' };
  if (hash) {
    const parts = hash.split('/');
    if (['home', 'explore', 'library', 'search', 'radio', 'replay'].includes(parts[0])) startRoute = { type: parts[0], nav: parts[0] };
    else if (['release', 'artist', 'playlist'].includes(parts[0]) && parts[1]) startRoute = { type: parts[0], id: parts[1], nav: parts[0] === 'playlist' ? 'library' : 'search' };
  }
  navigate(startRoute, false);
  state.history = [startRoute];
  state.hIndex = 0;
  if (trackId) {
    api('/api/songs/' + encodeURIComponent(trackId)).then((t) => playTrack(t)).catch(() => { });
  }
}
document.addEventListener('DOMContentLoaded', init);
