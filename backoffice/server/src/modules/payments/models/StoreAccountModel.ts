import { Schema, model } from 'mongoose';
import { StoreEnvironment } from '../enums/StoreEnvironment.js';
import { StoreProvider } from '../enums/StoreProvider.js';
import type { StoreAccountDocument } from '../types/StoreAccountDocument.js';

const schema = new Schema<StoreAccountDocument>({
  _id: { type: String, enum: Object.values(StoreProvider), required: true },
  enabled: { type: Boolean, default: false },
  environment: { type: String, enum: Object.values(StoreEnvironment), required: true },
  appIdentifier: { type: String, default: '' },
  issuer: { type: String, default: '' },
  keyId: { type: String, default: '' },
  sealedKey: { type: String, default: null },
  keyFingerprint: { type: String, default: null },
  lastCheck: { type: new Schema({ ok: Boolean, message: String, at: Date }, { _id: false }), default: null },
  version: { type: Number, required: true },
  updatedAt: { type: Date, required: true },
  updatedBy: { type: String, required: true },
}, { versionKey: false });

export const StoreAccountModel = model<StoreAccountDocument>('StoreAccount', schema, 'storeAccounts');
