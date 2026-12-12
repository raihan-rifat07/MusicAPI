// Track card / row / shelf — same class names as the legacy UI.

import { fmtTime, imgUrl, PLACEHOLDER } from '../lib/format';
import { useApp } from '../lib/store';
import type { Track } from '../lib/types';
import Icon from './Icon';

export function Cover({ track, round = false }: { track: Partial<Track>; round?: boolean }) {
  return (
    <img src={imgUrl(track)} alt="" loading="lazy"
      className={round ? 'round' : undefined}
      onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }} />
  );
}

export function TrackCard({ track, context, index }: {
  track: Track; context?: Track[]; index?: number;
}) {
  const { playTrack, playing, isPlaying, togglePlay } = useApp();
  const active = playing?.id === track.id;
  return (
    <div className="track-card card" role="button" tabIndex={0}
      onClick={() => (active ? togglePlay() : playTrack(track, context, index))}>
      <div className="card-cover">
        <Cover track={track} />
        <button className="card-play" aria-label={`Play ${track.name}`}
          onClick={(e) => {
            e.stopPropagation();
            if (active) togglePlay(); else void playTrack(track, context, index);
          }}>
          <Icon name={active && isPlaying ? 'pause' : 'play'} size={18} />
        </button>
      </div>
      <div className="card-title">{track.name}</div>
      <div className="card-sub">{track.artist}</div>
    </div>
  );
}

export function EntityCard({ title, sub, image, round, onOpen, onPlay }: {
  title: string; sub: string; image?: string; round?: boolean;
  onOpen: () => void; onPlay?: () => void;
}) {
  return (
    <div className="track-card card" role="button" tabIndex={0} onClick={onOpen}>
      <div className={`card-cover${round ? ' round' : ''}`}>
        <img src={image || PLACEHOLDER} alt="" loading="lazy"
          onError={(e) => { (e.target as HTMLImageElement).src = PLACEHOLDER; }} />
        {onPlay && (
          <button className="card-play" aria-label={`Play ${title}`}
            onClick={(e) => { e.stopPropagation(); onPlay(); }}>
            <Icon name="play" size={18} />
          </button>
        )}
      </div>
      <div className="card-title">{title}</div>
      <div className="card-sub">{sub}</div>
    </div>
  );
}

export function TrackRow({ track, context, index, showAlbum = true }: {
  track: Track; context?: Track[]; index?: number; showAlbum?: boolean;
}) {
  const { playTrack, playing, isPlaying, favorites, toggleFav, queueNext,
    download } = useApp();
  const active = playing?.id === track.id;
  const fav = favorites.has(track.id);
  return (
    <div className={`lib-row${active ? ' active' : ''}`}
      onClick={() => void playTrack(track, context, index)}>
      <div className="lib-cover"><Cover track={track} /></div>
      <div className="lib-meta">
        <div className="lib-title">
          {track.name}
          {active && isPlaying && <span className="eq-bars"><i /><i /><i /></span>}
        </div>
        <div className="lib-artist">
          {track.artist}{showAlbum && track.album ? ` · ${track.album}` : ''}
        </div>
      </div>
      <button className="icon-btn lib-heart" aria-label="Add to queue"
        title="Add to queue"
        onClick={(e) => { e.stopPropagation(); queueNext(track); }}>
        <Icon name="plus" size={16} />
      </button>
      <button className="icon-btn lib-heart" aria-label="Download" title="Download"
        onClick={(e) => { e.stopPropagation(); download(track); }}>
        <Icon name="download" size={16} />
      </button>
      <button className={`icon-btn lib-heart${fav ? ' fav' : ''}`}
        aria-label="Favorite"
        onClick={(e) => { e.stopPropagation(); toggleFav(track); }}>
        <Icon name={fav ? 'heartFill' : 'heart'} size={16} />
      </button>
      <span className="lib-dur">{track.duration ? fmtTime(track.duration) : '—'}</span>
    </div>
  );
}

export function Shelf({ title, sub, children }: {
  title: string; sub?: string; children: React.ReactNode;
}) {
  return (
    <section className="shelf">
      <div className="shelf-head">
        <h2 className="shelf-title">{title}</h2>
        {sub && <span className="shelf-sub">{sub}</span>}
      </div>
      <div className="card-grid">{children}</div>
    </section>
  );
}

export function Empty({ icon, title, sub }: {
  icon: string; title: string; sub?: string;
}) {
  return (
    <div className="empty">
      <Icon name={icon} size={28} />
      <div className="empty-title">{title}</div>
      {sub && <div className="empty-sub">{sub}</div>}
    </div>
  );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="loading"><span className="spinner" /><span>{label}</span></div>
  );
}
