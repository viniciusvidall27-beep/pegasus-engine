import { defineConfig } from 'vite';

/**
 * Gera um único arquivo JavaScript (formato IIFE) com o runtime + Phaser,
 * mais a página index.html do playtest (copiada da pasta public).
 */
export default defineConfig({
  publicDir: 'public',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    chunkSizeWarningLimit: 2000,
    lib: {
      entry: 'src/playtest.ts',
      name: 'PegasusPlaytest',
      formats: ['iife'],
      fileName: () => 'pegasus-runtime.iife.js',
    },
  },
});
