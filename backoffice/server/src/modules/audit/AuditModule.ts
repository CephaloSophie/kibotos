import { Router } from 'express';
import { asyncRoute } from '../../core/http/asyncRoute.js';
import type { BackofficeModule } from '../../core/module/BackofficeModule.js';
import type { KibotosClient } from '../kibotos/services/KibotosClient.js';
import { AuditController } from './controllers/AuditController.js';
import { AuditLogRepository } from './repositories/AuditLogRepository.js';
import { AuditService } from './services/AuditService.js';

export class AuditModule implements BackofficeModule {
  readonly name = 'audit';
  readonly path = '/audit';
  readonly router = Router();
  readonly service = new AuditService(new AuditLogRepository());

  constructor(kibotos: KibotosClient) {
    const c = new AuditController(this.service, kibotos);
    this.router.get('/', asyncRoute(c.list));
    this.router.get('/kibotos', asyncRoute(c.listKibotos));
  }
}
