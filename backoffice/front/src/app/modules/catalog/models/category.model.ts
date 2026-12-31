import type { Signature } from '../../../shared/models/signature.model';
import type { CatalogStatus } from '../enums/catalog-status.enum';

export interface CategoryDraft {
  name: string;
  publisher: string;
  description: string;
  icon: string;
  color: string;
  order: number;
}

export interface Category {
  readonly _id: string;
  readonly name: string;
  readonly slug: string;
  readonly publisher: string | null;
  readonly description: string | null;
  readonly icon: string | null;
  readonly color: string | null;
  readonly order: number;
  readonly status: CatalogStatus;
  readonly seriesTotal: number;
  readonly followers: number;
  readonly updatedBy: Signature | null;
  readonly updatedAt: string;
  readonly rights: { readonly edit: boolean; readonly submit: boolean; readonly withdraw: boolean; readonly publish: boolean; readonly delete: boolean };
}
