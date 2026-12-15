import { defineConfig } from 'vite';

// Die neue Version läuft parallel unter /beta/, die alte Drill.html bleibt live.
export default defineConfig({
  // Relativ, damit die Beta unter jeder Adresse läuft (github.io/Wiesel2-Apps/beta/ oder eigene Domain)
  base: process.env.ASSISTR_BASE || './',
  build: { outDir: 'dist', sourcemap: true },
  test: { environment: 'node' },
});
