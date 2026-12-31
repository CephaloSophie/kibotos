import { Router } from 'express';
import { asyncRoute } from '../../core/http/asyncRoute.js';
import type { BackofficeModule } from '../../core/module/BackofficeModule.js';
import type { SecretVault } from '../../core/security/SecretVault.js';
import type { AuditService } from '../audit/services/AuditService.js';
import { requirePermission } from '../../core/access/requirePermission.js';
import { Permission } from '../../core/access/Permission.js';
import { StoreAccountController } from './controllers/StoreAccountController.js';
import { StoreProvider } from './enums/StoreProvider.js';
import { StoreAccountRepository } from './repositories/StoreAccountRepository.js';
import { AppStoreGateway } from './services/AppStoreGateway.js';
import { GooglePlayGateway } from './services/GooglePlayGateway.js';
import { StoreAccountService } from './services/StoreAccountService.js';

export class PaymentsModule implements BackofficeModule {
  readonly name = 'payments';
  readonly path = '/payments';
  readonly router = Router();

  constructor(vault: SecretVault, audit: AuditService) {
    const service = new StoreAccountService(new StoreAccountRepository(), {
      [StoreProvider.GooglePlay]: new GooglePlayGateway(),
      [StoreProvider.AppStore]: new AppStoreGateway(),
    }, vault, audit);
    const c = new StoreAccountController(service);
    this.router.use(requirePermission(Permission.PaymentsManage));
    this.router.get('/', asyncRoute(c.list));
    this.router.put('/:provider', asyncRoute(c.save));
    this.router.post('/:provider/check', asyncRoute(c.check));
  }
}
