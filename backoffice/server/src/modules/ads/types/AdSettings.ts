import type { z } from 'zod';
import type { adSettingsSchema } from '../dtos/adSettingsSchema.js';

export type AdSettings = z.infer<typeof adSettingsSchema>;
