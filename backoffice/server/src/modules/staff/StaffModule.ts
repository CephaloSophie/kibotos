import { Router } from 'express';
import { asyncRoute } from '../../core/http/asyncRoute.js';
import type { BackofficeModule } from '../../core/module/BackofficeModule.js';
import type { PasswordHasher } from '../../core/security/PasswordHasher.js';
import type { AuditService } from '../audit/services/AuditService.js';
import { requirePermission } from '../../core/access/requirePermission.js';
import { StaffController } from './controllers/StaffController.js';
import { Permission } from '../../core/access/Permission.js';
import { StaffRepository } from './repositories/StaffRepository.js';
import { StaffService } from './services/StaffService.js';

export class StaffModule implements BackofficeModule {
  readonly name = 'staff';
  readonly path = '/staff';
  readonly router = Router();
  readonly repository = new StaffRepository();
  readonly service: StaffService;

  constructor(hasher: PasswordHasher, audit: AuditService) {
    this.service = new StaffService(this.repository, hasher, audit);
    const c = new StaffController(this.service);
    this.router.use(requirePermission(Permission.StaffManage));
    this.router.get('/', asyncRoute(c.list));
    this.router.post('/', asyncRoute(c.create));
    this.router.patch('/:id', asyncRoute(c.update));
    this.router.post('/:id/password', asyncRoute(c.setPassword));
  }
}
