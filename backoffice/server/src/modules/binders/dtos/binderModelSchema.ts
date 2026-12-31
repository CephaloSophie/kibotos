import { z } from 'zod';
import { BinderModelStatus } from '../enums/BinderModelStatus.js';

export const binderModelSchema = z.object({
  name: z.string('Donnez un nom').trim().min(1, 'Donnez un nom').max(60, '60 caractères au plus'),
  description: z.string().trim().max(300, '300 caractères au plus').default(''),
  capacity: z.number('Nombre de cartes : un entier').int('Nombre de cartes : un entier').min(1, 'Une carte au moins').max(100_000, '100 000 cartes au plus').nullable(),
  priceDiamonds: z.number('Prix : un entier').int('Prix : un entier').min(1, 'Un diamant au moins').max(1_000_000, 'Un million au plus').nullable(),
  order: z.number().int().min(0).max(9999).default(0),
  status: z.enum(BinderModelStatus).default(BinderModelStatus.Active),
});

export type BinderModelDto = z.infer<typeof binderModelSchema>;
