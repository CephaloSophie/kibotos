import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string('Donnez votre identifiant').trim().toLowerCase().min(1, 'Donnez votre identifiant').max(60),
  password: z.string('Donnez votre mot de passe').min(1, 'Donnez votre mot de passe').max(200),
});

export type LoginDto = z.infer<typeof loginSchema>;
