// Settings: Sargam-style sections (Appearance, Playback, Audio,
// Lyrics, Notifications, Privacy, Scrobbling, Data). Appearance and
// playback prefs apply live via the store; account prefs sync through
// GET/PUT /api/settings, guests keep localStorage.

import { useEffect, useRef, useState } from 'react';
import Icon from '../../components/Icon';
import { APP_VERSION } from '../../lib/config';
import { store } from '../../lib/format';
import { DEFAULT_SETTINGS, useApp, type Settings } from '../../lib/store';
import { api, post, put } from '../../services/api';
import { LyricStylePicker } from '../lyrics/LyricsView';
import ImportPanel from '../library/ImportPanel';
import { AudioEngine, EQ_PRESETS } from '../player/engine';
import { runUpdateCheck } from '../update/useUpdateCheck';

const ACCENTS = [
  { key: 'neutral', name: 'Neutral', color: '#F5F5F4' },
  { key: 'lilac', name: 'Lilac', color: '#D6B0FA' },
  { key: 'sky', name: 'Sky', color: '#8EC5FF' },
  { key: 'mint', name: 'Mint', color: '#8FE3C0' },
  { key: 'sun', name: 'Sun', color: '#F6C453' },
  { key: 'rose', name: 'Rose', color: '#FF9EB5' },
  { key: 'flame', name: 'Flame', color: '#FF9A5C' },
];

interface Notice { id: number; title: string; body: string; read: boolean }

function Section({ title, children }: {
  title: string; children: React.ReactNode;
}) {
  return (
    <section className="set-section">
      <h3 className="set-head">{title}</h3>
      {children}
    </section>
  );
}

function Row({ label, sub, children }: {
  label: string; sub?: string; children: React.ReactNode;
}) {
  return (
    <div className="set-row">
      <span className="set-label">{label}
        {sub && <small className="set-sub">{sub}</small>}
      </span>
      {children}
    </div>
  );
}

function Toggle({ value, onChange, label }: {
  value: boolean; onChange: (v: boolean) => void; label: string;
}) {
  return (
    <button type="button" role="switch" aria-checked={value}
      aria-label={label}
      className={`set-switch${value ? ' on' : ''}`}
      onClick={() => onChange(!value)}>
      <span className="set-switch-knob" />
    </button>
  );
}

function Seg<T extends string | number>({ value, options, onChange }: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="seg-tabs set-seg">
      {options.map((o) => (
        <button key={String(o.value)}
          className={value === o.value ? 'active' : ''}
          onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

function Slider({ value, min, max, step, format, onChange, label }: {
  value: number; min: number; max: number; step: number;
  format: (v: number) => string; onChange: (v: number) => void;
  label: string;
}) {
  return (
    <span className="set-slider">
      <input type="range" aria-label={label} min={min} max={max}
        step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))} />
      <span className="fx-val">{format(value)}</span>
    </span>
  );
}

export default function SettingsModal() {
  const { settings, setSettings, resetSettings, closeModal, source,
    setSource, user, openModal, toast, engineRef, audioRef, setSoundBlocked } = useApp();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [lbToken, setLbToken] = useState('');
  const [lfm, setLfm] = useState({ key: '', secret: '', session: '' });
  const [configured, setConfigured] = useState(
    { lastfm: false, listenbrainz: false });
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<Settings>) => setSettings(patch);

  useEffect(() => {
    if (!user) return;
    api<{ notifications: Notice[] }>('/api/notifications')
      .then((d) => setNotices(Array.isArray(d.notifications) ? d.notifications : [])).catch(() => {});
    api<{ settings: { lastfmConfigured: boolean; listenbrainzConfigured: boolean } }>(
      '/api/settings')
      .then((d) => setConfigured({
        lastfm: d.settings.lastfmConfigured,
        listenbrainz: d.settings.listenbrainzConfigured,
      })).catch(() => {});
  }, [user]);

  const applyEqPreset = (name: string) => {
    set({ eqPreset: name });
    if (!engineRef.current) {
      engineRef.current = new AudioEngine(audioRef.current);
      engineRef.current.onSilent = (v) => setSoundBlocked(v);
    }
    const engine = engineRef.current;
    engine.eq.preset = name;
    engine.eq.gains = [...(EQ_PRESETS[name] || EQ_PRESETS.Flat)];
    engine.eq.on = name !== 'Flat';
    engine.ensureGraphIfNeeded();
    engine.saveEq();
  };

  const applySleep = (minutes: number) => {
    set({ sleepDefault: minutes });
    if (!engineRef.current) return;
    if (minutes > 0) engineRef.current.setSleep(minutes);
    else engineRef.current.cancelSleep();
  };

  const exportSettings = () => {
    const blob = new Blob(
      [JSON.stringify({ settings, source }, null, 2)],
      { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'musicapi-settings.json';
    a.click();
    URL.revokeObjectURL(a.href);
    toast('Settings exported', 'success');
  };

  const importSettings = async (file: File) => {
    try {
      const data = JSON.parse(await file.text()) as {
        settings?: Partial<Settings>; source?: string;
      };
      const incoming = data.settings || (data as Partial<Settings>);
      const clean: Partial<Settings> = {};
      for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
        if (incoming[key] !== undefined &&
            typeof incoming[key] === typeof DEFAULT_SETTINGS[key]) {
          (clean as Record<string, unknown>)[key] = incoming[key];
        }
      }
      if (!Object.keys(clean).length) throw new Error('empty');
      set(clean);
      if (data.source) setSource(data.source);
      toast('Settings imported', 'success');
    } catch {
      toast('That file is not a settings export', 'error');
    }
  };

  return (
    <div className="settings-modal">
      <div className="modal-head">
        <h2>Settings</h2>
        <button className="icon-btn" onClick={closeModal} aria-label="Close">
          <Icon name="x" size={16} />
        </button>
      </div>

      <Section title="Appearance">
        <Row label="Theme">
          <Seg value={settings.theme}
            options={[{ value: 'dark', label: 'Dark' },
              { value: 'light', label: 'Light' }]}
            onChange={(v) => set({ theme: v })} />
        </Row>
        <Row label="Accent" sub="Colour used for highlights and active states">
          <div className="accent-dots">
            {ACCENTS.map((a) => (
              <button key={a.key} title={a.name} aria-label={a.name}
                className={`accent-dot${settings.accent === a.key ? ' active' : ''}`}
                style={{ '--dot': a.color } as React.CSSProperties}
                onClick={() => set({ accent: a.key })} />
            ))}
            <label className="accent-custom" title="Custom accent colour">
              <input type="color" aria-label="Custom accent colour"
                value={settings.customAccent}
                onChange={(e) => set({
                  accent: 'custom', customAccent: e.target.value,
                })} />
              <span className={
                `accent-dot accent-dot-custom${settings.accent === 'custom' ? ' active' : ''}`}
                style={{ '--dot': settings.customAccent } as React.CSSProperties} />
            </label>
          </div>
        </Row>
        <Row label="Font">
          <Seg value={settings.font}
            options={[{ value: 'archivo', label: 'Archivo' },
              { value: 'system', label: 'System' },
              { value: 'serif', label: 'Serif' },
              { value: 'mono', label: 'Mono' }]}
            onChange={(v) => set({ font: v })} />
        </Row>
        <Row label="Text size">
          <Slider label="Text size" value={settings.textSize}
            min={90} max={115} step={5} format={(v) => v + '%'}
            onChange={(v) => set({ textSize: v })} />
        </Row>
        <Row label="Corner radius">
          <Slider label="Corner radius" value={settings.radius}
            min={4} max={28} step={2} format={(v) => v + 'px'}
            onChange={(v) => set({ radius: v })} />
        </Row>
        <Row label="Density">
          <Seg value={settings.density}
            options={[{ value: 'comfortable', label: 'Comfortable' },
              { value: 'compact', label: 'Compact' }]}
            onChange={(v) => set({ density: v })} />
        </Row>
        <Row label="Glass blur" sub="Frost strength on panels and bars">
          <Slider label="Glass blur" value={settings.glassBlur}
            min={0} max={48} step={2} format={(v) => v + 'px'}
            onChange={(v) => set({ glassBlur: v })} />
        </Row>
        <Row label="Glass tint" sub="How solid the frosted fill is">
          <Slider label="Glass tint" value={settings.glassTint}
            min={20} max={92} step={2} format={(v) => v + '%'}
            onChange={(v) => set({ glassTint: v })} />
        </Row>
        <Row label="Dock labels" sub="Show names under navigation icons">
          <Toggle label="Dock labels" value={settings.dockLabels}
            onChange={(v) => set({ dockLabels: v })} />
        </Row>
        <Row label="Less motion" sub="Turn off animation and transitions">
          <Toggle label="Less motion" value={settings.lessMotion}
            onChange={(v) => set({ lessMotion: v })} />
        </Row>
        <Row label="Artwork background"
          sub="Tint screens with the current cover art">
          <Toggle label="Artwork background" value={settings.artworkBg}
            onChange={(v) => set({ artworkBg: v })} />
        </Row>
      </Section>

      <Section title="Playback">
        <Row label="Crossfade" sub="Blend the end of one song into the next">
          <Toggle label="Crossfade" value={settings.crossfadeOn}
            onChange={(v) => set({ crossfadeOn: v })} />
        </Row>
        {settings.crossfadeOn && (
          <Row label="Crossfade duration">
            <Slider label="Crossfade duration" value={settings.crossfadeSec}
              min={1} max={12} step={1} format={(v) => v + 's'}
              onChange={(v) => set({ crossfadeSec: v })} />
          </Row>
        )}
        <Row label="Keep playing" sub="Autoplay similar songs when the queue ends">
          <Toggle label="Keep playing" value={settings.autoplay}
            onChange={(v) => set({ autoplay: v })} />
        </Row>
        <Row label="Same volume" sub="Normalise loudness between songs">
          <Toggle label="Same volume" value={settings.normalise}
            onChange={(v) => set({ normalise: v })} />
        </Row>
        <Row label="Hide bad words"
          sub="Hide tracks flagged explicit where the source reports it">
          <Toggle label="Hide bad words" value={settings.explicitFilter}
            onChange={(v) => set({ explicitFilter: v })} />
        </Row>
        <Row label="Music source">
          <Seg value={source}
            options={['both', 'jiosaavn', 'spotify', 'gaana', 'apple',
              'soundcloud'].map((s) => ({
                value: s, label: s === 'both' ? 'All' : s,
              }))}
            onChange={setSource} />
        </Row>
      </Section>

      <Section title="Audio">
        <Row label="Audio quality">
          <Seg value={settings.quality}
            options={['96kbps', '160kbps', '320kbps'].map((q) => ({
              value: q, label: q,
            }))}
            onChange={(v) => set({ quality: v })} />
        </Row>
        <Row label="Sound preset">
          <Seg value={settings.eqPreset}
            options={Object.keys(EQ_PRESETS).map((name) => ({
              value: name, label: name,
            }))}
            onChange={applyEqPreset} />
        </Row>
        <Row label="Hearing safety" sub="Cap the maximum volume">
          <Toggle label="Hearing safety" value={settings.hearingSafety}
            onChange={(v) => set({ hearingSafety: v })} />
        </Row>
        {settings.hearingSafety && (
          <Row label="Volume cap">
            <Slider label="Volume cap" value={settings.volumeCap}
              min={20} max={100} step={5} format={(v) => v + '%'}
              onChange={(v) => set({ volumeCap: v })} />
          </Row>
        )}
        <Row label="Skip silence" sub="Jump over long quiet passages">
          <Toggle label="Skip silence" value={settings.silenceSkip}
            onChange={(v) => set({ silenceSkip: v })} />
        </Row>
        <Row label="Sleep timer default"
          sub="Start this timer when playback begins">
          <Seg value={settings.sleepDefault}
            options={[0, 15, 30, 45, 60].map((m) => ({
              value: m, label: m === 0 ? 'Off' : m + 'm',
            }))}
            onChange={applySleep} />
        </Row>
        <Row label="8D rotation speed">
          <Slider label="8D rotation speed" value={settings.eightDSpeed}
            min={0.03} max={0.5} step={0.01}
            format={(v) => v.toFixed(2) + ' Hz'}
            onChange={(v) => set({ eightDSpeed: v })} />
        </Row>
      </Section>

      <Section title="Lyrics">
        <div className="set-row set-col">
          <span className="set-label">Lyrics style</span>
          <LyricStylePicker />
        </div>
        <Row label="Romanisation" sub="Show Hindi and Bangla lyrics in Latin script">
          <Toggle label="Romanisation" value={settings.lyricRoman}
            onChange={(v) => set({ lyricRoman: v })} />
        </Row>
        <Row label="Lyric text size">
          <Slider label="Lyric text size" value={settings.lyricFontSize}
            min={15} max={28} step={1} format={(v) => v + 'px'}
            onChange={(v) => set({ lyricFontSize: v })} />
        </Row>
      </Section>

      <Section title="Notifications">
        <Row label="Email notifications">
          <Toggle label="Email notifications" value={settings.notifyEmail}
            onChange={(v) => set({ notifyEmail: v })} />
        </Row>
        <Row label="New music alerts">
          <Toggle label="New music alerts" value={settings.notifyNewMusic}
            onChange={(v) => set({ notifyNewMusic: v })} />
        </Row>
        <Row label="Playlist news">
          <Toggle label="Playlist news" value={settings.notifyPlaylist}
            onChange={(v) => set({ notifyPlaylist: v })} />
        </Row>
        <Row label="Weekly summary">
          <Toggle label="Weekly summary" value={settings.notifyWeekly}
            onChange={(v) => set({ notifyWeekly: v })} />
        </Row>
        {user && (
          <>
            {notices.length ? notices.map((n) => (
              <div key={n.id} className={`notice${n.read ? '' : ' unread'}`}>
                <strong>{n.title}</strong>
                <span>{n.body}</span>
              </div>
            )) : <p className="modal-note">No notifications.</p>}
            {notices.some((n) => !n.read) && (
              <div className="modal-actions">
                <button className="btn-ghost" onClick={async () => {
                  await post('/api/notifications/read', {});
                  setNotices(notices.map((n) => ({ ...n, read: true })));
                }}>Mark all read</button>
              </div>
            )}
          </>
        )}
      </Section>

      <Section title="Privacy">
        <Row label="Private session"
          sub="Pause history recording and scrobbling">
          <Toggle label="Private session" value={settings.privateSession}
            onChange={(v) => set({ privateSession: v })} />
        </Row>
        <Row label="Show listening activity"
          sub="Let others see what you are playing">
          <Toggle label="Show listening activity"
            value={settings.showActivity}
            onChange={(v) => set({ showActivity: v })} />
        </Row>
        <p className="modal-note">
          {user
            ? `Signed in as ${user.name || user.email}. Your library and `
              + 'settings sync to your account.'
            : 'Guest mode: playlists, favorites, history and settings are '
              + 'stored only in this browser. Sign in to sync.'}
        </p>
      </Section>

      {user && (
        <Section title="Scrobbling">
          <div className="form-row">
            <input className="form-input"
              placeholder={configured.listenbrainz
                ? 'ListenBrainz token saved — paste to replace'
                : 'ListenBrainz user token'}
              value={lbToken} onChange={(e) => setLbToken(e.target.value)} />
          </div>
          <div className="form-row">
            <input className="form-input"
              placeholder={configured.lastfm
                ? 'Last.fm API key saved — paste to replace'
                : 'Last.fm API key'}
              value={lfm.key}
              onChange={(e) => setLfm({ ...lfm, key: e.target.value })} />
          </div>
          <div className="form-row">
            <input className="form-input" placeholder="Last.fm shared secret"
              value={lfm.secret}
              onChange={(e) => setLfm({ ...lfm, secret: e.target.value })} />
          </div>
          <div className="form-row">
            <input className="form-input" placeholder="Last.fm session key"
              value={lfm.session}
              onChange={(e) => setLfm({ ...lfm, session: e.target.value })} />
          </div>
          <div className="modal-actions">
            <button className="btn-primary" onClick={async () => {
              await put('/api/settings', {
                ...(lbToken ? { listenbrainzToken: lbToken } : {}),
                ...(lfm.key ? { lastfmApiKey: lfm.key } : {}),
                ...(lfm.secret ? { lastfmSecret: lfm.secret } : {}),
                ...(lfm.session ? { lastfmSessionKey: lfm.session } : {}),
              });
              toast('Scrobble settings saved', 'success');
            }}>Save scrobble keys</button>
          </div>
        </Section>
      )}

      <Section title="Data">
        <Row label="Import playlist">
          <button className="btn-ghost"
            onClick={() => openModal(<ImportPanel />)}>
            Spotify / YouTube / CSV
          </button>
        </Row>
        <Row label="Export settings" sub="Download your preferences as JSON">
          <button className="btn-ghost" onClick={exportSettings}>
            Export
          </button>
        </Row>
        <Row label="Import settings" sub="Apply a settings file you exported">
          <button className="btn-ghost"
            onClick={() => fileRef.current?.click()}>
            Import
          </button>
          <input ref={fileRef} type="file" accept="application/json,.json"
            hidden aria-label="Import settings file"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importSettings(f);
              e.target.value = '';
            }} />
        </Row>
        <Row label="Reset settings" sub="Restore every preference to its default">
          <button className="btn-ghost" onClick={() => {
            resetSettings();
            setSource('both');
            store.set('source', 'both');
            toast('Settings reset to defaults', 'success');
          }}>Reset</button>
        </Row>
      </Section>

      <Section title="About">
        <Row label="Version" sub={`MusicAPI ${APP_VERSION}`}>
          <button className="btn-ghost" disabled={checkingUpdate}
            onClick={async () => {
              setCheckingUpdate(true);
              const status = await runUpdateCheck(true);
              setCheckingUpdate(false);
              if (status === 'up-to-date') {
                toast('MusicAPI is up to date', 'success');
              } else if (status === 'available') {
                closeModal();
              } else if (status === 'error') {
                toast('Could not check for updates', 'error');
              }
            }}>
            {checkingUpdate ? 'Checking…' : 'Check for updates'}
          </button>
        </Row>
      </Section>
    </div>
  );
}
