import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AppProvider } from './lib/store';

/** Last-resort guard: a render crash (bad saved data, unexpected API
 *  shape) must never leave a black page. Shows a reset screen instead,
 *  with a one-tap clear of saved app data. */
class ErrorBoundary extends React.Component<
{ children: React.ReactNode }, { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    // eslint-disable-next-line no-console
    console.error('MusicAPI crashed:', error);
  }

  reset = () => {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith('wf_'))
        .forEach((k) => localStorage.removeItem(k));
      sessionStorage.clear();
    } catch { /* storage blocked */ }
    location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div style={{
        minHeight: '100dvh', display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: 12,
        padding: 24, textAlign: 'center', background: '#0B0B0D',
        color: '#F5F5F4',
        fontFamily: "'Archivo', system-ui, sans-serif",
      }}>
        <h1 style={{ fontSize: 20, margin: 0 }}>Something went wrong</h1>
        <p style={{ color: '#A1A1AA', margin: 0, lineHeight: 1.5 }}>
          MusicAPI hit an unexpected error. Your saved data may be
          corrupted — clearing it usually fixes this.
        </p>
        <button type="button" onClick={this.reset} style={{
          padding: '12px 20px', borderRadius: 12, border: 0,
          background: '#F5F5F4', color: '#0B0B0D',
          fontSize: 15, fontWeight: 700, cursor: 'pointer',
        }}>
          Clear saved data &amp; reload
        </button>
        <button type="button" onClick={() => location.reload()} style={{
          padding: '12px 20px', borderRadius: 12,
          border: '1px solid rgba(255,255,255,0.2)',
          background: 'transparent', color: '#F5F5F4',
          fontSize: 15, cursor: 'pointer',
        }}>
          Just reload
        </button>
      </div>
    );
  }
}

// Legacy stylesheets first (same look), then React-era additions.
import './styles/styles.css';
import './styles/fidelity.css';
import './styles/search.css';
import './styles/now-playing.css';
import './styles/settings.css';
import './styles/spacing.css';
import './styles/mobile.css';
import './styles/artist.css';
import './styles/details.css';
import './styles/toast.css';
import './styles/mobile-player.css';
import './styles/mobile-lyrics.css';
import './styles/app.css';
import './styles/auth.css';
import './styles/frost.css';
import './styles/fluid.css';
import './styles/np-mobile-fix.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <React.StrictMode>
      <AppProvider>
        <App />
      </AppProvider>
    </React.StrictMode>
  </ErrorBoundary>,
);
