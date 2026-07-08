import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The Express API (server/) runs on :4000. In dev, proxy /api there so the
// client can call the future AI routes without CORS friction.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
});
