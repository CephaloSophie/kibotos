import type { Signature } from '../../../shared/models/signature.model';

export interface Card {
  readonly _id: string;
  readonly index: number;
  readonly number: string;
  readonly name: string;
  readonly rarity: string | null;
  readonly illustrator: string | null;
  readonly basePriceEur: number | null;
  readonly priceEur: number | null;
  readonly versions: string[];
  readonly image: string | null;
  readonly collectors: number;
  readonly updatedBy: Signature | null;
  readonly updatedAt: string;
}

export interface CardDraft {
  index: number | null;
  number: string;
  name: string;
  rarity: string;
  illustrator: string;
  basePriceEur: number | null;
  versions: string;
  imageBase64: string | null;
}
