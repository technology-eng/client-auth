import react from '@vitejs/plugin-react-swc';
import path from 'path';
import { defineConfig } from 'vite';

// Served at https://cokeanalysis.smyttenpulse.ai/auth/. In dev, /iam is proxied
// to iam_service with changeOrigin false so the session cookie stays same-origin.
export default defineConfig({
  server: {
    host: '::',
    port: 5173,
    proxy: {
      '/iam/v1': { target: 'http://localhost:5010', changeOrigin: false },  // not '/iam': that also matches '/iam-admin/'
    },
  },
  base: '/auth/',
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
});
