import { Router, type RequestHandler } from 'express';
import type { AppConfig } from '../../core/config/AppConfig.js';
import { asyncRoute } from '../../core/http/asyncRoute.js';
import type { BackofficeModule } from '../../core/module/BackofficeModule.js';
import type { PasswordHasher } from '../../core/security/PasswordHasher.js';
import type { AuditService } from '../audit/services/AuditService.js';
import type { StaffModule } from '../staff/StaffModule.js';
import { AuthController } from './controllers/AuthController.js';
import { authenticate } from './middlewares/authenticate.js';
import { StaffSessionRepository } from './repositories/StaffSessionRepository.js';
import { AuthService } from './services/AuthService.js';
import { SessionCookie } from './services/SessionCookie.js';

export class AuthModule implements BackofficeModule {
  readonly name = 'auth';
  readonly path = '/auth';
  readonly router = Router();
  readonly authenticate: RequestHandler;

  constructor(config: AppConfig, staff: StaffModule, hasher: PasswordHasher, audit: AuditService) {
    const service = new AuthService(staff.repository, new StaffSessionRepository(), hasher, audit, config.sessionHours, config.loginMaxAttempts);
    staff.service.onAccessChanged = (id) => service.closeAll(id);
    const cookie = new SessionCookie(config.cookieSecure, config.sessionHours);
    this.authenticate = authenticate(service, cookie);

    const c = new AuthController(service, cookie);
    this.router.post('/login', asyncRoute(c.login));
    this.router.get('/me', asyncRoute(c.me));
    this.router.post('/logout', asyncRoute(c.logout));
    this.router.post('/password', asyncRoute(c.changePassword));
  }
}
