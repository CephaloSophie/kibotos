import { Router } from 'express';
import { asyncRoute } from '../../core/http/asyncRoute.js';
import type { BackofficeModule } from '../../core/module/BackofficeModule.js';
import type { AuditService } from '../audit/services/AuditService.js';
import { requirePermission } from '../../core/access/requirePermission.js';
import type { PublicationService } from '../publication/services/PublicationService.js';
import { Permission } from '../../core/access/Permission.js';
import { BinderModelController } from './controllers/BinderModelController.js';
import { BinderModelRepository } from './repositories/BinderModelRepository.js';
import { BinderModelService } from './services/BinderModelService.js';

export class BindersModule implements BackofficeModule {
  readonly name = 'binders';
  readonly path = '/binders';
  readonly router = Router();
  readonly service: BinderModelService;

  constructor(audit: AuditService, publications: PublicationService) {
    this.service = new BinderModelService(new BinderModelRepository(), audit, publications);
    publications.register(this.service);
    const c = new BinderModelController(this.service);
    this.router.use(requirePermission(Permission.EconomyManage));
    this.router.get('/', asyncRoute(c.list));
    this.router.post('/', asyncRoute(c.create));
    this.router.put('/:id', asyncRoute(c.update));
  }
}
