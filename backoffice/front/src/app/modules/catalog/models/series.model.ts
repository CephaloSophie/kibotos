import type { Signature } from '../../../shared/models/signature.model';
import type { CatalogStatus } from '../enums/catalog-status.enum';

export interface SeriesRights {
  readonly edit: boolean;
  readonly editPrices: boolean;
  readonly submit: boolean;
  readonly withdraw: boolean;
  readonly publish: boolean;
  readonly delete: boolean;
}

export interface SeriesRow {
  readonly _id: string;
  readonly name: string;
  readonly setNumber: string;
  readonly code: string;
  readonly language: string;
  readonly categoryId: string;
  readonly category: { readonly name: string; readonly icon: string | null } | null;
  readonly status: CatalogStatus;
  readonly totalCards: number;
  readonly catalogValueEur: number;
  readonly createdBy: Signature | null;
  readonly createdAt: string;
  readonly updatedBy: Signature | null;
  readonly updatedAt: string;
  readonly publishedBy?: Signature | null;
  readonly publishedAt?: string | null;
  readonly review?: { readonly assignedTo: Signature; readonly submittedBy: Signature; readonly submittedAt: string } | null;
  readonly rejection?: { readonly by: Signature; readonly at: string; readonly comment: string } | null;
  readonly rights: SeriesRights;
}

export interface Series extends SeriesRow {
  readonly releaseDate: string | null;
  readonly printedTotal: number;
  readonly booster: { readonly size: number; readonly countRepeats: boolean } | null;
  readonly source: string | null;
  readonly priceSource: string | null;
  readonly notes: string | null;
  readonly rarities: string[];
  readonly counts: { readonly cards: number; readonly withoutImage: number; readonly withoutPrice: number; readonly valueEur: number; readonly collectors: number };
}
