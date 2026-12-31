import type { OfferContentKind } from '../enums/OfferContentKind.js';

export interface OfferContent {
  kind: OfferContentKind;
  quantity: number;
  /** Pour un classeur : son modèle. */
  modelId?: string;
}
