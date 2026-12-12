// Synced lyrics with 8 selectable styles: the original 4 (Classic,
// Focus, Minimal, Card) + Sargam's 4 (Liquid, Karaoke, Glow, Capsule).
// Word-level highlighting when the provider supplies word timings.

import { useEffect, useMemo, useRef, useState } from 'react';
import { Empty, Loading } from '../../components/TrackItems';
import { store } from '../../lib/format';
import { useApp } from '../../lib/store';
import { romanize } from './romanize';

export const LYRIC_STYLES = [
  { key: 'classic', label: 'Classic' },
  { key: 'focus', label: 'Focus' },
  { key: 'minimal', label: 'Minimal' },
  { key: 'card', label: 'Card' },
  { key: 'liquid', label: 'Liquid' },
  { key: 'karaoke', label: 'Karaoke' },
  { key: 'glow', label: 'Glow' },
  { key: 'capsule', label: 'Capsule' },
] as const;

export function useLyricStyle() {
  const [style, setStyleState] = useState(
    () => store.get('lyric_style', 'liquid'));
  const [roman, setRomanState] = useState(
    () => store.get('lyric_roman', false));
  const setStyle = (s: string) => { setStyleState(s); store.set('lyric_style', s); };
  const setRoman = (v: boolean) => { setRomanState(v); store.set('lyric_roman', v); };
  return { style, setStyle, roman, setRoman };
}

export function LyricStylePicker() {
  const { style, setStyle, roman, setRoman } = useLyricStyle();
  return (
    <div className="lyric-picker">
      <div className="seg-tabs lyric-style-tabs">
        {LYRIC_STYLES.map((s) => (
          <button key={s.key} className={style === s.key ? 'active' : ''}
            onClick={() => setStyle(s.key)}>{s.label}</button>
        ))}
      </div>
      <button className={`btn-ghost lyric-roman${roman ? ' active' : ''}`}
        onClick={() => setRoman(!roman)} title="Romanise Hindi/Bangla lyrics">
        Roman {roman ? 'On' : 'Off'}
      </button>
    </div>
  );
}

export default function LyricsView({ compact = false }: { compact?: boolean }) {
  const { lyrics, lyricsLoading, playing, audioRef } = useApp();
  const { style, roman } = useLyricStyle();
  const [activeIdx, setActiveIdx] = useState(-1);
  const [now, setNow] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  const lines = useMemo(() => {
    const synced = lyrics?.synced || [];
    const out: { t: number; text: string; words?: typeof synced[0]['words']; dot?: boolean }[] = [];
    synced.forEach((line, i) => {
      const prev = synced[i - 1];
      if (prev && line.t - prev.t > 8) {
        out.push({ t: prev.t + 2, text: '• • •', dot: true });
      }
      out.push(line);
    });
    return out;
  }, [lyrics]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    let raf = 0;
    const tick = () => {
      const t = audio.currentTime;
      setNow(t);
      let idx = -1;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].t <= t) idx = i; else break;
      }
      setActiveIdx((prev) => (prev === idx ? prev : idx));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [audioRef, lines]);

  useEffect(() => {
    const box = boxRef.current;
    const el = box?.querySelector('.lyric-line.active');
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [activeIdx]);

  if (lyricsLoading) return <Loading label="Loading lyrics…" />;
  if (!lyrics || (!lines.length && !lyrics.plain)) {
    return (
      <Empty icon="quote" title="No lyrics"
        sub={playing ? 'No synced lyrics found for this song.'
                     : 'Play a song to see its lyrics.'} />
    );
  }

  const lvl = lyrics.syncLevel === 'word' ? ' · word-synced'
    : lyrics.syncLevel === 'line' ? ' · line-synced' : '';

  return (
    <div className={compact ? 'sc-lyrics-wrap' : 'np-lyrics-wrap'}>
      <div className="lyrics-src">Lyrics · {lyrics.provider}{lvl}</div>
      <LyricStylePicker />
      <div ref={boxRef} className={compact ? 'sc-lyrics' : 'np-lyrics'}
        data-lyric-style={style}>
        {lines.length ? lines.map((line, i) => (
          <div key={i}
            className={`lyric-line${line.dot ? ' lyr-dot' : ''}${i === activeIdx ? ' active' : ''}${i < activeIdx ? ' past' : ''}`}
            data-t={line.t}
            onClick={() => {
              if (audioRef.current && !line.dot) {
                audioRef.current.currentTime = line.t;
              }
            }}>
            {line.words?.length && i === activeIdx
              ? line.words.map((w, wi) => (
                  <span key={wi}
                    className={`lw${now >= w.t0 ? ' lw-on' : ''}${now >= w.t0 && now <= w.t1 ? ' lw-now' : ''}`}>
                    {roman ? romanize(w.text) : w.text}{' '}
                  </span>
                ))
              : (roman ? romanize(line.text) : line.text)}
          </div>
        )) : lyrics.plain.split('\n').filter((x) => x.trim()).map((l, i) => (
          <div key={i} className="lyric-line">{roman ? romanize(l) : l}</div>
        ))}
      </div>
    </div>
  );
}
