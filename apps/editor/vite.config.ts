import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const SERVIDOR = `http://localhost:${process.env.PEGASUS_PORTA ?? '4317'}`;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    // Em desenvolvimento, a API e o playtest vêm do servidor local.
    proxy: {
      '/api': SERVIDOR,
      '/playtest': SERVIDOR,
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
