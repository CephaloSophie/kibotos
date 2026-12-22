import { Router } from 'express';
import { asyncRoute } from '../../core/http/asyncRoute.js';
import type { BackofficeModule } from '../../core/module/BackofficeModule.js';
import type { AuditService } from '../audit/services/AuditService.js';
import { requirePermission } from '../../core/access/requirePermission.js';
import { SettingController } from '../publication/controllers/SettingController.js';
import type { PublicationService } from '../publication/services/PublicationService.js';
import { Permission } from '../../core/access/Permission.js';
import { rewardSettingsSchema } from './dtos/rewardSettingsSchema.js';
import { RewardSettingsService } from './services/RewardSettingsService.js';

export class RewardsModule implements BackofficeModule {
  readonly name = 'rewards';
  readonly path = '/rewards';
  readonly router = Router();
  readonly service: RewardSettingsService;

  constructor(audit: AuditService, publications: PublicationService) {
    this.service = new RewardSettingsService(audit, publications);
    publications.register(this.service);
    const c = new SettingController(this.service, rewardSettingsSchema);
    this.router.use(requirePermission(Permission.EconomyManage));
    this.router.get('/', asyncRoute(c.read));
    this.router.put('/', asyncRoute(c.save));
  }
}
