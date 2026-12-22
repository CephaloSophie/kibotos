import { z } from 'zod';
import { StaffRole } from '../../../core/access/StaffRole.js';
import { StaffStatus } from '../enums/StaffStatus.js';

export const updateStaffSchema = z.object({
  displayName: z.string().trim().min(1, 'Le nom ne peut pas être vide').max(60).optional(),
  email: z.union([z.literal(''), z.email('Adresse e-mail invalide')]).nullish(),
  role: z.enum(StaffRole, 'Rôle inconnu').optional(),
  status: z.enum(StaffStatus, 'Statut inconnu').optional(),
});

export type UpdateStaffDto = z.infer<typeof updateStaffSchema>;
