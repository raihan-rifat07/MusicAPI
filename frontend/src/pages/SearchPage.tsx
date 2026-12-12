// Search across sources with suggestions and grouped results.

import { useEffect, useRef, useState } from 'react';
import Icon from '../components/Icon';
import {
  Empty, EntityCard, Loading, Shelf, TrackRow,
} from '../components/TrackItems';
import { decodeEntities, filterExplicit, normTrack } from '../lib/format';
import { useApp } from '../lib/store';
import { api } from '../services/api';
import type { Track } from '../lib/types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export default function SearchPage({ initial = '' }: { initial?: string }) {
  const { source, navigate, settings } = useApp();
  const [q, setQ] = useState(initial);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [results, setResults] = useState<Any>(null);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('all');
  const timer = useRef<number | undefined>(undefined);

  const runSearch = async (query: string) => {
    if (!query.trim()) { setResults(null); return; }
    setLoading(true);
    try {
      const d = await api<Any>('/api/search?query=' +
        encodeURIComponent(query) + '&source=' + encodeURIComponent(source));
      setResults(d);
    } catch {
      setResults({ songs: [], albums: [], playlists: [], artists: [] });
    }
    setLoading(false);
  };

  useEffect(() => { if (initial) void runSearch(initial); }, []); // eslint-disable-line

  const onChange = (value: string) => {
    setQ(value);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(async () => {
      if (value.trim().length < 2) { setSuggestions([]); return; }
      const d = await api<Any>('/api/suggest?query=' +
        encodeURIComponent(value) + '&source=' + encodeURIComponent(source))
        .catch(() => null);
      const list = Array.isArray(d) ? d
        : (d?.suggestions || d?.results || []);
      setSuggestions(list.map((s: Any) =>
        typeof s === 'string' ? s : decodeEntities(s.name || s.title || ''))
        .filter(Boolean).slice(0, 8));
    }, 300);
  };

  const songs: Track[] = filterExplicit((results?.songs || []).map(normTrack), settings.explicitFilter);
  const albums: Any[] = results?.albums || [];
  const playlists: Any[] = results?.playlists || [];
  const artists: Any[] = results?.artists || [];

  return (
    <div className="search-page">
      <div className="search-top">
        <div className="search-box">
          <Icon name="search" size={19} />
          <input value={q} placeholder="Songs, albums, artists…"
            autoFocus={!initial}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setSuggestions([]);
                void runSearch(q);
              }
            }} />
          {q && (
            <button className="icon-btn" aria-label="Clear"
              onClick={() => { setQ(''); setResults(null); }}>
              <Icon name="x" size={16} />
            </button>
          )}
        </div>
        {suggestions.length > 0 && (
          <div className="suggest-box">
            {suggestions.map((s) => (
              <button key={s} className="suggest-row" onClick={() => {
                setQ(s);
                setSuggestions([]);
                void runSearch(s);
              }}>
                <Icon name="search" size={15} /> {s}
              </button>
            ))}
          </div>
        )}
        <div className="filter-pills">
          {['all', 'songs', 'albums', 'playlists', 'artists'].map((f) => (
            <button key={f}
              className={`chip${filter === f ? ' active' : ''}`}
              onClick={() => setFilter(f)}>
              {f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading && <Loading label="Searching…" />}
      {!loading && !results && (
        <Empty icon="search" title="Search MusicAPI"
          sub="Songs, albums, playlists and artists from every source." />
      )}
      {!loading && results && !songs.length && !albums.length &&
        !playlists.length && !artists.length && (
          <Empty icon="search" title="No results" sub={`Nothing found for "${q}".`} />
        )}

      {(filter === 'all' || filter === 'songs') && songs.length > 0 && (
        <section className="shelf">
          <div className="shelf-head">
            <h2 className="shelf-title">Songs</h2>
          </div>
          <div className="lib-rows">
            {songs.map((t: Track, i: number) => (
              <TrackRow key={t.id + i} track={t} context={songs} index={i} />
            ))}
          </div>
        </section>
      )}
      {(filter === 'all' || filter === 'albums') && albums.length > 0 && (
        <Shelf title="Albums">
          {albums.map((a: Any) => (
            <EntityCard key={a.id}
              title={decodeEntities(a.name || a.title || 'Album')}
              sub={decodeEntities(a.artist || 'Album')} image={a.image}
              onOpen={() => navigate({ type: 'album', id: String(a.id) })} />
          ))}
        </Shelf>
      )}
      {(filter === 'all' || filter === 'playlists') && playlists.length > 0 && (
        <Shelf title="Playlists">
          {playlists.map((p: Any) => (
            <EntityCard key={p.id}
              title={decodeEntities(p.name || p.title || 'Playlist')}
              sub={decodeEntities(p.artist || p.subtitle || 'Playlist')}
              image={p.image}
              onOpen={() => navigate({ type: 'playlist', id: String(p.id) })} />
          ))}
        </Shelf>
      )}
      {(filter === 'all' || filter === 'artists') && artists.length > 0 && (
        <Shelf title="Artists">
          {artists.map((a: Any) => (
            <EntityCard key={a.id} round
              title={decodeEntities(a.name || a.title || 'Artist')}
              sub="Artist" image={a.image}
              onOpen={() => navigate({ type: 'artist', id: String(a.id) })} />
          ))}
        </Shelf>
      )}
    </div>
  );
}
