import { SettingsStore } from '../../../core/settings/SettingsStore.js';
import { AuditAction } from '../../audit/enums/AuditAction.js';
import type { AuditService } from '../../audit/services/AuditService.js';
import type { PublicationService } from '../../publication/services/PublicationService.js';
import { PublishedSetting } from '../../publication/services/PublishedSetting.js';
import type { RewardSettings } from '../types/RewardSettings.js';

export class RewardSettingsService extends PublishedSetting<RewardSettings> {
  readonly key = 'rewards';
  protected readonly action = AuditAction.RewardsUpdate;
  protected readonly label = 'Diamants de connexion';

  constructor(audit: AuditService, publications: PublicationService) {
    super(new SettingsStore<RewardSettings>('rewards', () => ({ enabled: false, days: [5, 5, 10, 10, 15, 15, 30], vipMultiplier: 2 })), audit, publications);
  }
}
