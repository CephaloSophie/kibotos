import type { BinderModelStatus } from '../enums/binder-model-status.enum';

export interface BinderModelDraft {
  name: string;
  description: string;
  capacity: number | null;
  priceDiamonds: number | null;
  order: number;
  status: BinderModelStatus;
}

export interface BinderModel extends BinderModelDraft {
  readonly _id: string;
  readonly version: number;
}
