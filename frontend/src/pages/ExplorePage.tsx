// Explore: Apple radio (live), Apple charts, Spotify charts, moods.

import { useEffect, useState } from 'react';
import {
  EntityCard, Loading, Shelf, TrackRow,
} from '../components/TrackItems';
import { decodeEntities, filterExplicit, normTrack } from '../lib/format';
import { useApp } from '../lib/store';
import type { Track } from '../lib/types';
import { api } from '../services/api';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const MOODS = ['Chill', 'Workout', 'Romantic', 'Party', 'Focus', 'Sad',
  'Happy', 'Lo-Fi', 'Sufi', 'Bangla Hits', 'Hindi Hits', 'Throwback'];

export default function ExplorePage() {
  const { playTrack, navigate, toast, settings } = useApp();
  const [radio, setRadio] = useState<Any[]>([]);
  const [appleCharts, setAppleCharts] = useState<Track[]>([]);
  const [spotifyCharts, setSpotifyCharts] = useState<Any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      api<Any[]>('/api/apple/radio').then((d) =>
        setRadio(Array.isArray(d) ? d : [])),
      api<Any>('/api/apple/charts?kind=songs&country=us&limit=10')
        .then((d) => setAppleCharts(
          (d?.entries || []).map(normTrack))),
      api<Any[]>('/api/spotify/charts').then((d) =>
        setSpotifyCharts(Array.isArray(d) ? d : [])),
    ]).finally(() => setLoading(false));
  }, []);

  const playRadio = (st: Any) => {
    const t = normTrack({
      id: 'amr:' + st.id, name: st.name,
      artist: (st.tagline || 'Apple Music Radio') + ' • LIVE',
      image: st.image, play_url: st.stream_endpoint, source: 'apple',
    });
    void playTrack(t, [t], 0);
    toast(`Playing ${st.name} — live radio`, 'success');
  };

  if (loading) return <Loading label="Loading explore…" />;

  return (
    <div className="explore-page">
      <h1 className="page-title">Explore</h1>
      <div className="chip-row mood-row">
        {MOODS.map((mood) => (
          <button key={mood} className="chip"
            onClick={() => navigate({ type: 'search', q: mood })}>
            {mood}
          </button>
        ))}
      </div>

      {radio.length > 0 && (
        <Shelf title="Live radio" sub="Apple Music">
          {radio.map((st: Any) => (
            <EntityCard key={st.id}
              title={decodeEntities(st.name)}
              sub={decodeEntities(st.tagline || 'Apple Music Radio')}
              image={st.image}
              onOpen={() => playRadio(st)}
              onPlay={() => playRadio(st)} />
          ))}
        </Shelf>
      )}

      {appleCharts.length > 0 && (
        <section className="shelf">
          <div className="shelf-head">
            <h2 className="shelf-title">Apple Music charts</h2>
          </div>
          <div className="lib-rows">
            {filterExplicit(appleCharts, settings.explicitFilter).map((t, i) => (
              <TrackRow key={t.id + i} track={t}
                context={filterExplicit(appleCharts, settings.explicitFilter)} index={i} />
            ))}
          </div>
        </section>
      )}

      {spotifyCharts.length > 0 && (
        <Shelf title="Spotify charts">
          {spotifyCharts.slice(0, 12).map((c: Any) => (
            <EntityCard key={c.id}
              title={decodeEntities(c.name || c.title || 'Chart')}
              sub={decodeEntities(c.artist || c.subtitle || 'Spotify')}
              image={c.image}
              onOpen={() => navigate(
                { type: 'playlist', id: String(c.id) })} />
          ))}
        </Shelf>
      )}
    </div>
  );
}
