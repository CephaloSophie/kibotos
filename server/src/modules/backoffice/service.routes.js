import express from 'express';
import { VERSION } from '../../core/config/version.js';
import { respond } from '../../core/http/respond.js';
import { requirePermission } from '../auth/middlewares/requirePermission.js';
import { categoriesAdminRoutes } from './categories/categories.routes.js';
import { economyAdminRoutes } from './economy/economy.routes.js';
import { catalogOverview } from './overview/services/catalogOverview.js';
import { searchAudit } from './overview/services/searchAudit.js';
import { playersAdminRoutes } from './players/players.routes.js';
import { reviewsAdminRoutes } from './reviews/reviews.routes.js';
import { seriesAdminRoutes } from './series/series.routes.js';

/**
 * API du canal de service (`/service`), que seul le back-office appelle.
 *
 * L'auteur de l'appel est un membre de l'équipe, contributeur (editor) au
 * minimum ; chaque route précise ensuite ce qu'elle exige.
 */
export const serviceRoutes = express.Router();

serviceRoutes.use(requirePermission('admin.access'));
serviceRoutes.get('/health', respond(() => ({ ok: true, version: VERSION })));
serviceRoutes.get('/overview', respond(catalogOverview));
serviceRoutes.get('/audit', respond(searchAudit));
serviceRoutes.use('/series', requirePermission('series.draft'), seriesAdminRoutes);
serviceRoutes.use('/categories', categoriesAdminRoutes);
serviceRoutes.use('/reviews', reviewsAdminRoutes);
serviceRoutes.use('/players', requirePermission('user.manage'), playersAdminRoutes);
serviceRoutes.use('/economy', requirePermission('user.manage'), economyAdminRoutes);
