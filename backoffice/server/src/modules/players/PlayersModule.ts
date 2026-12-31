import { Router } from 'express';
import { asyncRoute } from '../../core/http/asyncRoute.js';
import type { BackofficeModule } from '../../core/module/BackofficeModule.js';
import { requirePermission } from '../../core/access/requirePermission.js';
import type { KibotosClient } from '../kibotos/services/KibotosClient.js';
import { Permission } from '../../core/access/Permission.js';
import { PlayerController } from './controllers/PlayerController.js';

export class PlayersModule implements BackofficeModule {
  readonly name = 'players';
  readonly path = '/players';
  readonly router = Router();

  constructor(kibotos: KibotosClient) {
    const c = new PlayerController(kibotos);
    this.router.use(requirePermission(Permission.PlayerManage));
    this.router.get('/', asyncRoute(c.list));
    this.router.post('/', asyncRoute(c.create));
    this.router.get('/:id', asyncRoute(c.read));
    this.router.patch('/:id', asyncRoute(c.update));
    this.router.post('/:id/password', asyncRoute(c.setPassword));
    this.router.post('/:id/grants', asyncRoute(c.grant));
    this.router.get('/:id/operations', asyncRoute(c.operations));
  }
}
