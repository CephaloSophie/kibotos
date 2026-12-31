import type { OfferAudience } from '../enums/offer-audience.enum';
import type { OfferCategory } from '../enums/offer-category.enum';
import type { OfferContentKind } from '../enums/offer-content-kind.enum';
import type { OfferCurrency } from '../enums/offer-currency.enum';
import type { OfferStatus } from '../enums/offer-status.enum';

export interface OfferContent {
  kind: OfferContentKind;
  quantity: number;
  modelId?: string;
}

export interface OfferDraft {
  title: string;
  description: string;
  category: OfferCategory;
  contents: OfferContent[];
  currency: OfferCurrency;
  /** Diamants, ou centimes d'euro. */
  amount: number;
  audience: OfferAudience;
  maxPerPlayer: number | null;
  startsAt: string | null;
  endsAt: string | null;
  highlight: boolean;
  order: number;
  products: { android?: string; ios?: string };
}

export interface Offer extends OfferDraft {
  readonly _id: string;
  readonly status: OfferStatus;
  readonly version: number;
}
