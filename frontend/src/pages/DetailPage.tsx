// Album / playlist / artist detail (API entities + local playlists).

import { useEffect, useState } from 'react';
import Icon from '../components/Icon';
import {
  Cover, Empty, EntityCard, Loading, Shelf, TrackRow,
} from '../components/TrackItems';
import { decodeEntities, filterExplicit, normTrack } from '../lib/format';
import { useApp } from '../lib/store';
import type { Track } from '../lib/types';
import { api } from '../services/api';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export default function DetailPage({ kind, id }: {
  kind: 'album' | 'playlist' | 'artist'; id: string;
}) {
  const { playlists, playTrack, navigate, settings } = useApp();
  const [data, setData] = useState<Any>(null);
  const [error, setError] = useState('');

  const local = kind === 'playlist'
    ? playlists.find((p) => p.id === id)
    : undefined;

  useEffect(() => {
    if (local) { setData(local); return; }
    const path = kind === 'album' ? `/api/albums/${encodeURIComponent(id)}`
      : kind === 'playlist' ? `/api/playlists/${encodeURIComponent(id)}`
      : `/api/artists/${encodeURIComponent(id)}`;
    api<Any>(path).then(setData).catch((e) => setError(e.message));
  }, [kind, id]); // eslint-disable-line

  if (error) return <Empty icon="compass" title="Could not load" sub={error} />;
  if (!data) return <Loading />;

  const songs: Track[] = filterExplicit(
    (data.songs || data.tracks || data.topSongs || []).map(normTrack),
    settings.explicitFilter);
  const albums: Any[] = data.albums || [];
  const title = decodeEntities(data.name || data.title || 'Untitled');
  const sub = decodeEntities(
    data.artist || data.subtitle || data.description ||
    (kind === 'artist' ? 'Artist' : kind === 'album' ? 'Album' : 'Playlist'));
  const image = data.image || songs[0]?.image;

  return (
    <div className="detail-page">
      <div className="detail-head">
        <div className={`detail-cover${kind === 'artist' ? ' round' : ''}`}>
          <Cover track={{ image }} />
        </div>
        <div className="detail-meta">
          <span className="hero-kicker">{kind}</span>
          <h1>{title}</h1>
          <p>{sub}{songs.length ? ` · ${songs.length} songs` : ''}</p>
          {songs.length > 0 && (
            <div className="hero-actions">
              <button className="btn-play"
                onClick={() => void playTrack(songs[0], songs, 0)}>
                <Icon name="play" size={18} /> Play
              </button>
              <button className="btn-secondary" onClick={() => {
                const shuffled = [...songs].sort(() => Math.random() - 0.5);
                void playTrack(shuffled[0], shuffled, 0);
              }}>
                <Icon name="shuffle" size={16} /> Shuffle
              </button>
            </div>
          )}
        </div>
      </div>

      {songs.length > 0 && (
        <div className="lib-rows">
          {songs.map((t, i) => (
            <TrackRow key={t.id + i} track={t} context={songs} index={i} />
          ))}
        </div>
      )}
      {!songs.length && kind !== 'artist' && (
        <Empty icon="library" title="No songs here yet" />
      )}
      {albums.length > 0 && (
        <Shelf title="Albums">
          {albums.map((a: Any) => (
            <EntityCard key={a.id}
              title={decodeEntities(a.name || a.title || 'Album')}
              sub={decodeEntities(a.artist || a.year || 'Album')}
              image={a.image}
              onOpen={() => navigate({ type: 'album', id: String(a.id) })} />
          ))}
        </Shelf>
      )}
    </div>
  );
}
