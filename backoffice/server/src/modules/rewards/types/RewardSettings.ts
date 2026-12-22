import type { z } from 'zod';
import type { rewardSettingsSchema } from '../dtos/rewardSettingsSchema.js';

export type RewardSettings = z.infer<typeof rewardSettingsSchema>;
