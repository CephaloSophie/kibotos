import { AppError } from '../../../core/errors/AppError.js';
import { SecretVault } from '../../../core/security/SecretVault.js';
import { AuditAction } from '../../audit/enums/AuditAction.js';
import type { AuditService } from '../../audit/services/AuditService.js';
import { diffOf } from '../../audit/services/diffOf.js';
import type { Actor } from '../../../core/access/Actor.js';
import type { StoreAccountDto } from '../dtos/storeAccountSchema.js';
import { StoreEnvironment } from '../enums/StoreEnvironment.js';
import { StoreProvider } from '../enums/StoreProvider.js';
import type { StoreAccountRepository } from '../repositories/StoreAccountRepository.js';
import type { StoreAccountDocument } from '../types/StoreAccountDocument.js';
import type { StoreAccountView } from '../types/StoreAccountView.js';
import type { StoreGateway } from '../types/StoreGateway.js';

const LABELS: Record<StoreProvider, string> = {
  [StoreProvider.GooglePlay]: 'Google Play',
  [StoreProvider.AppStore]: 'App Store',
};

const contextOf = (provider: StoreProvider): string => `${provider}:privateKey`;

/**
 * Les comptes de stores. Rien d'ici n'est publié : une clé ne quitte jamais
 * cette base, et l'interface n'en voit que l'empreinte.
 */
export class StoreAccountService {
  constructor(
    private readonly accounts: StoreAccountRepository,
    private readonly gateways: Record<StoreProvider, StoreGateway>,
    private readonly vault: SecretVault,
    private readonly audit: AuditService,
  ) {}

  async list(): Promise<{ vaultReady: boolean; data: StoreAccountView[] }> {
    const docs = await Promise.all(Object.values(StoreProvider).map((p) => this.load(p)));
    return { vaultReady: this.vault.ready, data: docs.map((d) => this.view(d)) };
  }

  async save(provider: StoreProvider, dto: StoreAccountDto, by: Actor): Promise<StoreAccountView> {
    const before = await this.load(provider);
    const { version, privateKey, ...fields } = dto;
    const parsed = privateKey?.trim() ? this.gateways[provider].parseKey(privateKey) : null;
    const after: StoreAccountDocument = {
      ...before,
      ...fields,
      ...(parsed ? {
        sealedKey: this.vault.seal(parsed.privateKey, contextOf(provider)),
        keyFingerprint: SecretVault.fingerprint(parsed.privateKey),
        ...(parsed.issuer ? { issuer: parsed.issuer } : {}),
      } : {}),
      version: version + 1,
      updatedAt: new Date(),
      updatedBy: by.username,
    };
    const changes = diffOf(before, after, ['enabled', 'environment', 'appIdentifier', 'issuer', 'keyId', 'keyFingerprint']);
    // Un contrôle passé ne vaut plus pour d'autres identifiants.
    if (changes.some((c) => c.field !== 'enabled')) after.lastCheck = null;
    if (after.enabled) this.assertComplete(after);

    if (!(await this.accounts.save(after, version))) {
      throw new AppError(409, 'Quelqu\'un vient de modifier ce compte : rechargez la page avant d\'enregistrer', 'version-depassee');
    }
    await this.audit.record(by, AuditAction.StoreAccountUpdate, { type: 'storeAccount', id: provider, label: LABELS[provider] }, { changes });
    return this.view(after);
  }

  async check(provider: StoreProvider, by: Actor): Promise<StoreAccountView> {
    const account = await this.load(provider);
    this.assertComplete(account);
    const privateKey = this.vault.open(account.sealedKey!, contextOf(provider));
    const lastCheck = await this.gateways[provider].check({ ...account, privateKey }, account.environment);
    if (!(await this.accounts.saveCheck(provider, account.version, lastCheck))) {
      throw new AppError(409, 'Ce compte a changé pendant le test : relancez-le', 'version-depassee');
    }
    await this.audit.record(by, AuditAction.StoreAccountCheck, { type: 'storeAccount', id: provider, label: LABELS[provider] }, { meta: { ok: lastCheck.ok, message: lastCheck.message } });
    return this.view({ ...account, lastCheck });
  }

  private assertComplete(account: StoreAccountDocument): void {
    const missing = [
      !account.appIdentifier && 'l\'identifiant de l\'application',
      !account.sealedKey && 'la clé privée',
      !account.issuer && 'l\'émetteur',
      account._id === StoreProvider.AppStore && !account.keyId && 'l\'identifiant de la clé',
    ].filter(Boolean);
    if (missing.length) throw new AppError(400, `Il manque ${missing.join(', ')}`);
  }

  private async load(provider: StoreProvider): Promise<StoreAccountDocument> {
    return await this.accounts.find(provider) ?? {
      _id: provider, enabled: false, environment: StoreEnvironment.Sandbox, appIdentifier: '', issuer: '', keyId: '',
      sealedKey: null, keyFingerprint: null, lastCheck: null, version: 0, updatedAt: new Date(0), updatedBy: '',
    };
  }

  private view({ sealedKey, ...account }: StoreAccountDocument): StoreAccountView {
    return { ...account, hasKey: sealedKey !== null };
  }
}
