import { Schema, model } from 'mongoose';
import type { SettingDocument } from './SettingDocument.js';

const schema = new Schema<SettingDocument>({
  _id: { type: String, required: true },
  value: { type: Schema.Types.Mixed, required: true },
  version: { type: Number, required: true },
  updatedAt: { type: Date, required: true },
  updatedBy: { type: String, required: true },
}, { versionKey: false, minimize: false });

export const SettingModel = model<SettingDocument>('Setting', schema, 'settings');
