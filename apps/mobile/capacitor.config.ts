import type { CapacitorConfig } from '@capacitor/cli';

// MusicAPI Android shell. The web bundle is the shared React frontend
// built with VITE_API_BASE=https://musicapi-theta-inky.vercel.app
// (see the build:web script), so /api calls go to production while
// the UI itself is bundled in the APK and updates via GitHub Releases.
const config: CapacitorConfig = {
  appId: 'app.musicapi.mobile',
  appName: 'MusicAPI',
  webDir: '../../frontend/dist',
  backgroundColor: '#0B0B0D',
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#0B0B0D',
    allowMixedContent: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 900,
      backgroundColor: '#0B0B0D',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0B0B0D',
    },
  },
};

export default config;
