import type { z } from 'zod';
import type { accountSettingsSchema } from '../dtos/accountSettingsSchema.js';

export type AccountSettings = z.infer<typeof accountSettingsSchema>;
