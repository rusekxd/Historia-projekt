import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Wersja do oddania: jeden plik dist/kolonia.html (skrypty i modele GLB w base64),
// bo po otwarciu z dysku (file://) moduły ES i osobne pliki GLB się nie wczytają.
export default defineConfig({
  base: './',
  assetsInclude: ['**/*.glb'],
  plugins: [viteSingleFile()],
  build: {
    assetsInlineLimit: 100_000_000,
    chunkSizeWarningLimit: 20_000,
    rollupOptions: { input: 'kolonia.html' },
  },
  server: { open: '/kolonia.html' },
});
