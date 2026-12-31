import { z } from 'zod';
import { passwordSchema } from '../../staff/dtos/passwordSchema.js';

export const changePasswordSchema = z.object({
  currentPassword: z.string('Donnez votre mot de passe actuel').min(1, 'Donnez votre mot de passe actuel').max(200),
  newPassword: passwordSchema,
});
