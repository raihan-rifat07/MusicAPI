// App shell: rail nav, mobile header/bottom bar, sidecar (lyrics/queue),
// modal + toast roots, onboarding. Same layout/classes as the legacy UI.

import { useEffect, useState } from 'react';
import Icon from './components/Icon';
import AuthModal, { ProfileModal } from './features/auth/AuthModal';
import AdminPage from './features/admin/AdminPage';
import LyricsView from './features/lyrics/LyricsView';
import FxPanel from './features/player/FxPanel';
import MiniPlayer from './features/player/MiniPlayer';
import NowPlaying from './features/player/NowPlaying';
import QueuePanel from './features/player/QueuePanel';
import RoomsPanel from './features/rooms/RoomsPanel';
import SettingsModal from './features/settings/SettingsModal';
import UpdateBanner from './features/update/UpdateBanner';
import { API_BASE, apiUrl, isTauri } from './lib/config';
import { store } from './lib/format';
import { useApp } from './lib/store';
import DetailPage from './pages/DetailPage';
import ExplorePage from './pages/ExplorePage';
import HomePage from './pages/HomePage';
import LibraryPage from './pages/LibraryPage';
import SearchPage from './pages/SearchPage';

const NAV = [
  { key: 'home', icon: 'home', label: 'Home' },
  { key: 'explore', icon: 'compass', label: 'Explore' },
  { key: 'library', icon: 'library', label: 'Library' },
  { key: 'search', icon: 'search', label: 'Search' },
] as const;

function Onboarding() {
  const { closeModal, openModal, user } = useApp();
  const [step, setStep] = useState(0);
  const steps = [
    {
      title: 'Welcome to MusicAPI',
      body: 'Stream from JioSaavn, Spotify, Gaana, Apple and SoundCloud '
        + 'in one player — no account needed to listen.',
    },
    {
      title: 'Word-synced lyrics',
      body: '11 lyrics providers race for the best timings. Pick from '
        + '8 styles — Liquid, Karaoke, Glow, Capsule and more — and '
        + 'romanise Hindi/Bangla lines.',
    },
    {
      title: 'Make it yours',
      body: 'EQ, reverb, 8D, vocal remover, crossfade and a sleep timer '
        + 'live in the FX panel. Sign in to sync your library and '
        + 'listen together with friends in rooms.',
    },
  ];
  const s = steps[step];
  return (
    <div className="onboarding">
      <img src={apiUrl('/static/logo.png')} alt="" className="auth-logo" />
      <h2>{s.title}</h2>
      <p className="modal-note">{s.body}</p>
      <div className="onboard-dots">
        {steps.map((_, i) => (
          <span key={i} className={i === step ? 'on' : ''} />
        ))}
      </div>
      <div className="modal-actions">
        <button className="btn-ghost" onClick={closeModal}>Skip</button>
        {step < steps.length - 1 ? (
          <button className="btn-primary"
            onClick={() => setStep(step + 1)}>Next</button>
        ) : (
          <>
            {!user && (
              <button className="btn-ghost"
                onClick={() => openModal(<AuthModal />)}>
                Sign in
              </button>
            )}
            <button className="btn-primary" onClick={closeModal}>
              Start listening
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const {
    route, navigate, settings, setSettings, user, openModal, modal,
    closeModal, toasts, sidecar, setSidecar, audioRef, engineRef,
  } = useApp();

  // Volume -> element (hearing cap applied by the engine).
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = settings.volume / 100;
      engineRef.current?.enforceCap();
    }
  }, [settings.volume, audioRef, engineRef]);

  // First visit: light onboarding. Reset/verify links open auth.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('reset')) {
      openModal(<AuthModal initial="reset" />);
      return;
    }
    if (!params.get('demoUpdate') && !store.get('onboarded', false)) {
      store.set('onboarded', true);
      openModal(<Onboarding />);
    }
  }, []); // eslint-disable-line

  // PWA service worker (web only — native shells bundle their assets).
  // Force an update check on every visit: Chrome otherwise checks at most
  // once per 24h, so a phone can stay on a stale worker (and its stale
  // cached shell) for a day after a deploy.
  useEffect(() => {
    if (!API_BASE && !isTauri() && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
        .then((reg) => { reg.update().catch(() => {}); })
        .catch(() => {});
    }
  }, []);

  const navKey = route.type === 'album' || route.type === 'playlist' ||
    route.type === 'artist' ? 'explore' : route.type;

  return (
    <div id="app">
      <nav className="rail" aria-label="Main navigation">
        <button className="rail-logo" title="MusicAPI — Home"
          aria-label="MusicAPI home"
          onClick={() => navigate({ type: 'home' })}>
          <img src={apiUrl('/static/logo.png')} alt="" className="rail-logo-img" />
        </button>
        <div className="rail-nav">
          {NAV.map((n) => (
            <button key={n.key}
              className={`rail-btn${navKey === n.key ? ' active' : ''}`}
              title={n.label} aria-label={n.label}
              onClick={() => navigate({ type: n.key })}>
              <Icon name={n.icon} size={22} />
              <span className="nav-label">{n.label}</span>
            </button>
          ))}
        </div>
        <div className="rail-bottom">
          <button className="rail-btn" title="Listen together"
            aria-label="Listen together"
            onClick={() => openModal(<RoomsPanel />)}>
            <Icon name="users" size={22} />
          </button>
          <button className="rail-btn" title="Equalizer & FX"
            aria-label="Equalizer and effects"
            onClick={() => openModal(<FxPanel />)}>
            <Icon name="eq" size={22} />
          </button>
          <button className="rail-btn" title="Switch theme"
            aria-label="Switch theme"
            onClick={() => setSettings({
              theme: settings.theme === 'dark' ? 'light' : 'dark',
            })}>
            <Icon name={settings.theme === 'dark' ? 'sun' : 'moon'} size={22} />
          </button>
          <button className="rail-btn" title="Settings" aria-label="Settings"
            onClick={() => openModal(<SettingsModal />)}>
            <Icon name="settings" size={22} />
          </button>
          <button className="rail-avatar"
            title={user ? user.name || user.email : 'Sign in'}
            aria-label={user ? 'Profile' : 'Sign in'}
            onClick={() => openModal(
              user ? <ProfileModal /> : <AuthModal />)}>
            {user?.avatar
              ? <img src={user.avatar} alt="" />
              : user
                ? <span>{(user.name || user.email)[0].toUpperCase()}</span>
                : <Icon name="user" size={22} />}
          </button>
        </div>
      </nav>

      <header className="ios-header">
        <span className="ios-logo" aria-hidden="true">
          <img src={apiUrl('/static/logo.png')} alt="" />
        </span>
        <span className="ios-title">MusicAPI</span>
        <button title="Listen together" aria-label="Listen together"
          onClick={() => openModal(<RoomsPanel />)}>
          <Icon name="users" size={22} />
        </button>
        <button title="Switch theme" aria-label="Switch theme"
          onClick={() => setSettings({
            theme: settings.theme === 'dark' ? 'light' : 'dark',
          })}>
          <Icon name={settings.theme === 'dark' ? 'sun' : 'moon'} size={22} />
        </button>
        <button title="Settings" aria-label="Settings"
          onClick={() => openModal(<SettingsModal />)}>
          <Icon name="settings" size={22} />
        </button>
        <button title={user ? 'Profile' : 'Sign in'}
          aria-label={user ? 'Profile' : 'Sign in'}
          onClick={() => openModal(user ? <ProfileModal /> : <AuthModal />)}>
          {user?.avatar
            ? <img src={user.avatar} alt="" className="ios-avatar" />
            : <Icon name="user" size={22} />}
        </button>
      </header>

      <nav className="abb-bar" aria-label="Mobile navigation">
        {NAV.map((n) => (
          <button key={n.key}
            className={`abb-btn${navKey === n.key ? ' active' : ''}`}
            title={n.label} aria-label={n.label}
            onClick={() => navigate({ type: n.key })}>
            <Icon name={n.icon} size={22} />
            <span className="nav-label">{n.label}</span>
          </button>
        ))}
      </nav>

      <main className="page" id="main">
        <div className="view fade-in">
          {route.type === 'home' && <HomePage />}
          {route.type === 'explore' && <ExplorePage />}
          {route.type === 'library' && <LibraryPage />}
          {route.type === 'search' && (
            <SearchPage key={route.q || ''} initial={route.q || ''} />)}
          {(route.type === 'album' || route.type === 'playlist' ||
            route.type === 'artist') && (
            <DetailPage kind={route.type} id={route.id} />)}
          {route.type === 'admin' && <AdminPage />}
        </div>
        <div className="page-fade" aria-hidden="true" />
      </main>

      {sidecar && (
        <aside className="sidecar open" aria-label="Lyrics and queue">
          <div className="sc-head">
            <div className="seg-tabs">
              <button className={sidecar === 'lyrics' ? 'active' : ''}
                onClick={() => setSidecar('lyrics')}>Lyrics</button>
              <button className={sidecar === 'queue' ? 'active' : ''}
                onClick={() => setSidecar('queue')}>Up Next</button>
            </div>
            <button className="sc-close" aria-label="Close panel"
              onClick={() => setSidecar(null)}>
              <Icon name="x" size={16} />
            </button>
          </div>
          <div className="sc-body">
            {sidecar === 'lyrics'
              ? <LyricsView compact /> : <QueuePanel />}
          </div>
        </aside>
      )}

      <UpdateBanner />
      <MiniPlayer />
      <NowPlaying />

      {modal && (
        <div className="modal-backdrop" onClick={closeModal}>
          <div className="modal-wrap" onClick={(e) => e.stopPropagation()}>
            <div className="modal">{modal}</div>
          </div>
        </div>
      )}

      <div className="toast-wrap">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`}>{t.msg}</div>
        ))}
      </div>
    </div>
  );
}
