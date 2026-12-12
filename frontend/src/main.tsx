import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AppProvider } from './lib/store';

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
  <React.StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </React.StrictMode>,
);
