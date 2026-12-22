import { Schema, model } from 'mongoose';
import { OfferAudience } from '../enums/OfferAudience.js';
import { OfferCategory } from '../enums/OfferCategory.js';
import { OfferContentKind } from '../enums/OfferContentKind.js';
import { OfferCurrency } from '../enums/OfferCurrency.js';
import { OfferStatus } from '../enums/OfferStatus.js';
import type { OfferContent } from '../types/OfferContent.js';
import type { OfferDocument } from '../types/OfferDocument.js';

const contentSchema = new Schema<OfferContent>({
  kind: { type: String, enum: Object.values(OfferContentKind), required: true },
  quantity: { type: Number, required: true },
  modelId: { type: String },
}, { _id: false });

const schema = new Schema<OfferDocument>({
  title: { type: String, required: true },
  description: { type: String, default: '' },
  category: { type: String, enum: Object.values(OfferCategory), required: true },
  contents: { type: [contentSchema], required: true },
  currency: { type: String, enum: Object.values(OfferCurrency), required: true },
  amount: { type: Number, required: true },
  audience: { type: String, enum: Object.values(OfferAudience), required: true },
  maxPerPlayer: { type: Number, default: null },
  startsAt: { type: Date, default: null },
  endsAt: { type: Date, default: null },
  highlight: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
  products: { type: new Schema({ android: String, ios: String }, { _id: false }), default: {} },
  status: { type: String, enum: Object.values(OfferStatus), required: true },
  version: { type: Number, default: 1 },
}, { timestamps: true, versionKey: false, minimize: false });

schema.index({ status: 1, order: 1, _id: 1 });
// Un produit de store ne livre qu'une offre : sinon un paiement ne dirait pas laquelle.
schema.index({ 'products.android': 1 }, { unique: true, partialFilterExpression: { 'products.android': { $type: 'string' } } });
schema.index({ 'products.ios': 1 }, { unique: true, partialFilterExpression: { 'products.ios': { $type: 'string' } } });

export const OfferModel = model<OfferDocument>('Offer', schema, 'offers');
