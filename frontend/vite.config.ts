import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Flask serves the built app from frontend/dist and proxies nothing:
// /api + /static stay on the Flask origin in production. In dev, proxy
// them to the local Flask server.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:5000',
      '/static': 'http://127.0.0.1:5000',
    },
  },
  build: { outDir: 'dist', sourcemap: false },
});
