import { Router } from 'express';
import { asyncRoute } from '../../core/http/asyncRoute.js';
import type { BackofficeModule } from '../../core/module/BackofficeModule.js';
import { requirePermission } from '../../core/access/requirePermission.js';
import type { KibotosClient } from '../kibotos/services/KibotosClient.js';
import { Permission } from '../../core/access/Permission.js';
import type { StaffService } from '../staff/services/StaffService.js';
import { CatalogController } from './controllers/CatalogController.js';
import { ReviewController } from './controllers/ReviewController.js';
import { ReviewTarget } from './enums/ReviewTarget.js';
import { ReviewerService } from './services/ReviewerService.js';

const ID = ':id([a-f\\d]{24})';

/**
 * Catalogue : séries, cartes, catégories, validations. Les routes relayées sont
 * énumérées : rien d'autre du canal de service ne passe par ici.
 */
export class CatalogModule implements BackofficeModule {
  readonly name = 'catalog';
  readonly path = '/catalog';
  readonly router = Router();
  readonly streamRouter = Router();

  constructor(kibotos: KibotosClient, staff: StaffService) {
    const { relay, relayLong } = new CatalogController(kibotos);
    const s = this.streamRouter;
    s.use(requirePermission(Permission.CatalogEdit));
    s.post('/series/import', relayLong);
    s.route('/series').get(relay).post(relay);
    s.route(`/series/cards/${ID}`).patch(relayLong).delete(relay);
    s.route(`/series/${ID}`).get(relay).patch(relayLong).delete(relayLong);
    s.route(`/series/${ID}/cards`).get(relay).post(relayLong);
    s.patch(`/series/${ID}/prices`, relayLong);
    s.get(`/series/${ID}/goals`, relay);
    s.get(`/series/${ID}/history`, relay);
    s.post(`/series/${ID}/:action(withdraw|publish)`, relayLong);
    s.route('/categories').get(relay).post(relay);
    s.route(`/categories/${ID}`).patch(relay).delete(relay);
    s.post(`/categories/${ID}/:action(withdraw|publish)`, relay);
    s.get('/reviews', relay);
    s.get(`/reviews/${ID}`, relay);
    s.post(`/reviews/${ID}/:action(approve|reject)`, relayLong);

    const c = new ReviewController(new ReviewerService(staff, kibotos));
    this.router.use(requirePermission(Permission.CatalogEdit));
    this.router.get('/reviewers', asyncRoute(c.listReviewers));
    this.router.post(`/series/${ID}/submit`, asyncRoute(c.submit(ReviewTarget.Series)));
    this.router.post(`/categories/${ID}/submit`, asyncRoute(c.submit(ReviewTarget.Category)));
    this.router.post(`/reviews/${ID}/reassign`, asyncRoute(c.reassign));
  }
}
