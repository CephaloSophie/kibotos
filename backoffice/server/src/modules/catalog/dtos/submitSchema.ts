import { z } from 'zod';

export const submitSchema = z.object({
  reviewerId: z.string('Choisissez un validateur').regex(/^[a-f\d]{24}$/, 'Choisissez un validateur'),
  message: z.string().trim().max(1000).optional(),
});
