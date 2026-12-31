import { Router } from 'express';
import type { AppConfig } from '../../core/config/AppConfig.js';
import { asyncRoute } from '../../core/http/asyncRoute.js';
import type { BackofficeModule } from '../../core/module/BackofficeModule.js';
import { KibotosClient } from './services/KibotosClient.js';

export class KibotosModule implements BackofficeModule {
  readonly name = 'kibotos';
  readonly path = '/kibotos';
  readonly router = Router();
  readonly client: KibotosClient;

  constructor(config: AppConfig) {
    this.client = new KibotosClient(config.serviceUrl, config.serviceKey);
    // Les visuels gardent l'adresse que Kibôtos leur donne (`/images/…`), relayée sous `/api/kibotos/images`.
    this.router.get('/images/*', asyncRoute(async (req, res) => {
      await this.client.image(req.path.slice('/images'.length), res);
    }));
  }
}
