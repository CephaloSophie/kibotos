import { Router } from 'express';
import { asyncRoute } from '../../core/http/asyncRoute.js';
import type { BackofficeModule } from '../../core/module/BackofficeModule.js';
import type { AuditService } from '../audit/services/AuditService.js';
import { requirePermission } from '../../core/access/requirePermission.js';
import type { KibotosClient } from '../kibotos/services/KibotosClient.js';
import { Permission } from '../../core/access/Permission.js';
import { PublicationController } from './controllers/PublicationController.js';
import { PublicationRepository } from './repositories/PublicationRepository.js';
import { PublicationService } from './services/PublicationService.js';

export class PublicationModule implements BackofficeModule {
  readonly name = 'publication';
  readonly path = '/publication';
  readonly router = Router();
  readonly service: PublicationService;
  private timer: NodeJS.Timeout | null = null;

  constructor(kibotos: KibotosClient, audit: AuditService, private readonly everyMs: number) {
    this.service = new PublicationService(new PublicationRepository(), kibotos);
    const c = new PublicationController(this.service, audit);
    this.router.use(requirePermission(Permission.EconomyManage));
    this.router.get('/', asyncRoute(c.read));
    this.router.post('/send', asyncRoute(c.send));
  }

  async start(): Promise<void> {
    // Kibôtos absent au démarrage n'empêche pas le back-office de s'ouvrir.
    this.service.reconcile().catch((err: unknown) => console.error('[publication]', err));
    this.timer = setInterval(() => {
      this.service.retry().catch((err: unknown) => console.error('[publication]', err));
    }, this.everyMs);
    this.timer.unref();
  }

  async stop(): Promise<void> {
    if (this.timer) clearInterval(this.timer);
  }
}
