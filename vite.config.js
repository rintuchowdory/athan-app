import { defineConfig } from 'vite';

// Vercel serves the app from the domain root. A GitHub Pages *project* site is
// served from /<repo>/, so the Pages workflow sets VITE_BASE to /athan-app/.
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  server: { port: 4000 },
  build:  { outDir: 'dist', sourcemap: true },
});
