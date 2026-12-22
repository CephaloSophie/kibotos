import { SettingsStore } from '../../../core/settings/SettingsStore.js';
import { AuditAction } from '../../audit/enums/AuditAction.js';
import type { AuditService } from '../../audit/services/AuditService.js';
import type { PublicationService } from '../../publication/services/PublicationService.js';
import { PublishedSetting } from '../../publication/services/PublishedSetting.js';
import { AdPlacement } from '../enums/AdPlacement.js';
import type { AdSettings } from '../types/AdSettings.js';

const NO_UNIT = { appId: '', banner: '', interstitial: '', appOpen: '' };

export class AdSettingsService extends PublishedSetting<AdSettings> {
  readonly key = 'ads';
  protected readonly action = AuditAction.AdsUpdate;
  protected readonly label = 'Publicité AdMob';

  constructor(audit: AuditService, publications: PublicationService) {
    super(new SettingsStore<AdSettings>('ads', () => ({
      enabled: false,
      testMode: true,
      hiddenForVip: true,
      android: { ...NO_UNIT },
      ios: { ...NO_UNIT },
      placements: {
        [AdPlacement.HomeBanner]: true, [AdPlacement.CollectionBanner]: false, [AdPlacement.AfterBatch]: false, [AdPlacement.AppOpen]: false,
      },
      minSecondsBetweenInterstitials: 300,
    })), audit, publications);
  }
}
