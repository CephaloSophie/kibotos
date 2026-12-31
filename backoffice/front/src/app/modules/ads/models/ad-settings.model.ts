import type { AdPlacement } from '../enums/ad-placement.enum';

export interface AdPlatform { appId: string; banner: string; interstitial: string; appOpen: string }

export interface AdSettings {
  enabled: boolean;
  testMode: boolean;
  hiddenForVip: boolean;
  android: AdPlatform;
  ios: AdPlatform;
  placements: Record<AdPlacement, boolean>;
  minSecondsBetweenInterstitials: number;
}
