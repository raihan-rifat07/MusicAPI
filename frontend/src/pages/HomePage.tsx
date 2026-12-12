// Home: hero, featured, personalised shelves, trending, new releases,
// charts, radio. Same shelves/cards look as the legacy UI.

import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import {
  Empty, EntityCard, Loading, Shelf, TrackCard, TrackRow,
} from '../components/TrackItems';
import { decodeEntities, filterExplicit, normTrack } from '../lib/format';
import { useApp } from '../lib/store';
import type { Track } from '../lib/types';
import { api } from '../services/api';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export default function HomePage() {
  const { source, navigate, historyList, user, playTrack, toast, settings } = useApp();
  const [data, setData] = useState<Any>(null);
  const [featured, setFeatured] = useState<Any[]>([]);
  const [shelves, setShelves] = useState<{ title: string; artist: string }[]>([]);
  const [shelfTracks, setShelfTracks] = useState<Record<string, Track[]>>({});
  const [error, setError] = useState('');

  useEffect(() => {
    api<Any>('/api/discover?source=' + encodeURIComponent(source))
      .then(setData)
      .catch((e) => setError(e.message));
    api<{ featured: Any[] }>('/api/featured')
      .then((d) => setFeatured(d.featured)).catch(() => {});
  }, [source]);

  useEffect(() => {
    if (!user) return;
    api<{ shelves: { title: string; artist: string }[] }>('/api/library/shelves')
      .then(async (d) => {
        setShelves(d.shelves);
        for (const shelf of d.shelves.slice(0, 2)) {
          const hits = await api<Any[]>(
            '/api/search/songs?query=' + encodeURIComponent(shelf.artist))
            .catch(() => []);
          setShelfTracks((prev) => ({
            ...prev,
            [shelf.artist]: (Array.isArray(hits) ? hits : [])
              .slice(0, 10).map(normTrack),
          }));
        }
      })
      .catch(() => {});
  }, [user]);

  if (error) return <Empty icon="compass" title="Could not load home" sub={error} />;
  if (!data) return <Loading label="Loading your music…" />;

  const trending: Track[] = filterExplicit((data.trending_songs || []).map(normTrack), settings.explicitFilter);
  const fresh: Track[] = filterExplicit((data.new_releases || []).map(normTrack), settings.explicitFilter);
  const playlists: Any[] = data.top_playlists || data.playlists || [];
  const albums: Any[] = data.top_albums || data.albums || [];
  const charts: Any[] = filterExplicit((data.spotify_charts || []).map(normTrack), settings.explicitFilter);
  const hero = trending[0];

  const radio = async (seed: Track) => {
    toast('Starting radio…', 'info');
    const recs = await api<Any[]>(
      '/api/recommendations/' + encodeURIComponent(seed.id)).catch(() => []);
    const list = [seed, ...(Array.isArray(recs) ? recs : []).map(normTrack)];
    void playTrack(list[0], list, 0);
  };

  return (
    <div className="home-page">
      {hero && (
        <section className="hero">
          <img className="hero-bg" src={hero.image} alt="" />
          <div className="hero-inner">
            <span className="hero-kicker">Trending now</span>
            <h1>{hero.name}</h1>
            <p>{hero.artist}</p>
            <div className="hero-actions">
              <button className="btn-play"
                onClick={() => void playTrack(hero, trending, 0)}>
                <Icon name="play" size={18} /> Play
              </button>
              <button className="btn-secondary" onClick={() => radio(hero)}>
                <Icon name="radio" size={17} /> Radio
              </button>
            </div>
          </div>
        </section>
      )}

      {featured.length > 0 && (
        <Shelf title="Featured">
          {featured.map((f) => (
            <EntityCard key={f.id} title={f.title} sub={f.kind}
              image={f.image}
              onOpen={() => navigate(
                f.kind === 'album'
                  ? { type: 'album', id: f.refId }
                  : { type: 'playlist', id: f.refId })} />
          ))}
        </Shelf>
      )}

      {historyList.length > 0 && (
        <Shelf title="Recently played">
          {historyList.slice(0, 10).map((h, i) => (
            <TrackCard key={h.track.id + i} track={normTrack(h.track)}
              context={historyList.map((x) => normTrack(x.track))} index={i} />
          ))}
        </Shelf>
      )}

      {shelves.slice(0, 2).map((shelf) => (
        shelfTracks[shelf.artist]?.length ? (
          <Shelf key={shelf.artist} title={shelf.title}>
            {filterExplicit(shelfTracks[shelf.artist], settings.explicitFilter).map((t, i) => (
              <TrackCard key={t.id + i} track={t}
                context={shelfTracks[shelf.artist]} index={i} />
            ))}
          </Shelf>
        ) : null
      ))}

      {trending.length > 0 && (
        <Shelf title="Trending songs">
          {trending.slice(0, 12).map((t, i) => (
            <TrackCard key={t.id + i} track={t} context={trending} index={i} />
          ))}
        </Shelf>
      )}

      {fresh.length > 0 && (
        <Shelf title="New releases">
          {fresh.slice(0, 12).map((t, i) => (
            <TrackCard key={t.id + i} track={t} context={fresh} index={i} />
          ))}
        </Shelf>
      )}

      {playlists.length > 0 && (
        <Shelf title="Top playlists">
          {playlists.slice(0, 12).map((p: Any) => (
            <EntityCard key={p.id}
              title={decodeEntities(p.name || p.title || 'Playlist')}
              sub={decodeEntities(p.artist || p.subtitle || 'Playlist')}
              image={p.image}
              onOpen={() => navigate({ type: 'playlist', id: String(p.id) })} />
          ))}
        </Shelf>
      )}

      {albums.length > 0 && (
        <Shelf title="Top albums">
          {albums.slice(0, 12).map((a: Any) => (
            <EntityCard key={a.id}
              title={decodeEntities(a.name || a.title || 'Album')}
              sub={decodeEntities(a.artist || 'Album')}
              image={a.image}
              onOpen={() => navigate({ type: 'album', id: String(a.id) })} />
          ))}
        </Shelf>
      )}

      {charts.length > 0 && (
        <section className="shelf">
          <div className="shelf-head">
            <h2 className="shelf-title">Charts</h2>
          </div>
          <div className="lib-rows">
            {charts.slice(0, 10).map((c: Track, i: number) => {
              const t = c;
              return <TrackRow key={t.id + i} track={t}
                context={charts} index={i} />;
            })}
          </div>
        </section>
      )}
    </div>
  );
}
