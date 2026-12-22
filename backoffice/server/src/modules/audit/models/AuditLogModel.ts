import { Schema, model } from 'mongoose';
import { AuditAction } from '../enums/AuditAction.js';
import type { AuditLogDocument } from '../types/AuditLogDocument.js';

const schema = new Schema<AuditLogDocument>({
  at: { type: Date, required: true },
  actor: { type: new Schema({ _id: { type: String, default: null }, username: String, displayName: String, role: String }, { _id: false }), required: true },
  action: { type: String, enum: Object.values(AuditAction), required: true },
  // Un champ nommé `type` se déclare en sous-schéma : Mongoose le prendrait sinon pour le type du champ.
  target: { type: new Schema({ type: { type: String }, id: { type: String, default: null }, label: String }, { _id: false, id: false }), required: true },
  changes: { type: [new Schema({ field: String, from: Schema.Types.Mixed, to: Schema.Types.Mixed }, { _id: false })], default: [] },
  meta: { type: Schema.Types.Mixed, default: null },
}, { versionKey: false });

schema.index({ at: -1, _id: -1 });
schema.index({ 'actor._id': 1, at: -1 });
schema.index({ 'target.type': 1, 'target.id': 1, at: -1 });

export const AuditLogModel = model<AuditLogDocument>('AuditLog', schema, 'auditLogs');
