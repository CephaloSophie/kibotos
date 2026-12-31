import { SettingsStore } from '../../../core/settings/SettingsStore.js';
import { AuditAction } from '../../audit/enums/AuditAction.js';
import type { AuditService } from '../../audit/services/AuditService.js';
import type { KibotosClient } from '../../kibotos/services/KibotosClient.js';
import type { PublicationService } from '../../publication/services/PublicationService.js';
import { PublishedSetting } from '../../publication/services/PublishedSetting.js';
import type { AccountSettings } from '../types/AccountSettings.js';

export class AccountSettingsService extends PublishedSetting<AccountSettings> {
  readonly key = 'accounts';
  protected readonly action = AuditAction.AccountsUpdate;
  protected readonly label = 'Compte gratuit et VIP';

  constructor(kibotos: KibotosClient, audit: AuditService, publications: PublicationService) {
    // Avant le premier enregistrement, on repart de la limite déjà réglée dans Kibôtos : rien ne bouge.
    // Kibôtos muet, on échoue : une limite devinée serait publiée à tous les joueurs.
    super(new SettingsStore<AccountSettings>('accounts', async () => (
      AccountSettingsService.defaults((await kibotos.economyState()).defaultFreeBinders)
    )), audit, publications);
  }

  static defaults(freeBinders: number): AccountSettings {
    return {
      freeBinders, freeBinderCapacity: null, freeScansPerDay: null, vipScansPerDay: null, vipExtraBinders: 0,
      welcome: { diamonds: 0, vipDays: 0, scans: 0 },
    };
  }
}
