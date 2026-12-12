// Up Next queue panel (sidecar + Now Playing tab).

import { Cover, Empty } from '../../components/TrackItems';
import { fmtTime } from '../../lib/format';
import { useApp } from '../../lib/store';
import type { Track } from '../../lib/types';

export default function QueuePanel() {
  const { queue, playing, playTrack } = useApp();
  const upcoming: { track: Track; label?: string }[] = [
    ...queue.user.map((t) => ({ track: t, label: 'Queued' })),
    ...queue.context.slice(queue.index + 1).map((t) => ({ track: t })),
    ...queue.auto.map((t) => ({ track: t, label: 'Autoplay' })),
  ];
  if (!playing && !upcoming.length) {
    return <Empty icon="queue" title="Queue is empty"
      sub="Play a song and the queue will appear here." />;
  }
  return (
    <div className="queue-list">
      {playing && (
        <>
          <div className="queue-head">Now playing</div>
          <div className="q-row active">
            <div className="lib-cover"><Cover track={playing} /></div>
            <div className="lib-meta">
              <div className="lib-title">{playing.name}</div>
              <div className="lib-artist">{playing.artist}</div>
            </div>
            <span className="lib-dur">
              {playing.duration ? fmtTime(playing.duration) : '—'}
            </span>
          </div>
        </>
      )}
      {upcoming.length > 0 && <div className="queue-head">Up next</div>}
      {upcoming.map(({ track, label }, i) => (
        <div key={track.id + i} className="q-row"
          onClick={() => void playTrack(track)}>
          <div className="lib-cover"><Cover track={track} /></div>
          <div className="lib-meta">
            <div className="lib-title">{track.name}</div>
            <div className="lib-artist">
              {track.artist}{label ? ` · ${label}` : ''}
            </div>
          </div>
          <span className="lib-dur">
            {track.duration ? fmtTime(track.duration) : '—'}
          </span>
        </div>
      ))}
    </div>
  );
}
