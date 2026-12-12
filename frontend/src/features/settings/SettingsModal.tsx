// Settings: theme/accent (existing), quality, autoplay, source,
// lyric style, scrobble keys, notifications, import entry point.

import { useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import { useApp } from '../../lib/store';
import { api, post, put } from '../../services/api';
import { LyricStylePicker } from '../lyrics/LyricsView';
import ImportPanel from '../library/ImportPanel';

const ACCENTS = [
  { key: 'lilac', name: 'Lilac', color: '#D6B0FA' },
  { key: 'sky', name: 'Sky', color: '#8EC5FF' },
  { key: 'mint', name: 'Mint', color: '#8FE3C0' },
  { key: 'sun', name: 'Sun', color: '#F6C453' },
  { key: 'rose', name: 'Rose', color: '#FF9EB5' },
  { key: 'flame', name: 'Flame', color: '#FF9A5C' },
];

interface Notice { id: number; title: string; body: string; read: boolean }

export default function SettingsModal() {
  const { settings, setSettings, closeModal, source, setSource, user,
    openModal, toast } = useApp();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [lbToken, setLbToken] = useState('');
  const [lfm, setLfm] = useState({ key: '', secret: '', session: '' });
  const [configured, setConfigured] = useState(
    { lastfm: false, listenbrainz: false });

  useEffect(() => {
    if (!user) return;
    api<{ notifications: Notice[] }>('/api/notifications')
      .then((d) => setNotices(d.notifications)).catch(() => {});
    api<{ settings: { lastfmConfigured: boolean; listenbrainzConfigured: boolean } }>(
      '/api/settings')
      .then((d) => setConfigured({
        lastfm: d.settings.lastfmConfigured,
        listenbrainz: d.settings.listenbrainzConfigured,
      })).catch(() => {});
  }, [user]);

  return (
    <div>
      <div className="modal-head">
        <h2>Settings</h2>
        <button className="icon-btn" onClick={closeModal} aria-label="Close">
          <Icon name="x" size={16} />
        </button>
      </div>
      <div className="set-row"><span>Theme</span>
        <div className="seg-tabs">
          <button className={settings.theme === 'dark' ? 'active' : ''}
            onClick={() => setSettings({ theme: 'dark' })}>Dark</button>
          <button className={settings.theme === 'light' ? 'active' : ''}
            onClick={() => setSettings({ theme: 'light' })}>Light</button>
        </div>
      </div>
      <div className="set-row"><span>Accent</span>
        <div className="accent-dots">
          {ACCENTS.map((a) => (
            <button key={a.key} title={a.name}
              className={`accent-dot${settings.accent === a.key ? ' active' : ''}`}
              style={{ '--dot': a.color } as React.CSSProperties}
              onClick={() => setSettings({ accent: a.key })} />
          ))}
        </div>
      </div>
      <div className="set-row"><span>Audio quality</span>
        <div className="seg-tabs">
          {['96kbps', '160kbps', '320kbps'].map((q) => (
            <button key={q} className={settings.quality === q ? 'active' : ''}
              onClick={() => setSettings({ quality: q })}>{q}</button>
          ))}
        </div>
      </div>
      <div className="set-row"><span>Music source</span>
        <div className="seg-tabs">
          {['both', 'jiosaavn', 'spotify', 'gaana', 'apple', 'soundcloud']
            .map((s) => (
              <button key={s} className={source === s ? 'active' : ''}
                onClick={() => setSource(s)}>
                {s === 'both' ? 'All' : s}
              </button>
            ))}
        </div>
      </div>
      <div className="set-row"><span>Autoplay similar songs</span>
        <button className={`btn-ghost${settings.autoplay ? ' active' : ''}`}
          onClick={() => setSettings({ autoplay: !settings.autoplay })}>
          {settings.autoplay ? 'On' : 'Off'}
        </button>
      </div>
      <div className="set-row set-col"><span>Lyrics style</span>
        <LyricStylePicker />
      </div>
      <div className="set-row"><span>Import playlist</span>
        <button className="btn-ghost"
          onClick={() => openModal(<ImportPanel />)}>
          Spotify / YouTube / CSV
        </button>
      </div>

      {user && (
        <>
          <h3 className="fx-head">Scrobbling</h3>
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

          <h3 className="fx-head">Notifications</h3>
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
      <p className="modal-note">
        {user
          ? 'Your library syncs to your account.'
          : 'Guest mode: playlists, favorites and history are stored only '
            + 'in this browser. Sign in to sync.'}
      </p>
    </div>
  );
}
