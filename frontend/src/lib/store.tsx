// Global app state + player logic (React port of the vanilla UI state).
// Guest mode keeps the library in localStorage exactly like before;
// logging in syncs liked/playlists/history/ratings to the account.

import React, {
  createContext, useCallback, useContext, useEffect, useMemo, useRef,
  useState,
} from 'react';
import { AudioEngine } from '../features/player/engine';
import { api, del, post } from '../services/api';
import { normTrack, store } from './format';
import type { Lyrics, Playlist, Route, Track, User } from './types';

export interface Settings {
  theme: 'dark' | 'light';
  accent: string;
  quality: string;
  volume: number;
  autoplay: boolean;
}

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
  if (hit) return hit.url;
  const pu = track.play_url || '';
  if (pu && !/open\.spotify\.com|jiosaavn\.com\/song/.test(pu)) return pu;
  return track.preview_url || (urls.length ? urls[urls.length - 1].url : '');
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<Route>({ type: 'home' });
  const [settings, setSettingsState] = useState<Settings>(() => ({
    theme: 'dark', accent: 'lilac', quality: '320kbps', volume: 80,
    autoplay: true, ...store.get('settings', {}),
  }));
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

  const setSource = useCallback((s: string) => {
    setSourceState(s);
    store.set('source', s);
  }, []);

  // Theme/accent on <body>, same attributes the legacy CSS expects.
  useEffect(() => {
    document.body.dataset.theme = settings.theme;
    document.body.dataset.accent = settings.accent;
  }, [settings.theme, settings.accent]);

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
      if (!engineRef.current) engineRef.current = new AudioEngine(audio);
      engineRef.current.ensureGraph();
      engineRef.current.resetTrackCounters();
      audio.src = url;
      audio.volume = Math.min(
        stateRef.current.settings.volume / 100,
        engineRef.current.fx.volumeCap / 100);
      engineRef.current.applyFx();
      audio.play().catch((e: Error) => {
        if (e.name === 'NotAllowedError') {
          toast('Playback blocked — tap play again', 'warning');
        }
      });
      setHistoryList((h) => {
        const next = [{ track, at: Date.now() },
          ...h.filter((x) => x.track.id !== track.id)].slice(0, 200);
        store.set('history', next);
        return next;
      });
      if (stateRef.current.user) {
        post('/api/library/history', { track }).catch(() => {});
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
              audio.src = d.play_url;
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
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
  }, [historyList, playTrack]);

  const queueNext = useCallback((t: Track) => {
    setQueue((q) => ({ ...q, user: [...q.user, normTrack(t)] }));
    toast('Added to queue', 'success');
  }, [toast]);

  const download = useCallback((t: Track) => {
    const a = document.createElement('a');
    a.href = '/api/download/' + encodeURIComponent(t.id) +
      '?quality=' + encodeURIComponent(stateRef.current.settings.quality);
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
    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('timeupdate', onTime);
    };
  }, [nextTrack]);

  const value = useMemo<AppState>(() => ({
    route, navigate, settings, setSettings, source, setSource,
    user, isAdmin, googleEnabled, setUser,
    favorites, favTracks, playlists, historyList, ratings,
    toggleFav, rate, savePlaylists,
    playing, isPlaying, queue, shuffle, repeat, setShuffle, setRepeat,
    playTrack, togglePlay, nextTrack, prevTrack, queueNext,
    audioRef, engineRef, lyrics, lyricsLoading,
    npOpen, setNpOpen, sidecar, setSidecar,
    modal, openModal: setModal, closeModal: () => setModal(null),
    toast, toasts, download,
  }), [route, navigate, settings, setSettings, source, setSource, user,
    isAdmin, googleEnabled, setUser, favorites, favTracks, playlists,
    historyList, ratings, toggleFav, rate, savePlaylists, playing,
    isPlaying, queue, shuffle, repeat, playTrack, togglePlay, nextTrack,
    prevTrack, queueNext, lyrics, lyricsLoading, npOpen, sidecar, modal,
    toast, toasts, download]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <audio ref={audioRef} preload="metadata" crossOrigin="anonymous" />
    </Ctx.Provider>
  );
}
