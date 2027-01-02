import { existsSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import { config } from '../core/config/config.js';
import { ROOT } from '../core/config/environment.js';
import { VERSION } from '../core/config/version.js';
import { ping } from '../core/database/connection.js';
import { HttpError } from '../core/http/HttpError.js';
import { apiErrors } from '../core/http/apiErrors.js';
import { appCors } from '../core/http/appCors.js';
import { bodyParsers } from '../core/http/bodyParsers.js';
import { crossOriginResource, mobilePageHeaders, securityHeaders } from '../core/http/securityHeaders.js';
import { authRoutes } from '../modules/auth/auth.routes.js';
import { authenticate } from '../modules/auth/middlewares/authenticate.js';
import { csrfGuard } from '../modules/auth/middlewares/csrfGuard.js';
import { requireAuth } from '../modules/auth/middlewares/requireAuth.js';
import { scope } from '../modules/auth/middlewares/scope.js';
import { dailyBackupState } from '../modules/backup/services/dailyBackup.js';
import { bindersRoutes } from '../modules/binders/binders.routes.js';
import { boardRoutes } from '../modules/board/board.routes.js';
import { statsRoutes } from '../modules/board/stats.routes.js';
import { cardsRoutes } from '../modules/cards/cards.routes.js';
import { categoriesRoutes } from '../modules/categories/categories.routes.js';
import { collectionRoutes } from '../modules/collection/collection.routes.js';
import { economyRoutes } from '../modules/economy/economy.routes.js';
import { favoritesRoutes } from '../modules/favorites/favorites.routes.js';
import { inventoryRoutes } from '../modules/inventory/inventory.routes.js';
import { mediaRoutes } from '../modules/media/media.routes.js';
import { movementsRoutes } from '../modules/movements/movements.routes.js';
import { seriesRoutes } from '../modules/series/series.routes.js';
import { tradebookRoutes } from '../modules/tradebook/tradebook.routes.js';

const MOBILE_WWW = path.join(ROOT, 'mobile/app/www');

/**
 * L'API, montée deux fois : `/api` pour le web, `/api/v1` pour l'application
 * mobile, qui gardera ce préfixe quand l'API web évoluera. Aucune des deux
 * n'administre quoi que ce soit : le back-office est une application à part,
 * qui passe par le canal de service (`serviceApp.js`), hors d'atteinte d'ici.
 */
function apiRouter() {
  const api = express.Router();

  api.get('/health', async (_req, res) => {
    let db = true;
    try { await ping(); } catch { db = false; }
    // Une copie manquée n'arrête pas le site : elle se voit ici, sans changer le code de réponse.
    const backup = await dailyBackupState().catch(() => 'late');
    res.status(db ? 200 : 503).json({ ok: db, db, backup, version: VERSION, uptime: Math.round(process.uptime()), now: new Date().toISOString() });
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
  api.use('/tradebook', tradebookRoutes);
  api.use('/economy', economyRoutes);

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

  app.use('/api/v1', cors, authenticate, csrfGuard, bodyParsers, scope, apiRouter());
  app.use('/api', cors, authenticate, csrfGuard, bodyParsers, scope, apiRouter());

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

  // Front compilé : l'application des collectionneurs et la vitrine, que voit à « / » tout visiteur sans session.
  const clientDist = config.clientDist();
  if (existsSync(clientDist)) {
    app.use(express.static(clientDist, {
      maxAge: '1h',
      index: false,
      // Les pages à lire de client/public : /supprimer-mon-compte, sans extension.
      extensions: ['html'],
      setHeaders: (res, file) => { if (file.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache'); },
    }));
    const vitrineHtml = path.join(clientDist, 'vitrine.html');
    const indexHtml = path.join(clientDist, 'index.html');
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

  app.use(apiErrors);

  return app;
}
