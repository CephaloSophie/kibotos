import { z } from 'zod';
import { StoreEnvironment } from '../enums/StoreEnvironment.js';

export const storeAccountSchema = z.object({
  version: z.number().int().min(0),
  enabled: z.boolean(),
  environment: z.enum(StoreEnvironment, 'Environnement inconnu'),
  appIdentifier: z.string().trim().max(200).regex(/^([A-Za-z][\w-]*(\.[\w-]+)+)?$/, 'Identifiant d\'application : com.exemple.app'),
  issuer: z.string().trim().max(200).default(''),
  keyId: z.string().trim().max(20).regex(/^[A-Z0-9]*$/, 'Identifiant de clé : majuscules et chiffres').default(''),
  /** Absente : la clé déjà enregistrée est gardée. */
  privateKey: z.string().max(10_000).optional(),
});

export type StoreAccountDto = z.infer<typeof storeAccountSchema>;
