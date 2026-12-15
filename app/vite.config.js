import { defineConfig } from 'vite';

// Die neue Version läuft parallel unter /beta/, die alte Drill.html bleibt live.
export default defineConfig({
  base: process.env.ASSISTR_BASE || '/beta/',
  build: { outDir: 'dist', sourcemap: true },
  test: { environment: 'node' },
});
