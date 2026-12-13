// Floating segmented mini player (same markup/classes as legacy UI).

import { useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import { Cover } from '../../components/TrackItems';
import { fmtTime } from '../../lib/format';
import { useApp } from '../../lib/store';

export function useProgress() {
  const { audioRef, playing } = useApp();
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const tick = () => {
      setCur(audio.currentTime || 0);
      setDur(audio.duration || playing?.duration || 0);
    };
    const id = setInterval(tick, 250);
    tick();
    return () => clearInterval(id);
  }, [audioRef, playing]);
  return { cur, dur };
}

export function SeekBar({ className = 'mp-track' }: { className?: string }) {
  const { audioRef } = useApp();
  const { cur, dur } = useProgress();
  const pct = dur ? Math.min(100, (cur / dur) * 100) : 0;
  return (
    <div className={className}
      onClick={(e) => {
        const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
        const ratio = (e.clientX - rect.left) / rect.width;
        if (audioRef.current && dur) audioRef.current.currentTime = ratio * dur;
      }}>
      <div className={className === 'mp-track' ? 'mp-fill' : 'np-fill'}
        style={{ width: pct + '%' }} />
      <div className={className === 'mp-track' ? 'mp-edge' : 'np-edge'}
        style={{ left: pct + '%' }} />
    </div>
  );
}

export default function MiniPlayer() {
  const {
    playing, isPlaying, isBuffering, togglePlay, nextTrack, prevTrack, favorites,
    toggleFav, download, shuffle, setShuffle, repeat, setRepeat,
    settings, setSettings, setNpOpen, sidecar, setSidecar, lyrics,
    soundBlocked, fixSound,
  } = useApp();
  const { cur, dur } = useProgress();
  const [muted, setMuted] = useState(false);
  const fav = playing ? favorites.has(playing.id) : false;
  const activeLyric = (() => {
    if (!lyrics?.synced?.length) return '';
    let text = '';
    for (const line of lyrics.synced) {
      if (line.t <= cur) text = line.text; else break;
    }
    return text;
  })();

  return (
    <div className="miniplayer" aria-label="Player">
      <div className="mp-seg mp-now" onClick={() => playing && setNpOpen(true)}>
        <div className="mp-art">
          {playing ? <Cover track={playing} /> : <div className="ph" />}
        </div>
        <div className="mp-meta">
          <div className="mp-title">{playing?.name || 'Nothing playing'}</div>
          <div className="mp-sub">
            {isBuffering ? 'Loading audio…' : (playing?.artist || 'Pick a song to start listening')}
          </div>
        </div>
        <button className={`mp-heart${fav ? ' fav' : ''}`} aria-label="Favorite"
          onClick={(e) => { e.stopPropagation(); if (playing) toggleFav(playing); }}>
          <Icon name={fav ? 'heartFill' : 'heart'} size={18} />
        </button>
        <button className="mp-dl" title="Download" aria-label="Download"
          onClick={(e) => { e.stopPropagation(); if (playing) download(playing); }}>
          <Icon name="download" size={17} />
        </button>
      </div>
      <div className="mp-seg mp-progress">
        <div className="mp-lyric">{activeLyric}</div>
        <SeekBar />
        <div className="mp-times">
          <span>{fmtTime(cur)}</span><span>{fmtTime(dur)}</span>
        </div>
      </div>
      <button className={`mp-seg mp-shuffle${shuffle ? ' active' : ''}`}
        title="Shuffle" aria-label="Shuffle"
        onClick={() => setShuffle(!shuffle)}>
        <Icon name="shuffle" size={17} />
      </button>
      <div className="mp-seg mp-controls">
        <button className="mp-ctrl" title="Previous" aria-label="Previous"
          onClick={prevTrack}><Icon name="prev" size={19} /></button>
        <button className="mp-play" title="Play" aria-label="Play"
          onClick={togglePlay}>
          {isBuffering
            ? <span className="spinner" aria-label="Loading audio" />
            : <Icon name={isPlaying ? 'pause' : 'play'} size={20} />}
        </button>
        <button className="mp-ctrl" title="Next" aria-label="Next"
          onClick={() => nextTrack()}><Icon name="next" size={19} /></button>
      </div>
      <button className={`mp-seg mp-repeat${repeat !== 'off' ? ' active' : ''}`}
        title={`Repeat: ${repeat}`} aria-label="Repeat"
        onClick={() => setRepeat(
          repeat === 'off' ? 'all' : repeat === 'all' ? 'one' : 'off')}>
        <Icon name="repeat" size={17} />
        {repeat === 'one' && <span className="repeat-one">1</span>}
      </button>
      <div className="mp-seg mp-volume">
        <button className="mp-vol-btn" title="Volume" aria-label="Volume"
          onClick={() => setMuted(!muted)}>
          <Icon name={muted || settings.volume === 0 ? 'mute' : 'volume'} size={18} />
        </button>
        <div className="mp-vol-pop">
          <input type="range" min={0} max={100}
            value={muted ? 0 : settings.volume} aria-label="Volume level"
            onChange={(e) => {
              const v = Number(e.target.value);
              setMuted(false);
              setSettings({ volume: v });
            }} />
        </div>
      </div>
      <button className={`mp-seg mp-queue${sidecar === 'queue' ? ' active' : ''}`}
        title="Up Next" aria-label="Up Next"
        onClick={() => setSidecar(sidecar === 'queue' ? null : 'queue')}>
        <Icon name="queue" size={18} />
      </button>
      {soundBlocked && (
        <button className="mp-sound-alert"
          onClick={(e) => { e.stopPropagation(); void fixSound(); }}>
          Tap to enable sound
        </button>
      )}
    </div>
  );
}
