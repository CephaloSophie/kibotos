import { z } from 'zod';
import { OfferAudience } from '../enums/OfferAudience.js';
import { OfferCategory } from '../enums/OfferCategory.js';
import { OfferContentKind } from '../enums/OfferContentKind.js';
import { OfferCurrency } from '../enums/OfferCurrency.js';

const productId = z.string().trim().max(100).regex(/^([a-z0-9][a-z0-9._]*)?$/i, 'Identifiant de produit : lettres, chiffres, « . » et « _ »')
  .optional().transform((v) => v || undefined);

const contentSchema = z.object({
  kind: z.enum(OfferContentKind, 'Contenu inconnu'),
  quantity: z.number('Quantité : un entier').int('Quantité : un entier').min(1, 'Quantité : 1 au moins').max(100_000, 'Quantité : 100 000 au plus'),
  modelId: z.string().regex(/^[a-f\d]{24}$/, 'Choisissez un modèle de classeur').optional(),
}).refine((c) => c.kind !== OfferContentKind.Binder || !!c.modelId, { message: 'Choisissez un modèle de classeur', path: ['modelId'] })
  .refine((c) => c.kind !== OfferContentKind.Binder || c.quantity <= 20, { message: '20 classeurs au plus par offre', path: ['quantity'] });

export const offerSchema = z.object({
  title: z.string('Donnez un titre').trim().min(1, 'Donnez un titre').max(80, '80 caractères au plus'),
  description: z.string().trim().max(500, '500 caractères au plus').default(''),
  category: z.enum(OfferCategory, 'Rayon inconnu'),
  contents: z.array(contentSchema).min(1, 'Mettez au moins un contenu').max(10, '10 contenus au plus'),
  currency: z.enum(OfferCurrency, 'Monnaie inconnue'),
  amount: z.number('Prix : un entier').int('Prix : un entier').min(1, 'Donnez un prix').max(10_000_000, 'Prix trop élevé'),
  audience: z.enum(OfferAudience).default(OfferAudience.All),
  maxPerPlayer: z.number().int().min(1, 'Limite : 1 au moins').max(10_000).nullable().default(null),
  startsAt: z.coerce.date().nullable().default(null),
  endsAt: z.coerce.date().nullable().default(null),
  highlight: z.boolean().default(false),
  order: z.number().int().min(0).max(9999).default(0),
  products: z.object({ android: productId, ios: productId }).default({ android: undefined, ios: undefined }),
}).refine((o) => !o.startsAt || !o.endsAt || o.startsAt < o.endsAt, { message: 'La fin doit suivre le début', path: ['endsAt'] })
  .refine((o) => o.currency !== OfferCurrency.Diamonds || !o.contents.some((c) => c.kind === OfferContentKind.Diamonds), {
    message: 'Une offre payée en diamants ne peut pas en contenir', path: ['contents'],
  });

export type OfferDto = z.infer<typeof offerSchema>;
