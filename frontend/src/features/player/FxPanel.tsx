// EQ + Sargam FX panel: crossfade, reverb, echo, chorus, 8D, vocal
// remover, normalisation, speed/pitch, silence skip, sleep timer,
// hearing-safety volume cap.

import { useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import { useApp } from '../../lib/store';
import { AudioEngine, EQ_FREQS, EQ_PRESETS, type FxSettings } from './engine';

function Toggle({ label, value, onChange }: {
  label: string; value: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <div className="set-row">
      <span>{label}</span>
      <button className={`btn-ghost${value ? ' active' : ''}`}
        onClick={() => onChange(!value)}>{value ? 'On' : 'Off'}</button>
    </div>
  );
}

function Slider({ label, value, min, max, step, format, onChange }: {
  label: string; value: number; min: number; max: number; step: number;
  format: (v: number) => string; onChange: (v: number) => void;
}) {
  return (
    <div className="set-row fx-slider">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))} />
      <span className="fx-val">{format(value)}</span>
    </div>
  );
}

export default function FxPanel() {
  const { engineRef, audioRef, closeModal, toast, setSettings, setSoundBlocked } = useApp();
  const [, force] = useState(0);
  const [sleepLeft, setSleepLeft] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      const ends = engineRef.current?.sleepEndsAt || 0;
      setSleepLeft(ends ? Math.max(0, Math.round((ends - Date.now()) / 1000)) : 0);
    }, 1000);
    return () => clearInterval(id);
  }, [engineRef]);

  if (!engineRef.current) {
    // Engine is created on first play; create it now bound to the element.
    engineRef.current = new AudioEngine(audioRef.current);
    engineRef.current.onSilent = (v) => setSoundBlocked(v);
  }
  const engine = engineRef.current;
  const fx = engine.fx;
  const set = (patch: Partial<FxSettings>) => {
    Object.assign(engine.fx, patch);
    engine.saveFx();
    // Keep Settings in step for the fields it also exposes.
    setSettings({
      ...(patch.crossfade !== undefined
        ? { crossfadeOn: patch.crossfade > 0,
            ...(patch.crossfade > 0 ? { crossfadeSec: patch.crossfade } : {}) }
        : {}),
      ...(patch.normalise !== undefined ? { normalise: patch.normalise } : {}),
      ...(patch.silenceSkip !== undefined
        ? { silenceSkip: patch.silenceSkip } : {}),
      ...(patch.volumeCap !== undefined
        ? { hearingSafety: patch.volumeCap < 100, volumeCap: patch.volumeCap }
        : {}),
      ...(patch.eightDSpeed !== undefined
        ? { eightDSpeed: patch.eightDSpeed } : {}),
    });
    force((n) => n + 1);
    // The patch above may have switched an FX on/off — (re)build the
    // graph only while something actually needs it.
    engine.ensureGraphIfNeeded();
  };
  const pct = (v: number) => Math.round(v * 100) + '%';

  return (
    <div>
      <div className="modal-head">
        <h2>Equalizer &amp; FX</h2>
        <button className="icon-btn" onClick={closeModal} aria-label="Close">
          <Icon name="x" size={16} />
        </button>
      </div>

      <div className="set-row">
        <span>Equalizer</span>
        <button className={`btn-ghost${engine.eq.on ? ' active' : ''}`}
          onClick={() => {
            engine.eq.on = !engine.eq.on;
            engine.ensureGraphIfNeeded();
            engine.saveEq();
            force((n) => n + 1);
          }}>{engine.eq.on ? 'On' : 'Off'}</button>
      </div>
      <div className="eq-presets">
        {Object.keys(EQ_PRESETS).map((name) => (
          <button key={name}
            className={`chip${engine.eq.preset === name ? ' active' : ''}`}
            onClick={() => {
              engine.eq.preset = name;
              engine.eq.gains = [...EQ_PRESETS[name]];
              engine.eq.on = true;
              engine.ensureGraphIfNeeded();
              engine.saveEq();
              setSettings({ eqPreset: name });
              force((n) => n + 1);
            }}>{name}</button>
        ))}
      </div>
      <div className="eq-grid">
        {EQ_FREQS.map((f, i) => (
          <label key={f} className="eq-band">
            <input type="range" min={-12} max={12} step={1}
              value={engine.eq.gains[i] || 0}
              onChange={(e) => {
                engine.eq.gains[i] = Number(e.target.value);
                engine.eq.preset = 'Custom';
                engine.eq.on = true;
                engine.ensureGraphIfNeeded();
                engine.saveEq();
                force((n) => n + 1);
              }} />
            <span>{f >= 1000 ? `${f / 1000}k` : f}</span>
          </label>
        ))}
      </div>

      <h3 className="fx-head">Effects</h3>
      <Toggle label="Reverb" value={fx.reverb}
        onChange={(v) => { set({ reverb: v }); }} />
      {fx.reverb && <Slider label="Reverb amount" value={fx.reverbAmount}
        min={0} max={1} step={0.05} format={pct}
        onChange={(v) => set({ reverbAmount: v })} />}
      <Toggle label="Echo" value={fx.echo}
        onChange={(v) => { set({ echo: v }); }} />
      {fx.echo && <>
        <Slider label="Echo amount" value={fx.echoAmount}
          min={0} max={1} step={0.05} format={pct}
          onChange={(v) => set({ echoAmount: v })} />
        <Slider label="Echo time" value={fx.echoTime}
          min={0.05} max={1} step={0.01}
          format={(v) => v.toFixed(2) + 's'}
          onChange={(v) => set({ echoTime: v })} />
      </>}
      <Toggle label="Chorus" value={fx.chorus}
        onChange={(v) => { set({ chorus: v }); }} />
      <Toggle label="8D audio" value={fx.eightD}
        onChange={(v) => { set({ eightD: v }); }} />
      {fx.eightD && <Slider label="8D speed" value={fx.eightDSpeed}
        min={0.03} max={0.5} step={0.01}
        format={(v) => v.toFixed(2) + ' Hz'}
        onChange={(v) => set({ eightDSpeed: v })} />}
      <Toggle label="Vocal remover" value={fx.vocalRemover}
        onChange={(v) => { set({ vocalRemover: v }); }} />
      <Toggle label="Loudness normalisation" value={fx.normalise}
        onChange={(v) => { set({ normalise: v }); }} />

      <h3 className="fx-head">Playback</h3>
      <Slider label="Crossfade" value={fx.crossfade}
        min={0} max={12} step={1}
        format={(v) => (v === 0 ? 'Off' : v + 's')}
        onChange={(v) => set({ crossfade: v })} />
      <Slider label="Speed" value={fx.speed}
        min={0.5} max={2} step={0.05}
        format={(v) => v.toFixed(2) + '×'}
        onChange={(v) => set({ speed: v })} />
      <Toggle label="Preserve pitch" value={fx.preservePitch}
        onChange={(v) => set({ preservePitch: v })} />
      <Toggle label="Skip silence" value={fx.silenceSkip}
        onChange={(v) => { set({ silenceSkip: v }); }} />
      <Slider label="Hearing-safety cap" value={fx.volumeCap}
        min={20} max={100} step={5} format={(v) => v + '%'}
        onChange={(v) => set({ volumeCap: v })} />

      <h3 className="fx-head">Sleep timer</h3>
      <div className="eq-presets">
        {[5, 10, 15, 30, 45, 60].map((m) => (
          <button key={m} className="chip"
            onClick={() => {
              engine.setSleep(m);
              toast(`Sleep timer: ${m} minutes`, 'success');
              force((n) => n + 1);
            }}>{m}m</button>
        ))}
        {sleepLeft > 0 && (
          <button className="chip active"
            onClick={() => { engine.cancelSleep(); force((n) => n + 1); }}>
            Cancel ({Math.floor(sleepLeft / 60)}:
            {String(sleepLeft % 60).padStart(2, '0')})
          </button>
        )}
      </div>
    </div>
  );
}

