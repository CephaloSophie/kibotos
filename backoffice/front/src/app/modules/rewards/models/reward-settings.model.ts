export interface RewardSettings {
  enabled: boolean;
  /** Diamants du 1er, 2e… jour de suite ; le cycle recommence ensuite. */
  days: number[];
  vipMultiplier: number;
}
