import { Schema, model } from 'mongoose';
import { PublicationStatus } from '../enums/PublicationStatus.js';
import type { PublicationDocument } from '../types/PublicationDocument.js';

const schema = new Schema<PublicationDocument>({
  revision: { type: Number, required: true },
  hash: { type: String, required: true },
  payload: { type: Schema.Types.Mixed, required: true },
  status: { type: String, enum: Object.values(PublicationStatus), required: true },
  attempts: { type: Number, default: 0 },
  lastError: { type: String, default: null },
  createdBy: { type: String, required: true },
  createdAt: { type: Date, required: true },
  sentAt: { type: Date, default: null },
}, { versionKey: false, minimize: false });

schema.index({ revision: 1 }, { unique: true });
schema.index({ status: 1, revision: -1 });

export const PublicationModel = model<PublicationDocument>('Publication', schema, 'publications');
