import { Router } from 'express';
import { asyncRoute } from '../../core/http/asyncRoute.js';
import type { BackofficeModule } from '../../core/module/BackofficeModule.js';
import type { AuditService } from '../audit/services/AuditService.js';
import { requirePermission } from '../../core/access/requirePermission.js';
import type { KibotosClient } from '../kibotos/services/KibotosClient.js';
import { SettingController } from '../publication/controllers/SettingController.js';
import type { PublicationService } from '../publication/services/PublicationService.js';
import { Permission } from '../../core/access/Permission.js';
import { accountSettingsSchema } from './dtos/accountSettingsSchema.js';
import { AccountSettingsService } from './services/AccountSettingsService.js';

export class AccountsModule implements BackofficeModule {
  readonly name = 'accounts';
  readonly path = '/accounts';
  readonly router = Router();
  readonly service: AccountSettingsService;

  constructor(kibotos: KibotosClient, audit: AuditService, publications: PublicationService) {
    this.service = new AccountSettingsService(kibotos, audit, publications);
    publications.register(this.service);
    const c = new SettingController(this.service, accountSettingsSchema);
    this.router.use(requirePermission(Permission.EconomyManage));
    this.router.get('/', asyncRoute(c.read));
    this.router.put('/', asyncRoute(c.save));
  }
}
