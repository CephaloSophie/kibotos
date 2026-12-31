import { z } from 'zod';

export const usernameSchema = z.string('Donnez un identifiant').trim().toLowerCase()
  .regex(/^[a-z0-9][a-z0-9._-]{2,31}$/, '3 à 32 caractères : lettres minuscules, chiffres, « . », « _ » ou « - »');
