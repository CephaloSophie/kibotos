import { Schema, model } from 'mongoose';
import { StaffRole } from '../../../core/access/StaffRole.js';
import { StaffStatus } from '../enums/StaffStatus.js';
import type { StaffDocument } from '../types/StaffDocument.js';

const schema = new Schema<StaffDocument>({
  username: { type: String, required: true },
  displayName: { type: String, required: true },
  email: { type: String },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: Object.values(StaffRole), required: true },
  status: { type: String, enum: Object.values(StaffStatus), required: true },
  lastLoginAt: { type: Date, default: null },
}, { timestamps: true, versionKey: false });

schema.index({ username: 1 }, { unique: true });
schema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: 'string' } } });
schema.index({ status: 1, role: 1 });

export const StaffModel = model<StaffDocument>('Staff', schema, 'staff');
