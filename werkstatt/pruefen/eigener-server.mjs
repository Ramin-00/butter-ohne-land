// Eigener Vite ohne Neuladen: Prüfläufe werden nicht unterbrochen, wenn andere Teams speichern.
import { createServer } from 'vite';
export async function server() { const v = await createServer({ configFile: 'vite.config.ts', logLevel: 'error', cacheDir: `node_modules/.vite-pruef-${process.pid}`, server: { port: 5400 + (process.pid % 400), hmr: false, watch: null } }); await v.listen(); return { basis: v.resolvedUrls.local[0], zu: async () => { await v.close(); (await import('node:fs')).rmSync(`node_modules/.vite-pruef-${process.pid}`, { recursive: true, force: true }); } }; }
