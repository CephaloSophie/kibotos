import { Router } from 'express';
import { asyncRoute } from '../../core/http/asyncRoute.js';
import type { BackofficeModule } from '../../core/module/BackofficeModule.js';
import type { AuditService } from '../audit/services/AuditService.js';
import { requirePermission } from '../../core/access/requirePermission.js';
import { SettingController } from '../publication/controllers/SettingController.js';
import type { PublicationService } from '../publication/services/PublicationService.js';
import { Permission } from '../../core/access/Permission.js';
import { adSettingsSchema } from './dtos/adSettingsSchema.js';
import { AdSettingsService } from './services/AdSettingsService.js';

export class AdsModule implements BackofficeModule {
  readonly name = 'ads';
  readonly path = '/ads';
  readonly router = Router();

  constructor(audit: AuditService, publications: PublicationService) {
    const service = new AdSettingsService(audit, publications);
    publications.register(service);
    const c = new SettingController(service, adSettingsSchema);
    this.router.use(requirePermission(Permission.EconomyManage));
    this.router.get('/', asyncRoute(c.read));
    this.router.put('/', asyncRoute(c.save));
  }
}
