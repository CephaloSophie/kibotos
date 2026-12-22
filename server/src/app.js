import { existsSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import { config, VERSION } from './config.js';
import { ping } from './db.js';
import { HttpError } from './lib.js';
import { appCors, bodyParsers, crossOriginResource, securityHeaders, mobilePageHeaders } from './security.js';
import { authenticate, csrfGuard, requireAuth, scope } from './auth/middleware.js';
import authRoutes from './routes/auth.js';
import categoriesRoutes from './routes/categories.js';
import seriesRoutes from './routes/series.js';
import cardsRoutes from './routes/cards.js';
import collectionRoutes from './routes/collection.js';
import favoritesRoutes from './routes/favorites.js';
import statsRoutes from './routes/stats.js';
import boardRoutes from './routes/board.js';
import inventoryRoutes from './routes/inventory.js';
import movementsRoutes from './routes/movements.js';
import bindersRoutes from './routes/binders.js';
import mediaRoutes from './routes/media.js';
import adminRoutes from './routes/admin/index.js';

const ROOT = path.resolve(import.meta.dirname, '../..');
const CLIENT_DIST = path.join(ROOT, 'client/dist');
const MOBILE_WWW = path.join(ROOT, 'mobile/app/www');

/** Une session ouverte par l'application mobile n'atteint jamais l'administration. */
function sansMobile(req, _res, next) {
  if (req.session?.client === 'mobile') return next(new HttpError(404, 'Route inconnue'));
  return next();
}

/**
 * L'API, montée deux fois : `/api` pour le web, `/api/v1` pour l'application
 * mobile, qui gardera ce préfixe quand l'API web évoluera. Le mobile n'offre
 * que l'espace collectionneur : `/api/v1` ne monte pas l'administration.
 */
function apiRouter({ admin }) {
  const api = express.Router();

  api.get('/health', async (_req, res) => {
    let db = true;
    try { await ping(); } catch { db = false; }
    res.status(db ? 200 : 503).json({ ok: db, db, version: VERSION, uptime: Math.round(process.uptime()), now: new Date().toISOString() });
  });

  // Connexion, inscription : ouvertes ; le reste de /auth exige une session.
  api.use('/auth', authRoutes);

  api.use(requireAuth);
  api.use('/categories', categoriesRoutes);
  api.use('/series', seriesRoutes);
  api.use('/cards', cardsRoutes);
  api.use('/collection', collectionRoutes);
  api.use('/favorites', favoritesRoutes);
  api.use('/stats', statsRoutes);
  api.use('/board', boardRoutes);
  api.use('/inventory', inventoryRoutes);
  api.use('/movements', movementsRoutes);
  api.use('/binders', bindersRoutes);
  if (admin) api.use('/admin', sansMobile, adminRoutes);

  api.use((_req, _res, next) => next(new HttpError(404, 'Route inconnue')));
  return api;
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy());
  app.use(securityHeaders);

  // L'application native lit les pixels des visuels (le lecteur de cartes les
  // compare à la caméra) : sans ces en-têtes, sa toile serait « souillée ».
  const cors = appCors(config.appOrigins);

  // Visuels du catalogue : publics, immuables en pratique.
  app.use('/images', crossOriginResource, cors, express.static(path.join(ROOT, 'public/images'), {
    maxAge: '30d',
    immutable: true,
    fallthrough: false,
  }));

  // Visuels des séries privées : à leur propriétaire seulement.
  app.use('/media', crossOriginResource, cors, authenticate, mediaRoutes);

  app.use('/api/v1', cors, bodyParsers, authenticate, csrfGuard, scope, apiRouter({ admin: false }));
  app.use('/api', cors, bodyParsers, authenticate, csrfGuard, scope, apiRouter({ admin: true }));

  // L'application mobile, aussi ouverte dans un navigateur : mêmes fichiers
  // que ceux que Capacitor embarque, sans étape de compilation.
  if (existsSync(MOBILE_WWW)) {
    app.use('/mobile', mobilePageHeaders, express.static(MOBILE_WWW, {
      fallthrough: false,
      setHeaders: (res, file) => {
        if (file.endsWith('.html') || file.endsWith('.js')) res.setHeader('Cache-Control', 'no-cache');
      },
    }));
  }

  // Front compilé : l'application des collectionneurs, l'administration à part,
  // et la vitrine, que voit à « / » tout visiteur sans session.
  const clientDist = process.env.KIBOTOS_CLIENT_DIST || CLIENT_DIST;
  if (existsSync(clientDist)) {
    app.use(express.static(clientDist, {
      maxAge: '1h',
      index: false,
      setHeaders: (res, file) => { if (file.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache'); },
    }));
    const adminHtml = path.join(clientDist, 'admin.html');
    const vitrineHtml = path.join(clientDist, 'vitrine.html');
    const indexHtml = path.join(clientDist, 'index.html');
    app.get(['/admin', '/admin/*'], (_req, res, next) => {
      if (!existsSync(adminHtml)) return next();
      res.setHeader('Cache-Control', 'no-cache');
      return res.sendFile(adminHtml);
    });
    // La vitrine à toute heure : l'application y renvoie qui n'a pas de session.
    app.get('/decouvrir', (_req, res, next) => {
      if (!existsSync(vitrineHtml)) return next();
      res.setHeader('Cache-Control', 'no-cache');
      return res.sendFile(vitrineHtml);
    });
    // « / » dépend de la session : la même adresse sert deux pages, d'où Vary.
    app.get('/', authenticate, (req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Vary', 'Cookie');
      res.sendFile(req.user || !existsSync(vitrineHtml) ? indexHtml : vitrineHtml);
    });
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(indexHtml);
    });
  } else {
    app.get('/', (_req, res) => res.status(200).type('text/plain').send(
      'Front non compilé. Lancez « npm run build » puis « npm start », ou « npm run dev ».',
    ));
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    let status = err.status ?? err.statusCode ?? (err.name === 'MulterError' ? 400 : 500);
    let message = err.message || 'Erreur interne';
    if (err.code === 11000) { status = 409; message = 'Cet élément existe déjà'; }
    if (err.type === 'entity.too.large') message = 'Contenu trop volumineux';
    if (err.type === 'entity.parse.failed') message = 'JSON illisible';
    if (status === 404 && !(err instanceof HttpError)) message = 'Introuvable';
    if (status >= 500) {
      console.error('[erreur]', err);
      message = 'Erreur interne';
    }
    const body = { error: message };
    if (err.needSeries) body.needSeries = true;
    if (Array.isArray(err.details)) body.details = err.details.slice(0, 50);
    res.status(status).json(body);
  });

  return app;
}
