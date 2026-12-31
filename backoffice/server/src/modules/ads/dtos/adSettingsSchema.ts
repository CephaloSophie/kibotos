import { z } from 'zod';
import { AdPlacement } from '../enums/AdPlacement.js';

const appId = z.string().trim().regex(/^(ca-app-pub-\d{16}~\d{10})?$/, 'Identifiant d\'application AdMob : ca-app-pub-…~…');
const unitId = z.string().trim().regex(/^(ca-app-pub-\d{16}\/\d{10})?$/, 'Bloc d\'annonces AdMob : ca-app-pub-…/…');

const platformSchema = z.object({ appId, banner: unitId, interstitial: unitId, appOpen: unitId });

export const adSettingsSchema = z.object({
  enabled: z.boolean(),
  testMode: z.boolean(),
  hiddenForVip: z.boolean(),
  android: platformSchema,
  ios: platformSchema,
  placements: z.record(z.enum(AdPlacement), z.boolean()),
  minSecondsBetweenInterstitials: z.number('Délai : un entier').int('Délai : un entier').min(30, 'Délai : 30 s au moins').max(86_400, 'Délai : un jour au plus'),
}).refine((v) => !v.enabled || v.testMode || v.android.appId || v.ios.appId, {
  message: 'Donnez l\'identifiant AdMob d\'Android ou d\'iPhone avant d\'activer les annonces', path: ['enabled'],
});
