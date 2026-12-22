import type { Types } from 'mongoose';
import type { OfferAudience } from '../enums/OfferAudience.js';
import type { OfferCategory } from '../enums/OfferCategory.js';
import type { OfferCurrency } from '../enums/OfferCurrency.js';
import type { OfferStatus } from '../enums/OfferStatus.js';
import type { OfferContent } from './OfferContent.js';

export interface OfferDocument {
  _id: Types.ObjectId;
  title: string;
  description: string;
  category: OfferCategory;
  contents: OfferContent[];
  currency: OfferCurrency;
  /** Diamants, ou centimes d'euro. */
  amount: number;
  audience: OfferAudience;
  maxPerPlayer: number | null;
  startsAt: Date | null;
  endsAt: Date | null;
  highlight: boolean;
  order: number;
  /** Identifiants de produits dans les stores, exigés pour une offre en euros. */
  products: { android?: string; ios?: string };
  status: OfferStatus;
  /** Celle que l'auteur doit avoir sous les yeux pour enregistrer. */
  version: number;
  createdAt: Date;
  updatedAt: Date;
}
