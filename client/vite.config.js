import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const API_PORT = process.env.VITE_API_PORT || 4200;
// La version de Kibôtos vient du package.json racine (npm run version:set).
const { version: VERSION } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const target = `http://127.0.0.1:${API_PORT}`;

// Les pages à lire de `public/`, que le serveur donne sans extension.
const DOCUMENTS = ['/supprimer-mon-compte', '/licences'];

/*
 * Deux pages, un seul front : `index.html` pour les collectionneurs,
 * `vitrine.html` pour les visiteurs. En développement, /decouvrir sert la
 * seconde, comme le fait le serveur en production.
 */
const vitrineFallback = () => ({
  name: 'kibotos-vitrine-fallback',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const [path, query] = (req.url ?? '').split('?');
      if (path === '/decouvrir') req.url = `/vitrine.html${query ? `?${query}` : ''}`;
      if (DOCUMENTS.includes(path)) req.url = `${path}.html`;
      next();
    });
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), vitrineFallback()],
  define: { __KIBOTOS_VERSION__: JSON.stringify(VERSION) },
  server: {
    port: 5173,
    strictPort: false,
    proxy: {
      '/api': { target, changeOrigin: false },
      '/images': { target, changeOrigin: true },
      '/media': { target, changeOrigin: false },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: 'index.html',
        vitrine: 'vitrine.html',
      },
    },
  },
});
