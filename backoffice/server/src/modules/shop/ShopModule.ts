import { Router } from 'express';
import { asyncRoute } from '../../core/http/asyncRoute.js';
import type { BackofficeModule } from '../../core/module/BackofficeModule.js';
import type { AuditService } from '../audit/services/AuditService.js';
import { requirePermission } from '../../core/access/requirePermission.js';
import type { BinderModelService } from '../binders/services/BinderModelService.js';
import type { PublicationService } from '../publication/services/PublicationService.js';
import { Permission } from '../../core/access/Permission.js';
import { OfferController } from './controllers/OfferController.js';
import { OfferRepository } from './repositories/OfferRepository.js';
import { OfferService } from './services/OfferService.js';

export class ShopModule implements BackofficeModule {
  readonly name = 'shop';
  readonly path = '/offers';
  readonly router = Router();
  readonly service: OfferService;

  constructor(binders: BinderModelService, audit: AuditService, publications: PublicationService) {
    this.service = new OfferService(new OfferRepository(), binders, audit, publications);
    publications.register(this.service);
    const c = new OfferController(this.service);
    this.router.use(requirePermission(Permission.EconomyManage));
    this.router.get('/', asyncRoute(c.list));
    this.router.post('/', asyncRoute(c.create));
    this.router.get('/:id', asyncRoute(c.read));
    this.router.put('/:id', asyncRoute(c.update));
    this.router.post('/:id/status', asyncRoute(c.setStatus));
    this.router.post('/:id/duplicate', asyncRoute(c.duplicate));
  }
}
