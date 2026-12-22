import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const API_PORT = process.env.VITE_API_PORT || 4000;
// La version de Kibôtos vient du package.json racine (npm run version:set).
const { version: VERSION } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const target = `http://127.0.0.1:${API_PORT}`;

/*
 * Trois pages, un seul front : `index.html` pour les collectionneurs,
 * `admin.html` pour l'administration, `vitrine.html` pour les visiteurs. En
 * développement, toute adresse sous /admin sert la deuxième et /decouvrir la
 * troisième, comme le fait le serveur en production.
 */
const adminFallback = () => ({
  name: 'kibotos-admin-fallback',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const [path, query] = (req.url ?? '').split('?');
      if ((path === '/admin' || path.startsWith('/admin/')) && !/\.[a-z0-9]+$/i.test(path)) req.url = '/admin.html';
      if (path === '/decouvrir') req.url = `/vitrine.html${query ? `?${query}` : ''}`;
      next();
    });
  },
});

export default defineConfig({
  plugins: [react(), tailwindcss(), adminFallback()],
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
        admin: 'admin.html',
        vitrine: 'vitrine.html',
      },
    },
  },
});
