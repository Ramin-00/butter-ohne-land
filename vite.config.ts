import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Eine einzige HTML-Datei: startet per Doppelklick (file://), ohne Server und ohne Netz.
export default defineConfig({
  base: './',
  assetsInclude: ['**/*.glb'],
  plugins: [viteSingleFile()],
  build: { assetsInlineLimit: 100_000_000, cssCodeSplit: false, chunkSizeWarningLimit: 100_000 },
});
