import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  root: path.resolve(process.cwd(), 'apps/studio/web'),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@core': path.resolve(process.cwd(), 'packages/core'),
      '@critic': path.resolve(process.cwd(), 'packages/critic'),
      '@remotion-studio': path.resolve(process.cwd(), 'apps/remotion-studio/src'),
    },
  },
  build: {
    outDir: path.resolve(process.cwd(), 'dist/web'),
    emptyOutDir: true,
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    hmr: false,
  },
});
