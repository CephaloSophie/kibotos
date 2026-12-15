import { existsSync } from 'node:fs';
// Charge .env s'il existe (Node >= 20.6).
try { process.loadEnvFile(new URL('../../.env', import.meta.url)); } catch { /* optionnel */ }
import path from 'node:path';
import express from 'express';
import { connect, col } from './db.js';
import { HttpError, recomputeAllSeriesStats } from './lib.js';
import { migratePrices } from './migrate-prices.js';
import seriesRoutes from './routes/series.js';
import collectionRoutes from './routes/collection.js';
import favoritesRoutes from './routes/favorites.js';
import statsRoutes from './routes/stats.js';
import boardRoutes from './routes/board.js';
import inventoryRoutes from './routes/inventory.js';
import movementsRoutes from './routes/movements.js';

const ROOT = path.resolve(import.meta.dirname, '../..');
const PORT = Number(process.env.PORT) || 4000;
const HOST = process.env.HOST || '127.0.0.1';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '400mb' }));
app.use(express.urlencoded({ extended: true, limit: '400mb' }));

// Visuels des cartes : immuables en pratique, on les laisse en cache long.
app.use('/images', express.static(path.join(ROOT, 'public/images'), {
  maxAge: '30d',
  immutable: true,
  fallthrough: true,
}));

app.get('/api/health', async (_req, res) => {
  res.json({ ok: true, uptime: Math.round(process.uptime()), now: new Date().toISOString() });
});

app.use('/api/series', seriesRoutes);
app.use('/api/collection', collectionRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/board', boardRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/movements', movementsRoutes);

app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Route inconnue')));

// Front compilé (npm run build) ; en dev, Vite sert le front et proxifie /api.
const CLIENT_DIST = path.join(ROOT, 'client/dist');
if (existsSync(CLIENT_DIST)) {
  app.use(express.static(CLIENT_DIST, { maxAge: '1h' }));
  app.get('*', (_req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
} else {
  app.get('/', (_req, res) => res.status(200).type('text/plain').send(
    'Front non compilé. Lancez « npm run build » puis « npm start », ou « npm run dev ».',
  ));
}

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status ?? (err.name === 'MulterError' ? 400 : 500);
  if (status >= 500) console.error('[erreur]', err);
  const body = { error: err.message || 'Erreur interne' };
  if (err.needSeries) body.needSeries = true;
  if (Array.isArray(err.details)) body.details = err.details.slice(0, 50);
  res.status(status).json(body);
});

const server = await (async () => {
  try {
    await connect();
    console.log('✔ MongoDB connecté');

    // Filet de sécurité : une copie de la collection avant chaque session.
    try {
      const { autoBackup } = await import('../../scripts/backup.mjs');
      const saved = await autoBackup();
      if (saved) console.log(`✔ Sauvegarde : ${saved.cards} carte(s), ${saved.copies} exemplaire(s)`);
    } catch { /* une sauvegarde manquée ne doit jamais empêcher le démarrage */ }

    // Les compteurs d'une version antérieure n'ont pas le même vocabulaire :
    // on les remet à plat une fois, en deux agrégations.
    const stale = await col.series().findOne(
      { 'stats.singles': { $exists: false } },
      { projection: { _id: 1 } },
    );
    if (stale) {
      const n = await recomputeAllSeriesStats();
      console.log(`✔ Compteurs recalculés (${n} série${n > 1 ? 's' : ''})`);
    }

    // Valeur retenue = prix source + 60 %. Conversion unique, reconnaissable
    // à « basePriceEur » : elle ne peut pas s'appliquer deux fois.
    const prices = await migratePrices();
    if (prices.cards) {
      console.log(`✔ Valeurs recalculées (+60 %) : ${prices.cards} carte(s), ${prices.items} en collection`);
    }
  } catch (err) {
    console.error('✖ MongoDB injoignable :', err.message);
    console.error('  Démarrez la base avec « npm run db:up » (Docker) puis relancez.');
    process.exit(1);
  }
  return app.listen(PORT, HOST, () => {
    console.log(`✔ Pokédex Collection sur http://${HOST}:${PORT}`);
  });
})();

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  });
}
