import { Schema, model } from 'mongoose';
import type { StaffSessionDocument } from '../types/StaffSessionDocument.js';

const schema = new Schema<StaffSessionDocument>({
  tokenHash: { type: String, required: true },
  staffId: { type: Schema.Types.ObjectId, required: true },
  userAgent: { type: String, default: '' },
  createdAt: { type: Date, required: true },
  lastSeenAt: { type: Date, required: true },
  expiresAt: { type: Date, required: true },
}, { versionKey: false });

schema.index({ tokenHash: 1 }, { unique: true });
schema.index({ staffId: 1 });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const StaffSessionModel = model<StaffSessionDocument>('StaffSession', schema, 'staffSessions');
