import type { Types } from 'mongoose';
import type { BinderModelStatus } from '../enums/BinderModelStatus.js';

export interface BinderModelDocument {
  _id: Types.ObjectId;
  name: string;
  description: string;
  /** Cartes contenues ; `null` : sans limite. */
  capacity: number | null;
  /** Conversion directe en diamants ; `null` : seulement dans une offre. */
  priceDiamonds: number | null;
  order: number;
  status: BinderModelStatus;
  /** Celle que l'auteur doit avoir sous les yeux pour enregistrer. */
  version: number;
  createdAt: Date;
  updatedAt: Date;
}
