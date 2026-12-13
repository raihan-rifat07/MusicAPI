// Global app state + player logic (React port of the vanilla UI state).
// Guest mode keeps the library in localStorage exactly like before;
// logging in syncs liked/playlists/history/ratings to the account.

import React, {
  createContext, useCallback, useContext, useEffect, useMemo, useRef,
  useState,
} from 'react';
import { AudioEngine, DEFAULT_FX, EQ_PRESETS } from '../features/player/engine';
import { api, del, post, put } from '../services/api';
import { apiUrl } from './config';
import { audioUrl, normTrack, store } from './format';
import type { Lyrics, Playlist, Route, Track, User } from './types';

export interface Settings {
  theme: 'dark' | 'light';
  accent: string;
  customAccent: string;
  quality: string;
  volume: number;
  autoplay: boolean;
  // Appearance
  font: 'archivo' | 'system' | 'serif' | 'mono';
  textSize: number; // percent, 90-115
  radius: number; // px, card/modal corner radius
  density: 'comfortable' | 'compact';
  glassBlur: number; // px
  glassTint: number; // percent fill strength
  dockLabels: boolean;
  lessMotion: boolean;
  artworkBg: boolean;
  // Playback / audio (mirrored into the FX engine store)
  crossfadeOn: boolean;
  crossfadeSec: number;
  normalise: boolean;
  explicitFilter: boolean;
  privateSession: boolean;
  showActivity: boolean;
  eqPreset: string;
  hearingSafety: boolean;
  volumeCap: number; // percent
  silenceSkip: boolean;
  sleepDefault: number; // minutes, 0 = off
  eightDSpeed: number; // Hz
  // Lyrics
  lyricStyle: string;
  lyricRoman: boolean;
  lyricFontSize: number; // px
  // Notifications
  notifyEmail: boolean;
  notifyNewMusic: boolean;
  notifyPlaylist: boolean;
  notifyWeekly: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'dark', accent: 'neutral', customAccent: '#F5F5F4',
  quality: '320kbps', volume: 80, autoplay: true,
  font: 'archivo', textSize: 100, radius: 16, density: 'comfortable',
  glassBlur: 28, glassTint: 62, dockLabels: false, lessMotion: false,
  artworkBg: true,
  crossfadeOn: false, crossfadeSec: 4, normalise: false,
  explicitFilter: false, privateSession: false, showActivity: true,
  eqPreset: 'Flat', hearingSafety: false, volumeCap: 80,
  silenceSkip: false, sleepDefault: 0, eightDSpeed: 0.12,
  lyricStyle: 'liquid', lyricRoman: false, lyricFontSize: 20,
  notifyEmail: true, notifyNewMusic: true, notifyPlaylist: true,
  notifyWeekly: false,
};

export const FONT_STACKS: Record<Settings['font'], string> = {
  archivo: "'Archivo', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  system: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
};

interface Queue {
  user: Track[];
  context: Track[];
  auto: Track[];
  index: number;
}

interface AppState {
  route: Route;
  navigate: (r: Route) => void;
  settings: Settings;
  setSettings: (s: Partial<Settings>) => void;
  resetSettings: () => void;
  source: string;
  setSource: (s: string) => void;
  user: User | null;
  isAdmin: boolean;
  googleEnabled: boolean;
  setUser: (u: User | null, token?: string) => void;
  favorites: Set<string>;
  favTracks: Track[];
  playlists: Playlist[];
  historyList: { track: Track; at: number }[];
  ratings: Record<string, number>;
  toggleFav: (t: Track) => void;
  rate: (t: Track, stars: number) => void;
  savePlaylists: (p: Playlist[]) => void;
  playing: Track | null;
  isPlaying: boolean;
  /** True while a requested track is still loading its first audio. */
  isBuffering: boolean;
  /** True when the graph exists but produces no sound (suspended
   *  context / zero RMS) — the UI shows "Tap to enable sound". */
  soundBlocked: boolean;
  fixSound: () => Promise<void>;
  setSoundBlocked: (v: boolean) => void;
  queue: Queue;
  shuffle: boolean;
  repeat: 'off' | 'all' | 'one';
  setShuffle: (v: boolean) => void;
  setRepeat: (v: 'off' | 'all' | 'one') => void;
  playTrack: (t: Track, context?: Track[] | null, index?: number) => Promise<void>;
  togglePlay: () => void;
  nextTrack: (auto?: boolean) => void;
  prevTrack: () => void;
  queueNext: (t: Track) => void;
  audioRef: React.RefObject<HTMLAudioElement>;
  engineRef: React.RefObject<AudioEngine | null>;
  lyrics: Lyrics | null;
  lyricsLoading: boolean;
  npOpen: boolean;
  setNpOpen: (v: boolean) => void;
  sidecar: 'lyrics' | 'queue' | null;
  setSidecar: (v: 'lyrics' | 'queue' | null) => void;
  modal: React.ReactNode;
  openModal: (node: React.ReactNode) => void;
  closeModal: () => void;
  toast: (msg: string, type?: 'info' | 'success' | 'error' | 'warning') => void;
  toasts: { id: number; msg: string; type: string }[];
  download: (t: Track) => void;
}

const Ctx = createContext<AppState | null>(null);
export const useApp = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useApp outside provider');
  return ctx;
};

function pickUrl(track: Track, quality: string): string {
  if (track.local) return track.localUrl || '';
  const urls = [...(track.downloadUrls || [])].sort(
    (a, b) => parseInt(a.quality) - parseInt(b.quality));
  const hit = urls.find((u) => String(u.quality).includes(String(parseInt(quality))));
  // Route every candidate through audioUrl(): Saavn CDN streams have
  // no CORS headers and would play silently through the WebAudio graph.
  if (hit) return audioUrl(hit.url);
  const pu = track.play_url || '';
  if (pu && !/open\.spotify\.com|jiosaavn\.com\/song/.test(pu)) return audioUrl(pu);
  return audioUrl(track.preview_url || (urls.length ? urls[urls.length - 1].url : ''));
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<Route>({ type: 'home' });
  const [settings, setSettingsState] = useState<Settings>(() => {
    const fx = { ...DEFAULT_FX, ...store.get('fx', {}) };
    const eq = store.get('eq', { preset: 'Flat' });
    return {
      ...DEFAULT_SETTINGS,
      crossfadeOn: fx.crossfade > 0,
      crossfadeSec: fx.crossfade > 0 ? fx.crossfade : 4,
      normalise: fx.normalise, silenceSkip: fx.silenceSkip,
      hearingSafety: fx.volumeCap < 100, volumeCap: fx.volumeCap,
      eightDSpeed: fx.eightDSpeed, eqPreset: eq.preset || 'Flat',
      lyricStyle: store.get('lyric_style', 'liquid'),
      lyricRoman: store.get('lyric_roman', false),
      ...store.get('settings', {}),
    };
  });
  const [source, setSourceState] = useState(store.get('source', 'both'));
  const [user, setUserState] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [favorites, setFavorites] = useState<Set<string>>(
    () => new Set(store.get<string[]>('favorites', [])));
  const [favTracks, setFavTracks] = useState<Track[]>(
    () => store.get('fav_tracks', []));
  const [playlists, setPlaylists] = useState<Playlist[]>(
    () => store.get('playlists', []));
  const [historyList, setHistoryList] = useState<{ track: Track; at: number }[]>(
    () => store.get('history', []));
  const [ratings, setRatings] = useState<Record<string, number>>(
    () => store.get('ratings', {}));
  const [playing, setPlaying] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [queue, setQueue] = useState<Queue>(
    { user: [], context: [], auto: [], index: -1 });
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<'off' | 'all' | 'one'>('off');
  const [lyrics, setLyrics] = useState<Lyrics | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [npOpen, setNpOpen] = useState(false);
  const [sidecar, setSidecar] = useState<'lyrics' | 'queue' | null>(null);
  const [modal, setModal] = useState<React.ReactNode>(null);
  const [toasts, setToasts] = useState<AppState['toasts']>([]);

  const audioRef = useRef<HTMLAudioElement>(null!);
  const engineRef = useRef<AudioEngine | null>(null);
  const stateRef = useRef({ playing, queue, repeat, settings, user, shuffle });
  stateRef.current = { playing, queue, repeat, settings, user, shuffle };
  const crossfadeRef = useRef<{ el: HTMLAudioElement; trackId: string } | null>(null);

  const toast = useCallback<AppState['toast']>((msg, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-3), { id, msg, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3400);
  }, []);

  /** "Tap to enable sound": resume a suspended graph context and make
   *  sure the element is actually playing. */
  const fixSound = useCallback(async () => {
    const engine = engineRef.current;
    const audio = audioRef.current;
    if (engine) {
      const ok = await engine.resumeIfSuspended();
      if (ok || engine.ctxState() === 'none') setSoundBlocked(false);
    }
    if (audio?.paused && stateRef.current.playing) {
      audio.play().catch(() => {});
    }
  }, []);

  const navigate = useCallback((r: Route) => {
    setRoute(r);
    document.getElementById('main')?.scrollTo({ top: 0 });
  }, []);

  const setSettings = useCallback((patch: Partial<Settings>) => {
    setSettingsState((s) => {
      const next = { ...s, ...patch };
      store.set('settings', next);
      return next;
    });
  }, []);

  const resetSettings = useCallback(() => {
    store.set('settings', DEFAULT_SETTINGS);
    store.set('lyric_style', DEFAULT_SETTINGS.lyricStyle);
    store.set('lyric_roman', DEFAULT_SETTINGS.lyricRoman);
    setSettingsState(DEFAULT_SETTINGS);
  }, []);

  const setSource = useCallback((s: string) => {
    setSourceState(s);
    store.set('source', s);
  }, []);

  // Appearance: theme/accent attrs + CSS variables/classes the frost
  // sheet consumes (custom accent, font, text scale, radius, glass,
  // density, dock labels, less motion, artwork background).
  useEffect(() => {
    const b = document.body;
    b.dataset.theme = settings.theme;
    b.dataset.accent = settings.accent;
    b.dataset.density = settings.density;
    b.classList.toggle('density-compact', settings.density === 'compact');
    b.classList.toggle('less-motion', settings.lessMotion);
    b.classList.toggle('dock-labels', settings.dockLabels);
    b.classList.toggle('artwork-bg', settings.artworkBg);
    b.classList.toggle('no-artwork-bg', !settings.artworkBg);
    const st = b.style;
    if (settings.accent === 'custom' && /^#[0-9a-fA-F]{6}$/.test(settings.customAccent)) {
      const hex = settings.customAccent;
      const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      const lum = (0.299 * r + 0.587 * g + 0.114 * bl) / 255;
      st.setProperty('--accent', hex);
      st.setProperty('--accent-soft', `rgba(${r}, ${g}, ${bl}, 0.16)`);
      st.setProperty('--accent-ink', lum > 0.6 ? '#111113' : '#FFFFFF');
    } else {
      st.removeProperty('--accent');
      st.removeProperty('--accent-soft');
      st.removeProperty('--accent-ink');
    }
    st.setProperty('--font-sans', FONT_STACKS[settings.font] || FONT_STACKS.archivo);
    st.setProperty('--text-scale', String(settings.textSize / 100));
    document.documentElement.style.fontSize = `${16 * settings.textSize / 100}px`;
    st.setProperty('--radius', `${settings.radius}px`);
    st.setProperty('--glass-blur', `${settings.glassBlur}px`);
    st.setProperty('--glass-tint', `${settings.glassTint}%`);
    st.setProperty('--lyric-font-size', `${settings.lyricFontSize}px`);
  }, [settings]);

  // Playback/audio prefs mirror into the FX store + live engine.
  useEffect(() => {
    const patch = {
      crossfade: settings.crossfadeOn ? settings.crossfadeSec : 0,
      normalise: settings.normalise,
      silenceSkip: settings.silenceSkip,
      volumeCap: settings.hearingSafety ? settings.volumeCap : 100,
      eightDSpeed: settings.eightDSpeed,
    };
    const engine = engineRef.current;
    if (engine) {
      Object.assign(engine.fx, patch);
      engine.saveFx();
      engine.ensureGraphIfNeeded();
    } else {
      store.set('fx', { ...DEFAULT_FX, ...store.get('fx', {}), ...patch });
    }
    store.set('lyric_style', settings.lyricStyle);
    store.set('lyric_roman', settings.lyricRoman);
  }, [settings.crossfadeOn, settings.crossfadeSec, settings.normalise,
    settings.silenceSkip, settings.hearingSafety, settings.volumeCap,
    settings.eightDSpeed, settings.lyricStyle, settings.lyricRoman]);

  // EQ preset changes (Settings/import/reset) apply to engine + store;
  // first mount is skipped so custom FX-panel gains survive reload.
  const eqPresetRef = useRef<string | null>(null);
  useEffect(() => {
    if (eqPresetRef.current === null) {
      eqPresetRef.current = settings.eqPreset;
      return;
    }
    if (eqPresetRef.current === settings.eqPreset) return;
    eqPresetRef.current = settings.eqPreset;
    const gains = [...(EQ_PRESETS[settings.eqPreset] || EQ_PRESETS.Flat)];
    const on = settings.eqPreset !== 'Flat';
    if (engineRef.current) {
      engineRef.current.eq = { on, preset: settings.eqPreset, gains };
      engineRef.current.saveEq();
      engineRef.current.ensureGraphIfNeeded();
    } else {
      store.set('eq', { on, preset: settings.eqPreset, gains });
    }
  }, [settings.eqPreset]);

  // Prefs sync: load account prefs on login (server wins), then push
  // changes back debounced. Guests stay in localStorage only.
  const prefsReadyRef = useRef(false);
  useEffect(() => {
    prefsReadyRef.current = false;
    if (!user) return;
    let live = true;
    api<{ settings: { prefs?: { settings?: Partial<Settings>; source?: string } } }>(
      '/api/settings')
      .then((d) => {
        if (!live) return;
        const prefs = d.settings?.prefs || {};
        if (prefs.settings && Object.keys(prefs.settings).length) {
          setSettings({ ...DEFAULT_SETTINGS, ...prefs.settings });
        }
        if (prefs.source) setSource(prefs.source);
      })
      .catch(() => { /* keep local prefs */ })
      .finally(() => { if (live) prefsReadyRef.current = true; });
    return () => { live = false; };
  }, [user?.id]); // eslint-disable-line

  useEffect(() => {
    if (!user || !prefsReadyRef.current) return;
    const id = setTimeout(() => {
      put('/api/settings', { prefs: { settings, source } }).catch(() => {});
    }, 800);
    return () => clearTimeout(id);
  }, [settings, source, user]);

  // Session restore + Google availability.
  useEffect(() => {
    api<{ user: User | null; google: boolean; admin?: boolean }>('/api/auth/me')
      .then((d) => {
        setGoogleEnabled(!!d.google);
        setIsAdmin(!!d.admin);
        if (d.user) setUserState(d.user);
      })
      .catch(() => { /* guest mode */ });
  }, []);

  const syncFromCloud = useCallback(async () => {
    try {
      const d = await api<{
        liked: Track[]; playlists: Playlist[];
        history: { track: Track; at: number }[];
        ratings: Record<string, number>;
      }>('/api/library/sync');
      const liked = d.liked.map(normTrack);
      setFavTracks(liked);
      setFavorites(new Set(liked.map((t) => t.id)));
      setPlaylists(d.playlists.map((p) => ({
        ...p, songs: p.songs.map(normTrack),
      })));
      setHistoryList(d.history.map((h) => ({ track: normTrack(h.track), at: h.at })));
      setRatings(d.ratings || {});
      store.set('fav_tracks', liked);
      store.set('favorites', liked.map((t) => t.id));
      store.set('playlists', d.playlists);
      store.set('history', d.history);
    } catch { /* keep local library */ }
  }, []);

  const setUser = useCallback(async (u: User | null, token?: string) => {
    setUserState(u);
    if (token) store.set('auth_token', token);
    if (!u) {
      store.set('auth_token', '');
      setIsAdmin(false);
      return;
    }
    // First login: merge the browser library into the account, then sync.
    try {
      await post('/api/library/migrate', {
        liked: store.get('fav_tracks', []),
        playlists: store.get('playlists', []),
        history: store.get('history', []),
      });
    } catch { /* non-fatal */ }
    const me = await api<{ admin?: boolean }>('/api/auth/me').catch(() => ({}));
    setIsAdmin(!!(me as { admin?: boolean }).admin);
    await syncFromCloud();
  }, [syncFromCloud]);

  useEffect(() => { if (user) void syncFromCloud(); }, [user?.id]); // eslint-disable-line

  const toggleFav = useCallback((t: Track) => {
    const track = normTrack(t);
    setFavorites((prev) => {
      const next = new Set(prev);
      const adding = !next.has(track.id);
      if (adding) next.add(track.id); else next.delete(track.id);
      store.set('favorites', [...next]);
      setFavTracks((ft) => {
        const list = adding
          ? [track, ...ft.filter((x) => x.id !== track.id)]
          : ft.filter((x) => x.id !== track.id);
        store.set('fav_tracks', list.slice(0, 200));
        return list;
      });
      toast(adding ? 'Added to favorites' : 'Removed from favorites',
            adding ? 'success' : 'info');
      if (stateRef.current.user) {
        const call = adding
          ? post('/api/library/liked', { track })
          : del('/api/library/liked', { trackId: track.id });
        call.catch(() => { /* local state already updated */ });
      }
      return next;
    });
  }, [toast]);

  const rate = useCallback((t: Track, stars: number) => {
    setRatings((r) => {
      const next = { ...r, [t.id]: stars };
      store.set('ratings', next);
      return next;
    });
    if (stateRef.current.user) {
      post('/api/library/ratings', { trackId: t.id, stars }).catch(() => {});
    }
  }, []);

  const savePlaylists = useCallback((p: Playlist[]) => {
    setPlaylists(p);
    store.set('playlists', p);
  }, []);

  const loadLyrics = useCallback(async (track: Track) => {
    setLyricsLoading(true);
    setLyrics(null);
    try {
      const artist = track.artist.split(',')[0]?.trim() || track.artist;
      const p = new URLSearchParams({ artist, title: track.name });
      if (track.duration > 0) p.set('duration', String(Math.round(track.duration)));
      if (track.id.startsWith('sp:')) {
        p.set('url', 'https://open.spotify.com/track/' + track.id.slice(3));
      }
      const d = await api<Lyrics>('/api/lyrics?' + p.toString());
      setLyrics(d.success ? d : null);
    } catch {
      setLyrics(null);
    }
    setLyricsLoading(false);
  }, []);

  const scrobble = useCallback((track: Track) => {
    if (!stateRef.current.user) return;
    if (stateRef.current.settings.privateSession) return;
    post('/api/scrobble', {
      artist: track.artist.split(',')[0]?.trim(),
      track: track.name, album: track.album,
    }).catch(() => { /* not configured */ });
  }, []);

  const playTrack = useCallback<AppState['playTrack']>(
    async (input, context, index = -1) => {
      let track = normTrack(input);
      if (!track.play_url && !track.downloadUrls.length && !track.local) {
        try {
          track = normTrack(await api('/api/songs/' + encodeURIComponent(track.id)));
        } catch { /* fall through to preview */ }
      }
      const url = pickUrl(track, stateRef.current.settings.quality);
      if (!url) { toast('No stream available for this track', 'error'); return; }
      if (context?.length) {
        const ctx = context.map(normTrack);
        setQueue({
          user: [], auto: [], context: ctx,
          index: index >= 0 ? index : ctx.findIndex((t) => t.id === track.id),
        });
      }
      setPlaying(track);
      const audio = audioRef.current;
      if (!engineRef.current) {
        engineRef.current = new AudioEngine(audio);
        engineRef.current.onSilent = (v) => setSoundBlocked(v);
      }
      const engine = engineRef.current;
      // A persisted volume of 0 (bad write / old build) plays dead
      // silence with the timer running — restore it, loudly.
      let vol = stateRef.current.settings.volume;
      if (vol <= 0) {
        vol = 80;
        setSettings({ volume: 80 });
        toast('Volume was 0 — restored to 80', 'warning');
      }
      // Vanilla audio path: the graph is built ONLY when EQ/FX actually
      // need it. Otherwise the <audio> element plays direct — no
      // AudioContext to suspend, no CORS-taint silence on real mobile.
      engine.ensureGraphIfNeeded();
      engine.resetTrackCounters();
      setIsBuffering(true);
      audio.src = url;
      audio.volume = Math.min(vol / 100, engine.fx.volumeCap / 100);
      engine.applyFx();
      audio.play().catch((e: Error) => {
        if (e.name === 'NotAllowedError') {
          toast('Playback blocked — tap play again', 'warning');
        }
      });
      // Vanilla parity: resume right away if the context came up
      // suspended (created outside a user gesture on slow networks).
      void engine.resumeIfSuspended().then((ok) => {
        if (ok) setSoundBlocked(false);
      });
      if (!stateRef.current.settings.privateSession) {
        setHistoryList((h) => {
          const next = [{ track, at: Date.now() },
            ...h.filter((x) => x.track.id !== track.id)].slice(0, 200);
          store.set('history', next);
          return next;
        });
        if (stateRef.current.user) {
          post('/api/library/history', { track }).catch(() => {});
        }
      }
      const sleepDefault = stateRef.current.settings.sleepDefault;
      if (sleepDefault > 0 && engineRef.current &&
          !engineRef.current.sleepEndsAt) {
        engineRef.current.setSleep(sleepDefault);
      }
      scrobble(track);
      void loadLyrics(track);
      // Spotify/Apple previews: resolve full audio in the background.
      if (track.id.startsWith('sp:') || track.id.startsWith('am:')) {
        const kind = track.id.startsWith('sp:') ? 'spotify' : 'apple';
        api<{ play_url?: string }>(`/api/${kind}/full-audio/` +
          encodeURIComponent(track.id))
          .then((d) => {
            if (d.play_url && stateRef.current.playing?.id === track.id) {
              const pos = audio.currentTime || 0;
              audio.src = audioUrl(d.play_url);
              audio.currentTime = Math.min(pos, 5);
              audio.play().catch(() => {});
            }
          })
          .catch(() => { /* preview keeps playing */ });
      }
    }, [loadLyrics, scrobble, toast]);

  const nextTrack = useCallback<AppState['nextTrack']>((auto = false) => {
    const { queue: q, repeat: rep, playing: cur, settings: cfg, shuffle: sh } =
      stateRef.current;
    const audio = audioRef.current;
    if (rep === 'one' && auto) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
      return;
    }
    if (q.user.length) {
      const [t, ...rest] = q.user;
      setQueue({ ...q, user: rest });
      void playTrack(t);
      return;
    }
    if (sh && q.context.length > 1) {
      let i = Math.floor(Math.random() * q.context.length);
      if (i === q.index) i = (i + 1) % q.context.length;
      setQueue({ ...q, index: i });
      void playTrack(q.context[i]);
      return;
    }
    if (q.index >= 0 && q.index < q.context.length - 1) {
      setQueue({ ...q, index: q.index + 1 });
      void playTrack(q.context[q.index + 1]);
      return;
    }
    if (q.auto.length) {
      const [t, ...rest] = q.auto;
      const context = [...q.context, t];
      setQueue({ ...q, auto: rest, context, index: context.length - 1 });
      void playTrack(t);
      return;
    }
    if (rep === 'all' && q.context.length) {
      setQueue({ ...q, index: 0 });
      void playTrack(q.context[0]);
      return;
    }
    if (cur && cfg.autoplay) {
      api<unknown[]>('/api/recommendations/' + encodeURIComponent(cur.id))
        .then((recs) => {
          const list = (Array.isArray(recs) ? recs : [])
            .map(normTrack).filter((t) => t.id !== cur.id);
          if (list.length) {
            const [t, ...rest] = list;
            const context = [...q.context, t];
            setQueue({ ...q, auto: rest, context, index: context.length - 1 });
            void playTrack(t);
          }
        })
        .catch(() => {});
    }
  }, [playTrack]);

  const prevTrack = useCallback(() => {
    const audio = audioRef.current;
    if (audio.currentTime > 3) { audio.currentTime = 0; return; }
    const q = stateRef.current.queue;
    if (q.index > 0) {
      setQueue({ ...q, index: q.index - 1 });
      void playTrack(q.context[q.index - 1]);
    }
  }, [playTrack]);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!stateRef.current.playing) {
      const first = stateRef.current.queue.context[0] || historyList[0]?.track;
      if (first) void playTrack(first, stateRef.current.queue.context, 0);
      return;
    }
    if (audio.paused) {
      // Every play tap is a fresh chance to un-suspend the graph.
      void engineRef.current?.resumeIfSuspended().then((ok) => {
        if (ok) setSoundBlocked(false);
      });
      audio.play().catch(() => {});
    } else audio.pause();
  }, [historyList, playTrack]);

  // Real mobile Chrome suspends AudioContexts created outside a user
  // gesture; any tap anywhere is a fresh chance to resume it.
  useEffect(() => {
    const onTap = () => {
      void engineRef.current?.resumeIfSuspended().then((ok) => {
        if (ok) setSoundBlocked(false);
      });
    };
    window.addEventListener('pointerdown', onTap);
    return () => window.removeEventListener('pointerdown', onTap);
  }, []);

  const queueNext = useCallback((t: Track) => {
    setQueue((q) => ({ ...q, user: [...q.user, normTrack(t)] }));
    toast('Added to queue', 'success');
  }, [toast]);

  const download = useCallback((t: Track) => {
    const a = document.createElement('a');
    a.href = apiUrl('/api/download/' + encodeURIComponent(t.id) +
      '?quality=' + encodeURIComponent(stateRef.current.settings.quality));
    a.download = '';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast('Download started', 'success');
  }, [toast]);

  // Audio element events: play state, ended -> next, crossfade, silence.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => nextTrack(true);
    // Buffering: show a spinner in the player while the requested
    // track is still loading its first audio, so a slow network or a
    // cold serverless function never looks like dead silence.
    const onWaiting = () => setIsBuffering(true);
    const onCanPlay = () => setIsBuffering(false);
    const onPlaying = () => setIsBuffering(false);
    const onErr = () => setIsBuffering(false);
    const onTime = () => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.checkSilence();
      // Crossfade: pre-start the next track on a second element.
      const cf = engine.fx.crossfade;
      const { queue: q, repeat: rep } = stateRef.current;
      if (!cf || rep === 'one' || !audio.duration) return;
      const left = audio.duration - audio.currentTime;
      const next = q.user[0] ||
        (q.index >= 0 && q.index < q.context.length - 1
          ? q.context[q.index + 1] : q.auto[0]);
      if (!next || left > cf || left <= 0) return;
      if (crossfadeRef.current?.trackId === next.id) return;
      const url = pickUrl(normTrack(next), stateRef.current.settings.quality);
      if (!url || /\.m3u8/.test(url)) return;
      const el = new Audio(url);
      el.volume = 0;
      el.play().catch(() => {});
      crossfadeRef.current = { el, trackId: next.id };
      const fade = setInterval(() => {
        const remain = Math.max(0, audio.duration - audio.currentTime);
        const ratio = 1 - remain / cf;
        el.volume = Math.min(1, ratio) *
          (stateRef.current.settings.volume / 100);
        audio.volume = Math.max(0, remain / cf) *
          (stateRef.current.settings.volume / 100);
        if (remain <= 0.05) {
          clearInterval(fade);
          const pos = el.currentTime;
          el.pause();
          crossfadeRef.current = null;
          nextTrack(true);
          setTimeout(() => {
            audioRef.current.currentTime = pos;
          }, 600);
        }
      }, 100);
    };
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('error', onErr);
    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('error', onErr);
    };
  }, [nextTrack]);

  const value = useMemo<AppState>(() => ({
    route, navigate, settings, setSettings, resetSettings, source, setSource,
    user, isAdmin, googleEnabled, setUser,
    favorites, favTracks, playlists, historyList, ratings,
    toggleFav, rate, savePlaylists,
    playing, isPlaying, isBuffering, soundBlocked, fixSound, setSoundBlocked,
    queue, shuffle, repeat, setShuffle, setRepeat,
    playTrack, togglePlay, nextTrack, prevTrack, queueNext,
    audioRef, engineRef, lyrics, lyricsLoading,
    npOpen, setNpOpen, sidecar, setSidecar,
    modal, openModal: setModal, closeModal: () => setModal(null),
    toast, toasts, download,
  }), [route, navigate, settings, setSettings, resetSettings, source, setSource, user,
    isAdmin, googleEnabled, setUser, favorites, favTracks, playlists,
    historyList, ratings, toggleFav, rate, savePlaylists, playing,
    isPlaying, isBuffering, soundBlocked, fixSound,
    queue, shuffle, repeat, playTrack, togglePlay, nextTrack,
    prevTrack, queueNext, lyrics, lyricsLoading, npOpen, sidecar, modal,
    toast, toasts, download]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <audio ref={audioRef} preload="metadata" crossOrigin="anonymous" />
    </Ctx.Provider>
  );
}
