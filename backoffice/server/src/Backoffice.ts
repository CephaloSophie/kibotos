import { existsSync } from 'node:fs';
import path from 'node:path';
import express, { Router, type Express } from 'express';
import type { AppConfig } from './core/config/AppConfig.js';
import type { Database } from './core/database/Database.js';
import { AppError } from './core/errors/AppError.js';
import { asyncRoute } from './core/http/asyncRoute.js';
import { csrfGuard } from './core/http/csrfGuard.js';
import { errorHandler } from './core/http/errorHandler.js';
import { securityHeaders } from './core/http/securityHeaders.js';
import type { BackofficeModule } from './core/module/BackofficeModule.js';
import { PasswordHasher } from './core/security/PasswordHasher.js';
import { SecretVault } from './core/security/SecretVault.js';
import { AccountsModule } from './modules/accounts/AccountsModule.js';
import { AdsModule } from './modules/ads/AdsModule.js';
import { AuditModule } from './modules/audit/AuditModule.js';
import { AuthModule } from './modules/auth/AuthModule.js';
import { requireStaff } from './modules/auth/middlewares/requireStaff.js';
import { BindersModule } from './modules/binders/BindersModule.js';
import { CatalogModule } from './modules/catalog/CatalogModule.js';
import { DashboardModule } from './modules/dashboard/DashboardModule.js';
import { KibotosModule } from './modules/kibotos/KibotosModule.js';
import { PaymentsModule } from './modules/payments/PaymentsModule.js';
import { PlayersModule } from './modules/players/PlayersModule.js';
import { PublicationModule } from './modules/publication/PublicationModule.js';
import { RewardsModule } from './modules/rewards/RewardsModule.js';
import { ShopModule } from './modules/shop/ShopModule.js';
import { StaffModule } from './modules/staff/StaffModule.js';

/** Assemble les modules : le seul endroit qui les connaît tous. */
export class Backoffice {
  readonly kibotos: KibotosModule;
  readonly audit: AuditModule;
  readonly staff: StaffModule;
  readonly auth: AuthModule;
  readonly publication: PublicationModule;
  readonly accounts: AccountsModule;
  readonly rewards: RewardsModule;
  readonly binders: BindersModule;
  readonly shop: ShopModule;
  private readonly catalog: CatalogModule;
  private readonly modules: BackofficeModule[];

  constructor(private readonly config: AppConfig, private readonly database: Database) {
    const hasher = new PasswordHasher();
    this.kibotos = new KibotosModule(config);
    const { client } = this.kibotos;
    this.audit = new AuditModule(client);
    const audit = this.audit.service;
    this.staff = new StaffModule(hasher, audit);
    this.auth = new AuthModule(config, this.staff, hasher, audit);
    this.publication = new PublicationModule(client, audit, config.publishEveryMs);
    const publications = this.publication.service;
    this.accounts = new AccountsModule(client, audit, publications);
    this.rewards = new RewardsModule(audit, publications);
    this.binders = new BindersModule(audit, publications);
    this.shop = new ShopModule(this.binders.service, audit, publications);
    this.catalog = new CatalogModule(client, this.staff.service);
    this.modules = [
      this.kibotos, this.audit, this.staff, this.publication, this.accounts, this.rewards, this.binders, this.shop, this.catalog,
      new AdsModule(audit, publications),
      new PaymentsModule(new SecretVault(config.masterKey), audit),
      new PlayersModule(client),
      new DashboardModule(client),
    ];
  }

  http(): Express {
    const app = express();
    app.disable('x-powered-by');
    app.set('trust proxy', this.config.trustProxy);
    app.use(securityHeaders);
    app.use('/api', this.api());
    this.front(app);
    app.use(errorHandler);
    return app;
  }

  async start(): Promise<void> {
    for (const m of this.modules) await m.start?.();
  }

  async stop(): Promise<void> {
    for (const m of this.modules) await m.stop?.();
  }

  private api(): Router {
    const api = Router();
    const json = express.json({ limit: '1mb' });
    api.get('/health', asyncRoute(async (_req, res) => {
      const db = await this.database.isReady();
      res.status(db ? 200 : 503).json({ ok: db });
    }));
    api.use(this.auth.authenticate, csrfGuard);
    api.use(this.auth.path, json, this.auth.router);
    api.use(requireStaff);
    // Avant la lecture du JSON : ces corps partent en flux vers Kibôtos.
    api.use(this.catalog.path, this.catalog.streamRouter);
    api.use(json);
    for (const m of this.modules) api.use(m.path, m.router);
    api.use((_req, _res, next) => next(new AppError(404, 'Route inconnue')));
    return api;
  }

  private front(app: Express): void {
    const dist = this.config.frontDist || path.resolve(import.meta.dirname, '../../front/dist/browser');
    const index = path.join(dist, 'index.html');
    if (!existsSync(index)) {
      app.get('/', (_req, res) => { res.type('text/plain').send('Front non compilé : npm run backoffice:build'); });
      return;
    }
    app.use(express.static(dist, {
      index: false,
      setHeaders: (res, file) => { if (/-[A-Z0-9]{8}\.\w+$/.test(file)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); },
    }));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(index);
    });
  }
}
