import { z } from 'zod';
import { StaffRole } from '../../../core/access/StaffRole.js';
import { passwordSchema } from './passwordSchema.js';
import { usernameSchema } from './usernameSchema.js';

export const createStaffSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
  displayName: z.string().trim().max(60).optional(),
  email: z.union([z.literal(''), z.email('Adresse e-mail invalide')]).nullish(),
  role: z.enum(StaffRole, 'Rôle inconnu'),
});

export type CreateStaffDto = z.infer<typeof createStaffSchema>;
