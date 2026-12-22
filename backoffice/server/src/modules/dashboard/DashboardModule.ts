import { Router } from 'express';
import { asyncRoute } from '../../core/http/asyncRoute.js';
import type { BackofficeModule } from '../../core/module/BackofficeModule.js';
import type { KibotosClient } from '../kibotos/services/KibotosClient.js';
import { DashboardController } from './controllers/DashboardController.js';
import { DashboardService } from './services/DashboardService.js';

export class DashboardModule implements BackofficeModule {
  readonly name = 'dashboard';
  readonly path = '/dashboard';
  readonly router = Router();

  constructor(kibotos: KibotosClient) {
    const c = new DashboardController(new DashboardService(kibotos));
    this.router.get('/', asyncRoute(c.read));
  }
}
