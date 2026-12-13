// Full-screen Now Playing: art, lyrics / queue / similar tabs, transport.

import { useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import { Cover, Empty, TrackRow } from '../../components/TrackItems';
import { fmtTime, normTrack } from '../../lib/format';
import { useApp } from '../../lib/store';
import type { Track } from '../../lib/types';
import { api } from '../../services/api';
import LyricsView from '../lyrics/LyricsView';
import FxPanel from './FxPanel';
import { SeekBar, useProgress } from './MiniPlayer';
import QueuePanel from './QueuePanel';

export default function NowPlaying() {
  const {
    npOpen, setNpOpen, playing, isPlaying, isBuffering, togglePlay, nextTrack, prevTrack,
    shuffle, setShuffle, repeat, setRepeat, favorites, toggleFav, download,
    settings, setSettings, openModal, ratings, rate, soundBlocked, fixSound,
  } = useApp();
  const { cur, dur } = useProgress();
  const [tab, setTab] = useState<'lyrics' | 'queue' | 'similar'>('lyrics');
  const [similar, setSimilar] = useState<Track[]>([]);
  // Lyrics dropdown (mobile only): the lyrics panel collapses behind
  // the song-title header — tap it to expand/collapse. Desktop keeps
  // the current always-open behaviour.
  const [lyricsOpen, setLyricsOpen] = useState(
    () => typeof window === 'undefined' || window.innerWidth > 768);
  const isMobileView = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(max-width: 768px)').matches;

  useEffect(() => {
    if (!npOpen || tab !== 'similar' || !playing) return;
    api<unknown[]>('/api/recommendations/' + encodeURIComponent(playing.id))
      .then((recs) => setSimilar(
        (Array.isArray(recs) ? recs : []).map(normTrack)))
      .catch(() => setSimilar([]));
  }, [npOpen, tab, playing?.id]); // eslint-disable-line

  if (!npOpen || !playing) return null;
  const fav = favorites.has(playing.id);
  const stars = ratings[playing.id] || 0;

  return (
    <div className="now-playing open" aria-label="Now Playing">
      <div className="np-bg" style={{
        backgroundImage: `url(${playing.image})`,
      }} />
      <div className="np-top-tabs">
        {(['lyrics', 'queue', 'similar'] as const).map((t) => (
          <button key={t} className={`np-tab${tab === t ? ' active' : ''}`}
            onClick={() => setTab(t)}>
            {t === 'lyrics' ? 'Now Playing' : t === 'queue' ? 'Queue' : 'Similar'}
          </button>
        ))}
      </div>
      <div className="np-body">
        <div className={`np-left-col${tab === 'lyrics' && !lyricsOpen ? ' lyrics-collapsed' : ''}`}>
          <div className="np-lyrics-head" role="button" tabIndex={0}
            aria-expanded={lyricsOpen}
            aria-label={tab === 'lyrics' ? 'Toggle lyrics' : undefined}
            onClick={() => {
              if (tab === 'lyrics' && isMobileView()) setLyricsOpen((v) => !v);
            }}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && tab === 'lyrics' && isMobileView()) {
                e.preventDefault();
                setLyricsOpen((v) => !v);
              }
            }}>
            <div className="np-lt">{playing.name}</div>
            <div className="np-la">{playing.artist}</div>
            <div className="np-div" />
            {tab === 'lyrics' && (
              <span className={`np-lyr-chev${lyricsOpen ? ' open' : ''}`}
                aria-hidden="true">
                <Icon name="chevronDown" size={18} />
              </span>
            )}
          </div>
          <div className="np-panel">
            {tab === 'lyrics' && <LyricsView />}
            {tab === 'queue' && <QueuePanel />}
            {tab === 'similar' && (similar.length
              ? similar.map((t, i) => (
                  <TrackRow key={t.id + i} track={t} context={similar} index={i} />))
              : <Empty icon="radio" title="No similar songs" />)}
          </div>
        </div>
        <div className="np-right-col">
          <div className="np-art np-cover">
            <Cover track={playing} />
          </div>
          <div className="np-meta">
            <div style={{ minWidth: 0 }}>
              <div className="t">{playing.name}</div>
              <div className="s">{playing.artist}
                {playing.album ? ` · ${playing.album}` : ''}</div>
              <div className="np-stars" aria-label="Rate this song">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n}
                    className={`np-star${stars >= n ? ' on' : ''}`}
                    aria-label={`${n} stars`}
                    onClick={() => rate(playing, stars === n ? 0 : n)}>
                    <Icon name="star" size={16} />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      {soundBlocked && (
        <button className="np-sound-alert" onClick={() => void fixSound()}>
          <Icon name="volume" size={16} /> Tap to enable sound
        </button>
      )}
      <div className="np-bottom-bar">
        <button className="np-icon-btn np-collapse" title="Close"
          aria-label="Close" onClick={() => setNpOpen(false)}>
          <Icon name="chevronDown" size={20} />
        </button>
        <div className="np-seek">
          <SeekBar className="np-track" />
          <div className="np-times">
            <span>{fmtTime(cur)}</span><span>{fmtTime(dur)}</span>
          </div>
        </div>
        <button className={`np-shuffle${shuffle ? ' active' : ''}`} title="Shuffle"
          aria-label="Shuffle" onClick={() => setShuffle(!shuffle)}>
          <Icon name="shuffle" size={18} />
        </button>
        <div className="np-transport">
          <button title="Previous" aria-label="Previous" onClick={prevTrack}>
            <Icon name="prev" size={22} />
          </button>
          <button className="np-play" title="Play" aria-label="Play"
            onClick={togglePlay}>
            {isBuffering
              ? <span className="spinner" aria-label="Loading audio" />
              : <Icon name={isPlaying ? 'pause' : 'play'} size={24} />}
          </button>
          <button title="Next" aria-label="Next" onClick={() => nextTrack()}>
            <Icon name="next" size={22} />
          </button>
        </div>
        <button className={`np-repeat${repeat !== 'off' ? ' active' : ''}`} title="Repeat"
          aria-label="Repeat"
          onClick={() => setRepeat(
            repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off')}>
          <Icon name="repeat" size={18} />
        </button>
        <button className={`np-heart${fav ? ' fav' : ''}`} aria-label="Favorite"
          onClick={() => toggleFav(playing)}>
          <Icon name={fav ? 'heartFill' : 'heart'} size={19} />
        </button>
        <button className="np-mute" title="Mute" aria-label="Mute"
          onClick={() => setSettings({ volume: settings.volume ? 0 : 80 })}>
          <Icon name={settings.volume ? 'volume' : 'mute'} size={19} />
        </button>
        <input type="range" min={0} max={100} value={settings.volume}
          aria-label="Volume"
          onChange={(e) => setSettings({ volume: Number(e.target.value) })} />
        <button className="np-eq" title="Equalizer & FX" aria-label="Equalizer and effects"
          onClick={() => openModal(<FxPanel />)}>
          <Icon name="eq" size={19} />
        </button>
        <button className="np-download" title="Download" aria-label="Download"
          onClick={() => download(playing)}>
          <Icon name="download" size={19} />
        </button>
      </div>
    </div>
  );
}
