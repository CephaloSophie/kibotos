import { Schema, model } from 'mongoose';
import { BinderModelStatus } from '../enums/BinderModelStatus.js';
import type { BinderModelDocument } from '../types/BinderModelDocument.js';

const schema = new Schema<BinderModelDocument>({
  name: { type: String, required: true },
  description: { type: String, default: '' },
  capacity: { type: Number, default: null },
  priceDiamonds: { type: Number, default: null },
  order: { type: Number, default: 0 },
  status: { type: String, enum: Object.values(BinderModelStatus), required: true },
  version: { type: Number, default: 1 },
}, { timestamps: true, versionKey: false });

schema.index({ status: 1, order: 1, _id: 1 });

export const BinderModelModel = model<BinderModelDocument>('BinderModel', schema, 'binderModels');
